import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ExternalLink, Lock, Play } from "lucide-react";
import { enviarQuestionario, enviarTarefa } from "@/actions/aluno";
import { Capa } from "@/components/cartaz";
import { Enviar, Form } from "@/components/form";
import { Gabarito, textoResposta } from "@/components/gabarito";
import { Questionario } from "@/components/questionario";
import { Status } from "@/components/ui";
import { Video } from "@/components/video";
import { ACEITOS } from "@/lib/arquivos";
import { exigirUsuario } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { dia, diaHora, minutos, num } from "@/lib/format";
import { aulasDaTurma, catalogo, matricula, professores, type Parte } from "@/lib/progresso";
import { corModulo, TIPO_QUESTAO, type Questao } from "@/lib/tipos";

export const metadata: Metadata = { title: "Aula" };
type V = { id: string; title: string; great_truth: string | null; objective: string | null; bible_texts: string | null; summary: string | null; guidance: string | null; video_provider: string; video_ref: string | null; video_seconds: number | null; transcript: string | null; min_watch_percent: number; task_title: string | null; task_instructions: string | null };
type T = { id: string; kind: string; number: number; submitted_at: Date; score: number | null; feedback: string | null; answers: { respostas: Record<string, unknown>; acertos: Record<string, boolean | null>; abertas?: Record<string, number> } | null; body: string | null; file_url: string | null; invalidated_reason: string | null; lesson_version_id: string; show_answers: string; due_at: Date | null; max_attempts: number | null };

function Etapa({ n, titulo, extra, parte, bloqueada, children }: { n: number; titulo: string; extra?: string; parte: Parte; bloqueada?: string; children: React.ReactNode }) {
  const ok = parte === "ok";
  return (
    <section className="bloco p-5 sm:p-7" id={`etapa-${n}`}>
      <header className="mb-5 flex items-center gap-4"><span className={`num grid size-11 shrink-0 place-items-center rounded-full font-display text-xl font-extrabold ${ok ? "bg-mod text-white" : bloqueada ? "bg-fundo text-cinza" : "bg-mod-claro text-mod"}`}>{ok ? <Check className="size-6" strokeWidth={3} aria-label="Etapa concluída" /> : n}</span>
        <div><h2 className="text-2xl font-bold leading-tight">{titulo}</h2>{extra && <p className="text-cinza">{extra}</p>}</div></header>
      {bloqueada ? <p className="flex items-center gap-3 rounded-xl bg-fundo px-4 py-4 font-medium text-cinza"><Lock className="size-5 shrink-0" aria-hidden />{bloqueada}</p> : children}
    </section>
  );
}

