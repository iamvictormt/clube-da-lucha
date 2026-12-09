import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RedemptionTag } from "@/components/points-ui";
import { RewardPhoto } from "@/components/brand";
import { uploadUrl } from "@/lib/uploads";
import { requireCustomer } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatDateTime, formatPoints } from "@/lib/format";

export const metadata: Metadata = { title: "Resgates" };

export default function RedemptionsPage() {
  return (
    <>
      <Link href="/app/pontos" className="text-sm font-bold text-muted">
        ← Pontos
      </Link>
      <h1 className="mt-2 text-3xl font-black">Resgates</h1>
      <Suspense fallback={<div className="card mt-5 h-64 animate-pulse" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const me = await requireCustomer("/app/pontos/resgates");
  const items = await db.redemption.findMany({ where: { customerId: me.id }, orderBy: { createdAt: "desc" }, include: { reward: true } });
  if (items.length === 0) return <p className="card mt-5 p-6 text-center text-muted">Você ainda não trocou pontos.</p>;
  return (
    <ul className="mt-5 space-y-3">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={`/app/pontos/resgates/${r.id}`} className={`card flex items-center gap-4 p-4 ${r.status === "PENDING" ? "" : "opacity-75"}`}>
            <RewardPhoto src={uploadUrl(r.reward.image)} name={r.reward.name} size={52} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{r.reward.name}</span>
              <span className="block text-sm text-muted">
                {formatDateTime(r.createdAt)} · {formatPoints(r.pointsSpent)} pts
              </span>
            </span>
            <RedemptionTag status={r.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
