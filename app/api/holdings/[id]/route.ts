import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAssetClass } from "@/lib/assetClasses";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const holding = await prisma.holding.findUnique({ where: { id } });
  if (!holding) {
    return NextResponse.json({ error: "ไม่พบรายการนี้" }, { status: 404 });
  }
  return NextResponse.json(holding);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (body.assetClass !== undefined) {
    if (!isAssetClass(body.assetClass)) {
      return NextResponse.json({ error: "assetClass ไม่ถูกต้อง" }, { status: 400 });
    }
    data.assetClass = body.assetClass;
  }
  if (body.symbol !== undefined) data.symbol = String(body.symbol).trim();
  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.currency !== undefined) data.currency = String(body.currency).trim();
  if (body.note !== undefined) data.note = body.note ? String(body.note).trim() : null;
  if (body.quantity !== undefined) {
    const qty = Number(body.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return NextResponse.json({ error: "จำนวนต้องมากกว่า 0" }, { status: 400 });
    }
    data.quantity = qty;
  }
  if (body.avgCost !== undefined) {
    const cost = Number(body.avgCost);
    if (!Number.isFinite(cost) || cost < 0) {
      return NextResponse.json({ error: "ต้นทุนเฉลี่ยไม่ถูกต้อง" }, { status: 400 });
    }
    data.avgCost = cost;
  }

  try {
    const holding = await prisma.holding.update({ where: { id }, data });
    return NextResponse.json(holding);
  } catch {
    return NextResponse.json({ error: "ไม่พบรายการนี้" }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  try {
    await prisma.holding.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "ไม่พบรายการนี้" }, { status: 404 });
  }
}
