import type { Metadata } from "next";
import Link from "next/link";
import { Award } from "lucide-react";
import { emitirCertificado } from "@/actions/gestao";
import { Enviar, Form } from "@/components/form";
import { Inicial, Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { dia } from "@/lib/format";

export const metadata: Metadata = { title: "Certificados" };
export default async function P({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  await exigirPapel("coordenacao");
  const { turma } = await searchParams, turmas = await q<{ id: string; name: string }>("select id,name from escola.classes order by active desc,name"), t = turmas.find((x) => x.id === turma) ?? turmas[0];
  const [al, regra] = t ? await Promise.all([q<{ id: string; name: string; ok: number; sit: string; cert: string | null; em: Date | null }>("select u.id,u.name,r.ok,r.sit,k.id cert,k.issued_at em from escola.enrollments e join escola.users u on u.id=e.student_id cross join lateral (select count(*) filter (where situacao_disciplina='aprovado')::int ok,max(situacao_curso) sit from escola.resultado_curso(e.class_id,e.student_id)) r left join escola.certificates k on k.student_id=u.id and k.class_id=e.class_id where e.class_id=$1 and e.status in ('ativa','concluida') order by r.ok desc,u.name", [t.id]), one<{ validated: boolean }>("select validated from escola.completion_rules where (class_id=$1 or class_id is null) and subject_id is null order by class_id nulls last limit 1", [t.id])]) : [[], null];
  return (<><Titulo texto="O certificado é liberado quando o aluno é aprovado nas seis disciplinas.">Certificados</Titulo>
    {t && !regra?.validated && <p className="mb-5 rounded-xl bg-[#fff1d1] px-4 py-3 text-[#6f4700]">A nota mínima e a presença exigida ainda não foram confirmadas pela coordenação. <Link href="/coordenacao/regras" className="font-semibold underline underline-offset-4">Confirmar em Regras</Link></p>}
    {turmas.length > 1 && <form className="mb-5 flex gap-2"><select name="turma" defaultValue={t.id} aria-label="Turma" className="campo max-w-sm">{turmas.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><button className="botao botao-2">Ver</button></form>}
    {al.length ? <ul className="bloco divide-y divide-linha px-5 sm:px-7">{al.map((a) => <li key={a.id} className="grid items-center gap-x-6 gap-y-3 py-4 md:grid-cols-[1.4fr_1fr_auto]"><Link href={`/coordenacao/alunos/${a.id}`} className="flex items-center gap-3.5 font-semibold hover:text-azul"><Inicial nome={a.name} />{a.name}</Link><div><p className="num text-cinza">{a.ok} de 6 disciplinas aprovadas</p><div className="mt-1.5 flex gap-1" aria-hidden>{Array.from({ length: 6 }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < a.ok ? "bg-verde" : "bg-[#dfe4ea]"}`} />)}</div></div>
      <div className="md:w-56 md:text-right">{a.cert ? <Link href={`/certificado/${a.cert}`} className="botao botao-2 botao-p"><Award className="size-5" aria-hidden />Emitido em {dia(a.em)}</Link> : a.sit === "aprovado" ? <Form acao={emitirCertificado.bind(null, t.id, a.id)}><Enviar className="botao botao-p">Emitir certificado</Enviar></Form> : <span className="text-cinza">Em andamento</span>}</div></li>)}</ul> : <Vazio titulo={t ? "Nenhum aluno nesta turma" : "Nenhuma turma criada"} />}</>);
}
