import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, MapPin, Plus } from "lucide-react";
import { Barra, Titulo } from "@/components/ui";
import { FotoModulo } from "@/components/capa";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { dia, hoje, plural } from "@/lib/format";
import { disciplinas } from "@/lib/progresso";
import { corModulo, DIAS, hora, MODULOS } from "@/lib/tipos";

export const metadata: Metadata = { title: "Turmas" };
type T = { id: string; name: string; period: string | null; active: boolean; schedule: string | null; weekday: number | null; starts_at: string | null; ends_at: string | null; module_id: number; place: string | null; capacity: number | null; n: number; profs: Record<string, string>; marcadas: number; dadas: number; proximo: string | null; signup_code: string | null };
export default async function P() {
  await exigirPapel("coordenacao");
  const [t, ds] = await Promise.all([q<T>(`select c.*,(select count(*)::int from escola.enrollments e where e.class_id=c.id and e.status='ativa') n,
    coalesce((select jsonb_object_agg(x.s,x.nomes) from (select f.subject_id::text s,string_agg(u.name,' e ' order by u.name) nomes from escola.class_facilitators f join escola.users u on u.id=f.user_id where f.class_id=c.id group by 1) x),'{}') profs,
    m.marcadas,m.dadas,(select min(held_on) from escola.encounters e where e.class_id=c.id and e.closed_at is null and held_on>=$1) proximo from escola.classes c
    cross join lateral (select count(*)::int marcadas,count(*) filter (where e.closed_at is not null)::int dadas from escola.encounter_lessons el join escola.encounters e on e.id=el.encounter_id join escola.lessons l on l.id=el.lesson_id join escola.subjects s on s.id=l.subject_id where el.class_id=c.id and s.module_id=c.module_id) m
    order by c.starts_at nulls last,c.module_id,c.name`, [hoje()]), disciplinas()]);
  if (!t.length) return (<section className="sobre-cor entra relative overflow-hidden rounded-bloco bg-mod-fundo text-white"><FotoModulo modulo={2} /><div className="relative flex min-h-[26rem] flex-col justify-end p-6 sm:p-12 lg:min-h-[34rem]"><h1 className="max-w-2xl text-[2.25rem] leading-[1.05] sm:text-6xl">Crie a primeira turma</h1><p className="mt-4 max-w-xl text-lg text-white/90">Escolha terça ou domingo, o módulo e os dois professores. Depois você matricula os alunos e monta o calendário.</p><div className="mt-8"><Link href="/coordenacao/turmas/nova" className="botao botao-claro"><Plus className="size-5" aria-hidden />Criar turma</Link></div></div></section>);
  const grupos: [string, T[]][] = [...[2, 0, 1, 3, 4, 5, 6].map((d) => [DIAS[d], t.filter((x) => x.active && x.weekday === d)] as [string, T[]]), ["Dia a definir", t.filter((x) => x.active && x.weekday == null)], ["Encerradas", t.filter((x) => !x.active)]];
  return (<><Titulo acao={<Link href="/coordenacao/turmas/nova" className="botao"><Plus className="size-5" aria-hidden />Nova turma</Link>}>Turmas</Titulo>
    <div className="space-y-10">{grupos.filter(([, l]) => l.length).map(([nome, l]) => <section key={nome} aria-label={nome}><div className="mb-4 flex items-baseline gap-3"><h2 className="text-[1.75rem] leading-none">{nome}</h2><span className="text-lg text-cinza">{plural(l.length, "turma", "turmas")}</span></div>
      <ul className="grid gap-5 md:grid-cols-2 min-[88rem]:grid-cols-3">{l.map((x) => <li key={x.id} className={`${corModulo(x.module_id)} bloco vivo chega flex flex-col overflow-hidden ${x.active ? "" : "opacity-75"}`}>
        <Link href={`/coordenacao/turmas/${x.id}`} className="sobre-cor group relative flex min-h-36 flex-col justify-end overflow-hidden bg-mod-fundo p-5 text-white sm:px-6"><FotoModulo modulo={x.module_id} tamanhos="(min-width:1536px) 26rem, (min-width:768px) 45vw, 100vw" />
          {x.active && x.signup_code && <span className="absolute right-4 top-4 rounded-md bg-white px-2.5 py-1 text-[0.8125rem] font-semibold text-[#00542a]">Inscrições abertas</span>}
          <span className="relative font-semibold text-white/90">Módulo {MODULOS[x.module_id - 1]}</span><h3 className="relative mt-0.5 text-[1.625rem] leading-tight group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{x.name}</h3></Link>
        <div className="flex flex-1 flex-col p-5 sm:px-6">
          <p className="flex flex-wrap gap-x-5 gap-y-1.5 text-cinza [&_svg]:size-5 [&_svg]:text-mod [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5"><span><Clock aria-label="Horário" />{x.starts_at ? `${hora(x.starts_at)}${x.ends_at ? ` às ${hora(x.ends_at)}` : ""}` : x.weekday == null && x.schedule ? x.schedule : "Horário a definir"}</span>{x.place && <span><MapPin aria-label="Local" />{x.place}</span>}<span><CalendarDays aria-label="Próximo encontro" />{x.proximo ? `Próximo em ${dia(x.proximo)}` : "Sem próximo encontro"}</span></p>
          <dl className="mt-5 space-y-3 border-t border-linha pt-5">{ds.filter((d) => d.module_id === x.module_id).map((d) => <div key={d.id} className="grid grid-cols-[1fr_auto] items-baseline gap-4"><dt className="text-cinza">{d.title}</dt><dd className="text-right font-semibold">{x.profs[d.id] ?? <Link href={`/coordenacao/turmas/${x.id}?aba=professores`} className="text-[#8f1013] underline underline-offset-4">Escolher professor</Link>}</dd></div>)}</dl>
          <div className="mt-5"><div className="mb-2 flex justify-between gap-3 text-[0.9375rem]"><span className="text-cinza">{x.marcadas ? `${x.dadas} de 24 aulas do módulo dadas` : "Calendário do módulo a montar"}</span><strong className="num font-semibold">{plural(x.n, "aluno", "alunos")}{x.capacity ? ` de ${x.capacity}` : ""}</strong></div><Barra v={(x.dadas / 24) * 100} rotulo="Aulas do módulo já dadas" /></div>
          {x.dadas >= 24 && x.module_id < 3 && <Link href={`/coordenacao/turmas/${x.id}?aba=dados`} className="mt-4 flex items-center justify-between gap-3 border-t border-linha pt-4 font-semibold text-mod hover:underline hover:underline-offset-4">Módulo concluído. Passar para {MODULOS[x.module_id]}<ArrowRight className="size-5" aria-hidden /></Link>}
          <div className="mt-auto flex flex-wrap gap-2 pt-5"><Link href={`/coordenacao/turmas/${x.id}`} className="botao botao-p" aria-label={`Administrar ${x.name}`}>Administrar</Link>{x.marcadas ? <Link href={`/turmas/${x.id}`} className="botao botao-2 botao-p" aria-label={`Acompanhar alunos de ${x.name}`}>Acompanhar alunos</Link> : <Link href={`/coordenacao/turmas/${x.id}?aba=calendario`} className="botao botao-2 botao-p">Montar calendário</Link>}</div></div></li>)}</ul></section>)}</div></>);
}
