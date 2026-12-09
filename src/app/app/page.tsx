import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar, Progress, ItemIcon } from "@/components/brand";
import { RankingList } from "@/components/ranking-list";
import { requireCustomer } from "@/lib/dal";
import { currentWeek, getCollectionProgress, getRanking } from "@/lib/collection";
import { uploadUrl } from "@/lib/uploads";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Início" };

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const me = await requireCustomer("/app");
  const [progress, recent] = await Promise.all([
    getCollectionProgress(me.id),
    db.itemRegistration.findMany({
      where: { customerId: me.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { item: { select: { id: true, name: true, badgeImage: true, collectionId: true } } },
    }),
  ]);
  const ranking = await getRanking({ season: currentWeek(), limit: 3 });
  const myRow = ranking.all.find((r) => r.customerId === me.id);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar src={uploadUrl(me.photoPath)} size={64} />
        <h1 className="text-3xl font-black tracking-tight">Olá, {me.nickname}!</h1>
      </div>

      <section className="card p-5">
        <p className="eyebrow">Sua coleção</p>
        <p className="mt-1 text-4xl font-black tracking-tight">
          {progress.owned} de {progress.total} itens
        </p>
        <div className="mt-4">
          <Progress value={progress.owned} total={progress.total} label="Progresso da coleção" />
        </div>
      </section>

      <ul className="space-y-3">
        {progress.collections.map((c) => (
          <li key={c.id}>
            <Link href={`/app/colecao#${c.slug}`} className="card flex items-center gap-4 p-4 hover:bg-white">
              <ItemIcon src={uploadUrl(c.image)} name={c.name} size={48} />
              <span className="flex-1">
                <span className="block font-bold">{c.name}</span>
                <span className="mt-1.5 block">
                  <Progress value={c.owned} total={c.total} label={`Progresso de ${c.name}`} />
                </span>
              </span>
              <span className="text-lg font-bold">
                {c.owned}/{c.total}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-[1.35fr_1fr] gap-3">
        <Link href="/app/registrar" className="btn btn-wine whitespace-nowrap !px-3">
          Registrar uma peça
        </Link>
        <Link href="/app/ranking" className="btn btn-outline whitespace-nowrap !px-3">
          Ver ranking
        </Link>
      </div>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Suas insígnias</h2>
          {recent.length > 0 && (
            <Link href="/app/colecao" className="text-sm font-bold text-wine">
              Ver todas
            </Link>
          )}
        </div>
        {recent.length === 0 ? (
          <p className="mt-2 text-muted">Escaneie o QR de uma peça para ganhar sua primeira insígnia.</p>
        ) : (
          <ul className="mt-3 flex gap-3">
            {recent.map((r) => (
              <li key={r.id}>
                <ItemIcon src={uploadUrl(r.item.badgeImage)} name={r.item.name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="eyebrow text-lg">Ranking da semana</h2>
        <p className="-mt-1 mb-1 text-xs text-muted">Recomeça toda segunda-feira.</p>
        <RankingList rows={ranking.rows} meId={me.id} compact />
        {myRow && myRow.position > 3 && (
          <p className="mt-3 border-t border-line pt-3 text-sm">
            Você está em <strong>{myRow.position}º</strong> com {myRow.badges} insígnias.
          </p>
        )}
      </section>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="h-16 w-2/3 animate-pulse rounded-full bg-card" />
      <div className="card h-36 animate-pulse" />
      <div className="card h-20 animate-pulse" />
      <div className="card h-20 animate-pulse" />
    </div>
  );
}
