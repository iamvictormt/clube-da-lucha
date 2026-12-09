-- A coleção passa a ser mostrada por uma imagem (ícone); o emoji sai.
ALTER TABLE "Collection" DROP COLUMN "emoji",
ADD COLUMN "image" TEXT;
