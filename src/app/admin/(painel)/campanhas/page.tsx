import { Suspense } from "react";
import { createSeason, deleteSeason } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { L } from "@/components/admin-form";
import { Chip, PageHeader } from "@/components/admin-ui";
import { DateInput } from "@/components/controls";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

// As datas ficam salvas à meia-noite de Brasília; o campo de data usa AAAA-MM-DD.
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const month = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", month: "short" });
const year = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", year: "2-digit" });
const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

export default function SeasonsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Campanhas"
        description="O ranking da campanha conta só as peças registradas entre o início e o fim. O ranking geral conta tudo."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Seasons />
      </Suspense>
    </>
  );
}

function SeasonFields({ s }: { s?: { id: string; name: string; startsAt: Date; endsAt: Date } }) {
  return (
    <>
      {s && <input type="hidden" name="id" value={s.id} />}
      <L label="Nome" className="sm:col-span-2">
        <input name="name" className="field" defaultValue={s?.name} placeholder="Campanha de Verão" required />
      </L>
      <L label="Início">
        <DateInput name="startsAt" defaultValue={s ? isoDay.format(s.startsAt) : undefined} required />
      </L>
      <L label="Fim" hint="O último dia não entra.">
        <DateInput name="endsAt" defaultValue={s ? isoDay.format(s.endsAt) : undefined} required />
      </L>
    </>
  );
}

/** Bloco com o mês e o ano de início, no lugar de um ícone. */
function MonthTile({ date, tone }: { date: Date; tone: string }) {
  return (
    <span className={`grid size-[52px] place-content-center rounded-2xl text-center leading-none ${tone}`} aria-hidden="true">
      <span className="text-[0.7rem] font-black uppercase tracking-wide">{month.format(date).replace(".", "")}</span>
      <span className="mt-0.5 text-lg font-black">{year.format(date)}</span>
    </span>
  );
}

async function Seasons() {
  await requireAdmin();
  const seasons = await db.season.findMany({ orderBy: { startsAt: "desc" } });
  const now = new Date();
  const STATE = {
    atual: { chip: "mustard", tile: "bg-mustard text-forest" },
    futura: { chip: "leaf", tile: "bg-leaf/15 text-leaf" },
    encerrada: { chip: "line", tile: "bg-cream text-muted" },
  } as const;

  return (
    <>
      <CreateArea count={n(seasons.length, "campanha", "campanhas")} label="Nova campanha" hint="As datas não podem bater com outra campanha.">
        <CrudForm action={createSeason} submit="Criar campanha">
          <SeasonFields />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={seasons.length === 0} empty="Nenhuma campanha criada. Sem campanha, o app mostra só o ranking geral e o da semana.">
        {seasons.map((s) => {
          const state = s.startsAt <= now && now < s.endsAt ? "atual" : now >= s.endsAt ? "encerrada" : "futura";
          return (
            <RecordRow
              key={s.id}
              media={<MonthTile date={s.startsAt} tone={STATE[state].tile} />}
              title={s.name}
              meta={`${formatDate(s.startsAt)} → ${formatDate(new Date(s.endsAt.getTime() - 1))}`}
              badges={<Chip tone={STATE[state].chip}>{state}</Chip>}
              editTitle={`Editar ${s.name}`}
            >
              <CrudForm
                action={createSeason}
                submit="Salvar campanha"
                danger={
                  <DeleteButton
                    action={deleteSeason}
                    id={s.id}
                    what={`a campanha ${s.name}`}
                    warning="As peças registradas continuam; só o ranking dela some."
                    label="Excluir campanha"
                  />
                }
              >
                <SeasonFields s={s} />
              </CrudForm>
            </RecordRow>
          );
        })}
      </RecordList>
    </>
  );
}
