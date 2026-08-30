import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchQuotes } from "@/lib/prices";
import { enrichHoldings, groupByCurrency } from "@/lib/portfolio";
import { recordDailySnapshot } from "@/lib/snapshot";
import type { Holding } from "@/lib/types";

export async function GET() {
  const rows = await prisma.holding.findMany();
  const holdings: Holding[] = rows.map((h) => ({
    ...h,
    createdAt: h.createdAt.toISOString(),
    updatedAt: h.updatedAt.toISOString(),
  }));

  const cryptoSymbols = Array.from(
    new Set(holdings.filter((h) => h.assetClass === "CRYPTO").map((h) => h.symbol))
  );
  const otherSymbols = Array.from(
    new Set(holdings.filter((h) => h.assetClass !== "CRYPTO").map((h) => h.symbol))
  );

  const [cryptoQuotes, otherQuotes] = await Promise.all([
    fetchQuotes(cryptoSymbols, "CRYPTO"),
    fetchQuotes(otherSymbols, "OTHER"),
  ]);

  const quotes: Record<string, (typeof cryptoQuotes)[number]> = {};
  for (const q of cryptoQuotes) quotes[`CRYPTO:${q.symbol}`] = q;
  for (const h of holdings) {
    if (h.assetClass === "CRYPTO") continue;
    const q = otherQuotes.find((oq) => oq.symbol === h.symbol);
    if (q) quotes[`${h.assetClass}:${h.symbol}`] = q;
  }

  if (holdings.length > 0) {
    const enriched = enrichHoldings(holdings, quotes);
    const groups = groupByCurrency(enriched).filter((g) => !g.hasMissingPrices);
    if (groups.length > 0) {
      recordDailySnapshot(groups).catch(() => {});
    }
  }

  return NextResponse.json({ quotes, fetchedAt: new Date().toISOString() });
}
