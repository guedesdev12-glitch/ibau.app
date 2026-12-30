"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
/** Fileira que desliza de lado. No celular, com o dedo; no computador, com as setas. */
export function Fileira({ children, rotulo, comecar = 0 }: { children: React.ReactNode; rotulo: string; comecar?: number }) {
  const ref = useRef<HTMLUListElement>(null), [ini, setIni] = useState(true), [fim, setFim] = useState(false);
  const ver = () => { const e = ref.current!; setIni(e.scrollLeft < 8); setFim(e.scrollLeft + e.clientWidth > e.scrollWidth - 8); };
  useEffect(() => { const e = ref.current!, c = e.children[comecar] as HTMLElement | undefined; if (comecar > 0 && c) e.scrollTo({ left: c.offsetLeft - (e.children[0] as HTMLElement).offsetLeft, behavior: "instant" }); ver(); const o = new ResizeObserver(ver); o.observe(e); return () => o.disconnect(); }, [comecar]);
  const anda = (s: number) => ref.current!.scrollBy({ left: s * ref.current!.clientWidth * 0.82, behavior: "smooth" });
  const bt = "absolute top-0 z-10 hidden h-[calc(100%-4.5rem)] w-14 place-items-center from-[#070d1a] to-transparent text-white transition-opacity hover:[&>span]:bg-white hover:[&>span]:text-marinho lg:grid";
  const bola = "grid size-11 place-items-center rounded-full bg-white/15 backdrop-blur transition-colors";
  return (<div className="relative">
    {!ini && <button type="button" onClick={() => anda(-1)} aria-label={`Aulas anteriores de ${rotulo}`} className={`${bt} left-0 bg-gradient-to-r`}><span className={bola}><ChevronLeft className="size-6" aria-hidden /></span></button>}
    <ul ref={ref} onScroll={ver} aria-label={`Aulas de ${rotulo}`} className="relative flex snap-x gap-4 overflow-x-auto scroll-smooth px-4 pb-1 pt-1 [scroll-padding-inline:1rem] [scrollbar-width:none] sm:px-6 lg:px-10 lg:[scroll-padding-inline:2.5rem] 2xl:px-14">{children}</ul>
    {!fim && <button type="button" onClick={() => anda(1)} aria-label={`Próximas aulas de ${rotulo}`} className={`${bt} right-0 bg-gradient-to-l`}><span className={bola}><ChevronRight className="size-6" aria-hidden /></span></button>}
  </div>);
}
