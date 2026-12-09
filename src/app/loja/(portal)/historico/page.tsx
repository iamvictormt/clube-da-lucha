import { Suspense } from "react";
import { Chip, Empty, PageHeader, Panel, Stat } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatMoney, formatPoints, hoursAgo } from "@/lib/format";
import { requireStoreUser } from "@/lib/store";
import { canCancel, holderName } from "@/lib/store-ops";
import { undoAction } from "@/app/actions/store";
import { UndoButton } from "@/components/undo-button";

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Loja"
        title="Histórico"
        description="Os lançamentos dos últimos 7 dias nesta loja."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <History />
      </Suspense>
    </>
  );
}

const day = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  timeZone: "America/Sao_Paulo",
});
const hour = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

async function History() {
  const me = await requireStoreUser();
  const since = hoursAgo(24 * 7);
  const txs = await db.pointTransaction.findMany({
    where: { storeId: me.storeId, type: "EARN", createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      customer: { select: { nickname: true } },
      preMember: { select: { name: true } },
      storeUser: { select: { name: true } },
    },
  });
  const who = {
    kind: me.role === "MANAGER" ? ("manager" as const) : ("seller" as const),
    id: me.id,
    storeId: me.storeId,
  };
  const todayKey = day.format(new Date());
  const today = txs.filter(
    (t) => !t.canceledAt && day.format(t.createdAt) === todayKey,
  );

  const groups = new Map<string, typeof txs>();
  for (const t of txs) {
    const k = day.format(t.createdAt);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        <Stat
          label="Hoje"
          value={today.length}
          hint="lançamentos"
          tone="forest"
        />
        <Stat
          label="Vendido"
          value={
            <span className="text-lg sm:text-3xl">
              {formatMoney(today.reduce((s, t) => s + (t.amountCents ?? 0), 0))}
            </span>
          }
        />
        <Stat
          label="Pontos"
          value={formatPoints(today.reduce((s, t) => s + t.points, 0))}
          tone="mustard"
        />
      </dl>

      {txs.length === 0 && <Empty>Nenhum lançamento nos últimos 7 dias.</Empty>}

      {[...groups].map(([label, list]) => (
        <Panel
          key={label}
          title={
            <span className="capitalize">
              {label === todayKey ? "Hoje" : label}
            </span>
          }
        >
          <ul className="divide-y divide-line">
            {list.map((t) => (
              <li
                key={t.id}
                className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${t.canceledAt ? "opacity-55" : ""}`}
              >
                <span className="w-12 shrink-0 font-mono text-sm text-muted">
                  {hour.format(t.createdAt)}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate font-bold ${t.canceledAt ? "line-through" : ""}`}
                  >
                    {holderName(t)}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {formatMoney(t.amountCents ?? 0)} · por{" "}
                    {t.storeUser?.name ?? "painel"}
                  </span>
                </span>
                {t.canceledAt ? (
                  <Chip tone="wine">desfeito</Chip>
                ) : (
                  <span className="font-black text-leaf">
                    +{formatPoints(t.points)}
                  </span>
                )}
                {canCancel(t, who) && <UndoButton action={undoAction} txId={t.id} who={holderName(t)} points={t.points} />}
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
