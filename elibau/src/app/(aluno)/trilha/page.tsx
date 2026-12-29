import type { Metadata } from "next";
import Link from "next/link";
import { Anel } from "@/components/anel";
import { Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { aulasDaTurma, disciplinas, matricula } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Trilha" };
export default async function P() {
  const u = await exigirPapel("aluno");
  const m = await matricula(u.id);
  const [discs, aulas] = await Promise.all([disciplinas(), m ? aulasDaTurma(m.class_id, u.id) : []]);
  return (
    <>
      <Titulo texto="Três módulos, seis disciplinas e 72 aulas. Cada círculo são as 12 aulas de uma disciplina.">Sua trilha</Titulo>
      <div className="space-y-5">
        {[1, 2, 3].map((mod) => { const ds = discs.filter((d) => d.module_id === mod); return (
          <section key={mod} className={`${corModulo(mod)} sobre-cor entra overflow-hidden rounded-bloco bg-mod text-white lg:grid lg:grid-cols-[17rem_1fr]`} style={{ animationDelay: `${mod * 70}ms` }}>
            <div className="p-6 pb-2 sm:p-8 sm:pb-2 lg:pb-8"><h2 className="text-5xl font-extrabold leading-none">{ds[0].modulo}</h2><p className="mt-2 text-lg text-white/90">{ds[0].focus}</p></div>
            <div className="grid gap-px p-3 sm:grid-cols-2 sm:p-5">
              {ds.map((d) => { const a = aulas.filter((x) => x.subject_id === d.id), f = a.filter((x) => x.status === "concluida").length; return (
                <Link key={d.id} href={`/disciplinas/${d.id}`} className="flex items-center gap-5 rounded-2xl p-3 hover:bg-white/10">
                  <Anel claro className="size-24 shrink-0" rotulo={`${f} de 12 aulas concluídas`} aulas={Array.from({ length: 12 }, (_, i) => a.find((x) => x.position === i + 1)?.status ?? null)}><span className="num font-display text-2xl font-extrabold">{f}</span></Anel>
                  <span><span className="block font-display text-2xl font-bold leading-tight">{d.title}</span><span className="mt-1 block text-white/90">{a.length ? `${a.length} de 12 aulas liberadas` : "Ainda não liberada"}</span></span>
                </Link>); })}
            </div>
          </section>); })}
      </div>
    </>
  );
}
