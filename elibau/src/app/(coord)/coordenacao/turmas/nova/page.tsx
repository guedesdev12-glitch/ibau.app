import type { Metadata } from "next";
import { novaTurma } from "@/actions/gestao";
import { CamposTurma } from "@/components/campos-turma";
import { FotoModulo } from "@/components/capa";
import { Enviar, Form } from "@/components/form";
import { Titulo, Voltar } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { disciplinas } from "@/lib/progresso";

export const metadata: Metadata = { title: "Nova turma" };
export default async function P() {
  await exigirPapel("coordenacao");
  const [ds, profs] = await Promise.all([disciplinas(), q<{ id: string; name: string }>("select u.id,u.name from escola.users u join escola.user_roles r on r.user_id=u.id where r.role='facilitador' and u.active order by u.name")]);
  return (<><Voltar href="/coordenacao/turmas">Turmas</Voltar><Titulo>Nova turma</Titulo><div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]"><section className="bloco min-w-0 p-5 sm:p-8"><Form acao={novaTurma}><CamposTurma ds={ds} profs={profs} /><div className="mt-7"><Enviar>Criar turma</Enviar></div></Form></section>
    <aside className="sobre-cor relative overflow-hidden rounded-bloco bg-mod-fundo text-white mod-viver"><FotoModulo modulo={2} tamanhos="(min-width:1280px) 35vw, 100vw" /><div className="relative p-6 sm:p-8"><h2 className="text-2xl">Depois de criar</h2><ol className="mt-4 list-decimal space-y-3 pl-5 text-lg marker:font-semibold"><li>Matricule os alunos, um a um ou por lista.</li><li>Monte o calendário do módulo de uma vez, com a aula de cada disciplina em cada encontro.</li><li>Se quiser, abra um link para as pessoas se inscreverem.</li></ol></div></aside></div></>);
}
