import type { Metadata } from "next";
import { pedirAcesso } from "@/actions/acesso";
import { Enviar, Form } from "@/components/form";
import { Porta } from "@/components/porta";
import { ehPortal } from "@/lib/portal";
import { Voltar } from "@/components/ui";

export const metadata: Metadata = { title: "Recuperar acesso" };
export default async function P({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const { de } = await searchParams, portal = ehPortal(de) ? de : "aluno";
  return (
    <Porta portal={portal}>
      <Voltar href={`/entrar/${portal}`}>Voltar para entrar</Voltar>
      <h1 className="text-4xl font-extrabold leading-tight">Recuperar acesso</h1>
      <p className="mt-2 text-lg text-cinza">Informe seu e-mail. A coordenação recebe o pedido e passa uma senha temporária para você.</p>
      <Form acao={pedirAcesso} className="mt-7 space-y-4" limpar>
        <div><label className="rotulo" htmlFor="email">E-mail do cadastro</label><input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" required className="campo" /></div>
        <Enviar className="botao w-full">Pedir nova senha</Enviar>
      </Form>
    </Porta>
  );
}
