import { Suspense } from "react";
import { createAdminUser, toggleAdminUser } from "@/app/actions/admin";
import { AdminForm, L } from "@/components/admin-form";
import { Chip, Initials, PageHeader, Panel, Row } from "@/components/admin-ui";
import { requireAdmin, ROLE_LABEL } from "@/lib/admin";
import { db } from "@/lib/db";
import { Select } from "@/components/controls";

const ROLE_TONE = { ADMIN: "forest", MODERATOR: "mustard" } as const;

export default function TeamPage() {
  return (
    <>
      <PageHeader eyebrow="Gestão" title="Equipe do painel" description="Quem entra neste painel. Administrador: tudo. Moderador: recompensas e membros. O pessoal do balcão é cadastrado em Lojas." />
      <Suspense fallback={<div className="card h-64 animate-pulse" />}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const me = await requireAdmin();
  const users = await db.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <Panel title={`Pessoas · ${users.length}`}>
        <ul>
          {users.map((u) => (
            <Row key={u.id} className={u.active ? "" : "opacity-55"}>
              <Initials name={u.name} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">
                  {u.name} {u.id === me.id && <span className="font-normal text-muted">(você)</span>}
                </span>
                <span className="block truncate text-sm text-muted">{u.email}</span>
              </span>
              <span className="flex items-center gap-2">
                <Chip tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Chip>
                {!u.active && <Chip tone="wine">desativado</Chip>}
                {u.id !== me.id && (
                  <form action={toggleAdminUser}>
                    <input type="hidden" name="id" value={u.id} />
                    <button type="submit" className="btn btn-light btn-sm">
                      {u.active ? "Desativar" : "Reativar"}
                    </button>
                  </form>
                )}
              </span>
            </Row>
          ))}
        </ul>
      </Panel>
      <Panel title="Adicionar à equipe" dashed>
        <AdminForm action={createAdminUser} submit="Adicionar" className="grid gap-3 sm:grid-cols-2">
          <L label="Nome">
            <input name="name" className="field" required />
          </L>
          <L label="E-mail">
            <input name="email" type="email" className="field" required />
          </L>
          <L label="Papel">
            <Select
              name="role"
              options={[
                { value: "MODERATOR", label: "Moderador" },
                { value: "ADMIN", label: "Administrador" },
              ]}
            />
          </L>
          <L label="Senha inicial" hint="Mínimo de 10 caracteres.">
            <input name="password" type="password" className="field" autoComplete="new-password" required />
          </L>
        </AdminForm>
      </Panel>
    </div>
  );
}
