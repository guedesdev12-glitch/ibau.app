"use client";
import { useState } from "react";
import type { Detalhes } from "@/lib/tipos";
import { digitos, formataFone } from "@/lib/zap";

export type Ficha = { phone?: string | null; birth_date?: string | null; city?: string | null; congregation?: string | null; cell?: string | null; leader?: string | null; leader_phone?: string | null; discipler?: string | null; discipler_phone?: string | null; guardian?: string | null; notes?: string | null; details?: Detalhes | null };
const idade = (d: string) => { const n = new Date(`${d}T12:00:00`), h = new Date(); return h.getFullYear() - n.getFullYear() - (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate()) ? 1 : 0); };
export function CampoFone({ valor, obrigatorio, nome = "fone", rotulo = "Celular com WhatsApp" }: { valor?: string | null; obrigatorio?: boolean; nome?: string; rotulo?: string }) {
  const [v, setV] = useState(formataFone(valor ?? null));
  const muda = (x: string) => { const d = x.replace(/\D/g, "").slice(0, 13); setV(digitos(d) ? formataFone(d) : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d); };
  return <label className="block"><span className="rotulo">{rotulo}{!obrigatorio && <Op />}</span><input name={nome} type="tel" inputMode="tel" autoComplete={nome === "fone" ? "tel" : "off"} required={obrigatorio} placeholder="(11) 90000-0000" value={v} onChange={(e) => muda(e.target.value)} className="campo num" /></label>;
}
const Op = () => <span className="font-normal text-cinza"> (opcional)</span>;
const Grupo = ({ titulo, texto, children }: { titulo: string; texto?: string; children: React.ReactNode }) => (
  <fieldset className="col-span-full grid gap-5 border-t border-linha pt-6 sm:grid-cols-2"><legend className="float-left mb-1 w-full font-display text-xl sm:col-span-2">{titulo}{texto && <span className="mt-1 block font-sans text-[0.9375rem] tracking-normal text-cinza">{texto}</span>}</legend>{children}</fieldset>);
/** Campos da ficha usados no cadastro, na edicao e na inscricao publica. `nomes` sugere lideres ja cadastrados, so para a coordenacao. */
export function CamposAluno({ f, publico, nomes = [] }: { f?: Ficha; publico?: boolean; nomes?: string[] }) {
  const [nasc, setNasc] = useState(f?.birth_date ?? "");
  const d = f?.details ?? {};
  const menor = /^\d{4}-\d\d-\d\d$/.test(nasc) && idade(nasc) >= 0 && idade(nasc) < 18;
  const c = (n: string, r: string, v?: string | null, p: React.ComponentProps<"input"> = {}) => <label className="block"><span className="rotulo">{r}{!p.required && <Op />}</span><input name={n} defaultValue={v ?? ""} maxLength={120} autoComplete="off" className="campo" {...p} /></label>;
  const s = (n: string, r: string, v: string | undefined, o: string[]) => <label className="block"><span className="rotulo">{r}<Op /></span><select name={n} defaultValue={v ?? ""} className="campo"><option value="">Não informado</option>{o.map((x) => <option key={x}>{x}</option>)}</select></label>;
  return (<>
    <CampoFone valor={f?.phone} obrigatorio={publico} />
    <label className="block"><span className="rotulo">Data de nascimento{!publico && <Op />}</span><input name="nascimento" type="date" min="1920-01-01" required={publico} value={nasc} onChange={(e) => setNasc(e.target.value)} className="campo" /></label>
    {menor && <label className="col-span-full block"><span className="rotulo">Responsável, com telefone</span><span className="mb-2 block text-[0.9375rem] text-cinza">Obrigatório para menores de 18 anos.</span><input name="responsavel" required defaultValue={f?.guardian ?? ""} maxLength={160} className="campo" /></label>}
    <Grupo titulo="Líder e discipulador" texto={publico ? "Quem acompanha você na igreja. Se for a mesma pessoa, repita o nome." : "Obrigatórios. Se for a mesma pessoa, repita o nome."}>
      {c("lider", "Nome do líder", f?.leader, { required: true, minLength: 3, list: nomes.length ? "nomes-lideres" : undefined })}<CampoFone nome="lider_fone" rotulo="Celular do líder" valor={f?.leader_phone} />
      {c("discipulador", "Nome do discipulador", f?.discipler, { required: true, minLength: 3, list: nomes.length ? "nomes-lideres" : undefined })}<CampoFone nome="discipulador_fone" rotulo="Celular do discipulador" valor={f?.discipler_phone} />
      {nomes.length > 0 && <datalist id="nomes-lideres">{nomes.map((x) => <option key={x} value={x} />)}</datalist>}
    </Grupo>
    <Grupo titulo="Vida na igreja">{c("congregacao", "Congregação", f?.congregation)}{c("celula", "Célula", f?.cell)}
      {!publico && <>{s("batizado", "Batizado nas águas", d.batizado, ["Sim", "Não"])}{c("membro_desde", "Membro desde (ano)", d.membro_desde, { inputMode: "numeric", maxLength: 4, placeholder: "2019" })}<div className="sm:col-span-2">{c("ministerio", "Ministério em que serve", d.ministerio)}</div></>}</Grupo>
    <Grupo titulo="Endereço e emergência">{c("cidade", "Cidade", f?.city)}{c("bairro", "Bairro", d.bairro)}{!publico && s("estado_civil", "Estado civil", d.estado_civil, ["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)"])}
      <div className="grid gap-5 sm:col-span-2 sm:grid-cols-2">{c("emergencia_nome", "Contato de emergência", d.emergencia_nome)}<CampoFone nome="emergencia_fone" rotulo="Celular do contato" valor={d.emergencia_fone} /></div></Grupo>
  </>);
}
