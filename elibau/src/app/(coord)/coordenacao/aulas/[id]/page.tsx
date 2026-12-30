import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, Eye, QrCode, Trash2 } from "lucide-react";
import { excluirQuestao, excluirRecurso, mudarEstado, novaVersao, salvarAula, salvarQuestao, salvarRecurso } from "@/actions/coordenacao";
import { EditorQuestao } from "@/components/editor-questao";
import { Enviar, Form } from "@/components/form";
import { textoResposta } from "@/components/gabarito";
import { EstadoTag, Voltar } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { ACEITOS } from "@/lib/arquivos";
import { diaHora } from "@/lib/format";
import { corModulo, TIPO_QUESTAO, type Questao } from "@/lib/tipos";

export const metadata: Metadata = { title: "Editar aula" };
type V = Record<string, string | null> & { id: string; version: number; state: string; video_seconds: number | null; min_watch_percent: number; created_at: Date; published_at: Date | null };
export default async function P({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ versao?: string }> }) {
  await exigirPapel("coordenacao");
  const { id } = await params, { versao } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const l = await one<{ position: number; qr_slug: string; published_version_id: string | null; disc: string; subject_id: number; module_id: number }>("select l.*,s.title disc,s.module_id from escola.lessons l join escola.subjects s on s.id=l.subject_id where l.id=$1", [id]);
  if (!l) notFound();
  const vs = await q<V & { autor: string | null }>("select v.*,v.state::text,u.name autor from escola.lesson_versions v left join escola.users u on u.id=v.created_by where lesson_id=$1 order by version desc", [id]);
  const v = vs.find((x) => String(x.version) === versao) ?? vs[0];
  const [qs, rec, guia] = await Promise.all([q<Questao>("select * from escola.questions where lesson_version_id=$1 order by position", [v.id]), q<{ id: string; title: string; url: string; facilitator_only: boolean }>("select * from escola.resources where lesson_version_id=$1 order by title", [v.id]), one<{ content: Record<string, string> }>("select content from escola.facilitator_guides where lesson_version_id=$1", [v.id])]);
  const ed = v.state === "rascunho" || v.state === "em_revisao", aberta = vs.some((x) => ["rascunho", "em_revisao", "aprovado"].includes(x.state));
  const cx = (n: string, r: string, rows = 3, dica?: string) => <label key={n} className="block"><span className="rotulo">{r}</span>{dica && <span className="mb-2 block text-[0.9375rem] text-cinza">{dica}</span>}<textarea name={n} rows={rows} defaultValue={v[n] ?? ""} disabled={!ed} className="campo" /></label>;
  const passos: Record<string, [string, string, string?][]> = { rascunho: [["em_revisao", "Enviar para revisão"]], em_revisao: [["aprovado", "Aprovar conteúdo"], ["rascunho", "Voltar para rascunho", "2"]], aprovado: [["publicado", "Publicar para os alunos"], ["rascunho", "Voltar para rascunho", "2"]], publicado: [["arquivado", "Tirar do ar", "2"]], arquivado: [] };
  const motivo = v.state === "publicado" || (v.state === "aprovado" && l.published_version_id);
  const G = ({ t, children, aberto }: { t: string; children: React.ReactNode; aberto?: boolean }) => <details open={aberto} className="bloco group px-5 sm:px-7"><summary className="flex min-h-16 items-center justify-between gap-4 font-display text-xl font-bold">{t}<ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden /></summary><div className="space-y-5 pb-6">{children}</div></details>;
  return (<div className={corModulo(l.module_id)}><Voltar href={`/coordenacao/curriculo#d${l.subject_id}`}>Currículo</Voltar>
    <header className="mb-6"><p className="font-semibold text-mod">{l.disc}, aula {l.position}</p><h1 className="text-[2rem] font-extrabold leading-[1.08] sm:text-[2.5rem]">{v.title}</h1></header>
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 max-lg:order-2">
        {!ed && <p className="rounded-xl bg-[#e8f0fb] px-4 py-3 font-medium text-[#083b80]">{v.state === "aprovado" ? "Conteúdo aprovado. Para editar, volte para rascunho." : "Versão protegida: ela guarda o que os alunos já viram. Para mudar algo, crie uma nova versão."}</p>}
        <Form key={v.id + v.state} acao={salvarAula.bind(null, v.id)} className="space-y-4">
          {G({ t: "Conteúdo da aula", aberto: true, children: <><label className="block"><span className="rotulo">Título</span><input name="title" defaultValue={v.title ?? ""} disabled={!ed} required className="campo" /></label>{cx("great_truth", "Grande verdade", 2)}{cx("objective", "Objetivo", 2)}{cx("bible_texts", "Textos bíblicos", 3)}{cx("guidance", "Orientação da trilha", 3, "O primeiro texto que o aluno lê na aula.")}{cx("summary", "Resumo", 4)}</> })}
          {G({ t: "Videoaula", children: <><div className="grid gap-5 sm:grid-cols-[12rem_1fr]"><label className="block"><span className="rotulo">Origem</span><select name="video_provider" defaultValue={v.video_provider ?? "youtube"} disabled={!ed} className="campo"><option value="youtube">YouTube</option><option value="arquivo">Arquivo MP4</option></select></label><label className="block"><span className="rotulo">Link do vídeo</span><input name="video_ref" defaultValue={v.video_ref ?? ""} disabled={!ed} className="campo" /></label></div>
            <div className="grid gap-5 sm:grid-cols-2"><label className="block"><span className="rotulo">Duração em segundos</span><input name="video_seconds" inputMode="numeric" defaultValue={v.video_seconds ?? ""} disabled={!ed} className="campo" /></label><label className="block"><span className="rotulo">Mínimo assistido para concluir (%)</span><input name="min_watch_percent" inputMode="numeric" defaultValue={v.min_watch_percent} disabled={!ed} className="campo" /></label></div>{cx("transcript", "Transcrição", 5)}</> })}
          {G({ t: "Prática da semana", children: <><label className="block"><span className="rotulo">Nome da prática</span><input name="task_title" defaultValue={v.task_title ?? ""} disabled={!ed} className="campo" /></label>{cx("task_instructions", "O que o aluno deve fazer", 5)}</> })}
          {G({ t: "Guia do facilitador", children: <><p className="text-cinza">Reservado à equipe. O aluno não vê.</p>{[["preparacao", "Preparação"], ["roteiro", "Roteiro de 55 minutos"], ["respostas", "Respostas esperadas"], ["cuidados", "Cuidados doutrinários e pastorais"], ["conexao", "Conexão da noite"]].map(([k, r]) => <label key={k} className="block"><span className="rotulo">{r}</span><textarea name={`guia_${k}`} rows={3} defaultValue={guia?.content[k] ?? ""} disabled={!ed} className="campo" /></label>)}</> })}
          {ed && <Enviar>Salvar aula</Enviar>}
        </Form>
        {G({ t: `Questões (${qs.length})`, aberto: true, children: <><ol className="divide-y divide-linha">{qs.map((x, i) => <li key={x.id} className="py-4"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><p className="font-semibold">{i + 1}. {x.prompt}</p><p className="text-cinza">{TIPO_QUESTAO[x.kind]}{x.kind !== "discursiva" && `. Certa: ${textoResposta(x, x.answer_key)}`}</p></div>{ed && <form action={excluirQuestao.bind(null, v.id, x.id)}><button className="grid size-11 place-items-center rounded-lg text-cinza hover:bg-[#fcebeb] hover:text-vermelho" aria-label={`Excluir questão ${i + 1}`}><Trash2 className="size-5" /></button></form>}</div>{ed && <details><summary className="inline-flex min-h-11 items-center font-semibold text-mod">Editar</summary><EditorQuestao acao={salvarQuestao.bind(null, v.id, x.id)} q={x} /></details>}</li>)}</ol>
          {ed && <details className="rounded-xl bg-fundo px-4" open={!qs.length}><summary className="flex min-h-12 items-center font-semibold text-mod">Adicionar questão</summary><EditorQuestao acao={salvarQuestao.bind(null, v.id, null)} /></details>}</> })}
        {G({ t: `Materiais (${rec.length})`, children: <><ul className="divide-y divide-linha">{rec.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2"><a href={r.url} target="_blank" rel="noreferrer" className="min-w-0 break-words font-semibold text-mod underline underline-offset-4">{r.title}{r.facilitator_only && " (só equipe)"}</a>{ed && <form action={excluirRecurso.bind(null, v.id, r.id)}><button className="grid size-11 place-items-center text-cinza hover:text-vermelho" aria-label={`Excluir ${r.title}`}><Trash2 className="size-5" /></button></form>}</li>)}</ul>
          {ed && <Form acao={salvarRecurso.bind(null, v.id)} className="grid gap-3 sm:grid-cols-2" limpar><input name="titulo" aria-label="Nome do material" placeholder="Nome do material" required className="campo" /><input name="arquivo" type="file" accept={ACEITOS} aria-label="Arquivo de até 4 MB" className="campo" /><input name="url" type="url" aria-label="Ou um link" placeholder="Ou um link: https://" className="campo sm:col-span-2" /><label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="reservado" className="size-5 accent-[var(--mod)]" />Só para a equipe</label><Enviar className="botao botao-p">Adicionar material</Enviar></Form>}</> })}
      </div>
      <aside className="space-y-5 max-lg:order-1 lg:sticky lg:top-8">
        <section className="bloco p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Versão {v.version}</h2><EstadoTag e={v.state} /></div>
          {passos[v.state].length > 0 && <Form key={v.state} acao={mudarEstado.bind(null, v.id)} className="mt-4 space-y-3">{motivo && <label className="block"><span className="rotulo">Motivo da mudança</span><textarea name="motivo" rows={2} className="campo" /></label>}{passos[v.state].map(([p, n, s]) => <Enviar key={p} name="para" value={p} className={`botao w-full ${s ? "botao-2" : ""}`}>{n}</Enviar>)}</Form>}
          {!aberta && <form action={novaVersao.bind(null, id)} className="mt-3"><button className="botao w-full">Criar nova versão</button></form>}
          <div className="mt-4 flex flex-col">{l.published_version_id && <Link href={`/aulas/${l.qr_slug}`} className="flex min-h-11 items-center gap-2 font-semibold text-mod hover:underline"><Eye className="size-5" aria-hidden />Ver aula publicada</Link>}<a href={`/api/qr/${l.qr_slug}?baixar`} className="flex min-h-11 items-center gap-2 font-semibold text-mod hover:underline"><QrCode className="size-5" aria-hidden />Baixar QR Code</a></div></section>
        <section className="bloco p-5"><h2 className="text-lg font-bold">Histórico de versões</h2><ul className="mt-1 divide-y divide-linha">{vs.map((x) => <li key={x.id} className="py-3"><Link href={`/coordenacao/aulas/${id}?versao=${x.version}`} className="flex items-center justify-between gap-2"><span className={x.id === v.id ? "font-bold" : "font-semibold text-mod"}>Versão {x.version}</span><EstadoTag e={x.state} /></Link><p className="num text-sm text-cinza">{x.published_at ? `Publicada em ${diaHora(x.published_at)}` : `Criada em ${diaHora(x.created_at)}`}{x.autor ? ` por ${x.autor}` : ""}</p>{x.change_reason && <p className="text-[0.9375rem]">{x.change_reason}</p>}</li>)}</ul></section>
      </aside></div></div>);
}
