"use client";
import { useRef, useState } from "react";
import { Check } from "lucide-react";
import { iniciais } from "@/lib/format";
type P = { id: string; name: string };
/** Professor de uma disciplina. Escolhido, a fila se recolhe e fica só o rosto dele; "Trocar" abre a fila de novo. */
export function EscolherProfessor({ campo, disciplina, profs, atual = "", vazio = "Depois", aberta = false }: { campo: string; disciplina: string; profs: P[]; atual?: string; vazio?: string; aberta?: boolean }) {
  const [quem, setQuem] = useState(atual); const [abre, setAbre] = useState(aberta); const caixa = useRef<HTMLFieldSetElement>(null);
  const nomes = profs.map((p) => p.name.trim().split(/\s+/));
  const curto = (n: string[]) => (nomes.filter((x) => x[0] === n[0]).length > 1 && n.length > 1 ? `${n[0]} ${n[n.length - 1]}` : n[0]);
  const p = profs.find((x) => x.id === quem);
  const muda = (v: boolean) => { setAbre(v); requestAnimationFrame(() => caixa.current?.querySelector<HTMLElement>(v ? "[aria-pressed=true]" : ".trocar")?.focus({ preventScroll: true })); };
  return (<fieldset ref={caixa} className="min-w-0"><legend className="text-lg font-semibold text-mod">{disciplina}</legend><input type="hidden" name={campo} value={quem} />
    {abre ? <div className="rostos">{[{ id: "", name: vazio }, ...profs].map((x, i) => <button key={x.id} type="button" title={x.id ? x.name : undefined} aria-label={x.id ? x.name : vazio} aria-pressed={quem === x.id} onClick={() => { setQuem(x.id); muda(false); }}>
        <span className={`rosto ${x.id ? "" : "rosto-vazio"}`}>{x.id ? iniciais(x.name) : "?"}<span className="visto"><Check className="size-4" strokeWidth={3} /></span></span><span className="nome">{x.id ? curto(nomes[i - 1]) : vazio}</span></button>)}</div>
      : <div className="escolhido"><span className={`rosto ${p ? "" : "rosto-vazio"}`} aria-hidden>{p ? iniciais(p.name) : "?"}</span><span className="min-w-0 flex-1 break-words font-semibold">{p ? p.name : <span className="font-normal text-cinza">Sem professor</span>}</span>
        <button type="button" className="trocar botao botao-2 botao-p" aria-label={`${p ? "Trocar" : "Escolher"} professor de ${disciplina}`} onClick={() => muda(true)}>{p ? "Trocar" : "Escolher"}</button></div>}</fieldset>);
}
