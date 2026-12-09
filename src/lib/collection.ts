import "server-only";
import { db } from "./db";
import { mails } from "./mail";
import { uploadUrl } from "./uploads";
import { Prisma } from "@/generated/prisma/client";

export type CollectionProgress = Awaited<ReturnType<typeof getCollectionProgress>>;

/** Coleções ativas com cada peça marcada como conquistada ou não. */
export async function getCollectionProgress(customerId: string) {
  const [collections, owned] = await Promise.all([
    db.collection.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      include: { items: { where: { active: true }, orderBy: { sortOrder: "asc" } } },
    }),
    db.itemRegistration.findMany({ where: { customerId }, select: { itemId: true, createdAt: true } }),
  ]);
  const ownedAt = new Map(owned.map((o) => [o.itemId, o.createdAt]));
  const list = collections.map((c) => {
    const items = c.items.map((i) => ({ ...i, ownedAt: ownedAt.get(i.id) ?? null }));
    return { ...c, items, owned: items.filter((i) => i.ownedAt).length, total: items.length };
  });
  const total = list.reduce((s, c) => s + c.total, 0);
  const ownedCount = list.reduce((s, c) => s + c.owned, 0);
  return { collections: list, total, owned: ownedCount };
}

/** Conquistas com progresso e situação da recompensa ("bloqueada" = sem claim). */
export async function getAchievements(customerId: string) {
  const [achievements, owned, claims] = await Promise.all([
    db.achievement.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      include: { collections: { include: { collection: { include: { items: { where: { active: true }, select: { id: true } } } } } } },
    }),
    db.itemRegistration.findMany({ where: { customerId }, select: { itemId: true } }),
    db.rewardClaim.findMany({ where: { customerId } }),
  ]);
  const ownedIds = new Set(owned.map((o) => o.itemId));
  return achievements.map((a) => {
    const itemIds = a.collections.flatMap((ac) => ac.collection.items.map((i) => i.id));
    const have = itemIds.filter((id) => ownedIds.has(id)).length;
    return {
      id: a.id,
      name: a.name,
      description: a.description,
      badgeImage: a.badgeImage,
      requiresApproval: a.requiresApproval,
      have,
      total: itemIds.length,
      claim: claims.find((c) => c.achievementId === a.id) ?? null,
    };
  });
}

/** Libera (uma única vez) as conquistas que esta pessoa acabou de completar. */
async function unlockAchievements(customerId: string, collectionId: string) {
  const candidates = await db.achievement.findMany({
    where: { active: true, collections: { some: { collectionId } }, claims: { none: { customerId } } },
    include: { collections: { include: { collection: { include: { items: { where: { active: true }, select: { id: true } } } } } } },
  });
  const unlocked: string[] = [];
  for (const a of candidates) {
    const itemIds = a.collections.flatMap((ac) => ac.collection.items.map((i) => i.id));
    if (itemIds.length === 0) continue;
    const have = await db.itemRegistration.count({ where: { customerId, itemId: { in: itemIds } } });
    if (have < itemIds.length) continue;
    try {
      await db.rewardClaim.create({ data: { customerId, achievementId: a.id } });
      unlocked.push(a.name);
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  return unlocked;
}

export type RegisterResult =
  | { status: "invalid" }
  | { status: "duplicate"; item: { name: string; image: string | null; collection: string } }
  | { status: "new"; item: { name: string; image: string | null; collection: string }; achievements: string[] };

/** Registra a peça do QR. Repetir a mesma peça não dá outra insígnia (garantido pelo índice único). */
export async function registerItem(customerId: string, rawCode: string): Promise<RegisterResult> {
  const code = rawCode.trim().toUpperCase();
  const item = await db.item.findFirst({
    where: { code, active: true, collection: { active: true } },
    include: { collection: { select: { name: true } } },
  });
  if (!item) return { status: "invalid" };
  const view = { name: item.name, image: uploadUrl(item.badgeImage), collection: item.collection.name };

  try {
    await db.itemRegistration.create({ data: { customerId, itemId: item.id } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { status: "duplicate", item: view };
    throw e;
  }

  const achievements = await unlockAchievements(customerId, item.collectionId);
  const me = await db.customer.findUnique({ where: { id: customerId }, select: { email: true, nickname: true } });
  if (me) {
    await mails.badge(me.email, me.nickname, item.name).catch(console.error);
    for (const a of achievements) await mails.achievement(me.email, me.nickname, a).catch(console.error);
  }
  return { status: "new", item: view, achievements };
}

/** Semana atual: de segunda 00:00 até a segunda seguinte, no horário de Brasília (UTC−3). */
export function currentWeek(now = new Date()) {
  const BRT = 3 * 3_600_000;
  const local = new Date(now.getTime() - BRT);
  const fromMonday = (local.getUTCDay() + 6) % 7;
  const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - fromMonday) + BRT;
  return { startsAt: new Date(start), endsAt: new Date(start + 7 * 86_400_000) };
}

export async function getCurrentSeason() {
  const now = new Date();
  return db.season.findFirst({ where: { startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { startsAt: "desc" } });
}

export type RankingRow = {
  position: number;
  customerId: string;
  nickname: string;
  photoPath: string | null;
  badges: number;
  achievements: number;
};

/**
 * Ranking: insígnias de peça (sem duplicatas, já garantido no banco).
 * Desempate: conquistas completas, depois quem chegou primeiro à última insígnia.
 * Insígnia de conquista não soma pontos.
 */
export async function getRanking(opts: { season?: { startsAt: Date; endsAt: Date } | null; limit?: number } = {}) {
  const where: Prisma.ItemRegistrationWhereInput = { customer: { showInRanking: true } };
  if (opts.season) where.createdAt = { gte: opts.season.startsAt, lt: opts.season.endsAt };

  const groups = await db.itemRegistration.groupBy({
    by: ["customerId"],
    where,
    _count: { _all: true },
    _max: { createdAt: true },
  });
  const ids = groups.map((g) => g.customerId);
  const [customers, claims] = await Promise.all([
    db.customer.findMany({ where: { id: { in: ids } }, select: { id: true, nickname: true, photoPath: true } }),
    db.rewardClaim.groupBy({ by: ["customerId"], where: { customerId: { in: ids }, status: { not: "CANCELED" } }, _count: { _all: true } }),
  ]);
  const byId = new Map(customers.map((c) => [c.id, c]));
  const achBy = new Map(claims.map((c) => [c.customerId, c._count._all]));

  const rows = groups
    .map((g) => ({
      customerId: g.customerId,
      badges: g._count._all,
      achievements: achBy.get(g.customerId) ?? 0,
      lastAt: g._max.createdAt?.getTime() ?? 0,
    }))
    .sort((a, b) => b.badges - a.badges || b.achievements - a.achievements || a.lastAt - b.lastAt)
    .map((r, i): RankingRow => {
      const c = byId.get(r.customerId)!;
      return { position: i + 1, customerId: r.customerId, nickname: c.nickname, photoPath: c.photoPath, badges: r.badges, achievements: r.achievements };
    });

  return { rows: opts.limit ? rows.slice(0, opts.limit) : rows, all: rows };
}
