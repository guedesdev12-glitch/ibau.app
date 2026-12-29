import type { Metadata } from "next";
import { salvarAlertas, salvarConclusao, salvarPesos } from "@/actions/coordenacao";
import { Enviar, Form } from "@/components/form";
import { FormConclusao, FormPesos } from "@/components/form-regras";
import { Titulo } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { limiares } from "@/lib/progresso";

export const metadata: Metadata = { title: "Regras" };
export default async function P() {
  await exigirPapel("coordenacao");
  const l = await limiares();
  const c: [keyof typeof l, string][] = [["pendencias_atencao", "Pendências para entrar em atenção"], ["pendencias_acompanhamento", "Pendências para acompanhamento (o dobro vira prioridade)"], ["dias_sem_acesso_atencao", "Dias sem acesso para atenção"], ["dias_sem_acesso_prioridade", "Dias sem acesso para prioridade"], ["frequencia_minima", "Frequência abaixo de (%)"], ["nota_minima", "Média nas questões abaixo de"]];
  return (<><Titulo texto="Valem para todas as turmas que não têm regra própria. Toda mudança fica no histórico.">Regras</Titulo><div className="grid items-start gap-6 lg:grid-cols-2"><FormPesos classId={null} acao={salvarPesos.bind(null, null)} titulo="Composição da nota" />
    <div className="space-y-6"><FormConclusao classId={null} acao={salvarConclusao.bind(null, null)} titulo="Conclusão da disciplina" />
      <section className="bloco p-5 sm:p-7"><h2 className="text-2xl font-bold">Alertas de acompanhamento</h2><p className="mt-1 text-cinza">Definem quando um aluno muda de situação no painel.</p><Form acao={salvarAlertas} className="mt-4 space-y-3">{c.map(([k, n]) => <label key={k} className="grid grid-cols-[1fr_5.5rem] items-center gap-4"><span className="font-medium">{n}</span><input name={k} inputMode="numeric" defaultValue={l[k]} className="campo num text-center" /></label>)}<Enviar>Salvar alertas</Enviar></Form></section></div></div></>);
}
