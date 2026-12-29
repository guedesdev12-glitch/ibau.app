"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, WifiOff } from "lucide-react";
import { unir, type Trecho } from "@/lib/video";

type YT = { getCurrentTime(): number; seekTo(s: number, a: boolean): void; destroy(): void };
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YT; loaded?: number }; onYouTubeIframeAPIReady?: () => void } }

/** Registra so o que foi realmente assistido. Trechos nao enviados ficam na fila ate a conexao voltar. */
export function Video({ aula, provedor, refv, titulo, inicio, pct, minimo, concluido, registra }: { aula: string; provedor: string; refv: string; titulo: string; inicio: number; pct: number; minimo: number; concluido: boolean; registra: boolean }) {
  const [p, setP] = useState(pct), [fim, setFim] = useState(concluido), [off, setOff] = useState(false);
  const fila = useRef<Trecho[]>([]), ant = useRef<number | null>(null), pos = useRef(inicio), envia = useRef(false), fimRef = useRef(concluido);
  const caixa = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null);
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

  useEffect(() => {
    if (provedor !== "youtube" || !caixa.current) return;
    let yt: YT | null = null, rel: ReturnType<typeof setInterval> | undefined, vivo = true;
    const alvo = document.createElement("div"); caixa.current.replaceChildren(alvo);
    const criar = () => { if (!vivo) return; yt = new window.YT!.Player(alvo, { videoId: refv, host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", playerVars: { rel: 0, playsinline: 1, start: Math.floor(inicio), cc_load_policy: 1, hl: "pt" },
      events: { onStateChange: (e: { data: number }) => { clearInterval(rel); if (e.data === 1) { ant.current = yt!.getCurrentTime(); rel = setInterval(() => tique(yt!.getCurrentTime()), 1000); } else { if (e.data === 0 || e.data === 2) { tique(yt!.getCurrentTime()); mandar(); } ant.current = null; } } } }); };
    if (window.YT?.Player) criar(); else { const antes = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { antes?.(); criar(); }; if (!document.getElementById("yt-api")) { const s = document.createElement("script"); s.id = "yt-api"; s.src = "https://www.youtube.com/iframe_api"; document.head.append(s); } }
    return () => { vivo = false; clearInterval(rel); try { yt?.destroy(); } catch {} };
  }, [provedor, refv, inicio, tique, mandar]);

  return (
    <div>
      <div className="aspect-video overflow-hidden rounded-2xl bg-tinta [&_iframe]:size-full" ref={provedor === "youtube" ? caixa : undefined}>
        {provedor !== "youtube" && <video ref={vid} src={refv} controls playsInline preload="metadata" controlsList="nodownload" className="size-full" aria-label={titulo}
          onLoadedMetadata={(e) => { if (inicio > 0 && inicio < e.currentTarget.duration - 2) e.currentTarget.currentTime = inicio; }}
          onPlay={(e) => { ant.current = e.currentTarget.currentTime; }} onSeeking={() => { ant.current = null; }} onSeeked={(e) => { ant.current = e.currentTarget.currentTime; }}
          onTimeUpdate={(e) => { if (!e.currentTarget.seeking) tique(e.currentTarget.currentTime); }} onPause={(e) => { tique(e.currentTarget.currentTime); mandar(); }} onEnded={() => mandar()} />}
      </div>
      {registra && <div className="mt-4" aria-live="polite">
        {off ? <p className="flex items-center gap-2 font-semibold text-[#6f4700]"><WifiOff className="size-5" aria-hidden />Sem conexão. Seu progresso será enviado quando ela voltar.</p>
          : fim ? <p className="flex items-center gap-2 font-semibold text-[#00542a]"><CircleCheck className="size-5" aria-hidden />Vídeo concluído</p>
            : <div className="flex items-center gap-4"><div className="relative h-2.5 flex-1 rounded-full bg-[#e3e7ec]"><div className="h-full rounded-full bg-mod transition-[width] duration-500" style={{ width: `${p}%` }} /><span className="absolute -top-1 h-[1.125rem] w-0.5 bg-tinta" style={{ left: `${minimo}%` }} aria-hidden /></div><p className="num text-[0.9375rem] text-cinza"><strong className="text-tinta">{Math.floor(p)}%</strong> de {Math.round(minimo)}% necessários</p></div>}
      </div>}
    </div>
  );
}
