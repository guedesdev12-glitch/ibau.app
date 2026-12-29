import { Check, Hourglass, X } from "lucide-react";
import { num } from "@/lib/format";
import type { Questao } from "@/lib/tipos";

export function textoResposta(q: Questao, v: unknown): string {
  if (v == null) return "Sem resposta";
  if (q.kind === "multipla_escolha") return (q.options as string[])[v as number] ?? "";
  if (q.kind === "multipla_selecao") return (v as number[]).map((n) => (q.options as string[])[n]).join("; ");
  if (q.kind === "verdadeiro_falso") return v ? "Verdadeiro" : "Falso";
  if (q.kind === "associacao") { const o = q.options as { esquerda: string[]; direita: string[] }; return o.esquerda.map((e, i) => `${e}: ${o.direita[(v as number[])[i]]}`).join("; "); }
  return String(v);
}
export function Gabarito({ questoes, respostas, acertos, abertas, mostra, equipe }: { equipe?: boolean; questoes: Questao[]; respostas: Record<string, unknown>; acertos: Record<string, boolean | null>; abertas?: Record<string, number>; mostra: boolean }) {
  return (
    <ol className="divide-y divide-linha">{questoes.map((q, i) => { const a = acertos[q.id]; return (
      <li key={q.id} className="flex gap-3.5 py-4"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${a ? "bg-[#00753a] text-white" : a === false ? "bg-vermelho text-white" : "bg-[#e3e7ec]"}`} role="img" aria-label={a ? "Certa" : a === false ? "Errada" : "Avaliada pelo facilitador"}>{a ? <Check className="size-4" strokeWidth={3} /> : a === false ? <X className="size-4" strokeWidth={3} /> : <Hourglass className="size-3.5" />}</span>
        <div className="min-w-0"><p className="font-semibold">{i + 1}. {q.prompt}</p><p className="mt-1 whitespace-pre-line break-words text-cinza">{equipe ? "Resposta" : "Sua resposta"}: {textoResposta(q, respostas[q.id])}</p>
          {q.kind === "discursiva" && abertas?.[q.id] != null && <p className="mt-1 font-semibold">Nota do facilitador: {num(abertas[q.id])}</p>}
          {mostra && a === false && <p className="mt-1">Resposta certa: <strong>{textoResposta(q, q.answer_key)}</strong></p>}
          {mostra && q.justification && <p className="mt-1 text-cinza">{q.justification}</p>}</div></li>); })}</ol>
  );
}
