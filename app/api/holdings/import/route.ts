import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseCsv } from "@/lib/csv";
import { isAssetClass, type AssetClass } from "@/lib/assetClasses";

const EXPECTED_HEADER = ["assetClass", "symbol", "name", "quantity", "avgCost", "currency", "note"];

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const csv = typeof body?.csv === "string" ? body.csv : null;
  if (!csv) {
    return NextResponse.json({ error: "ไม่พบข้อมูล CSV" }, { status: 400 });
  }

  const rows = parseCsv(csv);
  if (rows.length === 0) {
    return NextResponse.json({ error: "ไฟล์ CSV ว่างเปล่า" }, { status: 400 });
  }

  const header = rows[0].map((h) => h.trim());
  const isHeaderRow = EXPECTED_HEADER.every((col, i) => header[i] === col);
  const dataRows = isHeaderRow ? rows.slice(1) : rows;

  const errors: string[] = [];
  const toCreate: {
    assetClass: AssetClass;
    symbol: string;
    name: string;
    quantity: number;
    avgCost: number;
    currency: string;
    note: string | null;
  }[] = [];

  dataRows.forEach((row, idx) => {
    const lineNo = idx + (isHeaderRow ? 2 : 1);
    const [assetClass, symbol, name, quantityRaw, avgCostRaw, currency, note] = row;
    if (!isAssetClass(assetClass)) {
      errors.push(`บรรทัด ${lineNo}: ประเภทสินทรัพย์ "${assetClass}" ไม่ถูกต้อง`);
      return;
    }
    const quantity = Number(quantityRaw);
    const avgCost = Number(avgCostRaw);
    if (!symbol?.trim() || !name?.trim()) {
      errors.push(`บรรทัด ${lineNo}: ต้องระบุสัญลักษณ์และชื่อสินทรัพย์`);
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      errors.push(`บรรทัด ${lineNo}: จำนวนต้องมากกว่า 0`);
      return;
    }
    if (!Number.isFinite(avgCost) || avgCost < 0) {
      errors.push(`บรรทัด ${lineNo}: ต้นทุนเฉลี่ยไม่ถูกต้อง`);
      return;
    }
    toCreate.push({
      assetClass,
      symbol: symbol.trim(),
      name: name.trim(),
      quantity,
      avgCost,
      currency: currency?.trim() || "USD",
      note: note?.trim() || null,
    });
  });

  if (toCreate.length > 0) {
    await prisma.holding.createMany({ data: toCreate });
  }

  return NextResponse.json({ imported: toCreate.length, errors });
}
