import { one, q } from "@/lib/db";
import { COMPONENTE, type Retorno } from "@/lib/tipos";
import { Enviar, Form } from "./form";

type A = (p: Retorno, f: FormData) => Promise<Retorno>;
export async function FormPesos({ classId, acao, titulo }: { classId: string | null; acao: A; titulo: string }) {
  const p = await q<{ component: string; weight: number; class_id: string | null }>("select distinct on (component) component,weight,class_id from escola.grading_rules where subject_id is null and (class_id is null or class_id=$1) order by component,class_id nulls last", [classId]);
  return (<section className="bloco p-5 sm:p-7"><h2 className="text-2xl font-bold">{titulo}</h2><p className="mt-1 text-cinza">{classId && !p.some((x) => x.class_id) ? "Hoje a turma usa os pesos gerais. Ao salvar, passa a ter pesos próprios." : "A soma precisa dar 100%."}</p>
    <Form acao={acao as never} className="mt-4 space-y-3">{Object.entries(COMPONENTE).map(([k, n]) => <label key={k} className="grid grid-cols-[1fr_5.5rem] items-center gap-4"><span className="font-medium">{n}</span><input name={k} inputMode="decimal" defaultValue={p.find((x) => x.component === k)?.weight ?? 0} className="campo num text-center" /></label>)}<Enviar>Salvar pesos</Enviar></Form></section>);
}
export async function FormConclusao({ classId, acao, titulo }: { classId: string | null; acao: A; titulo: string }) {
  const r = await one<{ min_score: number; min_attendance: number | null; validated: boolean }>("select * from escola.completion_rules where subject_id is null and (class_id is null or class_id=$1) order by class_id nulls last limit 1", [classId]);
  return (<section className="bloco p-5 sm:p-7"><h2 className="text-2xl font-bold">{titulo}</h2><Form acao={acao as never} className="mt-4 space-y-4">
    <label className="grid grid-cols-[1fr_5.5rem] items-center gap-4"><span className="font-medium">Nota mínima</span><input name="nota" inputMode="decimal" defaultValue={r?.min_score ?? 70} className="campo num text-center" /></label>
    <label className="grid grid-cols-[1fr_5.5rem] items-center gap-4"><span className="font-medium">Frequência mínima (%)<span className="block text-[0.9375rem] font-normal text-cinza">Deixe em branco enquanto a IBAU não definir.</span></span><input name="frequencia" inputMode="decimal" defaultValue={r?.min_attendance ?? ""} className="campo num text-center" /></label>
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5"><input type="checkbox" name="validada" defaultChecked={r?.validated} className="size-5 shrink-0 accent-[#0b4da6]" />Regra validada no regulamento acadêmico</label><Enviar>Salvar regra</Enviar></Form></section>);
}
