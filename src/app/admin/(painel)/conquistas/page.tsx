import { Suspense } from "react";
import { deleteAchievement, saveAchievement } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { Check, L } from "@/components/admin-form";
import { Chip, PageHeader } from "@/components/admin-ui";
import { ItemIcon } from "@/components/brand";
import { ImageInput } from "@/components/controls";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { uploadUrl } from "@/lib/uploads";

const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

export default function AchievementsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Conquistas"
        description="Completar todas as peças das coleções marcadas libera a conquista e a recompensa virtual, uma vez por conta."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <List />
      </Suspense>
    </>
  );
}

type Achievement = {
  id: string;
  name: string;
  description: string;
  image: string | null;
  requiresApproval: boolean;
  active: boolean;
  collectionIds: string[];
};

function AchievementFields({ a, collections }: { a?: Achievement; collections: { id: string; name: string }[] }) {
  return (
    <>
      {a && <input type="hidden" name="id" value={a.id} />}
      <L label="Nome">
        <input name="name" defaultValue={a?.name} className="field" placeholder="Liga dos Luchadores" required />
      </L>
      <L label="Descrição" hint="Aparece no app, abaixo do nome.">
        <input name="description" defaultValue={a?.description} className="field" placeholder="Completou os 6 luchadores." />
      </L>
      <L
        label={a?.image ? "Trocar imagem" : "Imagem da conquista"}
        hint={a?.image ? "Deixe vazio para manter a atual." : "O ícone que aparece no app. PNG com fundo transparente, até 2 MB."}
        className="sm:col-span-2"
      >
        <ImageInput name="badgeImage" required={!a} currentUrl={a?.image} />
      </L>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-bold">Coleções que precisam estar completas</legend>
        <div className="flex flex-wrap gap-2">
          {collections.map((c) => (
            <Check key={c.id} name="collections" value={c.id} label={c.name} defaultChecked={a?.collectionIds.includes(c.id)} />
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Check name="requiresApproval" label="Recompensa precisa de aprovação" defaultChecked={a?.requiresApproval ?? true} />
        {a && <Check name="active" label="Ativa" defaultChecked={a.active} />}
      </div>
    </>
  );
}

async function List() {
  await requireAdmin();
  const [achievements, collections] = await Promise.all([
    db.achievement.findMany({
      orderBy: [{ active: "desc" }, { sortOrder: "asc" }],
      include: { collections: { include: { collection: { select: { name: true } } } }, _count: { select: { claims: true } } },
    }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <CreateArea
        count={n(achievements.length, "conquista", "conquistas")}
        label="Nova conquista"
        hint={collections.length ? undefined : "Crie uma coleção antes: toda conquista depende de ao menos uma."}
      >
        <CrudForm action={saveAchievement} submit="Criar conquista">
          <AchievementFields collections={collections} />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={achievements.length === 0} empty="Nenhuma conquista ainda.">
        {achievements.map((a) => {
          const image = uploadUrl(a.badgeImage);
          const names = a.collections.map((c) => c.collection.name);
          return (
            <RecordRow
              key={a.id}
              inactive={!a.active}
              media={<ItemIcon src={image} name={a.name} size={52} />}
              title={a.name}
              meta={names.length ? `Completar: ${names.join(", ")}` : "Nenhuma coleção marcada"}
              badges={
                <>
                  <Chip tone="leaf">{n(a._count.claims, "completou", "completaram")}</Chip>
                  <Chip>{a.requiresApproval ? "precisa de aprovação" : "entrega automática"}</Chip>
                  {!a.active && <Chip tone="wine">desativada</Chip>}
                </>
              }
              editTitle={`Editar ${a.name}`}
            >
              <CrudForm
                action={saveAchievement}
                submit="Salvar conquista"
                danger={<DeleteButton action={deleteAchievement} id={a.id} what={`a conquista ${a.name}`} label="Excluir conquista" />}
              >
                <AchievementFields
                  collections={collections}
                  a={{
                    id: a.id,
                    name: a.name,
                    description: a.description,
                    image,
                    requiresApproval: a.requiresApproval,
                    active: a.active,
                    collectionIds: a.collections.map((c) => c.collectionId),
                  }}
                />
              </CrudForm>
            </RecordRow>
          );
        })}
      </RecordList>
    </>
  );
}
