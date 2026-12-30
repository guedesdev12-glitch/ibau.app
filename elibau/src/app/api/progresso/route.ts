import { usuarioAtual } from "@/lib/auth";
import { one, tx } from "@/lib/db";
import { matricula } from "@/lib/progresso";
import { soma, unir, type Trecho } from "@/lib/video";

/** Recebe os trechos assistidos. O servidor junta, limita pelo tempo decorrido e decide a conclusao. */
export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") return Response.json({ erro: "origem" }, { status: 403 });
  const u = await usuarioAtual();
  if (!u?.roles.includes("aluno")) return Response.json({ erro: "sessao" }, { status: 401 });
  const b = await req.json().catch(() => null) as { aula?: string; trechos?: unknown; posicao?: unknown } | null;
  if (!b?.aula || !/^[0-9a-f-]{36}$/.test(b.aula) || !Array.isArray(b.trechos) || b.trechos.length > 200) return Response.json({ erro: "dados" }, { status: 400 });
  const m = await matricula(u.id);
  if (!m) return Response.json({ erro: "matricula" }, { status: 403 });
  const v = await one<{ id: string; video_seconds: number | null; min: number }>("select v.id,v.video_seconds,v.min_watch_percent min from escola.lessons l join escola.lesson_versions v on v.id=l.published_version_id where l.id=$1 and escola.aula_liberada($2,l.id)", [b.aula, m.class_id]);
  if (!v?.video_seconds) return Response.json({ erro: "aula" }, { status: 404 });
  const D = v.video_seconds;
  const novos = (b.trechos as unknown[]).filter((t): t is Trecho => Array.isArray(t) && t.length === 2 && t.every((n) => typeof n === "number" && Number.isFinite(n)))
    .map(([a, z]) => [Math.max(0, a), Math.min(D, z)] as Trecho);
  const r = await tx(u.id, async (db) => {
    await db.query(`insert into escola.video_progress(class_id,student_id,lesson_id,lesson_version_id,updated_at) values ($1,$2,$3,$4,now()-interval '20 seconds') on conflict do nothing`, [m.class_id, u.id, b.aula, v.id]);
    const at = await one<{ segments: Trecho[]; completed_at: Date | null; decorrido: number }>("select segments,completed_at,extract(epoch from now()-updated_at)::float8 decorrido from escola.video_progress where class_id=$1 and student_id=$2 and lesson_id=$3 for update", [m.class_id, u.id, b.aula], db);
    let trechos = unir([...at!.segments, ...novos]);
    // Ate 2x de velocidade, com folga para rede instavel.
    if (soma(trechos) - soma(at!.segments) > at!.decorrido * 2 + 15) trechos = at!.segments;
    const pct = Math.min(100, Math.round((soma(trechos) / D) * 1000) / 10);
    const pos = typeof b.posicao === "number" && Number.isFinite(b.posicao) ? Math.max(0, Math.min(D, Math.floor(b.posicao))) : 0;
    const fim = at!.completed_at ?? (pct >= v.min ? new Date() : null);
    await db.query("update escola.video_progress set segments=$4,watched_percent=greatest(watched_percent,$5),last_second=$6,completed_at=$7,updated_at=now() where class_id=$1 and student_id=$2 and lesson_id=$3",
      [m.class_id, u.id, b.aula, JSON.stringify(trechos), pct, pos, fim]);
    return { pct, concluido: !!fim };
  });
  return Response.json(r);
}
