"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import * as z from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { mails } from "@/lib/mail";
import { randomCode } from "@/lib/format";
import { removeUpload, saveImage } from "@/lib/uploads";

export type AdminState = { error?: string; ok?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

async function uniqueItemCode() {
  for (let i = 0; i < 8; i++) {
    const code = randomCode(8);
    if (!(await db.item.findUnique({ where: { code } }))) return code;
  }
  throw new Error("Não foi possível gerar o código da peça.");
}

// ───────────── Coleções e peças (ADMIN) ─────────────

export async function createCollection(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à coleção." };
  const slug = slugify(name);
  if (await db.collection.findUnique({ where: { slug } })) return { error: "Já existe uma coleção com esse nome." };
  const image = await saveImage(f.get("image") as File | null, "collection");
  if (!image) return { error: "Envie a imagem da coleção (o ícone que aparece no app)." };
  if (!image.ok) return { error: image.error };
  const max = await db.collection.aggregate({ _max: { sortOrder: true } });
  const c = await db.collection.create({
    data: { name, slug, description: str(f, "description"), image: image.name, sortOrder: (max._max.sortOrder ?? 0) + 1 },
  });
  await audit(admin.id, "criou coleção", "collection", c.id, { name });
  revalidatePath("/admin/pecas");
  return { ok: `Coleção ${name} criada.` };
}

export async function updateCollection(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = str(f, "id");
  const current = await db.collection.findUnique({ where: { id } });
  if (!current) return { error: "Coleção não encontrada." };
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à coleção." };
  let image = current.image;
  const upload = await saveImage(f.get("image") as File | null, "collection");
  if (upload && !upload.ok) return { error: upload.error };
  if (upload?.ok) {
    await removeUpload(image);
    image = upload.name;
  }
  const data = { name, description: str(f, "description"), active: f.get("active") === "on", image };
  await db.collection.update({ where: { id }, data });
  revalidatePath("/admin/pecas");
  revalidatePath("/");
  return { ok: "Coleção salva." };
}

export async function createItem(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const collectionId = str(f, "collectionId");
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à peça." };
  if (!(await db.collection.findUnique({ where: { id: collectionId } }))) return { error: "Escolha a coleção." };
  const image = await saveImage(f.get("badgeImage") as File | null, "badge");
  if (!image) return { error: "Envie a imagem da peça (o ícone que aparece na coleção)." };
  if (!image.ok) return { error: image.error };
  const max = await db.item.aggregate({ where: { collectionId }, _max: { sortOrder: true } });
  const item = await db.item.create({
    data: {
      collectionId,
      name,
      code: await uniqueItemCode(),
      badgeImage: image.name,
      sortOrder: (max._max.sortOrder ?? 0) + 1,
    },
  });
  await audit(admin.id, "criou peça", "item", item.id, { name, code: item.code });
  revalidatePath("/admin/pecas");
  return { ok: `“${name}” criada. O QR já está disponível para download.` };
}

export async function updateItem(_: AdminState, f: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = str(f, "id");
  const item = await db.item.findUnique({ where: { id } });
  if (!item) return { error: "Peça não encontrada." };
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à peça." };
  let badgeImage = item.badgeImage;
  const image = await saveImage(f.get("badgeImage") as File | null, "badge");
  if (image && !image.ok) return { error: image.error };
  if (image?.ok) {
    await removeUpload(badgeImage);
    badgeImage = image.name;
  }
  const data = { name, active: f.get("active") === "on", badgeImage };
  await db.item.update({ where: { id }, data });
  revalidatePath("/admin/pecas");
  return { ok: "Peça salva." };
}

// ───────────── Conquistas (ADMIN) ─────────────

export async function saveAchievement(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const collectionIds = f.getAll("collections").map(String);
  const name = str(f, "name");
  if (name.length < 2) return { error: "Dê um nome à conquista." };
  if (collectionIds.length === 0) return { error: "Escolha ao menos uma coleção." };
  const current = id ? await db.achievement.findUnique({ where: { id }, select: { badgeImage: true } }) : null;
  if (id && !current) return { error: "Essa conquista não existe mais." };
  const image = await saveImage(f.get("badgeImage") as File | null, "achievement");
  if (image && !image.ok) return { error: image.error };
  if (!id && !image) return { error: "Envie a imagem da conquista (o ícone que aparece no app)." };
  const data = {
    name,
    description: str(f, "description"),
    requiresApproval: f.get("requiresApproval") === "on",
    active: id ? f.get("active") === "on" : true,
    ...(image?.ok ? { badgeImage: image.name } : {}),
  };
  const saved = await db.$transaction(async (tx) => {
    const a = id ? await tx.achievement.update({ where: { id }, data }) : await tx.achievement.create({ data });
    await tx.achievementCollection.deleteMany({ where: { achievementId: a.id } });
    await tx.achievementCollection.createMany({ data: collectionIds.map((collectionId) => ({ achievementId: a.id, collectionId })) });
    return a;
  });
  // Imagem trocada: apaga a antiga só depois de salvar a nova.
  if (image?.ok && current?.badgeImage) await removeUpload(current.badgeImage);
  if (!id) await audit(admin.id, "criou conquista", "achievement", saved.id, { name: data.name });
  revalidatePath("/admin/conquistas");
  return { ok: "Conquista salva." };
}

// ───────────── Recompensas (MODERADOR) ─────────────

export async function approveClaim(f: FormData) {
  const admin = await requireAdmin(["MODERATOR"]);
  const id = str(f, "claimId");
  const now = new Date();
  const { count } = await db.rewardClaim.updateMany({
    where: { id, status: "REQUESTED" },
    data: { status: "DELIVERED", approvedAt: now, approvedById: admin.id, deliveredAt: now },
  });
  if (count) {
    const c = await db.rewardClaim.findUnique({ where: { id }, include: { customer: true, achievement: true } });
    if (c) await mails.rewardDelivered(c.customer.email, c.customer.nickname, c.achievement.name).catch(console.error);
    await audit(admin.id, "aprovou e entregou recompensa", "claim", id);
  }
  revalidatePath("/admin/resgates");
}

export async function cancelClaim(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin(["MODERATOR"]);
  const id = str(f, "claimId");
  const reason = str(f, "reason");
  if (reason.length < 3) return { error: "Escreva o motivo." };
  const { count } = await db.rewardClaim.updateMany({
    where: { id, status: { in: ["AVAILABLE", "REQUESTED", "APPROVED"] } },
    data: { status: "CANCELED", canceledAt: new Date(), cancelReason: reason },
  });
  if (count) {
    const c = await db.rewardClaim.findUnique({ where: { id }, include: { customer: true, achievement: true } });
    if (c) await mails.rewardCanceled(c.customer.email, c.customer.nickname, c.achievement.name, reason).catch(console.error);
    await audit(admin.id, "cancelou recompensa", "claim", id, { reason });
  }
  revalidatePath("/admin/resgates");
  return { ok: "Cancelada." };
}

// ───────────── Membros (MODERADOR) ─────────────

export async function moderateMember(f: FormData) {
  const admin = await requireAdmin(["MODERATOR"]);
  const id = str(f, "customerId");
  const op = str(f, "op");
  if (op === "removePhoto") {
    const c = await db.customer.findUnique({ where: { id }, select: { photoPath: true } });
    await removeUpload(c?.photoPath);
    await db.customer.update({ where: { id }, data: { photoPath: null } });
    await audit(admin.id, "removeu foto de membro", "customer", id);
  } else if (op === "hide" || op === "show") {
    await db.customer.update({ where: { id }, data: { showInRanking: op === "show" } });
    await audit(admin.id, op === "hide" ? "tirou membro do ranking" : "voltou membro ao ranking", "customer", id);
  } else if (op === "resetNickname") {
    const nick = `Luchador-${randomCode(4)}`;
    await db.customer.update({ where: { id }, data: { nickname: nick, nicknameKey: nick.toLowerCase() } });
    await audit(admin.id, "trocou apelido inadequado", "customer", id, { novo: nick });
  }
  revalidatePath(`/admin/membros/${id}`);
}

// ───────────── Campanhas (ADMIN) ─────────────

export async function createSeason(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ name: z.string().trim().min(2), startsAt: z.iso.date(), endsAt: z.iso.date() })
    .safeParse({ name: str(f, "name"), startsAt: str(f, "startsAt"), endsAt: str(f, "endsAt") });
  if (!parsed.success) return { error: "Preencha nome, início e fim." };
  const startsAt = new Date(`${parsed.data.startsAt}T00:00:00-03:00`);
  const endsAt = new Date(`${parsed.data.endsAt}T00:00:00-03:00`);
  if (endsAt <= startsAt) return { error: "O fim precisa ser depois do início." };
  const overlap = await db.season.findFirst({ where: { startsAt: { lt: endsAt }, endsAt: { gt: startsAt } } });
  if (overlap) return { error: `As datas batem com a ${overlap.name}.` };
  const s = await db.season.create({ data: { name: parsed.data.name, startsAt, endsAt } });
  await audit(admin.id, "criou campanha", "season", s.id, parsed.data);
  revalidatePath("/admin/campanhas");
  return { ok: "Campanha criada." };
}

