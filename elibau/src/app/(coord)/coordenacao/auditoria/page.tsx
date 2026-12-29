import type { Metadata } from "next";
import Link from "next/link";
import { Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { diaHora } from "@/lib/format";
import { ESTADO, PAPEL } from "@/lib/tipos";

export const metadata: Metadata = { title: "Histórico de alterações" };
const T: Record<string, string> = { attempts: "Envios e notas", attendance: "Presença", certificates: "Certificados", class_facilitators: "Facilitadores", completion_rules: "Regras de conclusão", enrollments: "Matrículas", grading_rules: "Pesos", interventions: "Acompanhamento", lesson_versions: "Versões de aula", lessons: "Publicação", manual_grades: "Notas manuais", pastoral_access: "Acesso pastoral", user_roles: "Perfis de acesso", activities: "Prazos e tentativas", classes: "Turmas", settings: "Alertas", encounters: "Encontros", relatorio: "Relatórios" };
const OP: Record<string, string> = { INSERT: "criou", UPDATE: "alterou", DELETE: "removeu", EXPORTACAO: "exportou", ARQUIVAMENTO: "retirou do ar" };
type J = Record<string, unknown> | null;
const CAMPO: Record<string, string> = { score: "nota", present: "presença", state: "estado", status: "situação", weight: "peso", due_at: "prazo", opens_at: "abertura", recovery_until: "recuperação", max_attempts: "tentativas", min_score: "nota mínima", min_attendance: "frequência mínima", name: "nome", title: "título", feedback: "devolutiva", active: "ativa", validated: "validada", video_ref: "vídeo", role: "perfil", participation: "participação", closed_at: "fechamento", show_answers: "gabarito", rubric: "rubrica" };
const val = (v: unknown) => v == null || v === "" ? "vazio" : v === true ? "sim" : v === false ? "não" : typeof v === "object" ? "atualizado" : ESTADO[String(v)] ?? PAPEL[String(v)] ?? String(v).slice(0, 80);
export default async function P({ searchParams }: { searchParams: Promise<{ area?: string; p?: string }> }) {
  await exigirPapel("coordenacao", "admin_tecnico");
  const f = await searchParams, area = f.area && f.area in T ? f.area : null, pg = Math.max(0, Number(f.p) || 0);
  // Anotacoes de acompanhamento nao aparecem no historico geral.
  const l = await q<{ id: number; at: Date; autor: string | null; table_name: string; operation: string; old_row: J; new_row: J; aluno: string | null }>(`select a.id,a.at,u.name autor,a.table_name,a.operation,a.old_row,a.new_row,(select name from escola.users s where s.id=(coalesce(a.new_row,a.old_row)->>'student_id')::uuid) aluno from escola.audit_log a left join escola.users u on u.id=a.actor_id where ($1::text is null or a.table_name=$1) order by a.at desc,a.id desc limit 51 offset $2`, [area, pg * 50]);
  const det = (x: (typeof l)[number]) => { if (["interventions", "pastoral_access", "relatorio"].includes(x.table_name)) return ""; if (x.operation === "UPDATE") return Object.keys(CAMPO).filter((k) => x.new_row && k in x.new_row && JSON.stringify(x.old_row?.[k]) !== JSON.stringify(x.new_row[k])).map((k) => `${CAMPO[k]}: ${val(x.old_row?.[k])} para ${val(x.new_row![k])}`).join("; "); const r = x.new_row ?? x.old_row; return ["name", "title", "role", "status", "score", "present"].filter((k) => r && r[k] != null).map((k) => `${CAMPO[k]}: ${val(r![k])}`).join("; "); };
  const h = (n: number) => `/coordenacao/auditoria?${new URLSearchParams({ ...(area ? { area } : {}), p: String(n) })}`;
  return (<><Titulo texto="Quem mudou o quê, e quando. Este registro não pode ser editado nem apagado.">Histórico</Titulo>
    <form className="mb-5 flex max-w-md gap-3"><select name="area" defaultValue={area ?? ""} aria-label="Área" className="campo"><option value="">Todas as áreas</option>{Object.entries(T).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><button className="botao botao-2">Filtrar</button></form>
    {l.length ? <ul className="bloco divide-y divide-linha px-5">{l.slice(0, 50).map((x) => <li key={x.id} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[1fr_auto]"><div className="min-w-0"><p><strong className="font-semibold">{x.autor ?? "Sistema"}</strong> {OP[x.operation] ?? x.operation} <span className="font-semibold">{T[x.table_name] ?? x.table_name}</span>{x.aluno && x.aluno !== x.autor && ` de ${x.aluno}`}</p>{det(x) && <p className="break-words text-[0.9375rem] text-cinza first-letter:uppercase">{det(x)}</p>}</div><p className="num text-[0.9375rem] text-cinza">{diaHora(x.at)}</p></li>)}</ul> : <Vazio titulo="Nenhum registro aqui" />}
    <div className="mt-4 flex gap-3">{pg > 0 && <Link className="botao botao-2" href={h(pg - 1)}>Mais recentes</Link>}{l.length > 50 && <Link className="botao botao-2" href={h(pg + 1)}>Mais antigos</Link>}</div></>);
}
