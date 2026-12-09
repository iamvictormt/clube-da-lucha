"use client";

import { useActionState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { formatPoints } from "@/lib/format";

type UndoState = { error?: string; ok?: string } | undefined;

/** Desfazer um lançamento de pontos, com janela de confirmação. */
export function UndoButton({
  action,
  txId,
  who,
  points,
}: {
  action: (s: UndoState, f: FormData) => Promise<UndoState>;
  txId: string;
  /** Nome de quem recebeu os pontos. */
  who: string;
  points: number;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  if (state?.error)
    return (
      <p role="alert" className="w-full text-xs font-bold text-wine">
        {state.error}
      </p>
    );
  return (
    <ConfirmDialog
      title="Desfazer este lançamento?"
      description={
        <>
          Os <strong className="text-forest">{formatPoints(points)} pontos</strong> saem do saldo de{" "}
          <strong className="text-forest">{who}</strong>. Não dá para refazer: se foi engano, lance de novo.
        </>
      }
      confirmLabel="Sim, desfazer"
      action={formAction}
      fields={{ txId }}
      pending={pending}
      trigger={(open) => (
        <button type="button" onClick={open} disabled={pending} className="btn btn-light btn-sm shrink-0">
          {pending ? "Desfazendo…" : "Desfazer"}
        </button>
      )}
    />
  );
}
