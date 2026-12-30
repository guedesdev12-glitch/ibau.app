"use client";
import { useState } from "react";
import { CircleCheck, ImageUp, ShieldCheck } from "lucide-react";
import { salvarCapa, salvarVideo, tirarCapa } from "@/actions/videos";
import { idYoutube, lerDuracao } from "@/lib/video";
import { Enviar, Form } from "./form";
import { relogio, Tocador } from "./tocador";

/** Colar o link basta: a previa abre na moldura do aluno e descobre a duracao sozinha. */
export function EditorVideo({ aula, titulo, refv, segundos, capa, propria }: { aula: string; titulo: string; refv: string | null; segundos: number | null; capa: string; propria: boolean }) {
  const [link, setLink] = useState(refv ? `https://youtu.be/${refv}` : ""), [medido, setMedido] = useState<{ id: string; s: number } | null>(null), [mao, setMao] = useState(""), [erro, setErro] = useState<{ id: string; m: string } | null>(null);
  const id = idYoutube(link), auto = medido && medido.id === id ? medido.s : id && id === refv ? segundos : null, seg = lerDuracao(mao) || auto || 0;
  return (<div className="grid gap-x-8 gap-y-6 pb-6 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
    <div className="min-w-0"><Form acao={salvarVideo.bind(null, aula)} className="space-y-4">
      <label className="block"><span className="rotulo">Link do vídeo não listado</span><input name="link" value={link} onChange={(e) => setLink(e.target.value)} onFocus={(e) => e.target.select()} placeholder="https://youtu.be/..." autoComplete="off" className="campo" /></label>
      {link.trim() && !id && <p className="font-medium text-[#8f1013]">Este não parece ser um link de vídeo do YouTube.</p>}
      <input type="hidden" name="segundos" value={seg || ""} />
      {id && (auto && !mao ? <p className="flex items-center gap-2 font-medium text-[#00542a]"><CircleCheck className="size-5 shrink-0" aria-hidden />Duração de {relogio(auto)}</p>
        : <label className="block max-w-60"><span className="rotulo">Duração (min:seg)</span><input value={mao} onChange={(e) => setMao(e.target.value)} placeholder="Descobrindo..." className="campo" /></label>)}
      <Enviar disabled={!id || !seg}>Salvar vídeo</Enviar></Form>
      <div className="linha mt-6 pt-5"><Form acao={salvarCapa.bind(null, aula)} className="flex flex-wrap items-end gap-3" limpar>
        <label className="min-w-56 flex-1"><span className="rotulo">Capa da aula (opcional)</span><input name="capa" type="file" accept="image/jpeg,image/png,image/webp" required className="campo" onChange={(e) => reduz(e.currentTarget)} /></label><Enviar className="botao botao-2"><ImageUp className="size-5" aria-hidden />Trocar capa</Enviar></Form>
        {propria && <form action={tirarCapa.bind(null, aula)}><button className="mt-2 min-h-11 font-semibold text-azul underline underline-offset-4">Voltar para a foto da escola</button></form>}</div></div>
    <div className="min-w-0"><p className="rotulo">Como o aluno vai ver</p>{id ? <Tocador key={id} provedor="youtube" refv={id} titulo={titulo} capa={capa} compacto aoMedir={(s) => setMedido({ id, s: Math.round(s) })} aoErrar={(m) => setErro({ id, m })} />
      // eslint-disable-next-line @next/next/no-img-element
      : <div className="relative aspect-video overflow-hidden rounded-xl bg-marinho"><img src={capa} alt="" className="size-full object-cover opacity-60" /><p className="absolute inset-0 grid place-content-center px-6 text-center font-semibold text-white">Cole o link e o vídeo aparece aqui.</p></div>}
      {erro?.id === id && id ? null : <p className="mt-3 flex gap-2 text-[0.9375rem] text-cinza"><ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />O vídeo toca dentro da plataforma. Tocar nele só pausa ou continua, sem abrir o YouTube.</p>}</div>
  </div>);
}
/** Diminui a foto no proprio aparelho, para a trilha abrir rapido no celular. */
async function reduz(i: HTMLInputElement) {
  const a = i.files?.[0]; if (!a) return;
  try {
    const b = await createImageBitmap(a), w = 1280, h = 720, k = Math.max(w / b.width, h / b.height), c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    c.getContext("2d")!.drawImage(b, (w - b.width * k) / 2, (h - b.height * k) / 2, b.width * k, b.height * k);
    const j = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82)); if (!j) return;
    const d = new DataTransfer(); d.items.add(new File([j], "capa.jpg", { type: "image/jpeg" })); i.files = d.files;
  } catch {}
}
