"use client";

import { useState } from "react";
import { updateItem } from "@/app/actions/admin";
import { AdminForm, Check, L } from "@/components/admin-form";
import { ImageInput } from "@/components/controls";

type Item = { id: string; name: string; active: boolean; image: string | null };

/** Linha da peça: o formulário de edição abre na largura toda, abaixo da linha. */
export function ItemRow({ item, info, actions }: { item: Item; info: React.ReactNode; actions: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`flex flex-col gap-3 rounded-2xl bg-cream/60 p-3 sm:p-4 ${open ? "ring-2 ring-mustard sm:col-span-full" : ""} ${item.active || open ? "" : "opacity-60"}`}>
      <div className="flex min-w-0 items-center gap-3">{info}</div>
      <div className="mt-auto flex items-center gap-2">
        {actions}
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn btn-outline btn-sm shrink-0">
          {open ? "Fechar" : "Editar"}
        </button>
      </div>
      {open && (
        <div className="w-full rounded-2xl bg-card p-4">
          <AdminForm action={updateItem} submit="Salvar peça" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.4fr_auto_auto] lg:items-end">
            <input type="hidden" name="id" value={item.id} />
            <L label="Nome">
              <input name="name" defaultValue={item.name} className="field" />
            </L>
            <L label="Imagem da peça" hint="Só troque se quiser mudar o ícone.">
              <ImageInput name="badgeImage" currentUrl={item.image} />
            </L>
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
              <Check name="active" label="Ativa" defaultChecked={item.active} />
            </div>
          </AdminForm>
          <p className="mt-3 text-xs text-muted">O código e o QR não mudam: o que já foi impresso continua valendo.</p>
        </div>
      )}
    </li>
  );
}
