import Link from "next/link";
import { Suspense } from "react";
import { Panel, PageHeader, Row, Stat, Empty } from "@/components/admin-ui";
import { ItemIcon } from "@/components/brand";
import { canSee, NAV, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatDateTime, hoursAgo } from "@/lib/format";
import { uploadUrl } from "@/lib/uploads";

const HINTS: Record<string, string> = {
  "/admin/lojas": "Lojas, gerentes e lançamentos",
  "/admin/resgates": "Aprovar recompensas das conquistas",
  "/admin/membros": "Buscar membros e moderar",
  "/admin/pecas": "Criar peças e baixar QR",
  "/admin/conquistas": "Regras das conquistas",
  "/admin/campanhas": "Datas do ranking da campanha",
  "/admin/equipe": "Quem acessa o painel",
  "/admin/registro": "Histórico de ações",
};

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<div className="card h-64 animate-pulse" />}>
      <Summary searchParams={searchParams} />
    </Suspense>
  );
}

async function Summary({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const admin = await requireAdmin(["MODERATOR"]);
  const sp = await searchParams;
  const since = hoursAgo(24);
  const [members, registrations, regs24, requested, items, recent] = await Promise.all([
    db.customer.count(),
    db.itemRegistration.count(),
    db.itemRegistration.count({ where: { createdAt: { gte: since } } }),
    db.rewardClaim.count({ where: { status: "REQUESTED" } }),
    db.item.count({ where: { active: true } }),
    db.itemRegistration.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { customer: { select: { nickname: true } }, item: { select: { name: true, badgeImage: true } } },
    }),
  ]);
  const firstName = admin.name.split(/\s+/)[0];
  const shortcuts = NAV.slice(1).filter((n) => canSee(admin.role, n.roles));
  const moderator = canSee(admin.role, ["MODERATOR"]);

  return (
    <>
      <PageHeader eyebrow="Dia a dia" title={`Olá, ${firstName}!`} description="Como está o clube agora." />

      {sp["sem-permissao"] && <p className="card mb-4 p-4 font-bold text-wine">Seu papel não tem acesso àquela página.</p>}
      {moderator && requested > 0 && (
        <Link href="/admin/resgates" className="mb-6 flex items-center gap-4 rounded-[1.25rem] bg-mustard p-4 text-forest shadow-[var(--shadow-soft)] sm:p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest text-xl font-black text-mustard">{requested}</span>
          <span className="flex-1 font-bold leading-snug">
            {requested === 1 ? "Uma recompensa está esperando" : `${requested} recompensas estão esperando`} sua aprovação
          </span>
          <span aria-hidden="true" className="text-2xl">→</span>
        </Link>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Membros" value={members.toLocaleString("pt-BR")} tone="wine" />
        <Stat label="Registros nas últimas 24h" value={regs24.toLocaleString("pt-BR")} tone="mustard" />
        <Stat label="Peças registradas" value={registrations.toLocaleString("pt-BR")} hint="desde o início" />
        <Stat label="Peças ativas" value={items} hint="na coleção" />
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Últimos registros" subtitle="Peças escaneadas pelos membros">
          {recent.length === 0 ? (
            <Empty>Ninguém registrou peças ainda.</Empty>
          ) : (
            <ul>
              {recent.map((r) => (
                <Row key={r.id}>
                  <ItemIcon src={uploadUrl(r.item.badgeImage)} name={r.item.name} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{r.customer.nickname}</span>
                    <span className="block truncate text-sm text-muted">{r.item.name}</span>
                  </span>
                  <span className="text-xs text-muted">{formatDateTime(r.createdAt)}</span>
                </Row>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Atalhos">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {shortcuts.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="flex h-full items-center gap-3 rounded-2xl bg-cream/70 p-3 transition-colors hover:bg-mustard/30">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{n.label}</span>
                    <span className="block text-xs text-muted">{HINTS[n.href]}</span>
                  </span>
                  <span aria-hidden="true" className="text-wine">→</span>
                </Link>
              </li>
            ))}
            {admin.role === "ADMIN" && (
              <li>
                <a href="/admin/relatorio" className="flex h-full items-center gap-3 rounded-2xl bg-cream/70 p-3 transition-colors hover:bg-mustard/30">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">Relatório (CSV)</span>
                    <span className="block text-xs text-muted">Participação, sem dados pessoais</span>
                  </span>
                  <span aria-hidden="true" className="text-wine">↓</span>
                </a>
              </li>
            )}
          </ul>
        </Panel>
      </div>
    </>
  );
}
