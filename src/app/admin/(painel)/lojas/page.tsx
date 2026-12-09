import { Suspense } from "react";
import { createStore, deleteStore, updateStore } from "@/app/actions/admin-stores";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { Check, L } from "@/components/admin-form";
import { Chip, Initials, PageHeader } from "@/components/admin-ui";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatMoney, formatPoints, hoursAgo } from "@/lib/format";

const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

export default function StoresPage() {
  return (
    <>
      <PageHeader
        eyebrow="Gestão"
        title="Lojas"
        description="Abra uma loja para cadastrar o gerente e os vendedores. Eles entram em /loja com usuário e senha e lançam os pontos no balcão."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Stores />
      </Suspense>
    </>
  );
}

function StoreFields({ s }: { s?: { id: string; name: string; city: string; address: string; active: boolean } }) {
  return (
    <>
      {s && <input type="hidden" name="id" value={s.id} />}
      <L label="Nome" className="sm:col-span-2">
        <input name="name" defaultValue={s?.name} className="field" placeholder="Nachoman Centro" required />
      </L>
      <L label="Cidade">
        <input name="city" defaultValue={s?.city} className="field" placeholder="São Paulo" />
      </L>
      <L label="Endereço">
        <input name="address" defaultValue={s?.address} className="field" placeholder="Rua Exemplo, 100" />
      </L>
      {s && (
        <div className="sm:col-span-2">
          <Check name="active" label="Loja ativa" description="Desativada, ninguém dela consegue entrar no /loja." defaultChecked={s.active} />
        </div>
      )}
    </>
  );
}

async function Stores() {
  await requireAdmin();
  const [stores, today] = await Promise.all([
    db.store.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { users: { where: { active: true }, select: { role: true } } },
    }),
    db.pointTransaction.groupBy({
      by: ["storeId"],
      where: { type: "EARN", canceledAt: null, createdAt: { gte: hoursAgo(24) } },
      _sum: { points: true, amountCents: true },
      _count: true,
    }),
  ]);
  const byStore = new Map(today.map((t) => [t.storeId, t]));

  return (
    <>
      <CreateArea count={n(stores.length, "loja", "lojas")} label="Nova loja" hint="Depois de criar, abra a loja e cadastre o gerente.">
        <CrudForm action={createStore} submit="Criar loja">
          <StoreFields />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={stores.length === 0} empty="Nenhuma loja ainda. Crie a primeira e cadastre o gerente dela.">
        {stores.map((s) => {
          const managers = s.users.filter((u) => u.role === "MANAGER").length;
          const sellers = s.users.length - managers;
          const t = byStore.get(s.id);
          return (
            <RecordRow
              key={s.id}
              href={`/admin/lojas/${s.id}`}
              inactive={!s.active}
              media={<Initials name={s.name} size={52} />}
              title={s.name}
              meta={`${[s.city, s.address].filter(Boolean).join(" · ") || "Sem endereço"} · últimas 24 h: ${n(t?._count ?? 0, "lançamento", "lançamentos")}, ${formatMoney(t?._sum.amountCents ?? 0)}, ${formatPoints(t?._sum.points ?? 0)} pts`}
              badges={
                <>
                  <Chip tone={managers ? "forest" : "wine"}>{managers ? n(managers, "gerente", "gerentes") : "sem gerente"}</Chip>
                  <Chip>{n(sellers, "vendedor", "vendedores")}</Chip>
                  {!s.active && <Chip tone="wine">desativada</Chip>}
                </>
              }
              editTitle={`Editar ${s.name}`}
            >
              <CrudForm
                action={updateStore}
                submit="Salvar loja"
                danger={
                  <DeleteButton
                    action={deleteStore}
                    id={s.id}
                    what={`a loja ${s.name}`}
                    warning="Só dá para excluir loja sem nenhum lançamento."
                    label="Excluir loja"
                  />
                }
              >
                <StoreFields s={s} />
              </CrudForm>
            </RecordRow>
          );
        })}
      </RecordList>
    </>
  );
}
