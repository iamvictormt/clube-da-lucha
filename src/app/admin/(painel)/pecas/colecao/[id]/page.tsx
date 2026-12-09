import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createItem, deleteItem, updateItem } from "@/app/actions/admin";
import { CreateArea, CrudForm, RecordList, RecordRow } from "@/components/admin-crud";
import { Chip, PageHeader } from "@/components/admin-ui";
import { ItemIcon } from "@/components/brand";
import { DeleteButton } from "@/components/delete-button";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { uploadUrl } from "@/lib/uploads";
import { ItemFields } from "../../fields";

type Params = { params: Promise<{ id: string }> };
const n = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`;

export default function CollectionPage({ params }: Params) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Collection params={params} />
    </Suspense>
  );
}

async function Collection({ params }: Params) {
  await requireAdmin();
  const { id } = await params;
  const c = await db.collection.findUnique({
    where: { id },
    include: { items: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { registrations: true } } } } },
  });
  if (!c) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        back={{ href: "/admin/pecas", label: "Coleções" }}
        title={
          <span className="flex items-center gap-3">
            <ItemIcon src={uploadUrl(c.image)} name={c.name} size={48} />
            <span className="min-w-0">{c.name}</span>
            {!c.active && <Chip tone="wine">desativada</Chip>}
          </span>
        }
        description={c.description || undefined}
      />

      <CreateArea
        count={n(c.items.length, "peça", "peças")}
        label="Nova peça"
        hint={`Entra em ${c.name}. O QR é gerado na hora e não muda depois.`}
      >
        <CrudForm action={createItem} submit="Criar peça e gerar QR">
          <ItemFields collectionId={c.id} />
        </CrudForm>
      </CreateArea>

      <RecordList isEmpty={c.items.length === 0} empty="Nenhuma peça nesta coleção ainda.">
        {c.items.map((it) => {
          const image = uploadUrl(it.badgeImage);
          const regs = it._count.registrations;
          return (
            <RecordRow
              key={it.id}
              inactive={!it.active}
              media={<ItemIcon src={image} name={it.name} size={52} />}
              title={it.name}
              meta={
                <>
                  <span className="font-mono font-bold text-forest">{it.code}</span> · {n(regs, "registro", "registros")}
                </>
              }
              badges={!it.active && <Chip tone="wine">desativada</Chip>}
              actions={
                <div className="flex overflow-hidden rounded-full border-2 border-line bg-white" role="group" aria-label={`QR de ${it.name}`}>
                  <a href={`/admin/pecas/${it.id}/qr?ver`} target="_blank" className="whitespace-nowrap px-3 py-1.5 text-sm font-bold hover:bg-mustard/30">
                    Ver QR
                  </a>
                  <a href={`/admin/pecas/${it.id}/qr`} className="border-l-2 border-line px-3 py-1.5 text-sm font-bold hover:bg-mustard/30">
                    PNG
                  </a>
                  <a href={`/admin/pecas/${it.id}/qr?formato=svg`} className="border-l-2 border-line px-3 py-1.5 text-sm font-bold hover:bg-mustard/30">
                    SVG
                  </a>
                </div>
              }
              editTitle={`Editar ${it.name}`}
            >
              <CrudForm
                action={updateItem}
                submit="Salvar peça"
                danger={<DeleteButton action={deleteItem} id={it.id} what={`a peça ${it.name}`} warning="O QR dela deixa de funcionar." label="Excluir peça" />}
              >
                <ItemFields item={{ id: it.id, name: it.name, image, active: it.active }} />
                <p className="text-xs text-muted sm:col-span-2">O código e o QR não mudam: o que já foi impresso continua valendo.</p>
              </CrudForm>
            </RecordRow>
          );
        })}
      </RecordList>
    </>
  );
}
