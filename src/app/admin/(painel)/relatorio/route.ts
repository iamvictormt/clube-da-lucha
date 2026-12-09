import { getAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

// Relatório de participação sem dados pessoais (sem e-mail, CPF, telefone ou nome).
export async function GET() {
  const admin = await getAdmin();
  if (!admin || admin.role !== "ADMIN") return new Response("Sem permissão", { status: 403 });
  const customers = await db.customer.findMany({
    select: {
      memberCode: true,
      nickname: true,
      createdAt: true,
      showInRanking: true,
      marketingConsent: true,
      points: true,
      _count: { select: { registrations: true } },
      claims: { select: { status: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    ["codigo_socio", "apelido", "cadastro", "insignias", "conquistas_entregues", "no_ranking", "aceita_promocoes", "pontos"].join(";"),
    ...customers.map((c) =>
      [
        c.memberCode,
        c.nickname,
        c.createdAt.toISOString().slice(0, 10),
        c._count.registrations,
        c.claims.filter((x) => x.status === "DELIVERED").length,
        c.showInRanking ? "sim" : "nao",
        c.marketingConsent ? "sim" : "nao",
        c.points,
      ]
        .map(esc)
        .join(";"),
    ),
  ];
  await audit(admin.id, "exportou relatório de participação", "report", "participacao");
  return new Response("﻿" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="participacao-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
