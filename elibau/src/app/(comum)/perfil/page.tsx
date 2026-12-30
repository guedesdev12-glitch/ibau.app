import type { Metadata } from "next";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { sair, trocarSenha } from "@/actions/acesso";
import { Enviar, Form, Senha } from "@/components/form";
import { Titulo } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { one } from "@/lib/db";
import { matricula } from "@/lib/progresso";
import { PAPEL } from "@/lib/tipos";

export const metadata: Metadata = { title: "Meu perfil" };
export default async function P() {
  const u = await exigirUsuario("/perfil");
  const m = await matricula(u.id);
  const temSenha = !!(await one("select 1 from escola.users where id=$1 and password_hash is not null", [u.id]));
  const amb = [u.roles.includes("aluno") && ["/jornada", "Ambiente do aluno"], u.roles.includes("facilitador") && ["/turmas", "Ambiente do facilitador"], u.roles.includes("coordenacao") && ["/coordenacao", "Ambiente da coordenação"]].filter((x) => !!x) as string[][];
  return (
    <div className="max-w-xl"><Titulo>{u.name}</Titulo>
      <dl className="bloco divide-y divide-linha px-5">{[["E-mail", u.email], ["Perfil", u.roles.map((r) => PAPEL[r]).join(", ")], ...(m ? [["Turma", m.name]] : [])].map(([a, b]) => <div key={a} className="flex flex-wrap justify-between gap-x-6 py-4"><dt className="text-cinza">{a}</dt><dd className="break-all font-semibold">{b}</dd></div>)}</dl>
      {amb.length > 1 && <nav aria-label="Ambientes" className="mt-6 flex flex-wrap gap-3">{amb.map(([h, n]) => <Link key={h} href={h} className="botao botao-2">{n}</Link>)}</nav>}
      <details className="bloco mt-6 px-5 py-1"><summary className="flex min-h-14 items-center font-semibold">{temSenha ? "Trocar minha senha" : "Criar uma senha"}</summary>
        <Form acao={trocarSenha} className="space-y-4 pb-5 pt-1" limpar>{temSenha && <Senha id="atual" name="atual" rotulo="Senha atual" auto="current-password" />}<Senha id="nova" name="nova" rotulo="Nova senha" auto="new-password" /><Senha id="confirma" name="confirma" rotulo="Repita a nova senha" auto="new-password" /><Enviar>Salvar nova senha</Enviar></Form></details>
      <form action={sair} className="mt-6"><button className="botao botao-2 w-full sm:w-auto"><LogOut className="size-5" aria-hidden />Sair da conta</button></form>
      <p className="mt-8"><Link href="/privacidade" className="text-cinza underline underline-offset-4">Privacidade e uso dos dados</Link></p>
    </div>);
}
