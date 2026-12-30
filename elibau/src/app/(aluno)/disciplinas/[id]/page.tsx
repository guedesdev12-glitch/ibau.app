import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Lock, Play } from "lucide-react";
import { Anel } from "@/components/anel";
import { Capa } from "@/components/cartaz";
import { Status } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { dia, minutos } from "@/lib/format";
import { aulasDaTurma, catalogo, disciplinas, matricula, professores } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const u = await exigirPapel("aluno");
  const id = Number((await params).id);
  const d = (await disciplinas()).find((x) => x.id === id);
  if (!d) notFound();
  const m = await matricula(u.id);
  const [todas, minhas, profs] = await Promise.all([catalogo(id), m ? aulasDaTurma(m.class_id, u.id) : [], m ? professores(m.class_id) : new Map<number, string>()]);
  const st = (l: string) => minhas.find((a) => a.lesson_id === l);
  const f = todas.filter((l) => st(l.id)?.status === "concluida").length;
  const prox = todas.find((l) => { const s = st(l.id)?.status; return s && s !== "concluida" && s !== "em_correcao"; });
  return (
    <div className={`${corModulo(d.module_id)} cinema inteira noite sobre-cor pb-8`}>
      <header className="relative overflow-hidden"><Capa src={(prox ?? todas[0]).capa} tamanhos="100vw" prioridade className="opacity-60" /><span className="absolute inset-0 bg-gradient-to-t from-[#070d1a] via-[#070d1a]/70 to-[#070d1a]/40" aria-hidden />
        <div className="relative px-4 pb-10 pt-5 sm:px-6 lg:px-10 2xl:px-14"><Link href="/trilha" className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-white/85 hover:text-white"><ArrowLeft className="size-5" aria-hidden />Trilha</Link>
          <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-6 sm:mt-14"><Anel claro className="size-32 shrink-0 sm:size-44" rotulo={`${f} de 12 aulas concluídas`} aulas={todas.map((l) => st(l.id)?.status ?? null)}><span className="num font-display text-4xl sm:text-5xl">{f}</span><span className="text-sm">de 12</span></Anel>
            <div className="min-w-0 max-w-2xl flex-1 basis-72"><p className="font-semibold text-white/85">{d.modulo}</p><h1 className="text-[2.5rem] leading-[1.03] sm:text-6xl">{d.title}</h1>{profs.get(id) && <p className="mt-3 text-lg text-white/85">Com {profs.get(id)}</p>}
              {prox && <Link href={`/aulas/${prox.slug}`} className="botao botao-claro mt-6 px-6 text-lg"><Play className="size-5 fill-current" aria-hidden />{st(prox.id)!.pct > 0 ? "Continuar" : "Assistir"} a aula {prox.position}</Link>}</div></div></div></header>
      <ol className="grid gap-x-10 px-4 sm:px-6 lg:px-10 xl:grid-cols-2 2xl:px-14">
        {todas.map((l) => { const a = st(l.id), feita = a?.status === "concluida"; const c = (<>
          <span className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-[#131d33] sm:w-48"><Capa src={l.capa} tamanhos="12rem" className={a ? "transition-transform duration-500 group-hover:scale-[1.06]" : "opacity-65"} /><span className="absolute inset-0 bg-black/20" /><span className="absolute inset-0 grid place-items-center"><span className={`grid size-10 place-items-center rounded-full ${feita ? "bg-[#00753a]" : "bg-black/55"}`}>{feita ? <Check className="size-5" strokeWidth={3} aria-hidden /> : a ? <Play className="ml-0.5 size-4 fill-current" aria-hidden /> : <Lock className="size-4" aria-hidden />}</span></span>{a && a.pct > 0 && !feita && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25"><span className="block h-full bg-ouro" style={{ width: `${a.pct}%` }} /></span>}</span>
          <span className="min-w-0 flex-1"><span className="text-sm text-white/65">Aula {l.position}, {Math.ceil(l.position / 2)}ª noite{a && l.segundos ? `, ${minutos(l.segundos)}` : ""}</span><span className={`block text-lg font-semibold leading-snug ${a ? "" : "text-white/60"}`}>{l.title}</span>{a ? <span className="mt-1.5 flex flex-wrap items-center gap-2"><Status s={a.status} />{a.prazo && !feita && <span className="text-sm text-white/70">Prazo {dia(a.prazo)}</span>}</span> : <span className="text-sm text-white/60">Em breve</span>}</span></>);
          return <li key={l.id} className="border-t border-white/10">{a ? <Link href={`/aulas/${l.slug}`} className="group -mx-2 flex items-center gap-4 rounded-xl px-2 py-4 hover:bg-white/[.06] sm:gap-5">{c}</Link> : <div className="flex items-center gap-4 py-4 sm:gap-5">{c}</div>}</li>; })}
      </ol>
    </div>
  );
}
