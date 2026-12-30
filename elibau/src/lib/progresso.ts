import "server-only";
import { one, q, type Db, pool } from "./db";
import { capaDaAula } from "./capas";
import type { Nivel, StatusAula } from "./tipos";

type Bruto = {
  student_id: string; lesson_id: string; subject_id: number; position: number; slug: string; title: string; tem_video: boolean; video_seconds: number | null;
  pct: number; video_ok: Date | null; ultimo: number;
  quiz_id: string | null; quiz_abre: Date | null; quiz_prazo: Date | null; quiz_rec: Date | null; quiz_max: number | null; quiz_n: number; quiz_nota: number | null; quiz_fila: boolean; quiz_devolvida: Date | null;
  tarefa_id: string | null; tarefa_abre: Date | null; tarefa_prazo: Date | null; tarefa_rec: Date | null; tarefa_max: number | null; tarefa_n: number; tarefa_nota: number | null; tarefa_fila: boolean; tarefa_devolvida: Date | null;
};
export type Parte = "ok" | "falta" | "refazer" | "esgotada" | "correcao" | "nao_tem";
export type Aula = Bruto & { status: StatusAula; video: Parte; quiz: Parte; tarefa: Parte; prazo: Date | null; podeQuiz: boolean; podeTarefa: boolean; feitas: number; total: number; recuperavel: boolean };

const atividade = (p: string, kind: string) => `
  left join escola.activities ${p}a on ${p}a.class_id=e.class_id and ${p}a.lesson_id=l.id and ${p}a.kind='${kind}'
  left join lateral (select count(*) filter (where t.invalidated_reason is null and t.activity_id=${p}a.id)::int n, max(t.score) filter (where t.invalidated_reason is null) nota,
     coalesce(bool_or(t.invalidated_reason is null and t.score is null),false) fila,
     (array_agg(case when t.invalidated_reason is not null then t.graded_at end order by t.submitted_at desc))[1] devolvida
     from escola.attempts t join escola.activities x on x.id=t.activity_id where x.lesson_id=l.id and x.kind='${kind}' and t.student_id=e.student_id) ${p}t on true`;

export async function notaMinima(classId: string, db: Db = pool) {
  const r = await one<{ m: number }>("select min_score m from escola.completion_rules where (class_id=$1 or class_id is null) and subject_id is null order by class_id nulls last limit 1", [classId], db);
  return r?.m ?? 70;
}

/** Situacao de cada aula liberada para a turma, por aluno. O que foi feito em outra turma continua valendo. Um so calculo alimenta aluno, facilitador e relatorios. */
export async function aulasDaTurma(classId: string, studentId: string | null = null, db: Db = pool): Promise<Aula[]> {
  const [linhas, min] = await Promise.all([
    q<Bruto>(`select e.student_id, l.id lesson_id, l.subject_id, l.position, l.qr_slug slug, v.title, coalesce(v.video_ref,'')<>'' tem_video, v.video_seconds,
        coalesce(vp.watched_percent,0) pct, vp.completed_at video_ok, coalesce(vp.last_second,0) ultimo,
        qa.id quiz_id, qa.opens_at quiz_abre, qa.due_at quiz_prazo, qa.recovery_until quiz_rec, qa.max_attempts quiz_max, coalesce(qt.n,0) quiz_n, qt.nota quiz_nota, coalesce(qt.fila,false) quiz_fila, qt.devolvida quiz_devolvida,
        ta.id tarefa_id, ta.opens_at tarefa_abre, ta.due_at tarefa_prazo, ta.recovery_until tarefa_rec, ta.max_attempts tarefa_max, coalesce(tt.n,0) tarefa_n, tt.nota tarefa_nota, coalesce(tt.fila,false) tarefa_fila, tt.devolvida tarefa_devolvida
      from escola.enrollments e cross join escola.lessons l join escola.lesson_versions v on v.id=l.published_version_id
      left join escola.video_progress vp on vp.class_id=e.class_id and vp.student_id=e.student_id and vp.lesson_id=l.id
      ${atividade("q", "questionario")} ${atividade("t", "tarefa")}
      where e.class_id=$1 and e.status in ('ativa','concluida') and ($2::uuid is null or e.student_id=$2) and escola.aula_liberada(e.class_id,l.id) order by l.subject_id,l.position`, [classId, studentId], db),
    notaMinima(classId, db),
  ]);
  return linhas.map((r) => avaliar(r, min));
}

