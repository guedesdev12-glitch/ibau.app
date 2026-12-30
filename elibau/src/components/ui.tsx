import Link from "next/link";
import { ArrowLeft, Check, Clock, CircleAlert, CircleDashed, Hourglass, Play } from "lucide-react";
import { iniciais } from "@/lib/format";
import { ESTADO, NIVEL, STATUS_AULA, type Nivel, type StatusAula } from "@/lib/tipos";

const S = {
  concluida: ["bg-[#e5f4ec] text-[#00542a]", Check], em_correcao: ["bg-[#e8f0fb] text-[#083b80]", Hourglass], em_andamento: ["bg-[#e8f0fb] text-[#083b80]", Play],
  pendente: ["bg-[#fff1d1] text-[#6f4700]", CircleAlert], vencida: ["bg-[#fcebeb] text-[#8f1013]", Clock], nao_iniciada: ["bg-fundo text-cinza", CircleDashed],
} as const;
const base = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.8125rem] font-semibold";
export function Status({ s }: { s: StatusAula }) {
  const [c, I] = S[s];
  return <span className={`${base} ${c}`}><I className="size-3.5" aria-hidden />{STATUS_AULA[s]}</span>;
}
const N: Record<Nivel, string> = { em_dia: "bg-[#e5f4ec] text-[#00542a]", atencao: "bg-[#fff1d1] text-[#6f4700]", acompanhamento: "bg-[#ffe3cc] text-[#7a3200]", prioridade: "bg-vermelho text-white", concluido: "bg-tinta text-white" };
export const NivelTag = ({ n }: { n: Nivel }) => <span className={`${base} ${N[n]}`}>{NIVEL[n]}</span>;
const E: Record<string, string> = { rascunho: "bg-fundo text-cinza", em_revisao: "bg-[#fff1d1] text-[#6f4700]", aprovado: "bg-[#e8f0fb] text-[#083b80]", publicado: "bg-[#e5f4ec] text-[#00542a]", arquivado: "bg-[#e6e9ed] text-[#3b434d]" };
export const EstadoTag = ({ e }: { e: string }) => <span className={`${base} ${E[e]}`}>{ESTADO[e]}</span>;

export function Voltar({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="nao-imprime -ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-cinza hover:text-tinta"><ArrowLeft className="size-5" aria-hidden />{children}</Link>;
}
export function Titulo({ children, texto, acao }: { children: React.ReactNode; texto?: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl"><h1 className="text-[2rem] font-extrabold leading-[1.08] sm:text-[2.5rem]">{children}</h1>{texto && <p className="mt-2 text-lg text-cinza">{texto}</p>}</div>{acao}
    </header>
  );
}
export function Vazio({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return <div className="bloco px-6 py-10 text-center"><p className="font-display text-xl font-bold">{titulo}</p>{children && <div className="mx-auto mt-2 max-w-md text-cinza">{children}</div>}</div>;
}
export function Barra({ v, rotulo }: { v: number; rotulo?: string }) {
  return <div className="h-2 w-full overflow-hidden rounded-full bg-[#e3e7ec]" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={rotulo ?? "Progresso"}><div className="h-full rounded-full bg-mod" style={{ width: `${Math.min(100, Math.max(0, v))}%` }} /></div>;
}
export function Estat({ v, r, icone: X, href }: { v: React.ReactNode; r: string; icone: React.ComponentType<{ className?: string }>; href: string }) {
  return <Link href={href} className="bloco flex items-center gap-4 p-4 transition-shadow hover:shadow-[0_0_0_2px_var(--color-azul)] sm:p-5"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e8f0fb] text-azul max-sm:hidden"><X className="size-6" /></span><span className="min-w-0"><span className="num block font-display text-[1.75rem] leading-none">{v}</span><span className="mt-1.5 block leading-tight text-cinza">{r}</span></span></Link>;
}
export const Inicial = ({ nome, g }: { nome: string; g?: boolean }) => <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-[#dfe8f6] font-bold text-marinho ${g ? "size-16 text-xl" : "size-10 text-sm"}`}>{iniciais(nome)}</span>;
export const Numero = ({ v, r }: { v: React.ReactNode; r: string }) => <div><p className="num font-display text-3xl font-extrabold leading-none">{v}</p><p className="mt-1.5 text-[0.9375rem] text-cinza">{r}</p></div>;
