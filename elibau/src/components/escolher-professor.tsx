import { Check } from "lucide-react";
import { iniciais } from "@/lib/format";
type P = { id: string; name: string };
/** Fila de professores de uma disciplina: tocar no rosto escolhe. O primeiro lugar deixa a disciplina sem professor. */
export function EscolherProfessor({ campo, disciplina, profs, atual = "", vazio = "Depois", quebra }: { campo: string; disciplina: string; profs: P[]; atual?: string; vazio?: string; quebra?: boolean }) {
  const nomes = profs.map((p) => p.name.trim().split(/\s+/));
  const curto = (n: string[]) => (nomes.filter((x) => x[0] === n[0]).length > 1 && n.length > 1 ? `${n[0]} ${n[n.length - 1]}` : n[0]);
  return (<fieldset className="min-w-0"><legend className="text-lg font-semibold text-mod">{disciplina}</legend><div className={`rostos ${quebra ? "flex-wrap" : ""}`}>
    {[{ id: "", name: vazio }, ...profs].map((p, i) => <label key={p.id} title={p.id ? p.name : undefined}><input type="radio" name={campo} value={p.id} defaultChecked={atual === p.id} className="sr-only" aria-label={p.id ? p.name : vazio} />
      <span className={`rosto ${p.id ? "" : "rosto-vazio"}`} aria-hidden>{p.id ? iniciais(p.name) : "?"}<span className="visto"><Check className="size-4" strokeWidth={3} /></span></span><span className="nome" aria-hidden>{p.id ? curto(nomes[i - 1]) : vazio}</span></label>)}</div></fieldset>);
}
