"use client";

import { useState } from "react";
import { cancelClaim } from "@/app/actions/admin";
import { AdminForm } from "@/components/admin-form";

export function CancelClaim({ claimId }: { claimId: string }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline btn-sm flex-1 sm:flex-none">
        Recusar
      </button>
    );
  return (
    <AdminForm action={cancelClaim} submit="Confirmar recusa" danger className="flex w-full basis-full flex-col gap-2 sm:flex-row sm:items-center">
      <input type="hidden" name="claimId" value={claimId} />
      <input name="reason" className="field sm:flex-1" placeholder="Motivo (vai por e-mail para o membro)" required autoFocus />
    </AdminForm>
  );
}
