import Link from "next/link";

export function NavBar() {
  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">📊</span>
          <span>พอร์ตการลงทุนของฉัน</span>
        </Link>
        <nav className="flex items-center gap-3">
          <Link
            href="/holdings/new"
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90"
          >
            + เพิ่มสินทรัพย์
          </Link>
        </nav>
      </div>
    </header>
  );
}
