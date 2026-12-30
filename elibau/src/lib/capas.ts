/** Capa da aula: a enviada pela coordenacao ou uma foto do modulo, diferente em cada aula da disciplina. */
export const capaDaAula = (a: { subject_id: number; position: number; cover_file?: string | null }) =>
  a.cover_file ? `/api/arquivo/${a.cover_file}` : `/fotos/aulas/${["crer", "viver", "liderar"][Math.ceil(a.subject_id / 2) - 1]}-${String(((a.position - 1 + (a.subject_id % 2 ? 0 : 6)) % 12) + 1).padStart(2, "0")}.jpg`;
