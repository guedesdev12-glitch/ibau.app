/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { Imprimir } from "@/components/imprimir";
import { Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { disciplinas } from "@/lib/progresso";

export const metadata: Metadata = { title: "QR Codes" };
export default async function P({ searchParams }: { searchParams: Promise<{ disciplina?: string }> }) {
  await exigirPapel("coordenacao");
  const f = await searchParams, ds = await disciplinas(), d = ds.find((x) => x.id === Number(f.disciplina)) ?? ds[0];
  const l = await q<{ slug: string; position: number; title: string; pub: boolean }>("select l.qr_slug slug,l.position,v.title,l.published_version_id is not null pub from escola.lessons l join lateral (select title from escola.lesson_versions x where x.lesson_id=l.id order by (x.id=l.published_version_id) desc nulls last,version desc limit 1) v on true where l.subject_id=$1 order by l.position", [d.id]);
  return (<><Titulo texto="Cada código leva à página permanente da aula. Trocar o vídeo ou as questões não muda o código." acao={<Imprimir>Imprimir folha</Imprimir>}>QR Codes de {d.title}</Titulo>
    {(!process.env.APP_URL || process.env.SEED_DEMO === "1") && <p className="nao-imprime mb-5 rounded-xl bg-[#fff1d1] px-4 py-3 font-medium text-[#6f4700]">Não imprima no manual ainda: estes códigos usam o endereço de teste. Os definitivos dependem do domínio oficial.</p>}
    <form className="nao-imprime mb-6 flex max-w-md gap-3"><select name="disciplina" defaultValue={d.id} aria-label="Disciplina" className="campo">{ds.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select><button className="botao botao-2">Ver</button></form>
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">{l.map((x) => <li key={x.slug} className="bloco flex flex-col p-4"><img src={`/api/qr/${x.slug}`} alt={`QR Code da aula ${x.position}`} width={240} height={240} className="w-full" loading="lazy" /><p className="mt-2 font-semibold leading-snug">{x.position}. {x.title}</p>{!x.pub && <p className="nao-imprime text-sm text-cinza">Ainda não publicada</p>}<a href={`/api/qr/${x.slug}?baixar`} className="nao-imprime mt-auto flex min-h-11 items-center gap-2 font-semibold text-azul hover:underline"><Download className="size-4" aria-hidden />Baixar</a></li>)}</ul></>);
}
