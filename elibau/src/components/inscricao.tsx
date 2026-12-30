"use client";
import { startTransition, useActionState } from "react";
import { CircleCheck } from "lucide-react";
import type { Retorno } from "@/lib/tipos";
/** Depois do envio, a confirmacao toma o lugar do formulario. */
export function Inscricao({ acao, children }: { acao: (p: Retorno, f: FormData) => Promise<Retorno>; children: React.ReactNode }) {
  const [r, enviar, p] = useActionState(acao, null);
  if (r?.ok) return <div role="status" className="mt-8 rounded-2xl bg-[#e5f4ec] p-6 text-[#00542a]"><CircleCheck className="size-9" aria-hidden /><p className="mt-3 text-lg font-semibold">{r.ok}</p></div>;
  return <form method="post" className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => enviar(f)); }}>{children}{r?.erro && !p && <p role="alert" className="rounded-xl bg-[#fcebeb] px-3.5 py-3 font-medium text-[#8f1013]">{r.erro}</p>}<button className="botao w-full" disabled={p}>{p ? "Enviando" : "Enviar inscrição"}</button></form>;
}
