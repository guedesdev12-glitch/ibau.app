"use client";
import { useState } from "react";
import { Enviar, Form } from "./form";
import { TIPO_QUESTAO, type Questao, type Retorno } from "@/lib/tipos";

function linhas(q?: Questao) {
  if (!q) return "";
  if (q.kind === "multipla_escolha") return (q.options as string[]).map((o, i) => (i === q.answer_key ? `* ${o}` : o)).join("\n");
  if (q.kind === "multipla_selecao") return (q.options as string[]).map((o, i) => ((q.answer_key as number[]).includes(i) ? `* ${o}` : o)).join("\n");
  if (q.kind === "associacao") { const o = q.options as { esquerda: string[]; direita: string[] }; return o.esquerda.map((e, i) => `${e} = ${o.direita[(q.answer_key as number[])[i]]}`).join("\n"); }
  return "";
}
export function EditorQuestao({ acao, q }: { acao: (p: Retorno, f: FormData) => Promise<Retorno>; q?: Questao }) {
  const [k, setK] = useState(q?.kind ?? "multipla_escolha");
  return (
    <Form acao={acao as never} className="space-y-4 py-4" limpar={!q}>
      <label className="block"><span className="rotulo">Tipo</span><select name="kind" className="campo" value={k} onChange={(e) => setK(e.target.value)}>{Object.entries(TIPO_QUESTAO).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
      <label className="block"><span className="rotulo">Enunciado</span><textarea name="prompt" rows={2} required defaultValue={q?.prompt} className="campo" /></label>
      {k === "verdadeiro_falso" ? <fieldset><legend className="rotulo">Resposta certa</legend><div className="escolha max-w-sm">{[["v", "Verdadeiro"], ["f", "Falso"]].map(([v, n]) => <label key={v}><input type="radio" name="vf" value={v} defaultChecked={(q?.answer_key === false ? "f" : "v") === v} className="sr-only" />{n}</label>)}</div></fieldset>
        : k !== "discursiva" && <label className="block"><span className="rotulo">{k === "associacao" ? "Pares, um por linha" : "Alternativas, uma por linha"}</span><span className="mb-2 block text-[0.9375rem] text-cinza">{k === "associacao" ? "Escreva como: item = correspondência" : "Comece com * a alternativa certa"}</span><textarea key={k} name="opcoes" rows={5} defaultValue={q?.kind === k ? linhas(q) : ""} placeholder={k === "associacao" ? "Item = Correspondência" : "* Alternativa certa\nOutra alternativa"} className="campo" /></label>}
      <label className="block"><span className="rotulo">Justificativa mostrada com o gabarito (opcional)</span><textarea name="justification" rows={2} defaultValue={q?.justification ?? ""} className="campo" /></label>
      <Enviar className="botao botao-p">{q ? "Salvar questão" : "Adicionar questão"}</Enviar>
    </Form>
  );
}
