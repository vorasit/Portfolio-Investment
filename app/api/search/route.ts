import { NextRequest, NextResponse } from "next/server";

export type SearchResult = {
  symbol: string;
  name: string;
  extra?: string;
};

const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
};

async function searchYahoo(query: string): Promise<SearchResult[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    query
  )}&quotesCount=10&newsCount=0`;
  const res = await fetch(url, { headers: FETCH_HEADERS, cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  const quotes = Array.isArray(data?.quotes) ? data.quotes : [];
  return quotes
    .filter((q: { symbol?: string }) => q.symbol)
    .map((q: { symbol: string; shortname?: string; longname?: string; exchange?: string }) => ({
      symbol: q.symbol,
      name: q.shortname ?? q.longname ?? q.symbol,
      extra: q.exchange,
    }));
}

async function searchCoinGecko(query: string): Promise<SearchResult[]> {
  const url = `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  const coins = Array.isArray(data?.coins) ? data.coins : [];
  return coins
    .slice(0, 10)
    .map((c: { id: string; name: string; symbol: string }) => ({
      symbol: c.id,
      name: `${c.name} (${c.symbol.toUpperCase()})`,
      extra: "CoinGecko",
    }));
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const assetClass = req.nextUrl.searchParams.get("assetClass") ?? "";
  if (q.length < 1) return NextResponse.json({ results: [] });

  try {
    const results =
      assetClass === "CRYPTO" ? await searchCoinGecko(q) : await searchYahoo(q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
