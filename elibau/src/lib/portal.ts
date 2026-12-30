/** As tres portas de entrada. A porta so muda a tela e o destino: a permissao vem sempre do cadastro. */
export const PORTAIS = {
  aluno: { nome: "Aluno", sou: "Sou aluno", papel: "aluno", area: "/jornada" },
  professor: { nome: "Professor", sou: "Sou professor", papel: "facilitador", area: "/turmas" },
  coordenacao: { nome: "Coordenação", sou: "Sou da coordenação", papel: "coordenacao", area: "/coordenacao" },
} as const;
export type Portal = keyof typeof PORTAIS;
export const ehPortal = (v: unknown): v is Portal => typeof v === "string" && Object.hasOwn(PORTAIS, v);
/** Quem chega por um link da plataforma cai na porta certa. */
export const portalDe = (volta: string | null): Portal => (volta?.startsWith("/coordenacao") ? "coordenacao" : volta && /^\/(turmas|correcoes|guias)/.test(volta) ? "professor" : "aluno");
/** Destino depois de entrar: a area da porta escolhida, se a pessoa tiver esse papel. */
export const areaDo = (portal: unknown, roles: readonly string[]) => (ehPortal(portal) && roles.includes(PORTAIS[portal].papel) ? PORTAIS[portal].area : null);
