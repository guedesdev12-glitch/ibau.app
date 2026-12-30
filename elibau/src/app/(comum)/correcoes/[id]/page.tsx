import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { corrigir } from "@/actions/facilitador";
import { Enviar, Form } from "@/components/form";
import { Gabarito } from "@/components/gabarito";
import { Titulo, Voltar } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { diaHora } from "@/lib/format";
import type { Criterio, Questao } from "@/lib/tipos";

export const metadata: Metadata = { title: "Corrigir" };
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirPapel("facilitador", "coordenacao");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const t = await one<{ name: string; title: string; kind: string; body: string | null; file_url: string | null; submitted_at: Date; number: number; answers: { respostas: Record<string, unknown>; acertos: Record<string, boolean | null> } | null; lesson_version_id: string; rubric: Criterio[] | null; task_title: string | null; task_instructions: string | null; score: number | null; feedback: string | null }>(
    `select u.name,v.title,a.kind,t.*,a.rubric,v.task_title,v.task_instructions from escola.attempts t join escola.activities a on a.id=t.activity_id join escola.lessons l on l.id=a.lesson_id join escola.lesson_versions v on v.id=t.lesson_version_id join escola.users u on u.id=t.student_id
     where t.id=$1 and t.invalidated_reason is null and ($3 or exists(select 1 from escola.class_facilitators f where f.class_id=t.class_id and f.subject_id=l.subject_id and f.user_id=$2))`, [id, u.id, u.roles.includes("coordenacao")]);
  if (!t) notFound();
  const qs = t.kind === "questionario" ? await q<Questao>("select * from escola.questions where lesson_version_id=$1 order by position", [t.lesson_version_id]) : [];
  const nota = (n: string, r: string) => <label key={n} className="grid grid-cols-[1fr_6.5rem] items-center gap-4"><span className="font-semibold">{r}</span><input name={n} inputMode="decimal" placeholder="0 a 100" className="campo num text-center" /></label>;
  return (<div className="max-w-3xl"><Voltar href="/correcoes">Correções</Voltar><Titulo texto={`${t.kind === "questionario" ? "Questões" : t.task_title ?? "Prática"} de "${t.title}". Envio ${t.number}, em ${diaHora(t.submitted_at)}.`}>{t.name}</Titulo>
    <section className="bloco p-5 sm:p-7">{t.kind === "questionario" ? <Gabarito equipe questoes={qs} respostas={t.answers?.respostas ?? {}} acertos={t.answers?.acertos ?? {}} mostra /> : <>{t.task_instructions && <details className="mb-4"><summary className="flex min-h-11 items-center font-semibold text-azul">Ver o que foi pedido</summary><p className="whitespace-pre-line text-cinza">{t.task_instructions}</p></details>}<p className="whitespace-pre-line break-words text-lg leading-relaxed">{t.body}</p>{t.file_url && <a href={t.file_url} target="_blank" rel="noreferrer nofollow" className="mt-3 inline-flex items-center gap-1.5 break-all font-semibold text-azul underline">{t.file_url.startsWith("/api/") ? "Abrir o arquivo enviado" : t.file_url}<ExternalLink className="size-4 shrink-0" aria-hidden /></a>}</>}</section>
    <section className="bloco mt-5 p-5 sm:p-7"><h2 className="text-2xl font-bold">Sua devolutiva</h2><Form acao={corrigir.bind(null, id)} className="mt-4 space-y-4">
      {t.kind === "questionario" ? qs.filter((x) => x.kind === "discursiva").map((x) => nota(`q_${x.id}`, x.prompt)) : t.rubric?.length ? t.rubric.map((c, i) => nota(`r_${i}`, `${c.nome} (peso ${c.peso})`)) : nota("nota", "Nota")}
      <label className="block"><span className="rotulo">Comentário para o aluno</span><textarea name="feedback" rows={5} className="campo" placeholder="O que ficou bom e qual é o próximo passo" /></label>
      <div className="flex flex-wrap gap-3"><Enviar name="acao" value="avaliar">Enviar nota e comentário</Enviar><Enviar name="acao" value="devolver" className="botao botao-2">Devolver para refazer</Enviar></div></Form></section></div>);
}
