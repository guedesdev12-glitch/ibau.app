import { usuarioAtual } from "@/lib/auth";
import { Ambiente, areaDe } from "@/components/ambiente";
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await usuarioAtual();
  if (!u || u.mustChange || !u.consented) return children; // a pagina redireciona e guarda o destino
  return <Ambiente u={u} area={areaDe(u)}>{children}</Ambiente>;
}
