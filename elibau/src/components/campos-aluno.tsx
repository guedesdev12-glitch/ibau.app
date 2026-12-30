"use client";
import { useState } from "react";
import { digitos, formataFone } from "@/lib/zap";

export type Ficha = { phone?: string | null; birth_date?: string | null; city?: string | null; congregation?: string | null; cell?: string | null; leader?: string | null; guardian?: string | null; notes?: string | null };
const idade = (d: string) => { const n = new Date(`${d}T12:00:00`), h = new Date(); return h.getFullYear() - n.getFullYear() - (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate()) ? 1 : 0); };
export function CampoFone({ valor, obrigatorio }: { valor?: string | null; obrigatorio?: boolean }) {
  const [v, setV] = useState(formataFone(valor ?? null));
  const muda = (x: string) => { const d = x.replace(/\D/g, "").slice(0, 13); setV(digitos(d) ? formataFone(d) : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d); };
  return <label className="block"><span className="rotulo">Celular com WhatsApp{!obrigatorio && " (opcional)"}</span><input name="fone" type="tel" inputMode="tel" autoComplete="tel" required={obrigatorio} placeholder="(11) 90000-0000" value={v} onChange={(e) => muda(e.target.value)} className="campo num" /></label>;
}
/** Campos da ficha usados no cadastro, na edicao e na inscricao publica. */
export function CamposAluno({ f, publico }: { f?: Ficha; publico?: boolean }) {
  const [nasc, setNasc] = useState(f?.birth_date ?? "");
  const menor = /^\d{4}-\d\d-\d\d$/.test(nasc) && idade(nasc) >= 0 && idade(nasc) < 18;
  const c = (n: string, r: string, v?: string | null) => <label className="block"><span className="rotulo">{r}</span><input name={n} defaultValue={v ?? ""} maxLength={120} className="campo" /></label>;
  return (<>
    <CampoFone valor={f?.phone} obrigatorio={publico} />
    <label className="block"><span className="rotulo">Data de nascimento{!publico && " (opcional)"}</span><input name="nascimento" type="date" min="1920-01-01" required={publico} value={nasc} onChange={(e) => setNasc(e.target.value)} className="campo" /></label>
    {menor && <label className="block sm:col-span-2"><span className="rotulo">Responsável, com telefone</span><span className="mb-2 block text-[0.9375rem] text-cinza">Obrigatório para menores de 18 anos.</span><input name="responsavel" required defaultValue={f?.guardian ?? ""} maxLength={160} className="campo" /></label>}
    {c("cidade", "Cidade e bairro (opcional)", f?.city)}{c("congregacao", "Congregação (opcional)", f?.congregation)}
    {c("celula", "Célula (opcional)", f?.cell)}{c("lider", "Líder ou discipulador (opcional)", f?.leader)}
  </>);
}
