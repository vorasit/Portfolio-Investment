"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import type { CurrencyGroup } from "@/lib/portfolio";
import { ASSET_CLASS_LABELS, type AssetClass } from "@/lib/assetClasses";
import { formatMoney, formatPercent } from "@/lib/format";

const CHART_COLORS: Record<AssetClass, string> = {
  STOCK: "#3b82f6",
  FUND: "#a855f7",
  MINERAL: "#f59e0b",
  BOND: "#10b981",
  CRYPTO: "#f97316",
};

function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "up" | "down" | "neutral";
}) {
  const toneClass =
    tone === "up"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "down"
        ? "text-red-600 dark:text-red-400"
        : "";
  return (
    <div className="rounded-xl border border-black/10 bg-black/[.02] p-4 dark:border-white/10 dark:bg-white/[.03]">
      <p className="text-sm text-black/60 dark:text-white/60">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</p>
      {sub && <p className={`mt-0.5 text-sm ${toneClass}`}>{sub}</p>}
    </div>
  );
}

export function PortfolioSummary({ group }: { group: CurrencyGroup }) {
  const allocation = Object.entries(
    group.holdings.reduce<Record<string, number>>((acc, h) => {
      const value = h.marketValue ?? h.costBasis;
      acc[h.assetClass] = (acc[h.assetClass] ?? 0) + value;
      return acc;
    }, {})
  ).map(([assetClass, value]) => ({
    name: ASSET_CLASS_LABELS[assetClass as AssetClass],
    assetClass: assetClass as AssetClass,
    value,
  }));

  const plTone = group.totalPl > 0 ? "up" : group.totalPl < 0 ? "down" : "neutral";

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-2">
        <StatCard label="มูลค่าปัจจุบัน" value={formatMoney(group.totalValue, group.currency)} />
        <StatCard label="ต้นทุนรวม" value={formatMoney(group.totalCost, group.currency)} />
        <StatCard
          label="กำไร/ขาดทุน"
          value={formatMoney(group.totalPl, group.currency)}
          sub={formatPercent(group.totalPlPercent)}
          tone={plTone}
        />
      </div>
      <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
        <p className="mb-2 text-sm text-black/60 dark:text-white/60">
          สัดส่วนสินทรัพย์ ({group.currency})
        </p>
        {allocation.length === 0 ? (
          <p className="py-8 text-center text-sm text-black/40 dark:text-white/40">
            ยังไม่มีข้อมูล
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={allocation}
                dataKey="value"
                nameKey="name"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
              >
                {allocation.map((entry) => (
                  <Cell key={entry.assetClass} fill={CHART_COLORS[entry.assetClass]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => formatMoney(Number(value), group.currency)}
                contentStyle={{ fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
