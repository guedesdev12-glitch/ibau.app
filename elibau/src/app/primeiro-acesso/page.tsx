import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { primeiroAcesso } from "@/actions/acesso";
import { Enviar, Form, Senha } from "@/components/form";
import { Porta } from "@/components/porta";
import { inicioDe, rotaSegura, usuarioAtual } from "@/lib/auth";
import { primeiro } from "@/lib/format";

export const metadata: Metadata = { title: "Primeiro acesso" };
export default async function P({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  const volta = rotaSegura((await searchParams).volta);
  if (!u.mustChange && u.consented) redirect(volta ?? inicioDe(u));
  return (
    <Porta>
      <h1 className="text-4xl font-extrabold leading-tight">Olá, {primeiro(u.name)}</h1>
      <p className="mt-2 text-lg text-cinza">{u.mustChange ? "Crie uma senha só sua para continuar." : "Falta só um passo para continuar."}</p>
      <Form acao={primeiroAcesso} className="mt-7 space-y-4">
        {volta && <input type="hidden" name="volta" value={volta} />}
        {u.mustChange && <><Senha id="nova" name="nova" rotulo="Nova senha (mínimo de 8 caracteres)" auto="new-password" /><Senha id="confirma" name="confirma" rotulo="Repita a nova senha" auto="new-password" /></>}
        {!u.consented && <label className="flex cursor-pointer gap-3 py-1"><input type="checkbox" name="aceite" className="mt-0.5 size-6 shrink-0 accent-[#0b4da6]" /><span>Li o <Link href="/privacidade" target="_blank" className="font-semibold text-azul underline underline-offset-4">aviso de privacidade</Link> e sei quais dados a escola registra.</span></label>}
        <Enviar className="botao w-full">Continuar</Enviar>
      </Form>
    </Porta>
  );
}
