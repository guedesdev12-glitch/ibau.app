import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { salvarChamada } from "@/actions/facilitador";
import { Enviar, Form } from "@/components/form";
import { Titulo, Voltar } from "@/components/ui";
import { exigirTurma } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { diaHora, diaLongo } from "@/lib/format";

export const metadata: Metadata = { title: "Chamada" };
export default async function P({ params }: { params: Promise<{ id: string; eid: string }> }) {
  const { id, eid } = await params;
  await exigirTurma(id);
  if (!/^[0-9a-f-]{36}$/.test(eid)) notFound();
  const e = await one<{ held_on: string; closed_at: Date | null; bridge_phrase: string | null; integrating_question: string | null; closing_practices: string | null; turma: string }>("select e.*,c.name turma from escola.encounters e join escola.classes c on c.id=e.class_id where e.id=$1 and e.class_id=$2", [eid, id]);
  if (!e) notFound();
  const [aulas, alunos] = await Promise.all([
    q<{ slug: string; title: string; position: number; pub: boolean }>(`select l.qr_slug slug,l.position,v.title,l.published_version_id is not null pub from escola.encounter_lessons el join escola.lessons l on l.id=el.lesson_id join lateral (select title from escola.lesson_versions x where x.lesson_id=l.id order by (x.id=l.published_version_id) desc nulls last,version desc limit 1) v on true where el.encounter_id=$1 order by el.slot`, [eid]),
    q<{ id: string; name: string; present: boolean | null; participation: string | null }>("select u.id,u.name,a.present,a.participation from escola.enrollments n join escola.users u on u.id=n.student_id left join escola.attendance a on a.encounter_id=$1 and a.student_id=u.id where n.class_id=$2 and (n.status='ativa' or a.present is not null) order by u.name", [eid, id])]);
  const f = !!e.closed_at;
  return (<div className="max-w-3xl"><Voltar href={`/turmas/${id}`}>{e.turma}</Voltar><Titulo texto={f ? `Encontro fechado em ${diaHora(e.closed_at)}.` : "Marque a presença de cada aluno."}><span className="inline-block first-letter:uppercase">{diaLongo(e.held_on)}</span></Titulo>
    <section className="bloco mb-5 p-5"><ul className="space-y-1">{aulas.map((a) => <li key={a.slug}>{a.pub ? <Link href={`/aulas/${a.slug}`} className="inline-flex min-h-11 items-center font-semibold text-azul hover:underline">Aula {a.position}: {a.title}</Link> : <p className="py-2 font-semibold">Aula {a.position}: {a.title} <span className="font-normal text-cinza">(ainda não publicada)</span></p>}</li>)}</ul>
      {[["Pergunta integradora", e.integrating_question], ["Frase-ponte", e.bridge_phrase], ["Práticas finais", e.closing_practices]].map(([a, b]) => b && <p key={a} className="linha mt-3 pt-3"><strong className="block">{a}</strong>{b}</p>)}</section>
    <Form acao={salvarChamada.bind(null, eid)}><ul className="bloco divide-y divide-linha px-5">{alunos.map((a) => <li key={a.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_14rem] sm:items-center"><p className="font-semibold" id={`n${a.id}`}>{a.name}</p>
      <div role="radiogroup" aria-labelledby={`n${a.id}`} className="grid grid-cols-2 gap-2">{[["p", "Presente", "has-[:checked]:bg-[#00753a] has-[:checked]:text-white has-[:checked]:border-[#00753a]"], ["f", "Faltou", "has-[:checked]:bg-vermelho has-[:checked]:text-white has-[:checked]:border-vermelho"]].map(([v, r, c]) => <label key={v} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-[1.5px] border-[#c5ccd5] px-4 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-azul has-[:disabled]:cursor-default ${c}`}><input type="radio" className="sr-only" name={`p_${a.id}`} value={v} defaultChecked={a.present === (v === "p")} disabled={f} />{r}</label>)}</div>
      <input name={`o_${a.id}`} defaultValue={a.participation ?? ""} disabled={f} maxLength={300} aria-label={`Participação de ${a.name}`} placeholder="Participação (opcional)" className="campo" /></li>)}</ul>
      <div className="mt-5 flex flex-wrap gap-3">{f ? <Enviar name="acao" value="reabrir" className="botao botao-2">Reabrir encontro</Enviar> : <><Enviar name="acao" value="fechar">Fechar encontro</Enviar><Enviar name="acao" value="salvar" className="botao botao-2">Salvar e continuar depois</Enviar></>}</div></Form></div>);
}
