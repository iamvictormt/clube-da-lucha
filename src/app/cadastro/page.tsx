import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";
import { readPendingSignup } from "@/lib/session";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-md px-5 py-6">
      <Wordmark />
      <main className="py-8">
        <h1 className="text-4xl font-black tracking-tight">Falta pouco!</h1>
        <Suspense
          fallback={<div className="card mt-6 h-[36rem] animate-pulse" />}
        >
          <Signup />
        </Suspense>
      </main>
    </div>
  );
}

async function Signup() {
  const pending = await readPendingSignup();
  if (!pending) redirect("/entrar?erro=sessao");
  return (
    <>
      <p className="mt-2 text-muted">
        Entrando como <strong className="text-forest">{pending.email}</strong>.
        Complete seu perfil de colecionador.
      </p>
      <div className="card mt-6 p-6">
        <SignupForm suggestedName={pending.name ?? ""} />
      </div>
    </>
  );
}
