import { cookies } from "next/headers";
import { rotaSegura } from "@/lib/auth";
import { ativo, COOKIE_EXT, ehProv, iniciar, origem } from "@/lib/externo";

export async function GET(req: Request, { params }: { params: Promise<{ prov: string }> }) {
  const { prov } = await params;
  if (!ehProv(prov) || !ativo(prov)) return new Response("Entrada não disponível.", { status: 404 });
  const { url, pedido } = iniciar(prov, origem(req), rotaSegura(new URL(req.url).searchParams.get("volta")));
  const seguro = process.env.NODE_ENV === "production" && !process.env.COOKIE_INSEGURO;
  // A Apple responde com um POST vindo do site dela: o cookie precisa aceitar isso, e dura so 10 minutos.
  (await cookies()).set(COOKIE_EXT, JSON.stringify(pedido), { httpOnly: true, secure: seguro, sameSite: prov === "apple" && seguro ? "none" : "lax", path: "/api/entrar", maxAge: 600 });
  return Response.redirect(url, 302);
}
