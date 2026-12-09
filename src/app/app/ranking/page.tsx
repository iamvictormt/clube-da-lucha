import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RankingList } from "@/components/ranking-list";
import { requireCustomer } from "@/lib/dal";
import { currentWeek, getCurrentSeason, getRanking } from "@/lib/collection";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Ranking" };

export default function RankingPage({ searchParams }: PageProps<"/app/ranking">) {
  return (
    <>
      <h1 className="text-3xl font-black tracking-tight">Ranking</h1>
      <Suspense fallback={<div className="card mt-5 h-96 animate-pulse" />}>
        <Ranking searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Ranking({ searchParams }: { searchParams: PageProps<"/app/ranking">["searchParams"] }) {
  const me = await requireCustomer("/app/ranking");
  const { aba } = await searchParams;
  const season = await getCurrentSeason();
  const tab = aba === "geral" ? "geral" : aba === "campanha" && season ? "campanha" : "semana";
  const week = currentWeek();
  const period = tab === "semana" ? week : tab === "campanha" ? season : null;
  const { rows, all } = await getRanking({ season: period, limit: 50 });
  const mine = all.find((r) => r.customerId === me.id);
  const tabs = [
    { key: "semana", label: "Semana", href: "/app/ranking" },
    ...(season ? [{ key: "campanha", label: season.name, href: "/app/ranking?aba=campanha" }] : []),
    { key: "geral", label: "Geral", href: "/app/ranking?aba=geral" },
  ];

  return (
    <div className="mt-4 space-y-4">
      <nav className={`grid rounded-full bg-card p-1 shadow-[var(--shadow-soft)] ${tabs.length === 3 ? "grid-cols-3" : "grid-cols-2"}`} aria-label="Tipo de ranking">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={tab === t.key ? "page" : undefined}
            className={`truncate rounded-full px-2 py-2 text-center font-bold ${tab === t.key ? "bg-wine text-white" : "text-muted"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "semana" && (
        <p className="text-sm text-muted">
          Conta as peças registradas de segunda ({formatDate(week.startsAt)}) até domingo. Recomeça toda segunda.
        </p>
      )}
      {tab === "campanha" && season && (
        <p className="text-sm text-muted">
          Conta as peças registradas de {formatDate(season.startsAt)} a {formatDate(new Date(season.endsAt.getTime() - 1))}.
        </p>
      )}

      {!me.showInRanking ? (
        <p className="card p-4 text-sm">
          Você escolheu não aparecer no ranking.{" "}
          <Link href="/app/perfil#privacidade" className="font-bold text-wine underline">
            Mudar
          </Link>
        </p>
      ) : (
        mine && (
          <p className="card p-4">
            Você está em <strong>{mine.position}º</strong> com <strong>{mine.badges}</strong> {mine.badges === 1 ? "insígnia" : "insígnias"}.
          </p>
        )
      )}

      <section className="card px-5 py-2">
        <RankingList rows={rows} meId={me.id} />
      </section>
      <p className="text-xs text-muted">
        Conta uma insígnia por peça. Empate: mais conquistas completas, depois quem chegou primeiro.
      </p>
    </div>
  );
}
