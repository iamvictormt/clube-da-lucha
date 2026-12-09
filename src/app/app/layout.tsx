import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { BottomNav } from "@/components/bottom-nav";
import { getCustomer } from "@/lib/dal";
import { formatPoints } from "@/lib/format";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-28">
      <header className="mx-auto flex max-w-lg items-center justify-between px-5 pt-5">
        <Wordmark href="/app" />
        <Suspense fallback={null}>
          <PointsChip />
        </Suspense>
      </header>
      <main className="mx-auto max-w-lg px-5 pt-4">{children}</main>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

async function PointsChip() {
  const me = await getCustomer();
  if (!me) return null;
  return (
    <Link href="/app/pontos" className="rounded-full bg-card px-3 py-1.5 text-sm font-bold shadow-[var(--shadow-soft)]">
      {formatPoints(me.points)} pts
    </Link>
  );
}
