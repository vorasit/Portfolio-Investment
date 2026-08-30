export const ASSET_CLASSES = ["STOCK", "FUND", "MINERAL", "BOND", "CRYPTO"] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  STOCK: "หุ้น",
  FUND: "กองทุน",
  MINERAL: "แร่ / โภคภัณฑ์",
  BOND: "พันธบัตร",
  CRYPTO: "คริปโต",
};

export const ASSET_CLASS_EXAMPLES: Record<AssetClass, string> = {
  STOCK: "เช่น AAPL, PTT.BK, MSFT",
  FUND: "เช่น SPY, VOO, QQQ (ETF/กองทุน)",
  MINERAL: "เช่น GC=F (ทองคำ), SI=F (เงิน), CL=F (น้ำมัน)",
  BOND: "เช่น TLT, IEF (พันธบัตร ETF)",
  CRYPTO: "เช่น bitcoin, ethereum (CoinGecko ID)",
};

export function isAssetClass(value: string): value is AssetClass {
  return (ASSET_CLASSES as readonly string[]).includes(value);
}
