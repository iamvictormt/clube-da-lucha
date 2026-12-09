import Link from "next/link";
import { Suspense } from "react";
import { Empty, PageHeader, Panel } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/admin";
import { actionsOf, describeLogs, IMPORTANT_ACTIONS, LOG_CATEGORIES, type LogCategory } from "@/lib/audit-labels";
import { db } from "@/lib/db";
import { hoursAgo } from "@/lib/format";

export default function LogPage({ searchParams }: PageProps<"/admin/registro">) {
  return (
    <>
      <PageHeader
        eyebrow="Gestão"
        title="Registro de ações"
        description="Só o que importa: acessos dados ou tirados, pontos desfeitos, recompensas, moderação, criações no catálogo e dados exportados. Últimos 90 dias."
      />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Log searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const day = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", timeZone: "America/Sao_Paulo" });
const hour = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

const ICONS: Record<string, string> = {
  key: "M14.5 9.5a4.5 4.5 0 1 1-1.3-3.2 4.5 4.5 0 0 1 1.3 3.2zM13.2 12.8L20 19.6M17 16.6l2-2",
  coin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 1.9-3 .9-3 2 1.3 1.8 3 1.8 3-.8 3-1.8M12 6.5v11",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  box: "M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10",
  download: "M12 4v11M7 10l5 5 5-5M4 20h16",
};

async function Log({ searchParams }: { searchParams: PageProps<"/admin/registro">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const tipo = typeof sp.tipo === "string" && sp.tipo in LOG_CATEGORIES ? (sp.tipo as LogCategory) : null;
  const logs = await db.auditLog.findMany({
    where: { action: { in: tipo ? actionsOf(tipo) : IMPORTANT_ACTIONS }, createdAt: { gte: hoursAgo(24 * 90) } },
    orderBy: { createdAt: "desc" },
    take: 150,
    include: { admin: { select: { name: true } }, storeUser: { select: { name: true, role: true, store: { select: { name: true } } } } },
  });
  const describe = await describeLogs(logs);

  const groups = new Map<string, { id: string; when: Date; who: string; where: string; category: LogCategory; text: string }[]>();
  for (const l of logs) {
    const d = describe(l);
    if (!d) continue;
    const who = l.admin?.name ?? l.storeUser?.name ?? "Sistema";
    const where = l.admin ? "Painel" : l.storeUser ? `${l.storeUser.role === "MANAGER" ? "Gerente" : "Vendedor"} · ${l.storeUser.store.name}` : "";
    const k = day.format(l.createdAt);
    groups.set(k, [...(groups.get(k) ?? []), { id: l.id, when: l.createdAt, who, where, ...d }]);
  }
  const today = day.format(new Date());

  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${active ? "bg-forest text-cream" : "bg-card text-forest hover:bg-mustard/25"}`;

  return (
    <div className="space-y-4 sm:space-y-6">
      <nav aria-label="Filtrar por tipo" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ul className="flex gap-2">
          <li>
            <Link href="/admin/registro" className={chip(!tipo)} aria-current={!tipo ? "page" : undefined}>
              Tudo
            </Link>
          </li>
          {(Object.keys(LOG_CATEGORIES) as LogCategory[]).map((c) => (
            <li key={c}>
              <Link href={`/admin/registro?tipo=${c}`} className={chip(tipo === c)} aria-current={tipo === c ? "page" : undefined}>
                {LOG_CATEGORIES[c].label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {groups.size === 0 && <Empty>Nada registrado {tipo ? "neste tipo " : ""}nos últimos 90 dias.</Empty>}

      {[...groups].map(([label, rows]) => (
        <Panel key={label} title={<span className="capitalize">{label === today ? "Hoje" : label}</span>}>
          <ol className="divide-y divide-line">
            {rows.map((r) => {
              const c = LOG_CATEGORIES[r.category];
              return (
                <li key={r.id} className="flex items-start gap-3 py-3">
                  <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${c.tone}`} title={c.label}>
                    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={ICONS[c.icon]} />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug">
                      <strong>{r.who}</strong> {r.text}.
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {hour.format(r.when)}
                      {r.where && ` · ${r.where}`} · {c.label}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>
      ))}
    </div>
  );
}
