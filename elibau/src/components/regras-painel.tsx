"use client";
import { useState } from "react";
import { BadgeCheck, CalendarCheck, Check, CircleHelp, HandHeart, Hourglass, ListChecks, Minus, PenLine, Play, Plus, ShieldCheck, UserX, type LucideIcon } from "lucide-react";
import { COMPONENTE, type Retorno } from "@/lib/tipos";
import { Enviar, Form } from "./form";

type A = (p: Retorno, f: FormData) => Promise<Retorno>;
const VISUAL: Record<string, [string, LucideIcon, boolean]> = { presenca: ["#0b4da6", CalendarCheck, false], trilhas: ["#00753a", Play, false], questoes: ["#f7a800", CircleHelp, true], praticas: ["#c4161a", ListChecks, false], avaliacao_final: ["#0c1c38", PenLine, false], formativo: ["#5b7fb8", HandHeart, false] };
const lim = (n: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(n) ? n : a));
const br = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");

function Passo({ nome, rotulo, v, muda, passo = 1, min = 0, max = 100, sufixo }: { nome: string; rotulo: string; v: number; muda: (n: number) => void; passo?: number; min?: number; max?: number; sufixo?: string }) {
  const b = "grid size-11 shrink-0 place-items-center rounded-full text-cinza transition-colors hover:bg-fundo hover:text-tinta active:scale-90 disabled:opacity-35";
  return (<span className="inline-flex items-center rounded-full bg-white shadow-[inset_0_0_0_1.5px_#c5ccd5]"><button type="button" aria-label={`Diminuir: ${rotulo}`} disabled={v <= min} onClick={() => muda(lim(v - passo, min, max))} className={b}><Minus className="size-4" /></button>
    <span className="flex items-baseline justify-center"><input name={nome} aria-label={rotulo} inputMode="decimal" value={br(v)} onChange={(e) => muda(lim(+e.target.value.replace(",", ".").replace(/[^\d.]/g, ""), 0, max))} onFocus={(e) => e.target.select()} className="num w-9 bg-transparent text-center font-display text-xl outline-none" />{sufixo && <span className="-ml-1 text-cinza">{sufixo}</span>}</span>
    <button type="button" aria-label={`Aumentar: ${rotulo}`} disabled={v >= max} onClick={() => muda(lim(v + passo, min, max))} className={b}><Plus className="size-4" /></button></span>);
}

