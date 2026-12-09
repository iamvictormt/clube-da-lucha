import type { Metadata } from "next";
import { Suspense } from "react";
import { storeLogout } from "@/app/actions/store";
import { Mask } from "@/components/brand";
import { LogoutButton } from "@/components/confirm-dialog";
import { getStoreUser, STORE_ROLE_LABEL } from "@/lib/store";
import { StoreTabs } from "./tabs";

export const metadata: Metadata = { title: "Loja" };

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-cream">
      <Suspense fallback={<div className="h-[7.5rem] bg-forest" />}>
        <StoreHeader />
      </Suspense>
      <main className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}

async function StoreHeader() {
  const me = await getStoreUser();
  if (!me) return null;
  return (
    <header className="bg-forest text-cream">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 pb-3 pt-4 sm:px-6">
        <Mask className="size-10 shrink-0" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-lg font-black tracking-tight">
            {me.store.name}
          </p>
          <p className="truncate text-sm text-cream/70">
            {me.name} · {STORE_ROLE_LABEL[me.role]}
          </p>
        </div>
        <LogoutButton
          action={storeLogout}
          description="Para lançar pontos de novo, você vai precisar entrar com usuário e senha."
          className="btn btn-sm shrink-0 bg-leaf text-cream hover:bg-leaf/80"
        />
      </div>
      <StoreTabs manager={me.role === "MANAGER"} />
    </header>
  );
}
