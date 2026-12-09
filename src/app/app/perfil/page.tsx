import type { Metadata } from "next";
import { LogoutButton } from "@/components/confirm-dialog";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { updatePrivacy } from "@/app/actions/profile";
import { Avatar, ItemIcon } from "@/components/brand";
import { requireCustomer } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatPoints } from "@/lib/format";
import { uploadUrl } from "@/lib/uploads";
import { DeleteAccount, ProfileForm } from "./forms";
import { Check } from "@/components/controls";

export const metadata: Metadata = { title: "Perfil" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const me = await requireCustomer("/app/perfil");
  const [badges, delivered] = await Promise.all([
    db.itemRegistration.count({ where: { customerId: me.id } }),
    db.rewardClaim.findMany({ where: { customerId: me.id, status: "DELIVERED" }, include: { achievement: true } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar src={uploadUrl(me.photoPath)} size={72} />
        <div>
          <h1 className="text-3xl font-black tracking-tight">{me.nickname}</h1>
          <p className="text-muted">
            {badges} {badges === 1 ? "insígnia" : "insígnias"} · {delivered.length} {delivered.length === 1 ? "conquista" : "conquistas"}
          </p>
        </div>
      </div>

      {delivered.length > 0 && (
        <section className="card p-5">
          <h2 className="eyebrow">Insígnias especiais</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {delivered.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <ItemIcon src={uploadUrl(c.achievement.badgeImage)} name={c.achievement.name} size={44} />
                <span className="text-sm font-bold">{c.achievement.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-5">
        <h2 className="eyebrow">Pontos por compra</h2>
        <p className="mt-2 text-3xl font-black">{formatPoints(me.points)} pts</p>
        <p className="text-sm text-muted">Na hora de pagar, é só informar seu CPF no caixa.</p>
        <Link href="/app/pontos" className="btn btn-outline mt-4 w-full">
          Prêmios, resgates e extrato
        </Link>
      </section>

      <section className="card p-5">
        <h2 className="eyebrow">Seu perfil</h2>
        <ProfileForm nickname={me.nickname} photoUrl={uploadUrl(me.photoPath)} />
      </section>

      <section id="privacidade" className="card scroll-mt-4 p-5">
        <h2 className="eyebrow">Privacidade e comunicações</h2>
        <form action={updatePrivacy} className="mt-3 space-y-3">
          <Check
            name="showInRanking"
            defaultChecked={me.showInRanking}
            label="Aparecer no ranking público"
            description="Mostra apelido, foto e insígnias. Nunca e-mail, nome ou CPF."
          />
          <Check
            name="marketing"
            defaultChecked={me.marketingConsent}
            label="Receber novidades e promoções"
            description="Avisos da conta (como insígnias) chegam de qualquer jeito."
          />
          <button type="submit" className="btn btn-light w-full">
            Salvar preferências
          </button>
        </form>
      </section>

      <LogoutButton action={logout} className="btn btn-outline w-full" description="Seus pontos e sua coleção ficam guardados. Para voltar, entre de novo." />

      <section className="pb-4 text-sm">
        <details>
          <summary className="cursor-pointer text-muted">Excluir minha conta</summary>
          <DeleteAccount />
        </details>
        <p className="mt-3 text-muted">
          <Link href="/regulamento" className="underline">
            Regulamento e privacidade
          </Link>
        </p>
      </section>
    </div>
  );
}
