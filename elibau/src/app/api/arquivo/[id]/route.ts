import { podeVerTurma, usuarioAtual } from "@/lib/auth";
import { one } from "@/lib/db";
import { uuid } from "@/lib/pessoas";

const nao = () => new Response("Arquivo não encontrado.", { status: 404 });
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await usuarioAtual();
  if (!u || u.mustChange || !uuid(id)) return nao();
  const f = await one<{ purpose: string; owner_id: string }>("select purpose,owner_id from escola.files where id=$1", [id]), url = `/api/arquivo/${id}`;
  if (!f) return nao();
  let pode = f.owner_id === u.id || u.roles.includes("coordenacao");
  if (!pode && f.purpose === "tarefa") { const t = await one<{ class_id: string }>("select class_id from escola.attempts where file_url=$1 and student_id=$2 limit 1", [url, f.owner_id]); pode = !!t && (await podeVerTurma(u, t.class_id)); }
  if (!pode && f.purpose === "material") pode = !!(await one(`select 1 from escola.resources r join escola.lessons l on l.published_version_id=r.lesson_version_id where r.url=$1 and ($2 or (not r.facilitator_only and exists(select 1 from escola.enrollments e where e.student_id=$3 and e.status in ('ativa','concluida') and escola.aula_liberada(e.class_id,l.id)))) limit 1`, [url, u.roles.includes("facilitador"), u.id]));
  if (!pode && f.purpose === "capa") pode = true;
  if (!pode) return nao();
  const d = (await one<{ name: string; mime: string; data: Buffer }>("select name,mime,data from escola.files where id=$1", [id]))!;
  const abre = d.mime === "application/pdf" || /^(image|audio)\//.test(d.mime);
  return new Response(new Uint8Array(d.data), { headers: { "Content-Type": d.mime, "Content-Disposition": `${abre ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(d.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`, "Cache-Control": f.purpose === "capa" ? "private, max-age=86400" : "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
