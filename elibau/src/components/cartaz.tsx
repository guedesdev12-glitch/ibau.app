import Image from "next/image";
import Link from "next/link";
import { Check, Lock, Play } from "lucide-react";
import type { Aula, Ficha } from "@/lib/progresso";
import { dia, minutos } from "@/lib/format";
import { STATUS_AULA } from "@/lib/tipos";

export function Capa({ src, tamanhos, prioridade, className = "" }: { src: string; tamanhos: string; prioridade?: boolean; className?: string }) {
  return <Image src={src} alt="" fill sizes={tamanhos} priority={prioridade} unoptimized={src.startsWith("/api/")} className={`object-cover ${className}`} />;
}
/** Cartaz de uma aula na fileira. O numero grande e a marca da serie; a barra mostra o quanto foi visto. */
export function Cartaz({ f, a, atual }: { f: Ficha; a?: Aula; atual?: boolean }) {
  const feita = a?.status === "concluida";
  const quadro = (<div className={`${a ? "vivo" : ""} relative aspect-video overflow-hidden rounded-xl bg-[#131d33] ring-1 ring-white/10 ${atual ? "ring-2 ring-ouro" : ""}`}>
    <Capa src={f.capa} tamanhos="(min-width:1024px) 22rem, 75vw" className={a ? "transition-transform duration-500 group-hover:scale-[1.06]" : "opacity-65"} />
    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/10" aria-hidden />
    <span className="num absolute bottom-2 left-3.5 font-display text-[3.5rem] leading-none text-white [text-shadow:0_2px_14px_rgb(0_0_0/.5)]" aria-hidden>{f.position}</span>
    {a ? <span className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full ${feita ? "bg-[#00753a]" : "bg-black/55 transition-colors group-hover:bg-white group-hover:text-marinho"}`}>{feita ? <Check className="size-5" strokeWidth={3} aria-hidden /> : <Play className="ml-0.5 size-4 fill-current" aria-hidden />}</span>
      : <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/55"><Lock className="size-4" aria-hidden /></span>}
    {f.segundos && a ? <span className="num absolute bottom-3 right-3 rounded-md bg-black/65 px-1.5 py-0.5 text-[0.8125rem] font-semibold">{minutos(f.segundos)}</span> : null}
    {a && a.pct > 0 && !feita && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25" aria-hidden><span className="block h-full bg-ouro" style={{ width: `${a.pct}%` }} /></span>}
  </div>);
  const texto = (<div className="mt-3 min-h-14"><p className={`line-clamp-2 font-semibold leading-snug ${a ? "" : "text-white/60"}`}><span className="sr-only">Aula {f.position}: </span>{f.title}</p>
    <p className="mt-0.5 text-sm text-white/65">{!a ? "Em breve" : feita ? "Concluída" : a.status === "vencida" ? "Prazo vencido" : a.prazo ? `${STATUS_AULA[a.status]}, prazo ${dia(a.prazo)}` : STATUS_AULA[a.status]}</p></div>);
  return <li className="w-[74vw] max-w-[19rem] shrink-0 snap-start lg:w-[clamp(15rem,20vw,22rem)] lg:max-w-none">{a ? <Link href={`/aulas/${f.slug}`} className="group block rounded-xl">{quadro}{texto}</Link> : <div>{quadro}{texto}</div>}</li>;
}
