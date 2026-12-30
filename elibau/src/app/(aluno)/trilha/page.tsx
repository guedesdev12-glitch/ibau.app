import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Play } from "lucide-react";
import { Capa, Cartaz } from "@/components/cartaz";
import { Fileira } from "@/components/fileira";
import { exigirPapel } from "@/lib/auth";
import { minutos } from "@/lib/format";
import { aulasDaTurma, catalogo, disciplinas, matricula, professores } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Trilha" };
export default async function P() {
  const u = await exigirPapel("aluno");
  const m = await matricula(u.id);
  const [discs, fichas, aulas, profs] = await Promise.all([disciplinas(), catalogo(), m ? aulasDaTurma(m.class_id, u.id) : [], m ? professores(m.class_id) : new Map<number, string>()]);
  const minha = new Map(aulas.map((a) => [a.lesson_id, a]));
  const aberta = (s: string) => s !== "concluida" && s !== "em_correcao";
  const doMod = (s: number) => Math.ceil(s / 2) === (m?.module_id ?? 1), ordem = [...aulas.filter((a) => doMod(a.subject_id)), ...aulas.filter((a) => !doMod(a.subject_id))];
  const prox = ordem.find((a) => a.status === "em_andamento") ?? ordem.find((a) => aberta(a.status)) ?? aulas.at(-1);
  const capa = fichas.find((f) => f.id === prox?.lesson_id) ?? fichas.find((f) => doMod(f.subject_id)) ?? fichas[0], disc = discs.find((d) => d.id === capa.subject_id)!;
  const feitas = aulas.filter((a) => a.status === "concluida").length;
  return (
    <div className="cinema inteira noite sobre-cor pb-8">
      <header className={`${corModulo(disc.module_id)} relative flex min-h-[30rem] items-end overflow-hidden lg:min-h-[min(36rem,68vh)]`}>
        <Capa src={capa.capa} tamanhos="100vw" prioridade />
        <span className="absolute inset-0 bg-[linear-gradient(90deg,rgb(7_13_26/.92)_0%,rgb(7_13_26/.55)_48%,transparent_85%)] max-lg:hidden" aria-hidden /><span className="absolute inset-0 bg-gradient-to-t from-[#070d1a] via-[#070d1a]/45 to-transparent" aria-hidden />
        <div className="entra relative w-full px-4 pb-10 pt-28 sm:px-6 lg:px-10 2xl:px-14"><div className="max-w-2xl">
          <p className="font-semibold text-white/85">{disc.modulo}, {disc.title}</p>
          <h1 className="mt-2 text-[2.5rem] leading-[1.03] sm:text-6xl">{prox ? prox.title : "Crer, viver e liderar"}</h1>
          <p className="mt-4 text-lg text-white/85">{prox ? <>Aula {prox.position}{prox.video_seconds ? `, ${minutos(prox.video_seconds)}` : ""}{profs.get(disc.id) ? `, com ${profs.get(disc.id)}` : ""}</> : m ? "Três módulos, seis disciplinas e 72 aulas. As primeiras aparecem aqui assim que forem liberadas." : "Você ainda não está em uma turma. As aulas abrem assim que a coordenação fizer a sua matrícula."}</p>
          {prox && <><div className="mt-6 flex flex-wrap items-center gap-3"><Link href={`/aulas/${prox.slug}`} className="botao botao-claro px-6 text-lg"><Play className="size-5 fill-current" aria-hidden />{aberta(prox.status) ? (prox.pct > 0 ? "Continuar" : "Assistir agora") : "Rever a aula"}</Link><Link href={`/disciplinas/${disc.id}`} className="botao bg-white/15 hover:bg-white/25">Ver a disciplina</Link></div>
            {prox.pct > 0 && prox.pct < 100 && <div className="mt-6 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label="Quanto do vídeo você já viu" aria-valuenow={Math.round(prox.pct)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-ouro" style={{ width: `${prox.pct}%` }} /></div>}</>}
        </div></div>
      </header>
      {[1, 2, 3].map((mod) => { const ds = discs.filter((d) => d.module_id === mod); return (
        <section key={mod} className={`${corModulo(mod)} mt-10 first-of-type:mt-6`} aria-labelledby={`m${mod}`}>
          <div className="mb-6 flex items-center gap-4 px-4 sm:px-6 lg:px-10 2xl:px-14"><span className="h-12 w-1.5 rounded-full bg-mod" aria-hidden /><div><h2 id={`m${mod}`} className="text-4xl leading-none sm:text-5xl">{ds[0].modulo}</h2><p className="mt-1.5 text-white/70">{ds[0].focus}</p></div></div>
          {ds.map((d) => { const fs = fichas.filter((f) => f.subject_id === d.id), ok = fs.filter((f) => minha.get(f.id)?.status === "concluida").length, ini = Math.max(0, fs.findIndex((f) => { const a = minha.get(f.id); return !!a && a.status !== "concluida"; })); return (
            <div key={d.id} className="mb-8"><div className="mb-3 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-10 2xl:px-14"><div className="min-w-0"><h3 className="text-2xl leading-tight">{d.title}</h3><p className="text-white/70">{profs.get(d.id) ? `Com ${profs.get(d.id)}. ` : ""}{ok} de 12 concluídas</p></div><Link href={`/disciplinas/${d.id}`} className="inline-flex min-h-11 shrink-0 items-center gap-1 font-semibold text-white/85 hover:text-white">Ver tudo<ChevronRight className="size-5" aria-hidden /></Link></div>
              <Fileira rotulo={d.title} comecar={ini}>{fs.map((f) => <Cartaz key={f.id} f={f} a={minha.get(f.id)} atual={f.id === prox?.lesson_id} />)}</Fileira></div>); })}
        </section>); })}
      {aulas.length > 0 && <p className="px-4 text-white/70 sm:px-6 lg:px-10 2xl:px-14">Você concluiu {feitas} de {aulas.length} aulas liberadas.</p>}
    </div>
  );
}