function avaliar(r: Bruto, min: number): Aula {
  const agora = Date.now();
  const parte = (id: string | null, n: number, nota: number | null, fila: boolean, max: number | null, devolvida: Date | null, exige: number): Parte =>
    !id ? "nao_tem" : nota != null && nota >= exige ? "ok" : fila ? "correcao" : devolvida ? "refazer" : n === 0 ? "falta" : max && n >= max ? "esgotada" : "refazer";
  const video: Parte = !r.tem_video ? "nao_tem" : r.video_ok ? "ok" : "falta";
  const quiz = parte(r.quiz_id, r.quiz_n, r.quiz_nota, r.quiz_fila, r.quiz_max, r.quiz_devolvida, min);
  const tarefa = parte(r.tarefa_id, r.tarefa_n, r.tarefa_nota, r.tarefa_fila, r.tarefa_max, r.tarefa_devolvida, 0);
  const partes = [video, quiz, tarefa].filter((p) => p !== "nao_tem");
  const abertas = [
    { p: quiz, prazo: r.quiz_prazo, rec: r.quiz_rec }, { p: tarefa, prazo: r.tarefa_prazo, rec: r.tarefa_rec },
    { p: video, prazo: r.quiz_prazo ?? r.tarefa_prazo, rec: r.quiz_rec ?? r.tarefa_rec },
  ].filter((x) => x.p === "falta" || x.p === "refazer" || x.p === "esgotada");
  const vencidas = abertas.filter((x) => x.prazo && +x.prazo < agora);
  const status: StatusAula = !abertas.length ? (partes.includes("correcao") ? "em_correcao" : "concluida")
    : vencidas.length ? "vencida" : abertas.some((x) => x.p !== "falta") ? "pendente"
    : r.pct > 0 || r.quiz_n > 0 || r.tarefa_n > 0 ? "em_andamento" : "nao_iniciada";
  const aberta = (abre: Date | null, prazo: Date | null, rec: Date | null, dev: Date | null) =>
    (!abre || +abre <= agora) && (!prazo || +prazo >= agora || (!!rec && +rec >= agora) || (!!dev && agora - +dev < 7 * 864e5));
  return {
    ...r, video, quiz, tarefa, status, prazo: abertas[0]?.prazo ?? null,
    recuperavel: vencidas.some((x) => x.rec && +x.rec >= agora),
    podeQuiz: (quiz === "falta" || quiz === "refazer") && video !== "falta" && aberta(r.quiz_abre, r.quiz_prazo, r.quiz_rec, r.quiz_devolvida),
    podeTarefa: (tarefa === "falta" || tarefa === "refazer") && aberta(r.tarefa_abre, r.tarefa_prazo, r.tarefa_rec, r.tarefa_devolvida),
    feitas: partes.filter((p) => p === "ok" || p === "correcao").length, total: partes.length,
  };
}

export type Limiares = { pendencias_atencao: number; pendencias_acompanhamento: number; dias_sem_acesso_atencao: number; dias_sem_acesso_prioridade: number; frequencia_minima: number; nota_minima: number };
export async function limiares(): Promise<Limiares> {
  return (await one<{ value: Limiares }>("select value from escola.settings where key='alertas'"))!.value;
}
export type Situacao = { id: string; name: string; email: string; status: string; nivel: Nivel; motivos: string[]; aulas: Aula[]; concluidas: number; pendencias: number; frequencia: number | null; media: number | null; visto: Date | null };

