"use client";

import { useState } from "react";
import Link from "next/link";
import type { EnrichedHolding } from "@/lib/portfolio";
import { AssetClassBadge } from "@/components/AssetClassBadge";
import { formatMoney, formatNumber, formatPercent, formatTime } from "@/lib/format";
import { ASSET_CLASSES, ASSET_CLASS_LABELS, type AssetClass } from "@/lib/assetClasses";

export function HoldingsTable({
  holdings,
  onDelete,
}: {
  holdings: EnrichedHolding[];
  onDelete: (id: string) => void;
}) {
  const [filter, setFilter] = useState<AssetClass | "ALL">("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = filter === "ALL" ? holdings : holdings.filter((h) => h.assetClass === filter);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`ลบ ${name} ออกจากพอร์ตหรือไม่?`)) return;
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("ALL")}
          className={`rounded-full px-3 py-1 text-sm ${
            filter === "ALL"
              ? "bg-foreground text-background"
              : "bg-black/[.05] dark:bg-white/[.08]"
          }`}
        >
          ทั้งหมด ({holdings.length})
        </button>
        {ASSET_CLASSES.map((ac) => {
          const count = holdings.filter((h) => h.assetClass === ac).length;
          if (count === 0) return null;
          return (
            <button
              key={ac}
              onClick={() => setFilter(ac)}
              className={`rounded-full px-3 py-1 text-sm ${
                filter === ac
                  ? "bg-foreground text-background"
                  : "bg-black/[.05] dark:bg-white/[.08]"
              }`}
            >
              {ASSET_CLASS_LABELS[ac]} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/15 p-10 text-center text-sm text-black/50 dark:border-white/15 dark:text-white/50">
          ยังไม่มีสินทรัพย์ในหมวดนี้
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-black/[.03] text-left text-black/60 dark:bg-white/[.05] dark:text-white/60">
              <tr>
                <th className="px-3 py-2 font-medium">สินทรัพย์</th>
                <th className="px-3 py-2 font-medium">จำนวน</th>
                <th className="px-3 py-2 font-medium">ต้นทุนเฉลี่ย</th>
                <th className="px-3 py-2 font-medium">ราคาปัจจุบัน</th>
                <th className="px-3 py-2 font-medium">มูลค่า</th>
                <th className="px-3 py-2 font-medium">กำไร/ขาดทุน</th>
                <th className="px-3 py-2 font-medium">อัปเดต</th>
                <th className="px-3 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((h) => {
                const plTone =
                  h.pl === null
                    ? ""
                    : h.pl > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : h.pl < 0
                        ? "text-red-600 dark:text-red-400"
                        : "";
                const changeTone =
                  h.quote?.changePercent == null
                    ? "text-black/50 dark:text-white/50"
                    : h.quote.changePercent > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : h.quote.changePercent < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-black/50 dark:text-white/50";
                return (
                  <tr
                    key={h.id}
                    className="border-t border-black/5 align-top dark:border-white/5"
                  >
                    <td className="px-3 py-2">
                      <div className="font-medium">{h.name}</div>
                      <div className="flex items-center gap-2 text-xs text-black/50 dark:text-white/50">
                        <span>{h.symbol}</span>
                        <AssetClassBadge assetClass={h.assetClass} />
                      </div>
                    </td>
                    <td className="px-3 py-2">{formatNumber(h.quantity)}</td>
                    <td className="px-3 py-2">{formatMoney(h.avgCost, h.currency)}</td>
                    <td className="px-3 py-2">
                      {h.quote?.error ? (
                        <span className="text-xs text-red-500" title={h.quote.error}>
                          ดึงราคาไม่สำเร็จ
                        </span>
                      ) : (
                        <div>
                          <div>{formatMoney(h.price, h.quote?.currency ?? h.currency)}</div>
                          <div className={`text-xs ${changeTone}`}>
                            {formatPercent(h.quote?.changePercent ?? null)}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">{formatMoney(h.marketValue, h.currency)}</td>
                    <td className={`px-3 py-2 ${plTone}`}>
                      <div>{h.pl === null ? "—" : formatMoney(h.pl, h.currency)}</div>
                      <div className="text-xs">{formatPercent(h.plPercent)}</div>
                    </td>
                    <td className="px-3 py-2 text-xs text-black/50 dark:text-white/50">
                      {formatTime(h.quote?.asOf)}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <Link
                          href={`/holdings/${h.id}/edit`}
                          className="rounded-md border border-black/10 px-2 py-1 text-xs hover:bg-black/[.04] dark:border-white/10 dark:hover:bg-white/[.06]"
                        >
                          แก้ไข
                        </Link>
                        <button
                          onClick={() => handleDelete(h.id, h.name)}
                          disabled={deletingId === h.id}
                          className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
                        >
                          {deletingId === h.id ? "กำลังลบ..." : "ลบ"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
