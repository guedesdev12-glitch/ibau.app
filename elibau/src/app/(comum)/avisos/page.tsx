import type { Metadata } from "next";
import Link from "next/link";
import { lerAvisos } from "@/actions/acesso";
import { MarcaLidos } from "@/components/marca-lidos";
import { Titulo, Vazio } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { q } from "@/lib/db";
import { diaHora } from "@/lib/format";

export const metadata: Metadata = { title: "Avisos" };
export default async function P() {
  const u = await exigirUsuario("/avisos");
  const n = await q<{ id: string; title: string; body: string | null; href: string | null; sent_at: Date; read_at: Date | null }>("select id,title,body,href,sent_at,read_at from escola.notifications where user_id=$1 order by sent_at desc limit 60", [u.id]);
  return (<div className="max-w-3xl"><Titulo>Avisos</Titulo><MarcaLidos acao={lerAvisos} />
    {n.length ? <ul className="bloco divide-y divide-linha px-5">{n.map((x) => { const c = <><span className={`mt-2 size-2.5 shrink-0 rounded-full ${x.read_at ? "bg-transparent" : "bg-vermelho"}`} aria-label={x.read_at ? undefined : "Não lido"} /><span className="min-w-0 flex-1"><span className="block font-semibold">{x.title}</span>{x.body && <span className="block whitespace-pre-line break-words text-cinza">{x.body}</span>}<span className="num text-sm text-cinza">{diaHora(x.sent_at)}</span></span></>; return <li key={x.id}>{x.href ? <Link href={x.href} className="flex gap-3 py-4 hover:text-azul">{c}</Link> : <div className="flex gap-3 py-4">{c}</div>}</li>; })}</ul> : <Vazio titulo="Nenhum aviso por enquanto" />}</div>);
}
