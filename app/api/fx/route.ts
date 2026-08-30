import { NextRequest, NextResponse } from "next/server";
import { fetchRates } from "@/lib/fx";

export async function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to")?.trim().toUpperCase() || "USD";
  const from = req.nextUrl.searchParams.getAll("from").flatMap((s) => s.split(","));

  const rates = await fetchRates(to, from.filter(Boolean));
  return NextResponse.json({ to, rates });
}
