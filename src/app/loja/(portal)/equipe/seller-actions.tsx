"use client";

import { useActionState, useState } from "react";
import { manageSeller } from "@/app/actions/store";

export function SellerActions({ id, active }: { id: string; active: boolean }) {
  const [state, action, pending] = useActionState(manageSeller, undefined);
  const [pwd, setPwd] = useState(false);
  return (
    <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:items-end">
      <div className="flex justify-end gap-2">
        {active && (
          <button
            type="button"
            onClick={() => setPwd((p) => !p)}
            className="btn btn-light btn-sm"
          >
            {pwd ? "Fechar" : "Trocar senha"}
          </button>
        )}
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="op" value="toggle" />
          <button
            type="submit"
            disabled={pending}
            className={`btn btn-sm ${active ? "btn-outline" : "btn-forest"}`}
          >
            {active ? "Desativar" : "Reativar"}
          </button>
        </form>
      </div>
      {pwd && (
        <form action={action} className="flex gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="op" value="password" />
          <input
            name="password"
            type="password"
            className="field py-2 text-sm"
            placeholder="Nova senha"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <button
            type="submit"
            disabled={pending}
            className="btn btn-forest btn-sm shrink-0"
          >
            Salvar
          </button>
        </form>
      )}
      {state?.error && (
        <p role="alert" className="text-xs font-bold text-wine">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-xs font-bold text-leaf">
          {state.ok}
        </p>
      )}
    </div>
  );
}
