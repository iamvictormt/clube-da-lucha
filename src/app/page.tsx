import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { db } from "@/lib/db";
import { uploadUrl } from "@/lib/uploads";
import { Intro } from "./intro";

export const metadata: Metadata = {
  title: "Clube da Lucha — Nachoman",
  description: "Escaneie as peças das embalagens da Nachoman, ganhe insígnias, complete coleções e suba no ranking.",
};

export default async function Home() {
  return <Intro {...await getIntroData()} />;
}

async function getIntroData() {
  "use cache";
  cacheLife("hours");
  const [collections, achievements] = await Promise.all([
    db.collection.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, image: true, _count: { select: { items: { where: { active: true } } } } },
    }),
    db.achievement.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, description: true, badgeImage: true } }),
  ]);
  return {
    collections: collections.map((c) => ({ id: c.id, name: c.name, image: uploadUrl(c.image), count: c._count.items })),
    achievements: achievements.map((a) => ({ id: a.id, name: a.name, description: a.description, image: uploadUrl(a.badgeImage) })),
  };
}
