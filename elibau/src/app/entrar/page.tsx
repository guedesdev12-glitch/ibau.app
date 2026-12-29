import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/actions/acesso";
import { Enviar, Form, Senha } from "@/components/form";
import { Porta } from "@/components/porta";
import { inicioDe, rotaSegura, usuarioAtual } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar" };
export default async function P({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const volta = rotaSegura((await searchParams).volta);
  const u = await usuarioAtual();
  if (u) redirect(volta ?? inicioDe(u));
  return (
    <Porta>
      <h1 className="text-4xl font-extrabold leading-tight">Entre na sua jornada</h1>
      <p className="mt-2 text-lg text-cinza">{volta?.startsWith("/aulas/") ? "Faça login e a aula do seu manual abre em seguida." : "Escola de Liderança IBAU."}</p>
      <Form acao={entrar} className="mt-7 space-y-4">
        {volta && <input type="hidden" name="volta" value={volta} />}
        <div><label className="rotulo" htmlFor="email">E-mail</label><input id="email" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" required className="campo" /></div>
        <Senha id="senha" name="senha" rotulo="Senha" auto="current-password" />
        <Enviar className="botao w-full">Entrar</Enviar>
      </Form>
      <p className="mt-5 text-cinza">Esqueceu a senha ou é seu primeiro acesso? <Link href="/recuperar" className="font-semibold text-azul underline underline-offset-4">Peça ajuda à coordenação</Link></p>
      <p className="mt-8 text-sm text-cinza"><Link href="/privacidade" className="underline underline-offset-4">Privacidade e uso dos dados</Link></p>
    </Porta>
  );
}
