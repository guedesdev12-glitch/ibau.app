"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, BadgeCheck, Bell, CalendarDays, ChevronDown, ClipboardList, GraduationCap, Megaphone, Menu, X as Fechar, BookOpenText, ChartNoAxesColumn, ClipboardCheck, Clapperboard, House, LayoutDashboard, LibraryBig, LogOut, QrCode, Route, ScrollText, SlidersHorizontal, UserRound, Users, UsersRound } from "lucide-react";
import { MarcaDagua } from "./simbolo";
import { sair } from "@/actions/acesso";

const I = { inicio: House, trilha: Route, notas: Award, perfil: UserRound, turmas: UsersRound, correcoes: ClipboardCheck, painel: LayoutDashboard, curriculo: LibraryBig, pessoas: Users, regras: SlidersHorizontal, relatorios: ChartNoAxesColumn, qr: QrCode, auditoria: ScrollText, aulas: BookOpenText, alunos: GraduationCap, inscricoes: ClipboardList, calendario: CalendarDays, comunicados: Megaphone, certificados: BadgeCheck, videos: Clapperboard };
const GRUPO: Record<string, typeof House> = { Pessoas: UsersRound, Ensino: BookOpenText, Acompanhamento: ChartNoAxesColumn, Ajustes: SlidersHorizontal };
export type Item = { href: string; nome: string; icone: keyof typeof I; n?: number; so?: "mesa"; grupo?: string };

