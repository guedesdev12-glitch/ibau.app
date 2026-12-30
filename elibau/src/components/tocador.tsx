"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";

type YT = { getCurrentTime(): number; getDuration(): number; seekTo(s: number, a: boolean): void; playVideo(): void; pauseVideo(): void; mute(): void; unMute(): void; setPlaybackRate(r: number): void; destroy(): void };
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YT; loaded?: number }; onYouTubeIframeAPIReady?: () => void } }

/** O que a barra de controles sabe fazer, seja o video do YouTube ou um arquivo. */
type Motor = { toca(): void; para(): void; vai(t: number): void; agora(): number; dura(): number; mudo(m: boolean): void; ritmo(r: number): void };
const ERRO: Record<number, string> = { 2: "O link deste vídeo está incorreto.", 5: "Este vídeo não abriu neste aparelho.", 100: "Este vídeo foi removido ou está como privado. No YouTube, deixe como Não listado.", 101: "O YouTube não deixa este vídeo abrir fora do site dele. No YouTube, ative Permitir incorporação.", 150: "O YouTube não deixa este vídeo abrir fora do site dele. No YouTube, ative Permitir incorporação.", 153: "O YouTube não reconheceu a plataforma. Atualize a página e tente de novo." };
const RITMOS = [1, 1.25, 1.5, 1.75, 0.75];
export const relogio = (s: number) => { const t = Math.max(0, Math.floor(s || 0)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60); return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`; };

function apiYT(pronto: () => void) {
  if (window.YT?.Player) return pronto();
  const antes = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { antes?.(); pronto(); };
  if (!document.getElementById("yt-api")) { const s = document.createElement("script"); s.id = "yt-api"; s.src = "https://www.youtube.com/iframe_api"; document.head.append(s); }
}

export type TocadorProps = { provedor: string; refv: string; titulo: string; capa?: string; inicio?: number; compacto?: boolean; fim?: React.ReactNode;
  aoTocar?: (t: number) => void; aoTempo?: (t: number) => void; aoParar?: (t: number) => void; aoPular?: () => void; aoMedir?: (s: number) => void; aoErrar?: (m: string) => void };

/**
 * Moldura propria. O video do YouTube toca atras de uma camada que recebe todos os toques,
 * num quadro sem permissao para abrir janelas nem trocar de pagina: nao ha caminho para sair.
 */
export function Tocador(pr: TocadorProps) {
  const { provedor, refv, titulo, capa, inicio = 0, compacto, fim } = pr;
  const yt = provedor === "youtube";
  const caixa = useRef<HTMLDivElement>(null), alvo = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), motor = useRef<Motor | null>(null);
  const cb = useRef(pr); useEffect(() => { cb.current = pr; });
  const [est, setEst] = useState<"capa" | "carregando" | "tocando" | "pausado" | "fim">("capa");
  const [t, setT] = useState(inicio), [d, setD] = useState(0), [mudo, setMudo] = useState(false), [r, setR] = useState(0), [cheia, setCheia] = useState(false), [vendo, setVendo] = useState(true), [erro, setErro] = useState(""), [toque, setToque] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined), some = useRef<ReturnType<typeof setTimeout>>(undefined), querTocar = useRef(false), arrasta = useRef(false), tocou = useRef(false);

  const medir = useCallback((s: number) => { if (s > 0) { setD(s); cb.current.aoMedir?.(s); } }, []);
  const comecou = useCallback(() => { clearTimeout(espera.current); tocou.current = true; setToque(false); setEst("tocando"); cb.current.aoTocar?.(motor.current?.agora() ?? 0); }, []);
  const parou = useCallback((acabou: boolean) => { const x = motor.current?.agora() ?? 0; setT(x); setEst(acabou ? "fim" : "pausado"); setVendo(true); cb.current.aoParar?.(x); }, []);
  const falhou = useCallback((m: string) => { clearTimeout(espera.current); setErro(m); cb.current.aoErrar?.(m); }, []);

  useEffect(() => {
    if (!yt || !alvo.current) return;
    let p: YT | null = null, vivo = true, rel: ReturnType<typeof setInterval> | undefined, med: ReturnType<typeof setInterval> | undefined;
    const q = document.createElement("iframe");
    // Sem "allow-popups" nem "allow-top-navigation": mesmo que algo receba um clique, o YouTube nao abre.
    q.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
    q.allow = "autoplay; encrypted-media"; q.referrerPolicy = "strict-origin-when-cross-origin"; q.tabIndex = -1; q.title = titulo; q.className = "size-full";
    q.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(refv)}?${new URLSearchParams({ enablejsapi: "1", origin: location.origin, controls: "0", disablekb: "1", fs: "0", rel: "0", playsinline: "1", iv_load_policy: "3", cc_load_policy: "1", cc_lang_pref: "pt", hl: "pt", start: String(Math.floor(inicio)) })}`;
    alvo.current.replaceChildren(q);
    apiYT(() => { if (!vivo) return;
      p = new window.YT!.Player(q, { events: {
        onReady: () => { if (!vivo) return;
          motor.current = { toca: () => p!.playVideo(), para: () => p!.pauseVideo(), vai: (s) => p!.seekTo(s, true), agora: () => p!.getCurrentTime() || 0, dura: () => p!.getDuration() || 0, mudo: (m) => (m ? p!.mute() : p!.unMute()), ritmo: (x) => p!.setPlaybackRate(x) };
          let n = 0; const ver = () => { const s = p!.getDuration(); if (s > 0 || ++n > 20) clearInterval(med); if (s > 0) medir(s); }; med = setInterval(ver, 500); ver();
          if (querTocar.current) p!.playVideo(); },
        onStateChange: (e: { data: number }) => { clearInterval(rel);
          if (e.data === 1) { medir(p!.getDuration()); comecou(); rel = setInterval(() => { const x = p!.getCurrentTime(); if (!arrasta.current) setT(x); cb.current.aoTempo?.(x); }, 500); }
          else if (e.data === 0) parou(true); else if (e.data === 2) parou(false); else if (e.data === 3) { if (tocou.current) setEst("carregando"); else if (querTocar.current) { clearTimeout(espera.current); espera.current = setTimeout(() => { if (!tocou.current) setToque(true); }, 20_000); } } },
        onError: (e: { data: number }) => falhou(ERRO[e.data] ?? "O vídeo não abriu. Tente de novo em instantes."),
      } }); });
    return () => { vivo = false; clearInterval(rel); clearInterval(med); clearTimeout(espera.current); motor.current = null; try { p?.destroy(); } catch {} };
  }, [yt, refv, inicio, titulo, medir, comecou, parou, falhou]);

  useEffect(() => {
    if (yt || !vid.current) return;
    const v = vid.current;
    motor.current = { toca: () => { v.play().catch(() => falhou("O vídeo não abriu. Tente de novo em instantes.")); }, para: () => v.pause(), vai: (s) => { v.currentTime = s; }, agora: () => v.currentTime, dura: () => v.duration || 0, mudo: (m) => { v.muted = m; }, ritmo: (x) => { v.playbackRate = x; } };
    if (v.readyState >= 1) { medir(v.duration); if (inicio > 0 && inicio < v.duration - 2) v.currentTime = inicio; }
    return () => { motor.current = null; };
  }, [yt, refv, inicio, medir, falhou]);

  useEffect(() => { const f = () => { if (!document.fullscreenElement) setCheia(false); }; document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  const mexeu = () => { setVendo(true); clearTimeout(some.current); some.current = setTimeout(() => setVendo(false), 2800); };
  useEffect(() => () => clearTimeout(some.current), []);

  const tocar = () => {
    if (erro) return; querTocar.current = true; caixa.current?.focus({ preventScroll: true });
    if (est === "fim") { motor.current?.vai(0); setT(0); }
    if (est !== "tocando") setEst("carregando");
    motor.current?.toca(); mexeu();
    // Alguns celulares exigem que o primeiro toque seja no proprio video: abrimos so o centro da camada, por um instante.
    if (yt && !tocou.current) { clearTimeout(espera.current); espera.current = setTimeout(() => { if (!tocou.current) setToque(true); }, 6000); }
  };
  const alterna = () => (est === "tocando" ? motor.current?.para() : tocar());
  const ir = (x: number) => { const s = Math.max(0, Math.min((d || motor.current?.dura() || 0) - 1, x)); cb.current.aoPular?.(); motor.current?.vai(s); setT(s); if (est === "fim") setEst("pausado"); mexeu(); };
  const tela = async () => {
    const c = caixa.current!;
    if (cheia) { if (document.fullscreenElement) await document.exitFullscreen(); setCheia(false); return; }
    // No iPhone so existe a tela cheia do proprio navegador para videos soltos; ali a moldura cobre a pagina.
    try { await c.requestFullscreen(); } catch {} setCheia(true);
  };
  const tecla = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT" && e.key.startsWith("Arrow")) return;
    const k = e.key.toLowerCase();
    if (k === "k" || (k === " " && (e.target as HTMLElement).tagName !== "BUTTON")) { e.preventDefault(); alterna(); } else if (k === "arrowleft") ir(t - 10); else if (k === "arrowright") ir(t + 10); else if (k === "m") { setMudo(!mudo); motor.current?.mudo(!mudo); } else if (k === "f") tela(); else if (k === "escape" && cheia && !document.fullscreenElement) setCheia(false); else return;
    mexeu();
  };
  const barra = !erro && !toque && (est === "pausado" || ((est === "tocando" || est === "carregando") && vendo && tocou.current));
  const bt = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/15";
  return (
    <div ref={caixa} tabIndex={-1} onKeyDown={tecla} onPointerMove={mexeu} data-estado={est} role="group" aria-label={`Vídeo: ${titulo}`}
      className={`sobre-cor tocador select-none outline-none overflow-hidden bg-black text-white ${cheia ? "fixed inset-0 z-[60] grid place-items-center" : `relative aspect-video ${compacto ? "rounded-xl" : "rounded-2xl"}`} ${est === "tocando" && !vendo ? "cursor-none" : ""}`}>
      <div className={cheia ? "relative aspect-video max-h-full w-full max-w-[177.78vh]" : "absolute inset-0"}>
        {yt ? <div ref={alvo} className="absolute inset-0" /> : <video ref={vid} src={refv} playsInline preload="metadata" tabIndex={-1} controlsList="nodownload" disablePictureInPicture className="absolute inset-0 size-full" aria-label={titulo}
          onLoadedMetadata={(e) => { medir(e.currentTarget.duration); if (inicio > 0 && inicio < e.currentTarget.duration - 2) e.currentTarget.currentTime = inicio; }}
          onPlaying={comecou} onSeeking={() => cb.current.aoPular?.()} onTimeUpdate={(e) => { const v = e.currentTarget; if (v.seeking || v.paused) return; if (!arrasta.current) setT(v.currentTime); cb.current.aoTempo?.(v.currentTime); }}
          onPause={(e) => { if (!e.currentTarget.ended) parou(false); }} onEnded={() => parou(true)} onError={() => falhou("O vídeo não abriu. Confira o endereço do arquivo.")} />}
        {/* A camada que recebe todos os toques no lugar do YouTube. */}
        {toque ? <><span className="absolute inset-x-0 top-0 h-[34%]" /><span className="absolute inset-x-0 bottom-0 h-[34%]" /><span className="absolute inset-y-0 left-0 w-[36%]" /><span className="absolute inset-y-0 right-0 w-[36%]" /></>
          : <div className="absolute inset-0" data-camada onClick={est === "capa" || est === "fim" ? undefined : alterna} onDoubleClick={est === "capa" ? undefined : tela} onContextMenu={(e) => e.preventDefault()} aria-hidden />}
        {(est === "capa" || est === "fim" || (est === "carregando" && !tocou.current && !toque) || erro) && <div className="absolute inset-0 bg-[#070d1a]">{/* eslint-disable-next-line @next/next/no-img-element */}
          {capa && <img src={capa} alt="" className={`size-full object-cover ${est === "capa" && !erro ? "" : "opacity-30"}`} />}<span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
          {erro ? <p role="alert" className="absolute inset-0 grid place-content-center px-6 text-center text-lg font-semibold">{erro}</p>
            : est === "fim" ? <div className="absolute inset-0 grid place-content-center gap-4 p-5 text-center"><div className="flex flex-wrap justify-center gap-3">{fim}<button type="button" onClick={tocar} className={`botao ${fim ? "bg-white/15 hover:bg-white/25" : "botao-claro"}`}><RotateCcw className="size-5" aria-hidden />Ver de novo</button></div></div>
            : <button type="button" onClick={tocar} disabled={est === "carregando"} aria-label={`Assistir: ${titulo}`} className="group absolute inset-0 grid place-items-center"><span className={`grid place-items-center rounded-full bg-white text-marinho shadow-2xl transition-transform group-hover:scale-105 ${compacto ? "size-14" : "size-[4.5rem] sm:size-24"}`}>{est === "carregando" ? <LoaderCircle className="size-1/2 animate-spin" /> : <Play className="ml-[8%] size-[45%] fill-current" />}</span>{inicio > 0 && est === "capa" && !compacto && <span className="absolute bottom-5 left-5 font-semibold sm:bottom-7 sm:left-7">Continuar de {relogio(inicio)}</span>}</button>}</div>}
        {toque && <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center font-semibold"><span className="rounded-full bg-black/80 px-4 py-2">Toque mais uma vez no centro para começar</span></p>}
        {est === "carregando" && tocou.current && <LoaderCircle className="pointer-events-none absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 animate-spin" aria-label="Carregando" />}
        {est === "pausado" && !erro && <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/60 sm:size-20"><Play className="ml-1 size-1/2 fill-current" aria-hidden /></span>}
        <div inert={!barra} className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent px-3 pb-2 pt-14 transition-opacity duration-300 sm:px-5 sm:pb-3 ${barra ? "" : "pointer-events-none opacity-0"}`}>
          <input type="range" min={0} max={Math.max(1, Math.floor(d))} step={1} value={Math.min(t, d || t)} aria-label="Posição no vídeo" aria-valuetext={`${relogio(t)} de ${relogio(d)}`} className="faixa block w-full" style={{ "--p": `${d ? (t / d) * 100 : 0}%` } as React.CSSProperties}
            onPointerDown={() => { arrasta.current = true; }} onChange={(e) => { const x = +e.target.value; setT(x); if (!arrasta.current) ir(x); else mexeu(); }} onPointerUp={(e) => { arrasta.current = false; ir(+e.currentTarget.value); }} onPointerCancel={() => { arrasta.current = false; }} />
          <div className="mt-0.5 flex items-center gap-0.5 sm:gap-1">
            <button type="button" className={bt} onClick={alterna} aria-label={est === "tocando" ? "Pausar" : "Assistir"}>{est === "tocando" ? <Pause className="size-6 fill-current" /> : <Play className="size-6 fill-current" />}</button>
            <button type="button" className={bt} onClick={() => ir(t - 10)} aria-label="Voltar 10 segundos"><RotateCcw className="size-5" /></button>
            <button type="button" className={bt} onClick={() => ir(t + 10)} aria-label="Avançar 10 segundos"><RotateCw className="size-5" /></button>
            <span className="num ml-1 whitespace-nowrap text-sm font-medium">{relogio(t)}<span className="text-white/60 max-[359px]:hidden"> / {relogio(d)}</span></span>
            <button type="button" className={`${bt} num ml-auto text-sm font-bold`} aria-label={`Velocidade ${String(RITMOS[r]).replace(".", ",")}`} onClick={() => { const n = (r + 1) % RITMOS.length; setR(n); motor.current?.ritmo(RITMOS[n]); }}>{String(RITMOS[r]).replace(".", ",")}x</button>
            <button type="button" className={bt} onClick={() => { setMudo(!mudo); motor.current?.mudo(!mudo); }} aria-label={mudo ? "Ligar o som" : "Desligar o som"}>{mudo ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}</button>
            <button type="button" className={bt} onClick={tela} aria-label={cheia ? "Sair da tela cheia" : "Tela cheia"}>{cheia ? <Minimize className="size-5" /> : <Maximize className="size-5" />}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
