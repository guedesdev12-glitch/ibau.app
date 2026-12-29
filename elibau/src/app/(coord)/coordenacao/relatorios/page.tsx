import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { Imprimir } from "@/components/imprimir";
import { NivelTag, Numero, Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { num } from "@/lib/format";
import { disciplinas } from "@/lib/progresso";
import { dificuldade, relatorioTurma } from "@/lib/relatorio";

export const metadata: Metadata = { title: "Relatórios" };
export default async function P({ searchParams }: { searchParams: Promise<{ turma?: string; disciplina?: string }> }) {
  await exigirPapel("coordenacao");
  const f = await searchParams;
  const [ts, ds] = await Promise.all([q<{ id: string; name: string }>("select id,name from escola.classes order by active desc,name"), disciplinas()]);
  const t = ts.find((x) => x.id === f.turma) ?? ts[0], d = ds.find((x) => x.id === Number(f.disciplina)) ?? ds[0];
  if (!t) return <Vazio titulo="Sem dados para relatório">Crie uma turma para começar.</Vazio>;
  const [r, dif] = await Promise.all([relatorioTurma(t.id, d.id), dificuldade(t.id, d.id)]);
  const med = (v: (number | null)[]) => { const n = v.filter((x): x is number => x != null); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null; };
  return (<><Titulo texto={`${t.name}, ${d.title}`} acao={<div className="nao-imprime flex flex-wrap gap-3"><a href={`/api/relatorio?turma=${t.id}&disciplina=${d.id}`} className="botao"><Download className="size-5" aria-hidden />Baixar CSV</a><Imprimir>Salvar em PDF</Imprimir></div>}>Relatório da turma</Titulo>
    <form className="nao-imprime mb-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><select name="turma" defaultValue={t.id} aria-label="Turma" className="campo">{ts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><select name="disciplina" defaultValue={d.id} aria-label="Disciplina" className="campo">{ds.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select><button className="botao botao-2">Aplicar</button></form>
    <div className="mb-8 grid grid-cols-2 gap-6 sm:grid-cols-4"><Numero v={r.length} r="alunos" /><Numero v={num(med(r.map((x) => x.frequencia))) + (med(r.map((x) => x.frequencia)) == null ? "" : "%")} r="frequência média" /><Numero v={num(med(r.map((x) => x.questoes)))} r="média nas questões" /><Numero v={num(med(r.map((x) => x.nota)))} r="nota média até aqui" /></div>
    <div className="bloco overflow-x-auto"><table className="tabela min-w-[46rem]"><thead><tr><th scope="col" className="pl-5!">Aluno</th><th scope="col">Situação</th><th scope="col">Frequência</th><th scope="col">Aulas concluídas</th><th scope="col">Pendências</th><th scope="col">Questões</th><th scope="col" className="pr-5!">Nota</th></tr></thead><tbody>{r.map((x) => <tr key={x.id}><td className="pl-5! font-semibold"><Link href={`/turmas/${t.id}/alunos/${x.id}`} className="hover:text-azul hover:underline">{x.nome}</Link></td><td><NivelTag n={x.nivel} /></td><td className="num">{x.frequencia == null ? "–" : `${num(x.frequencia)}%`}</td><td className="num">{x.concluidas} de {x.publicadas}</td><td className="num">{x.pendencias}</td><td className="num">{num(x.questoes)}</td><td className="num pr-5!"><strong>{num(x.nota)}</strong>{!x.fechada && x.nota != null && <span className="text-sm text-cinza"> parcial</span>}</td></tr>)}</tbody></table></div>
    {dif.length > 0 && <section className="mt-10"><h2 className="text-2xl font-bold">Questões com mais dificuldade</h2><p className="mb-3 text-cinza">Acertos na primeira tentativa.</p><ul className="bloco divide-y divide-linha px-5">{dif.map((x, i) => <li key={i} className="flex items-center gap-5 py-4"><span className="num w-16 shrink-0 font-display text-2xl font-extrabold">{num((x.certas / x.total) * 100)}%</span><span><span className="block font-semibold">{x.prompt}</span><span className="text-cinza">Aula {x.position}, {x.certas} de {x.total} acertaram</span></span></li>)}</ul></section>}</>);
}
