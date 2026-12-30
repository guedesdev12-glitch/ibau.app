"use server";
import { revalidatePath } from "next/cache";
import { conferir, guardar } from "@/lib/arquivos";
import { exigirPapel } from "@/lib/auth";
import { q, tx, notify } from "@/lib/db";
import { aulasDaTurma, matricula } from "@/lib/progresso";
import { corrigirAutomatico, type Respostas } from "@/lib/correcao";
import type { Questao, Retorno } from "@/lib/tipos";

async function contexto(lessonId: string) {
  const u = await exigirPapel("aluno");
  const m = await matricula(u.id);
  if (!m) throw new Error("Você ainda não está em uma turma.");
  const aula = (await aulasDaTurma(m.class_id, u.id)).find((a) => a.lesson_id === lessonId);
  if (!aula) throw new Error("Esta aula não está disponível.");
  return { u, m, aula };
}
const facilitadores = (classId: string, subject: number) => q<{ user_id: string }>("select user_id from escola.class_facilitators where class_id=$1 and subject_id=$2", [classId, subject]);

export async function enviarQuestionario(lessonId: string, respostas: Respostas): Promise<Retorno> {
  try {
    const { u, m, aula } = await contexto(lessonId);
    if (!aula.quiz_id || !aula.podeQuiz) return { erro: aula.video === "falta" ? "Conclua o vídeo antes de responder." : "Este questionário não está aberto para envio." };
    const fac = await facilitadores(m.class_id, aula.subject_id);
    const r = await tx(u.id, async (db) => {
      await db.query("select pg_advisory_xact_lock(hashtext($1))", [aula.quiz_id + u.id]);
      const questoes = await q<Questao>("select x.* from escola.questions x join escola.lessons l on l.published_version_id=x.lesson_version_id where l.id=$1 order by x.position", [lessonId], db);
      const [c] = await q<{ n: number; validas: number; v: string }>(`select coalesce(max(t.number),0)::int n, count(t.*) filter (where t.invalidated_reason is null)::int validas, (select published_version_id from escola.lessons where id=$3) v
        from (select 1) z left join escola.attempts t on t.activity_id=$1 and t.student_id=$2`, [aula.quiz_id, u.id, lessonId], db);
      if (aula.quiz_max && c.validas >= aula.quiz_max) return { erro: "Você já usou todas as tentativas." };
      const res = corrigirAutomatico(questoes, respostas);
      if (res.faltando) return { erro: `Falta responder a questão ${res.faltando}.` };
      await db.query(`insert into escola.attempts(activity_id,class_id,student_id,number,lesson_version_id,answers,submitted_at,score) values ($1,$2,$3,$4,$5,$6,now(),$7)`,
        [aula.quiz_id, m.class_id, u.id, c.n + 1, c.v, JSON.stringify({ respostas: res.respostas, acertos: res.acertos }), res.nota]);
      if (res.nota == null) await notify(db, fac.map((x) => x.user_id), `${u.name} enviou respostas para correção`, aula.title, "/correcoes");
      return { ok: res.nota == null ? "Respostas enviadas. As discursivas vão para o seu facilitador." : `Você fez ${Math.round(res.nota)} de 100.` };
    });
    revalidatePath("/", "layout");
    return r;
  } catch (e) {
    return { erro: (e as Error).message.startsWith("Você") || (e as Error).message.startsWith("Esta") ? (e as Error).message : "Não foi possível enviar. Tente de novo." };
  }
}

export async function enviarTarefa(lessonId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const { u, m, aula } = await contexto(lessonId);
  if (!aula.tarefa_id || !aula.podeTarefa) return { erro: "Esta tarefa não está aberta para envio." };
  const corpo = String(f.get("corpo") ?? "").trim().slice(0, 20000), link = String(f.get("link") ?? "").trim().slice(0, 1000);
  if (corpo.length < 10) return { erro: "Escreva um pouco mais sobre a sua prática." };
  if (link && !/^https:\/\/\S+$/.test(link)) return { erro: "O link precisa começar com https://" };
  const { arquivo, erro } = conferir(f.get("arquivo"));
  if (erro) return { erro };
  const fac = await facilitadores(m.class_id, aula.subject_id);
  const r = await tx(u.id, async (db): Promise<Retorno> => {
    await db.query("select pg_advisory_xact_lock(hashtext($1))", [aula.tarefa_id + u.id]);
    const [c] = await q<{ n: number; aberta: boolean }>("select coalesce(max(number),0)::int n, coalesce(bool_or(invalidated_reason is null and score is null),false) aberta from escola.attempts where activity_id=$1 and student_id=$2", [aula.tarefa_id, u.id], db);
    if (c.aberta) return { erro: "Sua tarefa já está em correção." };
    await db.query(`insert into escola.attempts(activity_id,class_id,student_id,number,lesson_version_id,body,file_url,submitted_at) select $1,$2,$3,$4,published_version_id,$5,$6,now() from escola.lessons where id=$7`,
      [aula.tarefa_id, m.class_id, u.id, c.n + 1, corpo, arquivo ? await guardar(db, arquivo, "tarefa", u.id) : link || null, lessonId]);
    await notify(db, fac.map((x) => x.user_id), `${u.name} enviou uma tarefa`, aula.title, "/correcoes");
    return { ok: "Tarefa enviada. A devolutiva do facilitador aparece aqui." };
  });
  revalidatePath("/", "layout");
  return r;
}
