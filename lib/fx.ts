import { cached } from "@/lib/cache";

const FX_URL = "https://api.frankfurter.dev/v1/latest";
const FX_CACHE_TTL_MS = 60 * 60 * 1000; // exchange rates barely move intraday

export type FxRates = Record<string, number>;

async function fetchRatesUncached(base: string, symbols: string[]): Promise<FxRates> {
  const targets = symbols.filter((s) => s !== base);
  if (targets.length === 0) return { [base]: 1 };
  try {
    const url = `${FX_URL}?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(
      targets.join(",")
    )}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rates = (data?.rates ?? {}) as FxRates;
    return { [base]: 1, ...rates };
  } catch {
    return { [base]: 1 };
  }
}

export async function fetchRates(base: string, symbols: string[]): Promise<FxRates> {
  const unique = Array.from(new Set(symbols)).sort();
  return cached(`fx:${base}:${unique.join(",")}`, FX_CACHE_TTL_MS, () =>
    fetchRatesUncached(base, unique)
  );
}

/** Converts an amount from `from` currency into `to` currency using rates quoted against `to`. */
export function convert(amount: number, from: string, to: string, rates: FxRates): number | null {
  if (from === to) return amount;
  const rate = rates[from];
  if (typeof rate !== "number" || rate <= 0) return null;
  // rates are quoted as 1 `to` = rate `from`, so invert to go from -> to
  return amount / rate;
}
