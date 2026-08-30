import { ASSET_CLASS_LABELS, type AssetClass } from "@/lib/assetClasses";

const COLORS: Record<AssetClass, string> = {
  STOCK: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  FUND: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  MINERAL: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  BOND: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  CRYPTO: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
};

export function AssetClassBadge({ assetClass }: { assetClass: AssetClass }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[assetClass]}`}
    >
      {ASSET_CLASS_LABELS[assetClass]}
    </span>
  );
}
