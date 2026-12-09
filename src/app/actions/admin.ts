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
  revalidatePath("/admin/pecas", "layout");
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
  revalidatePath("/admin/pecas", "layout");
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
  revalidatePath("/admin/pecas", "layout");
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
  revalidatePath("/admin/pecas", "layout");
  return { ok: "Peça salva." };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Excluir só vale para o que ainda não tem histórico. Com histórico (peça registrada por alguém,
 * conquista liberada, venda…), a saída é desativar: assim ninguém perde coleção nem pontos.
 */
export async function deleteCollection(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const c = await db.collection.findUnique({ where: { id }, include: { items: { select: { id: true, badgeImage: true } } } });
  if (!c) return { error: "Essa coleção não existe mais." };
  const registrations = await db.itemRegistration.count({ where: { item: { collectionId: id } } });
  if (registrations > 0) {
    return { error: `Não dá para excluir: as peças dela já têm ${plural(registrations, "registro", "registros")} de clientes. Desative a coleção.` };
  }
  await db.$transaction([db.item.deleteMany({ where: { collectionId: id } }), db.collection.delete({ where: { id } })]);
  await Promise.all([removeUpload(c.image), ...c.items.map((i) => removeUpload(i.badgeImage))]);
  await audit(admin.id, "excluiu coleção", "collection", id, { name: c.name, pecas: c.items.length });
  revalidatePath("/admin/pecas", "layout");
  revalidatePath("/admin/conquistas");
  revalidatePath("/");
  return { ok: "Coleção excluída." };
}

