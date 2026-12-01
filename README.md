# Finance App API

API REST de finanças pessoais em Node.js, Express e Prisma. Cuida do cadastro e da autenticação de usuários, do registro de transações (ganhos, gastos e investimentos) e do cálculo do saldo por período.

É o backend do [FinTrack](https://github.com/nilson216/fintrack), o frontend em React que consome esta API.

API publicada: https://finance-app-api-17xp.onrender.com/api

Documentação Swagger: https://finance-app-api-17xp.onrender.com/docs

## Funcionalidades

- Cadastro de usuário com senha armazenada como hash bcrypt.
- Login com e-mail e senha, que devolve um access token (15 minutos) e um refresh token (30 dias), ambos JWT.
- Renovação do par de tokens a partir do refresh token.
- Consulta, atualização e exclusão do próprio usuário.
- Criação, listagem por período, atualização e exclusão de transações do usuário autenticado. Cada transação tem nome, data, valor e tipo (`EARNING`, `EXPENSE` ou `INVESTMENT`).
- Saldo por período: total de ganhos, gastos e investimentos, percentual de cada tipo e saldo (ganhos menos gastos menos investimentos).
- Validação das entradas com Zod.
- Documentação interativa com Swagger UI em `/docs`.

## Endpoints

As rotas autenticadas esperam o cabeçalho `Authorization: Bearer <accessToken>`.

| Método   | Rota                                  | Autenticação | Descrição                                                      |
| -------- | ------------------------------------- | ------------ | -------------------------------------------------------------- |
| `POST`   | `/api/users`                          | Não          | Cria um usuário e devolve os tokens                            |
| `POST`   | `/api/users/login`                    | Não          | Autentica com e-mail e senha e devolve os tokens               |
| `POST`   | `/api/users/refresh-token`            | Não          | Recebe `refreshToken` no corpo e devolve um novo par de tokens |
| `GET`    | `/api/users/me`                       | Sim          | Dados do usuário autenticado                                   |
| `PATCH`  | `/api/users/me`                       | Sim          | Atualiza o usuário autenticado                                 |
| `DELETE` | `/api/users/me`                       | Sim          | Remove o usuário autenticado                                   |
| `GET`    | `/api/users/me/balance?from=&to=`     | Sim          | Saldo do período                                               |
| `GET`    | `/api/transactions/me?from=&to=`      | Sim          | Transações do período                                          |
| `POST`   | `/api/transactions/me`                | Sim          | Cria uma transação                                             |
| `PATCH`  | `/api/transactions/me/:transactionId` | Sim          | Atualiza uma transação                                         |
| `DELETE` | `/api/transactions/me/:transactionId` | Sim          | Remove uma transação                                           |

`from` e `to` são datas no formato `AAAA-MM-DD`. O contrato completo de cada rota está em `docs/swagger.json`.

## Stack

| Parte          | Tecnologias                                         |
| -------------- | --------------------------------------------------- |
| API            | Node.js 20, Express 5, JavaScript (ES Modules)      |
| Banco de dados | PostgreSQL, Prisma 6                                |
| Autenticação   | JSON Web Token, bcrypt                              |
| Validação      | Zod, validator                                      |
| Documentação   | Swagger UI                                          |
| Testes         | Jest, Supertest, Faker                              |
| Infraestrutura | Docker Compose para o banco, GitHub Actions, Render |

## Rodando localmente

Requisitos: Node.js 20, npm e Docker.

```bash
npm install
docker compose up -d postgres
npx prisma migrate deploy
npm run start:dev
```

Crie o arquivo `.env` na raiz antes de rodar as migrations e subir a API (veja a tabela abaixo). O `npm install` já gera o Prisma Client pelo script `postinstall`.

`npm run start:dev` sobe a API com `node --watch`, que reinicia a cada alteração. `npm start` sobe sem o modo watch. Com a API no ar, a documentação fica em `http://localhost:<PORT>/docs`.

## Variáveis de ambiente

| Variável                   | Descrição                                         |
| -------------------------- | ------------------------------------------------- |
| `PORT`                     | Porta em que a API escuta                         |
| `DATABASE_URL`             | String de conexão do PostgreSQL usada pelo Prisma |
| `JWT_ACCESS_TOKEN_SECRET`  | Segredo que assina e valida os access tokens      |
| `JWT_REFRESH_TOKEN_SECRET` | Segredo que assina e valida os refresh tokens     |

O repositório não tem `.env.example`. Os arquivos `.env` e `.env.test` estão no `.gitignore`.

## Banco de dados

O `docker-compose.yml` define dois serviços PostgreSQL:

| Serviço         | Porta no host | Uso                                                   |
| --------------- | ------------- | ----------------------------------------------------- |
| `postgres`      | 5432          | Desenvolvimento. Os dados ficam em `./.postgres-data` |
| `postgres-test` | 5433          | Testes automatizados, sem volume                      |

Usuário, senha e nome do banco de cada serviço estão no próprio `docker-compose.yml`; use esses dados para montar o `DATABASE_URL`.

O schema fica em `prisma/schema.prisma`, com os modelos `User` e `Transaction`, e as migrations em `prisma/migrations`. Para aplicar as migrations:

```bash
npx prisma migrate deploy
```

## Testes

```bash
npm test
npm run test:watch
npm run test:coverage
```

Os testes cobrem adapters, controllers, use cases, repositórios e factories, além de testes de ponta a ponta das rotas com Supertest. Os testes de repositório e de rotas usam um PostgreSQL real.

O que é preciso para rodar:

- Docker em execução. O setup global do Jest sobe o serviço `postgres-test` com `docker compose up -d --wait postgres-test` e aplica o schema com `npx prisma db push`.
- Um arquivo `.env.test` na raiz com `DATABASE_URL` apontando para o banco de testes (porta 5433), `JWT_ACCESS_TOKEN_SECRET` e `JWT_REFRESH_TOKEN_SECRET`.

As tabelas são limpas antes de cada teste. O script `test` define `NODE_OPTIONS` com sintaxe de shell POSIX; no Windows, rode pelo Git Bash ou pelo WSL.

## Estrutura

```
index.js             sobe o servidor na porta definida em PORT
docs/swagger.json    especificação servida em /docs
prisma/              schema, migrations e instância do Prisma Client
src/
  app.js             Express, CORS, rotas e Swagger UI
  routes/            rotas de usuários e transações, com os testes de ponta a ponta
  middlewares/       autenticação por JWT
  controllers/       validação da entrada e resposta HTTP
  use-cases/         regras de negócio
  repository/        acesso ao PostgreSQL com Prisma
  adapters/          bcrypt, JWT e UUID isolados em classes próprias
  factories/         montagem dos controllers com suas dependências
  schemas/           schemas Zod
  errors/            erros de domínio
  tests/             fixtures dos testes
```

Cada controller recebe o use case pelo construtor, e cada use case recebe os repositórios e adapters da mesma forma. Os arquivos de teste ficam ao lado do código que testam.

## Deploy

O workflow `.github/workflows/main.yml` roda a cada push na `main`, em três etapas encadeadas:

1. `check`: ESLint, Prettier e testes.
2. `migrate`: `npx prisma migrate deploy` no banco de produção.
3. `deploy`: chamada ao deploy hook do Render.

Os valores de produção vêm dos secrets do GitHub: `DATABASE_URL`, `JWT_ACCESS_TOKEN_SECRET`, `JWT_REFRESH_TOKEN_SECRET` e `RENDER_DEPLOY_HOOK_URL`.
