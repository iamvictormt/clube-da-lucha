import Link from "next/link";
import { Mask } from "@/components/brand";

const THEMES = {
  wine: { hero: "bg-wine text-cream", sub: "text-cream/80", ring: "bg-wine-dark", chip: "bg-wine-dark/70 text-cream", eyebrow: "text-mustard", brand: "text-mustard" },
  forest: { hero: "bg-forest text-cream", sub: "text-cream/80", ring: "bg-leaf", chip: "bg-leaf/80 text-cream", eyebrow: "text-mustard", brand: "text-mustard" },
  mustard: { hero: "bg-mustard text-forest", sub: "text-forest/75", ring: "bg-[#d4a12f]", chip: "bg-forest/10 text-forest", eyebrow: "text-wine", brand: "text-wine" },
} as const;

/**
 * Moldura das telas de entrada. Celular/tablet: herói colorido no topo e o formulário
 * numa folha creme que sobe por cima. Computador: duas colunas.
 */
export function AuthShell({
  tone,
  badge,
  eyebrow,
  title,
  text,
  chips,
  heading,
  intro,
  children,
  footer,
}: {
  tone: keyof typeof THEMES;
  badge?: string;
  eyebrow: string;
  title: string;
  text: string;
  chips: string[];
  heading: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const t = THEMES[tone];
  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className={`relative flex flex-col overflow-hidden px-5 pb-12 pt-5 sm:px-8 lg:min-h-dvh lg:px-12 lg:pb-12 lg:pt-8 ${t.hero}`}>
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex flex-col leading-none" aria-label="Clube da Lucha — início">
            <span className={`text-[0.6rem] font-black tracking-wider ${t.brand}`}>CLUBE DA</span>
            <span className="text-xl font-black tracking-tight">LUCHA</span>
          </Link>
          {badge && <span className={`rounded-full px-3 py-1 text-xs font-bold ${t.chip}`}>{badge}</span>}
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-4 text-center lg:py-6 sm:flex-row sm:gap-8 sm:text-left lg:flex-col lg:gap-0 lg:text-center">
          <div className="relative grid size-[min(40vw,150px)] shrink-0 place-items-center sm:size-[190px] lg:size-[min(26vw,44dvh,360px)]">
            <span className={`absolute inset-0 rounded-full ${t.ring}`} />
            <span className="absolute inset-[12%] rounded-full bg-cream" />
            <Mask className="intro-float relative size-[60%]" />
          </div>
          <div className="mt-4 max-w-md sm:mt-0 lg:mt-8">
            <p className={`text-xs font-black uppercase tracking-[0.18em] ${t.eyebrow}`}>{eyebrow}</p>
            <p className="mt-1 text-2xl font-black tracking-tight sm:text-4xl lg:text-5xl">{title}</p>
            <p className={`mt-1.5 text-sm sm:text-base lg:text-lg ${t.sub}`}>{text}</p>
            <ul className="mt-4 hidden flex-wrap sm:flex justify-center gap-2 sm:justify-start lg:justify-center">
              {chips.map((c) => (
                <li key={c} className={`rounded-full px-3 py-1 text-sm font-bold ${t.chip}`}>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <main className="relative -mt-8 flex flex-col rounded-t-[2rem] bg-cream px-5 pb-8 pt-7 sm:px-8 lg:mt-0 lg:min-h-dvh lg:justify-center lg:rounded-none lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-2xl font-black tracking-tight sm:text-4xl">{heading}</h1>
          {intro && <div className="mt-2 text-muted">{intro}</div>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
