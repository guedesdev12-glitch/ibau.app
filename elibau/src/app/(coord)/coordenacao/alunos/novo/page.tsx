import type { Metadata } from "next";
import { criarAluno } from "@/actions/gestao";
import { CamposAluno } from "@/components/campos-aluno";
import { Enviar, Form } from "@/components/form";
import { Titulo, Voltar } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Cadastrar aluno" };
export default async function P({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  await exigirPapel("coordenacao");
  const { turma } = await searchParams;
  const t = await q<{ id: string; name: string; capacity: number | null; n: number }>("select c.id,c.name,c.capacity,(select count(*)::int from escola.enrollments e where e.class_id=c.id and e.status='ativa') n from escola.classes c where active order by name");
  const nomes = (await q<{ n: string }>("select n from (select leader n from escola.profiles union select discipler from escola.profiles) x where n is not null order by 1 limit 500")).map((x) => x.n);
  const volta = turma && t.some((x) => x.id === turma);
  return (<><Voltar href={volta ? `/coordenacao/turmas/${turma}` : "/coordenacao/alunos"}>{volta ? t.find((x) => x.id === turma)!.name : "Alunos"}</Voltar><Titulo texto="Nome, e-mail, líder e discipulador são obrigatórios. O resto você pode completar depois.">Cadastrar aluno</Titulo>
    <Form acao={criarAluno} limpar className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]"><section className="bloco p-5 sm:p-8"><h2 className="text-2xl">Dados do aluno</h2><div className="mt-5 grid gap-5 sm:grid-cols-2"><label className="block sm:col-span-2"><span className="rotulo">Nome completo</span><input name="nome" required minLength={3} maxLength={120} autoComplete="off" className="campo" /></label><label className="block sm:col-span-2"><span className="rotulo">E-mail</span><span className="mb-2 block text-[0.9375rem] text-cinza">É com ele que o aluno entra na plataforma.</span><input name="email" type="email" required maxLength={200} autoComplete="off" className="campo" /></label><CamposAluno nomes={nomes} /></div></section>
      <section className="bloco space-y-5 p-5 sm:p-8"><h2 className="text-2xl">Matrícula</h2><label className="block"><span className="rotulo">Turma</span><select name="turma" defaultValue={volta ? turma : ""} className="campo"><option value="">Matricular depois</option>{t.map((x) => <option key={x.id} value={x.id} disabled={!!x.capacity && x.n >= x.capacity}>{x.name}{x.capacity ? (x.n >= x.capacity ? " (cheia)" : ` (${x.capacity - x.n} vagas livres)`) : ""}</option>)}</select></label><label className="block"><span className="rotulo">Observações da secretaria (opcional)</span><span className="mb-2 block text-[0.9375rem] text-cinza">Não escreva aqui assuntos pastorais. Eles têm lugar reservado na ficha.</span><textarea name="observacoes" rows={4} maxLength={2000} className="campo" /></label></section></div>
      <Enviar>Cadastrar aluno</Enviar></Form></>);
}
