import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "./nav";

export const metadata: Metadata = { title: "Equipe" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    // Com a barra lateral (só quando logado), o conteúdo abre espaço à esquerda no computador.
    <div className="min-h-dvh bg-cream lg:has-[#admin-sidebar]:pl-64">
      {/* O esqueleto usa o mesmo id da barra: o conteúdo já nasce recuado e não passa por baixo dela. */}
      <Suspense fallback={<div id="admin-sidebar" className="h-14 bg-forest lg:fixed lg:inset-y-0 lg:left-0 lg:h-auto lg:w-64" />}>
        <AdminNav />
      </Suspense>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
    </div>
  );
}
