export type TransactionType = "BUY" | "SELL";

export type HoldingLike = {
  quantity: number;
  avgCost: number;
  realizedPl: number;
};

export type ApplyTransactionResult =
  | { ok: true; quantity: number; avgCost: number; realizedPl: number }
  | { ok: false; error: string };

/** Applies a BUY/SELL transaction to a holding's running quantity, weighted-average cost, and realized P/L. */
export function applyTransaction(
  holding: HoldingLike,
  type: TransactionType,
  quantity: number,
  price: number
): ApplyTransactionResult {
  if (type === "BUY") {
    const newQuantity = holding.quantity + quantity;
    const newAvgCost =
      (holding.quantity * holding.avgCost + quantity * price) / newQuantity;
    return { ok: true, quantity: newQuantity, avgCost: newAvgCost, realizedPl: holding.realizedPl };
  }

  // SELL
  if (quantity > holding.quantity) {
    return { ok: false, error: "จำนวนขายเกินจำนวนที่ถืออยู่" };
  }
  const newQuantity = holding.quantity - quantity;
  const realizedGain = (price - holding.avgCost) * quantity;
  return {
    ok: true,
    quantity: newQuantity,
    avgCost: newQuantity > 0 ? holding.avgCost : 0,
    realizedPl: holding.realizedPl + realizedGain,
  };
}
