import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Imprimir } from "@/components/imprimir";
import { Voltar } from "@/components/ui";
import { exigirUsuario, podeVerTurma } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { diaHora, num } from "@/lib/format";
import { uuid } from "@/lib/pessoas";

export const metadata: Metadata = { title: "Boletim" };
const SIT: Record<string, string> = { aprovado: "Aprovado", reprovado: "Reprovado", em_andamento: "Em andamento" };
export default async function P({ params }: { params: Promise<{ turma: string; aluno: string }> }) {
  const { turma, aluno } = await params, u = await exigirUsuario(`/boletim/${turma}/${aluno}`);
  if (!uuid(turma) || !uuid(aluno) || (aluno !== u.id && !(await podeVerTurma(u, turma)))) notFound();
  const a = await one<{ name: string; turma: string; period: string | null; c: number; t: number }>("select u.name,c.name turma,c.period,(select count(*) filter (where present)::int from escola.attendance x where x.class_id=c.id and x.student_id=u.id) c,(select count(*)::int from escola.attendance x where x.class_id=c.id and x.student_id=u.id) t from escola.enrollments e join escola.users u on u.id=e.student_id join escola.classes c on c.id=e.class_id where e.class_id=$1 and e.student_id=$2", [turma, aluno]);
  if (!a) notFound();
  const r = await q<{ subject_id: number; disciplina: string; professores: string | null; nota: number | null; frequencia: number | null; situacao_disciplina: string }>("select * from escola.resultado_curso($1,$2)", [turma, aluno]);
  const volta = aluno === u.id ? "/notas" : u.roles.includes("coordenacao") ? `/coordenacao/alunos/${aluno}` : `/turmas/${turma}/alunos/${aluno}`;
  return (<div className="mx-auto max-w-4xl p-4 sm:p-8 print:max-w-none print:p-0"><style>{"@page{size:A4 portrait;margin:14mm}"}</style><div className="nao-imprime mb-5 flex flex-wrap items-center justify-between gap-3"><Voltar href={volta}>Voltar</Voltar><Imprimir>Imprimir ou salvar em PDF</Imprimir></div>
    <article className="bg-white p-6 shadow-xl sm:p-12 print:p-0 print:shadow-none"><header className="flex items-center gap-4 border-b-2 border-tinta pb-5"><Image src="/logo-ibau.png" alt="IBAU" width={74} height={65} priority /><p className="font-display text-lg leading-tight">Escola de<br />Liderança</p><p className="ml-auto text-lg font-semibold">Boletim</p></header>
      <h1 className="mt-7 text-3xl">{a.name}</h1><p className="mt-1 text-lg text-cinza">{[a.turma, a.period].filter(Boolean).join(", ")}</p>{a.t > 0 && <p className="mt-1 text-cinza">Presença em {a.c} de {a.t} encontros</p>}
      <div className="mt-7 overflow-x-auto"><table className="tabela"><thead><tr><th scope="col">Disciplina</th><th scope="col">Facilitador</th><th scope="col">Presença</th><th scope="col">Nota</th><th scope="col">Situação</th></tr></thead><tbody>{r.map((d) => <tr key={d.subject_id}><td className="font-semibold">{d.disciplina}</td><td>{d.professores ?? "–"}</td><td className="num">{d.frequencia == null ? "–" : `${num(d.frequencia)}%`}</td><td className="num font-semibold">{d.nota || d.situacao_disciplina !== "em_andamento" ? num(d.nota, 1) : "–"}</td><td>{SIT[d.situacao_disciplina]}</td></tr>)}</tbody></table></div>
      <p className="mt-6 text-sm text-cinza">A nota de uma disciplina em andamento é parcial. Emitido em {diaHora(new Date())}.</p></article></div>);
}
