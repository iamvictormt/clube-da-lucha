"use client";

import { useActionState } from "react";
import { adminLogin } from "@/app/actions/admin-auth";
import { Field } from "@/components/field";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLogin, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="E-mail" name="email" type="email" autoComplete="username" defaultValue={state?.email} required />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
      {state?.error && (
        <p role="alert" className="rounded-xl bg-wine/10 px-3 py-2 text-sm font-bold text-wine">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-forest w-full">
        {pending ? "Entrando…" : "Entrar no painel"}
      </button>
    </form>
  );
}
