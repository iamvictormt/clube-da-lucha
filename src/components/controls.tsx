"use client";

/**
 * Controles de formulário do sistema (no lugar dos nativos do navegador).
 * Todos enviam o valor por um <input> de verdade, então funcionam em qualquer <form>.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { isValidCpf } from "@/lib/format";
import { MASKS, type MaskName } from "@/lib/masks";

const Chevron = ({ open = false }: { open?: boolean }) => (
  <svg
    viewBox="0 0 20 20"
    className={`size-5 shrink-0 text-forest transition-transform ${open ? "rotate-180" : ""}`}
    aria-hidden="true"
  >
    <path
      d="M6 8l4 4 4-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Tick = () => (
  <svg
    viewBox="0 0 20 20"
    className="size-4 shrink-0 text-wine"
    aria-hidden="true"
  >
    <path
      d="M5 10.5l3.2 3L15 7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Fecha o popover ao clicar fora ou apertar Esc. */
function useDismiss(
  open: boolean,
  close: () => void,
  ref: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

/** Volta ao valor inicial quando o formulário é limpo (o React limpa depois de salvar). */
function useFormReset(
  ref: React.RefObject<HTMLElement | null>,
  reset: () => void,
) {
  const cb = useRef(reset);
  // Atualiza logo após cada render (antes de qualquer timer), para o reset usar o valor atual.
  useLayoutEffect(() => {
    cb.current = reset;
  });
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    // O evento "reset" vem antes de o navegador restaurar os campos: espera ele terminar,
    // senão o valor antigo guardado no HTML escreve por cima do nosso.
    const on = () => setTimeout(() => cb.current(), 0);
    form.addEventListener("reset", on);
    return () => form.removeEventListener("reset", on);
  }, [ref]);
}

const POPOVER =
  "absolute left-0 right-0 z-40 mt-1.5 rounded-2xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgb(31_61_43/0.16)]";

// ───────────────────────── Caixa de seleção ─────────────────────────

