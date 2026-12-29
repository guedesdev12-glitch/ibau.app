import { q, one } from "@/lib/db";
import { num } from "@/lib/format";
import { COMPONENTE } from "@/lib/tipos";

export async function NotasDisciplina({ classId, studentId, subject, titulo }: { classId: string; studentId: string; subject: number; titulo: string }) {
  const [c, r, man] = await Promise.all([
    q<{ componente: string; peso: number; nota: number | null; origem: string }>("select * from escola.componentes_disciplina($1,$2,$3)", [classId, studentId, subject]),
    one<{ nota: number | null; completo: boolean; situacao: string; regra_validada: boolean }>("select * from escola.resultado_disciplina($1,$2,$3)", [classId, studentId, subject]),
    q<{ component: string; justification: string; autor: string; created_at: Date }>("select distinct on (m.component) m.component,m.justification,u.name autor,m.created_at from escola.manual_grades m join escola.users u on u.id=m.author_id where m.class_id=$1 and m.student_id=$2 and m.subject_id=$3 order by m.component,m.created_at desc", [classId, studentId, subject]),
  ]);
  const ordem = Object.keys(COMPONENTE);
  c.sort((a, b) => ordem.indexOf(a.componente) - ordem.indexOf(b.componente));
  const avaliado = c.filter((x) => x.nota != null), peso = avaliado.reduce((s, x) => s + x.peso, 0);
  const parcial = peso ? avaliado.reduce((s, x) => s + x.nota! * x.peso, 0) / peso : null;
  return (
    <section className="bloco p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-bold">{titulo}</h2>
        <p className="sm:text-right"><span className="num font-display text-4xl font-extrabold leading-none">{num(r?.completo ? r.nota : parcial)}</span><span className="block text-[0.9375rem] text-cinza">{r?.completo ? (r.situacao === "aprovado" ? "Aprovado" : "Abaixo do mínimo") : peso ? `parcial, com ${num(peso)}% avaliado` : "sem notas ainda"}</span></p></div>
      <ul className="mt-5">{c.map((x) => { const j = man.find((y) => y.component === x.componente); return (
        <li key={x.componente} className="linha grid grid-cols-[1fr_auto_3.25rem] items-center gap-x-4 py-3"><span className="font-semibold">{COMPONENTE[x.componente]}</span><span className="num text-[0.9375rem] text-cinza">vale {num(x.peso)}%</span><span className="num text-right font-display text-xl font-bold">{num(x.nota)}</span>
          {x.nota != null && <span className="col-span-3 mt-2 h-1.5 overflow-hidden rounded-full bg-[#e3e7ec]" aria-hidden><span className="block h-full rounded-full bg-mod" style={{ width: `${x.nota}%` }} /></span>}
          {j && <span className="col-span-3 mt-2 text-[0.9375rem] text-cinza">Lançada por {j.autor}: {j.justification}</span>}</li>); })}</ul>
      {!r?.regra_validada && <p className="linha pt-3 text-[0.9375rem] text-cinza">Pesos provisórios, até a publicação do regulamento acadêmico.</p>}
    </section>
  );
}
