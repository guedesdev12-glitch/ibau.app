"use client";
import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
/** Endereco completo, pronto para copiar e mandar. */
export function Copiar({ texto }: { texto: string }) {
  const [base, setB] = useState(""), [ok, setOk] = useState(false);
  useEffect(() => setB(location.origin), []);
  return <div className="mt-5 flex flex-wrap gap-2"><input readOnly value={base + texto} aria-label="Link de inscrição" onFocus={(e) => e.target.select()} className="campo min-w-0 flex-1 basis-64" /><button type="button" className="botao botao-2" onClick={() => navigator.clipboard.writeText(base + texto).then(() => setOk(true))}><Copy className="size-5" aria-hidden />{ok ? "Copiado" : "Copiar link"}</button></div>;
}
