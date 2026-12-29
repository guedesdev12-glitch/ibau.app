import type { Metadata } from "next";
import Link from "next/link";
import { ativarConvite } from "@/actions/acesso";
import { Enviar, Form, Senha } from "@/components/form";
import { Porta } from "@/components/porta";
import { conviteValido } from "@/lib/auth";

export const metadata: Metadata = { title: "Criar acesso", referrer: "no-referrer" };
export default async function P({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  if (!(await conviteValido(c))) return <Porta><h1 className="text-4xl font-extrabold leading-tight">Este convite não vale mais</h1><p className="mt-3 text-lg text-cinza">Ele já foi usado ou venceu. Se você já criou o seu acesso, é só entrar.</p><Link href="/entrar" className="botao mt-6 w-full">Entrar</Link></Porta>;
  return (
    <Porta>
      <h1 className="text-4xl font-extrabold leading-tight">Crie o seu acesso</h1>
      <p className="mt-2 text-lg text-cinza">Você vai entrar como coordenação e poderá montar aulas, turmas e equipe.</p>
      <Form acao={ativarConvite} className="mt-6 space-y-4">
        <input type="hidden" name="c" value={c} />
        <div><label className="rotulo" htmlFor="nome">Nome completo</label><input id="nome" name="nome" autoComplete="name" required className="campo" /></div>
        <div><label className="rotulo" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" required className="campo" /></div>
        <Senha id="nova" name="nova" rotulo="Senha (mínimo de 8 caracteres)" auto="new-password" />
        <Senha id="confirma" name="confirma" rotulo="Repita a senha" auto="new-password" />
        <label className="flex cursor-pointer gap-3 py-1"><input type="checkbox" name="aceite" className="mt-0.5 size-6 shrink-0 accent-[#0b4da6]" /><span>Li o <Link href="/privacidade" target="_blank" className="font-semibold text-azul underline underline-offset-4">aviso de privacidade</Link>.</span></label>
        <Enviar className="botao w-full">Criar acesso e entrar</Enviar>
      </Form>
    </Porta>
  );
}
