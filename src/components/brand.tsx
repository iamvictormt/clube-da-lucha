import Link from "next/link";

/** Ícone do luchador (marca e avatar padrão). Arte original em assets/luchador-original.webp. */
export function Mask({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/luchador.webp" alt="" aria-hidden="true" draggable={false} className={`select-none object-contain ${className}`} />;
}

export function Wordmark({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`inline-flex flex-col leading-none text-wine ${className}`} aria-label="Clube da Lucha — início">
      <span className="text-[0.6rem] font-black tracking-wider">CLUBE DA</span>
      <span className="text-xl font-black tracking-tight">LUCHA</span>
    </Link>
  );
}

export function Avatar({ src, size = 56, ring = true }: { src?: string | null; size?: number; ring?: boolean }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-card ${ring ? "border-[3px] border-wine" : ""}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <Mask className="size-[78%]" />
      )}
    </span>
  );
}

export function Progress({ value, total, label }: { value: number; total: number; label: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={total}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Ícone da peça: a própria imagem enviada pelo admin, sem fundo. Peça que falta aparece apagada. */
/** Foto do prêmio da loja de pontos: quadrado arredondado, a foto enche o espaço. */
export function RewardPhoto({ src, name, size = 56, className = "" }: { src?: string | null; name: string; size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-cream ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <Mask className="size-[58%] opacity-25" />
      )}
    </span>
  );
}

export function ItemIcon({ src, name, owned = true, size = 56 }: { src?: string | null; name: string; owned?: boolean; size?: number }) {
  return (
    <span
      role="img"
      aria-label={`${name}${owned ? "" : " (falta)"}`}
      className="inline-grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
      title={name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className={`size-full object-contain ${owned ? "drop-shadow-[0_2px_3px_rgb(31_61_43/0.18)]" : "opacity-30 grayscale"}`} />
      ) : (
        // Sem imagem ainda: silhueta neutra da máscara.
        <span className={`grid size-full place-items-center rounded-[28%] border-2 border-dashed ${owned ? "border-wine/40 bg-wine/5" : "border-line"}`}>
          <Mask className={`size-[62%] ${owned ? "opacity-70" : "opacity-20 grayscale"}`} />
        </span>
      )}
    </span>
  );
}
