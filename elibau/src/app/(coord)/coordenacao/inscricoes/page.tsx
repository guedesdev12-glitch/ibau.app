import type { Metadata } from "next";
import Link from "next/link";
import { decidirInscricao } from "@/actions/gestao";
import { Enviar, Form } from "@/components/form";
import { Inicial, Titulo, Vazio } from "@/components/ui";
import { exigirPapel } from "@/lib/auth";
import { q } from "@/lib/db";
import { dia, diaHora } from "@/lib/format";
import type { Detalhes } from "@/lib/tipos";
import { formataFone, linkZap } from "@/lib/zap";

export const metadata: Metadata = { title: "Inscrições" };
type I = { id: string; name: string; email: string; phone: string; birth_date: string | null; city: string | null; congregation: string | null; cell: string | null; leader: string | null; guardian: string | null; leader_phone: string | null; discipler: string | null; discipler_phone: string | null; details: Detalhes; created_at: Date; turma: string; tem_conta: boolean; status: string; decided_at: Date | null };
export default async function P() {
  await exigirPapel("coordenacao");
  const [p, abertas] = await Promise.all([q<I>("select a.*,c.name turma,exists(select 1 from escola.users u where lower(u.email)=lower(a.email)) tem_conta from escola.applications a join escola.classes c on c.id=a.class_id where a.status='pendente' or a.decided_at>now()-interval '30 days' order by a.status<>'pendente',a.decided_at desc,a.created_at"), q<{ id: string; name: string }>("select id,name from escola.classes where active and signup_code is not null order by name")]);
  return (<><Titulo texto={abertas.length ? <>Inscrições abertas em {abertas.map((t, i) => <span key={t.id}>{i > 0 && ", "}<Link href={`/coordenacao/turmas/${t.id}?aba=inscricoes`} className="font-semibold text-azul underline underline-offset-4">{t.name}</Link></span>)}.</> : "Para receber inscrições, abra o link dentro de uma turma."}>Inscrições</Titulo>
    {p.length ? <ul className="grid items-start gap-5 xl:grid-cols-2">{p.map((x) => { const dados = [["Turma", x.turma], ["Celular", formataFone(x.phone)], ["Nascimento", x.birth_date?.split("-").reverse().join("/")], ["Responsável", x.guardian], ["Cidade", [x.city, x.details.bairro].filter(Boolean).join(", ")], ["Congregação", x.congregation], ["Célula", x.cell], ["Líder", [x.leader, formataFone(x.leader_phone)].filter(Boolean).join(", ")], ["Discipulador", [x.discipler, formataFone(x.discipler_phone)].filter(Boolean).join(", ")], ["Emergência", [x.details.emergencia_nome, formataFone(x.details.emergencia_fone ?? null)].filter(Boolean).join(", ")]].filter(([, v]) => v) as string[][]; return (
      <li key={x.id} className="bloco p-5 sm:p-7"><div className="flex items-center gap-4"><Inicial nome={x.name} /><div className="min-w-0 flex-1"><h2 className="text-xl">{x.name}</h2><p className="truncate text-cinza">{x.email}</p></div><p className="num text-sm text-cinza">{dia(x.created_at)}</p></div>
        {x.status === "pendente" && <dl className="mt-4 grid gap-x-5 gap-y-2 sm:grid-cols-2">{dados.map(([r, v]) => <div key={r}><dt className="text-sm text-cinza">{r}</dt><dd className="font-medium">{r === "Celular" ? <a href={linkZap(x.phone)} target="_blank" rel="noreferrer" className="text-azul underline underline-offset-4">{v}</a> : v}</dd></div>)}</dl>}
        {x.status === "pendente" && x.tem_conta && <p className="mt-4 rounded-xl bg-[#fff1d1] px-3.5 py-3 text-[#6f4700]">Já existe uma conta com este e-mail. Ao aprovar, a matrícula vai para ela e a ficha atual não muda.</p>}
        <Form acao={decidirInscricao.bind(null, x.id)} className="mt-4">{x.status === "pendente" ? <div className="flex flex-wrap gap-2"><Enviar name="acao" value="aprovar">Aprovar e matricular</Enviar><Enviar name="acao" value="recusar" className="botao botao-2">Recusar</Enviar></div> : <p className="text-cinza">{x.status === "aprovada" ? "Aprovada" : "Recusada"} em {diaHora(x.decided_at)}, para {x.turma}.</p>}</Form></li>); })}</ul> : <Vazio titulo="Nenhuma inscrição para responder">Os pedidos feitos pelo link da turma aparecem aqui.</Vazio>}</>);
}
