"use server";
import { redirect } from "next/navigation";
import { one, q, notify, pool, tx } from "@/lib/db";
import { abrirSessao, confereSenha, conviteValido, hashConvite, fecharSessao, hashSenha, inicioDe, ip, rotaSegura, usuarioAtual, VERSAO_TERMOS } from "@/lib/auth";
import { areaDo } from "@/lib/portal";
import type { Retorno } from "@/lib/tipos";

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function entrar(_: Retorno, f: FormData): Promise<Retorno> {
  const email = texto(f, "email").toLowerCase().slice(0, 200), senha = String(f.get("senha") ?? "").slice(0, 200), de = await ip();
  if (!email || !senha) return { erro: "Preencha e-mail e senha." };
  const t = await one<{ e: number; i: number }>(`select count(*) filter (where email=$1)::int e, count(*) filter (where ip=$2 and $2<>'')::int i
    from escola.login_attempts where not ok and at > now()-interval '15 minutes' and (email=$1 or ip=$2)`, [email, de]);
  if (t!.e >= 6 || t!.i >= 30) return { erro: "Muitas tentativas. Aguarde 15 minutos e tente de novo." };
  const u = await one<{ id: string; password_hash: string | null; active: boolean }>("select id,password_hash,active from escola.users where lower(email)=$1", [email]);
  const ok = (await confereSenha(senha, u?.password_hash ?? null)) && !!u?.active;
  await q("insert into escola.login_attempts(email,ip,ok) values ($1,$2,$3)", [email, de, ok]);
  if (!ok) return { erro: "E-mail ou senha não conferem." };
  await abrirSessao(u!.id);
  const r = await one<{ roles: never[]; must: boolean; c: boolean }>(`select array(select role::text from escola.user_roles where user_id=$1) roles, must_change_password must,
    exists(select 1 from escola.consents where user_id=$1 and document='privacidade' and version=$2) c from escola.users where id=$1`, [u!.id, VERSAO_TERMOS]);
  const destino = rotaSegura(f.get("volta")) ?? areaDo(f.get("portal"), r!.roles);
  if (r!.must || !r!.c) redirect(`/primeiro-acesso${destino ? `?volta=${encodeURIComponent(destino)}` : ""}`);
  redirect(destino ?? inicioDe({ roles: r!.roles } as never));
}

export async function sair() {
  await fecharSessao();
  redirect("/");
}

export async function primeiroAcesso(_: Retorno, f: FormData): Promise<Retorno> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  const nova = String(f.get("nova") ?? "");
  if (u.mustChange) {
    if (nova.length < 8) return { erro: "A nova senha precisa ter pelo menos 8 caracteres." };
    if (nova !== String(f.get("confirma") ?? "")) return { erro: "As duas senhas não são iguais." };
  }
  if (!u.consented && f.get("aceite") !== "on") return { erro: "Marque que você leu o aviso de privacidade para continuar." };
  const hash = u.mustChange ? await hashSenha(nova) : null;
  await tx(u.id, async (db) => {
    if (hash) await db.query("update escola.users set password_hash=$2, must_change_password=false where id=$1", [u.id, hash]);
    if (!u.consented) await db.query("insert into escola.consents(user_id,document,version) values ($1,'privacidade',$2)", [u.id, VERSAO_TERMOS]);
    if (hash) await db.query("delete from escola.sessions where user_id=$1", [u.id]);
  });
  if (hash) await abrirSessao(u.id);
  redirect(rotaSegura(f.get("volta")) ?? inicioDe(u));
}

export async function trocarSenha(_: Retorno, f: FormData): Promise<Retorno> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  const nova = String(f.get("nova") ?? "");
  const h = await one<{ password_hash: string | null }>("select password_hash from escola.users where id=$1", [u.id]);
  if (h!.password_hash && !(await confereSenha(String(f.get("atual") ?? ""), h!.password_hash))) return { erro: "A senha atual não confere." };
  if (nova.length < 8) return { erro: "A nova senha precisa ter pelo menos 8 caracteres." };
  if (nova !== String(f.get("confirma") ?? "")) return { erro: "As duas senhas não são iguais." };
  const hash = await hashSenha(nova);
  await tx(u.id, async (db) => {
    await db.query("update escola.users set password_hash=$2 where id=$1", [u.id, hash]);
    await db.query("delete from escola.sessions where user_id=$1", [u.id]);
  });
  await abrirSessao(u.id);
  return { ok: "Senha alterada. Os outros aparelhos foram desconectados." };
}

