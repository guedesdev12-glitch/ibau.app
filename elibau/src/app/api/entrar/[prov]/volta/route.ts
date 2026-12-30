import { cookies } from "next/headers";
import { abrirSessao, rotaSegura } from "@/lib/auth";
import { one, q, tx } from "@/lib/db";
import { ativo, confirmar, COOKIE_EXT, ehProv, origem, type Pedido } from "@/lib/externo";
import { areaDo, ehPortal } from "@/lib/portal";

type Dados = { get(k: string): FormDataEntryValue | null };
async function voltar(req: Request, prov: string, d: Dados) {
  const o = origem(req), ir = (r: string) => new Response(null, { status: 303, headers: { Location: `${o}${r}` } });
  const jar = await cookies(), bruto = jar.get(COOKIE_EXT)?.value;
  jar.set(COOKIE_EXT, "", { path: "/api/entrar", maxAge: 0 });
  if (!ehProv(prov) || !ativo(prov)) return ir("/entrar");
  let pedido: Pedido | null = null;
  try { pedido = JSON.parse(bruto ?? "null"); } catch {}
  const porta = `/entrar/${ehPortal(pedido?.portal) ? pedido.portal : "aluno"}`;
  if (d.get("error")) return ir(`${porta}?aviso=cancelado`);
  const codigo = d.get("code");
  if (!pedido || pedido.p !== prov || typeof codigo !== "string" || d.get("state") !== pedido.s) return ir(`${porta}?aviso=tente`);
  let quem: { sub: string; email: string | null };
  try { quem = await confirmar(pedido, codigo, o); } catch (e) { console.error("entrada externa", prov, (e as Error).message); return ir(`${porta}?aviso=tente`); }
  // Primeiro a conta ja ligada; depois o e-mail confirmado. Ninguem se cadastra por aqui.
  const ligada = await one<{ id: string; active: boolean }>("select u.id,u.active from escola.identities i join escola.users u on u.id=i.user_id where i.provider=$1 and i.sub=$2", [prov, quem.sub]);
  const u = ligada ?? (quem.email ? await one<{ id: string; active: boolean }>("select id,active from escola.users where lower(email)=$1", [quem.email]) : null);
  if (!u?.active) return ir(`${porta}?aviso=${quem.email?.endsWith("@privaterelay.appleid.com") ? "oculto" : "sem-cadastro"}`);
  await tx(u.id, async (db) => {
    await db.query("insert into escola.identities(provider,sub,user_id) values ($1,$2,$3) on conflict do nothing", [prov, quem.sub, u.id]);
    // Quem entra assim nao precisa criar senha: a temporaria deixa de valer.
    await db.query("update escola.users set password_hash=null, must_change_password=false where id=$1 and must_change_password", [u.id]);
  });
  await abrirSessao(u.id);
  const papeis = (await q<{ role: string }>("select role::text from escola.user_roles where user_id=$1", [u.id])).map((x) => x.role);
  return ir(rotaSegura(pedido.volta) ?? areaDo(pedido.portal, papeis) ?? "/");
}
type C = { params: Promise<{ prov: string }> };
export const GET = async (req: Request, { params }: C) => voltar(req, (await params).prov, new URL(req.url).searchParams);
export const POST = async (req: Request, { params }: C) => voltar(req, (await params).prov, await req.formData());
