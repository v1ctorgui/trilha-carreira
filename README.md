# Trilha de Carreira — Grand Prix

Ferramenta interna da **Programa Leilões** para visualizar trilhas de carreira com tema de
Fórmula 1: cada departamento vira um circuito, e cada cargo uma etapa da corrida, com as
próximas posições possíveis e as mudanças entre setores.

- 12 departamentos (Planejamento / Eventos, Marketing, Gente & Gestão, Jurídico, Operações
  Leilão, Comercial Leilões, Suprimentos, Crédito & Cadastro, Financeiro, Controladoria &
  Contabilidade, T.I. e Processos Comerciais).
- Clique em um cargo para ver descrição, competências e próximos passos.
- Zoom, arraste e filtro por setor na pista.
- Login restrito a contas Google de domínios autorizados pela empresa.

## Stack

- [TanStack Start](https://tanstack.com/start) (React 19, SSR, file-based routing) + TypeScript
- Vite, Tailwind CSS 4, componentes shadcn/ui
- PostgreSQL serverless ([Neon](https://neon.tech))
- Vitest
- Build via Nitro, projeto conectado ao [Lovable](https://lovable.dev)

## Rodando localmente

Requisitos: Node.js 22.6+ e npm.

```sh
git clone https://github.com/v1ctorgui/trilha-carreira.git
cd trilha-carreira
npm install
cp .env.example .env.local   # preencha os valores, veja o próprio arquivo
npm run db:apply             # cria as tabelas e carrega as trilhas iniciais
npm run dev                  # http://localhost:8080
```

As variáveis de `.env.local` estão descritas em `.env.example`. Não commitar esse arquivo
(já está no `.gitignore`).

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm run preview` | Build de produção / prévia local |
| `npm test` | Testes (Vitest) |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run db:seed` | Gera `database/seed.sql` a partir de `src/data/career.ts` |
| `npm run db:apply` | Aplica o schema e o seed no banco (só popula se estiver vazio) |

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `src/routes/` | Rotas (file-based: cada `.tsx` é uma página) |
| `src/data/career.ts` | Dados de departamentos e cargos de todas as trilhas |
| `src/components/` | Componentes de UI, incluindo o circuito interativo |
| `src/server/` | Lógica de servidor (autenticação, banco de dados) |
| `database/` | `schema.sql` e `seed.sql` |
| `scripts/` | Scripts de geração/aplicação do banco |

## Adicionando um departamento

Cada trilha é um registro em `src/data/career.ts`, renderizado pela rota compartilhada
`/trilha/$dept` — **não crie um arquivo de rota por departamento**. Depois de editar os dados,
rode `npm run db:seed` e aplique no banco com `npm run db:apply`.

## Lovable

O projeto está conectado ao [Lovable](https://lovable.dev): mudanças enviadas à branch conectada
aparecem no editor, e mudanças feitas no editor sincronizam de volta para este repositório.
Evite reescrever o histórico já publicado (force push, rebase/amend de commits já enviados).
