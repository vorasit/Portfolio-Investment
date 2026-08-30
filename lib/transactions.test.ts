import { describe, expect, it } from "vitest";
import { applyTransaction } from "@/lib/transactions";

describe("applyTransaction", () => {
  it("computes the new weighted-average cost on BUY", () => {
    const holding = { quantity: 10, avgCost: 100, realizedPl: 0 };
    const result = applyTransaction(holding, "BUY", 10, 200);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quantity).toBe(20);
    expect(result.avgCost).toBe(150); // (10*100 + 10*200) / 20
    expect(result.realizedPl).toBe(0);
  });

  it("keeps avgCost unchanged and books realized P/L on SELL", () => {
    const holding = { quantity: 10, avgCost: 100, realizedPl: 0 };
    const result = applyTransaction(holding, "SELL", 4, 150);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quantity).toBe(6);
    expect(result.avgCost).toBe(100);
    expect(result.realizedPl).toBe(200); // (150-100)*4
  });

  it("resets avgCost to 0 once the position is fully closed", () => {
    const holding = { quantity: 5, avgCost: 100, realizedPl: 50 };
    const result = applyTransaction(holding, "SELL", 5, 120);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quantity).toBe(0);
    expect(result.avgCost).toBe(0);
    expect(result.realizedPl).toBe(50 + 100); // existing + (120-100)*5
  });

  it("rejects selling more than the current position", () => {
    const holding = { quantity: 3, avgCost: 100, realizedPl: 0 };
    const result = applyTransaction(holding, "SELL", 4, 120);

    expect(result.ok).toBe(false);
  });

  it("accumulates realized losses correctly", () => {
    const holding = { quantity: 10, avgCost: 100, realizedPl: 0 };
    const result = applyTransaction(holding, "SELL", 10, 80);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.realizedPl).toBe(-200);
  });
});
