import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

// Dados de exemplo. Nomes de personagens e lojas são provisórios: troque pelos reais no painel do admin.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function code(len = 8) {
  return Array.from(crypto.getRandomValues(new Uint8Array(len)), (b) => ALPHABET[b % ALPHABET.length]).join("");
}

// Nomes provisórios: troque pelos reais no painel. As imagens (ícones) de cada peça são enviadas pelo admin.
const luchadores = ["El Nacho Bravo", "La Guacamola", "El Jalapeño Loco", "Doña Salsa", "El Burrito Enmascarado", "Tío Cheddar"];

async function upsertCollection(id: string, data: { name: string; slug: string; description: string; sortOrder: number }) {
  return db.collection.upsert({ where: { id }, update: data, create: { id, ...data } });
}

async function upsertItem(id: string, data: { collectionId: string; name: string; sortOrder: number }) {
  return db.item.upsert({ where: { id }, update: data, create: { id, code: code(), ...data } });
}

async function main() {
  // Coleções
  await upsertCollection("col-papertoys", {
    name: "Paper toys",
    slug: "paper-toys",
    description: "Os 6 luchadores (corpo na caixa de combo) e suas 6 máscaras (no burrito simples).",
    sortOrder: 1,
  });
  await upsertCollection("col-adesivos", {
    name: "Adesivos",
    slug: "adesivos",
    description: "20 adesivos, um aleatório em cada burrito simples.",
    sortOrder: 2,
  });
  await upsertCollection("col-nachobox", {
    name: "Nacho Box",
    slug: "nacho-box",
    description: "O ringue para montar a coleção e colar os adesivos. Vem na Nacho Box grande.",
    sortOrder: 3,
  });

  for (const [i, name] of luchadores.entries()) {
    await upsertItem(`item-corpo-${i + 1}`, { collectionId: "col-papertoys", name, sortOrder: i * 2 + 1 });
    await upsertItem(`item-mascara-${i + 1}`, {
      collectionId: "col-papertoys",
      name: `Máscara de ${name}`,
      sortOrder: i * 2 + 2,
    });
  }
  for (let i = 0; i < 20; i++) {
    await upsertItem(`item-adesivo-${i + 1}`, {
      collectionId: "col-adesivos",
      name: `Adesivo ${String(i + 1).padStart(2, "0")}`,
      sortOrder: i + 1,
    });
  }
  await upsertItem("item-ringue", { collectionId: "col-nachobox", name: "Ringue Nacho Box", sortOrder: 1 });

  // Conquistas (cada uma libera uma recompensa virtual)
  const achievements = [
    { id: "conq-01", name: "Liga dos Luchadores", description: "Completou os 6 luchadores e as 6 máscaras.", badgeEmoji: "🎭", sortOrder: 1, collections: ["col-papertoys"] },
    { id: "conq-02", name: "Álbum de Adesivos", description: "Completou os 20 adesivos.", badgeEmoji: "✨", sortOrder: 2, collections: ["col-adesivos"] },
    {
      id: "conq-03",
      name: "Campeão do Ringue",
      description: "Coleção completa: luchadores, máscaras, adesivos e o ringue.",
      badgeEmoji: "🏆",
      sortOrder: 3,
      collections: ["col-papertoys", "col-adesivos", "col-nachobox"],
    },
  ];
  for (const { collections, ...a } of achievements) {
    await db.achievement.upsert({ where: { id: a.id }, update: a, create: a });
    for (const collectionId of collections) {
      await db.achievementCollection.upsert({
        where: { achievementId_collectionId: { achievementId: a.id, collectionId } },
        update: {},
        create: { achievementId: a.id, collectionId },
      });
    }
  }

  // Primeira campanha: 3 meses
  await db.season.upsert({
    where: { id: "temp-1" },
    update: {},
    create: { id: "temp-1", name: "Campanha 1", startsAt: new Date("2026-12-01T03:00:00Z"), endsAt: new Date("2027-03-01T03:00:00Z") },
  });

  // Pontos por compra
  const stores = [
    { id: "loja-centro", name: "Nachoman Centro", city: "São Paulo", address: "Rua Exemplo, 100" },
    { id: "loja-shopping", name: "Nachoman Shopping", city: "São Paulo", address: "Av. Exemplo, 2000 — Piso 2" },
  ];
  for (const s of stores) await db.store.upsert({ where: { id: s.id }, update: s, create: s });

  const rewards = [
    { id: "r-refri", name: "Refrigerante lata", description: "Qualquer sabor da geladeira.", category: "Bebidas", pointsCost: 60, emoji: "🥤", sortOrder: 1 },
    { id: "r-churros", name: "Churros", description: "Porção com 3 churros.", category: "Sobremesas", pointsCost: 90, emoji: "🍩", sortOrder: 2 },
    { id: "r-nacho-p", name: "Nachos pequeno", description: "Nachos com cheddar e pico de gallo.", category: "Nachos", pointsCost: 180, emoji: "🧀", sortOrder: 3 },
    { id: "r-burrito", name: "Burrito da casa", description: "Burrito completo, qualquer recheio.", category: "Burritos", pointsCost: 320, emoji: "🌯", sortOrder: 4 },
  ];
  for (const r of rewards) await db.reward.upsert({ where: { id: r.id }, update: r, create: r });

  // Primeiro admin, a partir do .env
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    await db.adminUser.upsert({
      where: { email },
      update: {},
      create: { email, name: "Administrador", role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
    });
  }

  // Só para testar o portal /loja no computador: gerente e vendedor da loja Centro.
  const demo = process.env.LOJA_DEMO_SENHA;
  if (demo && process.env.NODE_ENV !== "production") {
    const hash = await bcrypt.hash(demo, 10);
    for (const u of [
      { username: "gerente.centro", name: "Gerente Centro", role: "MANAGER" as const },
      { username: "vendedor.centro", name: "Vendedor Centro", role: "SELLER" as const },
    ]) {
      await db.storeUser.upsert({ where: { username: u.username }, update: { passwordHash: hash, active: true }, create: { ...u, storeId: "loja-centro", passwordHash: hash } });
    }
    console.log("Acessos de demonstração da loja criados (gerente.centro e vendedor.centro).");
  }

  const items = await db.item.count();
  console.log(`Seed ok: 3 coleções, ${items} peças, 3 conquistas, ${stores.length} lojas, ${rewards.length} prêmios.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
