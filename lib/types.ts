import type { AssetClass } from "@/lib/assetClasses";

export type Holding = {
  id: string;
  assetClass: AssetClass;
  symbol: string;
  name: string;
  quantity: number;
  avgCost: number;
  currency: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PriceQuote = {
  symbol: string;
  price: number | null;
  previousClose: number | null;
  changePercent: number | null;
  currency: string | null;
  asOf: string | null;
  error?: string;
};

export type PricesResponse = {
  quotes: Record<string, PriceQuote>;
  fetchedAt: string;
};
