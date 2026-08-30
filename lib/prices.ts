import { cached } from "@/lib/cache";

export type PriceQuote = {
  symbol: string;
  price: number | null;
  previousClose: number | null;
  changePercent: number | null;
  currency: string | null;
  asOf: string | null;
  error?: string;
};

const YAHOO_CHART_URL = "https://query1.finance.yahoo.com/v8/finance/chart/";
const COINGECKO_PRICE_URL = "https://api.coingecko.com/api/v3/simple/price";
const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
};

// Slightly under the client's 15s poll interval so repeated requests
// (multiple tabs, quick refresh clicks) reuse the same upstream fetch
// instead of hammering Yahoo/CoinGecko and risking a rate limit.
const QUOTE_CACHE_TTL_MS = 12000;

async function fetchYahooQuote(symbol: string): Promise<PriceQuote> {
  return cached(`yahoo:${symbol}`, QUOTE_CACHE_TTL_MS, () => fetchYahooQuoteUncached(symbol));
}

async function fetchYahooQuoteUncached(symbol: string): Promise<PriceQuote> {
  try {
    const res = await fetch(
      `${YAHOO_CHART_URL}${encodeURIComponent(symbol)}?interval=1d&range=1d`,
      { headers: FETCH_HEADERS, cache: "no-store" }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") {
      throw new Error("no data");
    }
    const price = meta.regularMarketPrice as number;
    const previousClose = (meta.chartPreviousClose ??
      meta.previousClose ??
      null) as number | null;
    const changePercent =
      previousClose && previousClose !== 0
        ? ((price - previousClose) / previousClose) * 100
        : null;
    return {
      symbol,
      price,
      previousClose,
      changePercent,
      currency: meta.currency ?? null,
      asOf: meta.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : new Date().toISOString(),
    };
  } catch (err) {
    return {
      symbol,
      price: null,
      previousClose: null,
      changePercent: null,
      currency: null,
      asOf: null,
      error: err instanceof Error ? err.message : "fetch failed",
    };
  }
}

async function fetchCoinGeckoQuotes(ids: string[]): Promise<PriceQuote[]> {
  if (ids.length === 0) return [];
  return cached(
    `coingecko:${[...ids].sort().join(",")}`,
    QUOTE_CACHE_TTL_MS,
    () => fetchCoinGeckoQuotesUncached(ids)
  );
}

async function fetchCoinGeckoQuotesUncached(ids: string[]): Promise<PriceQuote[]> {
  try {
    const url = `${COINGECKO_PRICE_URL}?ids=${encodeURIComponent(
      ids.join(",")
    )}&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return ids.map((id) => {
      const entry = data?.[id];
      if (!entry || typeof entry.usd !== "number") {
        return {
          symbol: id,
          price: null,
          previousClose: null,
          changePercent: null,
          currency: null,
          asOf: null,
          error: "not found",
        };
      }
      return {
        symbol: id,
        price: entry.usd,
        previousClose: null,
        changePercent:
          typeof entry.usd_24h_change === "number" ? entry.usd_24h_change : null,
        currency: "USD",
        asOf: entry.last_updated_at
          ? new Date(entry.last_updated_at * 1000).toISOString()
          : new Date().toISOString(),
      };
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "fetch failed";
    return ids.map((id) => ({
      symbol: id,
      price: null,
      previousClose: null,
      changePercent: null,
      currency: null,
      asOf: null,
      error: message,
    }));
  }
}

export async function fetchQuotes(
  symbols: string[],
  assetClass: "CRYPTO" | "OTHER"
): Promise<PriceQuote[]> {
  const unique = Array.from(new Set(symbols));
  if (assetClass === "CRYPTO") {
    return fetchCoinGeckoQuotes(unique);
  }
  return Promise.all(unique.map(fetchYahooQuote));
}
