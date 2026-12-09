import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaUrl?: string };

// DATABASE_URL: no desenvolvimento, o Postgres do docker-compose; em produção, a URL do pooler do Supabase.
function createClient(url: string) {
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter });
}

const url = process.env.DATABASE_URL!;

// Em desenvolvimento o cliente fica guardado entre recargas. Criamos um novo se a DATABASE_URL mudar
// no .env (senão continua no banco antigo) ou se o Prisma Client foi regerado (prisma generate após
// uma migration): o antigo não conhece as colunas novas.
const stale =
  globalForPrisma.prisma && (globalForPrisma.prismaUrl !== url || !(globalForPrisma.prisma instanceof PrismaClient));
if (stale && globalForPrisma.prisma) {
  void globalForPrisma.prisma.$disconnect();
  globalForPrisma.prisma = undefined;
}

export const db = globalForPrisma.prisma ?? createClient(url);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaUrl = url;
}
