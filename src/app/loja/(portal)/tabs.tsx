"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/loja", label: "Lançar pontos" },
  { href: "/loja/premio", label: "Validar prêmio" },
  { href: "/loja/historico", label: "Histórico" },
  { href: "/loja/equipe", label: "Equipe", manager: true },
];

export function StoreTabs({ manager }: { manager: boolean }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Seções da loja"
      className="mx-auto max-w-3xl overflow-x-auto px-4 sm:px-6 [scrollbar-width:none]"
    >
      <ul className="flex gap-1">
        {TABS.filter((t) => manager || !t.manager).map((t) => {
          const active =
            t.href === "/loja" ? path === "/loja" : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-t-2xl px-4 py-2.5 text-sm font-bold transition-colors ${
                  active
                    ? "bg-cream text-forest"
                    : "text-cream/75 hover:bg-leaf/60 hover:text-cream"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
