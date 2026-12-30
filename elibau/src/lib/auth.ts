import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { one, q } from "./db";

export type Role = "aluno" | "facilitador" | "coordenacao" | "admin_tecnico";
export type User = { id: string; name: string; email: string; roles: Role[]; mustChange: boolean; consented: boolean };
export const VERSAO_TERMOS = "rascunho-1";
const COOKIE = "elibau_sessao";
const DIAS = 7;
const N = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const derive = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(senha.normalize("NFKC"), sal, 32, N, (e, k) => (e ? no(e) : ok(k))));
export async function hashSenha(senha: string) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString("base64")}$${(await derive(senha, sal)).toString("base64")}`;
}
export async function confereSenha(senha: string, hash: string | null) {
  // Sem hash, calcula mesmo assim para nao revelar pelo tempo se a conta existe.
  const [, sal, chave] = (hash ?? `scrypt$${"A".repeat(24)}$${"A".repeat(44)}`).split("$");
  const alvo = Buffer.from(chave, "base64");
  const k = await derive(senha, Buffer.from(sal, "base64"));
  return !!hash && alvo.length === k.length && timingSafeEqual(alvo, k);
}
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export async function abrirSessao(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const exp = new Date(Date.now() + DIAS * 864e5);
  await q("delete from escola.sessions where user_id=$1 and expires_at < now()", [userId]);
  await q("insert into escola.sessions(token_hash,user_id,expires_at) values ($1,$2,$3)", [sha(token), userId, exp]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production" && !process.env.COOKIE_INSEGURO, sameSite: "lax", path: "/", expires: exp });
}
export async function fecharSessao() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await q("delete from escola.sessions where token_hash=$1", [sha(t)]);
  jar.delete(COOKIE);
}
export const usuarioAtual = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const u = await one<{ id: string; name: string; email: string; must: boolean; roles: Role[]; consented: boolean; visto: Date | null }>(
    `select u.id,u.name,u.email,u.must_change_password must,u.last_seen_at visto,
       array(select role::text from escola.user_roles r where r.user_id=u.id) roles,
       exists(select 1 from escola.consents c where c.user_id=u.id and c.document='privacidade' and c.version=$2) consented
     from escola.sessions s join escola.users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at>now() and u.active`, [sha(t), VERSAO_TERMOS]);
  if (!u) return null;
  if (!u.visto || Date.now() - +u.visto > 6e5) await q("update escola.users set last_seen_at=now() where id=$1", [u.id]);
  return { id: u.id, name: u.name, email: u.email, roles: u.roles, mustChange: u.must, consented: u.consented };
});
/** Exige sessao; volta para a rota pedida depois do login. */
export async function exigirUsuario(volta?: string): Promise<User> {
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar${volta ? `?volta=${encodeURIComponent(volta)}` : ""}`);
  if (u.mustChange || !u.consented) redirect(`/primeiro-acesso${volta ? `?volta=${encodeURIComponent(volta)}` : ""}`);
  return u;
}
export async function exigirPapel(...papeis: Role[]): Promise<User> {
  // Sem sessao, a pessoa cai na porta de quem usa aquela area.
  if (!(await usuarioAtual())) redirect(`/entrar/${papeis[0] === "aluno" ? "aluno" : papeis[0] === "facilitador" ? "professor" : "coordenacao"}`);
  const u = await exigirUsuario();
  if (!papeis.some((p) => u.roles.includes(p))) notFound();
  return u;
}
export const inicioDe = (u: User) =>
  u.roles.includes("coordenacao") ? "/coordenacao" : u.roles.includes("facilitador") ? "/turmas" : u.roles.includes("aluno") ? "/jornada" : "/coordenacao/pessoas";
export const rotaSegura = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(v) ? v : null);
export async function ip() {
  return ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim();
}
/** Turmas que o usuario pode acompanhar. Coordenacao ve todas; facilitador, so as atribuidas. */
export async function podeVerTurma(u: User, classId: string) {
  if (u.roles.includes("coordenacao")) return true;
  if (!u.roles.includes("facilitador")) return false;
  return !!(await one("select 1 from escola.class_facilitators where class_id=$1 and user_id=$2", [classId, u.id]));
}
export async function exigirTurma(classId: string) {
  const u = await exigirPapel("facilitador", "coordenacao");
  if (!/^[0-9a-f-]{36}$/.test(classId) || !(await podeVerTurma(u, classId))) notFound();
  return u;
}

export const hashConvite = (c: string) => createHash("sha256").update(c).digest("hex");
export async function conviteValido(c: unknown) {
  return typeof c === "string" && /^[\w-]{32,80}$/.test(c) && !!(await one("select 1 from escola.invites where token_hash=$1 and used_at is null and expires_at>now()", [hashConvite(c)]));
}
