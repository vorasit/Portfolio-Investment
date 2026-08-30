import { prisma } from "@/lib/prisma";
import type { CurrencyGroup } from "@/lib/portfolio";

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Upserts today's portfolio value per currency so the dashboard can chart a
 * value-over-time history. Called opportunistically from the prices poll —
 * today's row keeps updating intraday, and once the date rolls over it
 * becomes a frozen historical data point.
 */
export async function recordDailySnapshot(groups: CurrencyGroup[]): Promise<void> {
  const date = todayKey();
  await Promise.all(
    groups.map((group) =>
      prisma.portfolioSnapshot.upsert({
        where: { date_currency: { date, currency: group.currency } },
        create: {
          date,
          currency: group.currency,
          totalValue: group.totalValue,
          totalCost: group.totalCost,
          totalPl: group.totalPl,
        },
        update: {
          totalValue: group.totalValue,
          totalCost: group.totalCost,
          totalPl: group.totalPl,
        },
      })
    )
  );
}
