import type { Metadata } from "next";
import Link from "next/link";
import { NotasDisciplina } from "@/components/notas-tabela";
import { Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { one } from "@/lib/db";
import { aulasDaTurma, disciplinas, matricula } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Minhas notas" };
export default async function P() {
  const u = await exigirPapel("aluno");
  const m = await matricula(u.id);
  if (!m) return <Vazio titulo="Sem turma ainda">Suas notas aparecem aqui depois da matrícula.</Vazio>;
  const [ds, aulas] = await Promise.all([disciplinas(), aulasDaTurma(m.class_id, u.id)]);
  const cert = await one<{ id: string }>("select id from escola.certificates where student_id=$1 and class_id=$2", [u.id, m.class_id]);
  const com = ds.filter((d) => aulas.some((a) => a.subject_id === d.id));
  return (<><Titulo texto="Veja como a nota é formada, componente por componente." acao={<div className="flex flex-wrap gap-2">{cert && <Link href={`/certificado/${cert.id}`} className="botao">Meu certificado</Link>}<Link href={`/boletim/${m.class_id}/${u.id}`} className="botao botao-2">Boletim</Link></div>}>Suas notas</Titulo>
    {com.length ? <div className="max-w-3xl space-y-5">{com.map((d) => <div key={d.id} className={corModulo(d.module_id)}><NotasDisciplina classId={m.class_id} studentId={u.id} subject={d.id} titulo={d.title} /></div>)}</div> : <Vazio titulo="Nenhuma disciplina em andamento">As notas aparecem quando as aulas forem publicadas.</Vazio>}</>);
}