export async function deleteItem(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const item = await db.item.findUnique({ where: { id }, include: { _count: { select: { registrations: true } } } });
  if (!item) return { error: "Essa peça não existe mais." };
  const n = item._count.registrations;
  if (n > 0) return { error: `Não dá para excluir: ${plural(n, "cliente já registrou", "clientes já registraram")} esta peça. Desative-a.` };
  await db.item.delete({ where: { id } });
  await removeUpload(item.badgeImage);
  await audit(admin.id, "excluiu peça", "item", id, { name: item.name, code: item.code });
  revalidatePath("/admin/pecas", "layout");
  return { ok: "Peça excluída. O QR dela deixa de valer." };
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

export async function deleteAchievement(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const a = await db.achievement.findUnique({ where: { id }, include: { _count: { select: { claims: true } } } });
  if (!a) return { error: "Essa conquista não existe mais." };
  const n = a._count.claims;
  if (n > 0) return { error: `Não dá para excluir: ${plural(n, "cliente já liberou", "clientes já liberaram")} esta conquista. Desative-a.` };
  await db.achievement.delete({ where: { id } });
  await removeUpload(a.badgeImage);
  await audit(admin.id, "excluiu conquista", "achievement", id, { name: a.name });
  revalidatePath("/admin/conquistas");
  revalidatePath("/");
  return { ok: "Conquista excluída." };
}

// ───────────── Regras de pontos (ADMIN) ─────────────

export async function saveClubSettings(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const parsed = z.coerce
    .number({ message: "Escreva quantos pontos vale R$ 1." })
    .int("Use um número inteiro de pontos.")
    .min(1, "R$ 1 precisa valer pelo menos 1 ponto.")
    .max(1000, "No máximo 1.000 pontos por real.")
    .safeParse(str(f, "pointsPerReal"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const pointsPerReal = parsed.data;
  const before = await db.clubSettings.findUnique({ where: { id: "club" } });
  if ((before?.pointsPerReal ?? 1) === pointsPerReal) return { ok: "Nada mudou." };
  await db.clubSettings.upsert({ where: { id: "club" }, create: { id: "club", pointsPerReal }, update: { pointsPerReal } });
  await audit(admin.id, "alterou pontos por real", "clubSettings", "club", { de: before?.pointsPerReal ?? 1, para: pointsPerReal });
  revalidatePath("/admin/pontos");
  revalidatePath("/app/pontos");
  revalidatePath("/loja");
  return { ok: `Salvo. A partir de agora, R$ 1 = ${pointsPerReal} ${pointsPerReal === 1 ? "ponto" : "pontos"}.` };
}

// ───────────── Prêmios da loja de pontos (ADMIN) ─────────────

export async function saveReward(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Dê um nome ao prêmio."),
      description: z.string().trim(),
      category: z.string().trim().min(2, "Escreva a categoria (ex.: Bebidas)."),
      pointsCost: z.coerce.number().int("Pontos: só número inteiro.").min(1, "Quantos pontos custa? Pelo menos 1."),
    })
    .safeParse({ name: str(f, "name"), description: str(f, "description"), category: str(f, "category"), pointsCost: str(f, "pointsCost") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const current = id ? await db.reward.findUnique({ where: { id }, select: { image: true } }) : null;
  if (id && !current) return { error: "Esse prêmio não existe mais." };
  const image = await saveImage(f.get("image") as File | null, "reward");
  if (image && !image.ok) return { error: image.error };
  if (!id && !image) return { error: "Envie a foto do prêmio (é ela que aparece no app)." };
  const data = { ...parsed.data, active: id ? f.get("active") === "on" : true, ...(image?.ok ? { image: image.name } : {}) };
  if (id) {
    await db.reward.update({ where: { id }, data });
    // Foto trocada: apaga a antiga só depois de salvar a nova.
    if (image?.ok && current?.image) await removeUpload(current.image);
  } else {
    const max = await db.reward.aggregate({ _max: { sortOrder: true } });
    const r = await db.reward.create({ data: { ...data, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    await audit(admin.id, "criou prêmio", "reward", r.id, { name: r.name, pontos: r.pointsCost });
  }
  revalidatePath("/admin/premios");
  revalidatePath("/app/pontos");
  return { ok: id ? "Prêmio salvo." : `${data.name} criado.` };
}

export async function deleteReward(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const r = await db.reward.findUnique({ where: { id }, include: { _count: { select: { redemptions: true } } } });
  if (!r) return { error: "Esse prêmio não existe mais." };
  const n = r._count.redemptions;
  if (n > 0) return { error: `Não dá para excluir: já ${n === 1 ? "foi resgatado 1 vez" : `foi resgatado ${n} vezes`}. Desative o prêmio.` };
  await db.reward.delete({ where: { id } });
  await removeUpload(r.image);
  await audit(admin.id, "excluiu prêmio", "reward", id, { name: r.name });
  revalidatePath("/admin/premios");
  revalidatePath("/app/pontos");
  return { ok: "Prêmio excluído." };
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

/** Cria (sem id) ou altera (com id) uma campanha. */
export async function createSeason(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const parsed = z
    .object({ name: z.string().trim().min(2), startsAt: z.iso.date(), endsAt: z.iso.date() })
    .safeParse({ name: str(f, "name"), startsAt: str(f, "startsAt"), endsAt: str(f, "endsAt") });
  if (!parsed.success) return { error: "Preencha nome, início e fim." };
  const startsAt = new Date(`${parsed.data.startsAt}T00:00:00-03:00`);
  const endsAt = new Date(`${parsed.data.endsAt}T00:00:00-03:00`);
  if (endsAt <= startsAt) return { error: "O fim precisa ser depois do início." };
  const overlap = await db.season.findFirst({
    where: { startsAt: { lt: endsAt }, endsAt: { gt: startsAt }, ...(id ? { id: { not: id } } : {}) },
  });
  if (overlap) return { error: `As datas batem com a ${overlap.name}.` };
  if (id) {
    if (!(await db.season.findUnique({ where: { id } }))) return { error: "Essa campanha não existe mais." };
    await db.season.update({ where: { id }, data: { name: parsed.data.name, startsAt, endsAt } });
    await audit(admin.id, "alterou campanha", "season", id, parsed.data);
  } else {
    const s = await db.season.create({ data: { name: parsed.data.name, startsAt, endsAt } });
    await audit(admin.id, "criou campanha", "season", s.id, parsed.data);
  }
  revalidatePath("/admin/campanhas");
  return { ok: id ? "Campanha salva." : "Campanha criada." };
}

/** Campanha é só um período de datas: excluir não apaga registro de ninguém, só some o ranking dela. */
export async function deleteSeason(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const s = await db.season.findUnique({ where: { id } });
  if (!s) return { error: "Essa campanha não existe mais." };
  await db.season.delete({ where: { id } });
  await audit(admin.id, "excluiu campanha", "season", id, { name: s.name });
  revalidatePath("/admin/campanhas");
  return { ok: "Campanha excluída." };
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

export async function updateAdminUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  const u = await db.adminUser.findUnique({ where: { id } });
  if (!u) return { error: "Essa pessoa não está mais na equipe." };
  const parsed = z
    .object({ name: z.string().trim().min(2), email: z.email().trim().toLowerCase(), role: z.enum(["ADMIN", "MODERATOR"]) })
    .safeParse({ name: str(f, "name"), email: str(f, "email"), role: str(f, "role") });
  if (!parsed.success) return { error: "Preencha nome, e-mail e papel." };
  // Você não tira o próprio acesso de administrador (senão ninguém mais administra o painel).
  if (id === admin.id && parsed.data.role !== "ADMIN") return { error: "Você não pode tirar o seu próprio papel de administrador." };
  const other = await db.adminUser.findUnique({ where: { email: parsed.data.email } });
  if (other && other.id !== id) return { error: "Esse e-mail já está com outra pessoa da equipe." };
  const password = String(f.get("password") ?? "");
  if (password && password.length < 10) return { error: "A nova senha precisa ter pelo menos 10 caracteres." };
  await db.adminUser.update({
    where: { id },
    data: { ...parsed.data, ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}) },
  });
  await audit(admin.id, password ? "alterou dados e senha da equipe" : "alterou dados da equipe", "admin", id, { email: parsed.data.email, role: parsed.data.role });
  revalidatePath("/admin/equipe");
  return { ok: password ? "Dados e senha salvos. Passe a senha nova pessoalmente." : "Dados salvos." };
}

/** Só quem nunca fez nada no painel: quem já tem ações registradas fica no histórico e é desativado. */
export async function deleteAdminUser(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(f, "id");
  if (id === admin.id) return { error: "Você não pode excluir a si mesmo." };
  const u = await db.adminUser.findUnique({ where: { id }, include: { _count: { select: { logs: true, approvedClaims: true } } } });
  if (!u) return { error: "Essa pessoa não está mais na equipe." };
  if (u._count.logs + u._count.approvedClaims > 0) {
    return { error: "Não dá para excluir: essa pessoa já fez ações no painel, que ficam no registro. Desative o acesso." };
  }
  await db.adminUser.delete({ where: { id } });
  await audit(admin.id, "excluiu da equipe", "admin", id, { email: u.email });
  revalidatePath("/admin/equipe");
  return { ok: "Excluído da equipe." };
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
