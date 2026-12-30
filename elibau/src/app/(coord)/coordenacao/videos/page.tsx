import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, CircleCheck, CircleDashed } from "lucide-react";
import { Abas } from "@/components/abas";
import { Capa } from "@/components/cartaz";
import { EditorVideo } from "@/components/editor-video";
import { Barra, EstadoTag, Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { capaDaAula } from "@/lib/capas";
import { q } from "@/lib/db";
import { minutos } from "@/lib/format";
import { disciplinas } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Videoaulas" };
export default async function P({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await exigirPapel("coordenacao");
  const n = Number((await searchParams).d), atual = n >= 1 && n <= 6 ? n : 1;
  const [ds, todas] = await Promise.all([disciplinas(), q<{ id: string; subject_id: number; position: number; cover_file: string | null; title: string; state: string; provedor: string | null; refv: string | null; segundos: number | null; no_ar: boolean }>(`select l.id,l.subject_id,l.position,l.cover_file,v.title,v.state::text,v.video_provider provedor,nullif(v.video_ref,'') refv,v.video_seconds segundos,coalesce(p.video_ref,'')<>'' no_ar
    from escola.lessons l join lateral (select * from escola.lesson_versions x where x.lesson_id=l.id order by version desc limit 1) v on true left join escola.lesson_versions p on p.id=l.published_version_id order by l.subject_id,l.position`)]);
  const com = todas.filter((x) => x.refv).length, d = ds.find((x) => x.id === atual)!, aulas = todas.filter((x) => x.subject_id === atual);
  return (<div className={corModulo(d.module_id)}>
    <Titulo texto="Envie o vídeo no YouTube como Não listado, copie o link e cole aqui. A duração aparece sozinha.">Videoaulas</Titulo>
    <div className="bloco mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 p-5"><p className="text-lg"><strong className="num font-display text-2xl">{com}</strong> de 72 aulas com vídeo</p><div className="min-w-48 flex-1"><Barra v={(com / 72) * 100} rotulo="Aulas com vídeo" /></div></div>
    <Abas atual={String(atual)} itens={ds.map((x) => ({ id: String(x.id), href: `/coordenacao/videos?d=${x.id}`, nome: x.title, n: todas.filter((y) => y.subject_id === x.id && y.refv).length }))} />
    <ul className="space-y-3">{aulas.map((a) => { const capa = capaDaAula(a); return (<li key={a.id}><details name="aula" className="bloco group px-3 sm:px-5"><summary className="flex items-center gap-4 py-3">
      <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-marinho sm:w-40"><Capa src={capa} tamanhos="10rem" /><span className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" /><span className="num absolute bottom-0.5 left-2 font-display text-3xl text-white">{a.position}</span></span>
      <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{a.title}</span><span className={`mt-1 flex items-center gap-1.5 text-[0.9375rem] ${a.refv ? "text-[#00542a]" : "text-cinza"}`}>{a.refv ? <><CircleCheck className="size-4 shrink-0" aria-hidden />Vídeo de {minutos(a.segundos)}{a.no_ar ? "" : ", ainda não publicado"}</> : <><CircleDashed className="size-4 shrink-0" aria-hidden />Sem vídeo</>}</span></span>
      <span className="max-sm:hidden"><EstadoTag e={a.state} /></span><ChevronDown className="size-5 shrink-0 text-cinza transition-transform group-open:rotate-180" aria-hidden /></summary>
      <div className="linha pt-4"><EditorVideo aula={a.id} titulo={a.title} refv={a.provedor === "youtube" ? a.refv : null} segundos={a.segundos} capa={capa} propria={!!a.cover_file} /><p className="pb-5"><Link href={`/coordenacao/aulas/${a.id}`} className="inline-flex min-h-11 items-center font-semibold text-azul underline underline-offset-4">Abrir a aula para completar o conteúdo e publicar</Link></p></div>
    </details></li>); })}</ul>
  </div>);
}
