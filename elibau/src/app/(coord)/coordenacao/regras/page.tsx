import type { Metadata } from "next";
import { salvarAlertas, salvarConclusao, salvarPesos } from "@/actions/coordenacao";
import { FormConclusao, FormPesos } from "@/components/form-regras";
import { PainelAlertas } from "@/components/regras-painel";
import { Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { limiares } from "@/lib/progresso";

export const metadata: Metadata = { title: "Regras" };
export default async function P() {
  await exigirPapel("coordenacao");
  const l = await limiares();
  return (<><Titulo texto="Valem para todas as turmas que não têm regra própria. Toda mudança fica no histórico.">Regras</Titulo>
    <div className="space-y-6"><div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]"><FormPesos classId={null} acao={salvarPesos.bind(null, null)} titulo="Composição da nota" /><FormConclusao classId={null} acao={salvarConclusao.bind(null, null)} titulo="Para ser aprovado" /></div>
      <PainelAlertas ini={l} acao={salvarAlertas} /></div></>);
}