export function PainelPesos({ ini, acao, titulo, texto }: { ini: Record<string, number>; acao: A; titulo: string; texto?: string }) {
  const [p, setP] = useState(ini), soma = Object.values(p).reduce((a, b) => a + b, 0), dif = Math.round((100 - soma) * 100) / 100;
  return (<section className="bloco @container overflow-hidden"><Form acao={acao as never} className="flex h-full flex-col">
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 p-5 pb-0 sm:p-8 sm:pb-0"><div><h2 className="text-[1.75rem] leading-tight">{titulo}</h2><p className="mt-1 text-cinza">{texto ?? "Quanto cada parte vale na nota da disciplina."}</p></div>
      <p aria-live="polite" className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold ${dif ? "bg-[#fff1d1] text-[#6f4700]" : "bg-[#e5f4ec] text-[#00542a]"}`}>{dif ? (dif > 0 ? `Faltam ${br(dif)}%` : `Passou ${br(-dif)}%`) : <><Check className="size-5" aria-hidden />Soma 100%</>}</p></div>
    <div className="mt-6 flex min-h-24 flex-1 gap-1 overflow-hidden px-5 sm:min-h-28 sm:px-8" aria-hidden>{Object.keys(COMPONENTE).map((k) => { const [cor, I, escuro] = VISUAL[k], v = p[k] ?? 0; return <span key={k} style={{ flexGrow: v, background: `linear-gradient(180deg,rgb(255 255 255/.16),transparent 55%),${cor}` }} className={`grao relative flex min-w-0 basis-0 flex-col justify-between overflow-hidden rounded-xl transition-[flex-grow] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${v >= 8 ? "p-2 sm:p-3" : ""} ${escuro ? "text-tinta" : "text-white"}`}>{v >= 8 && <><I className="size-5" /><span className={`num font-display leading-none ${v < 15 ? "text-xl" : "text-2xl sm:text-[2rem]"}`}>{br(v)}<span className={v < 15 ? "text-xs max-sm:hidden" : "text-base max-sm:text-xs"}>%</span></span></>}</span>; })}{dif > 0 && <span style={{ flexGrow: dif }} className="basis-0 rounded-xl bg-fundo" />}</div>
    <ul className="grid gap-x-10 px-5 py-4 sm:px-8 @2xl:grid-cols-2">{Object.entries(COMPONENTE).map(([k, n]) => { const [cor, I, escuro] = VISUAL[k]; return <li key={k} className="flex items-center gap-3 border-b border-linha py-3 last:border-0 @2xl:[&:nth-last-child(2)]:border-0"><span className={`grid size-10 shrink-0 place-items-center rounded-xl max-[22rem]:hidden ${escuro ? "text-tinta" : "text-white"}`} style={{ background: cor }}><I className="size-5" aria-hidden /></span><span className="min-w-0 flex-1 font-semibold leading-tight">{n}</span><Passo nome={k} rotulo={n} v={p[k] ?? 0} muda={(v) => setP({ ...p, [k]: v })} passo={5} sufixo="%" /></li>; })}</ul>
    <div className="px-5 pb-6 sm:px-8 sm:pb-8"><Enviar disabled={dif !== 0}>Salvar pesos</Enviar></div></Form></section>);
}

function Mostrador({ nome, titulo, v, muda, cor, desligado, sufixo }: { nome: string; titulo: string; v: number; muda: (n: number) => void; cor: string; desligado?: boolean; sufixo?: string }) {
  const c = 2 * Math.PI * 52;
  return (<div className={`text-center transition-opacity ${desligado ? "opacity-45" : ""}`}><p className="font-semibold">{titulo}</p>
    <div className="relative mx-auto mt-3 size-40"><svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden><circle cx="60" cy="60" r="52" fill="none" stroke="#e6eaf0" strokeWidth="11" /><circle cx="60" cy="60" r="52" fill="none" stroke={cor} strokeWidth="11" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - (desligado ? 0 : v) / 100)} className="transition-[stroke-dashoffset] duration-500 ease-out" /></svg><span className="num absolute inset-0 grid place-items-center font-display text-[2.75rem]">{desligado ? "–" : <span>{br(v)}{sufixo && <span className="text-xl">{sufixo}</span>}</span>}</span></div>
    <input type="range" min={0} max={100} step={5} value={v} disabled={desligado} onChange={(e) => muda(+e.target.value)} aria-label={titulo} className="mt-4 h-11 w-full max-w-52" style={{ accentColor: cor }} /><input type="hidden" name={nome} value={desligado ? "" : v} /></div>);
}
export function PainelConclusao({ ini, acao, titulo }: { ini: { nota: number; freq: number | null; validada: boolean }; acao: A; titulo: string }) {
  const [n, setN] = useState(ini.nota), [f, setF] = useState(ini.freq ?? 75), [usa, setUsa] = useState(ini.freq != null);
  return (<section className="bloco p-5 sm:p-8"><h2 className="text-[1.75rem] leading-tight">{titulo}</h2><p className="mt-1 text-cinza">O mínimo para o aluno ser aprovado em cada disciplina.</p>
    <Form acao={acao as never} className="mt-6 space-y-5"><div className="grid grid-cols-2 gap-4"><Mostrador nome="nota" titulo="Nota" v={n} muda={setN} cor="#0b4da6" /><Mostrador nome="frequencia" titulo="Frequência" v={f} muda={setF} cor="#00753a" desligado={!usa} sufixo="%" /></div>
      <label className="flex min-h-12 cursor-pointer items-center gap-3"><input type="checkbox" checked={usa} onChange={(e) => setUsa(e.target.checked)} className="size-5 shrink-0 accent-[#00753a]" /><span>Exigir frequência mínima<span className="block text-[0.9375rem] text-cinza">Deixe desligado enquanto a IBAU não definir.</span></span></label>
      <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-fundo px-4 py-3 has-checked:bg-[#e5f4ec]"><input type="checkbox" name="validada" defaultChecked={ini.validada} className="size-5 shrink-0 accent-[#00753a]" /><ShieldCheck className="size-6 shrink-0 text-verde" aria-hidden /><span className="font-semibold leading-tight">Regra validada no regulamento acadêmico<span className="block text-[0.9375rem] font-normal text-cinza">Sem isso, o certificado não é liberado.</span></span></label>
      <Enviar>Salvar regra</Enviar></Form></section>);
}

type L = Record<"pendencias_atencao" | "pendencias_acompanhamento" | "dias_sem_acesso_atencao" | "dias_sem_acesso_prioridade" | "frequencia_minima" | "nota_minima", number>;
export function PainelAlertas({ ini, acao }: { ini: L; acao: A }) {
  const [l, setL] = useState(ini);
  const passo = (k: keyof L, rotulo: string, por: number, max: number, sufixo?: string) => <Passo nome={k} rotulo={rotulo} v={l[k]} muda={(v) => setL({ ...l, [k]: v })} passo={por} min={por === 1 ? 1 : 0} max={max} sufixo={sufixo} />;
  const linha = (I: LucideIcon, antes: string, campo: React.ReactNode, depois?: string) => <li className="flex items-start gap-3 py-4"><I className="mt-2.5 size-5 shrink-0 text-cinza" aria-hidden /><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5"><span>{antes}</span>{campo}{depois && <span>{depois}</span>}</span></li>;
  const nivel = (nome: string, cor: string, texto: string, faz: string, filhos: React.ReactNode) => <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgb(20_26_36/.07),0_18px_36px_-24px_rgb(20_26_36/.4)]"><div className="grao relative px-5 py-4" style={{ background: `linear-gradient(135deg,rgb(255 255 255/.18),transparent 60%),${cor}`, color: texto }}><h3 className="text-2xl leading-tight">{nome}</h3><p className="opacity-90">{faz}</p></div><ul className="divide-y divide-linha px-5">{filhos}</ul></div>;
  return (<section className="bloco p-5 sm:p-8"><h2 className="text-[1.75rem] leading-tight">Alertas de acompanhamento</h2><p className="mt-1 text-cinza">Basta uma das situações para o aluno mudar de nível no painel.</p>
    <Form acao={acao as never} className="mt-6"><div className="grid gap-4 xl:grid-cols-3">
      {nivel("Atenção", "#f7a800", "#141a24", "Um lembrete já ajuda", <>{linha(Hourglass, "A partir de", passo("pendencias_atencao", "Aulas com pendência para atenção", 1, 72), "aulas com pendência")}{linha(UserX, "Há", passo("dias_sem_acesso_atencao", "Dias sem acesso para atenção", 1, 365), "dias sem entrar")}</>)}
      {nivel("Acompanhamento", "#c9510c", "#fff", "O professor procura o aluno", <>{linha(Hourglass, "A partir de", passo("pendencias_acompanhamento", "Aulas com pendência para acompanhamento", 1, 72), "aulas com pendência")}{linha(CalendarCheck, "Frequência abaixo de", passo("frequencia_minima", "Frequência mínima", 5, 100, "%"))}{linha(BadgeCheck, "Média nas questões abaixo de", passo("nota_minima", "Média mínima nas questões", 5, 100))}</>)}
      {nivel("Prioridade", "#c4161a", "#fff", "A coordenação entra em contato", <>{linha(Hourglass, "A partir de", <strong className="num px-1 font-display text-xl">{br(l.pendencias_acompanhamento * 2)}</strong>, "aulas com pendência, sempre o dobro do nível anterior")}{linha(UserX, "Há", passo("dias_sem_acesso_prioridade", "Dias sem acesso para prioridade", 1, 365), "dias sem entrar")}</>)}
    </div><Enviar className="botao mt-6">Salvar alertas</Enviar></Form></section>);
}
