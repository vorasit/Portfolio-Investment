import type { Holding, PriceQuote } from "@/lib/types";

export type EnrichedHolding = Holding & {
  quote: PriceQuote | undefined;
  price: number | null;
  marketValue: number | null;
  costBasis: number;
  pl: number | null;
  plPercent: number | null;
};

export function enrichHoldings(
  holdings: Holding[],
  quotes: Record<string, PriceQuote>
): EnrichedHolding[] {
  return holdings.map((h) => {
    const quote = quotes[`${h.assetClass}:${h.symbol}`];
    const price = quote?.price ?? null;
    const costBasis = h.avgCost * h.quantity;
    const marketValue = price !== null ? price * h.quantity : null;
    const pl = marketValue !== null ? marketValue - costBasis : null;
    const plPercent = pl !== null && costBasis > 0 ? (pl / costBasis) * 100 : null;
    return { ...h, quote, price, marketValue, costBasis, pl, plPercent };
  });
}

export type CurrencyGroup = {
  currency: string;
  totalValue: number;
  totalCost: number;
  totalPl: number;
  totalPlPercent: number | null;
  holdings: EnrichedHolding[];
  hasMissingPrices: boolean;
};

export function groupByCurrency(holdings: EnrichedHolding[]): CurrencyGroup[] {
  const map = new Map<string, EnrichedHolding[]>();
  for (const h of holdings) {
    const list = map.get(h.currency) ?? [];
    list.push(h);
    map.set(h.currency, list);
  }
  return Array.from(map.entries())
    .map(([currency, list]) => {
      const totalCost = list.reduce((sum, h) => sum + h.costBasis, 0);
      const hasMissingPrices = list.some((h) => h.marketValue === null);
      const totalValue = list.reduce((sum, h) => sum + (h.marketValue ?? h.costBasis), 0);
      const totalPl = totalValue - totalCost;
      const totalPlPercent = totalCost > 0 ? (totalPl / totalCost) * 100 : null;
      return {
        currency,
        totalValue,
        totalCost,
        totalPl,
        totalPlPercent,
        holdings: list,
        hasMissingPrices,
      };
    })
    .sort((a, b) => b.totalValue - a.totalValue);
}
