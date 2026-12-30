import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Imprimir } from "@/components/imprimir";
import { Voltar } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { one } from "@/lib/db";
import { uuid } from "@/lib/pessoas";

export const metadata: Metadata = { title: "Certificado" };
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await exigirUsuario(`/certificado/${id}`);
  const c = uuid(id) ? await one<{ student_id: string; aluno: string; turma: string; period: string | null; por: string; issued_at: Date }>("select k.student_id,k.issued_at,a.name aluno,c.name turma,c.period,v.name por from escola.certificates k join escola.users a on a.id=k.student_id join escola.users v on v.id=k.validated_by join escola.classes c on c.id=k.class_id where k.id=$1", [id]) : null;
  const coord = u.roles.includes("coordenacao");
  if (!c || (c.student_id !== u.id && !coord)) notFound();
  const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long" }).format(c.issued_at);
  return (<div className="mx-auto max-w-6xl p-4 sm:p-8 print:max-w-none print:p-0"><style>{"@page{size:A4 landscape;margin:10mm}"}</style><div className="nao-imprime mb-5 flex flex-wrap items-center justify-between gap-3"><Voltar href={coord ? "/coordenacao/certificados" : "/notas"}>Voltar</Voltar><Imprimir>Imprimir ou salvar em PDF</Imprimir></div>
    <article className="relative flex min-h-[34rem] flex-col overflow-hidden bg-white p-7 shadow-xl sm:aspect-[297/210] sm:p-[6%] print:h-[188mm] print:min-h-0 print:shadow-none [print-color-adjust:exact]"><span className="absolute inset-y-0 left-0 flex w-3 flex-col sm:w-5" aria-hidden><span className="flex-1 bg-azul" /><span className="flex-1 bg-verde" /><span className="flex-1 bg-ouro" /><span className="flex-1 bg-vermelho" /></span>
      <div className="flex items-center gap-4 pl-3"><Image src="/logo-ibau.png" alt="IBAU" width={98} height={86} priority /><p className="font-display text-xl leading-tight">Escola de<br />Liderança</p></div>
      <div className="my-auto py-8 pl-3"><p className="text-lg text-cinza">Certificado de conclusão</p><h1 className="mt-2 text-4xl leading-tight sm:text-6xl">{c.aluno}</h1><p className="mt-5 max-w-3xl text-lg sm:text-xl">concluiu a Escola de Liderança da Igreja Batista do Avivamento Unido, com aprovação nas seis disciplinas dos módulos Crer, Viver e Liderar{c.period ? `, no período ${c.period}` : ""}.</p></div>
      <div className="flex flex-wrap items-end justify-between gap-8 pl-3"><p className="text-cinza">{data}</p><div className="w-72 border-t border-tinta pt-2 text-center"><p className="font-semibold">{c.por}</p><p className="text-cinza">Coordenação</p></div></div></article></div>);
}
