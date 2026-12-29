"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Bell, BookOpenText, ChartNoAxesColumn, ClipboardCheck, House, LayoutDashboard, LibraryBig, LogOut, QrCode, Route, ScrollText, SlidersHorizontal, UserRound, Users, UsersRound } from "lucide-react";
import { sair } from "@/actions/acesso";

const I = { inicio: House, trilha: Route, notas: Award, perfil: UserRound, turmas: UsersRound, correcoes: ClipboardCheck, painel: LayoutDashboard, curriculo: LibraryBig, pessoas: Users, regras: SlidersHorizontal, relatorios: ChartNoAxesColumn, qr: QrCode, auditoria: ScrollText, aulas: BookOpenText };
export type Item = { href: string; nome: string; icone: keyof typeof I; n?: number; so?: "mesa" };

export function Casca({ itens, areas, nome, sigla, avisos, demo, children }: { itens: Item[]; areas: { href: string; nome: string; ativa: boolean }[]; nome: string; sigla: string; avisos: number; demo: boolean; children: React.ReactNode }) {
  const p = usePathname();
  const ativo = (h: string) => (h === "/coordenacao" ? p === h : p === h || p.startsWith(`${h}/`));
  const sino = (
    <Link href="/avisos" className="relative grid size-11 place-items-center rounded-full hover:bg-fundo" aria-label={avisos ? `Avisos, ${avisos} não lidos` : "Avisos"}>
      <Bell className="size-[1.375rem]" aria-hidden />{avisos > 0 && <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-vermelho px-1 text-xs font-bold leading-5 text-white">{avisos > 9 ? "9+" : avisos}</span>}
    </Link>
  );
  const celular = itens.filter((i) => i.so !== "mesa").slice(0, 5);
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16.5rem_1fr]">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3">Pular para o conteúdo</a>
      <aside className="nao-imprime sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-white px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2"><Image src="/logo-ibau.png" alt="IBAU" width={74} height={65} priority /><span className="font-display text-[1.0625rem] font-bold leading-tight">Escola de<br />Liderança</span></Link>
        <nav aria-label="Principal"><ul className="space-y-1">{itens.map((i) => { const X = I[i.icone], a = ativo(i.href); return (
          <li key={i.href}><Link href={i.href} aria-current={a ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold ${a ? "bg-tinta text-white" : "text-[#3b434d] hover:bg-fundo"}`}><X className="size-5" aria-hidden />{i.nome}{!!i.n && <span className={`num ml-auto rounded-full px-2 text-sm font-bold ${a ? "bg-white text-tinta" : "bg-ouro text-tinta"}`}>{i.n}</span>}</Link></li>); })}</ul></nav>
        <div className="mt-auto pt-6">
          {areas.length > 1 && <div className="mb-4 px-3"><p className="mb-1 text-sm text-cinza">Trocar de ambiente</p>{areas.map((a) => <Link key={a.href} href={a.href} className={`block py-1.5 font-semibold ${a.ativa ? "text-tinta" : "text-azul hover:underline"}`}>{a.nome}{a.ativa && " (atual)"}</Link>)}</div>}
          <div className="flex items-center gap-2 border-t border-linha pt-4"><Link href="/perfil" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 hover:bg-fundo"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-tinta text-sm font-bold text-white" aria-hidden>{sigla}</span><span className="truncate font-semibold">{nome}</span></Link>{sino}
            <form action={sair}><button className="grid size-11 place-items-center rounded-full hover:bg-fundo" aria-label="Sair"><LogOut className="size-5" aria-hidden /></button></form></div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="nao-imprime sticky top-0 z-20 flex h-16 items-center gap-1 bg-white px-4 pt-[env(safe-area-inset-top)] lg:hidden">
          <Link href="/" className="mr-auto flex items-center gap-2.5"><Image src="/logo-ibau.png" alt="IBAU" width={52} height={46} priority /><span className="font-display text-[0.9375rem] font-bold leading-[1.1]">Escola de<br />Liderança</span></Link>
          {sino}<Link href="/perfil" aria-label="Meu perfil" className="grid size-11 place-items-center"><span className="grid size-9 place-items-center rounded-full bg-tinta text-[0.8125rem] font-bold text-white">{sigla}</span></Link>
        </header>
        {demo && <p className="nao-imprime bg-ouro px-4 py-2 text-center text-sm font-semibold text-tinta">Demonstração: pessoas, vídeos e textos fictícios.</p>}
        <main id="conteudo" className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
      </div>
      <nav aria-label="Principal" className="nao-imprime fixed inset-x-0 bottom-0 z-20 border-t border-linha bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto flex max-w-lg">{celular.map((i) => { const X = I[i.icone], a = ativo(i.href); return (
          <li key={i.href} className="min-w-0 flex-1"><Link href={i.href} aria-current={a ? "page" : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-semibold ${a ? "text-tinta" : "text-cinza"}`}>
            {a && <span className="absolute top-0 h-[3px] w-9 rounded-b bg-tinta" aria-hidden />}<X className="size-[1.375rem]" strokeWidth={a ? 2.5 : 2} aria-hidden /><span className="max-w-full truncate px-0.5">{i.nome}</span>{!!i.n && <span className="num absolute right-[calc(50%-1.6rem)] top-1.5 min-w-5 rounded-full bg-ouro px-1 text-center text-xs font-bold leading-5 text-tinta">{i.n}</span>}</Link></li>); })}</ul>
      </nav>
    </div>
  );
}
