import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar, Badge, ItemIcon, Progress } from "@/components/brand";
import { requireCustomer } from "@/lib/dal";
import { db } from "@/lib/db";
import { currentWeek, getCollectionProgress, getRanking } from "@/lib/collection";
import { uploadUrl } from "@/lib/uploads";

export const metadata: Metadata = { title: "Colecionador" };

// Perfil de outro sócio, visto de dentro do app: só apelido, foto e coleção (nada de dado pessoal).
export default function MemberPage({ params }: PageProps<"/app/membro/[id]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Member params={params} />
    </Suspense>
  );
}

const MONTHS = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];

async function Member({ params }: { params: PageProps<"/app/membro/[id]">["params"] }) {
  const { id } = await params;
  const me = await requireCustomer(`/app/membro/${id}`);
  const member = await db.customer.findUnique({
    where: { id },
    select: {
      id: true,
      nickname: true,
      photoPath: true,
      showInRanking: true,
      createdAt: true,
      claims: { where: { status: "DELIVERED" }, include: { achievement: true }, orderBy: { deliveredAt: "asc" } },
    },
  });
  if (!member || (!member.showInRanking && member.id !== me.id)) notFound();

  const isMe = member.id === me.id;
  const [progress, week, overall] = await Promise.all([getCollectionProgress(member.id), getRanking({ season: currentWeek() }), getRanking()]);
  const weekPos = week.all.find((r) => r.customerId === member.id)?.position;
  const overallPos = overall.all.find((r) => r.customerId === member.id)?.position;
  const complete = progress.collections.filter((c) => c.total > 0 && c.owned === c.total).length;
  const since = `${MONTHS[member.createdAt.getMonth()]} de ${member.createdAt.getFullYear()}`;

  return (
    <div className="space-y-5">
      <Link href="/app/ranking" className="inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-forest">
        <span aria-hidden>←</span> Ranking
      </Link>

      <section className="card overflow-hidden">
        <div className="relative bg-wine px-5 pb-14 pt-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-mustard">{isMe ? "Seu perfil" : "Colecionador"}</p>
          <p className="mt-1 text-sm text-white/75">No clube desde {since}</p>
        </div>
        <div className="relative -mt-12 flex flex-col items-center px-5 pb-5 text-center">
          <span className="rounded-full bg-card p-1 shadow-[var(--shadow-soft)]">
            <Avatar src={uploadUrl(member.photoPath)} size={96} />
          </span>
          <h1 className="mt-2 break-all text-3xl font-black tracking-tight">{member.nickname}</h1>
          {isMe && (
            <Link href="/app/perfil" className="mt-1 text-sm font-bold text-wine underline">
              Editar foto e apelido
            </Link>
          )}

          <dl className="mt-5 grid w-full grid-cols-3 gap-2">
            <Stat value={progress.owned} label={progress.owned === 1 ? "insígnia" : "insígnias"} />
            <Stat value={weekPos ? `${weekPos}º` : "–"} label="na semana" />
            <Stat value={overallPos ? `${overallPos}º` : "–"} label="no geral" />
          </dl>
          <div className="mt-4 w-full text-left">
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-bold">Coleção</span>
              <span className="text-muted">
                {progress.owned} de {progress.total}
                {complete > 0 && ` · ${complete} completa${complete > 1 ? "s" : ""}`}
              </span>
            </div>
            <Progress value={progress.owned} total={progress.total} label={`Progresso da coleção de ${member.nickname}`} />
          </div>
        </div>
      </section>

      {member.claims.length > 0 && (
        <section className="card p-5">
          <h2 className="eyebrow text-lg">Conquistas</h2>
          <ul className="mt-3 grid grid-cols-3 gap-3">
            {member.claims.map((c) => (
              <li key={c.id} className="flex flex-col items-center text-center">
                <Badge emoji={c.achievement.badgeEmoji} tone={1} size={56} label={c.achievement.name} />
                <span className="mt-1.5 text-xs font-bold leading-tight">{c.achievement.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {progress.owned === 0 ? (
        <section className="card p-6 text-center">
          <p className="font-bold">{isMe ? "Você" : member.nickname} ainda não registrou nenhuma peça.</p>
          {isMe && (
            <Link href="/app/registrar" className="btn btn-wine mt-4">
              Registrar uma peça
            </Link>
          )}
        </section>
      ) : (
        <section className="card p-5">
          <h2 className="eyebrow text-lg">Insígnias</h2>
          <div className="mt-2 divide-y divide-line">
            {progress.collections
              .filter((c) => c.owned > 0)
              .map((c) => (
                <div key={c.id} className="py-4 first:pt-2 last:pb-0">
                  <div className="flex items-center gap-2">
                    {c.image && <ItemIcon src={uploadUrl(c.image)} name={c.name} size={28} />}
                    <h3 className="flex-1 font-bold">{c.name}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.owned === c.total ? "bg-leaf text-white" : "bg-mustard/25"}`}>
                      {c.owned === c.total ? "Completa" : `${c.owned} de ${c.total}`}
                    </span>
                  </div>
                  <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4">
                    {c.items
                      .filter((it) => it.ownedAt)
                      .map((it) => (
                        <li key={it.id} className="flex flex-col items-center text-center">
                          <ItemIcon src={uploadUrl(it.badgeImage)} name={it.name} size={60} />
                          <span className="mt-1 text-xs font-bold leading-tight">{it.name}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-cream px-2 py-3">
      <dt className="sr-only">{label}</dt>
      <dd className="text-2xl font-black leading-none">{value}</dd>
      <dd className="mt-1 text-xs text-muted">{label}</dd>
    </div>
  );
}
