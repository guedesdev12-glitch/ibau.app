import { exigirPapel } from "@/lib/auth";
import { Ambiente } from "@/components/ambiente";
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await exigirPapel("facilitador", "coordenacao");
  return <Ambiente u={u} area={u.roles.includes("coordenacao") ? "coordenacao" : "facilitador"}>{children}</Ambiente>;
}
