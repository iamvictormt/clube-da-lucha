import "server-only";
import { db } from "./db";

// Padrão enquanto o admin não salvou nada.
const DEFAULTS = { pointsPerReal: 1 };

/** Regras do clube que o admin ajusta em /admin/pontos. */
export async function getClubSettings() {
  const s = await db.clubSettings.findUnique({ where: { id: "club" } });
  return { pointsPerReal: s?.pointsPerReal ?? DEFAULTS.pointsPerReal, updatedAt: s?.updatedAt ?? null };
}

export async function getPointsPerReal() {
  return (await getClubSettings()).pointsPerReal;
}
