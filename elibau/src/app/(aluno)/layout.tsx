import { exigirPapel } from "@/lib/auth";
import { Ambiente } from "@/components/ambiente";
export const dynamic = "force-dynamic";
export default async function L({ children }: { children: React.ReactNode }) {
  return <Ambiente u={await exigirPapel("aluno")} area="aluno">{children}</Ambiente>;
}
