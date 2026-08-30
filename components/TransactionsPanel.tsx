"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { jsonFetcher } from "@/lib/swr";
import { formatMoney, formatNumber } from "@/lib/format";
import type { Holding, Transaction, TransactionType } from "@/lib/types";

export function TransactionsPanel({ holding }: { holding: Holding }) {
  const {
    data: transactions,
    error,
    mutate,
  } = useSWR<Transaction[]>(`/api/holdings/${holding.id}/transactions`, jsonFetcher);
  const { data: currentHolding, mutate: mutateHolding } = useSWR<Holding>(
    `/api/holdings/${holding.id}`,
    jsonFetcher,
    { fallbackData: holding }
  );

  const [type, setType] = useState<TransactionType>("BUY");
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const displayHolding = currentHolding ?? holding;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const qty = Number(quantity);
    const px = Number(price);
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError("จำนวนต้องมากกว่า 0");
      return;
    }
    if (!Number.isFinite(px) || px < 0) {
      setFormError("ราคาต่อหน่วยไม่ถูกต้อง");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/holdings/${holding.id}/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, quantity: qty, price: px, date, note: note.trim() || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "บันทึกไม่สำเร็จ");
      setQuantity("");
      setPrice("");
      setNote("");
      mutate();
      mutateHolding();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <p className="text-sm text-black/60 dark:text-white/60">จำนวนคงเหลือ</p>
          <p className="mt-1 text-xl font-semibold">{formatNumber(displayHolding.quantity)}</p>
        </div>
        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <p className="text-sm text-black/60 dark:text-white/60">ต้นทุนเฉลี่ย</p>
          <p className="mt-1 text-xl font-semibold">
            {formatMoney(displayHolding.avgCost, displayHolding.currency)}
          </p>
        </div>
        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <p className="text-sm text-black/60 dark:text-white/60">กำไร/ขาดทุนที่รับรู้แล้ว</p>
          <p
            className={`mt-1 text-xl font-semibold ${
              displayHolding.realizedPl > 0
                ? "text-emerald-600 dark:text-emerald-400"
                : displayHolding.realizedPl < 0
                  ? "text-red-600 dark:text-red-400"
                  : ""
            }`}
          >
            {formatMoney(displayHolding.realizedPl, displayHolding.currency)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-black/10 p-4 dark:border-white/10"
      >
        <h2 className="text-sm font-medium">บันทึกธุรกรรมใหม่</h2>
        <div className="flex gap-2">
          {(["BUY", "SELL"] as const).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setType(t)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                type === t
                  ? t === "BUY"
                    ? "bg-emerald-600 text-white"
                    : "bg-red-600 text-white"
                  : "bg-black/[.05] dark:bg-white/[.08]"
              }`}
            >
              {t === "BUY" ? "ซื้อ" : "ขาย"}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">จำนวน</label>
            <input
              type="number"
              step="any"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">ราคาต่อหน่วย</label>
            <input
              type="number"
              step="any"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">วันที่</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">หมายเหตุ (ถ้ามี)</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
            />
          </div>
        </div>
        {formError && <p className="text-sm text-red-600">{formError}</p>}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background disabled:opacity-50"
          >
            {submitting ? "กำลังบันทึก..." : "บันทึกธุรกรรม"}
          </button>
          <Link
            href="/"
            className="rounded-lg border border-black/15 px-5 py-2.5 text-sm dark:border-white/15"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </form>

      <div>
        <h2 className="mb-2 text-sm font-medium">รายการธุรกรรม</h2>
        {error ? (
          <p className="text-sm text-red-600">โหลดประวัติธุรกรรมไม่สำเร็จ</p>
        ) : !transactions ? (
          <p className="text-sm text-black/50 dark:text-white/50">กำลังโหลด...</p>
        ) : transactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/15 p-8 text-center text-sm text-black/50 dark:border-white/15 dark:text-white/50">
            ยังไม่มีธุรกรรม
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="bg-black/[.03] text-left text-black/60 dark:bg-white/[.05] dark:text-white/60">
                <tr>
                  <th className="px-3 py-2 font-medium">วันที่</th>
                  <th className="px-3 py-2 font-medium">ประเภท</th>
                  <th className="px-3 py-2 font-medium">จำนวน</th>
                  <th className="px-3 py-2 font-medium">ราคา</th>
                  <th className="px-3 py-2 font-medium">มูลค่า</th>
                  <th className="px-3 py-2 font-medium">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-t border-black/5 dark:border-white/5">
                    <td className="px-3 py-2">{new Date(t.date).toLocaleDateString("th-TH")}</td>
                    <td className="px-3 py-2">
                      <span
                        className={
                          t.type === "BUY"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        }
                      >
                        {t.type === "BUY" ? "ซื้อ" : "ขาย"}
                      </span>
                    </td>
                    <td className="px-3 py-2">{formatNumber(t.quantity)}</td>
                    <td className="px-3 py-2">{formatMoney(t.price, holding.currency)}</td>
                    <td className="px-3 py-2">{formatMoney(t.quantity * t.price, holding.currency)}</td>
                    <td className="px-3 py-2 text-black/60 dark:text-white/60">{t.note ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
