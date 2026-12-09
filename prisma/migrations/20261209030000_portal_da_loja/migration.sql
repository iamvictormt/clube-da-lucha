-- Portal da loja: gerentes e vendedores entram em /loja; o papel Atendente sai do painel.
-- Atendentes que existirem ficam desativados (sem ganhar permissão de moderador).
UPDATE "AdminUser" SET "role" = 'MODERATOR', "active" = false WHERE "role" = 'ATTENDANT';

-- CreateEnum
CREATE TYPE "StoreRole" AS ENUM ('MANAGER', 'SELLER');

-- AlterEnum
BEGIN;
CREATE TYPE "AdminRole_new" AS ENUM ('ADMIN', 'MODERATOR');
ALTER TABLE "AdminUser" ALTER COLUMN "role" TYPE "AdminRole_new" USING ("role"::text::"AdminRole_new");
ALTER TYPE "AdminRole" RENAME TO "AdminRole_old";
ALTER TYPE "AdminRole_new" RENAME TO "AdminRole";
DROP TYPE "public"."AdminRole_old";
COMMIT;

-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "storeUserId" TEXT;

-- AlterTable
ALTER TABLE "PointTransaction" ADD COLUMN     "canceledAt" TIMESTAMP(3),
ADD COLUMN     "canceledByAdmin" TEXT,
ADD COLUMN     "canceledById" TEXT,
ADD COLUMN     "storeUserId" TEXT;

-- AlterTable
ALTER TABLE "Redemption" ADD COLUMN     "validatedById" TEXT;

-- CreateTable
CREATE TABLE "StoreUser" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "StoreRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreUser_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoreUser_username_key" ON "StoreUser"("username");

-- CreateIndex
CREATE INDEX "PointTransaction_storeId_createdAt_idx" ON "PointTransaction"("storeId", "createdAt");

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_storeUserId_fkey" FOREIGN KEY ("storeUserId") REFERENCES "StoreUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreUser" ADD CONSTRAINT "StoreUser_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PointTransaction" ADD CONSTRAINT "PointTransaction_storeUserId_fkey" FOREIGN KEY ("storeUserId") REFERENCES "StoreUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PointTransaction" ADD CONSTRAINT "PointTransaction_canceledById_fkey" FOREIGN KEY ("canceledById") REFERENCES "StoreUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Redemption" ADD CONSTRAINT "Redemption_validatedById_fkey" FOREIGN KEY ("validatedById") REFERENCES "StoreUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

