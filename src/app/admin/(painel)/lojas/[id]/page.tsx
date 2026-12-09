import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adminUndoPurchase, createStoreUser, deleteStoreUser, toggleStoreUser, updateStoreUser } from "@/app/actions/admin-stores";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { L } from "@/components/admin-form";
import { Chip, Empty, Initials, PageHeader, Panel } from "@/components/admin-ui";
import { MaskedInput, Select } from "@/components/controls";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatMoney, formatPoints, hoursAgo } from "@/lib/format";
import { STORE_ROLE_LABEL } from "@/lib/store";
import { holderName } from "@/lib/store-ops";
import { UndoButton } from "@/components/undo-button";

type Params = { params: Promise<{ id: string }> };

const when = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

const ROLES = [
  { value: "MANAGER", label: "Gerente" },
  { value: "SELLER", label: "Vendedor" },
];

export default function StorePage({ params }: Params) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Store params={params} />
    </Suspense>
  );
}

function AccessFields({ storeId, u }: { storeId?: string; u?: { id: string; name: string; role: string } }) {
  return (
    <>
      {storeId && <input type="hidden" name="storeId" value={storeId} />}
      {u && <input type="hidden" name="id" value={u.id} />}
      <L label="Nome">
        <input name="name" defaultValue={u?.name} className="field" placeholder="Maria Souza" required />
      </L>
      <L label="Papel">
        <Select name="role" defaultValue={u?.role ?? "MANAGER"} options={ROLES} />
      </L>
      {!u && (
        <L label="Usuário" hint="Minúsculo, sem espaço. Não muda depois.">
          <MaskedInput mask="username" name="username" placeholder="maria.centro" autoComplete="off" required />
        </L>
      )}
      <L label={u ? "Nova senha" : "Senha"} hint={u ? "Deixe vazio para manter. Pelo menos 8 caracteres." : "Pelo menos 8 caracteres. Passe pessoalmente."}>
        <input name="password" type="password" className="field" autoComplete="new-password" required={!u} />
      </L>
    </>
  );
}

async function Store({ params }: Params) {
  await requireAdmin();
  const { id } = await params;
  const store = await db.store.findUnique({
    where: { id },
    include: { users: { orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }] } },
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
  const managers = store.users.filter((u) => u.role === "MANAGER" && u.active).length;

  return (
    <>
      <PageHeader
        eyebrow="Gestão"
        back={{ href: "/admin/lojas", label: "Lojas" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {store.name}
            {!store.active && <Chip tone="wine">desativada</Chip>}
          </span>
        }
        description={[store.city, store.address].filter(Boolean).join(" · ") || undefined}
      />

      <section aria-labelledby="acessos" className="mb-8">
        <h2 id="acessos" className="text-xl font-black tracking-tight">
          Quem entra nesta loja
        </h2>
        <p className="mb-4 text-sm text-muted">
          Gerente cadastra vendedores e desfaz qualquer lançamento da loja. Vendedor desfaz o próprio em até 15 minutos.
        </p>
        <CreateArea
          count={managers ? `${store.users.length} ${store.users.length === 1 ? "acesso" : "acessos"}` : "Sem gerente ainda"}
          label="Novo acesso"
          hint="O usuário e a senha entram em /loja. Passe pessoalmente."
        >
          <CrudForm action={createStoreUser} submit="Cadastrar">
            <AccessFields storeId={store.id} />
          </CrudForm>
        </CreateArea>
        <RecordList isEmpty={store.users.length === 0} empty="Ninguém ainda. Comece pelo gerente.">
          {store.users.map((u) => (
            <RecordRow
              key={u.id}
              inactive={!u.active}
              media={<Initials name={u.name} size={48} />}
              title={u.name}
              meta={<span className="font-mono">{u.username}</span>}
              badges={
                <>
                  <Chip tone={u.role === "MANAGER" ? "forest" : "line"}>{STORE_ROLE_LABEL[u.role]}</Chip>
                  {!u.active && <Chip tone="wine">desativado</Chip>}
                </>
              }
              editTitle={`Editar ${u.name}`}
            >
              <CrudForm
                action={updateStoreUser}
                submit="Salvar"
                danger={
                  <>
                    <form action={toggleStoreUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <button type="submit" className="btn btn-light btn-sm">
                        {u.active ? "Desativar acesso" : "Reativar acesso"}
                      </button>
                    </form>
                    <DeleteButton action={deleteStoreUser} id={u.id} what={u.name} />
                  </>
                }
              >
                <AccessFields u={u} />
              </CrudForm>
            </RecordRow>
          ))}
        </RecordList>
      </section>

      <Panel title="Lançamentos" subtitle="Os 50 mais recentes dos últimos 30 dias. Você pode desfazer qualquer um.">
        {txs.length === 0 ? (
          <Empty>Nenhum lançamento ainda.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {txs.map((t) => (
              <li key={t.id} className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${t.canceledAt ? "opacity-55" : ""}`}>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate font-bold ${t.canceledAt ? "line-through" : ""}`}>{holderName(t)}</span>
                  <span className="block truncate text-xs text-muted">
                    {when.format(t.createdAt)} · {formatMoney(t.amountCents ?? 0)} · por {t.storeUser?.name ?? "painel"}
                  </span>
                </span>
                {t.canceledAt ? <Chip tone="wine">desfeito</Chip> : <span className="font-black text-leaf">+{formatPoints(t.points)}</span>}
                {!t.canceledAt && <UndoButton action={adminUndoPurchase} txId={t.id} who={holderName(t)} points={t.points} />}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
