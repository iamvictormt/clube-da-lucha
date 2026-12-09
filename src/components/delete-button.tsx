"use client";

import { useActionState } from "react";
import type { AdminState } from "@/app/actions/admin";
import { ConfirmDialog } from "@/components/confirm-dialog";

/**
 * Excluir com janela de confirmação. Se o servidor recusar (por exemplo, porque já tem
 * histórico), mostra o motivo no lugar do botão.
 */
export function DeleteButton({
  action,
  id,
  what,
  warning,
  label = "Excluir",
  className = "",
}: {
  action: (s: AdminState, f: FormData) => Promise<AdminState>;
  id: string;
  /** O que vai ser excluído, para a pergunta: "Excluir a peça El Nacho?" */
  what: string;
  /** Aviso extra na confirmação (ex.: "As peças dela também saem."). */
  warning?: string;
  label?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  if (state?.error) {
    return (
      <span role="alert" className={`block text-right text-xs font-bold text-wine ${className}`}>
        {state.error}
      </span>
    );
  }
  if (state?.ok) {
    return (
      <span role="status" className={`text-xs font-bold text-leaf ${className}`}>
        {state.ok}
      </span>
    );
  }
  return (
    <ConfirmDialog
      title={`Excluir ${what}?`}
      description={
        <>
          Não dá para desfazer.
          {warning && <span className="mt-1 block font-bold text-wine">{warning}</span>}
        </>
      }
      confirmLabel="Sim, excluir"
      action={formAction}
      fields={{ id }}
      pending={pending}
      trigger={(open) => (
        <button type="button" onClick={open} disabled={pending} className={`btn btn-light btn-sm shrink-0 text-wine ${className}`}>
          {pending ? "Excluindo…" : label}
        </button>
      )}
    />
  );
}
