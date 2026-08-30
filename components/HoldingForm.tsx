"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ASSET_CLASSES,
  ASSET_CLASS_LABELS,
  ASSET_CLASS_EXAMPLES,
  type AssetClass,
} from "@/lib/assetClasses";
import type { Holding } from "@/lib/types";

type SearchResult = { symbol: string; name: string; extra?: string };

const CURRENCIES = ["USD", "THB", "EUR", "JPY", "GBP", "HKD", "SGD"];

export function HoldingForm({ initial }: { initial?: Holding }) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [assetClass, setAssetClass] = useState<AssetClass>(initial?.assetClass ?? "STOCK");
  const [symbol, setSymbol] = useState(initial?.symbol ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [quantity, setQuantity] = useState(initial?.quantity?.toString() ?? "");
  const [avgCost, setAvgCost] = useState(initial?.avgCost?.toString() ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");
  const [note, setNote] = useState(initial?.note ?? "");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 1) {
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&assetClass=${assetClass}`
        );
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, assetClass]);

  function pickResult(r: SearchResult) {
    setSymbol(r.symbol);
    setName(r.name);
    setQuery(r.name);
    setShowResults(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!symbol.trim() || !name.trim()) {
      setError("กรุณาเลือกหรือระบุสินทรัพย์ให้ครบถ้วน");
      return;
    }
    const qty = Number(quantity);
    const cost = Number(avgCost);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError("จำนวนต้องมากกว่า 0");
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      setError("ต้นทุนเฉลี่ยไม่ถูกต้อง");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        assetClass,
        symbol: symbol.trim(),
        name: name.trim(),
        quantity: qty,
        avgCost: cost,
        currency,
        note: note.trim() || null,
      };
      const res = await fetch(
        isEdit ? `/api/holdings/${initial!.id}` : "/api/holdings",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "บันทึกไม่สำเร็จ");
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1 block text-sm font-medium">ประเภทสินทรัพย์</label>
        <div className="flex flex-wrap gap-2">
          {ASSET_CLASSES.map((ac) => (
            <button
              type="button"
              key={ac}
              onClick={() => {
                setAssetClass(ac);
                setResults([]);
              }}
              className={`rounded-full px-3 py-1.5 text-sm ${
                assetClass === ac
                  ? "bg-foreground text-background"
                  : "bg-black/[.05] dark:bg-white/[.08]"
              }`}
            >
              {ASSET_CLASS_LABELS[ac]}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <label className="mb-1 block text-sm font-medium">
          ค้นหาสินทรัพย์ <span className="font-normal text-black/40">({ASSET_CLASS_EXAMPLES[assetClass]})</span>
        </label>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          placeholder="พิมพ์ชื่อหรือสัญลักษณ์เพื่อค้นหา..."
          className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
        />
        {showResults && query.trim().length > 0 && (searching || results.length > 0) && (
          <div className="absolute z-10 mt-1 w-full max-h-64 overflow-y-auto rounded-lg border border-black/10 bg-background shadow-lg dark:border-white/10">
            {searching && (
              <p className="px-3 py-2 text-xs text-black/40">กำลังค้นหา...</p>
            )}
            {results.map((r) => (
              <button
                type="button"
                key={r.symbol}
                onClick={() => pickResult(r)}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-black/[.04] dark:hover:bg-white/[.06]"
              >
                <span className="font-medium">{r.symbol}</span>
                <span className="ml-2 text-black/60 dark:text-white/60">{r.name}</span>
                {r.extra && <span className="ml-2 text-xs text-black/40">{r.extra}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">สัญลักษณ์ (Symbol)</label>
          <input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            required
            className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">ชื่อสินทรัพย์</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          />
        </div>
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
          <label className="mb-1 block text-sm font-medium">ต้นทุนเฉลี่ยต่อหน่วย</label>
          <input
            type="number"
            step="any"
            min="0"
            value={avgCost}
            onChange={(e) => setAvgCost(e.target.value)}
            required
            className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">สกุลเงิน</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background disabled:opacity-50"
        >
          {submitting ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มสินทรัพย์"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="rounded-lg border border-black/15 px-5 py-2.5 text-sm dark:border-white/15"
        >
          ยกเลิก
        </button>
      </div>
    </form>
  );
}
