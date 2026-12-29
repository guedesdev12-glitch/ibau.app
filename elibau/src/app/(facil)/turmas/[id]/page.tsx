import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus, Check, Hourglass, Minus, Clock, Play, CircleAlert } from "lucide-react";
import { Barra, NivelTag, Numero, Titulo, Vazio, Voltar } from "@/components/ui";
import { exigirTurma } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { diaLongo, num } from "@/lib/format";
import { disciplinas, situacaoDaTurma } from "@/lib/progresso";
import { NIVEL, STATUS_AULA, type StatusAula } from "@/lib/tipos";

export const metadata: Metadata = { title: "Turma" };
const IC: Record<StatusAula, [typeof Check, string]> = { concluida: [Check, "bg-[#00753a] text-white"], em_correcao: [Hourglass, "bg-[#dbe7f8] text-[#083b80]"], em_andamento: [Play, "bg-[#dbe7f8] text-[#083b80]"], pendente: [CircleAlert, "bg-ouro text-tinta"], vencida: [Clock, "bg-vermelho text-white"], nao_iniciada: [Minus, "bg-[#e6e9ed] text-[#4a535e]"] };

export default async function P({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ situacao?: string; disciplina?: string }> }) {
  const { id } = await params, f = await searchParams;
  await exigirTurma(id);
  const [t, todos, ds, enc] = await Promise.all([one<{ name: string; period: string | null }>("select name,period from escola.classes where id=$1", [id]), situacaoDaTurma(id), disciplinas(),
    q<{ id: string; held_on: string; closed_at: Date | null; aulas: string; presentes: number; marcados: number }>(`select e.id,e.held_on,e.closed_at,(select string_agg('Aula '||l.position,' e ' order by el.slot) from escola.encounter_lessons el join escola.lessons l on l.id=el.lesson_id where el.encounter_id=e.id) aulas,
      (select count(*)::int from escola.attendance a where a.encounter_id=e.id and a.present) presentes,(select count(*)::int from escola.attendance a where a.encounter_id=e.id) marcados from escola.encounters e where e.class_id=$1 order by e.held_on desc`, [id])]);
  const comAulas = ds.filter((d) => todos[0]?.aulas.some((a) => a.subject_id === d.id));
  const disc = comAulas.find((d) => d.id === Number(f.disciplina)) ?? comAulas.at(-1);
  const colunas = todos[0]?.aulas.filter((a) => a.subject_id === disc?.id) ?? [];
  const alunos = todos.filter((a) => !f.situacao || a.nivel === f.situacao);
  const media = (v: (number | null)[]) => { const n = v.filter((x): x is number => x != null); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null; };
  const feitas = todos.reduce((s, a) => s + a.concluidas, 0), total = todos.reduce((s, a) => s + a.aulas.length, 0);
  const link = (k: Record<string, string | undefined>) => { const p = new URLSearchParams(Object.entries({ ...f, ...k }).filter(([, v]) => v) as string[][]); return `/turmas/${id}${p.size ? `?${p}` : ""}`; };
  return (<><Voltar href="/turmas">Turmas</Voltar>
    <Titulo texto={t!.period} acao={<Link href={`/turmas/${id}/encontros/novo`} className="botao"><CalendarPlus className="size-5" aria-hidden />Novo encontro</Link>}>{t!.name}</Titulo>
    {!todos.length ? <Vazio titulo="Turma sem alunos">A coordenação faz as matrículas.</Vazio> : <>
      <div className="mb-8 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4"><Numero v={todos.length} r="alunos" /><Numero v={`${num(media(todos.map((a) => a.frequencia)))}${media(todos.map((a) => a.frequencia)) == null ? "" : "%"}`} r="frequência média" /><Numero v={`${num(total ? (feitas / total) * 100 : 0)}%`} r="aulas concluídas" /><Numero v={num(media(todos.map((a) => a.media)))} r="média nas questões" /></div>
      <section aria-labelledby="sit"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="sit" className="text-2xl font-bold">Situação da turma</h2>
        <div className="-mx-4 flex max-w-[100vw] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">{[undefined, "prioridade", "acompanhamento", "atencao", "em_dia"].map((n) => { const c = n ? todos.filter((a) => a.nivel === n).length : todos.length; return <Link key={n ?? "t"} href={link({ situacao: n })} aria-current={f.situacao === n ? "true" : undefined} className={`flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 font-semibold ${f.situacao === n ? "bg-tinta text-white" : "bg-white hover:bg-[#e9ecf0]"}`}>{n ? NIVEL[n as keyof typeof NIVEL] : "Todos"} <span className="num opacity-70">{c}</span></Link>; })}</div></div>
        {comAulas.length > 1 && <div className="mb-3 flex flex-wrap gap-4">{comAulas.map((d) => <Link key={d.id} href={link({ disciplina: String(d.id) })} className={`min-h-11 content-center font-semibold ${d.id === disc?.id ? "underline decoration-2 underline-offset-8" : "text-cinza"}`}>{d.title}</Link>)}</div>}
        <div className="bloco overflow-x-auto max-md:hidden"><table className="tabela"><thead><tr><th scope="col" className="pl-5!">Aluno</th><th scope="col">Situação</th>{colunas.map((c) => <th key={c.lesson_id} scope="col" className="text-center!" title={c.title}>Aula {c.position}</th>)}<th scope="col">Frequência</th><th scope="col" className="pr-5!">Média</th></tr></thead>
          <tbody>{alunos.map((a) => <tr key={a.id}><th scope="row" className="border-t border-linha pl-5! text-base! font-semibold! text-tinta! whitespace-normal!"><Link href={`/turmas/${id}/alunos/${a.id}`} className="hover:text-azul hover:underline">{a.name}</Link></th><td><NivelTag n={a.nivel} />{a.motivos.length > 0 && <span className="mt-1 block max-w-56 text-sm text-cinza">{a.motivos.join(", ")}</span>}</td>
            {colunas.map((c) => { const x = a.aulas.find((y) => y.lesson_id === c.lesson_id)!; const [I, cor] = IC[x.status]; return <td key={c.lesson_id} className="text-center"><span className={`inline-grid size-8 place-items-center rounded-full ${cor}`} title={STATUS_AULA[x.status]} role="img" aria-label={STATUS_AULA[x.status]}><I className="size-4" strokeWidth={2.6} /></span></td>; })}
            <td className="num">{a.frequencia == null ? "–" : `${num(a.frequencia)}%`}</td><td className="num pr-5! font-semibold">{num(a.media)}</td></tr>)}</tbody></table></div>
        <ul className="space-y-3 md:hidden">{alunos.map((a) => <li key={a.id}><Link href={`/turmas/${id}/alunos/${a.id}`} className="bloco block p-4"><span className="flex items-start justify-between gap-3"><span className="font-semibold">{a.name}</span><NivelTag n={a.nivel} /></span>{a.motivos.length > 0 && <span className="mt-1 block text-[0.9375rem] text-cinza">{a.motivos.join(", ")}</span>}<span className="mt-3 flex items-center gap-3"><Barra v={a.aulas.length ? (a.concluidas / a.aulas.length) * 100 : 0} rotulo="Aulas concluídas" /><span className="num whitespace-nowrap text-sm text-cinza">{a.concluidas} de {a.aulas.length} aulas</span></span></Link></li>)}</ul>
        {!alunos.length && <p className="bloco px-5 py-6 text-cinza">Ninguém nesta situação.</p>}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-cinza max-md:hidden">{(Object.keys(IC) as StatusAula[]).map((s) => { const [I, c] = IC[s]; return <span key={s} className="inline-flex items-center gap-1.5"><span className={`grid size-5 place-items-center rounded-full ${c}`}><I className="size-3" aria-hidden /></span>{STATUS_AULA[s]}</span>; })}</p>
      </section></>}
    <section className="mt-10"><h2 className="mb-3 text-2xl font-bold">Encontros</h2>{enc.length ? <ul className="bloco divide-y divide-linha px-5">{enc.map((e) => <li key={e.id}><Link href={`/turmas/${id}/encontros/${e.id}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4 hover:text-azul"><span><span className="block font-semibold first-letter:uppercase">{diaLongo(e.held_on)}</span><span className="text-cinza">{e.aulas}</span></span><span className="text-cinza">{e.closed_at ? `${e.presentes} de ${e.marcados} presentes` : e.marcados ? "Chamada em aberto" : "Fazer chamada"}</span></Link></li>)}</ul> : <p className="bloco px-5 py-6 text-cinza">Nenhum encontro registrado. Marque o primeiro para fazer a chamada.</p>}</section></>);
}
