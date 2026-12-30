import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { entrar } from "@/actions/acesso";
import { Enviar, Form, Senha } from "@/components/form";
import { EntradaExterna } from "@/components/entrada-externa";
import { Porta } from "@/components/porta";
import { inicioDe, rotaSegura, usuarioAtual } from "@/lib/auth";
import { provedores } from "@/lib/externo";
import { areaDo, ehPortal, PORTAIS, type Portal } from "@/lib/portal";

export async function generateMetadata({ params }: { params: Promise<{ portal: string }> }): Promise<Metadata> {
  const { portal } = await params;
  return { title: ehPortal(portal) ? `Entrar, ${PORTAIS[portal].nome.toLowerCase()}` : "Entrar" };
}
const AVISO: Record<string, string> = {
  "sem-cadastro": "Este e-mail não tem cadastro na escola. Entre com o e-mail que você informou na matrícula ou fale com a coordenação.",
  oculto: "Você escolheu ocultar o seu e-mail, e assim não encontramos o seu cadastro. Tente de novo e escolha compartilhar o e-mail.",
  cancelado: "A entrada foi cancelada. Você pode tentar de novo.",
  tente: "Não foi possível confirmar a entrada. Tente de novo.",
};
const TEXTO: Record<Portal, [string, string]> = {
  aluno: ["Entre na sua jornada", "Suas aulas, práticas e notas estão aqui."],
  professor: ["Sala do professor", "Suas turmas, a chamada e as correções."],
  coordenacao: ["Coordenação da escola", "Acesso restrito à equipe da coordenação."],
};
export default async function P({ params, searchParams }: { params: Promise<{ portal: string }>; searchParams: Promise<{ volta?: string; aviso?: string }> }) {
  const { portal } = await params;
  if (!ehPortal(portal)) notFound();
  const sp = await searchParams, volta = rotaSegura(sp.volta), aviso = AVISO[sp.aviso ?? ""], u = await usuarioAtual();
  if (u) redirect(volta ?? areaDo(portal, u.roles) ?? inicioDe(u));
  const [titulo, texto] = TEXTO[portal], outros = (Object.keys(PORTAIS) as Portal[]).filter((x) => x !== portal);
  return (
    <Porta logo portal={portal}>
      <h1 className="text-4xl leading-tight">{titulo}</h1>
      <p className="mt-2 text-lg text-cinza">{volta?.startsWith("/aulas/") ? "Faça login e a aula do seu manual abre em seguida." : texto}</p>
      {aviso && <p role="alert" className="mt-4 rounded-xl bg-[#fff1d1] px-4 py-3 font-medium text-[#6f4700]">{aviso}</p>}
      <EntradaExterna provs={provedores()} volta={volta} portal={portal} />
      <Form acao={entrar} className="mt-6 space-y-4">
        <input type="hidden" name="portal" value={portal} />
        {volta && <input type="hidden" name="volta" value={volta} />}
        <div><label className="rotulo" htmlFor="email">E-mail</label><input id="email" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" required className="campo" /></div>
        <Senha id="senha" name="senha" rotulo="Senha" auto="current-password" />
        <Enviar className="botao w-full">Entrar</Enviar>
      </Form>
      <p className="mt-5 text-cinza">Esqueceu a senha ou é seu primeiro acesso? <Link href={`/recuperar?de=${portal}`} className="font-semibold text-mod underline underline-offset-4">Peça ajuda à coordenação</Link></p>
      <nav aria-label="Outras entradas" className="mt-7 flex flex-wrap gap-x-5 border-t border-linha pt-4">{outros.map((x) => <Link key={x} href={`/entrar/${x}${volta ? `?volta=${encodeURIComponent(volta)}` : ""}`} className="inline-flex min-h-11 items-center font-semibold hover:underline hover:underline-offset-4">{PORTAIS[x].sou}</Link>)}<Link href="/privacidade" className="inline-flex min-h-11 items-center text-cinza hover:underline hover:underline-offset-4">Privacidade</Link></nav>
    </Porta>
  );
}
