import type { Metadata } from "next";
import Link from "next/link";
import { Anel } from "@/components/anel";
import { ChevronDown } from "lucide-react";
import { EstadoTag, Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Currículo" };
export default async function P() {
  await exigirPapel("coordenacao");
  const l = await q<{ id: string; position: number; subject_id: number; disc: string; modulo: string; module_id: number; title: string; state: string; pub: boolean; version: number }>(`select l.id,l.position,l.subject_id,s.title disc,m.title modulo,m.id module_id,v.title,v.state::text,v.version,l.published_version_id is not null pub from escola.lessons l join escola.subjects s on s.id=l.subject_id join escola.modules m on m.id=s.module_id
    join lateral (select title,state,version from escola.lesson_versions x where x.lesson_id=l.id order by version desc limit 1) v on true order by l.subject_id,l.position`);
  return (<><Titulo texto="Toda aula passa por rascunho, revisão e aprovação antes de chegar ao aluno.">Currículo</Titulo>
    <div className="space-y-4">{[1, 2, 3, 4, 5, 6].map((d) => { const a = l.filter((x) => x.subject_id === d); return (
      <details key={d} id={`d${d}`} open={d === 1} className={`${corModulo(a[0].module_id)} bloco group overflow-hidden`}><summary className="flex items-center gap-4 p-4 hover:bg-fundo sm:px-6"><Anel className="size-16 shrink-0" rotulo={`${a.filter((x) => x.pub).length} de 12 publicadas`} aulas={a.map((x) => (x.pub ? "concluida" : null))}><span className="num font-display text-lg">{d}</span></Anel><span className="flex-1"><span className="block font-semibold text-mod">{a[0].modulo}, manual {d}</span><span className="block font-display text-[1.375rem] leading-tight sm:text-2xl font-extrabold">{a[0].disc}</span></span><span className="num text-right text-cinza">{a.filter((x) => x.pub).length} de 12 publicadas</span><ChevronDown className="size-6 shrink-0 transition-transform group-open:rotate-180" aria-hidden /></summary>
        <ul className="divide-y divide-linha border-t border-linha px-5 sm:px-7">{a.map((x) => <li key={x.id}><Link href={`/coordenacao/aulas/${x.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 hover:text-mod"><span className="num w-7 font-display text-xl font-extrabold text-mod">{x.position}</span><span className="min-w-48 flex-1 font-semibold">{x.title}</span><span className="flex items-center gap-2">{x.pub && x.state !== "publicado" && <EstadoTag e="publicado" />}<EstadoTag e={x.state} />{x.version > 1 && <span className="num text-sm text-cinza">versão {x.version}</span>}</span></Link></li>)}</ul></details>); })}</div></>);
}
