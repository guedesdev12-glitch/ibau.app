"use client";
import { useState } from "react";
import { DIAS, DIAS_DE_AULA, corModulo, MODULOS } from "@/lib/tipos";
export type DadosTurma = { name: string; period: string | null; starts_on: string | null; schedule: string | null; place: string | null; capacity: number | null; weekday: number | null; starts_at: string | null; ends_at: string | null; module_id: number; release_mode?: string };
type D = { id: number; title: string; module_id: number };
/** `profs` vem so na criacao: depois, os professores ficam na aba propria. */
export function CamposTurma({ t, ds = [], profs }: { t?: DadosTurma; ds?: D[]; profs?: { id: string; name: string }[] }) {
  const [mod, setMod] = useState(t?.module_id ?? 1);
  const c = (n: string, r: string, v: string | number | null | undefined, p: React.ComponentProps<"input"> = {}) => <label className="block"><span className="rotulo">{r}{!p.required && <span className="font-normal text-cinza"> (opcional)</span>}</span><input name={n} defaultValue={v ?? ""} maxLength={120} className="campo" {...p} /></label>;
  const dias = t?.weekday != null && !DIAS_DE_AULA.includes(t.weekday) ? [...DIAS_DE_AULA, t.weekday] : DIAS_DE_AULA;
  return (<div className="space-y-7">
    <fieldset><legend className="rotulo">Dia da turma</legend><div className="escolha">{dias.map((d) => <label key={d}><input type="radio" name="semana" value={d} required defaultChecked={t?.weekday === d} className="sr-only" />{DIAS[d]}</label>)}</div></fieldset>
    <fieldset><legend className="rotulo">{t ? "Módulo atual" : "Em qual módulo a turma está"}</legend><div className="escolha">{MODULOS.map((m, i) => <label key={m} className={corModulo(i + 1)}><input type="radio" name="modulo" value={i + 1} checked={mod === i + 1} onChange={() => setMod(i + 1)} className="sr-only" />{m}</label>)}</div></fieldset>
    {profs && <fieldset className={corModulo(mod)}><legend className="mb-4 font-display text-xl text-mod">Professores do módulo {MODULOS[mod - 1]}</legend><div className="grid w-full gap-5 sm:grid-cols-2">{ds.filter((d) => d.module_id === mod).map((d) => <label key={d.id} className="block"><span className="rotulo">{d.title}</span><select name={`prof${d.id}`} defaultValue="" className="campo"><option value="">Escolher depois</option>{profs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>)}</div></fieldset>}
    <div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2">{c("nome", "Nome da turma", t?.name, { required: true, minLength: 3, placeholder: "Terça, sala 2" })}</div>
      {c("comeca", "Começa às", t?.starts_at?.slice(0, 5), { type: "time" })}{c("termina", "Termina às", t?.ends_at?.slice(0, 5), { type: "time" })}
      {c("inicio", "Data de início", t?.starts_on, { type: "date" })}{c("periodo", "Período", t?.period, { placeholder: "1º semestre de 2027" })}
      {c("local", "Local", t?.place, { placeholder: "Sala 2" })}{c("vagas", "Vagas", t?.capacity, { inputMode: "numeric", placeholder: "Sem limite" })}</div>
    <fieldset><legend className="rotulo">Quando as aulas abrem para os alunos</legend><div className="opcoes">{[["modulo", "Todas do módulo atual", "O aluno pode adiantar as aulas do módulo"], ["encontro", "No dia de cada encontro", "Cada aula abre na data marcada no calendário"]].map(([k, a, b]) => <label key={k}><input type="radio" name="abre" value={k} defaultChecked={(t?.release_mode ?? "modulo") === k} className="mt-0.5" /><span><span className="block font-semibold">{a}</span><span className="text-[0.9375rem] text-cinza">{b}</span></span></label>)}</div><p className="mt-2.5 text-[0.9375rem] text-cinza">Os módulos que a turma já passou continuam abertos. Os seguintes ficam fechados.</p></fieldset></div>);
}
