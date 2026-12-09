import Link from "next/link";
import { Suspense } from "react";
import { createStore } from "@/app/actions/admin-stores";
import { AdminForm, L } from "@/components/admin-form";
import { Chip, Empty, PageHeader, Panel } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatMoney, formatPoints, hoursAgo } from "@/lib/format";

export default function StoresPage() {
  return (
    <>
      <PageHeader
        eyebrow="Gestão"
        title="Lojas"
        description="Cada loja tem um gerente, que cadastra os vendedores. Eles entram em /loja com usuário e senha e lançam os pontos no balcão."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Stores />
      </Suspense>
    </>
  );
}

async function Stores() {
  await requireAdmin();
  const since = hoursAgo(24);
  const [stores, today] = await Promise.all([
    db.store.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { users: { where: { active: true }, select: { role: true } } },
    }),
    db.pointTransaction.groupBy({
      by: ["storeId"],
      where: { type: "EARN", canceledAt: null, createdAt: { gte: since } },
      _sum: { points: true, amountCents: true },
      _count: true,
    }),
  ]);
  const byStore = new Map(today.map((t) => [t.storeId, t]));
  return (
    <div className="space-y-4 sm:space-y-6">
      {stores.length === 0 && (
        <Empty>Nenhuma loja ainda. Crie a primeira abaixo.</Empty>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {stores.map((s) => {
          const managers = s.users.filter((u) => u.role === "MANAGER").length;
          const sellers = s.users.length - managers;
          const t = byStore.get(s.id);
          return (
            <li key={s.id}>
              <Link
                href={`/admin/lojas/${s.id}`}
                className={`card flex h-full flex-col gap-3 p-4 transition-shadow hover:shadow-[0_10px_28px_rgb(31_61_43/0.12)] sm:p-5 ${s.active ? "" : "opacity-60"}`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-black tracking-tight">
                      {s.name}
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {[s.city, s.address].filter(Boolean).join(" · ") ||
                        "Sem endereço"}
                    </span>
                  </span>
                  {!s.active && <Chip tone="wine">desativada</Chip>}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <Chip tone={managers ? "forest" : "wine"}>
                    {managers
                      ? `${managers} gerente${managers > 1 ? "s" : ""}`
                      : "sem gerente"}
                  </Chip>
                  <Chip>
                    {sellers} vendedor{sellers === 1 ? "" : "es"}
                  </Chip>
                </span>
                <span className="mt-auto rounded-xl bg-cream/70 px-3 py-2 text-sm">
                  <span className="text-muted">Últimas 24 h: </span>
                  <strong>{t?._count ?? 0} lançamentos</strong>
                  <span className="text-muted">
                    {" "}
                    · {formatMoney(t?._sum.amountCents ?? 0)} ·{" "}
                    {formatPoints(t?._sum.points ?? 0)} pts
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <Panel title="Nova loja" dashed>
        <AdminForm
          action={createStore}
          submit="Criar loja"
          className="grid gap-3 sm:grid-cols-3 [&>button]:sm:col-span-full [&>button]:sm:justify-self-end"
        >
          <L label="Nome">
            <input
              name="name"
              className="field"
              placeholder="Nachoman Centro"
              required
            />
          </L>
          <L label="Cidade">
            <input name="city" className="field" placeholder="São Paulo" />
          </L>
          <L label="Endereço">
            <input
              name="address"
              className="field"
              placeholder="Rua Exemplo, 100"
            />
          </L>
        </AdminForm>
      </Panel>
    </div>
  );
}
