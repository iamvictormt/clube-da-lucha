import { Check, L } from "@/components/admin-form";
import { ImageInput } from "@/components/controls";

/** Campos da coleção: os mesmos no cadastro e na edição. */
export function CollectionFields({ c }: { c?: { id: string; name: string; description: string; image: string | null; active: boolean } }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <L label="Nome">
        <input name="name" defaultValue={c?.name} className="field" placeholder="Paper toys" required />
      </L>
      <L label="Descrição" hint="Opcional. Aparece no app, abaixo do nome.">
        <input name="description" defaultValue={c?.description} className="field" />
      </L>
      <L
        label={c?.image ? "Trocar imagem" : "Imagem da coleção"}
        hint={c?.image ? "Deixe vazio para manter a atual." : "O ícone que aparece no app. PNG com fundo transparente, até 2 MB."}
      >
        <ImageInput name="image" required={!c} currentUrl={c?.image} />
      </L>
      {c && (
        <div className="sm:self-end">
          <Check name="active" label="Ativa (aparece no app)" defaultChecked={c.active} />
        </div>
      )}
    </>
  );
}

/** Campos da peça: os mesmos no cadastro e na edição. */
export function ItemFields({ collectionId, item }: { collectionId?: string; item?: { id: string; name: string; image: string | null; active: boolean } }) {
  return (
    <>
      {collectionId && <input type="hidden" name="collectionId" value={collectionId} />}
      {item && <input type="hidden" name="id" value={item.id} />}
      <L label="Nome da peça">
        <input name="name" defaultValue={item?.name} className="field" placeholder="El Nacho Bravo" required />
      </L>
      <L
        label={item?.image ? "Trocar imagem" : "Imagem da peça"}
        hint={item?.image ? "Deixe vazio para manter a atual." : "O ícone que aparece na coleção. PNG com fundo transparente, até 2 MB."}
      >
        <ImageInput name="badgeImage" required={!item} currentUrl={item?.image} />
      </L>
      {item && (
        <div className="sm:col-span-2">
          <Check name="active" label="Ativa (conta na coleção e aceita o QR)" defaultChecked={item.active} />
        </div>
      )}
    </>
  );
}
