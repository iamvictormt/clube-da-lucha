"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { readSession } from "@/lib/session";
import { randomCode } from "@/lib/format";
import { REDEMPTION_VALID_HOURS } from "@/lib/rules";

export type RedeemState = { error?: string } | undefined;

async function uniqueRedemptionCode() {
  for (let i = 0; i < 5; i++) {
    const code = randomCode(6);
    if (!(await db.redemption.findUnique({ where: { code } }))) return code;
  }
  throw new Error("Não foi possível gerar o código do resgate.");
}

export async function redeemReward(_: RedeemState, formData: FormData): Promise<RedeemState> {
  const session = await readSession();
  if (!session) redirect("/entrar");
  const reward = await db.reward.findFirst({ where: { id: String(formData.get("rewardId") ?? ""), active: true } });
  if (!reward) return { error: "Esse prêmio não está mais disponível." };

  const code = await uniqueRedemptionCode();
  const expiresAt = new Date(Date.now() + REDEMPTION_VALID_HOURS * 3_600_000);
  const redemption = await db.$transaction(async (tx) => {
    const { count } = await tx.customer.updateMany({
      where: { id: session.customerId, points: { gte: reward.pointsCost } },
      data: { points: { decrement: reward.pointsCost } },
    });
    if (count === 0) return null;
    const r = await tx.redemption.create({
      data: { code, customerId: session.customerId, rewardId: reward.id, pointsSpent: reward.pointsCost, expiresAt },
    });
    await tx.pointTransaction.create({
      data: { customerId: session.customerId, type: "REDEEM", points: -reward.pointsCost, description: `Resgate: ${reward.name}`, redemptionId: r.id },
    });
    return r;
  });
  if (!redemption) return { error: "Você ainda não tem pontos suficientes." };
  revalidatePath("/app", "layout");
  redirect(`/app/pontos/resgates/${redemption.id}`);
}

export async function cancelRedemption(formData: FormData) {
  const session = await readSession();
  if (!session) redirect("/entrar");
  const id = String(formData.get("redemptionId") ?? "");
  await db.$transaction(async (tx) => {
    const r = await tx.redemption.findFirst({
      where: { id, customerId: session.customerId, status: "PENDING" },
      include: { reward: { select: { name: true } } },
    });
    if (!r) return;
    const { count } = await tx.redemption.updateMany({ where: { id, status: "PENDING" }, data: { status: "CANCELED" } });
    if (count === 0) return;
    await tx.customer.update({ where: { id: session.customerId }, data: { points: { increment: r.pointsSpent } } });
    await tx.pointTransaction.create({
      data: { customerId: session.customerId, type: "REFUND", points: r.pointsSpent, description: `Resgate cancelado: ${r.reward.name}`, redemptionId: r.id },
    });
  });
  revalidatePath("/app", "layout");
  redirect("/app/pontos/resgates");
}
