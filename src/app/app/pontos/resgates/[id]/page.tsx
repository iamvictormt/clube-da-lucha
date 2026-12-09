import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelRedemption } from "@/app/actions/points";
import { Qr } from "@/components/qr";
import { RedemptionTag } from "@/components/points-ui";
import { RewardPhoto } from "@/components/brand";
import { uploadUrl } from "@/lib/uploads";
import { requireCustomer } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatDateTime, formatPoints } from "@/lib/format";
import { Countdown } from "./countdown";

export const metadata: Metadata = { title: "Código do resgate" };

export default function RedemptionPage({ params }: PageProps<"/app/pontos/resgates/[id]">) {
  return (
    <>
      <Link href="/app/pontos/resgates" className="text-sm font-bold text-muted">
        ← Resgates
      </Link>
      <Suspense fallback={<div className="card mt-5 h-[28rem] animate-pulse" />}>
        <Ticket params={params} />
      </Suspense>
    </>
  );
}

async function Ticket({ params }: { params: PageProps<"/app/pontos/resgates/[id]">["params"] }) {
  const [{ id }, me] = await Promise.all([params, requireCustomer("/app/pontos/resgates")]);
  const r = await db.redemption.findFirst({ where: { id, customerId: me.id }, include: { reward: true, store: true } });
  if (!r) notFound();
  const pending = r.status === "PENDING";
  return (
    <div className="mt-5">
      <div className="card overflow-hidden p-0 text-center">
        <div className={`px-6 py-5 ${pending ? "bg-wine text-white" : "bg-line"}`}>
          <RewardPhoto src={uploadUrl(r.reward.image)} name={r.reward.name} size={88} className="shadow-[var(--shadow-soft)] ring-4 ring-white/70" />
          <h1 className="mt-2 text-2xl font-black">{r.reward.name}</h1>
          <p className="text-sm opacity-80">{formatPoints(r.pointsSpent)} pontos</p>
        </div>
        <div className="flex flex-col items-center p-6">
          <RedemptionTag status={r.status} />
          {pending ? (
            <>
              <p className="mt-3 text-sm text-muted">Mostre este código no caixa</p>
              <Qr value={r.code} className="mt-3 w-48 [&_svg]:h-auto [&_svg]:w-full" />
              <p className="mt-3 font-mono text-4xl font-bold tracking-[0.25em]">{r.code}</p>
              <Countdown expiresAt={r.expiresAt.toISOString()} />
            </>
          ) : (
            <p className="mt-4 text-muted">
              {r.status === "USED" && `Usado em ${formatDateTime(r.usedAt!)}${r.store ? ` na ${r.store.name}` : ""}.`}
              {r.status === "CANCELED" && "Cancelado. Os pontos voltaram para sua conta."}
              {r.status === "EXPIRED" && "Venceu. Os pontos voltaram para sua conta."}
            </p>
          )}
        </div>
      </div>
      {pending && (
        <form action={cancelRedemption} className="mt-4 text-center">
          <input type="hidden" name="redemptionId" value={r.id} />
          <button type="submit" className="text-sm font-bold text-muted underline">
            Cancelar e devolver os pontos
          </button>
        </form>
      )}
    </div>
  );
}
