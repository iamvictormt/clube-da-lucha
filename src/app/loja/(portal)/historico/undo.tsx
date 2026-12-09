"use client";

import { useActionState, useState } from "react";
import { undoAction } from "@/app/actions/store";

export function UndoButton({ txId }: { txId: string }) {
  const [state, action, pending] = useActionState(undoAction, undefined);
  const [asking, setAsking] = useState(false);
  if (state?.error)
    return (
      <p role="alert" className="w-full text-xs font-bold text-wine">
        {state.error}
      </p>
    );
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="btn btn-light btn-sm shrink-0"
      >
        Desfazer
      </button>
    );
  }
  return (
    <form
      action={action}
      className="flex w-full items-center justify-end gap-2 sm:w-auto"
    >
      <input type="hidden" name="txId" value={txId} />
      <span className="text-xs font-bold text-wine">Tirar os pontos?</span>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="btn btn-light btn-sm"
      >
        Não
      </button>
      <button type="submit" disabled={pending} className="btn btn-wine btn-sm">
        {pending ? "…" : "Sim, desfazer"}
      </button>
    </form>
  );
}
