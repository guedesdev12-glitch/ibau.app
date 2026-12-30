export type Trecho = [number, number];
export function unir(t: Trecho[]): Trecho[] {
  const s = t.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const r: Trecho[] = [];
  for (const [a, b] of s) { const u = r[r.length - 1]; if (u && a <= u[1] + 1.5) u[1] = Math.max(u[1], b); else r.push([a, b]); }
  return r;
}
export const soma = (t: Trecho[]) => t.reduce((s, [a, b]) => s + b - a, 0);
/** Aceita o link do jeito que o YouTube copia, em qualquer formato, ou so o codigo. */
export const idYoutube = (s: string) => (s.trim().match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/|studio\.youtube\.com\/video\/)([\w-]{11})(?![\w-])/) ?? s.trim().match(/^([\w-]{11})$/))?.[1] ?? null;
export const lerDuracao = (s: string) => { const p = s.trim().split(":").map(Number); return !s.trim() || p.length > 3 || p.some((n) => !(n >= 0)) ? 0 : p.length === 1 ? p[0] * 60 : p.reduce((t, n) => t * 60 + n, 0); };
