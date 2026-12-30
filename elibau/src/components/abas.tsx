import Link from "next/link";
/** Secoes de uma mesma tela, cada uma com o seu endereco. */
export function Abas({ itens, atual }: { itens: { href: string; nome: string; id: string; n?: number }[]; atual: string }) {
  return (<nav aria-label="Seções" className="nao-imprime guias mb-6">{itens.map((i) => <Link key={i.id} href={i.href} scroll={false} aria-current={i.id === atual ? "page" : undefined}>{i.nome}{i.n != null && <span className="num text-sm text-cinza">{i.n}</span>}</Link>)}</nav>);
}
