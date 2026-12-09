-- Balcão só com CPF: quem ainda não tem conta vira pré-cadastro (CPF + nome) e guarda os pontos.
-- AlterTable
ALTER TABLE "PointTransaction" ADD COLUMN     "preMemberId" TEXT,
ALTER COLUMN "customerId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "PreMember" (
    "id" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "storeId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PreMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PreMember_cpf_key" ON "PreMember"("cpf");

-- AddForeignKey
ALTER TABLE "PointTransaction" ADD CONSTRAINT "PointTransaction_preMemberId_fkey" FOREIGN KEY ("preMemberId") REFERENCES "PreMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

