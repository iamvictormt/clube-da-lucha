-- O prêmio da loja de pontos passa a ser mostrado por uma foto; o emoji sai.
ALTER TABLE "Reward" DROP COLUMN "emoji",
ADD COLUMN "image" TEXT;
