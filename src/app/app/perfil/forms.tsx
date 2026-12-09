"use client";

import { useActionState } from "react";
import { deleteAccount, updateProfile } from "@/app/actions/profile";
import { Check, ImageInput } from "@/components/controls";

export function ProfileForm({ nickname, photoUrl }: { nickname: string; photoUrl: string | null }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="mt-3 space-y-3">
      <div>
        <label htmlFor="nickname" className="mb-1 block text-sm font-bold">
          Apelido
        </label>
        <input id="nickname" name="nickname" defaultValue={nickname} maxLength={20} className="field" />
      </div>
      <div>
        <label htmlFor="photo" className="mb-1 block text-sm font-bold">
          Foto de perfil
        </label>
        <ImageInput id="photo" name="photo" round currentUrl={photoUrl} />
      </div>
      {photoUrl && <Check name="removePhoto" label="Remover foto atual" />}
      {state?.error && <p className="text-sm font-bold text-wine">{state.error}</p>}
      {state?.ok && <p className="text-sm font-bold text-leaf">Perfil atualizado.</p>}
      <button type="submit" disabled={pending} className="btn btn-wine w-full">
        {pending ? "Salvando…" : "Salvar perfil"}
      </button>
    </form>
  );
}

export function DeleteAccount() {
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="card mt-3 space-y-3 p-4">
      <p>Isso apaga sua conta, suas insígnias, seus pontos e seu histórico. Não dá para desfazer.</p>
      <label htmlFor="confirm" className="block font-bold">
        Digite EXCLUIR para confirmar
      </label>
      <input id="confirm" name="confirm" className="field" autoComplete="off" />
      {state?.error && <p className="font-bold text-wine">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-outline w-full">
        Excluir conta definitivamente
      </button>
    </form>
  );
}
