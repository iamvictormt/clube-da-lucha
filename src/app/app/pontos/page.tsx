import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCustomer } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatPoints } from "@/lib/format";
import { POINTS_PER_REAL, REDEMPTION_VALID_HOURS } from "@/lib/rules";
import { RedeemButton } from "./redeem-button";

export const metadata: Metadata = { title: "Pontos" };

export default function PointsPage() {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Points />
    </Suspense>
  );
}

async function Points() {
  const me = await requireCustomer("/app/pontos");
  const [rewards, pending] = await Promise.all([
    db.reward.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { pointsCost: "asc" }] }),
    db.redemption.count({ where: { customerId: me.id, status: "PENDING" } }),
  ]);
  return (
    <div className="space-y-5">
      <section className="card bg-wine p-5 text-white">
        <p className="font-bold text-white/80">Seus pontos</p>
        <p className="text-5xl font-black">{formatPoints(me.points)}</p>
        <p className="mt-2 text-sm text-white/80">
          Cada R$ 1 em compras vale {POINTS_PER_REAL} ponto. Na hora de pagar, informe seu CPF no caixa.
        </p>
      </section>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/app/pontos/resgates" className="btn btn-light">
          Resgates{pending > 0 ? ` (${pending})` : ""}
        </Link>
        <Link href="/app/pontos/extrato" className="btn btn-light">
          Extrato
        </Link>
      </div>
      <section>
        <h1 className="text-2xl font-black">Troque por comida</h1>
        <p className="text-sm text-muted">O código do resgate vale por {REDEMPTION_VALID_HOURS} horas. Se não usar, os pontos voltam.</p>
        <ul className="mt-4 space-y-3">
          {rewards.map((r) => {
            const missing = r.pointsCost - me.points;
            return (
              <li key={r.id} className="card flex items-center gap-4 p-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-cream text-3xl" aria-hidden="true">
                  {r.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{r.name}</p>
                  <p className="text-sm text-muted">{r.description}</p>
                  <p className="mt-1 font-black text-wine">{formatPoints(r.pointsCost)} pts</p>
                </div>
                {missing > 0 ? (
                  <span className="w-24 text-right text-xs font-bold text-muted">faltam {formatPoints(missing)}</span>
                ) : (
                  <RedeemButton rewardId={r.id} name={r.name} />
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
