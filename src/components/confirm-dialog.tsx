"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * Pergunta antes de uma ação séria (excluir, desfazer, sair).
 * Usa o <dialog> do navegador: abre por cima de tudo, fecha com Esc ou clicando fora,
 * e o foco começa em "Cancelar" para um Enter distraído não confirmar.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  tone = "danger",
  action,
  fields,
  pending = false,
  trigger,
}: {
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** danger: vinho (excluir, desfazer). neutral: verde (sair). */
  tone?: "danger" | "neutral";
  action: (formData: FormData) => void | Promise<void>;
  /** Campos escondidos enviados junto (ex.: { id }). */
  fields?: Record<string, string>;
  pending?: boolean;
  /** O botão que abre a pergunta. */
  trigger: (open: () => void) => ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      {trigger(() => setOpen(true))}
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        className="confirm-dialog"
        // Esc fecha pelo navegador: mantém o estado em dia.
        onClose={close}
        // Clique no fundo escuro (fora da caixa) fecha.
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <form action={action} onSubmit={close} className="p-5 sm:p-6">
          {fields && Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <h2 id={titleId} className="text-xl font-black leading-tight tracking-tight">
            {title}
          </h2>
          {description && <div className="mt-2 text-[0.95rem] text-muted">{description}</div>}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" autoFocus onClick={close} className="btn btn-light">
              {cancelLabel}
            </button>
            <button type="submit" disabled={pending} className={`btn ${tone === "danger" ? "btn-wine" : "btn-forest"}`}>
              {confirmLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/** Botão Sair com confirmação. `action` é a server action de logout. */
export function LogoutButton({
  action,
  className,
  label = "Sair",
  description = "Para voltar, você vai precisar entrar de novo.",
}: {
  action: () => Promise<void>;
  className: string;
  label?: string;
  description?: string;
}) {
  return (
    <ConfirmDialog
      title="Sair da conta?"
      description={description}
      confirmLabel="Sim, sair"
      tone="neutral"
      action={action}
      trigger={(open) => (
        <button type="button" onClick={open} className={className}>
          {label}
        </button>
      )}
    />
  );
}
