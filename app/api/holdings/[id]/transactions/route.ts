import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { applyTransaction } from "@/lib/transactions";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const transactions = await prisma.transaction.findMany({
    where: { holdingId: id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(transactions);
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const { type, quantity, price, date, note } = body;

  if (type !== "BUY" && type !== "SELL") {
    return NextResponse.json({ error: "ประเภทธุรกรรมไม่ถูกต้อง" }, { status: 400 });
  }
  const qty = Number(quantity);
  const px = Number(price);
  if (!Number.isFinite(qty) || qty <= 0) {
    return NextResponse.json({ error: "จำนวนต้องมากกว่า 0" }, { status: 400 });
  }
  if (!Number.isFinite(px) || px < 0) {
    return NextResponse.json({ error: "ราคาต่อหน่วยไม่ถูกต้อง" }, { status: 400 });
  }

  const holding = await prisma.holding.findUnique({ where: { id } });
  if (!holding) {
    return NextResponse.json({ error: "ไม่พบรายการนี้" }, { status: 404 });
  }

  const result = applyTransaction(holding, type, qty, px);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const [transaction] = await prisma.$transaction([
    prisma.transaction.create({
      data: {
        holdingId: id,
        type,
        quantity: qty,
        price: px,
        date: date ? new Date(date) : new Date(),
        note: typeof note === "string" && note.trim() ? note.trim() : null,
      },
    }),
    prisma.holding.update({
      where: { id },
      data: {
        quantity: result.quantity,
        avgCost: result.avgCost,
        realizedPl: result.realizedPl,
      },
    }),
  ]);

  return NextResponse.json(transaction, { status: 201 });
}
