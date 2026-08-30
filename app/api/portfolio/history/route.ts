import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const days = Number(req.nextUrl.searchParams.get("days") ?? "90");
  const since = new Date();
  since.setDate(since.getDate() - (Number.isFinite(days) ? days : 90));
  const sinceKey = since.toISOString().slice(0, 10);

  const snapshots = await prisma.portfolioSnapshot.findMany({
    where: { date: { gte: sinceKey } },
    orderBy: { date: "asc" },
  });

  return NextResponse.json(snapshots);
}
