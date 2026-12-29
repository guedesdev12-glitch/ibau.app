"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirPapel, exigirTurma, podeVerTurma } from "@/lib/auth";
import { notify, one, q, tx } from "@/lib/db";
import { notaFinal } from "@/lib/correcao";
import { COMPONENTE, type Criterio, type Questao, type Retorno } from "@/lib/tipos";

const t = (f: FormData, k: string, n = 4000) => String(f.get(k) ?? "").trim().slice(0, n);
const nota = (v: string) => { const n = Number(v.replace(",", ".")); return v !== "" && Number.isFinite(n) && n >= 0 && n <= 100 ? n : null; };
const falha = (e: unknown): Retorno => ({ erro: /sem permissao/.test((e as Error).message) ? "Você não tem permissão para esta disciplina." : /duplicate|unique/.test((e as Error).message) ? "Esta aula já está em outro encontro da turma." : "Não foi possível salvar. Tente de novo." });

export async function criarEncontro(classId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirTurma(classId);
  const data = t(f, "data"), aulas = [t(f, "aula1"), t(f, "aula2")].filter(Boolean);
  if (!/^\d{4}-\d\d-\d\d$/.test(data)) return { erro: "Escolha a data do encontro." };
  if (!aulas.length) return { erro: "Escolha pelo menos uma aula." };
  if (aulas[0] === aulas[1]) return { erro: "Escolha duas aulas diferentes." };
  let id = "";
  try {
    await tx(u.id, async (db) => {
      id = (await one<{ id: string }>("insert into escola.encounters(class_id,held_on,integrating_question,bridge_phrase,closing_practices) values ($1,$2,$3,$4,$5) returning id", [classId, data, t(f, "pergunta") || null, t(f, "ponte") || null, t(f, "praticas") || null], db))!.id;
      for (let i = 0; i < aulas.length; i++) await db.query("insert into escola.encounter_lessons(encounter_id,class_id,lesson_id,slot) values ($1,$2,$3,$4)", [id, classId, aulas[i], i + 1]);
    });
  } catch (e) { return falha(e); }
  redirect(`/turmas/${classId}/encontros/${id}`);
}

export async function salvarChamada(encounterId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const e = await one<{ class_id: string; closed_at: Date | null }>("select class_id,closed_at from escola.encounters where id=$1", [encounterId]);
  if (!e) return { erro: "Encontro não encontrado." };
  const u = await exigirTurma(e.class_id);
  const alunos = await q<{ student_id: string }>("select student_id from escola.enrollments where class_id=$1 and status='ativa'", [e.class_id]);
  const marcados = alunos.filter((a) => ["p", "f"].includes(t(f, `p_${a.student_id}`)));
  const fechar = f.get("acao") === "fechar";
  if (fechar && marcados.length < alunos.length) return { erro: `Falta marcar ${alunos.length - marcados.length} aluno(s) antes de fechar.` };
  try {
    await tx(u.id, async (db) => {
      for (const a of marcados) await db.query(`insert into escola.attendance(encounter_id,class_id,student_id,present,participation,recorded_by) values ($1,$2,$3,$4,$5,$6)
        on conflict (encounter_id,student_id) do update set present=excluded.present,participation=excluded.participation,recorded_by=excluded.recorded_by,recorded_at=now()
        where (escola.attendance.present,escola.attendance.participation) is distinct from (excluded.present,excluded.participation)`,
        [encounterId, e.class_id, a.student_id, t(f, `p_${a.student_id}`) === "p", t(f, `o_${a.student_id}`, 300) || null, u.id]);
      if (fechar) await db.query("update escola.encounters set closed_at=now() where id=$1", [encounterId]);
      if (f.get("acao") === "reabrir") await db.query("update escola.encounters set closed_at=null where id=$1", [encounterId]);
    });
  } catch (x) { return falha(x); }
  revalidatePath(`/turmas/${e.class_id}`, "layout");
  return { ok: fechar ? "Encontro fechado." : f.get("acao") === "reabrir" ? "Encontro reaberto." : "Chamada salva." };
}

