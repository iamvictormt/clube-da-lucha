import { Suspense } from "react";
import { deleteReward, saveReward } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { Check, L } from "@/components/admin-form";
import { Chip, PageHeader } from "@/components/admin-ui";
import { RewardPhoto } from "@/components/brand";
import { ImageInput, MaskedInput } from "@/components/controls";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatPoints } from "@/lib/format";
import { uploadUrl } from "@/lib/uploads";

const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

export default function RewardsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Prêmios de pontos"
        description="O que o cliente troca pelos pontos das compras, na tela Pontos do app. Prêmio desativado some do app, mas os resgates já feitos continuam valendo."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Rewards />
      </Suspense>
    </>
  );
}

type Reward = { id: string; name: string; description: string; category: string; pointsCost: number; image: string | null; active: boolean };

function RewardFields({ r }: { r?: Reward }) {
  return (
    <>
      {r && <input type="hidden" name="id" value={r.id} />}
      <L label="Nome">
        <input name="name" defaultValue={r?.name} className="field" placeholder="Burrito da casa" required />
      </L>
      <L label="Categoria">
        <input name="category" defaultValue={r?.category} className="field" placeholder="Burritos" required />
      </L>
      <L label="Custa (pontos)">
        <MaskedInput mask="integer" name="pointsCost" defaultValue={r ? String(r.pointsCost) : ""} placeholder="320" required />
      </L>
      <L label="Descrição">
        <input name="description" defaultValue={r?.description} className="field" placeholder="Burrito completo, qualquer recheio." />
      </L>
      <L
        label={r?.image ? "Trocar foto" : "Foto do prêmio"}
        hint={r?.image ? "Deixe vazio para manter a atual." : "Aparece no app, num quadrado: a foto é recortada para encher. JPG, PNG ou WEBP, até 2 MB."}
        className="sm:col-span-2"
      >
        <ImageInput name="image" required={!r} currentUrl={r?.image} />
      </L>
      {r && (
        <div className="sm:col-span-2">
          <Check name="active" label="Ativo (aparece no app)" defaultChecked={r.active} />
        </div>
      )}
    </>
  );
}

async function Rewards() {
  await requireAdmin();
  const rewards = await db.reward.findMany({
    orderBy: [{ active: "desc" }, { sortOrder: "asc" }, { pointsCost: "asc" }],
    include: { _count: { select: { redemptions: true } } },
  });

  return (
    <>
      <CreateArea count={n(rewards.length, "prêmio", "prêmios")} label="Novo prêmio">
        <CrudForm action={saveReward} submit="Criar prêmio">
          <RewardFields />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={rewards.length === 0} empty="Nenhum prêmio ainda. Sem prêmio ativo, a tela Pontos do app fica sem nada para trocar.">
        {rewards.map((r) => (
          <RecordRow
            key={r.id}
            inactive={!r.active}
            media={<RewardPhoto src={uploadUrl(r.image)} name={r.name} size={52} />}
            title={r.name}
            meta={`${r.category}${r.description ? ` · ${r.description}` : ""}`}
            badges={
              <>
                <Chip tone="mustard">{formatPoints(r.pointsCost)} pts</Chip>
                <Chip tone="leaf">{n(r._count.redemptions, "resgate", "resgates")}</Chip>
                {!r.active && <Chip tone="wine">desativado</Chip>}
              </>
            }
            editTitle={`Editar ${r.name}`}
          >
            <CrudForm action={saveReward} submit="Salvar prêmio" danger={<DeleteButton action={deleteReward} id={r.id} what={`o prêmio ${r.name}`} label="Excluir prêmio" />}>
              <RewardFields r={{ ...r, image: uploadUrl(r.image) }} />
            </CrudForm>
          </RecordRow>
        ))}
      </RecordList>
    </>
  );
}
