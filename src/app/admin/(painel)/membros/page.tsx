import { Suspense } from "react";
import { Chip, Empty, PageHeader, Panel, Row } from "@/components/admin-ui";
import { Avatar } from "@/components/brand";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatDate, onlyDigits } from "@/lib/format";
import { uploadUrl } from "@/lib/uploads";

export default function MembersPage({ searchParams }: PageProps<"/admin/membros">) {
  return (
    <>
      <PageHeader eyebrow="Dia a dia" title="Membros" description="Busque por apelido, e-mail, CPF ou código do sócio." />
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Members searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Members({ searchParams }: { searchParams: PageProps<"/admin/membros">["searchParams"] }) {
  await requireAdmin(["MODERATOR"]);
  const { q } = await searchParams;
  const term = typeof q === "string" ? q.trim() : "";
  const digits = onlyDigits(term);
  const [members, total] = await Promise.all([
    db.customer.findMany({
      where: term
        ? {
            OR: [
              { nicknameKey: { contains: term.toLowerCase() } },
              { email: { contains: term, mode: "insensitive" } },
              { memberCode: { contains: term.toUpperCase() } },
              ...(digits.length >= 3 ? [{ cpf: { contains: digits } }] : []),
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { _count: { select: { registrations: true } } },
    }),
    db.customer.count(),
  ]);
  return (
    <Panel>
      <form className="mb-5 flex gap-2" role="search">
        <input name="q" type="search" defaultValue={term} className="field min-w-0 flex-1" placeholder="Buscar membro…" aria-label="Buscar membro" />
        <button type="submit" className="btn btn-wine shrink-0">
          Buscar
        </button>
      </form>
      <p className="mb-2 text-sm text-muted">
        {term ? `${members.length} encontrado${members.length === 1 ? "" : "s"} para “${term}”` : `${total} membros · mostrando os 50 mais recentes`}
      </p>
      {members.length === 0 ? (
        <Empty>Ninguém encontrado.</Empty>
      ) : (
        <ul>
          {members.map((m) => (
            <Row key={m.id} href={`/admin/membros/${m.id}`}>
              <Avatar src={uploadUrl(m.photoPath)} size={44} ring={false} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{m.nickname}</span>
                <span className="block font-mono text-xs text-muted">{m.memberCode}</span>
              </span>
              <span className="flex flex-wrap items-center gap-1.5">
                <Chip tone="mustard">{m._count.registrations} insígnias</Chip>
                <Chip>{m.points} pts</Chip>
                {!m.showInRanking && <Chip tone="wine">fora do ranking</Chip>}
                <span className="hidden text-xs text-muted md:inline">desde {formatDate(m.createdAt)}</span>
              </span>
            </Row>
          ))}
        </ul>
      )}
    </Panel>
  );
}
