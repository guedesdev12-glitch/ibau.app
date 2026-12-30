import type { Prov } from "@/lib/externo";
import type { Portal } from "@/lib/portal";
const G = <svg viewBox="0 0 48 48" className="size-5" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6l7.9-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" /></svg>;
const A = <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M17.05 12.54c-.03-2.7 2.2-4 2.3-4.06-1.25-1.83-3.2-2.08-3.9-2.11-1.66-.17-3.24.98-4.08.98-.84 0-2.14-.95-3.52-.93-1.81.03-3.48 1.05-4.41 2.67-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.96 2.75 3.36 2.7 1.35-.05 1.86-.87 3.49-.87 1.63 0 2.09.87 3.52.84 1.45-.02 2.37-1.32 3.26-2.62 1.03-1.5 1.45-2.96 1.47-3.03-.03-.01-2.82-1.08-2.84-4.31zM14.37 4.6c.74-.9 1.24-2.15 1.1-3.4-1.06.05-2.36.71-3.12 1.6-.69.8-1.29 2.07-1.13 3.29 1.19.1 2.4-.6 3.15-1.49z" /></svg>;
/** Botoes do Google e da Apple. Aparecem so quando a chave do provedor esta configurada. */
export function EntradaExterna({ provs, volta, portal }: { provs: Prov[]; volta: string | null; portal: Portal }) {
  if (!provs.length) return null;
  return (<div className="mt-6">
    <div className="grid gap-3">{provs.map((p) => <a key={p} href={`/api/entrar/${p}?portal=${portal}${volta ? `&volta=${encodeURIComponent(volta)}` : ""}`} className={`botao w-full ${p === "apple" ? "bg-black hover:bg-[#262626]" : "botao-2"}`}>{p === "google" ? G : A}{p === "google" ? "Entrar com Google" : "Entrar com Apple"}</a>)}</div>
    <p className="mt-6 flex items-center gap-4 text-[0.9375rem] text-cinza before:h-px before:flex-1 before:bg-linha after:h-px after:flex-1 after:bg-linha">ou com e-mail e senha</p>
  </div>);
}
