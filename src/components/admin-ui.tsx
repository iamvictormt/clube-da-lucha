import Link from "next/link";
import type { ReactNode } from "react";

/** Peças visuais do painel da equipe: mesmo visual do app do cliente (creme, cartões suaves, vinho e mostarda). */

export function PageHeader({
  eyebrow,
  back,
  title,
  description,
  action,
}: {
  /** Grupo do menu: "Dia a dia", "Catálogo" ou "Gestão". */
  eyebrow?: ReactNode;
  /** Página de detalhe: a lista de onde veio, ao lado do grupo (Catálogo › Coleções). */
  back?: { href: string; label: string };
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {(eyebrow || back) && (
          <p className="eyebrow flex flex-wrap items-center gap-x-1.5 text-sm uppercase tracking-[0.12em]">
            {eyebrow}
            {back && (
              <>
                {eyebrow && (
                  <svg viewBox="0 0 20 20" className="size-3.5 opacity-60" aria-hidden="true">
                    <path d="M8 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <Link href={back.href} className="underline decoration-2 underline-offset-4 hover:text-wine-dark">
                  {back.label}
                </Link>
              </>
            )}
          </p>
        )}
        <h1 className="text-[1.75rem] font-black leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[0.95rem] text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
  bodyClassName = "",
  dashed = false,
  id,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  dashed?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={`${dashed ? "rounded-[1.25rem] border-2 border-dashed border-line bg-card/50" : "card"} p-4 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {title && <h2 className="text-lg font-black tracking-tight sm:text-xl">{title}</h2>}
            {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, tone = "card" }: { label: string; value: ReactNode; hint?: string; tone?: "card" | "wine" | "mustard" | "forest" }) {
  const tones = {
    card: "card",
    wine: "rounded-[1.25rem] bg-wine text-cream",
    mustard: "rounded-[1.25rem] bg-mustard text-forest",
    forest: "rounded-[1.25rem] bg-forest text-cream",
  };
  return (
    <div className={`${tones[tone]} p-4 sm:p-5`}>
      <dt className={`text-sm font-bold ${tone === "card" ? "text-muted" : "opacity-80"}`}>{label}</dt>
      <dd className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{value}</dd>
      {hint && <p className={`mt-0.5 text-xs ${tone === "card" ? "text-muted" : "opacity-75"}`}>{hint}</p>}
    </div>
  );
}

export function Chip({ children, tone = "line" }: { children: ReactNode; tone?: "line" | "mustard" | "leaf" | "wine" | "forest" }) {
  const tones = {
    line: "bg-line/70 text-forest",
    mustard: "bg-mustard text-forest",
    leaf: "bg-leaf/15 text-leaf",
    wine: "bg-wine/12 text-wine",
    forest: "bg-forest text-cream",
  };
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${tones[tone]}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-cream/60 px-4 py-6 text-center text-muted">{children}</p>;
}

/** Linha de lista: no celular vira um cartão empilhado; a partir do tablet, uma linha. */
export function Row({ children, href, className = "" }: { children: ReactNode; href?: string; className?: string }) {
  const cls = `flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0 ${className}`;
  return <li className="border-b border-line last:border-0">{href ? <Link href={href} className={`${cls} -mx-2 rounded-xl px-2 hover:bg-cream/60`}>{children}</Link> : <div className={cls}>{children}</div>}</li>;
}

export function Initials({ name, size = 40, className = "" }: { name: string; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-mustard font-black text-forest ${className}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials || "?"}
    </span>
  );
}
