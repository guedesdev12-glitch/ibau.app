import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lancarNota, pedirReabertura, registrarIntervencao } from "@/actions/facilitador";
import { Anel } from "@/components/anel";
import { Enviar, Form } from "@/components/form";
import { NotasDisciplina } from "@/components/notas-tabela";
import { NivelTag, Status, Voltar } from "@/components/ui";
import { exigirTurma } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { dia, diaHora, num } from "@/lib/format";
import { disciplinas, situacaoDaTurma } from "@/lib/progresso";
import { COMPONENTE, corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Ficha do aluno" };
export default async function P({ params }: { params: Promise<{ id: string; sid: string }> }) {
  const { id, sid } = await params;
  const u = await exigirTurma(id);
  if (!/^[0-9a-f-]{36}$/.test(sid)) notFound();
  const [s] = await situacaoDaTurma(id, sid);
  if (!s) notFound();
  const coord = u.roles.includes("coordenacao");
  const [t, ds, minhas, linha] = await Promise.all([one<{ name: string }>("select name from escola.classes where id=$1", [id]), disciplinas(), q<{ subject_id: number }>("select subject_id from escola.class_facilitators where class_id=$1 and user_id=$2", [id, u.id]),
    q<{ em: Date; titulo: string; detalhe: string | null }>(`select * from (
      select a.recorded_at em,case when a.present then 'Presente no encontro' else 'Faltou ao encontro' end||' de '||to_char(e.held_on,'DD/MM') titulo,a.participation detalhe from escola.attendance a join escola.encounters e on e.id=a.encounter_id where a.class_id=$1 and a.student_id=$2
      union all select vp.completed_at,'Concluiu o vídeo',v.title from escola.video_progress vp join escola.lesson_versions v on v.id=vp.lesson_version_id where vp.class_id=$1 and vp.student_id=$2 and vp.completed_at is not null
      union all select t.submitted_at,case ac.kind when 'questionario' then 'Respondeu as questões' else 'Enviou a prática' end||coalesce(', nota '||round(t.score),''),v.title||coalesce('. Devolutiva: '||t.feedback,'') from escola.attempts t join escola.activities ac on ac.id=t.activity_id join escola.lesson_versions v on v.id=t.lesson_version_id where t.class_id=$1 and t.student_id=$2
      union all select i.created_at,'Acompanhamento por '||x.name,i.note from escola.interventions i join escola.users x on x.id=i.author_id where i.class_id=$1 and i.student_id=$2
      union all select g.created_at,'Nota lançada por '||x.name||': '||round(g.score),g.justification from escola.manual_grades g join escola.users x on x.id=g.author_id where g.class_id=$1 and g.student_id=$2) z order by em desc limit 60`, [id, sid])]);
  const com = ds.filter((d) => s.aulas.some((a) => a.subject_id === d.id));
  const lanca = com.filter((d) => coord || minhas.some((m) => m.subject_id === d.id));
  return (<><Voltar href={`/turmas/${id}`}>{t!.name}</Voltar>
    <header className="bloco mb-6 flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8"><div className="flex-1"><div className="flex flex-wrap items-center gap-3"><h1 className="text-[2rem] font-extrabold leading-tight sm:text-4xl">{s.name}</h1><NivelTag n={s.nivel} /></div>
      <p className="mt-2 text-lg text-cinza">{s.motivos.length ? `Por quê: ${s.motivos.join(", ")}.` : "Acompanha normalmente as aulas e atividades."}</p><p className="mt-1 break-words text-cinza">{s.email}. {s.visto ? `Último acesso em ${diaHora(s.visto)}` : "Ainda não acessou"}</p></div>
      <dl className="grid grid-cols-3 gap-6 text-center">{[["Frequência", s.frequencia == null ? "–" : `${num(s.frequencia)}%`], ["Questões", num(s.media)], ["Pendências", s.pendencias]].map(([a, b]) => <div key={a} className="flex flex-col-reverse"><dt className="text-[0.9375rem] text-cinza">{a}</dt><dd className="num font-display text-3xl font-extrabold">{b}</dd></div>)}</dl></header>
    <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
      <div className="space-y-6">{com.map((d) => { const a = s.aulas.filter((x) => x.subject_id === d.id); return <div key={d.id} className={`space-y-6 ${corModulo(d.module_id)}`}>
        <section className="bloco p-5 sm:p-7"><div className="mb-3 flex items-center gap-4"><Anel className="size-20 shrink-0" rotulo={`${a.filter((x) => x.status === "concluida").length} de 12 aulas concluídas`} aulas={Array.from({ length: 12 }, (_, i) => a.find((x) => x.position === i + 1)?.status ?? null)} /><h2 className="text-2xl font-bold">Aulas de {d.title}</h2></div>
          <ul className="divide-y divide-linha">{a.map((x) => <li key={x.lesson_id} className="py-3.5"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{x.position}. {x.title}</p><Status s={x.status} /></div><p className="num text-[0.9375rem] text-cinza">Vídeo {num(x.pct)}%, questões {x.quiz_nota == null ? (x.quiz_fila ? "em correção" : "sem nota") : `${num(x.quiz_nota)} em ${x.quiz_n} ${x.quiz_n === 1 ? "tentativa" : "tentativas"}`}, prática {x.tarefa_nota == null ? (x.tarefa_fila ? "em correção" : x.tarefa === "refazer" ? "devolvida" : "não enviada") : num(x.tarefa_nota)}{x.prazo ? `. Prazo ${dia(x.prazo)}` : ""}</p></li>)}</ul></section>
        <NotasDisciplina classId={id} studentId={sid} subject={d.id} titulo="Composição da nota" /></div>; })}</div>
      <div className="space-y-6">
        <section className="bloco p-5 sm:p-7"><h2 className="text-2xl font-bold">Registrar acompanhamento</h2><p className="mt-1 text-cinza">Só questões pedagógicas. Assuntos pastorais sensíveis vão direto à coordenação.</p>
          <Form acao={registrarIntervencao.bind(null, id, sid)} className="mt-4 space-y-3" limpar><textarea name="nota" rows={3} required aria-label="O que foi conversado" placeholder="O que foi conversado e combinado" className="campo" /><Enviar>Registrar</Enviar></Form>
          <details className="linha mt-5 pt-2"><summary className="flex min-h-11 items-center font-semibold text-azul">Lançar nota manual</summary><Form acao={lancarNota.bind(null, id, sid)} className="space-y-3 pt-2" limpar>
            <label className="block"><span className="rotulo">Disciplina</span><select name="disciplina" className="campo">{lanca.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></label><label className="block"><span className="rotulo">Componente</span><select name="componente" className="campo" defaultValue="formativo">{Object.entries(COMPONENTE).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="block"><span className="rotulo">Nota de 0 a 100</span><input name="nota" inputMode="decimal" required className="campo" /></label><label className="block"><span className="rotulo">Justificativa</span><textarea name="justificativa" rows={2} required className="campo" /></label><Enviar>Lançar nota</Enviar></Form></details>
          {!coord && <details className="linha mt-3 pt-2"><summary className="flex min-h-11 items-center font-semibold text-azul">Pedir reabertura de prazo</summary><Form acao={pedirReabertura.bind(null, id, sid)} className="space-y-3 pt-2" limpar><label className="block"><span className="rotulo">Aula</span><select name="aula" className="campo">{s.aulas.map((a) => <option key={a.lesson_id}>{a.position}. {a.title}</option>)}</select></label><label className="block"><span className="rotulo">Motivo</span><textarea name="motivo" rows={2} required className="campo" /></label><Enviar>Enviar pedido</Enviar></Form></details>}</section>
        <section className="bloco p-5 sm:p-7"><h2 className="text-2xl font-bold">Linha do tempo</h2>{linha.length ? <ol className="mt-2 divide-y divide-linha">{linha.map((l, i) => <li key={i} className="py-3.5"><p className="font-semibold">{l.titulo}</p>{l.detalhe && <p className="break-words text-cinza">{l.detalhe}</p>}<p className="num text-sm text-cinza">{diaHora(l.em)}</p></li>)}</ol> : <p className="mt-2 text-cinza">Ainda sem registros.</p>}</section>
      </div></div></>);
}
