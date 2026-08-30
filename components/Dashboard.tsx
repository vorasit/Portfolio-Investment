"use client";

import useSWR from "swr";
import { jsonFetcher } from "@/lib/swr";
import { enrichHoldings, groupByCurrency } from "@/lib/portfolio";
import type { Holding, PricesResponse } from "@/lib/types";
import { PortfolioSummary } from "@/components/PortfolioSummary";
import { HoldingsTable } from "@/components/HoldingsTable";
import { formatTime } from "@/lib/format";

const PRICE_REFRESH_MS = 15000;
const HOLDINGS_REFRESH_MS = 30000;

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

  async function handleDelete(id: string) {
    await fetch(`/api/holdings/${id}`, { method: "DELETE" });
    mutateHoldings();
    mutatePrices();
  }

  if (holdingsError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-red-600">โหลดข้อมูลพอร์ตไม่สำเร็จ กรุณาลองใหม่</p>
      </div>
    );
  }

  const enriched = enrichHoldings(holdings ?? [], pricesData?.quotes ?? {});
  const groups = groupByCurrency(enriched);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">ภาพรวมพอร์ตการลงทุน</h1>
          <p className="text-sm text-black/50 dark:text-white/50">
            ราคาสินทรัพย์อัปเดตอัตโนมัติทุก {PRICE_REFRESH_MS / 1000} วินาที
            {pricesData && ` • อัปเดตล่าสุด ${formatTime(pricesData.fetchedAt)}`}
            {pricesLoading && " • กำลังอัปเดต..."}
          </p>
        </div>
        <button
          onClick={() => mutatePrices()}
          className="rounded-lg border border-black/10 px-3 py-2 text-sm hover:bg-black/[.04] dark:border-white/10 dark:hover:bg-white/[.06]"
        >
          รีเฟรชราคา
        </button>
      </div>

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
