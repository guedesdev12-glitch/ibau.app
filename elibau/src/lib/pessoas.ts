import "server-only";
import { randomInt } from "node:crypto";
import { hashSenha, type Role } from "./auth";
import { one, type Db } from "./db";
import { hoje } from "./format";
import { digitos } from "./zap";
import type { Detalhes, Retorno } from "./tipos";

export type ComSenhas = Retorno & { senhas?: { nome: string; email: string; senha: string; fone?: string }[] };
export const texto = (f: FormData, k: string, n = 20000) => String(f.get(k) ?? "").trim().slice(0, n);
export const senhaTemporaria = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from({ length: 10 }, () => a[randomInt(a.length)]).join(""); };
export const emailOk = (e: string) => /^[^\s@;,]+@[^\s@;,]+\.[^\s@;,]+$/.test(e);
export const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);

export async function pessoa(db: Db, nome: string, email: string, papel: Role) {
  const ja = await one<{ id: string }>("select id from escola.users where lower(email)=lower($1)", [email], db);
  const senha = ja ? null : senhaTemporaria();
  const id = ja?.id ?? (await one<{ id: string }>("insert into escola.users(name,email,password_hash) values ($1,lower($2),$3) returning id", [nome, email, await hashSenha(senha!)], db))!.id;
  await db.query("insert into escola.user_roles(user_id,role) values ($1,$2) on conflict do nothing", [id, papel]);
  return { id, senha };
}
export type DadosFicha = { fone: string | null; nasc: string | null; cidade: string | null; congregacao: string | null; celula: string | null; lider: string | null; liderFone: string | null; discipulador: string | null; discipuladorFone: string | null; responsavel: string | null; detalhes: Detalhes };
export const FICHA_VAZIA: DadosFicha = { fone: null, nasc: null, cidade: null, congregacao: null, celula: null, lider: null, liderFone: null, discipulador: null, discipuladorFone: null, responsavel: null, detalhes: {} };
/** Le e confere a ficha enviada. Devolve uma mensagem quando algo precisa ser corrigido. */
export function lerFicha(f: FormData, completa = false): DadosFicha | string {
  const bruto = texto(f, "fone", 30), fone = bruto ? digitos(bruto) : null, nasc = texto(f, "nascimento", 10) || null, v = (k: string, n = 120) => texto(f, k, n) || null;
  if (bruto && !fone) return "Confira o celular: use DDD e número.";
  if (nasc && (!/^\d{4}-\d\d-\d\d$/.test(nasc) || Number.isNaN(+new Date(nasc)) || nasc < "1920-01-01" || nasc > hoje())) return "Confira a data de nascimento.";
  if (completa && (!fone || !nasc)) return "Preencha o celular e a data de nascimento.";
  const maior = nasc && `${+nasc.slice(0, 4) + 18}${nasc.slice(4)}` <= hoje();
  const responsavel = nasc && !maior ? v("responsavel", 160) : null;
  if (nasc && !maior && !responsavel) return "Para menores de 18 anos, informe o responsável com telefone.";
  const lider = v("lider"), discipulador = v("discipulador");
  if (!lider || lider.length < 3) return "Informe quem é o líder.";
  if (!discipulador || discipulador.length < 3) return "Informe quem é o discipulador.";
  const outros: Record<string, string | null> = {};
  for (const [k, nome] of [["lider_fone", "do líder"], ["discipulador_fone", "do discipulador"], ["emergencia_fone", "do contato de emergência"]]) {
    const b = texto(f, k, 30); outros[k] = b ? digitos(b) : null;
    if (b && !outros[k]) return `Confira o celular ${nome}: use DDD e número.`;
  }
  const ano = texto(f, "membro_desde", 4);
  if (ano && !(/^(19|20)\d\d$/.test(ano) && ano <= hoje().slice(0, 4))) return "Confira o ano em que o aluno se tornou membro.";
  const detalhes = Object.fromEntries(Object.entries({ bairro: v("bairro"), estado_civil: v("estado_civil", 20), batizado: v("batizado", 5), membro_desde: ano, ministerio: v("ministerio"), emergencia_nome: v("emergencia_nome"), emergencia_fone: outros.emergencia_fone }).filter(([, x]) => x)) as Detalhes;
  return { fone, nasc, cidade: v("cidade"), congregacao: v("congregacao"), celula: v("celula"), lider, liderFone: outros.lider_fone, discipulador, discipuladorFone: outros.discipulador_fone, responsavel, detalhes };
}
export const gravarFicha = (db: Db, id: string, d: DadosFicha, notas: string | null | undefined, autor: string) => db.query(`insert into escola.profiles(user_id,phone,birth_date,city,congregation,cell,leader,guardian,notes,updated_by,leader_phone,discipler,discipler_phone,details) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$12,$13,$14,$15)
  on conflict (user_id) do update set phone=excluded.phone,birth_date=excluded.birth_date,city=excluded.city,congregation=excluded.congregation,cell=excluded.cell,leader=excluded.leader,guardian=excluded.guardian,leader_phone=excluded.leader_phone,discipler=excluded.discipler,discipler_phone=excluded.discipler_phone,details=excluded.details,notes=case when $11 then excluded.notes else escola.profiles.notes end,updated_by=excluded.updated_by,updated_at=now()`,
  [id, d.fone, d.nasc, d.cidade, d.congregacao, d.celula, d.lider, d.responsavel, notas ?? null, autor, notas !== undefined, d.liderFone, d.discipulador, d.discipuladorFone, JSON.stringify(d.detalhes)]);
/** Matricula respeitando as vagas da turma. Devolve erro em texto ou null. */
export async function matricularEm(db: Db, classId: string, studentId: string): Promise<string | null> {
  const c = await one<{ active: boolean; capacity: number | null }>("select active,capacity from escola.classes where id=$1 for update", [classId], db);
  if (!c?.active) return "Esta turma não está ativa.";
  if (await one("select 1 from escola.enrollments where class_id=$1 and student_id=$2 and status='ativa'", [classId, studentId], db)) return null;
  const n = (await one<{ n: number }>("select count(*)::int n from escola.enrollments where class_id=$1 and status='ativa'", [classId], db))!.n;
  if (c.capacity && n >= c.capacity) return `A turma está cheia: ${c.capacity} vagas.`;
  await db.query("insert into escola.enrollments(class_id,student_id) values ($1,$2) on conflict (class_id,student_id) do update set status='ativa'", [classId, studentId]);
  // Quem ja estudou em outra turma nao precisa assistir de novo.
  await db.query(`insert into escola.video_progress(class_id,student_id,lesson_id,lesson_version_id,started_at,last_second,watched_percent,completed_at,segments,updated_at)
    select distinct on (lesson_id) $1,student_id,lesson_id,lesson_version_id,started_at,last_second,watched_percent,completed_at,segments,updated_at from escola.video_progress where student_id=$2 and class_id<>$1
    order by lesson_id,completed_at nulls last,watched_percent desc on conflict do nothing`, [classId, studentId]);
  return null;
}
