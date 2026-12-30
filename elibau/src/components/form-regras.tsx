import { one, q } from "@/lib/db";
import { COMPONENTE, type Retorno } from "@/lib/tipos";
import { PainelConclusao, PainelPesos } from "./regras-painel";

type A = (p: Retorno, f: FormData) => Promise<Retorno>;
export async function FormPesos({ classId, acao, titulo }: { classId: string | null; acao: A; titulo: string }) {
  const p = await q<{ component: string; weight: number; class_id: string | null }>("select distinct on (component) component,weight,class_id from escola.grading_rules where subject_id is null and (class_id is null or class_id=$1) order by component,class_id nulls last", [classId]);
  return <PainelPesos titulo={titulo} acao={acao} ini={Object.fromEntries(Object.keys(COMPONENTE).map((k) => [k, Number(p.find((x) => x.component === k)?.weight ?? 0)]))} texto={classId && !p.some((x) => x.class_id) ? "Hoje a turma usa os pesos gerais. Ao salvar, passa a ter pesos próprios." : undefined} />;
}
export async function FormConclusao({ classId, acao, titulo }: { classId: string | null; acao: A; titulo: string }) {
  const r = await one<{ min_score: number; min_attendance: number | null; validated: boolean }>("select * from escola.completion_rules where subject_id is null and (class_id is null or class_id=$1) order by class_id nulls last limit 1", [classId]);
  return <PainelConclusao titulo={titulo} acao={acao} ini={{ nota: Number(r?.min_score ?? 70), freq: r?.min_attendance == null ? null : Number(r.min_attendance), validada: !!r?.validated }} />;
}
