-- Regras do clube ajustáveis no admin (uma linha só).
CREATE TABLE "ClubSettings" (
    "id" TEXT NOT NULL DEFAULT 'club',
    "pointsPerReal" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ClubSettings_pkey" PRIMARY KEY ("id")
);
