"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Copy, Eye, EyeOff, LoaderCircle } from "lucide-react";

type Resultado = { ok?: string; erro?: string; senhas?: { nome: string; email: string; senha: string }[] } | null;
const Pendente = createContext(false);

/** Mantem o que foi digitado quando ha erro; so limpa quando pedido e deu certo. */
export function Form({ acao, children, className, limpar }: { acao: (p: never, f: FormData) => Promise<Resultado>; children: React.ReactNode; className?: string; limpar?: boolean }) {
  const [r, enviar, pend] = useActionState(acao as (p: Resultado, f: FormData) => Promise<Resultado>, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (limpar && r?.ok) ref.current?.reset(); }, [r, limpar]);
  return (
    <form ref={ref} className={className} onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
      startTransition(() => enviar(f));
    }}>
      <Pendente value={pend}>{children}</Pendente>
      <div aria-live="polite">
        {!pend && r?.erro && <p role="alert" className="mt-3 flex gap-2 rounded-xl bg-[#fcebeb] px-3.5 py-3 font-medium text-[#8f1013]"><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />{r.erro}</p>}
        {!pend && r?.ok && <p className="mt-3 flex gap-2 rounded-xl bg-[#e5f4ec] px-3.5 py-3 font-medium text-[#00542a]"><CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />{r.ok}</p>}
        {!pend && !!r?.senhas?.length && <Senhas itens={r.senhas} />}
      </div>
    </form>
  );
}
function Senhas({ itens }: { itens: { nome: string; email: string; senha: string }[] }) {
  const [copiado, setC] = useState(false);
  return (
    <div className="mt-3 rounded-xl bg-fundo p-4">
      <p className="font-semibold">Senhas temporárias. Elas aparecem só agora.</p>
      <ul className="mt-2 space-y-2">{itens.map((s) => <li key={s.email} className="break-words">{s.nome} <span className="text-cinza">({s.email})</span><br /><code className="text-lg font-bold">{s.senha}</code></li>)}</ul>
      <button type="button" className="botao botao-2 botao-p mt-3" onClick={() => navigator.clipboard.writeText(itens.map((s) => `${s.nome}: ${s.email} / ${s.senha}`).join("\n")).then(() => setC(true))}><Copy className="size-4" aria-hidden />{copiado ? "Copiado" : "Copiar"}</button>
    </div>
  );
}
export function Enviar({ children, className = "botao", ...p }: React.ComponentProps<"button">) {
  const pend = useContext(Pendente);
  return <button type="submit" className={className} disabled={pend || p.disabled} {...p}>{pend && <LoaderCircle className="size-5 animate-spin" aria-hidden />}{children}</button>;
}
export function Senha({ id, name, rotulo, auto }: { id: string; name: string; rotulo: string; auto: string }) {
  const [v, setV] = useState(false);
  return (
    <div>
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      <div className="relative">
        <input id={id} name={name} type={v ? "text" : "password"} autoComplete={auto} required className="campo pr-12" />
        <button type="button" onClick={() => setV(!v)} aria-label={v ? "Esconder senha" : "Mostrar senha"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-cinza">{v ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
      </div>
    </div>
  );
}
