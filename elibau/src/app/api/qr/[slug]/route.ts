import QRCode from "qrcode";
import { usuarioAtual } from "@/lib/auth";
import { one } from "@/lib/db";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioAtual();
  if (!u?.roles.some((r) => r === "coordenacao" || r === "facilitador")) return new Response("Sem permissão", { status: 403 });
  const { slug } = await params;
  if (!(await one("select 1 from escola.lessons where qr_slug=$1", [slug]))) return new Response("Aula não encontrada", { status: 404 });
  const base = process.env.APP_URL || new URL(req.url).origin;
  const svg = await QRCode.toString(`${base}/aulas/${slug}`, { type: "svg", errorCorrectionLevel: "M", margin: 2 });
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "private, max-age=300", ...(new URL(req.url).searchParams.has("baixar") ? { "content-disposition": `attachment; filename="qr-${slug}.svg"` } : {}) } });
}
