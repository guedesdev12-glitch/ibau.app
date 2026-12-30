import "server-only";
import type { Portal } from "./portal";
import { createHash, createPrivateKey, randomBytes, sign } from "node:crypto";

/** Entrada com Google e Apple (OpenID Connect). So confirma quem e a pessoa: o cadastro continua sendo da escola. */
export type Prov = "google" | "apple";
const e = process.env;
const P = {
  google: { auth: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", iss: ["https://accounts.google.com", "accounts.google.com"], id: () => e.GOOGLE_CLIENT_ID, pronto: () => !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET) },
  apple: { auth: "https://appleid.apple.com/auth/authorize", token: "https://appleid.apple.com/auth/token", iss: ["https://appleid.apple.com"], id: () => e.APPLE_CLIENT_ID, pronto: () => !!(e.APPLE_CLIENT_ID && e.APPLE_TEAM_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY) },
};
export const ehProv = (v: string): v is Prov => v === "google" || v === "apple";
export const ativo = (p: Prov) => P[p].pronto();
export const provedores = () => (["google", "apple"] as const).filter(ativo);
export const COOKIE_EXT = "elibau_ext";
export type Pedido = { p: Prov; s: string; v: string; n: string; volta: string | null; portal: Portal };

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
export const origem = (req: Request) => {
  if (e.APP_URL) return e.APP_URL.replace(/\/+$/, "");
  const h = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  return `${req.headers.get("x-forwarded-proto") ?? "http"}://${h}`;
};
const retorno = (o: string, p: Prov) => `${o}/api/entrar/${p}/volta`;

export function iniciar(p: Prov, o: string, volta: string | null, portal: Portal) {
  const r = () => randomBytes(24).toString("base64url");
  const pedido: Pedido = { p, s: r(), v: randomBytes(48).toString("base64url"), n: r(), volta, portal };
  const u = new URL(P[p].auth);
  const q: Record<string, string> = { client_id: P[p].id()!, redirect_uri: retorno(o, p), response_type: "code", scope: p === "google" ? "openid email" : "email", state: pedido.s, nonce: pedido.n };
  if (p === "google") Object.assign(q, { code_challenge: createHash("sha256").update(pedido.v).digest("base64url"), code_challenge_method: "S256", prompt: "select_account" });
  else q.response_mode = "form_post";
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  return { url: u.toString(), pedido };
}

/** A Apple nao tem senha fixa: pede um bilhete curto assinado com a chave da escola. */
function segredoApple() {
  const agora = Math.floor(Date.now() / 1000);
  const corpo = `${b64({ alg: "ES256", kid: e.APPLE_KEY_ID })}.${b64({ iss: e.APPLE_TEAM_ID, iat: agora, exp: agora + 300, aud: "https://appleid.apple.com", sub: e.APPLE_CLIENT_ID })}`;
  const chave = createPrivateKey(e.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n"));
  return `${corpo}.${sign("sha256", Buffer.from(corpo), { key: chave, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

/** O id_token vem direto do provedor por HTTPS; ainda assim conferimos emissor, destino, validade e nonce. */
export async function confirmar(pedido: Pedido, codigo: string, o: string): Promise<{ sub: string; email: string | null }> {
  const { p } = pedido, corpo = new URLSearchParams({ grant_type: "authorization_code", code: codigo, redirect_uri: retorno(o, p), client_id: P[p].id()!, client_secret: p === "google" ? e.GOOGLE_CLIENT_SECRET! : segredoApple() });
  if (p === "google") corpo.set("code_verifier", pedido.v);
  const r = await fetch(P[p].token, { method: "POST", body: corpo, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const t = (await r.json() as { id_token?: string }).id_token;
  const c = JSON.parse(Buffer.from(t!.split(".")[1], "base64url").toString()) as { iss: string; aud: string; exp: number; nonce?: string; sub: string; email?: string; email_verified?: boolean | string };
  if (!P[p].iss.includes(c.iss) || c.aud !== P[p].id() || c.exp * 1000 < Date.now() || c.nonce !== pedido.n || !c.sub) throw new Error("id_token");
  return { sub: c.sub, email: c.email && String(c.email_verified) === "true" ? c.email.toLowerCase() : null };
}
