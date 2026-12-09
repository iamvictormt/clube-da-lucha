"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { mails } from "@/lib/mail";
import { readSession } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { registerItem, type RegisterResult } from "@/lib/collection";

export type RegisterState = RegisterResult | { status: "limit" } | { status: "error" } | undefined;

export async function registerByCode(code: string): Promise<RegisterState> {
  const session = await readSession();
  if (!session) redirect(`/entrar?next=${encodeURIComponent(`/app/registrar/${code}`)}`);
  if (!rateLimit(`reg:${session.customerId}`, 30, 60_000)) return { status: "limit" };
  if (!/^[A-Za-z0-9]{4,16}$/.test(code.trim())) return { status: "invalid" };
  try {
    const result = await registerItem(session.customerId, code);
    revalidatePath("/app", "layout");
    return result;
  } catch (e) {
    console.error(e);
    return { status: "error" };
  }
}

/** Cliente pede a recompensa de uma conquista completa. */
export async function requestReward(formData: FormData) {
  const session = await readSession();
  if (!session) redirect("/entrar");
  const claimId = String(formData.get("claimId") ?? "");
  const claim = await db.rewardClaim.findFirst({
    where: { id: claimId, customerId: session.customerId, status: "AVAILABLE" },
    include: { achievement: true, customer: { select: { email: true, nickname: true } } },
  });
  if (!claim) return;

  if (claim.achievement.requiresApproval) {
    await db.rewardClaim.updateMany({ where: { id: claim.id, status: "AVAILABLE" }, data: { status: "REQUESTED", requestedAt: new Date() } });
  } else {
    const now = new Date();
    const { count } = await db.rewardClaim.updateMany({
      where: { id: claim.id, status: "AVAILABLE" },
      data: { status: "DELIVERED", requestedAt: now, deliveredAt: now },
    });
    if (count) await mails.rewardDelivered(claim.customer.email, claim.customer.nickname, claim.achievement.name).catch(console.error);
  }
  revalidatePath("/app", "layout");
}
