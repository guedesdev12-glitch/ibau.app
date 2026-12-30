"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, WifiOff } from "lucide-react";
import { unir, type Trecho } from "@/lib/video";
import { Tocador } from "./tocador";


/** Registra so o que foi realmente assistido. Trechos nao enviados ficam na fila ate a conexao voltar. */
export function Video({ aula, provedor, refv, titulo, inicio, pct, minimo, concluido, registra, capa, depois }: { aula: string; provedor: string; refv: string; titulo: string; inicio: number; pct: number; minimo: number; concluido: boolean; registra: boolean; capa: string; depois?: React.ReactNode }) {
  const [p, setP] = useState(pct), [fim, setFim] = useState(concluido), [off, setOff] = useState(false);
  const fila = useRef<Trecho[]>([]), ant = useRef<number | null>(null), pos = useRef(inicio), envia = useRef(false), fimRef = useRef(concluido);
  // O ponto de partida nao muda enquanto a pessoa assiste, mesmo que a pagina se atualize.
  const [comeco] = useState(inicio);
  const router = useRouter();

  const mandar = useCallback(async (saindo = false) => {
    if (!registra || !fila.current.length || (envia.current && !saindo)) return;
    const lote = unir(fila.current); const corpo = JSON.stringify({ aula, trechos: lote, posicao: pos.current });
    if (saindo) { navigator.sendBeacon("/api/progresso", new Blob([corpo], { type: "application/json" })); fila.current = []; return; }
    envia.current = true; fila.current = [];
    try {
      const r = await fetch("/api/progresso", { method: "POST", headers: { "content-type": "application/json" }, body: corpo });
      if (r.status === 401) { location.reload(); return; }
      if (!r.ok) throw 0;
      const d = await r.json(); setP(d.pct); setOff(false);
      if (d.concluido && !fimRef.current) { fimRef.current = true; setFim(true); router.refresh(); }
    } catch { fila.current = [...lote, ...fila.current]; setOff(true); } finally { envia.current = false; }
  }, [aula, registra, router]);

  const tique = useCallback((t: number) => {
    const a = ant.current; if (a != null && t > a && t - a < 2.6) fila.current.push([a, t]); ant.current = t; pos.current = t;
  }, []);

  useEffect(() => {
    const env = setInterval(() => mandar(), 10_000), sair = () => { if (document.visibilityState === "hidden") mandar(true); };
    document.addEventListener("visibilitychange", sair); window.addEventListener("pagehide", sair);
    return () => { clearInterval(env); document.removeEventListener("visibilitychange", sair); window.removeEventListener("pagehide", sair); mandar(true); };
  }, [mandar]);

  return (
    <div>
      <Tocador provedor={provedor} refv={refv} titulo={titulo} capa={capa} inicio={comeco} fim={depois} aoTocar={(t) => { ant.current = t; }} aoTempo={tique} aoPular={() => { ant.current = null; }} aoParar={(t) => { tique(t); ant.current = null; mandar(); }} />
      {registra && <div className="mt-4" aria-live="polite">
        {off ? <p className="flex items-center gap-2 font-semibold text-[#ffcf6b]"><WifiOff className="size-5" aria-hidden />Sem conexão. Seu progresso será enviado quando ela voltar.</p>
          : fim ? <p className="flex items-center gap-2 font-semibold text-[#7ee2a8]"><CircleCheck className="size-5" aria-hidden />Vídeo concluído</p>
            : <div className="flex items-center gap-4"><div className="relative h-2.5 flex-1 rounded-full bg-white/20"><div className="h-full rounded-full bg-ouro transition-[width] duration-500" style={{ width: `${p}%` }} /><span className="absolute -top-1 h-[1.125rem] w-0.5 bg-white" style={{ left: `${minimo}%` }} aria-hidden /></div><p className="num text-[0.9375rem] text-white/75"><strong className="text-white">{Math.floor(p)}%</strong> de {Math.round(minimo)}% necessários</p></div>}
      </div>}
    </div>
  );
}
