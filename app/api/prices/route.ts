import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchQuotes } from "@/lib/prices";

type HoldingKey = { assetClass: string; symbol: string };

export async function GET() {
  const holdings: HoldingKey[] = await prisma.holding.findMany({
    select: { assetClass: true, symbol: true },
  });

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

  return NextResponse.json({ quotes, fetchedAt: new Date().toISOString() });
}
