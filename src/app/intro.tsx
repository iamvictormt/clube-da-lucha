"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ItemIcon, Mask } from "@/components/brand";

type Props = {
  collections: { id: string; name: string; image: string | null; count: number }[];
  achievements: { id: string; name: string; description: string; image: string | null }[];
};

type Theme = "wine" | "cream" | "mustard" | "forest";
const THEME: Record<Theme, { bg: string; fg: string; soft: string; btn: string }> = {
  wine: { bg: "bg-wine", fg: "text-cream", soft: "text-cream/80", btn: "bg-cream text-wine" },
  cream: { bg: "bg-cream", fg: "text-forest", soft: "text-muted", btn: "bg-wine text-white" },
  mustard: { bg: "bg-mustard", fg: "text-forest", soft: "text-forest/75", btn: "bg-forest text-cream" },
  forest: { bg: "bg-forest", fg: "text-cream", soft: "text-cream/75", btn: "bg-mustard text-forest" },
};

const SLIDE_MS = 5500;

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export function Intro({ collections, achievements }: Props) {
  const total = collections.reduce((s, c) => s + c.count, 0);
  const slides: { theme: Theme; label: string; art: ReactNode; eyebrow: string; title: ReactNode; text: ReactNode }[] = [
    {
      theme: "wine",
      label: "Boas-vindas",
      art: (
        <div className="relative grid place-items-center">
          <span className="absolute size-[min(78vw,46dvh,400px)] rounded-full bg-wine-dark" />
          <span className="absolute size-[min(60vw,36dvh,310px)] rounded-full bg-cream" />
          <Mask className="intro-float relative size-[min(46vw,27dvh,230px)]" />
        </div>
      ),
      eyebrow: "Nachoman apresenta",
      title: "Clube da Lucha",
      text: "Toda embalagem da Nachoman traz um luchador. Junte todos e mostre quem manda no ringue.",
    },
    {
      theme: "cream",
      label: "Escanear",
      art: <ScanArt />,
      eyebrow: "Passo 1",
      title: "Escaneou, ganhou.",
      text: "Aponte a câmera para o QR da peça. A insígnia cai na hora no seu perfil.",
    },
    {
      theme: "mustard",
      label: "Colecionar",
      art: (
        <ul className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)] gap-2.5">
          {collections.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-card/90 p-2.5 pr-4 shadow-[var(--shadow-soft)]">
              <ItemIcon src={c.image} name={c.name} size={48} />
              <span className="flex-1 font-bold">{c.name}</span>
              <span className="text-xl font-black">{c.count}</span>
            </li>
          ))}
        </ul>
      ),
      eyebrow: "Passo 2",
      title: `${total} peças para colecionar.`,
      text: "Paper toys, máscaras, adesivos e o ringue da Nacho Box. Cada peça conta uma vez.",
    },
    {
      theme: "forest",
      label: "Conquistas",
      art: (
        <ul className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)] gap-2.5">
          {achievements.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-cream/10 p-2.5 pr-4 ring-1 ring-cream/15">
              <ItemIcon src={a.image} name={a.name} size={44} />
              <span className="min-w-0">
                <span className="block font-bold text-cream">{a.name}</span>
                <span className="block truncate text-sm text-cream/70">{a.description}</span>
              </span>
            </li>
          ))}
        </ul>
      ),
      eyebrow: "Passo 3",
      title: "Fechou a coleção? Conquista!",
      text: "Cada coleção completa libera uma insígnia especial e uma recompensa para você pedir no app.",
    },
    {
      theme: "cream",
      label: "Ranking",
      art: <PodiumArt />,
      eyebrow: "Passo 4",
      title: "Suba no ranking.",
      text: "Dispute com outros colecionadores no ranking da semana, da campanha e no geral. Lá aparece só o seu apelido.",
    },
    {
      theme: "wine",
      label: "Pontos",
      art: <PointsArt />,
      eyebrow: "E tem mais",
      title: "Comeu, pontuou.",
      text: "Informe seu CPF no caixa e junte pontos a cada compra para trocar por comida.",
    },
  ];
  const count = slides.length + 1;

  const scroller = useRef<HTMLDivElement>(null);
  const anim = useRef(0);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const router = useRouter();
  const last = index === count - 1;
  const theme = THEME[last ? "cream" : slides[index].theme];

  // Slide atual guardado também num ref, para os cliques seguidos não dependerem da rolagem.
  const indexRef = useRef(0);
  const animating = useRef(false);
  const show = useCallback((i: number) => {
    indexRef.current = i;
    // Baixa prioridade: o React redesenha barras/cores sem segurar os quadros da rolagem.
    startTransition(() => setIndex(i));
  }, []);

  const endScroll = useCallback(() => {
    const el = scroller.current;
    clearTimeout(anim.current);
    animating.current = false;
    if (el) el.style.scrollSnapType = "";
  }, []);

  const go = useCallback(
    (i: number) => {
      const el = scroller.current;
      if (!el) return;
      const to = Math.max(0, Math.min(count - 1, i));
      // O slide muda na hora (barras, cores e botões). Antes dependia só dos eventos de rolagem,
      // que às vezes se perdem: aí a tela ia para um slide e as barras/botões ficavam em outro.
      show(to);
      const target = to * el.clientWidth;
      clearTimeout(anim.current);
      if (reduced) {
        el.scrollLeft = target;
        return;
      }
      // Rolagem suave nativa: o navegador anima fora da thread principal, sem travar.
      // O encaixe (scroll-snap) sai durante a rolagem, senão alguns navegadores a cancelam;
      // volta no fim (evento scrollend, ou um tempo limite nos navegadores sem ele).
      animating.current = true;
      el.style.scrollSnapType = "none";
      el.scrollTo({ left: target, behavior: "smooth" });
      anim.current = window.setTimeout(endScroll, 900);
    },
    [count, reduced, show, endScroll],
  );
  const step = useCallback((delta: number) => go(indexRef.current + delta), [go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  // Com cacheComponents, sair da página só a esconde (<Activity>) e o estado ficaria guardado.
  // Ao voltar (os efeitos rodam de novo), a intro recomeça do primeiro slide.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    endScroll();
    el.scrollLeft = 0;
    show(0);
    setHeld(false);
    return endScroll;
  }, [show, endScroll]);

  // Mantém o slide atual quando a tela gira (celular/tablet) ou a janela muda de tamanho.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      el.scrollTo({ left: indexRef.current * width });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={`relative h-dvh overflow-hidden transition-colors duration-500 ${theme.bg}`}>
      {/* Barras de progresso, como stories: enchem sozinhas e passam para o próximo. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto max-w-5xl px-5 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex gap-1.5" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" tabIndex={-1} onClick={() => go(i)} className="h-4 flex-1 py-1.5">
              <span className={`block h-1 overflow-hidden rounded-full bg-current/25 ${theme.fg}`}>
                <span
                  key={i === index ? `on-${index}` : `off-${i}`}
                  className={`block h-full origin-left rounded-full bg-current ${
                    i < index || (i === index && reduced) ? "" : i === index ? "intro-fill" : "scale-x-0"
                  }`}
                  style={i === index && !reduced ? { animationDuration: `${SLIDE_MS}ms`, animationPlayState: held ? "paused" : "running" } : undefined}
                  // No último slide, a barra cheia leva para o login (como clicar em "Entrar no clube").
                  onAnimationEnd={() => (last ? router.push("/entrar") : step(1))}
                />
              </span>
            </button>
          ))}
        </div>
        <div className={`mt-2 flex items-center justify-between ${theme.fg}`}>
          <span className="text-xs font-black uppercase leading-none tracking-wide">
            Clube da
            <br />
            <span className="text-lg">Lucha</span>
          </span>
          {!last && (
            <Link href="/entrar" className="pointer-events-auto rounded-full px-3 py-2 text-sm font-bold opacity-85 hover:opacity-100">
              Pular
            </Link>
          )}
        </div>
      </div>

      <div
        ref={scroller}
        onScroll={(e) => {
          // Durante a animação dos botões o slide já foi definido; aqui só entra o arrastar com o dedo.
          if (animating.current) return;
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          if (i !== indexRef.current) show(i);
        }}
        onScrollEnd={() => {
          if (animating.current) endScroll();
        }}
        onPointerDown={() => setHeld(true)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carrossel"
        aria-label="Conheça o Clube da Lucha"
      >
        {slides.map((s, i) => (
          <Slide key={s.label} n={i} count={count} label={s.label} theme={s.theme} active={i === index} art={s.art}>
            <p className={`text-sm font-black uppercase tracking-[0.14em] ${s.theme === "cream" ? "text-wine" : THEME[s.theme].soft}`}>{s.eyebrow}</p>
            <h1 className="mt-2 text-[clamp(1.6rem,min(10vw,7.5dvh),4.25rem)] font-black leading-[0.98] tracking-tight">{s.title}</h1>
            <p className={`mt-3 max-w-md text-[clamp(0.95rem,min(4.4vw,2.6dvh),1.25rem)] leading-snug ${THEME[s.theme].soft}`}>{s.text}</p>
          </Slide>
        ))}

        <Slide n={count - 1} count={count} label="Entrar" theme="cream" active={last} art={<FinalArt />}>
          <h1 className="text-[clamp(1.6rem,min(10vw,7.5dvh),4.25rem)] font-black leading-[0.98] tracking-tight">Pronto para subir no ringue?</h1>
          <p className="mt-3 max-w-md text-[clamp(0.95rem,min(4.4vw,2.6dvh),1.25rem)] leading-snug text-muted">
            Entrar é rápido e sem senha. Se for sua primeira vez, a gente cria sua conta.
          </p>
          <Link href="/entrar" className="btn btn-wine mt-6 w-full max-w-sm py-4 text-lg">
            Entrar no clube
          </Link>
          <Link href="/regulamento" className="mt-4 inline-block text-sm text-muted underline">
            Regulamento e privacidade
          </Link>
        </Slide>
      </div>

      {!last && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto flex max-w-5xl items-center justify-between px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => step(-1)}
            className={`pointer-events-auto rounded-full px-4 py-3 font-bold transition-opacity ${theme.fg} ${index === 0 ? "invisible" : "opacity-80 hover:opacity-100"}`}
          >
            Voltar
          </button>
          <button type="button" onClick={() => step(1)} className={`btn pointer-events-auto px-7 py-3.5 text-lg ${theme.btn}`}>
            {index === count - 2 ? "Vamos lá" : "Continuar"}
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
              <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

function Slide({
  n,
  count,
  label,
  theme,
  active,
  art,
  children,
}: {
  n: number;
  count: number;
  label: string;
  theme: Theme;
  active: boolean;
  art: ReactNode;
  children: ReactNode;
}) {
  const t = THEME[theme];
  return (
    <section
      role="group"
      aria-roledescription="slide"
      aria-label={`${n + 1} de ${count}: ${label}`}
      inert={!active}
      className={`h-full w-full shrink-0 snap-center ${t.bg} ${t.fg}`}
    >
      <div className="mx-auto flex h-full max-w-5xl flex-col px-6 pt-[calc(5.5rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] [@media(max-height:520px)]:pt-[calc(4.25rem+env(safe-area-inset-top))] [@media(max-height:520px)]:pb-[calc(4.75rem+env(safe-area-inset-bottom))] landscape:grid landscape:grid-cols-2 landscape:items-center landscape:gap-10 md:px-10">
        <div className={`grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] place-items-center ${active ? "intro-in" : ""}`}>
          {art}
        </div>
        <div className={`mt-6 landscape:mt-0 ${active ? "intro-in [animation-delay:90ms]" : ""}`}>
          {children}
        </div>
      </div>
    </section>
  );
}

function ScanArt() {
  return (
    <div className="relative aspect-[9/16] h-[min(44dvh,420px)] max-h-full rounded-[2.2rem] bg-forest p-2.5 shadow-[0_24px_50px_rgb(31_61_43/0.25)]">
      <div className="relative grid h-full place-items-center overflow-hidden rounded-[1.7rem] bg-card">
        <div className="absolute left-1/2 top-2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-forest/20" />
        <div className="relative size-[62%]">
          <QrGlyph />
          {["left-0 top-0 border-l-4 border-t-4 rounded-tl-xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-xl"].map((c) => (
            <span key={c} className={`absolute -m-3 size-7 border-wine ${c}`} />
          ))}
          {/* A camada tem a altura do QR: translateY(100%) leva a linha de cima até embaixo. */}
          <span className="intro-scan pointer-events-none absolute inset-0" aria-hidden="true">
            <span className="block h-1 rounded-full bg-wine shadow-[0_0_14px_3px_rgb(158_59_59/0.45)]" />
          </span>
        </div>
      </div>
    </div>
  );
}

