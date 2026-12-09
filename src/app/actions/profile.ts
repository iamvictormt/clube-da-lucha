"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { readSession, deleteSession } from "@/lib/session";
import { nicknameKey } from "@/lib/format";
import { removeUpload, saveImage } from "@/lib/uploads";

async function me() {
  const s = await readSession();
  if (!s) redirect("/entrar");
  return s.customerId;
}

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function updateProfile(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const id = await me();
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (nickname.length < 3 || nickname.length > 20 || !/^[\p{L}\p{N}_. -]+$/u.test(nickname)) {
    return { error: "Apelido: de 3 a 20 caracteres, só letras, números, espaço, ponto, - ou _." };
  }
  const key = nicknameKey(nickname);
  const taken = await db.customer.findFirst({ where: { nicknameKey: key, NOT: { id } }, select: { id: true } });
  if (taken) return { error: "Esse apelido já tem dono." };

  const current = await db.customer.findUnique({ where: { id }, select: { photoPath: true } });
  let photoPath = current?.photoPath ?? null;
  if (formData.get("removePhoto") === "on") {
    await removeUpload(photoPath);
    photoPath = null;
  }
  const photo = await saveImage(formData.get("photo") as File | null, "profile");
  if (photo && !photo.ok) return { error: photo.error };
  if (photo?.ok) {
    await removeUpload(photoPath);
    photoPath = photo.name;
  }

  await db.customer.update({ where: { id }, data: { nickname, nicknameKey: key, photoPath } });
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function updatePrivacy(formData: FormData) {
  const id = await me();
  const marketing = formData.get("marketing") === "on";
  const current = await db.customer.findUnique({ where: { id }, select: { marketingConsent: true } });
  await db.customer.update({
    where: { id },
    data: {
      showInRanking: formData.get("showInRanking") === "on",
      marketingConsent: marketing,
      ...(marketing !== current?.marketingConsent ? { marketingConsentAt: marketing ? new Date() : null } : {}),
    },
  });
  revalidatePath("/app", "layout");
}

export type DeleteState = { error?: string } | undefined;

export async function deleteAccount(_: DeleteState, formData: FormData): Promise<DeleteState> {
  const id = await me();
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { error: "Digite EXCLUIR para confirmar." };
  }
  const c = await db.customer.findUnique({ where: { id }, select: { photoPath: true } });
  await db.customer.delete({ where: { id } });
  await removeUpload(c?.photoPath);
  await deleteSession();
  redirect("/?conta=excluida");
}
