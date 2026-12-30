import type { Metadata } from "next";
import { enviarComunicado } from "@/actions/gestao";
import { Enviar, Form } from "@/components/form";
import { Barra, Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { diaHora } from "@/lib/format";

export const metadata: Metadata = { title: "Comunicados" };
const P0: Record<string, string> = { alunos: "Todos os alunos", facilitadores: "Todos os facilitadores", todos: "Alunos e equipe" };
export default async function P() {
  await exigirPapel("coordenacao");
  const [turmas, a] = await Promise.all([q<{ id: string; name: string }>("select id,name from escola.classes where active order by name"), q<{ id: string; title: string; body: string; audience: string; turma: string | null; autor: string; sent_at: Date; n: number; lidos: number }>("select a.*,c.name turma,u.name autor,count(n.id)::int n,count(n.read_at)::int lidos from escola.announcements a left join escola.classes c on c.id=a.class_id join escola.users u on u.id=a.author_id left join escola.notifications n on n.announcement_id=a.id group by a.id,c.name,u.name order by a.sent_at desc limit 100")]);
  return (<><Titulo texto="A mensagem aparece nos avisos de cada pessoa, dentro da plataforma.">Comunicados</Titulo><div className="grid items-start gap-6 xl:grid-cols-[1fr_1.3fr]">
    <section className="bloco p-5 sm:p-7"><h2 className="text-2xl">Novo comunicado</h2><Form acao={enviarComunicado} limpar className="mt-5 space-y-5"><label className="block"><span className="rotulo">Para</span><select name="para" className="campo"><option value="alunos">Todos os alunos</option>{turmas.map((t) => <option key={t.id} value={t.id}>{t.name} (alunos e facilitadores)</option>)}<option value="facilitadores">Todos os facilitadores</option><option value="todos">Alunos e equipe</option></select></label><label className="block"><span className="rotulo">Título</span><input name="titulo" required maxLength={120} className="campo" /></label><label className="block"><span className="rotulo">Mensagem</span><textarea name="mensagem" required rows={7} maxLength={4000} className="campo" /></label><Enviar>Enviar comunicado</Enviar></Form></section>
    <section><h2 className="mb-3 text-2xl">Enviados</h2>{a.length ? <ul className="space-y-4">{a.map((x) => <li key={x.id} className="bloco p-5 sm:p-7"><h3 className="text-xl">{x.title}</h3><p className="mt-1 text-cinza">{x.turma ?? P0[x.audience]}, {diaHora(x.sent_at)}, por {x.autor}</p><p className="mt-3 whitespace-pre-line break-words">{x.body}</p><div className="mt-4 flex items-center gap-4"><Barra v={x.n ? (x.lidos / x.n) * 100 : 0} rotulo="Pessoas que abriram os avisos" /><span className="num whitespace-nowrap text-cinza">{x.lidos} de {x.n} leram</span></div></li>)}</ul> : <Vazio titulo="Nenhum comunicado enviado" />}</section></div></>);
}
