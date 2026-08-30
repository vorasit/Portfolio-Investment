import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";

const HEADER = ["assetClass", "symbol", "name", "quantity", "avgCost", "currency", "note"];

export async function GET() {
  const holdings = await prisma.holding.findMany({ orderBy: { createdAt: "asc" } });
  const rows = [
    HEADER,
    ...holdings.map((h) => [
      h.assetClass,
      h.symbol,
      h.name,
      String(h.quantity),
      String(h.avgCost),
      h.currency,
      h.note ?? "",
    ]),
  ];

  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="portfolio-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
