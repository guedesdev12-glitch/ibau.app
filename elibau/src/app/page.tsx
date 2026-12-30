import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Simbolo } from "@/components/simbolo";
import { exigirUsuario, inicioDe, usuarioAtual } from "@/lib/auth";
import { disciplinas } from "@/lib/progresso";
import { corModulo } from "@/lib/tipos";
import { PORTAIS, type Portal } from "@/lib/portal";
import escola from "../../public/logo-escola.webp";
import foto from "../../public/fotos/entrada.jpg";
import crer from "../../public/fotos/crer.jpg";
import viver from "../../public/fotos/viver.jpg";
import liderar from "../../public/fotos/liderar.jpg";
import encontro from "../../public/fotos/aulas/liderar-01.jpg";
import video from "../../public/fotos/aulas/viver-06.jpg";
import pratica from "../../public/fotos/aulas/liderar-02.jpg";
import certificado from "../../public/fotos/aulas/viver-08.jpg";
import aluno from "../../public/fotos/aulas/viver-10.jpg";
import professor from "../../public/fotos/aulas/liderar-08.jpg";
import coordenacao from "../../public/fotos/aulas/crer-04.jpg";

export const metadata: Metadata = { title: { absolute: "Escola de Liderança IBAU" }, description: "Crer, viver e liderar. O curso de formação de líderes da Igreja Batista do Avivamento Unido." };
const FOTO = [crer, viver, liderar];
const PASSOS: [StaticImageData, string, string][] = [
  [encontro, "Encontros presenciais", "Sua turma se reúne às terças ou aos domingos, com duas aulas em cada encontro."],
  [video, "Videoaulas", "Assista no celular ou no computador e volte à aula sempre que precisar."],
  [pratica, "Perguntas e práticas", "Responda sobre a aula, leve para a vida e receba o retorno do seu professor."],
  [certificado, "Certificado", "Ao concluir as seis disciplinas, você recebe o certificado da escola."],
];
const PORTA: Record<Portal, [StaticImageData, string, string]> = {
  aluno: [aluno, "mod-crer", "Aulas, práticas, notas e certificado"],
  professor: [professor, "mod-viver", "Turmas, chamada e correções"],
  coordenacao: [coordenacao, "mod-coord", "Gestão da escola"],
};
const LADO = "mx-auto w-full max-w-[100rem] px-5 sm:px-10 lg:px-14";

