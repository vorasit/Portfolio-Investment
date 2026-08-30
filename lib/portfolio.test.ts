import { describe, expect, it } from "vitest";
import { enrichHoldings, groupByCurrency, convertGroupsToTotal } from "@/lib/portfolio";
import type { Holding, PriceQuote } from "@/lib/types";

function makeHolding(overrides: Partial<Holding> = {}): Holding {
  return {
    id: "h1",
    assetClass: "STOCK",
    symbol: "AAPL",
    name: "Apple",
    quantity: 10,
    avgCost: 100,
    currency: "USD",
    note: null,
    realizedPl: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeQuote(overrides: Partial<PriceQuote> = {}): PriceQuote {
  return {
    symbol: "AAPL",
    price: 150,
    previousClose: 145,
    changePercent: 3.4,
    currency: "USD",
    asOf: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("enrichHoldings", () => {
  it("computes market value and P/L when a quote is available", () => {
    const holding = makeHolding();
    const quotes = { "STOCK:AAPL": makeQuote() };
    const [result] = enrichHoldings([holding], quotes);

    expect(result.price).toBe(150);
    expect(result.costBasis).toBe(1000);
    expect(result.marketValue).toBe(1500);
    expect(result.pl).toBe(500);
    expect(result.plPercent).toBe(50);
  });

  it("leaves price/marketValue/pl null when no quote exists", () => {
    const holding = makeHolding();
    const [result] = enrichHoldings([holding], {});

    expect(result.price).toBeNull();
    expect(result.marketValue).toBeNull();
    expect(result.pl).toBeNull();
    expect(result.plPercent).toBeNull();
    expect(result.costBasis).toBe(1000);
  });

  it("does not divide by zero when cost basis is zero", () => {
    const holding = makeHolding({ avgCost: 0 });
    const quotes = { "STOCK:AAPL": makeQuote() };
    const [result] = enrichHoldings([holding], quotes);

    expect(result.costBasis).toBe(0);
    expect(result.plPercent).toBeNull();
  });
});

describe("groupByCurrency", () => {
  it("sums totals per currency and sorts by total value descending", () => {
    const holdings = [
      makeHolding({ id: "1", currency: "USD", quantity: 10, avgCost: 100 }),
      makeHolding({ id: "2", currency: "THB", quantity: 5, avgCost: 20, symbol: "PTT" }),
    ];
    const quotes = {
      "STOCK:AAPL": makeQuote({ price: 150 }),
      "STOCK:PTT": makeQuote({ symbol: "PTT", price: 1000 }),
    };
    const enriched = enrichHoldings(holdings, quotes);
    const groups = groupByCurrency(enriched);

    expect(groups).toHaveLength(2);
    // THB group value (5000) > USD group value (1500)
    expect(groups[0].currency).toBe("THB");
    expect(groups[0].totalValue).toBe(5000);
    expect(groups[1].currency).toBe("USD");
    expect(groups[1].totalValue).toBe(1500);
  });

  it("flags groups with missing prices and falls back to cost basis", () => {
    const holdings = [makeHolding({ currency: "USD" })];
    const enriched = enrichHoldings(holdings, {});
    const [group] = groupByCurrency(enriched);

    expect(group.hasMissingPrices).toBe(true);
    expect(group.totalValue).toBe(group.totalCost);
  });
});

describe("convertGroupsToTotal", () => {
  it("converts and sums groups into the target currency", () => {
    const groups = [
      {
        currency: "USD",
        totalValue: 100,
        totalCost: 80,
        totalPl: 20,
        totalPlPercent: 25,
        holdings: [],
        hasMissingPrices: false,
      },
      {
        currency: "THB",
        totalValue: 3500,
        totalCost: 3000,
        totalPl: 500,
        totalPlPercent: 16.67,
        holdings: [],
        hasMissingPrices: false,
      },
    ];
    // 1 THB = 0.028 USD (rates quoted against target "USD")
    const rates = { USD: 1, THB: 35 };

    const total = convertGroupsToTotal(groups, "USD", rates);

    expect(total.currency).toBe("USD");
    expect(total.totalValue).toBeCloseTo(100 + 3500 / 35, 5);
    expect(total.unconvertedCurrencies).toHaveLength(0);
  });

  it("reports currencies it could not convert", () => {
    const groups = [
      {
        currency: "XYZ",
        totalValue: 100,
        totalCost: 80,
        totalPl: 20,
        totalPlPercent: 25,
        holdings: [],
        hasMissingPrices: false,
      },
    ];
    const total = convertGroupsToTotal(groups, "USD", { USD: 1 });

    expect(total.unconvertedCurrencies).toEqual(["XYZ"]);
    expect(total.totalValue).toBe(0);
  });
});
