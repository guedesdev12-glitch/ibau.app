"use client";
import { useEffect } from "react";
/** Da vida aos cards `.vivo`: eles inclinam na direcao do mouse e a luz acompanha. No toque, afundam (CSS). */
export function Vida() {
  useEffect(() => {
    if (!matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) return;
    let c: HTMLElement | null = null, quadro = 0;
    const solta = () => { if (c) for (const k of ["--rx", "--ry"]) c.style.removeProperty(k); c = null; };
    const move = (e: PointerEvent) => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(() => {
      const n = (e.target as Element | null)?.closest?.<HTMLElement>(".vivo") ?? null;
      if (n !== c) solta();
      if (!(c = n)) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, g = Math.min(7, 1700 / r.width);
      c.style.setProperty("--ry", `${((x - .5) * g).toFixed(2)}deg`); c.style.setProperty("--rx", `${((.5 - y) * g).toFixed(2)}deg`);
      c.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`); c.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    }); };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", solta);
    return () => { cancelAnimationFrame(quadro); document.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", solta); };
  }, []);
  return null;
}
