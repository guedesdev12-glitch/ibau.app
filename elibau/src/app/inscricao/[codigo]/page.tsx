import type { Metadata } from "next";
import Link from "next/link";
import { inscrever } from "@/actions/gestao";
import { CamposAluno } from "@/components/campos-aluno";
import { Inscricao } from "@/components/inscricao";
import { Porta } from "@/components/porta";
import { one } from "@/lib/db";
import { diaLongo } from "@/lib/format";

export const metadata: Metadata = { title: "Inscrição", robots: { index: false } };
export default async function P({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const t = /^[\w-]{8,40}$/.test(codigo) ? await one<{ name: string; schedule: string | null; place: string | null; starts_on: string | null; cheia: boolean }>("select name,schedule,place,starts_on,coalesce(capacity<=(select count(*) from escola.enrollments e where e.class_id=c.id and e.status='ativa'),false) cheia from escola.classes c where signup_code=$1 and active", [codigo]) : null;
  if (!t) return <Porta><h1 className="text-3xl">Inscrições encerradas</h1><p className="mt-3 text-lg text-cinza">Este link não recebe mais inscrições. Fale com a coordenação da escola.</p></Porta>;
  return (<Porta><h1 className="text-3xl">Inscrição</h1><p className="mt-2 text-lg"><strong className="font-semibold">{t.name}</strong><span className="block text-cinza">{[t.schedule, t.place, t.starts_on && `início em ${diaLongo(t.starts_on).split(", ")[1]}`].filter(Boolean).join(", ")}</span></p>{t.cheia && <p className="mt-4 rounded-xl bg-[#fff1d1] px-3.5 py-3 text-[#6f4700]">A turma está completa agora. Você pode se inscrever e a coordenação avisa se abrir vaga.</p>}
    <Inscricao acao={inscrever.bind(null, codigo)}><label className="block"><span className="rotulo">Nome completo</span><input name="nome" required autoComplete="name" maxLength={120} className="campo" /></label><label className="block"><span className="rotulo">E-mail</span><input name="email" type="email" required autoComplete="email" maxLength={200} className="campo" /></label><CamposAluno publico /><div className="hidden" aria-hidden><input name="site" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex cursor-pointer gap-3"><input type="checkbox" name="aceite" required className="mt-1 size-5 shrink-0 accent-[#0b4da6]" /><span>Li o <Link href="/privacidade" target="_blank" className="font-semibold text-azul underline underline-offset-4">aviso de privacidade</Link> e concordo que a escola use estes dados para a minha matrícula.</span></label></Inscricao></Porta>);
}
