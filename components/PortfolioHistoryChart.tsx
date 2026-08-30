"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { jsonFetcher } from "@/lib/swr";
import { formatMoney } from "@/lib/format";
import type { PortfolioSnapshot } from "@/lib/types";

export function PortfolioHistoryChart({ currencies }: { currencies: string[] }) {
  const { data: snapshots } = useSWR<PortfolioSnapshot[]>(
    "/api/portfolio/history?days=90",
    jsonFetcher
  );
  const [currency, setCurrency] = useState(currencies[0]);
  const activeCurrency = currencies.includes(currency) ? currency : currencies[0];

  const points = useMemo(
    () =>
      (snapshots ?? [])
        .filter((s) => s.currency === activeCurrency)
        .map((s) => ({ date: s.date, value: s.totalValue, cost: s.totalCost })),
    [snapshots, activeCurrency]
  );

  if (currencies.length === 0) return null;

  return (
    <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-black/60 dark:text-white/60">มูลค่าพอร์ตย้อนหลัง</p>
        {currencies.length > 1 && (
          <div className="flex gap-1">
            {currencies.map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`rounded-full px-2.5 py-1 text-xs ${
                  c === activeCurrency
                    ? "bg-foreground text-background"
                    : "bg-black/[.05] dark:bg-white/[.08]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
      {!snapshots ? (
        <p className="py-10 text-center text-sm text-black/40 dark:text-white/40">กำลังโหลด...</p>
      ) : points.length < 2 ? (
        <p className="py-10 text-center text-sm text-black/40 dark:text-white/40">
          ยังไม่มีข้อมูลย้อนหลังเพียงพอ ระบบจะบันทึกมูลค่าพอร์ตให้อัตโนมัติทุกวัน
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={points}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={24} />
            <YAxis
              tick={{ fontSize: 11 }}
              width={70}
              tickFormatter={(v) => formatMoney(Number(v), activeCurrency)}
            />
            <Tooltip
              formatter={(value) => formatMoney(Number(value), activeCurrency)}
              contentStyle={{ fontSize: 12 }}
            />
            <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
            <Line
              type="monotone"
              dataKey="cost"
              stroke="#9ca3af"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
