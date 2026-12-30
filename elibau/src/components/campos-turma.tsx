import { paraInput } from "@/lib/format";
export type DadosTurma = { name: string; period: string | null; starts_on: string | null; schedule: string | null; place: string | null; capacity: number | null };
export function CamposTurma({ t }: { t?: DadosTurma }) {
  const c = (n: string, r: string, v: string | number | null | undefined, p?: React.ComponentProps<"input">) => <label className="block"><span className="rotulo">{r}</span><input name={n} defaultValue={v ?? ""} maxLength={120} className="campo" {...p} /></label>;
  return (<div className="grid gap-5 sm:grid-cols-2"><div className="sm:col-span-2">{c("nome", "Nome da turma", t?.name, { required: true, placeholder: "Turma de quinta" })}</div>
    {c("periodo", "Período (opcional)", t?.period, { placeholder: "1º semestre de 2027" })}{c("inicio", "Data de início (opcional)", t?.starts_on ? paraInput(`${t.starts_on}T12:00:00-03:00`) : "", { type: "date" })}
    {c("horario", "Dia e horário (opcional)", t?.schedule, { placeholder: "Quintas, das 19h30 às 21h30" })}{c("local", "Local (opcional)", t?.place, { placeholder: "Sala 2" })}
    {c("vagas", "Vagas (opcional)", t?.capacity, { inputMode: "numeric", placeholder: "Sem limite" })}</div>);
}
