import { Suspense } from "react";
import { createSeason } from "@/app/actions/admin";
import { AdminForm, L } from "@/components/admin-form";
import { Chip, Empty, PageHeader, Panel, Row } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { DateInput } from "@/components/controls";

export default function SeasonsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Campanhas"
        description="O ranking da campanha conta só as peças registradas entre o início e o fim. O ranking geral conta tudo."
      />
      <Suspense fallback={<div className="card h-64 animate-pulse" />}>
        <Seasons />
      </Suspense>
    </>
  );
}

async function Seasons() {
  await requireAdmin();
  const seasons = await db.season.findMany({ orderBy: { startsAt: "desc" } });
  const now = new Date();
  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <Panel title="Campanhas">
        {seasons.length === 0 ? (
          <Empty>Nenhuma campanha criada.</Empty>
        ) : (
          <ul>
            {seasons.map((s) => {
              const state = s.startsAt <= now && now < s.endsAt ? "atual" : now >= s.endsAt ? "encerrada" : "futura";
              return (
                <Row key={s.id}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-cream text-xl" aria-hidden="true">
                    🗓️
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{s.name}</span>
                    <span className="block text-sm text-muted">
                      {formatDate(s.startsAt)} → {formatDate(new Date(s.endsAt.getTime() - 1))}
                    </span>
                  </span>
                  <Chip tone={state === "atual" ? "mustard" : state === "futura" ? "leaf" : "line"}>{state}</Chip>
                </Row>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Nova campanha" dashed>
        <AdminForm action={createSeason} submit="Criar campanha" className="grid gap-3 sm:grid-cols-2">
          <L label="Nome" className="sm:col-span-2">
            <input name="name" className="field" placeholder="Campanha de Verão" required />
          </L>
          <L label="Início">
            <DateInput name="startsAt" required />
          </L>
          <L label="Fim" hint="O último dia não entra.">
            <DateInput name="endsAt" required />
          </L>
        </AdminForm>
      </Panel>
    </div>
  );
}
