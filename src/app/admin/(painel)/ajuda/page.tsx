import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin-ui";
import { canSee, NAV, NAV_GROUPS, requireAdmin } from "@/lib/admin";

/** O que cada tela do painel faz. Toda tela nova do menu precisa de uma entrada aqui. */
const HELP: Record<string, { what: string; tips?: string[] }> = {
  "/admin": {
    what: "A visão geral do clube: quantos membros, quantas peças foram registradas (total e nas últimas 24 horas), quantas peças estão ativas e as últimas peças escaneadas.",
    tips: ["Pelos atalhos dá para baixar o relatório de participação, sem dados pessoais (nada de nome, e-mail, CPF ou telefone)."],
  },
  "/admin/resgates": {
    what: "Quando um membro completa uma conquista que precisa de aprovação, o pedido aparece aqui. Aprovar entrega a recompensa e avisa o membro por e-mail; cancelar recusa o pedido.",
    tips: ["Conquistas com entrega automática não passam por aqui: a recompensa sai na hora."],
  },
  "/admin/membros": {
    what: "Busca de membros por apelido, e-mail, CPF ou código do sócio. No perfil de cada um ficam os dados, a coleção, as conquistas e a moderação.",
    tips: ["Moderação: tirar a foto, trocar o apelido e tirar do ranking (ou voltar). Tudo fica no registro de ações."],
  },
  "/admin/pecas": {
    what: "Cadastre as coleções (nome, descrição e imagem) e abra cada uma para cadastrar as peças. Cada peça ganha um QR na hora.",
    tips: [
      "Baixe o QR em PNG ou SVG e mande para a gráfica: o mesmo QR vai em todas as unidades daquela peça.",
      "Coleção ou peça que já tem registros de clientes não pode ser excluída, só desativada.",
    ],
  },
  "/admin/conquistas": {
    what: "Uma conquista é liberada quando o membro completa todas as peças das coleções marcadas. Cada membro ganha cada conquista uma vez só.",
    tips: ["Marque \"precisa de aprovação\" para conferir em Recompensas antes de entregar. Desmarcado, a entrega é automática."],
  },
  "/admin/premios": {
    what: "O que o cliente troca pelos pontos das compras, na tela Pontos do app: foto, nome, categoria e quantos pontos custa.",
    tips: ["Desativar tira o prêmio do app, mas os resgates já feitos continuam valendo."],
  },
  "/admin/pontos": {
    what: "Quantos pontos o cliente ganha a cada R$ 1,00 lançado no balcão. O valor aparece para o cliente no app e para o vendedor na tela de lançamento.",
    tips: ["A mudança vale para as próximas compras. Os pontos que já foram dados não mudam."],
  },
  "/admin/campanhas": {
    what: "Uma campanha é um período com ranking próprio: conta só as peças registradas entre o início e o fim. O ranking geral continua contando tudo.",
    tips: ["As datas de duas campanhas não podem se sobrepor."],
  },
  "/admin/lojas": {
    what: "Cadastre cada unidade e, dentro dela, o gerente e os vendedores, com usuário e senha para o portal da loja (/loja). Na página da loja também ficam os lançamentos dos últimos 30 dias, que você pode desfazer.",
    tips: ["Desativar a loja ou um acesso bloqueia a entrada no portal na hora.", "Só dá para excluir loja ou acesso sem nenhum lançamento."],
  },
  "/admin/equipe": {
    what: "Quem entra neste painel e com qual papel. Administrador faz tudo. Moderador só vê Resumo, Recompensas, Membros e esta Ajuda.",
    tips: ["O pessoal do balcão não entra aqui: é cadastrado em Lojas."],
  },
  "/admin/registro": {
    what: "Quem fez o quê nos últimos 90 dias: acessos dados ou tirados, pontos desfeitos, recompensas, moderação, mudanças no catálogo e na regra de pontos.",
  },
  "/admin/ajuda": {
    what: "Esta página.",
  },
};

