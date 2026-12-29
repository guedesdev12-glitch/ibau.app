# ELIBAU, Escola de Liderança IBAU

Plataforma de cursos: Next.js, Postgres (Neon) e Vercel. É independente do aplicativo que fica na raiz deste repositório.

## Rodar localmente
1. `npm ci`
2. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL`.
3. `node --env-file=.env.local scripts/migrate.mjs` e depois `npm run dev`

## Publicação
Na Vercel, o diretório raiz do projeto é `elibau`. O build executa `vercel-build`, que aplica as migrações de `db/` uma única vez cada e depois compila.

- `SEED_DEMO=1` cria uma turma fictícia e mostra a faixa de demonstração. Use só em homologação.
- `APP_URL` é o endereço gravado nos QR Codes. Defina o domínio oficial antes de imprimir os manuais.
- Os títulos e o conteúdo das aulas ficam no banco, não no repositório.

## Onde fica cada regra
- `src/lib/auth.ts`: sessão, perfis e acesso por turma. Toda página e ação confere no servidor.
- `src/lib/progresso.ts`: situação das aulas e alertas com motivo.
- `src/lib/correcao.ts` e `escola.resultado_disciplina` no banco: notas.
- `src/app/api/progresso`: vídeo. O servidor não aceita mais tempo assistido do que o tempo decorrido.
- Versões publicadas são imutáveis no banco. Mudanças criam uma nova versão e o QR Code continua o mesmo.
