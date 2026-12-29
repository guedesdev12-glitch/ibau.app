import type { Metadata } from "next";
import Link from "next/link";
import { Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Aulas e guias" };
export default async function P() {
  await exigirPapel("facilitador", "coordenacao");
  const l = await q<{ slug: string; position: number; title: string; disc: string; module_id: number }>("select l.qr_slug slug,l.position,v.title,s.title disc,s.module_id from escola.lessons l join escola.lesson_versions v on v.id=l.published_version_id join escola.subjects s on s.id=l.subject_id order by l.subject_id,l.position");
  return (<div className="max-w-3xl"><Titulo texto="Abra uma aula para ver o conteúdo do aluno, o gabarito e o guia do facilitador.">Aulas publicadas</Titulo>
    {[...new Set(l.map((x) => x.disc))].map((d) => <section key={d} className={`mb-6 ${corModulo(l.find((x) => x.disc === d)!.module_id)}`}><h2 className="mb-3 text-2xl font-bold text-mod">{d}</h2><ul className="bloco divide-y divide-linha px-5">{l.filter((x) => x.disc === d).map((x) => <li key={x.slug}><Link href={`/aulas/${x.slug}`} className="flex items-center gap-4 py-4 font-semibold hover:text-mod"><span className="num grid size-10 shrink-0 place-items-center rounded-full bg-mod-claro font-display font-extrabold text-mod">{x.position}</span>{x.title}</Link></li>)}</ul></section>)}</div>);
}
