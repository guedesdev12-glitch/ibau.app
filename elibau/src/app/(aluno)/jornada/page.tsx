import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronRight } from "lucide-react";
import { Anel } from "@/components/anel";
import { FotoModulo } from "@/components/capa";
import { Status, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { dia, diaLongo, num, plural, primeiro } from "@/lib/format";
import { aulasDaTurma, disciplinas, matricula, type Aula } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Minha jornada" };
const passo = (a: Aula) => a.video === "falta" ? (a.pct > 0 ? "Continuar a videoaula" : "Assistir à videoaula") : a.quiz === "falta" || a.quiz === "refazer" ? "Responder as questões" : a.tarefa === "falta" || a.tarefa === "refazer" ? "Enviar a prática" : "Rever a aula";

export default async function P() {
  const u = await exigirPapel("aluno");
  const m = await matricula(u.id);
  if (!m) return <Vazio titulo={`Olá, ${primeiro(u.name)}`}>Você ainda não está em uma turma. Assim que a coordenação fizer sua matrícula, suas aulas aparecem aqui.</Vazio>;
  const [aulas, discs, encontros, notas] = await Promise.all([
    aulasDaTurma(m.class_id, u.id), disciplinas(),
    q<{ id: string; held_on: string; aulas: string }>(`select e.id,e.held_on,string_agg(v.title,' e ' order by el.slot) aulas from escola.encounters e join escola.encounter_lessons el on el.encounter_id=e.id join escola.lessons l on l.id=el.lesson_id
      join lateral (select title from escola.lesson_versions x where x.lesson_id=l.id order by (x.id=l.published_version_id) desc nulls last, version desc limit 1) v on true where e.class_id=$1 and e.held_on >= (now() at time zone 'America/Sao_Paulo')::date group by e.id order by e.held_on limit 3`, [m.class_id]),
    q<{ id: string; titulo: string; score: number | null; feedback: string | null; graded_at: Date; slug: string; devolvida: boolean; tipo: string }>(`select t.id,v.title titulo,t.score,t.feedback,coalesce(t.graded_at,t.submitted_at) graded_at,l.qr_slug slug,(t.invalidated_reason is not null) devolvida,case a.kind when 'questionario' then 'Questões' else 'Prática' end tipo
      from escola.attempts t join escola.activities a on a.id=t.activity_id join escola.lessons l on l.id=a.lesson_id join escola.lesson_versions v on v.id=t.lesson_version_id where t.student_id=$1 and t.class_id=$2 and (t.score is not null or t.invalidated_reason is not null) order by 5 desc limit 4`, [u.id, m.class_id]),
  ]);
  const aberta = (a: Aula) => a.status !== "concluida" && a.status !== "em_correcao";
  // O modulo em que a turma esta vem primeiro; o que ficou para tras continua disponivel.
  const doMod = (a: Aula) => Math.ceil(a.subject_id / 2) === m.module_id, ordem = [...aulas.filter(doMod), ...aulas.filter((a) => !doMod(a))];
  const prox = ordem.find((a) => aberta(a) && (a.video === "falta" || a.podeQuiz || a.podeTarefa)) ?? ordem.find(aberta);
  const disc = discs.find((d) => d.id === (prox?.subject_id ?? aulas.at(-1)?.subject_id ?? m.module_id * 2 - 1))!;
  const daDisc = aulas.filter((a) => a.subject_id === disc.id);
  const feitas = daDisc.filter((a) => a.status === "concluida").length;
  const pend = aulas.filter((a) => a !== prox && (a.status === "vencida" || a.status === "pendente"));
  return (
    <>
      <p className="mb-4 text-lg text-cinza"><strong className="font-semibold text-tinta">Olá, {primeiro(u.name)}.</strong> {m.name}</p>
      <section className={`${corModulo(disc.module_id)} sobre-cor entra relative grid items-center gap-x-10 gap-y-7 overflow-hidden rounded-bloco bg-mod-fundo p-6 text-white sm:p-10 md:grid-cols-[1fr_auto]`}>
        <FotoModulo modulo={disc.module_id} />
        <Anel claro className="mx-auto size-48 sm:size-56 md:order-2 md:size-64" rotulo={`${feitas} de 12 aulas concluídas em ${disc.title}`} aulas={Array.from({ length: 12 }, (_, i) => daDisc.find((a) => a.position === i + 1)?.status ?? null)}>
          <span className="num font-display text-6xl font-extrabold leading-none md:text-7xl">{feitas}</span><span className="mt-1 font-medium">de 12 aulas</span>
        </Anel>
        <div className="relative">
          <p className="font-semibold text-white/85">{disc.modulo}, {disc.title}</p>
          {prox ? (<>
            <h1 className="mt-2 text-[2.125rem] font-extrabold leading-[1.06] sm:text-5xl">{prox.title}</h1>
            <p className="mt-3 text-lg text-white/90">Aula {prox.position}. {prox.feitas} de {plural(prox.total, "etapa feita", "etapas feitas")}{prox.prazo ? `, ${prox.status === "vencida" ? "venceu" : "prazo"} em ${dia(prox.prazo)}` : ""}.</p>
            <Link href={`/aulas/${prox.slug}`} className="botao botao-claro mt-6 w-full px-6 text-lg sm:w-auto">{passo(prox)}<ArrowRight className="size-5" aria-hidden /></Link>
          </>) : (<>
            <h1 className="mt-2 text-[2.125rem] font-extrabold leading-[1.06] sm:text-5xl">{aulas.length ? "Tudo em dia por aqui" : "Sua turma começa em breve"}</h1>
            <p className="mt-3 text-lg text-white/90">{aulas.length ? "Você concluiu as aulas publicadas. A próxima aparece aqui assim que for liberada." : "As aulas aparecem aqui assim que forem publicadas."}</p>
            <Link href="/trilha" className="botao botao-claro mt-6">Ver a trilha</Link>
          </>)}
        </div>
      </section>

      {pend.length > 0 && <section className="mt-8"><h2 className="mb-3 text-2xl font-bold">Para colocar em dia</h2>
        <ul className="bloco divide-y divide-linha px-5">{pend.map((a) => <li key={a.lesson_id}><Link href={`/aulas/${a.slug}`} className="flex items-center gap-4 py-4 hover:text-azul"><span className="min-w-0 flex-1"><span className="block font-semibold">{a.title}</span><span className="text-cinza">{passo(a)}{a.recuperavel ? ", ainda dá para recuperar" : ""}</span></span><Status s={a.status} /><ChevronRight className="size-5 shrink-0 text-cinza" aria-hidden /></Link></li>)}</ul></section>}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section><h2 className="mb-3 text-2xl font-bold">Próximos encontros</h2>
          {encontros.length ? <ul className="bloco divide-y divide-linha px-5">{encontros.map((e) => <li key={e.id} className="flex gap-4 py-4"><CalendarDays className="mt-0.5 size-6 shrink-0 text-cinza" aria-hidden /><div><p className="font-semibold first-letter:uppercase">{diaLongo(e.held_on)}</p><p className="text-cinza">{e.aulas}</p></div></li>)}</ul>
            : <p className="bloco px-5 py-6 text-cinza">Nenhum encontro marcado por enquanto.</p>}</section>
        <section><h2 className="mb-3 text-2xl font-bold">Devolutivas recentes</h2>
          {notas.length ? <ul className="bloco divide-y divide-linha px-5">{notas.map((n) => <li key={n.id}><Link href={`/aulas/${n.slug}`} className="flex items-center gap-4 py-4"><div className="min-w-0 flex-1"><p className="font-semibold">{n.titulo}</p><p className="line-clamp-2 text-cinza">{n.feedback ?? `${n.tipo}, ${dia(n.graded_at)}`}</p></div>{n.devolvida ? <Status s="pendente" /> : <span className="num font-display text-2xl font-extrabold">{num(n.score)}</span>}</Link></li>)}</ul>
            : <p className="bloco px-5 py-6 text-cinza">Suas notas e os comentários do facilitador aparecem aqui.</p>}</section>
      </div>
    </>
  );
}