/** Linha clicável com caixinha. `description` aparece em cinza embaixo do rótulo. */
export function Check({
  name,
  label,
  description,
  defaultChecked,
  value,
  className = "",
}: {
  name: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  defaultChecked?: boolean;
  value?: string;
  className?: string;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-xl bg-cream/60 px-3 py-2.5 text-sm transition-colors hover:bg-mustard/20 has-[:checked]:bg-mustard/30 ${description ? "items-start" : "items-center"} ${className}`}
    >
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className={`check ${description ? "mt-0.5" : ""}`}
      />
      <span className="min-w-0">
        <span className="font-bold">{label}</span>
        {description && (
          <span className="mt-0.5 block font-normal text-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

// ───────────────────────── Lista de opções ─────────────────────────

export type Option = { value: string; label: string };

export function Select({
  name,
  options,
  defaultValue,
  placeholder = "Escolha…",
  id,
  onChange,
}: {
  name: string;
  options: Option[];
  defaultValue?: string;
  placeholder?: string;
  id?: string;
  onChange?: (value: string) => void;
}) {
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const [value, setValue] = useState(defaultValue ?? options[0]?.value ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useDismiss(open, () => setOpen(false), root);
  useFormReset(root, () => setValue(defaultValue ?? options[0]?.value ?? ""));

  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const current = options.find((o) => o.value === value);

  function show() {
    setActive(index);
    setOpen(true);
  }
  function pick(i: number) {
    const o = options[i];
    if (!o) return;
    setValue(o.value);
    onChange?.(o.value);
    setOpen(false);
    button.current?.focus();
  }
  function onKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      setActive((a) =>
        Math.min(last, Math.max(0, a + (e.key === "ArrowDown" ? 1 : -1))),
      );
    } else if (e.key === "Home" || e.key === "End") {
      if (!open) return;
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : last);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) pick(active);
      else show();
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const k = e.key.toLowerCase();
      const from = open ? active : index;
      const order = [...options.slice(from + 1), ...options.slice(0, from + 1)];
      const hit = order.find((o) => o.label.toLowerCase().startsWith(k));
      if (hit) {
        const i = options.indexOf(hit);
        if (open) setActive(i);
        else pick(i);
      }
    }
  }

  return (
    <div ref={root} className="relative">
      <input type="hidden" name={name} value={value} />
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className={`field flex items-center justify-between gap-2 text-left ${open ? "border-mustard" : ""}`}
      >
        <span className={`truncate ${current ? "" : "text-muted"}`}>
          {current?.label ?? placeholder}
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`${POPOVER} max-h-64 overflow-auto`}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
            >
              <button
                type="button"
                tabIndex={-1}
                onClick={() => pick(i)}
                onPointerMove={() => setActive(i)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[0.95rem] ${
                  i === active ? "bg-cream" : ""
                } ${o.value === value ? "font-bold text-wine" : "text-forest"}`}
              >
                <span className="truncate">{o.label}</span>
                {o.value === value && <Tick />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ───────────────────────── Data ─────────────────────────

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];
const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

function parseIso(iso?: string | null) {
  const m = iso && /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const dt = new Date(y, mo, d);
  return dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d
    ? { y, m: mo, d }
    : null;
}
const isoToText = (iso?: string | null) => {
  const p = parseIso(iso);
  return p ? `${pad(p.d)}/${pad(p.m + 1)}/${p.y}` : "";
};
function maskText(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("/");
}

/** Campo de data dd/mm/aaaa com calendário. Envia AAAA-MM-DD no `name`. */
export function DateInput({
  name,
  id,
  defaultValue,
  required,
  min,
  max: maxProp,
  notAfterToday = false,
  invalid,
  describedBy,
  onChange,
}: {
  name: string;
  id?: string;
  defaultValue?: string;
  required?: boolean;
  min?: string;
  max?: string;
  /** Não deixa escolher datas futuras (ex.: nascimento). */
  notAfterToday?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onChange?: (iso: string) => void;
}) {
  const auto = useId();
  const inputId = id ?? auto;
  // "Hoje" só é calculado no navegador (abrir o calendário ou digitar), nunca na renderização.
  const [today, setToday] = useState("");
  const getToday = () => {
    const t = new Date();
    const v = toIso(t.getFullYear(), t.getMonth(), t.getDate());
    if (v !== today) setToday(v);
    return v;
  };
  const maxFor = (t: string) =>
    notAfterToday && (!maxProp || t < maxProp) ? t : maxProp;
  const max = maxFor(today);
  const [iso, setIso] = useState(parseIso(defaultValue) ? defaultValue! : "");
  const [text, setText] = useState(isoToText(defaultValue));
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"days" | "years">("days");
  const initial = parseIso(defaultValue);
  const [view, setView] = useState({
    y: initial?.y ?? 2000,
    m: initial?.m ?? 0,
  });
  const [yearPage, setYearPage] = useState(
    (initial?.y ?? 2000) - ((initial?.y ?? 2000) % 12),
  );
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useDismiss(open, () => setOpen(false), root);
  useFormReset(root, () => {
    setIso(parseIso(defaultValue) ? defaultValue! : "");
    setText(isoToText(defaultValue));
  });

  const inRange = (v: string, limit = max) =>
    (!min || v >= min) && (!limit || v <= limit);

  function commit(next: string) {
    setIso(next);
    onChange?.(next);
  }
  function onType(raw: string) {
    const t = maskText(raw);
    setText(t);
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
    const p = m ? parseIso(`${m[3]}-${m[2]}-${m[1]}`) : null;
    const next = p ? toIso(p.y, p.m, p.d) : "";
    const ok = !!next && inRange(next, maxFor(getToday()));
    input.current?.setCustomValidity(
      t.length === 10 && !ok ? "Data inválida." : "",
    );
    commit(ok ? next : "");
    if (p) setView({ y: p.y, m: p.m });
  }
  function pickDay(d: number) {
    const next = toIso(view.y, view.m, d);
    setText(isoToText(next));
    input.current?.setCustomValidity("");
    commit(next);
    setOpen(false);
    input.current?.focus();
  }
  function toggle() {
    if (!open) {
      const t = getToday();
      const limit = maxFor(t);
      const p = parseIso(iso) ?? parseIso(limit && limit < t ? limit : t)!;
      setView({ y: p.y, m: p.m });
      setYearPage(p.y - (p.y % 12));
      setMode("days");
    }
    setOpen(!open);
  }
  const shift = (delta: number) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [
    ...Array(first).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  const navBtn =
    "grid size-9 place-items-center rounded-full text-forest hover:bg-cream disabled:opacity-30";

  return (
    <div ref={root} className="relative">
      <input type="hidden" name={name} value={iso} />
      <div className="relative">
        <input
          ref={input}
          id={inputId}
          value={text}
          onChange={(e) => onType(e.target.value)}
          inputMode="numeric"
          placeholder="dd/mm/aaaa"
          autoComplete="off"
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className="field pr-12"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={open ? "Fechar calendário" : "Abrir calendário"}
          aria-expanded={open}
          className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-xl text-forest hover:bg-cream"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
          </svg>
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Escolher data"
          className={`${POPOVER} p-3 sm:right-auto sm:w-80`}
        >
          <div className="mb-2 flex items-center justify-between gap-1">
            <button
              type="button"
              className={navBtn}
              aria-label={mode === "days" ? "Mês anterior" : "Anos anteriores"}
              onClick={() =>
                mode === "days" ? shift(-1) : setYearPage((p) => p - 12)
              }
            >
              <span className="rotate-90">
                <Chevron />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode(mode === "days" ? "years" : "days")}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-black capitalize hover:bg-cream"
              aria-label={
                mode === "days" ? "Escolher o ano" : "Voltar para os dias"
              }
            >
              {mode === "days"
                ? `${MONTHS[view.m]} ${view.y}`
                : `${yearPage} – ${yearPage + 11}`}
              <Chevron open={mode === "years"} />
            </button>
            <button
              type="button"
              className={navBtn}
              aria-label={mode === "days" ? "Próximo mês" : "Próximos anos"}
              onClick={() =>
                mode === "days" ? shift(1) : setYearPage((p) => p + 12)
              }
            >
              <span className="-rotate-90">
                <Chevron />
              </span>
            </button>
          </div>

          {mode === "days" ? (
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {WEEK.map((w, i) => (
                <span key={i} className="pb-1 text-xs font-bold text-muted">
                  {w}
                </span>
              ))}
              {cells.map((d, i) => {
                if (!d) return <span key={`e${i}`} />;
                const v = toIso(view.y, view.m, d);
                const selected = v === iso;
                return (
                  <button
                    key={v}
                    type="button"
                    disabled={!inRange(v)}
                    onClick={() => pickDay(d)}
                    aria-pressed={selected}
                    className={`aspect-square rounded-full text-sm font-medium transition-colors disabled:opacity-25 ${
                      selected
                        ? "bg-wine font-bold text-white"
                        : v === today
                          ? "ring-2 ring-inset ring-mustard hover:bg-cream"
                          : "hover:bg-cream"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => yearPage + i).map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setView((v) => ({ y, m: v.m }));
                    setMode("days");
                  }}
                  className={`rounded-xl py-2.5 text-sm font-bold ${y === view.y ? "bg-wine text-white" : "bg-cream/60 hover:bg-mustard/25"}`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ───────────────────────── Arquivo (imagem) ─────────────────────────

/** Escolha de imagem com prévia. Também aceita arrastar e soltar. */
export function ImageInput({
  name,
  id,
  required,
  currentUrl,
  round = false,
  accept = "image/png,image/webp,image/jpeg",
  maxMb = 2,
}: {
  name: string;
  id?: string;
  required?: boolean;
  currentUrl?: string | null;
  round?: boolean;
  accept?: string;
  maxMb?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; url: string } | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  useFormReset(input, () => {
    setFile(null);
    setError("");
  });

  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url);
    },
    [file],
  );

  function take(files: FileList | null) {
    const f = files?.[0];
    setError("");
    if (!f) return setFile(null);
    if (f.size > maxMb * 1024 * 1024) {
      setError(`A imagem passa de ${maxMb} MB.`);
      if (input.current) input.current.value = "";
      return setFile(null);
    }
    setFile({ name: f.name, url: URL.createObjectURL(f) });
  }
  function clear() {
    if (input.current) input.current.value = "";
    setFile(null);
    setError("");
  }

  const shown = file?.url ?? currentUrl ?? null;
  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (input.current && e.dataTransfer.files.length) {
            input.current.files = e.dataTransfer.files;
            take(e.dataTransfer.files);
          }
        }}
        className={`relative flex items-center gap-3 rounded-[0.85rem] border-[1.5px] border-dashed bg-white p-2 pr-2.5 transition-colors ${
          over
            ? "border-mustard bg-mustard/10"
            : error
              ? "border-wine"
              : "border-line"
        }`}
      >
        <input
          ref={input}
          id={id}
          name={name}
          type="file"
          accept={accept}
          required={required}
          onChange={(e) => take(e.target.files)}
          className="absolute inset-0 -z-10 opacity-0"
          tabIndex={-1}
          aria-hidden="true"
        />
        <span
          className={`grid size-12 shrink-0 place-items-center overflow-hidden bg-cream ${round ? "rounded-full" : "rounded-xl"}`}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shown}
              alt=""
              className={`size-full ${round ? "object-cover" : "object-contain p-1"}`}
            />
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="size-6 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
              <circle cx="9" cy="10" r="1.8" />
              <path d="M20.5 16l-5-5-8.5 8.5" />
            </svg>
          )}
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-bold text-forest">
            {file ? file.name : currentUrl ? "Imagem atual" : "Sem imagem"}
          </span>
          <span className="block truncate text-xs text-muted">
            {file ? "Pronta para enviar" : "PNG, JPG ou WEBP"}
          </span>
        </span>
        {file && (
          <button
            type="button"
            onClick={clear}
            className="btn btn-sm px-2.5 text-muted hover:text-wine"
            aria-label="Tirar a imagem escolhida"
          >
            <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="btn btn-light btn-sm shrink-0"
        >
          {file || currentUrl ? "Trocar" : "Escolher"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-bold text-wine">
          {error}
        </p>
      )}
    </div>
  );
}

// ───────────── Campo com máscara (CPF, celular, código, usuário, inteiro) ─────────────

const MASK_INPUT: Record<
  MaskName,
  React.InputHTMLAttributes<HTMLInputElement>
> = {
  cpf: {
    inputMode: "numeric",
    placeholder: "000.000.000-00",
    maxLength: 14,
    autoComplete: "off",
  },
  phone: {
    inputMode: "tel",
    type: "tel",
    placeholder: "(11) 91234-5678",
    maxLength: 15,
    autoComplete: "tel-national",
  },
  code: {
    autoCapitalize: "characters",
    spellCheck: false,
    autoComplete: "off",
  },
  username: {
    autoCapitalize: "none",
    spellCheck: false,
    autoComplete: "username",
  },
  integer: {
    inputMode: "numeric",
    pattern: "[0-9]*",
    autoComplete: "off",
  },
};

/**
 * Input de texto que formata enquanto a pessoa digita.
 * No CPF, avisa na hora se os 11 números não formam um CPF válido.
 */
export function MaskedInput({
  mask,
  defaultValue,
  className = "field",
  onValueChange,
  ...rest
}: Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "defaultValue" | "value" | "onChange"
> & {
  mask: MaskName;
  defaultValue?: string | null;
  onValueChange?: (v: string) => void;
}) {
  const apply = MASKS[mask];
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(() => apply(defaultValue ?? ""));
  useFormReset(ref, () => {
    const v = apply(defaultValue ?? "");
    setValue(v);
    // Se o estado já era esse, o React não redesenha: corrige o campo direto.
    if (ref.current) ref.current.value = v;
  });
  // Depois de salvar, o servidor manda o valor novo: o campo passa a mostrar ele
  // (senão o reset do formulário deixava o valor antigo na tela).
  const [seen, setSeen] = useState(defaultValue);
  if (seen !== defaultValue) {
    setSeen(defaultValue);
    setValue(apply(defaultValue ?? ""));
  }

  const cpfDigits = mask === "cpf" ? value.replace(/\D/g, "") : "";
  const cpfBad = cpfDigits.length === 11 && !isValidCpf(cpfDigits);
  const msgId = rest.id ? `${rest.id}-mask` : undefined;

  return (
    <>
      <input
        ref={ref}
        {...MASK_INPUT[mask]}
        {...rest}
        className={className}
        value={value}
        aria-invalid={cpfBad || rest["aria-invalid"] || undefined}
        aria-describedby={cpfBad && msgId ? msgId : rest["aria-describedby"]}
        onChange={(e) => {
          const next = apply(e.target.value);
          setValue(next);
          onValueChange?.(next);
        }}
      />
      {cpfBad && (
        <p id={msgId} role="alert" className="mt-1 text-sm font-bold text-wine">
          Esse CPF não existe. Confira os números.
        </p>
      )}
    </>
  );
}