export default async function P({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) notFound();
  const u = await exigirUsuario(`/aulas/${slug}`);
  const l = await one<{ id: string; subject_id: number; position: number; publicada: string | null; disciplina: string; modulo: string; module_id: number }>(
    "select l.id,l.subject_id,l.position,l.published_version_id publicada,s.title disciplina,m.title modulo,m.id module_id from escola.lessons l join escola.subjects s on s.id=l.subject_id join escola.modules m on m.id=s.module_id where l.qr_slug=$1", [slug]);
  if (!l) notFound();
  const equipe = u.roles.some((r) => r === "facilitador" || r === "coordenacao");
  const m = u.roles.includes("aluno") ? await matricula(u.id) : null;
  // A aula abre para o aluno conforme o modulo em que a turma dele esta.
  const livre = equipe || !m || !l.publicada || !!(await one("select 1 where escola.aula_liberada($1,$2)", [m.class_id, l.id]));
  if (!livre) return (
    <div className="mx-auto max-w-lg py-12 text-center"><h1 className="text-3xl">Esta aula ainda não abriu para a sua turma</h1>
      <p className="mt-3 text-lg text-cinza">{l.disciplina}, aula {l.position}. Ela abre neste mesmo endereço quando a sua turma chegar nesta parte do curso.</p><Link href="/trilha" className="botao mt-6">Ver as aulas liberadas</Link></div>);
  if (!l.publicada || (!m && !equipe)) return (
    <div className="mx-auto max-w-lg py-12 text-center"><h1 className="text-3xl font-extrabold">{l.publicada ? "Você ainda não está em uma turma" : "Esta aula ainda não está disponível"}</h1>
      <p className="mt-3 text-lg text-cinza">{l.publicada ? "Fale com a coordenação para fazer sua matrícula. O QR Code vai continuar funcionando." : `${l.disciplina}, aula ${l.position}. O QR Code do manual está certo: a aula abre neste mesmo endereço assim que for publicada.`}</p><Link href="/" className="botao mt-6">Ir para o início</Link></div>);
  const [v, questoes, recursos, guia, serie, minhas, profs] = await Promise.all([
    one<V>("select * from escola.lesson_versions where id=$1", [l.publicada]),
    q<Questao>("select * from escola.questions where lesson_version_id=$1 order by position", [l.publicada]),
    q<{ id: string; title: string; url: string; facilitator_only: boolean }>("select id,title,url,facilitator_only from escola.resources where lesson_version_id=$1 and (not facilitator_only or $2) order by title", [l.publicada, equipe]),
    equipe ? one<{ content: Record<string, string> }>("select content from escola.facilitator_guides where lesson_version_id=$1", [l.publicada]) : null,
    catalogo(l.subject_id), m ? aulasDaTurma(m.class_id, u.id) : [], m ? professores(m.class_id) : new Map<number, string>(),
  ]);
  const a = minhas.find((x) => x.lesson_id === l.id);
  const publicadas = new Set(equipe ? (await q<{ id: string }>("select id from escola.lessons where subject_id=$1 and published_version_id is not null", [l.subject_id])).map((x) => x.id) : minhas.map((x) => x.lesson_id));
  const seguinte = serie.find((x) => x.position > l.position && publicadas.has(x.id)), capa = serie.find((x) => x.id === l.id)!.capa;
  const tent = a ? await q<T>("select t.*,a.kind,a.show_answers,a.due_at,a.max_attempts from escola.attempts t join escola.activities a on a.id=t.activity_id where a.lesson_id=$1 and t.student_id=$2 order by t.submitted_at desc", [l.id, u.id]) : [];
  const tq = tent.filter((t) => t.kind === "questionario"), tt = tent.filter((t) => t.kind === "tarefa");
  const ult = tq[0], usadas = tq.filter((t) => !t.invalidated_reason).length;
  const qv = ult && ult.lesson_version_id !== v!.id ? await q<Questao>("select * from escola.questions where lesson_version_id=$1 order by position", [ult.lesson_version_id]) : questoes;
  // O gabarito so aparece quando nao ha mais tentativa em jogo.
  const mostra = !!ult && ult.score != null && (a!.quiz === "ok" || a!.quiz === "esgotada") && (ult.show_answers === "apos_envio" || (ult.show_answers === "apos_prazo" && !!ult.due_at && +ult.due_at < Date.now()));
  const previa = !a;
  const noite = Math.ceil(l.position / 2);
  return (
    <article className={`${corModulo(l.module_id)} cinema`}>
      <section className="noite sobre-cor relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[34rem] opacity-30" aria-hidden><Capa src={capa} tamanhos="100vw" className="blur-2xl" /><span className="absolute inset-0 bg-gradient-to-b from-transparent to-[#070d1a]" /></div>
        <div className="relative mx-auto max-w-[106rem] px-4 pb-8 pt-3 sm:px-6 lg:px-10 2xl:px-14">
          <Link href={a ? `/disciplinas/${l.subject_id}` : "/guias"} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-white/85 hover:text-white"><ArrowLeft className="size-5" aria-hidden />{a ? l.disciplina : "Aulas"}</Link>
          <div className="grid items-start gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="min-w-0">
              {v!.video_ref ? <div id="etapa-1"><Video aula={l.id} provedor={v!.video_provider} refv={v!.video_ref} titulo={v!.title} inicio={a?.video === "ok" ? 0 : (a?.ultimo ?? 0)} pct={a?.pct ?? 0} minimo={v!.min_watch_percent} concluido={a?.video === "ok"} registra={!!a} capa={capa}
                depois={questoes.length && a?.quiz !== "ok" ? <a href="#etapa-2" className="botao botao-claro">Responder as questões<ArrowRight className="size-5" aria-hidden /></a> : seguinte ? <Link href={`/aulas/${seguinte.slug}`} className="botao botao-claro">Próxima aula<ArrowRight className="size-5" aria-hidden /></Link> : undefined} /></div>
                : <div className="relative aspect-[21/9] overflow-hidden rounded-2xl"><Capa src={capa} tamanhos="70vw" /></div>}
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2"><p className="font-semibold text-white/80">{l.modulo}, aula {l.position}, {noite}ª noite{v!.video_seconds ? `, ${minutos(v!.video_seconds)}` : ""}</p>{a && <Status s={a.status} />}</div>
              <h1 className="mt-1.5 max-w-3xl text-[2.125rem] leading-[1.06] sm:text-5xl">{v!.title}</h1>
              {profs.get(l.subject_id) && <p className="mt-2 text-white/80">Com {profs.get(l.subject_id)}</p>}
              {v!.great_truth && <p className="mt-5 max-w-3xl border-l-4 border-mod pl-5 font-display text-xl leading-snug sm:text-2xl"><span className="mb-1 block font-sans text-sm font-semibold text-white/70">Grande verdade</span>{v!.great_truth}</p>}
              {v!.transcript && <details className="mt-4"><summary className="inline-flex min-h-11 items-center gap-2 font-semibold text-white/90">Ler a transcrição<ChevronDown className="size-4" aria-hidden /></summary><p className="mt-2 max-w-3xl whitespace-pre-line leading-relaxed text-white/85">{v!.transcript}</p></details>}
            </div>
            <nav aria-label={`Aulas de ${l.disciplina}`} className="overflow-hidden rounded-2xl bg-white/[.06] ring-1 ring-white/10"><p className="border-b border-white/10 px-4 py-3.5 font-display text-lg leading-tight">{l.disciplina}</p>
              <ol className="max-h-[19rem] overflow-y-auto p-2 [scrollbar-color:rgb(255_255_255/.25)_transparent] [scrollbar-width:thin] xl:max-h-[34rem]">{serie.map((x) => { const y = minhas.find((k) => k.lesson_id === x.id), livre = publicadas.has(x.id), esta = x.id === l.id; const c = (<><span className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-[#131d33]"><Capa src={x.capa} tamanhos="6rem" className={livre ? "" : "opacity-60"} /><span className="absolute inset-0 grid place-items-center bg-black/25">{y?.status === "concluida" ? <Check className="size-5" strokeWidth={3} aria-label="Concluída" /> : livre ? <Play className="size-4 fill-current" aria-hidden /> : <Lock className="size-4" aria-label="Em breve" />}</span></span><span className="min-w-0"><span className="block text-[0.8125rem] text-white/65">{esta ? "Você está aqui" : `Aula ${x.position}`}</span><span className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug">{x.title}</span></span></>);
                return <li key={x.id}>{livre ? <Link href={`/aulas/${x.slug}`} aria-current={esta ? "page" : undefined} className={`flex items-center gap-3 rounded-xl p-2 ${esta ? "bg-white/15" : "hover:bg-white/10"}`}>{c}</Link> : <div className="flex items-center gap-3 p-2 text-white/55">{c}</div>}</li>; })}</ol></nav>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-[106rem] px-4 pt-6 sm:px-6 lg:px-10 2xl:px-14">
      {previa && <p className="mb-5 rounded-xl bg-[#e8f0fb] px-4 py-3 font-medium text-[#083b80]">Você está vendo a aula como equipe. Nada do que fizer aqui conta como progresso.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_19rem]">
        <div className="min-w-0 space-y-5">
          {v!.guidance && <p className="bloco p-5 text-lg leading-relaxed sm:p-7">{v!.guidance}</p>}
          {questoes.length > 0 && <Etapa n={2} titulo="Responda" extra={`${questoes.length} questões${a?.quiz_max ? `, até ${a.quiz_max} tentativas` : ""}${a?.quiz_prazo ? `, prazo ${dia(a.quiz_prazo)}` : ""}`} parte={a?.quiz ?? "falta"}
            bloqueada={a && a.video === "falta" ? `Esta etapa abre quando você assistir a ${Math.round(v!.min_watch_percent)}% do vídeo.` : a && !a.quiz_id ? "O questionário ainda não foi liberado para a sua turma." : undefined}>
            {previa ? <ol className="list-decimal space-y-3 pl-5">{questoes.map((x) => <li key={x.id}><p className="font-semibold">{x.prompt}</p><p className="text-cinza">{TIPO_QUESTAO[x.kind]}{x.kind !== "discursiva" && `. Resposta: ${textoResposta(x, x.answer_key)}`}</p>{x.justification && <p className="text-cinza">{x.justification}</p>}</li>)}</ol> : (<>
              {ult && <div className="mb-6"><div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-xl bg-fundo p-4"><p className="num font-display text-4xl font-extrabold">{ult.invalidated_reason ? "–" : num(ult.score)}</p><div className="min-w-0 flex-1"><p className="font-semibold">{ult.invalidated_reason ? "Seu facilitador devolveu para você refazer" : ult.score == null ? "Aguardando a correção do facilitador" : a!.quiz === "ok" ? "Você atingiu o mínimo" : a!.quiz === "esgotada" ? "As tentativas acabaram. Fale com seu facilitador." : "Ainda não chegou ao mínimo. Reveja o vídeo e tente de novo."}</p><p className="text-cinza">Tentativa {ult.number}, em {diaHora(ult.submitted_at)}{a!.quiz_nota != null && a!.quiz_nota !== ult.score ? `. Melhor nota: ${num(a!.quiz_nota)}` : ""}</p></div></div>
                {ult.feedback && <p className="mt-3 whitespace-pre-line rounded-xl bg-mod-claro p-4"><strong className="block">Comentário do facilitador</strong>{ult.feedback}</p>}
                {ult.answers && <details className="mt-3" open={mostra && !a!.podeQuiz}><summary className="inline-flex min-h-11 items-center gap-2 font-semibold text-mod">Ver minhas respostas<ChevronDown className="size-4" aria-hidden /></summary><Gabarito questoes={qv} respostas={ult.answers.respostas} acertos={ult.answers.acertos} abertas={ult.answers.abertas} mostra={mostra} /></details>}</div>}
              {a!.podeQuiz ? <Questionario key={usadas + tq.length} id={a!.quiz_id! + u.id.slice(0, 8)} questoes={questoes.map(({ id, kind, prompt, options }) => ({ id, kind, prompt, options }))} enviar={enviarQuestionario.bind(null, l.id)} />
                : !ult && <p className="rounded-xl bg-fundo px-4 py-4 font-medium text-cinza">{a!.quiz_abre && +a!.quiz_abre > Date.now() ? `Abre em ${dia(a!.quiz_abre)}.` : "O prazo terminou. Fale com seu facilitador sobre a recuperação."}</p>}
            </>)}
          </Etapa>}
          {v!.task_title && <Etapa n={3} titulo="Pratique" extra={`${v!.task_title}${a?.tarefa_prazo ? `, prazo ${dia(a.tarefa_prazo)}` : ""}`} parte={a?.tarefa ?? "falta"} bloqueada={a && !a.tarefa_id ? "A prática ainda não foi liberada para a sua turma." : undefined}>
            {v!.task_instructions && <p className="whitespace-pre-line text-lg leading-relaxed">{v!.task_instructions}</p>}
            {tt.map((t) => <div key={t.id} className="mt-5 rounded-xl bg-fundo p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-cinza">Enviada em {diaHora(t.submitted_at)}</p>{t.invalidated_reason ? <Status s="pendente" /> : t.score == null ? <Status s="em_correcao" /> : <span className="num font-display text-2xl font-extrabold">{num(t.score)}</span>}</div>
              <p className="mt-2 whitespace-pre-line break-words">{t.body}</p>{t.file_url && <a href={t.file_url} target="_blank" rel="noreferrer nofollow" className="mt-2 inline-flex items-center gap-1.5 break-all font-semibold text-mod underline underline-offset-4">{t.file_url.startsWith("/api/") ? "Abrir o arquivo enviado" : "Abrir o link enviado"}<ExternalLink className="size-4 shrink-0" aria-hidden /></a>}
              {t.feedback && <p className="mt-3 whitespace-pre-line rounded-lg bg-white p-4"><strong className="block">Devolutiva do facilitador</strong>{t.feedback}</p>}</div>)}
            {a?.podeTarefa ? <Form acao={enviarTarefa.bind(null, l.id)} className="mt-6 space-y-4" limpar>
              <div><label className="rotulo" htmlFor="corpo">Conte como foi a sua prática</label><textarea id="corpo" name="corpo" rows={6} required className="campo" /></div>
              <div><label className="rotulo" htmlFor="arquivo">Foto, áudio ou documento de até 4 MB (opcional)</label><input id="arquivo" name="arquivo" type="file" accept={ACEITOS} className="campo" /></div>
              <div><label className="rotulo" htmlFor="link">Ou um link, se o arquivo for maior</label><input id="link" name="link" type="url" inputMode="url" placeholder="https://" className="campo" /></div>
              <Enviar className="botao w-full sm:w-auto">Enviar prática</Enviar></Form>
              : a && !tt.length && <p className="mt-5 rounded-xl bg-fundo px-4 py-4 font-medium text-cinza">O prazo terminou. Fale com seu facilitador sobre a recuperação.</p>}
          </Etapa>}
          {guia && Object.values(guia.content).some(Boolean) && <section className="rounded-bloco bg-[#fff4db] p-5 sm:p-7"><h2 className="text-2xl font-bold">Guia do facilitador</h2><p className="text-cinza">Reservado à equipe. O aluno não vê esta parte.</p>
            {[["preparacao", "Preparação"], ["roteiro", "Roteiro de 55 minutos"], ["respostas", "Respostas esperadas"], ["cuidados", "Cuidados doutrinários e pastorais"], ["conexao", "Conexão da noite"]].map(([k, n]) => guia.content[k] && <div key={k} className="mt-5"><h3 className="text-lg font-bold">{n}</h3><p className="mt-1 whitespace-pre-line leading-relaxed">{guia.content[k]}</p></div>)}</section>}
        </div>
        <aside className="space-y-5 lg:sticky lg:top-8">
          {v!.bible_texts && <section className="bloco p-5"><h2 className="flex items-center gap-2 text-lg font-bold"><BookOpen className="size-5 text-mod" aria-hidden />Textos bíblicos</h2><p className="mt-2 whitespace-pre-line leading-relaxed">{v!.bible_texts}</p></section>}
          {(v!.objective || v!.summary) && <section className="bloco p-5">{v!.objective && <><h2 className="text-lg font-bold">Objetivo</h2><p className="mt-1 leading-relaxed">{v!.objective}</p></>}{v!.summary && <><h2 className="mt-4 text-lg font-bold first:mt-0">Resumo</h2><p className="mt-1 whitespace-pre-line leading-relaxed">{v!.summary}</p></>}</section>}
          {recursos.length > 0 && <section className="bloco p-5"><h2 className="text-lg font-bold">Materiais</h2><ul className="mt-1">{recursos.map((r) => <li key={r.id}><a href={r.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 font-semibold text-mod hover:underline">{r.title}{r.facilitator_only && " (equipe)"}<ExternalLink className="size-4 shrink-0" aria-hidden /></a></li>)}</ul></section>}
        </aside>
      </div>
      </div>
    </article>
  );
}
