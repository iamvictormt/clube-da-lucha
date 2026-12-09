import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";

/** Cliente logado, ou manda para /entrar lembrando de onde veio. */
export async function requireCustomer(next = "/app") {
  const me = await getCustomer();
  if (!me) {
    // Cookie válido mas conta inexistente: limpa o cookie antes, senão o proxy devolve para cá.
    if (await readSession()) redirect(`/sair?next=${encodeURIComponent(next)}`);
    redirect(`/entrar?next=${encodeURIComponent(next)}`);
  }
  return me;
}

export const getCustomer = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  await expireStaleRedemptions(session.customerId);
  return db.customer.findUnique({
    where: { id: session.customerId },
    select: {
      id: true,
      nickname: true,
      fullName: true,
      email: true,
      cpf: true,
      phone: true,
      memberCode: true,
      points: true,
      photoPath: true,
      showInRanking: true,
      marketingConsent: true,
      birthDate: true,
      createdAt: true,
    },
  });
});

/** Resgates de pontos vencidos devolvem os pontos. */
async function expireStaleRedemptions(customerId: string) {
  const stale = await db.redemption.findMany({
    where: { customerId, status: "PENDING", expiresAt: { lt: new Date() } },
    include: { reward: { select: { name: true } } },
  });
  for (const r of stale) {
    await db.$transaction(async (tx) => {
      const { count } = await tx.redemption.updateMany({ where: { id: r.id, status: "PENDING" }, data: { status: "EXPIRED" } });
      if (count === 0) return;
      await tx.customer.update({ where: { id: customerId }, data: { points: { increment: r.pointsSpent } } });
      await tx.pointTransaction.create({
        data: { customerId, type: "REFUND", points: r.pointsSpent, description: `Resgate vencido: ${r.reward.name}`, redemptionId: r.id },
      });
    });
  }
}
