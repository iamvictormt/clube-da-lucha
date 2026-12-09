"use client";

import Link from "next/link";
import { createContext, useActionState, useContext, useEffect, useId, useState, type ReactNode } from "react";
import type { AdminState } from "@/app/actions/admin";

/*
 * Padrão de listagem e cadastro do painel.
 *
 *   <CreateArea count="3 coleções" label="Nova coleção">   ← única entrada para criar: abre o formulário aqui mesmo
 *     <CrudForm action={…} submit="Criar coleção">…campos…</CrudForm>
 *   </CreateArea>
 *   <RecordList empty="…">
 *     <RecordRow media={…} title="…" meta="…" badges={…} actions={…} editTitle="Editar coleção">
 *       <CrudForm action={…} submit="Salvar" danger={<DeleteButton … />}>…campos…</CrudForm>
 *     </RecordRow>
 *   </RecordList>
 *
 * Salvar ou criar com sucesso fecha o formulário e mostra a confirmação.
 */

type Done = (message?: string) => void;
const CrudContext = createContext<{ done: Done; cancel: () => void } | null>(null);

function useFlash() {
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [flash]);
  return [flash, setFlash] as const;
}

function Plus() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
      <path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Flash({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-1.5 rounded-full bg-leaf/12 px-3 py-1 text-sm font-bold text-leaf">
      <Check />
      {children}
    </p>
  );
}

/** Barra da lista: contagem + o único botão de criar, que abre o formulário logo abaixo. */
export function CreateArea({ count, label, hint, children }: { count: ReactNode; label: string; hint?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useFlash();
  const panelId = useId();
  const done: Done = (message) => {
    setOpen(false);
    if (message) setFlash(message);
  };
  return (
    <div className="mb-4">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <p className="font-bold text-muted">{count}</p>
          {flash && <Flash>{flash}</Flash>}
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} aria-expanded={false} aria-controls={panelId} className="btn btn-wine btn-sm">
            <Plus />
            {label}
          </button>
        )}
      </div>
      {open && (
        <section id={panelId} aria-label={label} className="card mt-3 p-4 ring-2 ring-mustard sm:p-6">
          <h2 className="text-lg font-black tracking-tight sm:text-xl">{label}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
          <div className="mt-4">
            <CrudContext.Provider value={{ done, cancel: () => setOpen(false) }}>{children}</CrudContext.Provider>
          </div>
        </section>
      )}
    </div>
  );
}

/** Lista padrão: um cartão com as linhas separadas por fio. */
export function RecordList({ children, empty, isEmpty }: { children: ReactNode; empty: ReactNode; isEmpty: boolean }) {
  if (isEmpty) {
    return <p className="rounded-[1.25rem] border-2 border-dashed border-line px-5 py-8 text-center text-muted">{empty}</p>;
  }
  return <ul className="card divide-y divide-line overflow-hidden">{children}</ul>;
}

/**
 * Linha padrão. No celular, as ações descem para baixo; do tablet em diante, ficam à direita.
 * `href` faz o nome levar à página do registro (ex.: coleção → peças). `children` é o formulário de edição.
 */
export function RecordRow({
  media,
  title,
  meta,
  badges,
  actions,
  href,
  inactive = false,
  editTitle = "Editar",
  children,
}: {
  media?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
  href?: string;
  inactive?: boolean;
  editTitle?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useFlash();
  const editId = useId();
  const done: Done = (message) => {
    setOpen(false);
    if (message) setFlash(message);
  };
  const name = <span className="block truncate text-base font-black tracking-tight sm:text-lg">{title}</span>;

  return (
    <li className={open ? "bg-cream/45" : ""}>
      <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5 ${inactive && !open ? "opacity-60" : ""}`}>
        {media && <div className="shrink-0">{media}</div>}
        <div className="min-w-0 flex-1 basis-40">
          {href ? (
            <Link href={href} className="group block rounded-lg outline-offset-4 hover:text-wine">
              {name}
            </Link>
          ) : (
            name
          )}
          {meta && <p className="mt-0.5 truncate text-sm text-muted">{meta}</p>}
          {(badges || flash) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {badges}
              {flash && <Flash>{flash}</Flash>}
            </div>
          )}
        </div>
        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:flex-nowrap">
          {actions}
          {children && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls={editId}
              className={`btn btn-sm ${open ? "btn-forest" : "btn-light"}`}
            >
              {open ? "Fechar" : "Editar"}
            </button>
          )}
          {href && (
            <Link href={href} className="btn btn-light btn-sm" aria-label={`Abrir ${typeof title === "string" ? title : ""}`.trim()}>
              Abrir
              <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
                <path d="M8 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          )}
        </div>
      </div>
      {open && children && (
        <section id={editId} aria-label={editTitle} className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
            <h3 className="mb-4 font-black">{editTitle}</h3>
            <CrudContext.Provider value={{ done, cancel: () => setOpen(false) }}>{children}</CrudContext.Provider>
          </div>
        </section>
      )}
    </li>
  );
}

/**
 * Formulário padrão: campos em duas colunas (uma no celular) e rodapé fixo:
 * Excluir/Desativar à esquerda (fica por último no celular), Cancelar e o botão principal à direita.
 */
export function CrudForm({
  action,
  submit,
  children,
  danger,
  className = "grid gap-3 sm:grid-cols-2",
}: {
  action: (s: AdminState, f: FormData) => Promise<AdminState>;
  submit: string;
  children: ReactNode;
  /** Ações destrutivas, fora do formulário (cada uma tem o próprio form). */
  danger?: ReactNode;
  className?: string;
}) {
  const ctx = useContext(CrudContext);
  const formId = useId();
  const [state, formAction, pending] = useActionState(async (prev: AdminState, f: FormData) => {
    const r = await action(prev, f);
    if (r?.ok && ctx) ctx.done(r.ok);
    return r;
  }, undefined);

  return (
    <>
      <form id={formId} action={formAction} className={className} noValidate>
        {children}
      </form>
      {state?.error && (
        <p role="alert" className="mt-3 rounded-xl bg-wine/10 px-3 py-2 text-sm font-bold text-wine">
          {state.error}
        </p>
      )}
      {state?.ok && !ctx && (
        <div className="mt-3">
          <Flash>{state.ok}</Flash>
        </div>
      )}
      <div className="mt-4 flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">{danger}</div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          {ctx && (
            <button type="button" onClick={ctx.cancel} className="btn btn-light btn-sm">
              Cancelar
            </button>
          )}
          <button type="submit" form={formId} disabled={pending} className="btn btn-wine btn-sm">
            {pending ? "Salvando…" : submit}
          </button>
        </div>
      </div>
    </>
  );
}
