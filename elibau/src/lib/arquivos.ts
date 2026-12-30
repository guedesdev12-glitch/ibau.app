import "server-only";
import { one, type Db } from "./db";
export const LIMITE = 4 * 1024 * 1024;
const TIPOS: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp3: "audio/mpeg", m4a: "audio/mp4", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
export const ACEITOS = Object.keys(TIPOS).map((x) => `.${x}`).join(",");
/** Confere tamanho e tipo. O tipo sai da extensao: o que o navegador informa nao e confiavel. */
export function conferir(v: FormDataEntryValue | null): { arquivo: File | null; erro?: string } {
  if (!(v instanceof File) || !v.size) return { arquivo: null };
  if (v.size > LIMITE) return { arquivo: null, erro: "O arquivo passa de 4 MB. Diminua o tamanho ou envie um link." };
  if (!TIPOS[v.name.split(".").pop()!.toLowerCase()]) return { arquivo: null, erro: "Envie PDF, imagem, áudio ou documento do Word, Excel ou PowerPoint." };
  return { arquivo: v };
}
export async function guardar(db: Db, a: File, uso: "material" | "tarefa" | "capa", dono: string) {
  const r = await one<{ id: string }>("insert into escola.files(name,mime,size,data,purpose,owner_id) values ($1,$2,$3,$4,$5,$6) returning id", [a.name.slice(-160), TIPOS[a.name.split(".").pop()!.toLowerCase()], a.size, Buffer.from(await a.arrayBuffer()), uso, dono], db);
  return `/api/arquivo/${r!.id}`;
}
