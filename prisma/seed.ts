import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

// Cria o admin principal com o e-mail e a senha do .env (ADMIN_EMAIL e ADMIN_PASSWORD).
// Todo o resto (coleções, peças, conquistas, prêmios, campanhas, lojas e equipe) é cadastrado no /admin.
// Rodar de novo alinha esse admin ao .env: senha nova, papel de administrador e acesso ativo.
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Preencha ADMIN_EMAIL e ADMIN_PASSWORD no .env.");
  if (password.length < 10) throw new Error("ADMIN_PASSWORD precisa ter pelo menos 10 caracteres.");

  const existing = await db.adminUser.findUnique({ where: { email } });
  if (existing) {
    const samePassword = await bcrypt.compare(password, existing.passwordHash);
    if (samePassword && existing.role === "ADMIN" && existing.active) {
      console.log(`O admin ${email} já está igual ao .env. Nada foi alterado.`);
      return;
    }
    await db.adminUser.update({
      where: { id: existing.id },
      data: { role: "ADMIN", active: true, ...(samePassword ? {} : { passwordHash: await bcrypt.hash(password, 10) }) },
    });
    console.log(`Admin ${email} atualizado com os dados do .env${samePassword ? "" : " (senha trocada)"}.`);
    return;
  }
  await db.adminUser.create({
    data: { email, name: "Administrador", role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
  });
  console.log(`Admin ${email} criado. Entre em /admin/entrar e cadastre o resto pelo painel.`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
