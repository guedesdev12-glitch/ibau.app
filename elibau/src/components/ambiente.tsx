import { headers } from "next/headers";
import { one } from "@/lib/db";
import { iniciais } from "@/lib/format";
import type { User } from "@/lib/auth";
import { Casca, type Item } from "./casca";

export type Area = "aluno" | "facilitador" | "coordenacao";
export async function Ambiente({ u, area, children }: { u: User; area: Area; children: React.ReactNode }) {
  await headers();
  const fila = area === "aluno" ? 0 : (await one<{ n: number }>(`select count(*)::int n from escola.attempts t join escola.activities a on a.id=t.activity_id join escola.lessons l on l.id=a.lesson_id
    where t.score is null and t.invalidated_reason is null and ($2 or exists(select 1 from escola.class_facilitators f where f.class_id=t.class_id and f.subject_id=l.subject_id and f.user_id=$1))`, [u.id, area === "coordenacao"]))!.n;
  const avisos = (await one<{ n: number }>("select count(*)::int n from escola.notifications where user_id=$1 and read_at is null", [u.id]))!.n;
  const coord = u.roles.includes("coordenacao");
  const insc = area === "coordenacao" && coord ? (await one<{ n: number }>("select count(*)::int n from escola.applications where status='pendente'"))!.n : 0;
  const itens: Item[] = area === "aluno"
    ? [{ href: "/jornada", nome: "Jornada", icone: "inicio" }, { href: "/trilha", nome: "Trilha", icone: "trilha" }, { href: "/notas", nome: "Notas", icone: "notas" }, { href: "/perfil", nome: "Perfil", icone: "perfil" }]
    : area === "facilitador"
      ? [{ href: "/turmas", nome: "Turmas", icone: "turmas" }, { href: "/correcoes", nome: "Correções", icone: "correcoes", n: fila }, { href: "/guias", nome: "Aulas", icone: "aulas" }, { href: "/perfil", nome: "Perfil", icone: "perfil" }]
      : coord
        ? [{ href: "/coordenacao", nome: "Painel", icone: "painel" },
          { href: "/coordenacao/alunos", nome: "Alunos", icone: "alunos", grupo: "Pessoas" }, { href: "/coordenacao/inscricoes", nome: "Inscrições", icone: "inscricoes", grupo: "Pessoas", n: insc, so: "mesa" }, { href: "/coordenacao/pessoas", nome: "Equipe e acessos", icone: "pessoas", grupo: "Pessoas", so: "mesa" },
          { href: "/coordenacao/turmas", nome: "Turmas", icone: "turmas", grupo: "Ensino" }, { href: "/coordenacao/calendario", nome: "Calendário", icone: "calendario", grupo: "Ensino", so: "mesa" }, { href: "/coordenacao/curriculo", nome: "Currículo", icone: "curriculo", grupo: "Ensino" }, { href: "/coordenacao/videos", nome: "Videoaulas", icone: "videos", grupo: "Ensino", so: "mesa" }, { href: "/correcoes", nome: "Correções", icone: "correcoes", grupo: "Ensino", n: fila, so: "mesa" },
          { href: "/coordenacao/comunicados", nome: "Comunicados", icone: "comunicados", grupo: "Acompanhamento", so: "mesa" }, { href: "/coordenacao/relatorios", nome: "Relatórios", icone: "relatorios", grupo: "Acompanhamento", so: "mesa" }, { href: "/coordenacao/certificados", nome: "Certificados", icone: "certificados", grupo: "Acompanhamento", so: "mesa" },
          { href: "/coordenacao/qrcodes", nome: "QR Codes", icone: "qr", grupo: "Ajustes", so: "mesa" }, { href: "/coordenacao/regras", nome: "Regras", icone: "regras", grupo: "Ajustes", so: "mesa" }, { href: "/coordenacao/auditoria", nome: "Histórico", icone: "auditoria", grupo: "Ajustes", so: "mesa" }]
        : [{ href: "/coordenacao/pessoas", nome: "Pessoas", icone: "pessoas" }, { href: "/coordenacao/auditoria", nome: "Histórico", icone: "auditoria" }, { href: "/perfil", nome: "Perfil", icone: "perfil" }];
  const areas = [
    u.roles.includes("aluno") && { href: "/jornada", nome: "Aluno", ativa: area === "aluno" },
    u.roles.includes("facilitador") && { href: "/turmas", nome: "Facilitador", ativa: area === "facilitador" },
    (coord || u.roles.includes("admin_tecnico")) && { href: coord ? "/coordenacao" : "/coordenacao/pessoas", nome: coord ? "Coordenação" : "Administração", ativa: area === "coordenacao" },
  ].filter((x) => !!x);
  return <Casca itens={itens} areas={areas} nome={u.name} sigla={iniciais(u.name)} avisos={avisos} demo={process.env.SEED_DEMO === "1"}>{children}</Casca>;
}
/** Paginas comuns (avisos, perfil, correcoes) usam o ambiente principal da pessoa. */
export const areaDe = (u: User): Area => (u.roles.includes("coordenacao") || u.roles.includes("admin_tecnico") ? "coordenacao" : u.roles.includes("facilitador") ? "facilitador" : "aluno");