export function Casca({ itens, areas, nome, sigla, avisos, demo, children }: { itens: Item[]; areas: { href: string; nome: string; ativa: boolean }[]; nome: string; sigla: string; avisos: number; demo: boolean; children: React.ReactNode }) {
  const p = usePathname();
  const [menu, setMenu] = useState(false);
  const ativo = (h: string) => (h === "/coordenacao" ? p === h : p === h || p.startsWith(`${h}/`));
  // Uma gaveta por vez; ao mudar de tela, abre a gaveta onde a pessoa esta.
  const atual = itens.find((i) => i.grupo && ativo(i.href))?.grupo ?? "";
  const [aberta, setAberta] = useState(atual);
  useEffect(() => { if (atual) setAberta(atual); }, [atual, p]);
  const sino = (
    <Link href="/avisos" className="relative grid size-11 place-items-center rounded-full hover:bg-black/5 lg:hover:bg-white/10" aria-label={avisos ? `Avisos, ${avisos} não lidos` : "Avisos"}>
      <Bell className="size-[1.375rem]" aria-hidden />{avisos > 0 && <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-vermelho px-1 text-xs font-bold leading-5 text-white">{avisos > 9 ? "9+" : avisos}</span>}
    </Link>
  );
  const muitos = itens.length > 5, celular = muitos ? itens.filter((i) => i.so !== "mesa").slice(0, 4) : itens;
  const grupos = [...new Set(itens.map((i) => i.grupo ?? ""))];
  const alterna = (g: string) => setAberta((x) => (x === g ? "" : g));
  const linha = (i: Item, dentro: boolean) => { const X = I[i.icone], a = ativo(i.href); return (
    <li key={i.href}><Link href={i.href} onClick={() => setMenu(false)} aria-current={a ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition-colors ${dentro ? "lg:min-h-10" : ""} ${a ? "bg-white font-semibold text-marinho shadow-[0_6px_18px_-8px_rgb(0_0_0/.6)]" : "text-white/80 hover:bg-white/10 hover:text-white"}`}>{dentro ? null : <X className="size-5 shrink-0" aria-hidden />}<span className="min-w-0 truncate">{i.nome}</span>{!!i.n && <span className="num ml-auto rounded-full bg-ouro px-2 text-sm font-bold text-tinta">{i.n}</span>}</Link></li>); };
  const lista = (<nav aria-label="Principal" className="space-y-1">{grupos.map((g) => { const its = itens.filter((i) => (i.grupo ?? "") === g);
    if (!g) return <ul key="soltos" className="space-y-1">{its.map((i) => linha(i, false))}</ul>;
    const G = GRUPO[g] ?? LibraryBig, abre = aberta === g, dentro = its.some((i) => ativo(i.href)), soma = its.reduce((t, i) => t + (i.n ?? 0), 0);
    return (<div key={g} className={`rounded-2xl transition-colors ${abre ? "bg-white/[.06]" : ""}`}>
      <button type="button" aria-expanded={abre} onClick={() => alterna(g)} className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left font-medium transition-colors hover:text-white ${abre ? "" : "hover:bg-white/10"} ${abre || dentro ? "font-semibold text-white" : "text-white/80"}`}><G className="size-5 shrink-0" aria-hidden />{g}{!abre && soma > 0 && <span className="num ml-auto rounded-full bg-ouro px-2 text-sm font-bold text-tinta">{soma}</span>}<ChevronDown className={`size-4 shrink-0 text-white/55 transition-transform duration-300 ${!abre && soma > 0 ? "" : "ml-auto"} ${abre ? "rotate-180" : ""}`} aria-hidden /></button>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${abre ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`} inert={!abre}><div className="overflow-hidden"><ul className="ml-[1.35rem] space-y-0.5 border-l border-white/15 pb-2 pl-2 pr-2">{its.map((i) => linha(i, true))}</ul></div></div>
    </div>); })}</nav>);
  const rodape = (<div className="pt-6 lg:pt-0">
    {areas.length > 1 && <div className="mb-4 px-3"><p className="mb-1 text-[0.8125rem] text-white/55">Trocar de ambiente</p>{areas.map((a) => <Link key={a.href} href={a.href} onClick={() => setMenu(false)} className={`block py-1.5 font-medium ${a.ativa ? "text-white" : "text-white/75 hover:text-white hover:underline"}`}>{a.nome}{a.ativa && " (atual)"}</Link>)}</div>}
    <div className="flex items-center gap-1 border-t border-white/12 pt-4"><Link href="/perfil" onClick={() => setMenu(false)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 hover:bg-white/10"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-ouro text-sm font-bold text-tinta" aria-hidden>{sigla}</span><span className="min-w-0 leading-tight"><span className="block truncate font-semibold">{nome}</span><span className="text-sm text-white/60">Meu perfil</span></span></Link>
      <form action={sair}><button className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="Sair"><LogOut className="size-5" aria-hidden /></button></form></div></div>);
  const marca = <Link href="/" onClick={() => setMenu(false)} className="flex items-center gap-2.5"><Image src="/logo-ibau-branco.png" alt="IBAU" width={56} height={49} priority /><span className="font-display text-base leading-tight">Escola de<br />Liderança</span></Link>;
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.25rem_1fr]">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3">Pular para o conteúdo</a>
      <aside className="sobre-cor nao-imprime sticky top-0 trama hidden h-dvh flex-col px-3 pb-3 pt-5 text-white lg:flex">
        <MarcaDagua className="inset-x-0 bottom-0" /><div className="mb-5 flex items-center justify-between pl-1">{marca}{sino}</div><div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2 [scrollbar-color:rgb(255_255_255/.25)_transparent] [scrollbar-width:thin]">{lista}</div>{rodape}
      </aside>
      {menu && <div role="dialog" aria-modal="true" aria-label="Menu" className="sobre-cor fixed inset-0 z-40 trama flex flex-col overflow-y-auto px-5 pb-8 pt-4 text-white lg:hidden" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
        <div className="mb-6 flex items-center justify-between">{marca}<button type="button" autoFocus onClick={() => setMenu(false)} aria-label="Fechar menu" className="grid size-12 place-items-center rounded-full hover:bg-white/10"><Fechar className="size-6" aria-hidden /></button></div>{lista}<div className="relative mt-auto"><MarcaDagua className="-inset-x-5 -bottom-8" />{rodape}</div></div>}
      <div className="min-w-0">
        <header className="nao-imprime sticky top-0 z-20 flex h-16 items-center gap-1 border-b border-linha bg-white px-4 pt-[env(safe-area-inset-top)] lg:hidden">
          <Link href="/" className="mr-auto flex items-center gap-2.5"><Image src="/logo-ibau.png" alt="IBAU" width={52} height={46} priority /><span className="font-display text-[0.9375rem] leading-[1.1]">Escola de<br />Liderança</span></Link>
          {sino}<Link href="/perfil" aria-label="Meu perfil" className="grid size-11 place-items-center"><span className="grid size-9 place-items-center rounded-full bg-marinho text-[0.8125rem] font-bold text-white">{sigla}</span></Link>
        </header>
        {demo && <p className="nao-imprime bg-ouro px-4 py-2 text-center text-sm font-semibold text-tinta">Demonstração: pessoas, vídeos e textos fictícios.</p>}
        <main id="conteudo" className="mx-auto w-full max-w-[100rem] px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-8 2xl:px-14">{children}</main>
      </div>
      <nav aria-label="Principal" className="nao-imprime fixed inset-x-0 bottom-0 z-20 border-t border-linha bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto flex max-w-lg">{celular.map((i) => { const X = I[i.icone], a = ativo(i.href); return (
          <li key={i.href} className="min-w-0 flex-1"><Link href={i.href} aria-current={a ? "page" : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-semibold ${a ? "text-azul" : "text-cinza"}`}>
            {a && <span className="absolute top-0 h-[3px] w-9 rounded-b bg-azul" aria-hidden />}<X className="size-[1.375rem]" strokeWidth={a ? 2.5 : 2} aria-hidden /><span className="max-w-full truncate px-0.5">{i.nome}</span>{!!i.n && <span className="num absolute right-[calc(50%-1.6rem)] top-1.5 min-w-5 rounded-full bg-ouro px-1 text-center text-xs font-bold leading-5 text-tinta">{i.n}</span>}</Link></li>); })}{muitos && <li className="min-w-0 flex-1"><button type="button" onClick={() => setMenu(true)} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[0.8125rem] font-semibold text-cinza"><Menu className="size-[1.375rem]" aria-hidden />Menu</button></li>}</ul>
      </nav>
    </div>
  );
}
