import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createStoreUser, updateStore } from "@/app/actions/admin-stores";
import { AdminForm, Check, L } from "@/components/admin-form";
import {
  Chip,
  Empty,
  Initials,
  PageHeader,
  Panel,
} from "@/components/admin-ui";
import { MaskedInput, Select } from "@/components/controls";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatMoney, formatPoints, hoursAgo } from "@/lib/format";
import { STORE_ROLE_LABEL } from "@/lib/store";
import { holderName } from "@/lib/store-ops";
import { AdminUndo, StoreUserActions } from "./actions";

const when = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export default function StorePage({ params }: PageProps<"/admin/lojas/[id]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Store params={params} />
    </Suspense>
  );
}

async function Store({
  params,
}: {
  params: PageProps<"/admin/lojas/[id]">["params"];
}) {
  await requireAdmin();
  const { id } = await params;
  const store = await db.store.findUnique({
    where: { id },
    include: {
      users: {
        orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
      },
    },
  });
  if (!store) notFound();
  const txs = await db.pointTransaction.findMany({
    where: { storeId: id, type: "EARN", createdAt: { gte: hoursAgo(24 * 30) } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      customer: { select: { nickname: true } },
      preMember: { select: { name: true } },
      storeUser: { select: { name: true } },
    },
  });

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/lojas" className="hover:underline">
            ← Lojas
          </Link>
        }
        title={store.name}
        description={
          [store.city, store.address].filter(Boolean).join(" · ") || undefined
        }
      />
      <div className="space-y-4 sm:space-y-6">
        <Panel
          title="Quem entra nesta loja"
          subtitle="Gerente cadastra vendedores e desfaz qualquer lançamento da loja. Vendedor desfaz o próprio em até 15 minutos."
        >
          {store.users.length === 0 ? (
            <Empty>Ninguém ainda. Comece pelo gerente.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {store.users.map((u) => (
                <li
                  key={u.id}
                  className={`flex flex-wrap items-center gap-3 py-3 ${u.active ? "" : "opacity-60"}`}
                >
                  <Initials name={u.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate font-bold">{u.name}</span>
                      <Chip tone={u.role === "MANAGER" ? "forest" : "line"}>
                        {STORE_ROLE_LABEL[u.role]}
                      </Chip>
                      {!u.active && <Chip tone="wine">desativado</Chip>}
                    </span>
                    <span className="block truncate font-mono text-xs text-muted">
                      {u.username}
                    </span>
                  </span>
                  <StoreUserActions id={u.id} active={u.active} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-2xl bg-cream/60 p-4">
            <p className="mb-3 font-black">Cadastrar acesso</p>
            <AdminForm
              action={createStoreUser}
              submit="Cadastrar"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 [&>button]:sm:col-span-full [&>button]:sm:justify-self-end"
            >
              <input type="hidden" name="storeId" value={store.id} />
              <L label="Papel">
                <Select
                  name="role"
                  options={[
                    { value: "MANAGER", label: "Gerente" },
                    { value: "SELLER", label: "Vendedor" },
                  ]}
                />
              </L>
              <L label="Nome">
                <input
                  name="name"
                  className="field"
                  placeholder="Maria Souza"
                  required
                />
              </L>
              <L label="Usuário" hint="Minúsculo, sem espaço.">
                <MaskedInput
                  mask="username"
                  name="username"
                  placeholder="maria.centro"
                  autoComplete="off"
                  required
                />
              </L>
              <L label="Senha" hint="Pelo menos 8 caracteres.">
                <input
                  name="password"
                  type="password"
                  className="field"
                  autoComplete="new-password"
                  required
                />
              </L>
            </AdminForm>
          </div>
        </Panel>

        <Panel
          title="Lançamentos"
          subtitle="Os 50 mais recentes dos últimos 30 dias. Você pode desfazer qualquer um."
        >
          {txs.length === 0 ? (
            <Empty>Nenhum lançamento ainda.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {txs.map((t) => (
                <li
                  key={t.id}
                  className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${t.canceledAt ? "opacity-55" : ""}`}
                >
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate font-bold ${t.canceledAt ? "line-through" : ""}`}
                    >
                      {holderName(t)}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {when.format(t.createdAt)} ·{" "}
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
                  {!t.canceledAt && <AdminUndo txId={t.id} />}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Dados da loja">
          <AdminForm
            action={updateStore}
            submit="Salvar loja"
            submitClassName="btn-forest"
            className="grid gap-3 sm:grid-cols-3 [&>button]:sm:col-span-full [&>button]:sm:justify-self-end"
          >
            <input type="hidden" name="id" value={store.id} />
            <L label="Nome">
              <input
                name="name"
                defaultValue={store.name}
                className="field"
                required
              />
            </L>
            <L label="Cidade">
              <input name="city" defaultValue={store.city} className="field" />
            </L>
            <L label="Endereço">
              <input
                name="address"
                defaultValue={store.address}
                className="field"
              />
            </L>
            <Check
              name="active"
              label="Loja ativa"
              description="Desativada, ninguém dela consegue entrar no /loja."
              defaultChecked={store.active}
              className="sm:col-span-full"
            />
          </AdminForm>
        </Panel>
      </div>
    </>
  );
}
