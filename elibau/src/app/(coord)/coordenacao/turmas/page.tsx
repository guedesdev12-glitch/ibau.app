import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { criarTurma } from "@/actions/coordenacao";
import { Enviar, Form } from "@/components/form";
import { Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { plural } from "@/lib/format";

export const metadata: Metadata = { title: "Turmas" };
export default async function P() {
  await exigirPapel("coordenacao");
  const t = await q<{ id: string; name: string; period: string | null; active: boolean; n: number; fac: string | null }>("select c.*,(select count(*)::int from escola.enrollments e where e.class_id=c.id and e.status='ativa') n,(select string_agg(distinct u.name,', ') from escola.class_facilitators f join escola.users u on u.id=f.user_id where f.class_id=c.id) fac from escola.classes c order by active desc,name");
  return (<><Titulo>Turmas</Titulo><div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
    {t.length ? <ul className="bloco divide-y divide-linha px-5">{t.map((x) => <li key={x.id}><Link href={`/coordenacao/turmas/${x.id}`} className="flex items-center gap-4 py-4 hover:text-azul"><span className="flex-1"><span className="block text-lg font-semibold">{x.name}{!x.active && " (encerrada)"}</span><span className="text-cinza">{[x.period, plural(x.n, "aluno", "alunos"), x.fac ?? "sem facilitador"].filter(Boolean).join(", ")}</span></span><ChevronRight className="size-5 text-cinza" aria-hidden /></Link></li>)}</ul> : <Vazio titulo="Crie a primeira turma">Depois é só matricular os alunos e atribuir um facilitador.</Vazio>}
    <section className="bloco p-5 sm:p-7"><h2 className="text-xl font-bold">Nova turma</h2><Form acao={criarTurma} className="mt-4 space-y-4"><label className="block"><span className="rotulo">Nome</span><input name="nome" required className="campo" /></label><label className="block"><span className="rotulo">Período (opcional)</span><input name="periodo" placeholder="1º semestre de 2027" className="campo" /></label><Enviar>Criar turma</Enviar></Form></section></div></>);
}
