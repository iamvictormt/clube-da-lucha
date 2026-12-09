import { Suspense } from "react";
import { saveClubSettings } from "@/app/actions/admin";
import { AdminForm, L } from "@/components/admin-form";
import { PageHeader } from "@/components/admin-ui";
import { MaskedInput } from "@/components/controls";
import { requireAdmin } from "@/lib/admin";
import { getClubSettings } from "@/lib/club-settings";
import { formatDateTime, formatPoints } from "@/lib/format";
import { pointsForAmount } from "@/lib/rules";

const pts = (v: number) => `${formatPoints(v)} ${v === 1 ? "ponto" : "pontos"}`;

export default function PointsRulePage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Pontos por compra"
        description="Quantos pontos o cliente ganha a cada R$ 1,00 lançado no balcão. A mudança vale para as próximas compras; os pontos que já foram dados não mudam."
      />
      <Suspense fallback={<div className="card h-56 animate-pulse" />}>
        <Rule />
      </Suspense>
    </>
  );
}

async function Rule() {
  await requireAdmin();
  const { pointsPerReal, updatedAt } = await getClubSettings();
  const examples = [1000, 5000, 8790];
  return (
    <section className="card max-w-2xl p-4 sm:p-6">
      <AdminForm action={saveClubSettings} submit="Salvar" className="space-y-4">
        <L label="Pontos a cada R$ 1,00" hint="Número inteiro, de 1 a 1.000. Centavos não somam ponto: R$ 9,99 conta como R$ 9.">
          <span className="flex items-center gap-3">
            <span className="shrink-0 font-black">R$ 1 =</span>
            <MaskedInput
              mask="integer"
              name="pointsPerReal"
              defaultValue={String(pointsPerReal)}
              className="field w-28 text-center text-lg font-black"
              required
            />
            <span className="font-bold text-muted">pontos</span>
          </span>
        </L>
        <div className="rounded-2xl bg-cream px-4 py-3 text-sm">
          <p className="font-bold">Com a regra salva hoje:</p>
          <ul className="mt-1 text-muted">
            {examples.map((c) => (
              <li key={c}>
                Compra de {(c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} = {pts(pointsForAmount(c, pointsPerReal))}
              </li>
            ))}
          </ul>
        </div>
        {updatedAt && <p className="text-xs text-muted">Última mudança em {formatDateTime(updatedAt)}.</p>}
      </AdminForm>
    </section>
  );
}
