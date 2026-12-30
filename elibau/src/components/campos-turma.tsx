"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { EscolherProfessor } from "@/components/escolher-professor";
import { hoje } from "@/lib/format";
import { DIAS, DIAS_DE_AULA, corModulo, MODULOS } from "@/lib/tipos";
export type DadosTurma = { name: string; period: string | null; starts_on: string | null; schedule: string | null; place: string | null; capacity: number | null; weekday: number | null; starts_at: string | null; ends_at: string | null; module_id: number; release_mode?: string };
type D = { id: number; title: string; module_id: number };
const FOTOS = ["/fotos/crer.jpg", "/fotos/viver.jpg", "/fotos/liderar.jpg"];
/** A proxima data daquele dia da semana, hoje incluido. */
const proxima = (w: number) => { const d = new Date(`${hoje()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + ((w - d.getUTCDay() + 7) % 7)); return { n: d.getUTCDate(), mes: new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(d) }; };
const titulo = "mb-4 font-display text-2xl";
/** `profs` vem so na criacao: depois, os professores ficam na aba propria. */
export function CamposTurma({ t, ds = [], profs }: { t?: DadosTurma; ds?: D[]; profs?: { id: string; name: string }[] }) {
  const [mod, setMod] = useState(t?.module_id ?? 1);
  const c = (n: string, r: string, v: string | number | null | undefined, p: React.ComponentProps<"input"> = {}) => <label className="block"><span className="rotulo">{r}{!p.required && <span className="font-normal text-cinza"> (opcional)</span>}</span><input name={n} defaultValue={v ?? ""} maxLength={120} className="campo" {...p} /></label>;
  const dias = t?.weekday != null && !DIAS_DE_AULA.includes(t.weekday) ? [...DIAS_DE_AULA, t.weekday] : DIAS_DE_AULA;
  return (<div className="space-y-9">
    <fieldset className="min-w-0"><legend className={titulo}>Dia da turma</legend><div className="isolate grid max-w-md grid-cols-2 gap-5 px-1 pb-3">{dias.map((d) => { const p = proxima(d); return <label key={d} className="folhinha"><input type="radio" name="semana" value={d} required defaultChecked={t?.weekday === d} aria-label={DIAS[d]} className="sr-only" />
      <span className="folha"><span className="grao">{DIAS[d]}</span><span className="num block pt-2 font-display text-[5rem] leading-none tracking-tight" suppressHydrationWarning>{p.n}</span><span className="block pb-4 pt-1" suppressHydrationWarning>de {p.mes}</span></span></label>; })}</div><p className="mt-3 text-[0.9375rem] text-cinza">A folha mostra a próxima data de cada dia.</p></fieldset>
    <fieldset className="min-w-0"><legend className={titulo}>{t ? "Módulo atual" : "Módulo"}</legend><div className="cartazes">{MODULOS.map((m, i) => { const n = i + 1, on = mod === n; return <label key={m} className={corModulo(n)}><input type="radio" name="modulo" value={n} checked={on} onChange={() => setMod(n)} aria-label={m} className="sr-only" /><Image src={FOTOS[i]} alt="" fill sizes="(min-width:1280px) 34rem, 70vw" className="-z-20 object-cover" /><span className="veu-cartaz" aria-hidden />
      {on ? <span className="entra absolute inset-x-4 bottom-4"><span className="block font-display text-[length:min(4rem,21cqw)] leading-none">{m}</span>{ds.filter((d) => d.module_id === n).map((d) => <span key={d.id} className="mt-1.5 block font-medium leading-tight">{d.title}</span>)}</span> : <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rotate-180 font-display text-[1.625rem] leading-none [writing-mode:vertical-rl]">{m}</span>}</label>; })}</div></fieldset>
    {profs && <div className={corModulo(mod)}><h2 className={titulo}>Quem ensina</h2>{profs.length ? <div className="space-y-3">{ds.filter((d) => d.module_id === mod).map((d) => <EscolherProfessor key={d.id} campo={`prof${d.id}`} disciplina={d.title} profs={profs} aberta />)}</div> : <p className="text-cinza">Nenhum professor cadastrado ainda. Você pode criar a turma agora e escolher depois, ou <Link href="/coordenacao/pessoas" className="font-semibold text-azul underline underline-offset-4">cadastrar o primeiro professor</Link>.</p>}</div>}
    <div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2">{c("nome", "Nome da turma", t?.name, { required: true, minLength: 3, placeholder: "Terça, sala 2" })}</div>
      {c("comeca", "Começa às", t?.starts_at?.slice(0, 5), { type: "time" })}{c("termina", "Termina às", t?.ends_at?.slice(0, 5), { type: "time" })}
      {c("inicio", "Data de início", t?.starts_on, { type: "date" })}{c("periodo", "Período", t?.period, { placeholder: "1º semestre de 2027" })}
      {c("local", "Local", t?.place, { placeholder: "Sala 2" })}{c("vagas", "Vagas", t?.capacity, { inputMode: "numeric", placeholder: "Sem limite" })}</div>
    <fieldset><legend className="mb-2 font-display text-2xl">Quando as aulas abrem para os alunos</legend><div className="opcoes">{[["modulo", "Todas do módulo atual", "O aluno pode adiantar as aulas do módulo"], ["encontro", "No dia de cada encontro", "Cada aula abre na data marcada no calendário"]].map(([k, a, b]) => <label key={k}><input type="radio" name="abre" value={k} defaultChecked={(t?.release_mode ?? "modulo") === k} /><span><span className="block font-semibold">{a}</span><span className="block text-[0.9375rem] font-normal text-cinza">{b}</span></span></label>)}</div><p className="mt-2.5 text-[0.9375rem] text-cinza">Os módulos que a turma já passou continuam abertos. Os seguintes ficam fechados.</p></fieldset></div>);
}
