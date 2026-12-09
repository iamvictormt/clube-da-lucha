"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/lib/db";
import { mails } from "@/lib/mail";
import { createLoginToken } from "@/lib/login";
import { emailLoginEnabled } from "@/lib/login-methods";
import { rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/safe-next";
import {
  ageOn,
  isValidCpf,
  nicknameKey,
  onlyDigits,
  randomCode,
} from "@/lib/format";
import {
  clearPendingSignup,
  createSession,
  deleteSession,
  readPendingSignup,
} from "@/lib/session";
import { saveImage } from "@/lib/uploads";
import { absorbPreMember } from "@/lib/store-ops";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export type LinkState =
  | { sent?: boolean; email?: string; devLink?: string; error?: string }
  | undefined;

export async function requestLoginLink(
  _: LinkState,
  formData: FormData,
): Promise<LinkState> {
  const parsed = z.email().safeParse(
    String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
  );
  if (!emailLoginEnabled()) {
    return { error: "Entrar por e-mail está desligado por enquanto. Use o Google." };
  }
  if (!parsed.success) return { error: "Digite um e-mail válido." };
  const email = parsed.data;
  const next = safeNext(formData.get("next"));

  const ip = await clientIp();
  if (
    !rateLimit(`link:${email}`, 5, 15 * 60_000) ||
    !rateLimit(`link-ip:${ip}`, 20, 15 * 60_000)
  ) {
    return {
      error: "Muitos pedidos seguidos. Espere alguns minutos e tente de novo.",
    };
  }

  const token = await createLoginToken(email, next);
  const url = `${process.env.APP_URL}/entrar/verificar?token=${token}`;
  await mails.loginLink(email, url);

  // Em desenvolvimento, sem provedor de e-mail, mostramos o link na tela para testar.
  const devLink =
    process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY
      ? url
      : undefined;
  return { sent: true, email, devLink };
}

export type SignupState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
      values?: Record<string, string>;
    }
  | undefined;

const SignupSchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .min(3, { error: "O apelido precisa ter pelo menos 3 letras." })
      .max(20, { error: "Até 20 caracteres." })
      .regex(/^[\p{L}\p{N}_. -]+$/u, {
        error: "Use só letras, números, espaço, ponto, - ou _.",
      }),
    fullName: z.string().trim().max(80),
    cpf: z
      .string()
      .transform(onlyDigits)
      .refine(isValidCpf, { error: "CPF inválido." }),
    phone: z
      .string()
      .transform(onlyDigits)
      .refine((v) => v.length === 10 || v.length === 11, {
        error: "Celular com DDD, só números.",
      }),
    birthDate: z.iso.date({ error: "Informe sua data de nascimento." }),
    guardianName: z.string().trim().max(80),
    guardianConsent: z.string().optional(),
    terms: z.literal("on", {
      error: "Você precisa aceitar o regulamento e a política de privacidade.",
    }),
    marketing: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    const birth = new Date(`${v.birthDate}T12:00:00`);
    const age = ageOn(birth);
    if (age < 0 || age > 120)
      ctx.addIssue({
        code: "custom",
        path: ["birthDate"],
        message: "Data de nascimento inválida.",
      });
    if (age < 18) {
      if (v.guardianName.length < 3)
        ctx.addIssue({
          code: "custom",
          path: ["guardianName"],
          message: "Menores de 18 anos precisam do nome do responsável.",
        });
      if (v.guardianConsent !== "on")
        ctx.addIssue({
          code: "custom",
          path: ["guardianConsent"],
          message: "O responsável precisa autorizar.",
        });
    }
  });

const FIELDS = [
  "nickname",
  "fullName",
  "cpf",
  "phone",
  "birthDate",
  "guardianName",
  "guardianConsent",
  "terms",
  "marketing",
];

async function uniqueMemberCode() {
  for (let i = 0; i < 5; i++) {
    const code = `LCH-${randomCode(5)}`;
    if (!(await db.customer.findUnique({ where: { memberCode: code } })))
      return code;
  }
  throw new Error("Não foi possível gerar o código de sócio.");
}

export async function completeSignup(
  _: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const pending = await readPendingSignup();
  if (!pending) redirect("/entrar?erro=sessao");

  const raw = Object.fromEntries(
    FIELDS.map((k) => [k, String(formData.get(k) ?? "")]),
  );
  const values = { ...raw };
  const parsed = SignupSchema.safeParse({
    ...raw,
    guardianConsent: raw.guardianConsent || undefined,
    marketing: raw.marketing || undefined,
  });
  if (!parsed.success)
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  const v = parsed.data;

  const key = nicknameKey(v.nickname);
  const [nickTaken, cpfTaken] = await Promise.all([
    db.customer.findUnique({
      where: { nicknameKey: key },
      select: { id: true },
    }),
    db.customer.findUnique({ where: { cpf: v.cpf }, select: { id: true } }),
  ]);
  if (nickTaken)
    return {
      errors: { nickname: ["Esse apelido já tem dono. Tente outro."] },
      values,
    };
  if (cpfTaken)
    return {
      errors: {
        cpf: ["Este CPF já está em outra conta. Entre com o e-mail dela."],
      },
      values,
    };

  const photo = await saveImage(
    formData.get("photo") as File | null,
    "profile",
  );
  if (photo && !photo.ok) return { errors: { photo: [photo.error] }, values };

  const now = new Date();
  const birth = new Date(`${v.birthDate}T12:00:00`);
  const minor = ageOn(birth) < 18;
  // Se o CPF já comprou no balcão (pré-cadastro), os pontos e o histórico vêm junto.
  const customer = await db.$transaction(async (t) => {
    const created = await t.customer.create({
      data: {
        email: pending.email,
        googleId: pending.googleId,
        memberCode: await uniqueMemberCode(),
        nickname: v.nickname,
        nicknameKey: key,
        fullName: v.fullName || null,
        cpf: v.cpf,
        phone: v.phone,
        birthDate: birth,
        guardianName: minor ? v.guardianName : null,
        guardianConsentAt: minor ? now : null,
        termsAcceptedAt: now,
        marketingConsent: v.marketing === "on",
        marketingConsentAt: v.marketing === "on" ? now : null,
        photoPath: photo?.ok ? photo.name : null,
      },
    });
    await absorbPreMember(t, v.cpf, created.id);
    return created;
  });

  await clearPendingSignup();
  await createSession(customer.id);
  await mails.welcome(customer.email, customer.nickname).catch(console.error);
  redirect(safeNext(pending.next));
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
