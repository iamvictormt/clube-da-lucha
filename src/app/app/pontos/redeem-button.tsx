"use client";

import { useActionState, useState } from "react";
import { redeemReward } from "@/app/actions/points";

export function RedeemButton({ rewardId, name }: { rewardId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(redeemReward, undefined);
  if (!confirming) {
    return (
      <button type="button" className="btn btn-wine !px-4 !py-2 text-sm" onClick={() => setConfirming(true)}>
        Trocar
      </button>
    );
  }
  return (
    <form action={action} className="flex w-28 flex-col gap-1.5">
      <input type="hidden" name="rewardId" value={rewardId} />
      <button type="submit" disabled={pending} className="btn btn-wine !px-3 !py-2 text-sm" aria-label={`Confirmar troca por ${name}`}>
        {pending ? "…" : "Confirmar"}
      </button>
      <button type="button" className="text-xs font-bold text-muted" onClick={() => setConfirming(false)}>
        Voltar
      </button>
      {state?.error && <p className="text-xs font-bold text-wine">{state.error}</p>}
    </form>
  );
}
