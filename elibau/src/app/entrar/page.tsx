import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/actions/acesso";
import { Enviar, Form, Senha } from "@/components/form";
import { EntradaExterna } from "@/components/entrada-externa";
import { Porta } from "@/components/porta";
import { inicioDe, rotaSegura, usuarioAtual } from "@/lib/auth";
import { provedores } from "@/lib/externo";

export const metadata: Metadata = { title: "Entrar" };
const AVISO: Record<string, string> = {
  "sem-cadastro": "Este e-mail não tem cadastro na escola. Entre com o e-mail que você informou na matrícula ou fale com a coordenação.",
  oculto: "Você escolheu ocultar o seu e-mail, e assim não encontramos o seu cadastro. Tente de novo e escolha compartilhar o e-mail.",
  cancelado: "A entrada foi cancelada. Você pode tentar de novo.",
  tente: "Não foi possível confirmar a entrada. Tente de novo.",
};
export default async function P({ searchParams }: { searchParams: Promise<{ volta?: string; aviso?: string }> }) {
  const sp = await searchParams, volta = rotaSegura(sp.volta), aviso = AVISO[sp.aviso ?? ""];
  const u = await usuarioAtual();
  if (u) redirect(volta ?? inicioDe(u));
  return (
    <Porta logo>
      <h1 className="text-4xl font-extrabold leading-tight">Entre na sua jornada</h1>
      <p className="mt-2 text-lg text-cinza">{volta?.startsWith("/aulas/") ? "Faça login e a aula do seu manual abre em seguida." : "Escola de Liderança IBAU."}</p>
      {aviso && <p role="alert" className="mt-4 rounded-xl bg-[#fff1d1] px-4 py-3 font-medium text-[#6f4700]">{aviso}</p>}
      <EntradaExterna provs={provedores()} volta={volta} />
      <Form acao={entrar} className="mt-6 space-y-4">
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
