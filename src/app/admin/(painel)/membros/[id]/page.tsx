import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { moderateMember } from "@/app/actions/admin";
import { Chip, Panel } from "@/components/admin-ui";
import { Avatar, Progress, ItemIcon } from "@/components/brand";
import { ClaimStatusTag } from "@/components/claim-status";
import { requireAdmin } from "@/lib/admin";
import { getAchievements, getCollectionProgress } from "@/lib/collection";
import { db } from "@/lib/db";
import { ageOn, formatDate, maskCpf } from "@/lib/format";
import { uploadUrl } from "@/lib/uploads";

export default function MemberPage({ params }: PageProps<"/admin/membros/[id]">) {
  return (
    <>
      <Link href="/admin/membros" className="mb-4 inline-flex items-center gap-1 rounded-full bg-card px-3 py-1.5 text-sm font-bold text-wine shadow-[var(--shadow-soft)]">
        ← Membros
      </Link>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Member params={params} />
      </Suspense>
    </>
  );
}

async function Member({ params }: { params: PageProps<"/admin/membros/[id]">["params"] }) {
  await requireAdmin(["MODERATOR"]);
  const { id } = await params;
  const m = await db.customer.findUnique({ where: { id } });
  if (!m) notFound();
  const [progress, achievements] = await Promise.all([getCollectionProgress(id), getAchievements(id)]);
  const age = ageOn(m.birthDate);
  const op = (value: string, label: string, danger = false) => (
    <form action={moderateMember} className="flex-1 sm:flex-none">
      <input type="hidden" name="customerId" value={m.id} />
      <input type="hidden" name="op" value={value} />
      <button type="submit" className={`btn btn-sm w-full ${danger ? "btn-outline" : "btn-light"}`}>
        {label}
      </button>
    </form>
  );
  const info: [string, React.ReactNode][] = [
    ["E-mail", <span key="e" className="break-all">{m.email}</span>],
    ["CPF", maskCpf(m.cpf)],
    ["Idade", `${age} anos${m.guardianName ? ` · responsável: ${m.guardianName}` : ""}`],
    ["Cadastro", formatDate(m.createdAt)],
    ["Promoções", m.marketingConsent ? "Aceita receber" : "Não aceita"],
  ];

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <div className="space-y-4 sm:space-y-6">
        <section className="overflow-hidden rounded-[1.25rem] bg-wine text-cream shadow-[var(--shadow-soft)]">
          <div className="flex items-center gap-4 p-5">
            <Avatar src={uploadUrl(m.photoPath)} size={72} />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-black tracking-tight sm:text-3xl">{m.nickname}</h1>
              <p className="font-mono text-sm opacity-80">{m.memberCode}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Chip tone="mustard">{progress.owned} insígnias</Chip>
                <Chip tone="forest">{m.points} pts</Chip>
                {!m.showInRanking && <Chip>fora do ranking</Chip>}
              </div>
            </div>
          </div>
        </section>

        <Panel title="Dados">
          <dl className="divide-y divide-line text-sm">
            {info.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
                <dt className="text-muted sm:w-28 sm:shrink-0">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Moderação" subtitle="Ações ficam no registro de ações.">
          <div className="flex flex-wrap gap-2">
            {m.photoPath && op("removePhoto", "Remover foto", true)}
            {m.showInRanking ? op("hide", "Tirar do ranking", true) : op("show", "Voltar ao ranking")}
            {op("resetNickname", "Trocar apelido inadequado", true)}
          </div>
        </Panel>
      </div>

      <div className="space-y-4 sm:space-y-6">
        <Panel title="Coleção">
          <Progress value={progress.owned} total={progress.total} label="Total" />
          <div className="mt-5 space-y-5">
            {progress.collections.map((c) => (
              <div key={c.id}>
                <p className="mb-2 flex items-center justify-between text-sm font-bold">
                  {c.name}
                  <span className="text-muted">
                    {c.owned}/{c.total}
                  </span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {c.items.map((it) => (
                    <ItemIcon key={it.id} src={uploadUrl(it.badgeImage)} name={it.name} owned={!!it.ownedAt} size={40} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Conquistas">
          <ul className="space-y-2">
            {achievements.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-cream/60 p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-xl">{a.badgeEmoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{a.name}</span>
                  <span className="block text-xs text-muted">
                    {a.have} de {a.total} peças
                  </span>
                </span>
                <ClaimStatusTag status={a.claim?.status ?? "LOCKED"} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
