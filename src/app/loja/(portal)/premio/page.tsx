import { Suspense } from "react";
import { validateAction } from "@/app/actions/store";
import { AdminForm, L } from "@/components/admin-form";
import { PageHeader, Panel } from "@/components/admin-ui";
import { requireStoreUser } from "@/lib/store";
import { MaskedInput } from "@/components/controls";

export default function RewardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Balcão"
        title="Validar prêmio"
        description="O sócio troca os pontos no app e mostra um código de 6 letras. Valide antes de entregar."
      />
      <Suspense fallback={<div className="card h-56 animate-pulse" />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  await requireStoreUser();
  return (
    <Panel>
      <AdminForm
        action={validateAction}
        submit="Validar e entregar"
        submitClassName="sm:w-full btn-forest"
        className="space-y-4"
      >
        <L
          label="Código do prêmio"
          hint="Cada código vale uma vez e vence em 24 horas."
        >
          <MaskedInput
            mask="code"
            name="code"
            className="field py-4 text-center font-mono text-3xl font-black uppercase tracking-[0.4em]"
            maxLength={6}
            placeholder="······"
            required
          />
        </L>
      </AdminForm>
    </Panel>
  );
}
