import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { HoldingForm } from "@/components/HoldingForm";

export default async function EditHoldingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const holding = await prisma.holding.findUnique({ where: { id } });
  if (!holding) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-semibold">แก้ไขสินทรัพย์</h1>
      <HoldingForm
        initial={{
          ...holding,
          createdAt: holding.createdAt.toISOString(),
          updatedAt: holding.updatedAt.toISOString(),
        }}
      />
    </div>
  );
}
