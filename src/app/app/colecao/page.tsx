import type { Metadata } from "next";
import { Suspense } from "react";
import { requestReward } from "@/app/actions/collection";
import { Badge, Progress, ItemIcon } from "@/components/brand";
import { ClaimStatusTag } from "@/components/claim-status";
import { requireCustomer } from "@/lib/dal";
import { getAchievements, getCollectionProgress } from "@/lib/collection";
import { formatDate } from "@/lib/format";
import { uploadUrl } from "@/lib/uploads";

export const metadata: Metadata = { title: "Coleção" };

export default function CollectionPage() {
  return (
    <>
      <h1 className="text-3xl font-black tracking-tight">Coleção</h1>
      <Suspense fallback={<div className="card mt-5 h-96 animate-pulse" />}>
        <Collection />
      </Suspense>
    </>
  );
}

async function Collection() {
  const me = await requireCustomer("/app/colecao");
  const [progress, achievements] = await Promise.all([getCollectionProgress(me.id), getAchievements(me.id)]);

  return (
    <div className="mt-5 space-y-6">
      <section className="card p-5">
        <h2 className="eyebrow text-lg">Conquistas e recompensas</h2>
        <ul className="mt-3 space-y-4">
          {achievements.map((a) => {
            const status = a.claim?.status ?? "LOCKED";
            return (
              <li key={a.id} className="flex gap-4">
                <Badge emoji={a.badgeEmoji} owned={status === "DELIVERED"} tone={1} size={52} label={a.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">{a.name}</p>
                    <ClaimStatusTag status={status} />
                  </div>
                  <p className="text-sm text-muted">{a.description}</p>
                  {status === "LOCKED" && (
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1">
                        <Progress value={a.have} total={a.total} label={`Progresso de ${a.name}`} />
                      </div>
                      <span className="text-sm font-bold">
                        {a.have}/{a.total}
                      </span>
                    </div>
                  )}
                  {status === "AVAILABLE" && a.claim && (
                    <form action={requestReward} className="mt-2">
                      <input type="hidden" name="claimId" value={a.claim.id} />
                      <button type="submit" className="btn btn-wine !py-2 text-sm">
                        Pedir recompensa
                      </button>
                    </form>
                  )}
                  {status === "REQUESTED" && <p className="mt-1 text-sm">Pedido enviado. A equipe vai conferir e liberar.</p>}
                  {status === "DELIVERED" && a.claim?.deliveredAt && (
                    <p className="mt-1 text-sm text-leaf">Insígnia especial entregue em {formatDate(a.claim.deliveredAt)}.</p>
                  )}
                  {status === "CANCELED" && a.claim?.cancelReason && <p className="mt-1 text-sm text-wine">Motivo: {a.claim.cancelReason}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {progress.collections.map((c) => (
        <section key={c.id} id={c.slug} className="card scroll-mt-4 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-bold">{c.name}</h2>
            <span className="font-bold">
              {c.owned}/{c.total}
            </span>
          </div>
          {c.description && <p className="text-sm text-muted">{c.description}</p>}
          <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4">
            {c.items.map((it) => (
              <li key={it.id} className="flex flex-col items-center text-center">
                <ItemIcon src={uploadUrl(it.badgeImage)} name={it.name} owned={!!it.ownedAt} size={64} />
                <span className={`mt-1.5 text-xs leading-tight ${it.ownedAt ? "font-bold" : "text-muted"}`}>{it.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
