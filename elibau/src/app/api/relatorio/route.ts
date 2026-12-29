import { podeVerTurma, usuarioAtual } from "@/lib/auth";
import { q } from "@/lib/db";
import { relatorioTurma } from "@/lib/relatorio";

const cel = (v: unknown) => { let s = v == null ? "" : typeof v === "number" ? v.toFixed(1).replace(".", ",") : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
export async function GET(req: Request) {
  const u = await usuarioAtual(), p = new URL(req.url).searchParams, turma = p.get("turma") ?? "", d = Number(p.get("disciplina"));
  if (!u || u.mustChange || !u.consented) return new Response("Entre para continuar", { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(turma) || !(d >= 1 && d <= 6) || !(await podeVerTurma(u, turma))) return new Response("Sem permissão", { status: 403 });
  const r = await relatorioTurma(turma, d);
  await q("insert into escola.audit_log(actor_id,table_name,operation,new_row) values ($1,'relatorio','EXPORTACAO',$2)", [u.id, JSON.stringify({ turma, disciplina: d, linhas: r.length })]);
  const csv = [["Nome", "E-mail", "Situação", "Motivos", "Frequência (%)", "Aulas concluídas", "Aulas publicadas", "Pendências", "Média nas questões", "Nota", "Nota fechada"], ...r.map((x) => [x.nome, x.email, x.situacao, x.motivos, x.frequencia, String(x.concluidas), String(x.publicadas), String(x.pendencias), x.questoes, x.nota, x.fechada ? "sim" : "parcial"])].map((l) => l.map(cel).join(";")).join("\r\n");
  return new Response("\ufeff" + csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="relatorio-elibau.csv"', "cache-control": "no-store" } });
}
