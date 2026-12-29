import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { Anel } from "@/components/anel";
import { Status, Voltar } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { dia } from "@/lib/format";
import { aulasDaTurma, disciplinas, matricula } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirPapel("aluno");
  const id = Number((await params).id);
  const d = (await disciplinas()).find((x) => x.id === id);
  if (!d) notFound();
  const m = await matricula(u.id);
  const [todas, minhas] = await Promise.all([
    q<{ id: string; position: number; title: string }>(`select l.id,l.position,v.title from escola.lessons l join lateral (select title from escola.lesson_versions x where x.lesson_id=l.id order by (x.id=l.published_version_id) desc nulls last,version desc limit 1) v on true where l.subject_id=$1 order by l.position`, [id]),
    m ? aulasDaTurma(m.class_id, u.id) : [],
  ]);
  const st = (l: string) => minhas.find((a) => a.lesson_id === l);
  const f = todas.filter((l) => st(l.id)?.status === "concluida").length;
  return (
    <div className={corModulo(d.module_id)}>
      <Voltar href="/trilha">Trilha</Voltar>
      <header className="mb-8 flex items-center gap-5 sm:gap-8"><Anel className="size-28 shrink-0 sm:size-40" rotulo={`${f} de 12 aulas concluídas`} aulas={todas.map((l) => st(l.id)?.status ?? null)}><span className="num font-display text-3xl font-extrabold sm:text-5xl">{f}</span></Anel>
        <div><p className="text-lg font-semibold text-mod">{d.modulo}</p><h1 className="text-[2rem] font-extrabold leading-[1.05] sm:text-5xl">{d.title}</h1></div></header>
      <ol className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <li key={n} className="bloco p-5"><h2 className="mb-1 font-semibold text-cinza">{n + 1}ª noite de encontro</h2>
            <ul className="divide-y divide-linha">{todas.slice(n * 2, n * 2 + 2).map((l) => { const a = st(l.id); const c = (<><span className={`num grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold ${a?.status === "concluida" ? "bg-mod text-white" : a ? "bg-mod-claro text-mod" : "bg-fundo text-[#6b7480]"}`}>{l.position}</span>
              <span className="min-w-0 flex-1"><span className={`block font-semibold leading-snug ${a ? "" : "text-cinza"}`}>{l.title}</span>{a?.prazo && a.status !== "concluida" && <span className="text-[0.9375rem] text-cinza">Prazo {dia(a.prazo)}</span>}</span></>);
              return <li key={l.id}>{a ? <Link href={`/aulas/${a.slug}`} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3.5 hover:text-mod">{c}<Status s={a.status} /></Link> : <div className="flex items-center gap-3.5 py-3.5">{c}<Lock className="size-4 shrink-0 text-cinza" aria-label="Ainda não liberada" /></div>}</li>; })}</ul></li>))}
      </ol>
    </div>
  );
}
