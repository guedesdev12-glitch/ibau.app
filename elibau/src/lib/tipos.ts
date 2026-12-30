export type StatusAula = "nao_iniciada" | "em_andamento" | "pendente" | "em_correcao" | "concluida" | "vencida";
export const STATUS_AULA: Record<StatusAula, string> = { nao_iniciada: "Não iniciada", em_andamento: "Em andamento", pendente: "Pendente", em_correcao: "Em correção", concluida: "Concluída", vencida: "Vencida" };
export type Nivel = "em_dia" | "atencao" | "acompanhamento" | "prioridade" | "concluido";
export const NIVEL: Record<Nivel, string> = { em_dia: "Em dia", atencao: "Atenção", acompanhamento: "Acompanhamento", prioridade: "Prioridade", concluido: "Concluído" };
export const COMPONENTE: Record<string, string> = { presenca: "Presença e participação", trilhas: "Trilhas digitais", questoes: "Questões das videoaulas", praticas: "Atividades e práticas", avaliacao_final: "Avaliação final", formativo: "Compromisso formativo" };
export const ESTADO: Record<string, string> = { rascunho: "Rascunho", em_revisao: "Em revisão", aprovado: "Aprovado", publicado: "Publicado", arquivado: "Arquivado" };
export const PAPEL: Record<string, string> = { aluno: "Aluno", facilitador: "Facilitador", coordenacao: "Coordenação", admin_tecnico: "Administrador técnico" };
export const TIPO_QUESTAO: Record<string, string> = { multipla_escolha: "Múltipla escolha", multipla_selecao: "Múltipla seleção", verdadeiro_falso: "Verdadeiro ou falso", associacao: "Associação", discursiva: "Resposta discursiva" };
export type Questao = { id: string; kind: string; prompt: string; options: unknown; answer_key: unknown; justification: string | null; position: number };
export type Criterio = { nome: string; peso: number };
export type Retorno = { ok?: string; erro?: string } | null;
/** As turmas se reunem as tercas e aos domingos; os outros dias existem so para remarcacoes. */
export const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const DIAS_DE_AULA = [2, 0];
export const hora = (h: string | null | undefined) => h ? `${+h.slice(0, 2)}h${h.slice(3, 5) === "00" ? "" : h.slice(3, 5)}` : "";
export const MODULOS = ["Crer", "Viver", "Liderar"];
/** Dados da ficha que nao precisam de coluna propria. */
export type Detalhes = { bairro?: string; estado_civil?: string; batizado?: string; membro_desde?: string; ministerio?: string; emergencia_nome?: string; emergencia_fone?: string };
/** Cor do modulo: vem das cores do logo. */
export const corModulo = (m: number) => (["mod-crer", "mod-viver", "mod-liderar"][m - 1] ?? "mod-crer");
