import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TransactionsPanel } from "@/components/TransactionsPanel";

export default async function TransactionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const holding = await prisma.holding.findUnique({ where: { id } });
  if (!holding) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="mb-1 text-2xl font-semibold">ประวัติธุรกรรม</h1>
      <p className="mb-6 text-sm text-black/50 dark:text-white/50">
        {holding.name} ({holding.symbol})
      </p>
      <TransactionsPanel
        holding={{
          ...holding,
          createdAt: holding.createdAt.toISOString(),
          updatedAt: holding.updatedAt.toISOString(),
        }}
      />
    </div>
  );
}