export default async function P() {
  if (await usuarioAtual()) redirect(inicioDe(await exigirUsuario()));
  const ds = await disciplinas(), modulos = [1, 2, 3].map((id) => ({ id, ds: ds.filter((d) => d.module_id === id) }));
  return (<div className="overflow-x-clip bg-white">
    <header className="absolute inset-x-0 top-0 z-20"><div className={`${LADO} flex h-24 items-center gap-8`}>
      <Link href="/" className="flex items-center gap-3" aria-label="Escola de Liderança IBAU"><Image src="/logo-ibau.png" alt="" width={74} height={65} priority className="w-14 sm:w-[4.25rem]" /><span className="font-display text-base leading-[1.12] sm:text-lg">Escola de<br />Liderança</span></Link>
      <nav aria-label="Página" className="ml-auto flex items-center gap-7 font-semibold"><a href="#curso" className="hover:underline hover:underline-offset-8 max-md:hidden">O curso</a><a href="#como" className="hover:underline hover:underline-offset-8 max-md:hidden">Como funciona</a><a href="#entrar" className="botao bg-marinho hover:bg-[#1b3563]">Entrar</a></nav></div></header>

    <section className="relative isolate flex min-h-[46rem] flex-col overflow-hidden bg-[#f8eeec] sm:min-h-[min(60rem,100dvh)]">
      <div className="foto-capa absolute inset-x-0 bottom-0 top-[42%] -z-10 overflow-hidden lg:left-[26%] lg:top-0"><Image src={foto} alt="Quatro amigos abraçados, olhando o pôr do sol" fill priority sizes="(min-width:1024px) 80vw, 130vw" placeholder="blur" className="respira object-cover object-[52%_100%] lg:object-[60%_100%]" /></div>
      <Simbolo className="absolute -right-24 -top-24 -z-10 w-[24rem] opacity-20 lg:-right-32 lg:-top-40 lg:w-[38rem]" />
      <div className={`${LADO} pt-32 lg:my-auto lg:pb-10 lg:pt-28`}><h1 className="entra max-w-[8ch] text-[3.75rem] leading-[.93] tracking-[-0.035em] sm:text-[6rem] lg:text-[clamp(6rem,9.4vw,10.5rem)]">Crer, viver e liderar.</h1>
        <p className="entra mt-6 max-w-md text-lg leading-snug sm:text-xl lg:mt-8" style={{ animationDelay: ".12s" }}>A escola que forma líderes na Igreja Batista do Avivamento Unido.</p>
        <div className="entra mt-7 flex flex-wrap gap-3" style={{ animationDelay: ".2s" }}><a href="#entrar" className="botao bg-marinho px-7 text-lg hover:bg-[#1b3563]">Entrar na escola<ArrowRight className="size-5" aria-hidden /></a><a href="#curso" className="botao botao-claro px-6 text-lg">Conhecer o curso<ArrowDown className="size-5" aria-hidden /></a></div></div></section>

    <section id="curso" className={`${LADO} py-20 lg:py-28`}><div className="grid gap-x-16 gap-y-4 lg:grid-cols-[1.25fr_1fr] lg:items-end"><h2 className="text-[2.5rem] leading-[1.02] sm:text-6xl">Uma caminhada em três módulos</h2><p className="text-lg text-cinza sm:text-xl">Cada módulo tem duas disciplinas, cada uma com o seu professor. Ao todo são 72 aulas, da base da fé ao cuidado com pessoas.</p></div>
      <div className="paineis mt-10 lg:mt-14">{modulos.map((m) => <article key={m.id} className={`${corModulo(m.id)} painel sobre-cor chega`} tabIndex={0}><Image src={FOTO[m.id - 1]} alt="" fill sizes="(min-width:1024px) 55vw, 100vw" placeholder="blur" className="foto-viva object-cover" /><span className="painel-veu" aria-hidden />
        <div className="relative mt-auto p-6 sm:p-9"><h3 className="text-[3.25rem] leading-none sm:text-[4.5rem]">{m.ds[0]?.modulo}</h3><p className="mt-3 max-w-md text-lg text-white/90">{m.ds[0]?.focus}</p><ul className="mt-5 max-w-md divide-y divide-white/25 border-t border-white/25">{m.ds.map((d) => <li key={d.id} className="py-3 text-lg font-semibold">{d.title}</li>)}</ul></div></article>)}</div></section>

    <section id="como" className="relative bg-fundo py-20 lg:py-28"><div className={LADO}><h2 className="max-w-3xl text-[2.5rem] leading-[1.02] sm:text-6xl">Na igreja e em casa, a mesma aula continua</h2>
      <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-14 xl:grid-cols-4">{PASSOS.map(([f, t, x], i) => <li key={t} className={`mod-crer bloco vivo chega overflow-hidden ${i % 2 ? "xl:mt-10" : ""}`}><div className="relative aspect-[4/3] overflow-hidden"><Image src={f} alt="" fill sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" placeholder="blur" className="foto-viva object-cover" /></div><div className="p-6"><h3 className="text-2xl">{t}</h3><p className="mt-2 text-lg leading-snug text-cinza">{x}</p></div></li>)}</ol></div></section>

    <section id="entrar" className="trama sobre-cor relative scroll-mt-0 py-20 text-white lg:py-28"><div className={LADO}><h2 className="text-[2.5rem] leading-[1.02] sm:text-6xl">Por onde você entra?</h2><p className="mt-4 text-lg text-white/80 sm:text-xl">Escolha a sua porta e faça o login.</p>
      <ul className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-3">{(Object.keys(PORTA) as Portal[]).map((p) => { const [f, cor, x] = PORTA[p]; return <li key={p} className="chega"><Link href={`/entrar/${p}`} className={`${cor} vivo group isolate flex min-h-[19rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-mod-fundo p-7 shadow-[0_30px_60px_-28px_#000] lg:min-h-[27rem] lg:p-9`}><Image src={f} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" placeholder="blur" className="foto-viva -z-20 object-cover" /><span className="painel-veu -z-10" aria-hidden /><span className="flex items-end justify-between gap-4"><span><span className="block font-display text-[2rem] leading-[1.05] sm:text-4xl">{PORTAIS[p].sou}</span><span className="mt-2 block text-lg text-white/90">{x}</span></span><span className="grid size-14 shrink-0 place-items-center rounded-full bg-white text-marinho transition-transform duration-300 group-hover:translate-x-1.5"><ArrowRight className="size-6" aria-hidden /></span></span></Link></li>; })}</ul>
      <p className="mt-8 text-lg text-white/80">Ainda não é aluno? Fale com a coordenação da escola na sua igreja.</p></div></section>

    <footer className="bg-[#081427] text-white"><div className={`${LADO} flex flex-wrap items-center gap-x-8 gap-y-6 py-10`}><Image src={escola} alt="Escola de Liderança IBAU" sizes="10rem" className="h-auto w-28 rounded-2xl bg-white p-2.5" /><p className="text-white/80">IBAU, Igreja Batista do Avivamento Unido</p><Link href="/privacidade" className="ml-auto inline-flex min-h-11 items-center font-semibold hover:underline hover:underline-offset-4">Privacidade</Link></div></footer>
  </div>);
}
