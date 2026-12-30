import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Clock, MapPin, Plus, UserRound } from "lucide-react";
import { Titulo } from "@/components/ui";
import { FotoModulo } from "@/components/capa";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { dia, hoje, plural } from "@/lib/format";

export const metadata: Metadata = { title: "Turmas" };
type T = { id: string; name: string; period: string | null; active: boolean; starts_on: string | null; schedule: string | null; place: string | null; capacity: number | null; n: number; fac: string | null; enc: number; feitos: number; proximo: string | null; signup_code: string | null };
export default async function P() {
  await exigirPapel("coordenacao");
  const t = await q<T>(`select c.*,(select count(*)::int from escola.enrollments e where e.class_id=c.id and e.status='ativa') n,(select string_agg(distinct u.name,', ') from escola.class_facilitators f join escola.users u on u.id=f.user_id where f.class_id=c.id) fac,
    (select count(*)::int from escola.encounters e where e.class_id=c.id) enc,(select count(*)::int from escola.encounters e where e.class_id=c.id and e.closed_at is not null) feitos,(select min(held_on) from escola.encounters e where e.class_id=c.id and e.closed_at is null and held_on>=$1) proximo from escola.classes c order by active desc,name`, [hoje()]);
  const so = t.length === 1;
  if (!t.length) return (<section className="sobre-cor entra relative overflow-hidden rounded-bloco bg-mod-fundo text-white"><FotoModulo modulo={2} /><div className="relative flex min-h-[26rem] flex-col justify-end p-6 sm:p-12 lg:min-h-[34rem]"><h1 className="max-w-2xl text-[2.25rem] leading-[1.05] sm:text-6xl">Crie a primeira turma</h1><p className="mt-4 max-w-xl text-lg text-white/90">Dê um nome, escolha o dia e o local. Depois você matricula os alunos, define os facilitadores e monta o calendário.</p><div className="mt-8"><Link href="/coordenacao/turmas/nova" className="botao botao-claro"><Plus className="size-5" aria-hidden />Criar turma</Link></div></div></section>);
  return (<><Titulo acao={<Link href="/coordenacao/turmas/nova" className="botao"><Plus className="size-5" aria-hidden />Nova turma</Link>}>Turmas</Titulo>
    <ul className={`grid gap-5 ${t.length > 1 ? "md:grid-cols-2" : ""} ${t.length > 2 ? "2xl:grid-cols-3" : ""}`}>{t.map((x) => <li key={x.id} className={`bloco flex flex-col p-6 ${x.active ? "" : "opacity-75"} ${so ? "lg:grid lg:grid-cols-[1.2fr_1.2fr_1fr_auto] lg:items-center lg:gap-x-10 lg:p-8" : ""}`}>
      <div className="flex items-start justify-between gap-3"><div><h2 className="text-2xl"><Link href={`/coordenacao/turmas/${x.id}`} className="hover:text-azul">{x.name}</Link></h2>{x.period && <p className="text-cinza">{x.period}</p>}</div>{!x.active ? <span className="rounded-full bg-[#e6e9ed] px-2.5 py-1 text-[0.8125rem] font-semibold">Encerrada</span> : x.signup_code && <span className="shrink-0 rounded-full bg-[#e5f4ec] px-2.5 py-1 text-[0.8125rem] font-semibold text-[#00542a]">Inscrições abertas</span>}</div>
      <dl className={`mt-4 space-y-2 ${so ? "lg:mt-0" : ""} [&_div]:flex [&_div]:items-start [&_div]:gap-2.5 [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-azul`}>
        <div><dt><Clock aria-label="Dia e horário" /></dt><dd>{x.schedule ?? <span className="text-cinza">Horário a definir</span>}</dd></div>
        <div><dt><MapPin aria-label="Local" /></dt><dd>{x.place ?? <span className="text-cinza">Local a definir</span>}</dd></div>
        <div><dt><UserRound aria-label="Facilitadores" /></dt><dd>{x.fac ?? <span className="font-semibold text-[#8f1013]">Sem facilitador</span>}</dd></div>
        <div><dt><CalendarDays aria-label="Próximo encontro" /></dt><dd>{x.proximo ? `Próximo encontro em ${dia(x.proximo)}` : <span className="text-cinza">{x.enc ? "Sem próximo encontro" : "Calendário a montar"}</span>}</dd></div></dl>
      <div className={`linha mt-5 grid grid-cols-2 gap-4 pt-4 ${so ? "lg:mt-0 lg:border-0 lg:pt-0" : ""}`}><p><span className="num font-display text-2xl">{x.n}{x.capacity ? <span className="text-base text-cinza"> / {x.capacity}</span> : null}</span><br /><span className="text-cinza">{x.capacity ? "vagas ocupadas" : x.n === 1 ? "aluno" : "alunos"}</span></p><p><span className="num font-display text-2xl">{x.feitos}<span className="text-base text-cinza"> / {x.enc}</span></span><br /><span className="text-cinza">encontros realizados</span></p></div>
      <div className={`mt-auto flex flex-wrap gap-2 pt-5 ${so ? "lg:mt-0 lg:flex-col lg:pt-0" : ""}`}><Link href={`/coordenacao/turmas/${x.id}`} className="botao botao-p" aria-label={`Administrar ${x.name}`}>Administrar</Link><Link href={`/turmas/${x.id}`} className="botao botao-2 botao-p" aria-label={`Acompanhar ${plural(x.n, "aluno", "alunos")} de ${x.name}`}>Acompanhar alunos</Link></div></li>)}</ul></>);
}
