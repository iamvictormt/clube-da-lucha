-- A conquista passa a ser mostrada por uma imagem (ícone); o emoji sai.
ALTER TABLE "Achievement" DROP COLUMN "badgeEmoji",
ADD COLUMN "badgeImage" TEXT;
