import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, CalendarPlus, ClipboardCheck } from "lucide-react";
import { NivelTag, Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { diaLongo, plural, primeiro } from "@/lib/format";
import { situacaoDaTurma } from "@/lib/progresso";

export const metadata: Metadata = { title: "Turmas" };
export default async function P() {
  const u = await exigirPapel("facilitador", "coordenacao");
  const turmas = await q<{ id: string; name: string; period: string | null; disciplinas: string | null; fila: number; prox: string | null; prox_id: string | null }>(`select c.id,c.name,c.period,
      (select string_agg(distinct s.title,', ') from escola.class_facilitators f join escola.subjects s on s.id=f.subject_id where f.class_id=c.id and (f.user_id=$1 or $2)) disciplinas,
      (select count(*)::int from escola.attempts t join escola.activities a on a.id=t.activity_id join escola.lessons l on l.id=a.lesson_id where t.class_id=c.id and t.score is null and t.invalidated_reason is null and ($2 or exists(select 1 from escola.class_facilitators f where f.class_id=c.id and f.subject_id=l.subject_id and f.user_id=$1))) fila,
      e.held_on prox,e.id prox_id from escola.classes c left join lateral (select id,held_on from escola.encounters where class_id=c.id and closed_at is null order by held_on limit 1) e on true
    where c.active and ($2 or exists(select 1 from escola.class_facilitators f where f.class_id=c.id and f.user_id=$1)) order by c.name`, [u.id, u.roles.includes("coordenacao")]);
  const sit = await Promise.all(turmas.map((t) => situacaoDaTurma(t.id)));
  return (<><Titulo texto={turmas.length ? "Quem precisa de cuidado hoje aparece primeiro." : undefined}>Olá, {primeiro(u.name)}</Titulo>
    {!turmas.length && <Vazio titulo="Nenhuma turma atribuída">A coordenação ainda precisa atribuir uma turma a você.</Vazio>}
    <div className="space-y-6">{turmas.map((t, i) => { const s = sit[i], cuidar = s.filter((x) => x.nivel !== "em_dia" && x.nivel !== "concluido").sort((a, b) => (a.nivel === "prioridade" ? -1 : b.nivel === "prioridade" ? 1 : b.motivos.length - a.motivos.length)); return (
      <section key={t.id} className="bloco overflow-hidden lg:grid lg:grid-cols-[1fr_1.1fr]">
        <div className="p-6 sm:p-8"><h2 className="text-3xl font-extrabold leading-tight">{t.name}</h2><p className="mt-1 text-cinza">{[t.period, t.disciplinas].filter(Boolean).join(", ")}</p>
          <p className="mt-5 text-lg"><strong>{plural(s.length, "aluno", "alunos")}</strong>, {s.filter((x) => x.nivel === "em_dia").length} em dia</p>
          <div className="mt-5 flex flex-col items-start gap-3"><Link href={`/turmas/${t.id}`} className="botao">Acompanhar turma<ArrowRight className="size-5" aria-hidden /></Link>
            {t.prox_id ? <Link href={`/turmas/${t.id}/encontros/${t.prox_id}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-azul hover:underline"><CalendarDays className="size-5" aria-hidden /><span>Chamada de {diaLongo(t.prox!)}</span></Link> : <Link href={`/turmas/${t.id}/encontros/novo`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-azul hover:underline"><CalendarPlus className="size-5" aria-hidden />Marcar encontro</Link>}
            {t.fila > 0 && <Link href="/correcoes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-azul hover:underline"><ClipboardCheck className="size-5" aria-hidden />{plural(t.fila, "envio espera correção", "envios esperam correção")}</Link>}</div></div>
        <div className="border-t border-linha p-6 sm:p-8 lg:border-l lg:border-t-0"><h3 className="text-lg font-bold">Precisam de atenção</h3>
          {cuidar.length ? <ul className="mt-2 divide-y divide-linha">{cuidar.slice(0, 5).map((x) => <li key={x.id}><Link href={`/turmas/${t.id}/alunos/${x.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-azul"><span className="min-w-0"><span className="block font-semibold">{x.name}</span><span className="block text-[0.9375rem] text-cinza">{x.motivos.join(", ")}</span></span><NivelTag n={x.nivel} /></Link></li>)}</ul> : <p className="mt-2 text-cinza">{s.length ? "Todos em dia. Que bom!" : "A turma ainda não tem alunos."}</p>}</div>
      </section>); })}</div></>);
}
