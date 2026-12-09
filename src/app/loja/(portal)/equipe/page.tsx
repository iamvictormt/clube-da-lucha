import { Suspense } from "react";
import { createSeller } from "@/app/actions/store";
import { AdminForm, L } from "@/components/admin-form";
import { Chip, Initials, PageHeader, Panel } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireStoreUser, STORE_ROLE_LABEL } from "@/lib/store";
import { SellerActions } from "./seller-actions";
import { MaskedInput } from "@/components/controls";

export default function StoreTeamPage() {
  return (
    <>
      <PageHeader
        eyebrow="Gerente"
        title="Equipe da loja"
        description="Cadastre quem trabalha no balcão. Cada pessoa entra com o próprio usuário, e tudo que ela lança fica no nome dela."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const me = await requireStoreUser({ managerOnly: true });
  const users = await db.storeUser.findMany({
    where: { storeId: me.storeId },
    orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
  });
  return (
    <div className="space-y-4 sm:space-y-6">
      <Panel
        title="Novo vendedor"
        subtitle="Passe o usuário e a senha pessoalmente."
        dashed
      >
        <AdminForm
          action={createSeller}
          submit="Cadastrar vendedor"
          className="grid gap-3 sm:grid-cols-3 [&>button]:sm:col-span-full [&>button]:sm:justify-self-end"
        >
          <L label="Nome">
            <input
              name="name"
              className="field"
              placeholder="João Silva"
              required
            />
          </L>
          <L label="Usuário" hint="Minúsculo, sem espaço.">
            <MaskedInput
              mask="username"
              name="username"
              placeholder="joao.centro"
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
      </Panel>

      <Panel
        title="Quem entra nesta loja"
        subtitle={`${users.filter((u) => u.active).length} ativos`}
      >
        <ul className="divide-y divide-line">
          {users.map((u) => (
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
                  {u.id === me.id && <Chip tone="mustard">você</Chip>}
                </span>
                <span className="block truncate text-xs text-muted">
                  <span className="font-mono">{u.username}</span> · desde{" "}
                  {formatDate(u.createdAt)}
                </span>
              </span>
              {u.role === "SELLER" && (
                <SellerActions id={u.id} active={u.active} />
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
