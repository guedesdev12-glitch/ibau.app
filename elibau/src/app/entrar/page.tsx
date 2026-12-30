import { redirect } from "next/navigation";
import { inicioDe, rotaSegura, usuarioAtual } from "@/lib/auth";
import { portalDe } from "@/lib/portal";

export default async function P({ searchParams }: { searchParams: Promise<{ volta?: string; aviso?: string }> }) {
  const sp = await searchParams, volta = rotaSegura(sp.volta), u = await usuarioAtual();
  if (u) redirect(volta ?? inicioDe(u));
  const s = new URLSearchParams(Object.entries({ volta: volta ?? "", aviso: sp.aviso ?? "" }).filter(([, v]) => v));
  redirect(`/entrar/${portalDe(volta)}${s.size ? `?${s}` : ""}`);
}