/** Motor de alertas: cada nivel vem com os motivos, para ser explicavel no painel. */
export async function situacaoDaTurma(classId: string, studentId: string | null = null): Promise<Situacao[]> {
  const [aulas, alunos, lim] = await Promise.all([
    aulasDaTurma(classId, studentId),
    q<{ id: string; name: string; email: string; status: string; visto: Date | null; freq: number | null }>(`select u.id,u.name,u.email,e.status,u.last_seen_at visto,
        (select 100.0*count(*) filter (where a.present)/nullif(count(*),0) from escola.attendance a where a.class_id=e.class_id and a.student_id=u.id) freq
       from escola.enrollments e join escola.users u on u.id=e.student_id where e.class_id=$1 and e.status in ('ativa','concluida') and ($2::uuid is null or u.id=$2) order by u.name`, [classId, studentId]),
    limiares(),
  ]);
  return alunos.map((a) => {
    const minhas = aulas.filter((x) => x.student_id === a.id);
    const pend = minhas.filter((x) => x.status === "vencida" || x.status === "pendente").length;
    const notas = minhas.map((x) => x.quiz_nota).filter((n): n is number => n != null);
    const media = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : null;
    const dias = a.visto ? Math.floor((Date.now() - +a.visto) / 864e5) : null;
    let nivel: Nivel = "em_dia";
    const motivos: string[] = [];
    const ordem: Nivel[] = ["em_dia", "atencao", "acompanhamento", "prioridade"];
    const sobe = (n: Nivel, m: string) => { motivos.push(m); if (ordem.indexOf(n) > ordem.indexOf(nivel)) nivel = n; };
    if (pend >= lim.pendencias_acompanhamento * 2) sobe("prioridade", `${pend} aulas com pendência`);
    else if (pend >= lim.pendencias_acompanhamento) sobe("acompanhamento", `${pend} aulas com pendência`);
    else if (pend >= lim.pendencias_atencao) sobe("atencao", pend === 1 ? "1 aula com pendência" : `${pend} aulas com pendência`);
    if (dias == null) sobe("atencao", "ainda não acessou a plataforma");
    else if (dias >= lim.dias_sem_acesso_prioridade) sobe("prioridade", `${dias} dias sem acessar`);
    else if (dias >= lim.dias_sem_acesso_atencao) sobe("atencao", `${dias} dias sem acessar`);
    if (a.freq != null && a.freq < lim.frequencia_minima) sobe("acompanhamento", `frequência de ${Math.round(a.freq)}%`);
    if (media != null && media < lim.nota_minima) sobe("acompanhamento", `média de ${Math.round(media)} nas questões`);
    if (a.status === "concluida") nivel = "concluido";
    return { id: a.id, name: a.name, email: a.email, status: a.status, nivel, motivos, aulas: minhas, concluidas: minhas.filter((x) => x.status === "concluida").length, pendencias: pend, frequencia: a.freq, media, visto: a.visto };
  });
}

/** Catalogo completo do curso, com capa, mesmo do que ainda nao foi liberado. */
export type Ficha = { id: string; subject_id: number; position: number; slug: string; title: string; segundos: number | null; capa: string };
export async function catalogo(subject: number | null = null): Promise<Ficha[]> {
  const l = await q<Omit<Ficha, "capa"> & { cover_file: string | null }>(`select l.id,l.subject_id,l.position,l.qr_slug slug,l.cover_file,v.title,case when l.published_version_id is not null then v.video_seconds end segundos from escola.lessons l
    join lateral (select title,video_seconds from escola.lesson_versions x where x.lesson_id=l.id order by (x.id=l.published_version_id) desc nulls last,version desc limit 1) v on true where $1::int is null or l.subject_id=$1 order by l.subject_id,l.position`, [subject]);
  return l.map((x) => ({ ...x, capa: capaDaAula(x) }));
}
/** Professor de cada disciplina na turma. Sao dois por modulo, um em cada disciplina. */
export async function professores(classId: string) {
  const l = await q<{ subject_id: number; nome: string }>("select f.subject_id,string_agg(u.name,' e ' order by u.name) nome from escola.class_facilitators f join escola.users u on u.id=f.user_id where f.class_id=$1 group by 1", [classId]);
  return new Map(l.map((x) => [x.subject_id, x.nome]));
}

export type Disciplina = { id: number; title: string; module_id: number; modulo: string; focus: string };
export const disciplinas = () => q<Disciplina>("select s.id,s.title,s.module_id,m.title modulo,m.focus from escola.subjects s join escola.modules m on m.id=s.module_id order by s.id");
export const matricula = (userId: string) => one<{ class_id: string; name: string; period: string | null; module_id: number }>(
  "select e.class_id,c.name,c.period,c.module_id from escola.enrollments e join escola.classes c on c.id=e.class_id where e.student_id=$1 and e.status in ('ativa','concluida') order by c.active desc, e.status, c.period desc nulls last limit 1", [userId]);
/** Cria questionario e tarefa das aulas publicadas para as turmas ativas que ainda nao os tem. */
export async function criarAtividades(db: Db) {
  await db.query(`insert into escola.activities(class_id,lesson_id,kind,title,max_attempts,show_answers)
    select c.id,l.id,'questionario','Questionário',3,'apos_envio' from escola.classes c cross join escola.lessons l where c.active and l.published_version_id is not null
      and exists(select 1 from escola.questions x where x.lesson_version_id=l.published_version_id) on conflict do nothing`);
  await db.query(`insert into escola.activities(class_id,lesson_id,kind,title,show_answers)
    select c.id,l.id,'tarefa',v.task_title,'nunca' from escola.classes c cross join escola.lessons l join escola.lesson_versions v on v.id=l.published_version_id
    where c.active and coalesce(v.task_title,'')<>'' on conflict do nothing`);
}
