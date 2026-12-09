"use client";

import { useActionState } from "react";
import { storeLogin } from "@/app/actions/store";
import { Field } from "@/components/field";

export function StoreLoginForm() {
  const [state, action, pending] = useActionState(storeLogin, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field
        label="Usuário"
        name="username"
        mask="username"
        placeholder="ex.: joao.centro"
        defaultValue={state?.username}
        required
      />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
      {state?.error && (
        <p role="alert" className="rounded-xl bg-wine/10 px-3 py-2 text-sm font-bold text-wine">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-forest w-full">
        {pending ? "Entrando…" : "Entrar na loja"}
      </button>
    </form>
  );
}