function QrGlyph() {
  // QR ilustrativo (não é lido por câmeras).
  const cells = "1010001000011000100001000011001000100001111111000011111001010110011111001100111110110010010011100111011111000000001011001".split("");
  return (
    <svg viewBox="0 0 11 11" className="size-full text-forest" aria-hidden="true">
      {cells.map((c, i) => (c === "1" ? <rect key={i} x={i % 11} y={Math.floor(i / 11)} width="1" height="1" fill="currentColor" /> : null))}
      {[
        [0, 0],
        [8, 0],
        [0, 8],
      ].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x} y={y} width="3" height="3" fill="#fbf6ea" />
          <rect x={x + 0.25} y={y + 0.25} width="2.5" height="2.5" fill="none" stroke="currentColor" strokeWidth="0.5" />
          <rect x={x + 1} y={y + 1} width="1" height="1" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

function PodiumArt() {
  const steps = [
    { place: 2, h: "h-[62%]", tone: "bg-mustard text-forest" },
    { place: 1, h: "h-[86%]", tone: "bg-wine text-cream" },
    { place: 3, h: "h-[44%]", tone: "bg-forest text-cream" },
  ];
  return (
    <div className="flex h-[min(42dvh,380px)] w-full max-w-sm items-end gap-2">
      {steps.map((s) => (
        <div key={s.place} className="flex h-full flex-1 flex-col items-center justify-end">
          <div className={`grid w-full place-items-start justify-center rounded-t-2xl pt-3 text-4xl font-black ${s.h} ${s.tone}`}>{s.place}º</div>
        </div>
      ))}
    </div>
  );
}

function PointsArt() {
  return (
    <div className="relative w-full max-w-xs">
      <div className="rotate-[-4deg] rounded-3xl bg-cream p-6 text-forest shadow-[0_24px_50px_rgb(0_0_0/0.25)]">
        <p className="text-sm font-bold uppercase tracking-widest text-wine">Cada compra</p>
        <p className="mt-1 text-[clamp(2.6rem,min(14vw,9dvh),4rem)] font-black leading-none">
          R$ 1 <span className="text-wine">=</span> 1
        </p>
        <p className="text-xl font-bold">ponto</p>
        <div className="my-4 border-t-2 border-dashed border-line" />
        <div className="flex gap-2 text-3xl" aria-hidden="true">
          <span>🌮</span>
          <span>🌯</span>
          <span>🧀</span>
          <span>🥤</span>
        </div>
      </div>
      <span className="intro-pop absolute -right-2 -top-4 rotate-6 rounded-full bg-mustard px-4 py-2 font-black text-forest shadow-[var(--shadow-soft)]">+87 pts</span>
    </div>
  );
}

function FinalArt() {
  return (
    <div className="relative grid place-items-center">
      <span className="absolute size-[min(70vw,44dvh,380px)] rounded-full bg-mustard/40" />
      <span className="absolute size-[min(52vw,33dvh,280px)] rounded-full bg-mustard/60" />
      <Mask className="intro-float relative size-[min(44vw,28dvh,240px)]" />
    </div>
  );
}
