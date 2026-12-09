import Link from "next/link";
import { Suspense } from "react";
import { approveClaim } from "@/app/actions/admin";
import { Empty, PageHeader, Panel, Row } from "@/components/admin-ui";
import { ClaimStatusTag } from "@/components/claim-status";
import { requireAdmin } from "@/lib/admin";
import { getAchievements } from "@/lib/collection";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { CancelClaim } from "./cancel-claim";

export default function ClaimsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Dia a dia"
        title="Recompensas"
        description="Pedidos de quem completou uma conquista. Ao aprovar, a insígnia especial é entregue e o membro recebe um e-mail."
      />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Claims />
      </Suspense>
    </>
  );
}

async function Claims() {
  await requireAdmin(["MODERATOR"]);
  const [requested, history] = await Promise.all([
    db.rewardClaim.findMany({ where: { status: "REQUESTED" }, orderBy: { requestedAt: "asc" }, include: { customer: true, achievement: true } }),
    db.rewardClaim.findMany({
      where: { status: { not: "REQUESTED" } },
      orderBy: { availableAt: "desc" },
      take: 50,
      include: { customer: true, achievement: true, approvedBy: { select: { name: true } } },
    }),
  ]);
  // Confere de novo se a coleção ainda está completa (uma peça pode ter sido desativada).
  const checks = await Promise.all(
    requested.map(async (c) => {
      const a = (await getAchievements(c.customerId)).find((x) => x.id === c.achievementId);
      return a ? a.have >= a.total : false;
    }),
  );

  return (
    <div className="space-y-6">
      <Panel title={`Esperando aprovação · ${requested.length}`}>
        {requested.length === 0 ? (
          <Empty>Nada na fila. 🎉</Empty>
        ) : (
          <ul className="grid gap-3 xl:grid-cols-2">
            {requested.map((c, i) => (
              <li key={c.id} className="rounded-2xl bg-cream/70 p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mustard text-2xl" aria-hidden="true">
                    {c.achievement.badgeEmoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-black leading-tight">{c.achievement.name}</p>
                    <p className="text-sm">
                      <Link href={`/admin/membros/${c.customerId}`} className="font-bold text-wine underline-offset-2 hover:underline">
                        {c.customer.nickname}
                      </Link>{" "}
                      <span className="text-muted">· pediu em {formatDateTime(c.requestedAt!)}</span>
                    </p>
                    <p className={`mt-1 text-sm font-bold ${checks[i] ? "text-leaf" : "text-wine"}`}>
                      {checks[i] ? "✓ Coleção completa conferida" : "✗ A coleção não está mais completa"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={approveClaim} className="flex-1 sm:flex-none">
                    <input type="hidden" name="claimId" value={c.id} />
                    <button type="submit" className="btn btn-wine btn-sm w-full" disabled={!checks[i]}>
                      Aprovar e entregar
                    </button>
                  </form>
                  <CancelClaim claimId={c.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Histórico" subtitle="Últimas 50 recompensas liberadas">
        {history.length === 0 ? (
          <Empty>Nenhuma recompensa ainda.</Empty>
        ) : (
          <ul>
            {history.map((c) => (
              <Row key={c.id}>
                <span className="text-2xl" aria-hidden="true">
                  {c.achievement.badgeEmoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    {c.customer.nickname} <span className="font-normal text-muted">· {c.achievement.name}</span>
                  </span>
                  <span className="block text-xs text-muted">
                    Liberada em {formatDateTime(c.availableAt)}
                    {c.approvedBy && ` · aprovada por ${c.approvedBy.name} em ${formatDateTime(c.approvedAt!)}`}
                    {c.cancelReason && ` · motivo: ${c.cancelReason}`}
                  </span>
                </span>
                <ClaimStatusTag status={c.status} />
              </Row>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
