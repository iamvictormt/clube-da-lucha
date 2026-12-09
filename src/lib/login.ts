import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { createSession, setPendingSignup, clearPendingSignup } from "./session";
import { safeNext } from "./safe-next";

export const LINK_MINUTES = 20;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createLoginToken(email: string, next: string) {
  const token = randomBytes(32).toString("base64url");
  await db.loginToken.create({
    data: { email, tokenHash: hashToken(token), next, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) },
  });
  return token;
}

/** E-mail já confirmado (link ou Google): entra na conta existente ou segue para o cadastro. Devolve para onde ir. */
export async function finishIdentity(opts: { email: string; next?: string | null; googleId?: string; name?: string }) {
  const email = opts.email.toLowerCase();
  const next = safeNext(opts.next);
  const existing = await db.customer.findFirst({
    where: { OR: [{ email }, ...(opts.googleId ? [{ googleId: opts.googleId }] : [])] },
  });
  if (existing) {
    if (opts.googleId && !existing.googleId) {
      await db.customer.update({ where: { id: existing.id }, data: { googleId: opts.googleId } });
    }
    await clearPendingSignup();
    await createSession(existing.id);
    return next;
  }
  await setPendingSignup({ email, googleId: opts.googleId, name: opts.name, next });
  return "/cadastro";
}
