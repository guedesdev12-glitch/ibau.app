import type { Questao } from "./tipos";
export type Respostas = Record<string, unknown>;

const mesmos = (a: number[], b: number[]) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);
const inteiro = (v: unknown, max: number) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < max;

/** Corrige as objetivas. Com discursivas, a nota fica nula ate o facilitador avaliar. */
export function corrigirAutomatico(questoes: Questao[], recebidas: Respostas) {
  const respostas: Respostas = {}, acertos: Record<string, boolean | null> = {};
  let certas = 0, abertas = 0, faltando = 0;
  questoes.forEach((x, i) => {
    const r = recebidas?.[x.id];
    let valida = false, certo: boolean | null = null;
    if (x.kind === "multipla_escolha") { valida = inteiro(r, (x.options as string[]).length); certo = r === x.answer_key; }
    else if (x.kind === "multipla_selecao") { const o = (x.options as string[]).length; valida = Array.isArray(r) && r.length > 0 && r.every((v) => inteiro(v, o)); certo = valida && mesmos([...new Set(r as number[])], x.answer_key as number[]); }
    else if (x.kind === "verdadeiro_falso") { valida = typeof r === "boolean"; certo = r === x.answer_key; }
    else if (x.kind === "associacao") { const k = x.answer_key as number[]; valida = Array.isArray(r) && r.length === k.length && r.every((v) => inteiro(v, k.length)); certo = valida && k.every((v, j) => v === (r as number[])[j]); }
    else { valida = typeof r === "string" && r.trim().length > 1; abertas++; }
    if (!valida && !faltando) faltando = i + 1;
    if (certo) certas++;
    respostas[x.id] = typeof r === "string" ? r.trim().slice(0, 8000) : r;
    acertos[x.id] = x.kind === "discursiva" ? null : !!certo;
  });
  return { respostas, acertos, faltando, nota: abertas || !questoes.length ? null : Math.round((certas / questoes.length) * 10000) / 100 };
}
export function notaFinal(questoes: Questao[], acertos: Record<string, boolean | null>, abertas: Record<string, number>) {
  const soma = questoes.reduce((s, x) => s + (x.kind === "discursiva" ? (abertas[x.id] ?? 0) / 100 : acertos[x.id] ? 1 : 0), 0);
  return Math.round((soma / questoes.length) * 10000) / 100;
}
