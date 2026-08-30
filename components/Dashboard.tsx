"use client";

import { useRef, useState } from "react";
import useSWR from "swr";
import { jsonFetcher } from "@/lib/swr";
import { enrichHoldings, groupByCurrency, convertGroupsToTotal } from "@/lib/portfolio";
import type { Holding, PricesResponse } from "@/lib/types";
import { PortfolioSummary } from "@/components/PortfolioSummary";
import { HoldingsTable } from "@/components/HoldingsTable";
import { PortfolioHistoryChart } from "@/components/PortfolioHistoryChart";
import { formatMoney, formatPercent, formatTime } from "@/lib/format";
import type { FxRates } from "@/lib/fx";

const PRICE_REFRESH_MS = 15000;
const HOLDINGS_REFRESH_MS = 30000;
const DISPLAY_CURRENCIES = ["USD", "THB", "EUR", "JPY", "GBP"];

export function Dashboard() {
  const {
    data: holdings,
    error: holdingsError,
    mutate: mutateHoldings,
  } = useSWR<Holding[]>("/api/holdings", jsonFetcher, {
    refreshInterval: HOLDINGS_REFRESH_MS,
  });

  const {
    data: pricesData,
    isLoading: pricesLoading,
    mutate: mutatePrices,
  } = useSWR<PricesResponse>("/api/prices", jsonFetcher, {
    refreshInterval: PRICE_REFRESH_MS,
    revalidateOnFocus: true,
  });

  const enriched = enrichHoldings(holdings ?? [], pricesData?.quotes ?? {});
  const groups = groupByCurrency(enriched);
  const currencies = Array.from(
    new Set([...groups.map((g) => g.currency), ...DISPLAY_CURRENCIES])
  );

  const [displayCurrency, setDisplayCurrency] = useState<string | null>(null);
  const targetCurrency = displayCurrency ?? groups[0]?.currency ?? "USD";

  const { data: fxData } = useSWR<{ to: string; rates: FxRates }>(
    groups.length > 1
      ? `/api/fx?to=${targetCurrency}&from=${groups.map((g) => g.currency).join(",")}`
      : null,
    jsonFetcher,
    { refreshInterval: 60 * 60 * 1000 }
  );

  const grandTotal =
    groups.length > 1 && fxData
      ? convertGroupsToTotal(groups, targetCurrency, fxData.rates)
      : null;

  const failedHoldings = enriched.filter((h) => h.quote?.error);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  async function handleDelete(id: string) {
    await fetch(`/api/holdings/${id}`, { method: "DELETE" });
    mutateHoldings();
    mutatePrices();
  }

  async function handleImportFile(file: File) {
    setImporting(true);
    setImportMessage(null);
    try {
      const csv = await file.text();
      const res = await fetch("/api/holdings/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "นำเข้าไม่สำเร็จ");
      const parts = [`นำเข้าสำเร็จ ${data.imported} รายการ`];
      if (data.errors?.length) parts.push(`ข้าม ${data.errors.length} รายการที่ไม่ถูกต้อง`);
      setImportMessage(parts.join(" • "));
      mutateHoldings();
      mutatePrices();
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : "นำเข้าไม่สำเร็จ");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  if (holdingsError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-red-600">โหลดข้อมูลพอร์ตไม่สำเร็จ กรุณาลองใหม่</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">ภาพรวมพอร์ตการลงทุน</h1>
          <p className="text-sm text-black/50 dark:text-white/50">
            ราคาสินทรัพย์อัปเดตอัตโนมัติทุก {PRICE_REFRESH_MS / 1000} วินาที
            {pricesData && ` • อัปเดตล่าสุด ${formatTime(pricesData.fetchedAt)}`}
            {pricesLoading && " • กำลังอัปเดต..."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download, not a page route */}
          <a
            href="/api/holdings/export"
            className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/[.04] dark:border-white/10 dark:hover:bg-white/[.06]"
          >
            ส่งออก CSV
          </a>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/[.04] disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/[.06]"
          >
            {importing ? "กำลังนำเข้า..." : "นำเข้า CSV"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImportFile(file);
            }}
          />
          <button
            onClick={() => mutatePrices()}
            className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/[.04] dark:border-white/10 dark:hover:bg-white/[.06]"
          >
            รีเฟรชราคา
          </button>
        </div>
      </div>

      {importMessage && (
        <p className="text-sm text-black/60 dark:text-white/60">{importMessage}</p>
      )}

      {failedHoldings.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          ดึงราคาไม่สำเร็จ {failedHoldings.length} รายการ:{" "}
          {failedHoldings.map((h) => h.symbol).join(", ")}
        </div>
      )}

      {!holdings ? (
        <p className="text-sm text-black/50 dark:text-white/50">กำลังโหลด...</p>
      ) : holdings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/15 p-12 text-center dark:border-white/15">
          <p className="mb-3 text-black/60 dark:text-white/60">
            ยังไม่มีสินทรัพย์ในพอร์ต เริ่มเพิ่มหุ้น กองทุน แร่ พันธบัตร หรือคริปโตของคุณ
          </p>
          <a
            href="/holdings/new"
            className="inline-block rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            + เพิ่มสินทรัพย์แรกของคุณ
          </a>
        </div>
      ) : (
        <>
          {grandTotal && (
            <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm text-black/60 dark:text-white/60">
                  มูลค่ารวมทั้งหมด (แปลงค่าโดยประมาณ)
                </p>
                <select
                  value={targetCurrency}
                  onChange={(e) => setDisplayCurrency(e.target.value)}
                  className="rounded-lg border border-black/15 bg-transparent px-2 py-1 text-xs outline-none dark:border-white/15"
                >
                  {currencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-2xl font-semibold">
                {formatMoney(grandTotal.totalValue, grandTotal.currency)}
              </p>
              <p
                className={`text-sm ${
                  grandTotal.totalPl > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : grandTotal.totalPl < 0
                      ? "text-red-600 dark:text-red-400"
                      : "text-black/50 dark:text-white/50"
                }`}
              >
                {formatMoney(grandTotal.totalPl, grandTotal.currency)} (
                {formatPercent(grandTotal.totalPlPercent)})
              </p>
              {grandTotal.unconvertedCurrencies.length > 0 && (
                <p className="mt-1 text-xs text-black/40 dark:text-white/40">
                  ไม่สามารถแปลงสกุลเงิน: {grandTotal.unconvertedCurrencies.join(", ")}
                </p>
              )}
            </div>
          )}

          <PortfolioHistoryChart currencies={groups.map((g) => g.currency)} />

          <div className="space-y-6">
            {groups.map((group) => (
              <PortfolioSummary key={group.currency} group={group} />
            ))}
          </div>
          <HoldingsTable holdings={enriched} onDelete={handleDelete} />
        </>
      )}
    </div>
  );
}
