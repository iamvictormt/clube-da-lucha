import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { AuthShell } from "@/components/auth-shell";
import { AdminLoginForm } from "./form";

export const metadata: Metadata = { title: "Equipe — entrar" };

export default function AdminLoginPage() {
  return (
    <AuthShell
      tone="forest"
      badge="Equipe"
      eyebrow="Painel da Nachoman"
      title="Área da equipe"
      text="Peças e QR, membros, recompensas e lojas num lugar só."
      chips={["Peças e QR", "Membros", "Recompensas", "Lojas"]}
      heading="Entrar no painel"
      intro="Use o e-mail e a senha que o administrador criou para você."
      footer={
        <>
          É cliente?{" "}
          <Link href="/entrar" className="font-bold text-wine underline-offset-2 hover:underline">
            Entrar no clube
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <LoginBox />
      </Suspense>
    </AuthShell>
  );
}

async function LoginBox() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="card p-6">
      <AdminLoginForm />
    </div>
  );
}
