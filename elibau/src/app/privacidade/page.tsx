import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Privacidade" };
export default function P() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 text-lg leading-relaxed">
      <p className="mb-6 rounded-xl bg-[#fff1d1] px-4 py-3 text-base font-medium text-[#6f4700]">Rascunho. O texto definitivo depende da aprovação da IBAU e de orientação jurídica.</p>
      <h1 className="text-4xl font-extrabold">Privacidade e uso dos dados</h1>
      <h2 className="mt-8 text-2xl font-bold">O que a plataforma registra</h2>
      <p className="mt-2">Nome, e-mail, celular, data de nascimento, cidade e bairro, vida na igreja (congregação, célula, líder e discipulador), contato de emergência, turma, presença, andamento dos vídeos, respostas, tarefas, notas, devolutivas e registros de acompanhamento pedagógico.</p>
      <h2 className="mt-8 text-2xl font-bold">Para que serve</h2>
      <p className="mt-2">Para matricular você, acompanhar sua formação e dar suporte. O vídeo registra só o que foi assistido e onde você parou.</p>
      <h2 className="mt-8 text-2xl font-bold">Quem pode ver</h2>
      <p className="mt-2">Você vê os seus dados. Seu facilitador vê os dados da turma dele. A coordenação vê os dados da escola. Outros alunos não veem nada seu.</p>
      <h2 className="mt-8 text-2xl font-bold">Seus pedidos</h2>
      <p className="mt-2">Para corrigir, receber uma cópia ou pedir a exclusão dos seus dados, fale com a coordenação da Escola de Liderança IBAU.</p>
      <Link href="/" className="botao mt-10">Voltar</Link>
    </main>
  );
}
