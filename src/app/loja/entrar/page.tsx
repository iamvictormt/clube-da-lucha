import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { getStoreUser } from "@/lib/store";
import { StoreLoginForm } from "./form";

export const metadata: Metadata = { title: "Loja — entrar" };

export default function StoreLoginPage() {
  return (
    <AuthShell
      tone="mustard"
      badge="Loja"
      eyebrow="Balcão da Nachoman"
      title="Portal da loja"
      text="Lance os pontos da compra e entregue os prêmios dos sócios."
      chips={["Lançar pontos", "Validar prêmio", "Histórico"]}
      heading="Entrar na loja"
      intro="Use o usuário e a senha que o gerente da sua loja criou."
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
  if (await getStoreUser()) redirect("/loja");
  return (
    <div className="card p-6">
      <StoreLoginForm />
    </div>
  );
}
