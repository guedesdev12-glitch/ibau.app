export type Trecho = [number, number];
export function unir(t: Trecho[]): Trecho[] {
  const s = t.filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const r: Trecho[] = [];
  for (const [a, b] of s) { const u = r[r.length - 1]; if (u && a <= u[1] + 1.5) u[1] = Math.max(u[1], b); else r.push([a, b]); }
  return r;
}
export const soma = (t: Trecho[]) => t.reduce((s, [a, b]) => s + b - a, 0);
