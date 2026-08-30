import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAssetClass } from "@/lib/assetClasses";

export async function GET() {
  const holdings = await prisma.holding.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(holdings);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { assetClass, symbol, name, quantity, avgCost, currency, note } = body;

  if (!isAssetClass(assetClass)) {
    return NextResponse.json({ error: "assetClass ไม่ถูกต้อง" }, { status: 400 });
  }
  if (typeof symbol !== "string" || symbol.trim() === "") {
    return NextResponse.json({ error: "กรุณาระบุสัญลักษณ์สินทรัพย์" }, { status: 400 });
  }
  if (typeof name !== "string" || name.trim() === "") {
    return NextResponse.json({ error: "กรุณาระบุชื่อสินทรัพย์" }, { status: 400 });
  }
  const qty = Number(quantity);
  const cost = Number(avgCost);
  if (!Number.isFinite(qty) || qty <= 0) {
    return NextResponse.json({ error: "จำนวนต้องมากกว่า 0" }, { status: 400 });
  }
  if (!Number.isFinite(cost) || cost < 0) {
    return NextResponse.json({ error: "ต้นทุนเฉลี่ยไม่ถูกต้อง" }, { status: 400 });
  }

  const holding = await prisma.holding.create({
    data: {
      assetClass,
      symbol: symbol.trim(),
      name: name.trim(),
      quantity: qty,
      avgCost: cost,
      currency: typeof currency === "string" && currency.trim() ? currency.trim() : "USD",
      note: typeof note === "string" && note.trim() ? note.trim() : null,
    },
  });

  return NextResponse.json(holding, { status: 201 });
}
