"use client";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import type { Retorno } from "@/lib/tipos";

export type QuestaoAluno = { id: string; kind: string; prompt: string; options: unknown };
type R = Record<string, unknown>;
const cheia = (q: QuestaoAluno, v: unknown) => q.kind === "associacao" ? Array.isArray(v) && v.length === (q.options as { esquerda: string[] }).esquerda.length && Array.from(v).every((x) => typeof x === "number") : Array.isArray(v) ? v.length > 0 : typeof v === "string" ? v.trim().length > 1 : v !== undefined && v !== null;

export function Questionario({ id, questoes, enviar }: { id: string; questoes: QuestaoAluno[]; enviar: (r: R) => Promise<Retorno> }) {
  const [i, setI] = useState(0), [r, setR] = useState<R>({}), [erro, setErro] = useState(""), [pend, vai] = useTransition();
  const chave = `elibau-q-${id}`;
  useEffect(() => { try { const s = sessionStorage.getItem(chave); if (s) setR(JSON.parse(s)); } catch {} }, [chave]);
  const poe = (v: unknown) => { const n = { ...r, [q.id]: v }; setR(n); setErro(""); try { sessionStorage.setItem(chave, JSON.stringify(n)); } catch {} };
  const q = questoes[i], v = r[q.id], ultima = i === questoes.length - 1;
  const finalizar = () => { const f = questoes.findIndex((x) => !cheia(x, r[x.id])); if (f >= 0) { setI(f); setErro("Responda esta questão antes de enviar."); return; } vai(async () => { const x = await enviar(r); if (x?.erro) setErro(x.erro); else try { sessionStorage.removeItem(chave); } catch {} }); };
  return (
    <div>
      <div className="mb-5 flex items-center gap-4"><div className="flex flex-1 gap-1.5" aria-hidden>{questoes.map((x, n) => <span key={x.id} className={`h-1.5 flex-1 rounded-full ${n === i ? "bg-tinta" : cheia(x, r[x.id]) ? "bg-mod" : "bg-[#dfe3e8]"}`} />)}</div><p className="num text-[0.9375rem] text-cinza">Questão {i + 1} de {questoes.length}</p></div>
      <fieldset key={q.id} className="entra min-w-0">
        <legend className="mb-1 font-display text-2xl font-bold leading-snug">{q.prompt}</legend>
        {q.kind === "multipla_selecao" && <p className="text-cinza">Marque todas as que se aplicam.</p>}
        <div className={`mt-4 ${["multipla_escolha", "multipla_selecao", "verdadeiro_falso"].includes(q.kind) ? "opcoes" : "space-y-4"}`}>
          {q.kind === "multipla_escolha" && (q.options as string[]).map((o, n) => <label key={n} className="items-center text-[1.0625rem] leading-snug"><input type="radio" name={q.id} checked={v === n} onChange={() => poe(n)} />{o}</label>)}
          {q.kind === "multipla_selecao" && (q.options as string[]).map((o, n) => { const a = (v as number[]) ?? []; return <label key={n} className="items-center text-[1.0625rem] leading-snug"><input type="checkbox" checked={a.includes(n)} onChange={(e) => poe(e.target.checked ? [...a, n] : a.filter((x) => x !== n))} />{o}</label>; })}
          {q.kind === "verdadeiro_falso" && [true, false].map((b) => <label key={String(b)} className="items-center text-[1.0625rem] leading-snug"><input type="radio" name={q.id} checked={v === b} onChange={() => poe(b)} />{b ? "Verdadeiro" : "Falso"}</label>)}
          {q.kind === "associacao" && (() => { const o = q.options as { esquerda: string[]; direita: string[] }, a = (v as (number | null)[]) ?? []; return o.esquerda.map((e, n) => <label key={n} className="grid gap-1.5 border-b border-linha pb-4 sm:grid-cols-2 sm:items-center sm:gap-4"><span className="font-semibold">{e}</span><select className="campo" value={a[n] ?? ""} onChange={(x) => { const y = Array.from({ length: o.esquerda.length }, (_, k) => a[k] ?? null); y[n] = x.target.value === "" ? null : Number(x.target.value); poe(y); }}><option value="">Escolha</option>{o.direita.map((d, k) => <option key={k} value={k}>{d}</option>)}</select></label>); })()}
          {q.kind === "discursiva" && <textarea aria-label={q.prompt} className="campo" rows={6} maxLength={8000} placeholder="Escreva com suas palavras" value={(v as string) ?? ""} onChange={(e) => poe(e.target.value)} />}
        </div>
      </fieldset>
      <p role="alert" className="min-h-6 pt-3 font-semibold text-[#8f1013]">{erro}</p>
      <div className="mt-2 flex gap-3"><button type="button" className="botao botao-2" disabled={i === 0 || pend} onClick={() => { setErro(""); setI(i - 1); }}><ArrowLeft className="size-5" aria-hidden /><span className="max-sm:sr-only">Anterior</span></button>
        {ultima ? <button type="button" className="botao flex-1" disabled={pend} onClick={finalizar}>{pend && <LoaderCircle className="size-5 animate-spin" aria-hidden />}Enviar respostas</button> : <button type="button" className="botao flex-1" onClick={() => { setErro(""); setI(i + 1); }}>Próxima<ArrowRight className="size-5" aria-hidden /></button>}</div>
    </div>
  );
}
