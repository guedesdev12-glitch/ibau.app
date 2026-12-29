import type { StatusAula } from "@/lib/tipos";

const R = 80, C = 100;
const pt = (g: number, r: number) => { const a = ((g - 90) * Math.PI) / 180; return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`; };
const arco = (de: number, ate: number, e: number) => `M${pt(de, R + e)}A${R + e} ${R + e} 0 0 1 ${pt(ate, R + e)}L${pt(ate, R - e)}A${R - e} ${R - e} 0 0 0 ${pt(de, R - e)}Z`;

/** Assinatura visual: o circulo do logo aberto em 12 aulas, aos pares. Cada par e uma noite de encontro. */
export function Anel({ aulas, className, children, claro, rotulo }: { aulas: (StatusAula | null)[]; className?: string; children?: React.ReactNode; claro?: boolean; rotulo: string }) {
  const cor = (s: StatusAula | null) =>
    s === "concluida" ? (claro ? "#fff" : "var(--mod)") : s === "em_correcao" ? (claro ? "rgb(255 255 255 / .72)" : "color-mix(in srgb, var(--mod) 62%, white)")
      : s === "vencida" || s === "pendente" ? "#f7a800" : s === "em_andamento" ? (claro ? "rgb(255 255 255 / .5)" : "color-mix(in srgb, var(--mod) 38%, white)")
        : s ? (claro ? "rgb(255 255 255 / .24)" : "#c9d0d8") : claro ? "rgb(255 255 255 / .11)" : "#e6e9ed";
  return (
    <div className={`relative ${className ?? ""}`}>
      <svg viewBox="0 0 200 200" className="anel block size-full" role="img" aria-label={rotulo}>
        {Array.from({ length: 12 }, (_, i) => {
          const ini = Math.floor(i / 2) * 60 + 3.5 + (i % 2) * 27.25;
          return <path key={i} d={arco(ini, ini + 25.75, 17)} fill={cor(aulas[i] ?? null)} style={{ animationDelay: `${i * 45}ms` }} />;
        })}
      </svg>
      {children && <div className="absolute inset-0 grid place-content-center text-center">{children}</div>}
    </div>
  );
}
