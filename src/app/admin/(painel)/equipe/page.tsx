import { Suspense } from "react";
import { createAdminUser, deleteAdminUser, toggleAdminUser, updateAdminUser } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { L } from "@/components/admin-form";
import { Chip, Initials, PageHeader } from "@/components/admin-ui";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin, ROLE_LABEL } from "@/lib/admin";
import { db } from "@/lib/db";

const ROLE_TONE = { ADMIN: "forest", MODERATOR: "mustard" } as const;
// O que cada papel pode fazer no painel. Mantenha em dia com os roles do menu (lib/admin-nav.ts).
const ROLES = [
  {
    value: "MODERATOR",
    label: "Moderador",
    can: "Cuida do dia a dia: vê o Resumo, aprova ou cancela as recompensas das conquistas e modera os membros (tira foto, troca apelido, tira do ranking).",
    cannot: "Não mexe em coleções, peças, conquistas, prêmios, pontos por compra, campanhas, lojas, equipe nem no registro de ações.",
  },
  {
    value: "ADMIN",
    label: "Administrador",
    can: "Tudo o que o moderador faz e mais: catálogo (coleções, peças, conquistas, prêmios, campanhas), pontos por compra, lojas e seus acessos, equipe do painel e registro de ações.",
    cannot: null,
  },
];

function RoleChoice({ defaultValue }: { defaultValue: string }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-1.5 text-sm font-bold">Papel</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {ROLES.map((r) => (
          <label
            key={r.value}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-transparent bg-cream/60 p-3 text-sm transition-colors hover:bg-mustard/20 has-[:checked]:border-mustard has-[:checked]:bg-mustard/25"
          >
            <input type="radio" name="role" value={r.value} defaultChecked={defaultValue === r.value} className="mt-0.5 size-4 shrink-0 accent-[var(--color-forest)]" />
            <span className="min-w-0">
              <span className="block font-bold">{r.label}</span>
              <span className="mt-0.5 block text-muted">{r.can}</span>
              {r.cannot && <span className="mt-1 block font-bold text-wine">{r.cannot}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function TeamPage() {
  return (
    <>
      <PageHeader
        eyebrow="Gestão"
        title="Equipe do painel"
        description="Quem entra neste painel. Administrador pode tudo; moderador cuida só das recompensas e dos membros. O pessoal do balcão é cadastrado em Lojas."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Team />
      </Suspense>
    </>
  );
}

function PersonFields({ u }: { u?: { id: string; name: string; email: string; role: string } }) {
  return (
    <>
      {u && <input type="hidden" name="id" value={u.id} />}
      <L label="Nome">
        <input name="name" defaultValue={u?.name} className="field" required />
      </L>
      <L label="E-mail">
        <input name="email" type="email" defaultValue={u?.email} className="field" required />
      </L>
      <L label={u ? "Nova senha" : "Senha inicial"} hint={u ? "Deixe vazio para manter. Mínimo de 10 caracteres." : "Mínimo de 10 caracteres. Passe pessoalmente."}>
        <input name="password" type="password" className="field" autoComplete="new-password" required={!u} />
      </L>
      <RoleChoice defaultValue={u?.role ?? "MODERATOR"} />
    </>
  );
}

async function Team() {
  const me = await requireAdmin();
  const users = await db.adminUser.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] });
  return (
    <>
      <CreateArea count={`${users.length} ${users.length === 1 ? "pessoa" : "pessoas"}`} label="Adicionar pessoa">
        <CrudForm action={createAdminUser} submit="Adicionar à equipe">
          <PersonFields />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={users.length === 0} empty="Ninguém na equipe.">
        {users.map((u) => {
          const self = u.id === me.id;
          return (
            <RecordRow
              key={u.id}
              inactive={!u.active}
              media={<Initials name={u.name} size={52} />}
              title={self ? `${u.name} (você)` : u.name}
              meta={u.email}
              badges={
                <>
                  <Chip tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Chip>
                  {!u.active && <Chip tone="wine">desativado</Chip>}
                </>
              }
              editTitle={`Editar ${u.name}`}
            >
              <CrudForm
                action={updateAdminUser}
                submit="Salvar"
                danger={
                  !self && (
                    <>
                      <form action={toggleAdminUser}>
                        <input type="hidden" name="id" value={u.id} />
                        <button type="submit" className="btn btn-light btn-sm">
                          {u.active ? "Desativar acesso" : "Reativar acesso"}
                        </button>
                      </form>
                      <DeleteButton action={deleteAdminUser} id={u.id} what={u.name} />
                    </>
                  )
                }
              >
                <PersonFields u={u} />
              </CrudForm>
            </RecordRow>
          );
        })}
      </RecordList>
    </>
  );
}
