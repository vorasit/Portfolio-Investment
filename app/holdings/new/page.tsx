import { HoldingForm } from "@/components/HoldingForm";

export default function NewHoldingPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-semibold">เพิ่มสินทรัพย์ใหม่</h1>
      <HoldingForm />
    </div>
  );
}