const START = [
  { href: "/admin/pecas", text: "cadastre as coleções e, dentro de cada uma, as peças. Baixe os QRs para a gráfica." },
  { href: "/admin/conquistas", text: "escolha as coleções que cada conquista exige." },
  { href: "/admin/premios", text: "cadastre o que dá para trocar pelos pontos, com foto e preço." },
  { href: "/admin/pontos", text: "defina quanto vale cada R$ 1 lançado no balcão." },
  { href: "/admin/campanhas", text: "crie a primeira, se quiser um ranking por período." },
  { href: "/admin/lojas", text: "cadastre cada unidade e, dentro dela, o gerente e os vendedores." },
  { href: "/admin/equipe", text: "adicione quem mais vai usar este painel." },
];

export default function HelpPage() {
  return (
    <>
      <PageHeader eyebrow="Gestão" title="Ajuda" description="O que cada tela do painel faz. Você vê aqui só as telas que o seu papel pode abrir." />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Help />
      </Suspense>
    </>
  );
}

async function Help() {
  const me = await requireAdmin(["MODERATOR"]);
  const visible = NAV.filter((n) => canSee(me.role, n.roles) && n.href !== "/admin/ajuda");

  return (
    <div className="space-y-8">
      {me.role === "ADMIN" && (
        <section aria-labelledby="comecar" className="card p-4 sm:p-6">
          <h2 id="comecar" className="text-xl font-black tracking-tight">
            Por onde começar
          </h2>
          <p className="mt-1 text-sm text-muted">Com o painel vazio, esta ordem evita voltar atrás: cada passo usa o anterior.</p>
          <ol className="mt-4 space-y-2">
            {START.map((s, i) => {
              const label = NAV.find((n) => n.href === s.href)?.label;
              return (
                <li key={s.href} className="flex gap-3 text-[0.95rem]">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mustard text-sm font-black text-forest">{i + 1}</span>
                  <span className="pt-0.5">
                    <Link href={s.href} className="font-bold text-wine underline-offset-4 hover:underline">
                      {label}
                    </Link>
                    : {s.text}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {NAV_GROUPS.map((group) => {
        const items = visible.filter((n) => n.group === group);
        if (!items.length) return null;
        return (
          <section key={group} aria-labelledby={`g-${group}`}>
            <h2 id={`g-${group}`} className="eyebrow mb-2 text-sm uppercase tracking-[0.12em]">
              {group}
            </h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {items.map((n) => {
                const h = HELP[n.href];
                return (
                  <li key={n.href} className="px-4 py-4 sm:px-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="text-lg font-black tracking-tight">{n.label}</h3>
                      <Link href={n.href} className="text-sm font-bold text-wine underline-offset-4 hover:underline">
                        Abrir {n.label.toLowerCase()} ›
                      </Link>
                    </div>
                    <p className="mt-1 max-w-3xl text-[0.95rem]">{h?.what ?? "Sem descrição ainda."}</p>
                    {h?.tips && (
                      <ul className="mt-2 max-w-3xl space-y-1 text-sm text-muted">
                        {h.tips.map((t) => (
                          <li key={t} className="flex gap-2">
                            <span aria-hidden="true" className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-mustard" />
                            {t}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section aria-labelledby="loja" className="card p-4 sm:p-6">
        <h2 id="loja" className="text-xl font-black tracking-tight">
          E o portal da loja?
        </h2>
        <p className="mt-1 max-w-3xl text-[0.95rem]">
          Gerentes e vendedores não usam este painel: eles entram em <strong>/loja</strong> com o usuário e a senha cadastrados em Lojas. Lá eles:
        </p>
        <ul className="mt-2 max-w-3xl space-y-1 text-sm text-muted">
          {[
            "Lançam pontos pelo CPF do cliente. Se a pessoa ainda não tem conta, o vendedor cria um pré-cadastro com o nome e os pontos ficam guardados no CPF.",
            "Validam o código do prêmio que o cliente mostra no app.",
            "Desfazem um lançamento errado: o vendedor, o próprio, em até 15 minutos; o gerente, qualquer um da loja.",
            "O gerente também cadastra e desativa os vendedores da loja dele.",
            "O login do portal (e o deste painel) vale até a meia-noite: no dia seguinte, é preciso entrar de novo.",
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden="true" className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-mustard" />
              {t}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
