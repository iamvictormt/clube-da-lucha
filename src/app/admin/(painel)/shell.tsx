"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Mask } from "@/components/brand";
import { LogoutButton } from "@/components/confirm-dialog";
import { NAV_GROUPS, type NavIcon } from "@/lib/admin-nav";

type Item = { href: string; label: string; icon: NavIcon; group: (typeof NAV_GROUPS)[number] };
type Props = {
  items: Item[];
  badges: Record<string, number>;
  user: { name: string; role: string };
  logout: () => Promise<void>;
};

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell(props: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = props.items.find((i) => isActive(pathname, i.href));

  // Fecha a gaveta ao navegar; Esc fecha; trava a rolagem do fundo enquanto aberta.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Computador e tablet deitado: barra lateral fixa */}
      <aside id="admin-sidebar" className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Panel {...props} pathname={pathname} />
      </aside>

      {/* Celular e tablet em pé: barra no topo + gaveta */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-forest px-3 text-cream shadow-[0_1px_0_rgb(0_0_0/0.15)] lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid size-10 place-items-center rounded-xl hover:bg-white/10"
          aria-label="Abrir menu"
          aria-expanded={open}
          aria-controls="admin-drawer"
        >
          <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <span className="min-w-0 flex-1 truncate font-bold">{current?.label ?? "Equipe"}</span>
        <Link href="/admin" aria-label="Resumo">
          <Mask className="size-8" />
        </Link>
      </header>

      <div className={`fixed inset-0 z-40 lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div
          className={`scrim absolute inset-0 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <div
          id="admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu da equipe"
          inert={!open}
          className={`absolute inset-y-0 left-0 w-[min(18rem,86vw)] shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <Panel {...props} pathname={pathname} onClose={() => setOpen(false)} />
        </div>
      </div>
    </>
  );
}

function Panel({ items, badges, user, logout, pathname, onClose }: Props & { pathname: string; onClose?: () => void }) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="flex h-full flex-col bg-forest text-cream">
      <div className="flex items-center gap-3 px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <Mask className="size-10 shrink-0" />
        <span className="leading-none">
          <span className="block text-[0.7rem] font-black uppercase tracking-wide text-mustard">Clube da</span>
          <span className="block text-xl font-black uppercase">Lucha</span>
        </span>
        <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-cream/80">equipe</span>
        {onClose && (
          <button type="button" onClick={onClose} className="-mr-2 grid size-9 place-items-center rounded-xl hover:bg-white/10" aria-label="Fechar menu">
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      <nav aria-label="Menu da equipe" className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV_GROUPS.map((group) => {
          const list = items.filter((i) => i.group === group);
          if (!list.length) return null;
          return (
            <div key={group} className="mt-4 first:mt-1">
              <p className="px-3 pb-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cream/45">{group}</p>
              <ul className="space-y-0.5">
                {list.map((i) => {
                  const active = isActive(pathname, i.href);
                  const badge = badges[i.href] ?? 0;
                  return (
                    <li key={i.href}>
                      <Link
                        href={i.href}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-medium transition-colors ${
                          active ? "bg-cream font-bold text-forest" : "text-cream/85 hover:bg-white/10 hover:text-cream"
                        }`}
                      >
                        <Icon name={i.icon} className={`size-5 shrink-0 ${active ? "text-wine" : "text-cream/60 group-hover:text-cream"}`} />
                        <span className="flex-1">{i.label}</span>
                        {badge > 0 && (
                          <span className="min-w-6 rounded-full bg-mustard px-1.5 text-center text-xs font-black leading-6 text-forest" aria-label={`${badge} pendentes`}>
                            {badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mustard font-black text-forest">{initials || "?"}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate font-bold">{user.name}</span>
            {user.role !== user.name && <span className="block text-sm text-cream/60">{user.role}</span>}
          </span>
          <LogoutButton
            action={logout}
            description="Para voltar ao painel, você vai precisar entrar de novo com e-mail e senha."
            className="rounded-xl px-3 py-2 text-sm font-bold text-cream/80 hover:bg-white/10 hover:text-cream"
          />
        </div>
      </div>
    </div>
  );
}

const PATHS: Record<NavIcon, string> = {
  home: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z",
  cash: "M3 7h18v10H3zM7 7v10M17 7v10M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  store: "M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3M10 20v-5h4v5",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.7-3.4 3.3-5.5 6.5-5.5s5.8 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.5 3.5 5.2",
  box: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20h7M10 17h4",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  team: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5",
  log: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7",
  coins: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM12 9.5v5",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4M12 16.8v.1",
};

function Icon({ name, className }: { name: NavIcon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