/** Sem provedor de e-mail no piloto: o pedido vira aviso para a coordenacao, que gera a senha temporaria. */
export async function pedirAcesso(_: Retorno, f: FormData): Promise<Retorno> {
  const email = texto(f, "email").toLowerCase().slice(0, 200);
  if (!/^\S+@\S+\.\S+$/.test(email)) return { erro: "Digite um e-mail válido." };
  const u = await one<{ id: string; name: string }>("select id,name from escola.users where lower(email)=$1 and active", [email]);
  if (u && !(await one("select 1 from escola.notifications where title=$1 and sent_at > now()-interval '12 hours'", [`${u.name} pediu uma nova senha`]))) {
    const c = await q<{ user_id: string }>("select r.user_id from escola.user_roles r join escola.users x on x.id=r.user_id where r.role='coordenacao' and x.active");
    await notify(pool, c.map((x) => x.user_id), `${u.name} pediu uma nova senha`, "Abra a pessoa e gere uma senha temporária.", `/coordenacao/pessoas?busca=${encodeURIComponent(email)}`);
  }
  return { ok: "Pedido enviado. Se este e-mail tiver cadastro, a coordenação vai passar uma senha temporária para você." };
}

export async function lerAvisos() {
  const u = await usuarioAtual();
  if (u) await q("update escola.notifications set read_at=now() where user_id=$1 and read_at is null", [u.id]);
}

/** Convite de uso unico: a propria pessoa informa o e-mail e escolhe a senha. */
export async function ativarConvite(_: Retorno, f: FormData): Promise<Retorno> {
  const c = texto(f, "c"), nome = texto(f, "nome").slice(0, 120), email = texto(f, "email").toLowerCase().slice(0, 200), nova = String(f.get("nova") ?? "");
  if (nome.length < 3) return { erro: "Digite o nome completo." };
  if (!/^[^\s@;,]+@[^\s@;,]+\.[^\s@;,]+$/.test(email)) return { erro: "Digite um e-mail válido." };
  if (nova.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (nova !== String(f.get("confirma") ?? "")) return { erro: "As duas senhas não são iguais." };
  if (f.get("aceite") !== "on") return { erro: "Marque que você leu o aviso de privacidade para continuar." };
  if (!(await conviteValido(c))) return { erro: "Este convite já foi usado ou venceu." };
  const hash = await hashSenha(nova);
  let id = "";
  try {
    id = await tx(null, async (db) => {
      const v = await one<{ role: string }>("update escola.invites set used_at=now() where token_hash=$1 and used_at is null and expires_at>now() returning role::text", [hashConvite(c)], db);
      if (!v) throw new Error("convite");
      const u = await one<{ id: string }>("insert into escola.users(name,email,password_hash,must_change_password) values ($1,$2,$3,false) returning id", [nome, email, hash], db);
      await db.query("select set_config('app.user_id',$1,true)", [u!.id]);
      await db.query("insert into escola.user_roles(user_id,role) values ($1,$2::escola.role_kind)", [u!.id, v.role]);
      await db.query("insert into escola.consents(user_id,document,version) values ($1,'privacidade',$2)", [u!.id, VERSAO_TERMOS]);
      await db.query("update escola.invites set used_by=$2 where token_hash=$1", [hashConvite(c), u!.id]);
      return u!.id;
    });
  } catch (e) { return { erro: (e as Error).message === "convite" ? "Este convite já foi usado ou venceu." : "Já existe uma pessoa com este e-mail." }; }
  await abrirSessao(id);
  redirect("/coordenacao");
}
