"use server";
import { revalidatePath } from "next/cache";
import { guardar } from "@/lib/arquivos";
import { exigirPapel } from "@/lib/auth";
import { one, tx } from "@/lib/db";
import { uuid } from "@/lib/pessoas";
import { idYoutube } from "@/lib/video";
import type { Retorno } from "@/lib/tipos";
import { novaVersao } from "./coordenacao";

const ultima = (l: string) => one<{ id: string; state: string }>("select id,state::text from escola.lesson_versions where lesson_id=$1 order by version desc limit 1", [l]);

/** Guarda o video na versao em edicao. Aula ja publicada ganha uma nova versao: o que esta no ar so muda ao publicar. */
export async function salvarVideo(lessonId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirPapel("coordenacao");
  if (!uuid(lessonId)) return { erro: "Aula não encontrada." };
  const ref = idYoutube(String(f.get("link") ?? "")), seg = Math.round(Number(f.get("segundos")));
  if (!ref) return { erro: "Cole o link do vídeo no YouTube, como https://youtu.be/..." };
  if (!(seg > 0 && seg < 43200)) return { erro: "Ainda não sabemos a duração. Espere o vídeo aparecer na prévia ou digite a duração." };
  let v = await ultima(lessonId);
  if (!v) return { erro: "Aula não encontrada." };
  if (v.state === "aprovado") return { erro: "Esta aula já está aprovada. Abra a aula e volte para rascunho antes de trocar o vídeo." };
  const nova = v.state === "publicado" || v.state === "arquivado";
  if (nova) { await novaVersao(lessonId); v = (await ultima(lessonId))!; }
  await tx(u.id, (db) => db.query("update escola.lesson_versions set video_provider='youtube',video_ref=$2,video_seconds=$3 where id=$1 and state in ('rascunho','em_revisao')", [v!.id, ref, seg]));
  revalidatePath("/", "layout");
  return { ok: nova ? "Vídeo salvo em uma nova versão. Os alunos veem o novo vídeo quando você publicar a aula de novo." : "Vídeo salvo nesta aula." };
}

export async function salvarCapa(lessonId: string, _: Retorno, f: FormData): Promise<Retorno> {
  const u = await exigirPapel("coordenacao"), a = f.get("capa");
  if (!uuid(lessonId)) return { erro: "Aula não encontrada." };
  if (!(a instanceof File) || !a.size) return { erro: "Escolha uma imagem." };
  if (a.size > 4 * 1024 * 1024 || !/\.(jpe?g|png|webp)$/i.test(a.name)) return { erro: "Use uma imagem JPG, PNG ou WebP de até 4 MB." };
  await tx(u.id, async (db) => { const url = await guardar(db, a, "capa", u.id); await db.query("update escola.lessons set cover_file=$2 where id=$1", [lessonId, url.split("/").pop()]); });
  revalidatePath("/", "layout");
  return { ok: "Capa atualizada." };
}
export async function tirarCapa(lessonId: string) {
  const u = await exigirPapel("coordenacao");
  if (uuid(lessonId)) await tx(u.id, (db) => db.query("update escola.lessons set cover_file=null where id=$1", [lessonId]));
  revalidatePath("/", "layout");
}
