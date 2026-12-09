import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TxList } from "@/components/points-ui";
import { requireCustomer } from "@/lib/dal";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Extrato" };

export default function StatementPage() {
  return (
    <>
      <Link href="/app/pontos" className="text-sm font-bold text-muted">
        ← Pontos
      </Link>
      <h1 className="mt-2 text-3xl font-black">Extrato</h1>
      <Suspense fallback={<div className="card mt-5 h-64 animate-pulse" />}>
        <Statement />
      </Suspense>
    </>
  );
}

async function Statement() {
  const me = await requireCustomer("/app/pontos/extrato");
  const items = await db.pointTransaction.findMany({
    where: { customerId: me.id },
    orderBy: { createdAt: "desc" },
    include: { store: { select: { name: true } } },
  });
  return (
    <section className="card mt-5 px-5 py-2">
      <TxList items={items} />
    </section>
  );
}
