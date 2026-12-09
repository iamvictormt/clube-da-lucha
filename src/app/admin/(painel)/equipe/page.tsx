import { Suspense } from "react";
import { createAdminUser, deleteAdminUser, toggleAdminUser, updateAdminUser } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { L } from "@/components/admin-form";
import { Chip, Initials, PageHeader } from "@/components/admin-ui";
import { Select } from "@/components/controls";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin, ROLE_LABEL } from "@/lib/admin";
import { db } from "@/lib/db";

const ROLE_TONE = { ADMIN: "forest", MODERATOR: "mustard" } as const;
const ROLES = [
  { value: "MODERATOR", label: "Moderador" },
  { value: "ADMIN", label: "Administrador" },
];

export default function TeamPage() {
  return (
    <>
      <PageHeader
        eyebrow="Gestão"
        title="Equipe do painel"
        description="Quem entra neste painel. Administrador: tudo. Moderador: recompensas e membros. O pessoal do balcão é cadastrado em Lojas."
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
      <L label="Papel">
        <Select name="role" defaultValue={u?.role ?? "MODERATOR"} options={ROLES} />
      </L>
      <L label={u ? "Nova senha" : "Senha inicial"} hint={u ? "Deixe vazio para manter. Mínimo de 10 caracteres." : "Mínimo de 10 caracteres. Passe pessoalmente."}>
        <input name="password" type="password" className="field" autoComplete="new-password" required={!u} />
      </L>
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
