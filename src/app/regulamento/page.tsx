import type { Metadata } from "next";
import { Wordmark } from "@/components/brand";

export const metadata: Metadata = { title: "Regulamento e privacidade" };

// TEXTO PROVISÓRIO: precisa ser revisado pelo jurídico antes do lançamento.
export default function RulesPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <Wordmark />
      <main className="card mt-6 space-y-4 p-6 leading-relaxed">
        <h1 className="text-3xl font-black">Regulamento e privacidade</h1>
        <p className="rounded-xl bg-mustard/20 p-3 text-sm font-bold">Versão provisória do piloto — em revisão jurídica.</p>
        <h2 className="text-xl font-bold">Como funciona</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Cada peça da coleção (paper toys, máscaras, adesivos e ringue) tem um QR code.</li>
          <li>Ao escanear, a peça é registrada na sua conta e você ganha a insígnia dela. Cada peça conta uma vez por conta.</li>
          <li>Completar uma coleção libera uma conquista e uma recompensa virtual, entregue após validação da equipe.</li>
          <li>O ranking conta as insígnias de peças. Há ranking da semana (recomeça toda segunda), da campanha e geral.</li>
          <li>Pontos por compra: informe o CPF no caixa. Cada R$ 1 vale 1 ponto, trocável por prêmios no app.</li>
        </ul>
        <h2 className="text-xl font-bold">Seus dados</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Pedimos e-mail, telefone, CPF e data de nascimento para identificar sua conta e evitar fraudes.</li>
          <li>Em público aparecem só o apelido, a foto (se enviar) e as insígnias. Nunca e-mail, nome, CPF ou compras.</li>
          <li>Menores de 18 anos participam com autorização de um responsável.</li>
          <li>Comunicações promocionais só com o seu aceite, e dá para cancelar a qualquer momento.</li>
          <li>Você pode sair do ranking e excluir sua conta no seu perfil.</li>
        </ul>
      </main>
    </div>
  );
}
