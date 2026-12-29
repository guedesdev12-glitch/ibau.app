import "server-only";
import { q } from "./db";
import { situacaoDaTurma } from "./progresso";
import { NIVEL } from "./tipos";

/** Mesma fonte para a tela e para o CSV. Nao inclui registros pastorais nem anotacoes. */
export async function relatorioTurma(classId: string, subject: number) {
  const [s, notas] = await Promise.all([situacaoDaTurma(classId), q<{ id: string; nota: number | null; completo: boolean; situacao: string; parcial: number | null }>(
    `select e.student_id id,r.nota,r.completo,r.situacao,(select sum(c.nota*c.peso)/nullif(sum(c.peso),0) from escola.componentes_disciplina(e.class_id,e.student_id,$2) c where c.nota is not null) parcial from escola.enrollments e cross join lateral escola.resultado_disciplina(e.class_id,e.student_id,$2) r where e.class_id=$1`, [classId, subject])]);
  return s.map((a) => { const n = notas.find((x) => x.id === a.id), au = a.aulas.filter((x) => x.subject_id === subject); return { id: a.id, nome: a.name, email: a.email, situacao: NIVEL[a.nivel], nivel: a.nivel, motivos: a.motivos.join("; "), frequencia: a.frequencia, concluidas: au.filter((x) => x.status === "concluida").length, publicadas: au.length, pendencias: au.filter((x) => x.status === "vencida" || x.status === "pendente").length, questoes: a.media, nota: n?.completo ? n.nota : (n?.parcial ?? null), fechada: !!n?.completo }; });
}
export const dificuldade = (classId: string, subject: number) => q<{ position: number; aula: string; prompt: string; certas: number; total: number }>(
  `select l.position,v.title aula,x.prompt,count(*) filter (where t.answers->'acertos'->>x.id::text='true')::int certas,count(*)::int total from escola.attempts t join escola.activities a on a.id=t.activity_id and a.kind='questionario' join escola.lessons l on l.id=a.lesson_id join escola.lesson_versions v on v.id=t.lesson_version_id join escola.questions x on x.lesson_version_id=v.id and x.kind<>'discursiva'
   where t.class_id=$1 and l.subject_id=$2 and t.number=1 group by 1,2,3 having count(*)>0 order by 1.0*count(*) filter (where t.answers->'acertos'->>x.id::text='true')/count(*),l.position limit 5`, [classId, subject]);
