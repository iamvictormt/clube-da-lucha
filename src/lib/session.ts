import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const key = new TextEncoder().encode(process.env.SESSION_SECRET);
const secure = process.env.NODE_ENV === "production";

export const COOKIES = {
  customer: "lucha_session",
  signup: "lucha_signup",
  admin: "lucha_admin",
  oauth: "lucha_oauth",
  store: "lucha_loja",
} as const;

async function sign(payload: JWTPayload, expiresAt: Date) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(expiresAt).sign(key);
}

export async function verify<T>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload as T;
  } catch {
    return null;
  }
}

async function setCookie(name: string, payload: JWTPayload, ms: number) {
  await setCookieUntil(name, payload, new Date(Date.now() + ms));
}

async function setCookieUntil(name: string, payload: JWTPayload, expires: Date) {
  (await cookies()).set(name, await sign(payload, expires), { httpOnly: true, secure, sameSite: "lax", path: "/", expires });
}

async function readCookie<T>(name: string) {
  return verify<T>((await cookies()).get(name)?.value);
}

const DAY = 24 * 60 * 60 * 1000;
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });

/** Próxima meia-noite de Brasília (UTC−3; o Brasil não tem horário de verão desde 2019). */
export function endOfDayBrasilia(now = new Date()) {
  return new Date(new Date(`${today.format(now)}T00:00:00-03:00`).getTime() + DAY);
}

// Cliente logado
export const createSession = (customerId: string) => setCookie(COOKIES.customer, { customerId }, 30 * DAY);
export const readSession = () => readCookie<{ customerId: string }>(COOKIES.customer);
export async function deleteSession() {
  (await cookies()).delete(COOKIES.customer);
}

// E-mail confirmado (por link ou Google) que ainda não terminou o cadastro
export type PendingSignup = { email: string; googleId?: string; name?: string; next?: string };
export const setPendingSignup = (p: PendingSignup) => setCookie(COOKIES.signup, p, 60 * 60 * 1000);
export const readPendingSignup = () => readCookie<PendingSignup>(COOKIES.signup);
export async function clearPendingSignup() {
  (await cookies()).delete(COOKIES.signup);
}

// Equipe (admin e moderador). Vale até a meia-noite: virou o dia, entra de novo.
export const createAdminSession = (adminId: string) => setCookieUntil(COOKIES.admin, { adminId }, endOfDayBrasilia());
export const readAdminSession = () => readCookie<{ adminId: string }>(COOKIES.admin);
export async function deleteAdminSession() {
  (await cookies()).delete(COOKIES.admin);
}

// Portal da loja (gerente e vendedor). Vale até a meia-noite: virou o dia, entra de novo.
export const createStoreSession = (storeUserId: string) => setCookieUntil(COOKIES.store, { storeUserId }, endOfDayBrasilia());
export const readStoreSession = () => readCookie<{ storeUserId: string }>(COOKIES.store);
export async function deleteStoreSession() {
  (await cookies()).delete(COOKIES.store);
}
