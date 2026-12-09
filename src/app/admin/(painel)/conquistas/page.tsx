import { Suspense } from "react";
import { saveAchievement } from "@/app/actions/admin";
import { AdminForm, Check, L } from "@/components/admin-form";
import { Chip, PageHeader, Panel } from "@/components/admin-ui";
import { ItemIcon } from "@/components/brand";
import { ImageInput } from "@/components/controls";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { uploadUrl } from "@/lib/uploads";

export default function AchievementsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Conquistas"
        description="Completar todas as peças das coleções marcadas libera a conquista e a recompensa virtual, uma vez por conta."
      />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  await requireAdmin();
  const [achievements, collections] = await Promise.all([
    db.achievement.findMany({ orderBy: { sortOrder: "asc" }, include: { collections: true, _count: { select: { claims: true } } } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const blank = { id: "", name: "", description: "", badgeImage: null as string | null, requiresApproval: true, active: true, collections: [] as { collectionId: string }[], _count: { claims: 0 } };

  return (
    <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
      {[...achievements, blank].map((a) => (
        <Panel
          key={a.id || "new"}
          dashed={!a.id}
          title={
            a.id ? (
              <span className="flex items-center gap-3">
                <ItemIcon src={uploadUrl(a.badgeImage)} name={a.name} size={44} />
                {a.name}
              </span>
            ) : (
              "Nova conquista"
            )
          }
          action={
            a.id ? (
              <span className="flex flex-wrap gap-1.5">
                <Chip tone="leaf">{a._count.claims} completaram</Chip>
                {!a.active && <Chip tone="wine">desativada</Chip>}
              </span>
            ) : undefined
          }
        >
          <AdminForm action={saveAchievement} submit={a.id ? "Salvar" : "Criar conquista"} className="space-y-4">
            <input type="hidden" name="id" value={a.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <L label="Nome">
                <input name="name" defaultValue={a.name} className="field" required />
              </L>
              <L label="Descrição">
                <input name="description" defaultValue={a.description} className="field" />
              </L>
              <L
                label={a.badgeImage ? "Trocar imagem" : "Imagem da conquista"}
                hint={a.badgeImage ? "Deixe vazio para manter a atual." : "O ícone que aparece no app. PNG com fundo transparente, até 2 MB."}
                className="sm:col-span-2"
              >
                <ImageInput name="badgeImage" required={!a.id} currentUrl={uploadUrl(a.badgeImage)} />
              </L>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-bold">Coleções que precisam estar completas</legend>
              <div className="flex flex-wrap gap-2">
                {collections.map((c) => (
                  <Check key={c.id} name="collections" value={c.id} label={c.name} defaultChecked={a.collections.some((x) => x.collectionId === c.id)} />
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Check name="requiresApproval" label="Recompensa precisa de aprovação" defaultChecked={a.requiresApproval} />
              {a.id && <Check name="active" label="Ativa" defaultChecked={a.active} />}
            </div>
          </AdminForm>
        </Panel>
      ))}
    </div>
  );
}
