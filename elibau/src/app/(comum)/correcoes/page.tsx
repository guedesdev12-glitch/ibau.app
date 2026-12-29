import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { diaHora, plural } from "@/lib/format";

export const metadata: Metadata = { title: "Correções" };
export default async function P({ searchParams }: { searchParams: Promise<{ feito?: string }> }) {
  const u = await exigirPapel("facilitador", "coordenacao");
  const n = await q<{ id: string; name: string; title: string; kind: string; submitted_at: Date; turma: string }>(`select t.id,u.name,v.title,a.kind,t.submitted_at,c.name turma from escola.attempts t join escola.activities a on a.id=t.activity_id join escola.lessons l on l.id=a.lesson_id join escola.lesson_versions v on v.id=t.lesson_version_id join escola.users u on u.id=t.student_id join escola.classes c on c.id=t.class_id
    where t.score is null and t.invalidated_reason is null and ($2 or exists(select 1 from escola.class_facilitators f where f.class_id=t.class_id and f.subject_id=l.subject_id and f.user_id=$1)) order by t.submitted_at limit 200`, [u.id, u.roles.includes("coordenacao")]);
  return (<div className="max-w-3xl"><Titulo texto={n.length ? `${plural(n.length, "envio espera", "envios esperam")} sua devolutiva. Os mais antigos vêm primeiro.` : undefined}>Correções</Titulo>
    {(await searchParams).feito && <p role="status" className="mb-4 rounded-xl bg-[#e5f4ec] px-4 py-3 font-medium text-[#00542a]">Devolutiva enviada. O aluno já foi avisado.</p>}
    {n.length ? <ul className="bloco divide-y divide-linha px-5">{n.map((x) => <li key={x.id}><Link href={`/correcoes/${x.id}`} className="flex items-center gap-4 py-4 hover:text-azul"><span className="min-w-0 flex-1"><span className="block font-semibold">{x.name}</span><span className="block text-cinza">{x.kind === "questionario" ? "Questões" : "Prática"} de {x.title}</span><span className="num text-sm text-cinza">{x.turma}, {diaHora(x.submitted_at)}</span></span><ChevronRight className="size-5 shrink-0 text-cinza" aria-hidden /></Link></li>)}</ul> : <Vazio titulo="Tudo corrigido">Quando um aluno enviar uma prática ou resposta aberta, ela aparece aqui.</Vazio>}</div>);
}