// ───────────── Equipe (ADMIN) ─────────────

export async function createAdminUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      name: z.string().trim().min(2),
      email: z.email().trim().toLowerCase(),
      role: z.enum(["ADMIN", "MODERATOR"]),
      password: z.string().min(10),
    })
    .safeParse({ name: str(f, "name"), email: str(f, "email"), role: str(f, "role"), password: String(f.get("password") ?? "") });
  if (!parsed.success) return { error: "Preencha nome, e-mail, papel e uma senha de pelo menos 10 caracteres." };
  if (await db.adminUser.findUnique({ where: { email: parsed.data.email } })) return { error: "Esse e-mail já está na equipe." };
  const u = await db.adminUser.create({
    data: { name: parsed.data.name, email: parsed.data.email, role: parsed.data.role, passwordHash: await bcrypt.hash(parsed.data.password, 10) },
  });
  await audit(admin.id, "adicionou à equipe", "admin", u.id, { email: u.email, role: u.role });
  revalidatePath("/admin/equipe");
  return { ok: `${u.name} adicionado. Passe a senha pessoalmente.` };
}

export async function toggleAdminUser(f: FormData) {
  const admin = await requireAdmin();
  const id = str(f, "id");
  if (id === admin.id) return;
  const u = await db.adminUser.findUnique({ where: { id } });
  if (!u) return;
  await db.adminUser.update({ where: { id }, data: { active: !u.active } });
  await audit(admin.id, u.active ? "desativou membro da equipe" : "reativou membro da equipe", "admin", id);
  revalidatePath("/admin/equipe");
}
