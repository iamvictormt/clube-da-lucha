import { Suspense } from "react";
import { createCollection, deleteCollection, updateCollection } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { Chip, PageHeader } from "@/components/admin-ui";
import { ItemIcon } from "@/components/brand";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { uploadUrl } from "@/lib/uploads";
import { CollectionFields } from "./fields";

const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

export default function CollectionsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Coleções e peças"
        description="Abra uma coleção para cadastrar as peças. Cada peça ganha um QR na hora: baixe a imagem e mande para a gráfica, o mesmo QR vai em todas as unidades."
      />
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        <Collections />
      </Suspense>
    </>
  );
}

async function Collections() {
  await requireAdmin();
  const [collections, items] = await Promise.all([
    db.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    db.item.findMany({ select: { collectionId: true, active: true, _count: { select: { registrations: true } } } }),
  ]);
  const stats = new Map<string, { items: number; inactive: number; registrations: number }>();
  for (const it of items) {
    const s = stats.get(it.collectionId) ?? { items: 0, inactive: 0, registrations: 0 };
    s.items++;
    if (!it.active) s.inactive++;
    s.registrations += it._count.registrations;
    stats.set(it.collectionId, s);
  }

  return (
    <>
      <CreateArea count={n(collections.length, "coleção", "coleções")} label="Nova coleção">
        <CrudForm action={createCollection} submit="Criar coleção">
          <CollectionFields />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={collections.length === 0} empty="Nenhuma coleção ainda. Crie a primeira: depois é só abrir e cadastrar as peças.">
        {collections.map((c) => {
          const s = stats.get(c.id) ?? { items: 0, inactive: 0, registrations: 0 };
          const image = uploadUrl(c.image);
          return (
            <RecordRow
              key={c.id}
              href={`/admin/pecas/colecao/${c.id}`}
              inactive={!c.active}
              media={<ItemIcon src={image} name={c.name} size={52} />}
              title={c.name}
              meta={`${n(s.items, "peça", "peças")} · ${n(s.registrations, "registro", "registros")} de clientes`}
              badges={
                (!c.active || s.inactive > 0) && (
                  <>
                    {!c.active && <Chip tone="wine">desativada</Chip>}
                    {s.inactive > 0 && <Chip>{n(s.inactive, "peça desativada", "peças desativadas")}</Chip>}
                  </>
                )
              }
              editTitle={`Editar ${c.name}`}
            >
              <CrudForm
                action={updateCollection}
                submit="Salvar coleção"
                danger={
                  <DeleteButton
                    action={deleteCollection}
                    id={c.id}
                    what={`a coleção ${c.name}`}
                    warning={s.items ? `As ${n(s.items, "peça", "peças")} dela também saem.` : undefined}
                    label="Excluir coleção"
                  />
                }
              >
                <CollectionFields c={{ id: c.id, name: c.name, description: c.description, image, active: c.active }} />
              </CrudForm>
            </RecordRow>
          );
        })}
      </RecordList>
    </>
  );
}
