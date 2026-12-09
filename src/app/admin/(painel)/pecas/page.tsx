import { Suspense } from "react";
import { createCollection, createItem, updateCollection } from "@/app/actions/admin";
import { AdminForm, Check, L } from "@/components/admin-form";
import { Chip, PageHeader, Panel } from "@/components/admin-ui";
import { ItemIcon } from "@/components/brand";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { uploadUrl } from "@/lib/uploads";
import { ItemRow } from "./item-editor";
import { ImageInput, Select } from "@/components/controls";

export default function PiecesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Coleções e peças"
        description="Ao criar uma peça, o sistema gera o QR dela. Baixe a imagem e mande para a gráfica: o mesmo QR vai em todas as unidades."
        action={
          <a href="#nova-colecao" className="btn btn-light btn-sm">
            + Nova coleção
          </a>
        }
      />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Pieces />
      </Suspense>
    </>
  );
}

async function Pieces() {
  await requireAdmin();
  const collections = await db.collection.findMany({
    orderBy: { sortOrder: "asc" },
    include: { items: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { registrations: true } } } } },
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {collections.length > 0 && (
      <Panel title="Nova peça" subtitle="O QR é gerado na hora e não muda depois.">
        <AdminForm action={createItem} submit="Criar peça e gerar QR" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.3fr_1.6fr] lg:items-start [&>button]:sm:col-span-full [&>button]:sm:justify-self-end">
          <L label="Coleção">
            <Select name="collectionId" options={collections.map((c) => ({ value: c.id, label: c.name }))} />
          </L>
          <L label="Nome da peça">
            <input name="name" className="field" required placeholder="Ex.: El Nacho Bravo" />
          </L>
          <L label="Imagem da peça" hint="O ícone que aparece na coleção. PNG com fundo transparente, até 2 MB." className="sm:col-span-2 lg:col-span-1">
            <ImageInput name="badgeImage" required />
          </L>
        </AdminForm>
      </Panel>
      )}

      {collections.map((c) => {
        const active = c.items.filter((i) => i.active).length;
        return (
          <Panel key={c.id}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                <ItemIcon src={uploadUrl(c.image)} name={c.name} size={52} />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-black tracking-tight sm:text-xl">{c.name}</span>
                  <span className="mt-0.5 flex flex-wrap gap-1.5">
                    <Chip tone="mustard">{active} peças ativas</Chip>
                    {!c.active && <Chip tone="wine">coleção desativada</Chip>}
                  </span>
                </span>
                <span className="btn btn-light btn-sm shrink-0">
                  <span className="group-open:hidden">Editar</span>
                  <span className="hidden group-open:inline">Fechar</span>
                </span>
              </summary>
              <AdminForm
                action={updateCollection}
                submit="Salvar coleção"
                submitClassName="btn-forest"
                className="mt-4 grid gap-3 rounded-2xl bg-cream/60 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.6fr_1.4fr_auto] lg:items-start"
              >
                <input type="hidden" name="id" value={c.id} />
                <L label="Nome">
                  <input name="name" defaultValue={c.name} className="field" required />
                </L>
                <L label="Descrição">
                  <input name="description" defaultValue={c.description} className="field" />
                </L>
                <L label={c.image ? "Trocar imagem" : "Imagem da coleção"} hint={c.image ? "Deixe vazio para manter a atual." : "PNG com fundo transparente, até 2 MB."}>
                  <ImageInput name="image" currentUrl={uploadUrl(c.image)} />
                </L>
                <div className="lg:pt-8">
                  <Check name="active" label="Ativa" defaultChecked={c.active} />
                </div>
              </AdminForm>
            </details>

            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {c.items.map((it) => (
                <ItemRow
                  key={it.id}
                  item={{ id: it.id, name: it.name, active: it.active, image: uploadUrl(it.badgeImage) }}
                  info={
                    <>
                      <ItemIcon src={uploadUrl(it.badgeImage)} name={it.name} size={52} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold leading-tight" title={it.name}>{it.name}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          <span className="font-mono font-bold text-forest">{it.code}</span> · {it._count.registrations}{" "}
                          {it._count.registrations === 1 ? "registro" : "registros"} {!it.active && <Chip tone="wine">desativada</Chip>}
                        </p>
                      </div>
                    </>
                  }
                  actions={
                    <div className="flex flex-1 overflow-hidden rounded-full bg-card shadow-[var(--shadow-soft)]" role="group" aria-label={`QR de ${it.name}`}>
                      <a href={`/admin/pecas/${it.id}/qr?ver`} target="_blank" className="flex-1 whitespace-nowrap px-2.5 py-2 text-center text-sm font-bold hover:bg-mustard/30 sm:px-3">
                        Ver QR
                      </a>
                      <a href={`/admin/pecas/${it.id}/qr`} className="flex-1 whitespace-nowrap border-l border-line px-2.5 py-2 text-center text-sm font-bold hover:bg-mustard/30 sm:px-3">
                        PNG
                      </a>
                      <a href={`/admin/pecas/${it.id}/qr?formato=svg`} className="flex-1 whitespace-nowrap border-l border-line px-2.5 py-2 text-center text-sm font-bold hover:bg-mustard/30 sm:px-3">
                        SVG
                      </a>
                    </div>
                  }
                />
              ))}
            </ul>
          </Panel>
        );
      })}

      <Panel
        id="nova-colecao"
        title={collections.length > 0 ? "Nova coleção" : "Comece criando uma coleção"}
        subtitle={collections.length > 0 ? undefined : "Toda peça pertence a uma coleção. Depois de criar a primeira, o cadastro de peças aparece aqui."}
        dashed
      >
        <AdminForm action={createCollection} submit="Criar coleção" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.6fr_1.4fr] lg:items-start">
          <L label="Nome">
            <input name="name" className="field" required />
          </L>
          <L label="Descrição">
            <input name="description" className="field" />
          </L>
          <L label="Imagem da coleção" hint="O ícone que aparece no app. PNG com fundo transparente, até 2 MB." className="sm:col-span-2 lg:col-span-1">
            <ImageInput name="image" required />
          </L>
        </AdminForm>
      </Panel>
    </div>
  );
}
