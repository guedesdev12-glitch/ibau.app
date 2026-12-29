import type { Metadata } from "next";
import { criarEncontro } from "@/actions/facilitador";
import { Enviar, Form } from "@/components/form";
import { Titulo, Voltar } from "@/components/ui";
import { exigirTurma } from "@/lib/auth";
import { q } from "@/lib/db";
import { hoje } from "@/lib/format";

export const metadata: Metadata = { title: "Novo encontro" };
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await exigirTurma(id);
  const aulas = await q<{ id: string; position: number; title: string; disc: string }>(`select l.id,l.position,v.title,s.title disc from escola.lessons l join escola.subjects s on s.id=l.subject_id
    join lateral (select title from escola.lesson_versions x where x.lesson_id=l.id order by (x.id=l.published_version_id) desc nulls last,version desc limit 1) v on true
    where not exists(select 1 from escola.encounter_lessons e where e.class_id=$1 and e.lesson_id=l.id) and ($3 or exists(select 1 from escola.class_facilitators f where f.class_id=$1 and f.user_id=$2 and f.subject_id=l.subject_id)) order by l.subject_id,l.position`, [id, u.id, u.roles.includes("coordenacao")]);
  const grupos = [...new Set(aulas.map((a) => a.disc))];
  const sel = (n: string, r: string, d: string, req: boolean) => <div><label className="rotulo" htmlFor={n}>{r}</label><select id={n} name={n} className="campo" defaultValue={d} required={req}>{!req && <option value="">Sem segunda aula</option>}{grupos.map((g) => <optgroup key={g} label={g}>{aulas.filter((a) => a.disc === g).map((a) => <option key={a.id} value={a.id}>{a.position}. {a.title}</option>)}</optgroup>)}</select></div>;
  return (<div className="max-w-2xl"><Voltar href={`/turmas/${id}`}>Turma</Voltar><Titulo texto="Cada noite reúne duas aulas de 55 minutos. As notas de cada aula continuam separadas.">Novo encontro</Titulo>
    <Form acao={criarEncontro.bind(null, id)} className="bloco space-y-5 p-5 sm:p-7">
      <div><label className="rotulo" htmlFor="data">Data</label><input id="data" name="data" type="date" required defaultValue={hoje()} className="campo" /></div>
      <div className="grid gap-5 sm:grid-cols-2">{sel("aula1", "Primeira aula", aulas[0]?.id ?? "", true)}{sel("aula2", "Segunda aula", aulas[1]?.id ?? "", false)}</div>
      <div><label className="rotulo" htmlFor="pergunta">Pergunta integradora (opcional)</label><textarea id="pergunta" name="pergunta" rows={2} className="campo" /></div>
      <div><label className="rotulo" htmlFor="ponte">Frase-ponte entre as aulas (opcional)</label><textarea id="ponte" name="ponte" rows={2} className="campo" /></div>
      <div><label className="rotulo" htmlFor="praticas">Práticas finais da noite (opcional)</label><textarea id="praticas" name="praticas" rows={2} className="campo" /></div>
      <Enviar>Criar e abrir chamada</Enviar></Form></div>);
}
