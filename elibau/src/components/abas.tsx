import Link from "next/link";
/** Secoes de uma mesma tela, cada uma com o seu endereco. */
export function Abas({ itens, atual }: { itens: { href: string; nome: string; id: string; n?: number }[]; atual: string }) {
  return (<nav aria-label="Seções" className="nao-imprime mb-6 overflow-x-auto [scrollbar-width:none]"><ul className="flex min-w-max gap-1 rounded-2xl bg-[#dde4ee] p-1">{itens.map((i) => <li key={i.id}><Link href={i.href} scroll={false} aria-current={i.id === atual ? "page" : undefined} className={`flex min-h-11 items-center gap-2 rounded-xl px-4 font-semibold transition-colors ${i.id === atual ? "bg-white text-marinho shadow-sm" : "text-[#46515f] hover:text-tinta"}`}>{i.nome}{i.n != null && <span className="num text-sm text-cinza">{i.n}</span>}</Link></li>)}</ul></nav>);
}
