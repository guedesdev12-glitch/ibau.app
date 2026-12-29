import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, QrCode, ScrollText, SlidersHorizontal } from "lucide-react";
import { NivelTag, Numero, Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { diaHora, num, plural } from "@/lib/format";
import { situacaoDaTurma } from "@/lib/progresso";
import { corModulo, type Nivel } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel da coordenação" };
const CORES: Record<Nivel, string> = { prioridade: "#c4161a", acompanhamento: "#f07c2b", atencao: "#f7a800", em_dia: "#00753a", concluido: "#0f1217" };
export default async function P() {
  await exigirPapel("coordenacao");
  const [turmas, cont, estados, acessos] = await Promise.all([
    q<{ id: string; name: string; period: string | null }>("select id,name,period from escola.classes where active order by name"),
    one<{ alunos: number; fila: number; sem_fac: number; sem_acesso: number }>(`select (select count(distinct student_id)::int from escola.enrollments e join escola.classes c on c.id=e.class_id where c.active and e.status='ativa') alunos,(select count(*)::int from escola.attempts where score is null and invalidated_reason is null) fila,
      (select count(*)::int from escola.classes c where active and not exists(select 1 from escola.class_facilitators f where f.class_id=c.id)) sem_fac,(select count(*)::int from escola.enrollments e join escola.users u on u.id=e.student_id join escola.classes c on c.id=e.class_id where c.active and e.status='ativa' and u.last_seen_at is null) sem_acesso`),
    q<{ id: number; title: string; module_id: number; pub: number; prep: number }>(`select s.id,s.title,s.module_id,count(l.published_version_id)::int pub,count(*) filter (where exists(select 1 from escola.lesson_versions v where v.lesson_id=l.id and v.state in ('em_revisao','aprovado')))::int prep from escola.subjects s join escola.lessons l on l.subject_id=s.id group by s.id order by s.id`),
    q<{ email: string; at: Date; n: number }>("select email,max(at) at,count(*)::int n from escola.login_attempts where not ok and at>now()-interval '7 days' group by email having count(*)>=3 order by 2 desc limit 5"),
  ]);
  const sit = await Promise.all(turmas.map((t) => situacaoDaTurma(t.id)));
  const pub = estados.reduce((s, e) => s + e.pub, 0);
  const atalhos = [["/correcoes", "Correções", ClipboardCheck], ["/coordenacao/qrcodes", "QR Codes", QrCode], ["/coordenacao/regras", "Regras e pesos", SlidersHorizontal], ["/coordenacao/auditoria", "Histórico", ScrollText]] as const;
  const avisos = [cont!.fila && ["/correcoes", `${plural(cont!.fila, "envio aguarda", "envios aguardam")} correção`], cont!.sem_fac && ["/coordenacao/turmas", `${plural(cont!.sem_fac, "turma está", "turmas estão")} sem facilitador`], cont!.sem_acesso && ["/coordenacao/pessoas?filtro=sem_acesso", `${plural(cont!.sem_acesso, "aluno ainda não entrou", "alunos ainda não entraram")} na plataforma`]].filter((x) => !!x) as string[][];
  return (<><Titulo>Painel da coordenação</Titulo>
    <div className="mb-8 grid grid-cols-3 gap-6 sm:max-w-xl"><Numero v={cont!.alunos} r="alunos ativos" /><Numero v={turmas.length} r={turmas.length === 1 ? "turma ativa" : "turmas ativas"} /><Numero v={<>{pub}<span className="text-xl text-cinza"> / 72</span></>} r="aulas publicadas" /></div>
    <nav aria-label="Mais áreas" className="mb-8 grid grid-cols-2 gap-3 lg:hidden">{atalhos.map(([h, n, I]) => <Link key={h} href={h} className="bloco flex min-h-14 items-center gap-3 px-4 font-semibold"><I className="size-5 shrink-0" aria-hidden />{n}</Link>)}</nav>
    <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6"><h2 className="text-2xl font-bold">Turmas</h2>{!turmas.length && <Vazio titulo="Nenhuma turma ativa"><Link href="/coordenacao/turmas" className="botao mt-3">Criar turma</Link></Vazio>}
        {turmas.map((t, i) => { const s = sit[i], n = (["prioridade", "acompanhamento", "atencao", "em_dia", "concluido"] as Nivel[]).map((x) => [x, s.filter((a) => a.nivel === x).length] as const).filter(([, c]) => c); const f = s.map((a) => a.frequencia).filter((x): x is number => x != null); return (
          <section key={t.id} className="bloco p-6"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-xl font-bold"><Link href={`/turmas/${t.id}`} className="hover:text-azul hover:underline">{t.name}</Link></h3><p className="text-cinza">{plural(s.length, "aluno", "alunos")}{f.length ? `, frequência média de ${num(f.reduce((a, b) => a + b, 0) / f.length)}%` : ""}</p></div><Link href={`/coordenacao/turmas/${t.id}`} className="botao botao-2 botao-p">Administrar</Link></div>
            {s.length > 0 && <><div className="mt-5 flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden>{n.map(([x, c]) => <span key={x} style={{ flex: c, background: CORES[x] }} />)}</div><ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">{n.map(([x, c]) => <li key={x}><Link href={`/turmas/${t.id}?situacao=${x}`} className="flex items-center gap-2"><span className="num font-display text-xl font-extrabold">{c}</span><NivelTag n={x} /></Link></li>)}</ul></>}</section>); })}</div>
      <div className="space-y-6">
        <section><h2 className="mb-3 text-2xl font-bold">Pede sua ação</h2>{avisos.length ? <ul className="bloco divide-y divide-linha px-5">{avisos.map(([h, n]) => <li key={h}><Link href={h} className="flex min-h-14 items-center justify-between gap-3 py-3 font-semibold hover:text-azul">{n}<ArrowRight className="size-5 shrink-0" aria-hidden /></Link></li>)}</ul> : <p className="bloco px-5 py-5 text-cinza">Nada pendente agora.</p>}</section>
        <section><h2 className="mb-3 text-2xl font-bold">Conteúdo</h2><ul className="bloco divide-y divide-linha px-5">{estados.map((e) => <li key={e.id} className={corModulo(e.module_id)}><Link href={`/coordenacao/curriculo#d${e.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3.5"><span className="font-semibold">{e.title}</span><span className="num text-cinza">{e.pub} de 12</span><span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-[#e3e7ec]" aria-hidden><span className="block h-full bg-mod" style={{ width: `${(e.pub / 12) * 100}%` }} /></span>{e.prep > 0 && <span className="col-span-2 text-sm text-cinza">{plural(e.prep, "aula em preparação", "aulas em preparação")}</span>}</Link></li>)}</ul></section>
        {acessos.length > 0 && <section><h2 className="mb-3 text-2xl font-bold">Erros de acesso na semana</h2><ul className="bloco divide-y divide-linha px-5">{acessos.map((a) => <li key={a.email} className="flex justify-between gap-3 py-3"><Link href={`/coordenacao/pessoas?busca=${encodeURIComponent(a.email)}`} className="min-w-0 truncate font-semibold hover:text-azul">{a.email}</Link><span className="num whitespace-nowrap text-cinza">{a.n} erros, {diaHora(a.at)}</span></li>)}</ul></section>}
      </div></div></>);
}