export async function corrigir(attemptId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirPapel("facilitador", "coordenacao");
  const a = await one<{ class_id: string; student_id: string; lesson_version_id: string; kind: string; rubric: Criterio[] | null; answers: { respostas: object; acertos: Record<string, boolean | null> } | null; slug: string; title: string; aberta: boolean }>(
    `select t.class_id,t.student_id,t.lesson_version_id,t.answers,ac.kind,ac.rubric,l.qr_slug slug,v.title,(t.invalidated_reason is null) aberta from escola.attempts t join escola.activities ac on ac.id=t.activity_id
     join escola.lessons l on l.id=ac.lesson_id join escola.lesson_versions v on v.id=t.lesson_version_id where t.id=$1`, [attemptId]);
  if (!a || !(await podeVerTurma(u, a.class_id))) return { erro: "Envio não encontrado." };
  if (!a.aberta) return { erro: "Este envio já foi devolvido ao aluno." };
  const feedback = t(f, "feedback");
  const devolver = f.get("acao") === "devolver";
  let valor: number | null = null, detalhe: object | null = null;
  if (devolver) {
    if (!feedback) return { erro: "Escreva o que o aluno precisa ajustar." };
  } else if (a.kind === "questionario") {
    const qs = await q<Questao>("select * from escola.questions where lesson_version_id=$1 order by position", [a.lesson_version_id]);
    const ab: Record<string, number> = {};
    for (const x of qs.filter((x) => x.kind === "discursiva")) { const n = nota(t(f, `q_${x.id}`)); if (n == null) return { erro: "Dê uma nota de 0 a 100 para cada resposta discursiva." }; ab[x.id] = n; }
    valor = notaFinal(qs, a.answers?.acertos ?? {}, ab); detalhe = { ...a.answers, abertas: ab };
  } else if (a.rubric?.length) {
    const ns = a.rubric.map((_, i) => nota(t(f, `r_${i}`)));
    if (ns.some((n) => n == null)) return { erro: "Dê uma nota de 0 a 100 para cada critério." };
    const peso = a.rubric.reduce((s, c) => s + c.peso, 0) || 1;
    valor = Math.round(a.rubric.reduce((s, c, i) => s + ns[i]! * c.peso, 0) / peso * 100) / 100; detalhe = { rubrica: ns };
  } else {
    valor = nota(t(f, "nota"));
    if (valor == null) return { erro: "Informe uma nota de 0 a 100." };
  }
  try {
    await tx(u.id, async (db) => {
      await db.query("update escola.attempts set score=$2,feedback=$3,graded_by=$4,graded_at=now(),answers=coalesce($5,answers),invalidated_reason=$6 where id=$1",
        [attemptId, valor, feedback || null, u.id, detalhe ? JSON.stringify(detalhe) : null, devolver ? "Devolvida para refazer" : null]);
      await notify(db, [a.student_id], devolver ? "Uma atividade voltou para você ajustar" : "Você recebeu uma devolutiva", a.title, `/aulas/${a.slug}`);
    });
  } catch (e) { return falha(e); }
  revalidatePath("/", "layout");
  redirect("/correcoes?feito=1");
}

export async function registrarIntervencao(classId: string, studentId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirTurma(classId);
  const nt = t(f, "nota");
  if (nt.length < 5) return { erro: "Descreva o que foi combinado com o aluno." };
  try { await tx(u.id, (db) => db.query("insert into escola.interventions(class_id,student_id,author_id,note) values ($1,$2,$3,$4)", [classId, studentId, u.id, nt])); } catch (e) { return falha(e); }
  revalidatePath(`/turmas/${classId}/alunos/${studentId}`);
  return { ok: "Acompanhamento registrado." };
}

export async function lancarNota(classId: string, studentId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirTurma(classId);
  const comp = t(f, "componente"), n = nota(t(f, "nota")), just = t(f, "justificativa", 1000), disc = Number(t(f, "disciplina"));
  if (!(comp in COMPONENTE) || !Number.isInteger(disc)) return { erro: "Escolha a disciplina e o componente." };
  if (n == null) return { erro: "Informe uma nota de 0 a 100." };
  if (!just) return { erro: "A justificativa é obrigatória." };
  try {
    await tx(u.id, async (db) => {
      await db.query("insert into escola.manual_grades(class_id,student_id,subject_id,component,score,justification,author_id) values ($1,$2,$3,$4,$5,$6,$7)", [classId, studentId, disc, comp, n, just, u.id]);
      await notify(db, [studentId], "Uma nota sua foi lançada", COMPONENTE[comp], "/notas");
    });
  } catch (e) { return falha(e); }
  revalidatePath(`/turmas/${classId}/alunos/${studentId}`);
  return { ok: "Nota lançada com seu nome e a justificativa." };
}

export async function pedirReabertura(classId: string, studentId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirTurma(classId);
  const motivo = t(f, "motivo", 500), aula = t(f, "aula", 300);
  if (!motivo) return { erro: "Explique o motivo do pedido." };
  const [s, c] = await Promise.all([one<{ name: string }>("select u.name from escola.users u join escola.enrollments e on e.student_id=u.id where u.id=$1 and e.class_id=$2", [studentId, classId]),
    q<{ user_id: string }>("select user_id from escola.user_roles where role='coordenacao'")]);
  if (!s) return { erro: "Aluno não encontrado nesta turma." };
  await tx(u.id, (db) => notify(db, c.map((x) => x.user_id), `${u.name} pediu reabertura para ${s.name}`, `${aula}: ${motivo}`, `/coordenacao/turmas/${classId}`));
  return { ok: "Pedido enviado à coordenação." };
}
