# DATECA · Aplicativo do aluno

## Arquitetura

A referência comum está em `app-dateca-backend/docs/arquitetura/README.md`. Consulte as [convenções Angular](https://github.com/DevIgorsf/app-dateca-backend/blob/develop/docs/arquitetura/convencoes.md#angular) e o [roadmap da arquitetura](https://github.com/DevIgorsf/app-dateca-backend/blob/develop/docs/roadmap/arquitetura.md).

Turmas e a prova (abertura, retomada, rascunho e envio) já seguem essa organização em `src/app/features`. Agrupe novas extrações do mesmo modo e preserve as rotas existentes. A API valida permissões, vínculos e prazos.

| Pasta | Conteúdo | O lint recusa |
|---|---|---|
| presentation | Componentes | HttpClient, clientes HTTP e endereço da API |
| application | Fachada fornecida pela tela, com o estado, e o rascunho automático | HttpClient e componentes |
| infrastructure | Clientes HTTP | Fachadas e componentes |
| domain | Tipos e regras puras | Angular, RxJS e as outras pastas |

As regras ficam em `eslint.config.js`, e o CI executa `npm run lint`. O simulado, em `pages/client/simulados`, ainda não foi separado, mas usa o mesmo rascunho automático e o mesmo cronômetro da prova.

O rascunho também é salvo quando a página é fechada ou fica em segundo plano. Para isso, os pedidos com `keepalive` saem por `fetch`; os demais usam XMLHttpRequest, que informa o progresso do envio de arquivos (`src/app/service/keepalive.backend.ts`).

## Ambiente local

Use Node.js 24.16 e npm. Inicie a API conforme o README de app-dateca-backend. O ambiente de desenvolvimento usa http://localhost:8080.

~~~bash
npm ci
npm start -- --port 4200
~~~

Abra http://localhost:4200. Os aplicativos usam portas distintas para permitir execução simultânea.

## Verificação

~~~bash
npm run lint
npm run build
npx tsc --noEmit -p tsconfig.spec.json
npm test -- --watch=false --browsers=ChromeHeadless
~~~

Os testes de navegador exigem Chrome ou Chromium com CHROME_BIN configurado. O CI executa os testes, compara os testes de contrato com o outro aplicativo e, no repositório da API, percorre a [jornada completa](https://github.com/DevIgorsf/app-dateca-backend/blob/develop/docs/arquitetura/testes.md#jornada-completa). O build de produção substitui src/environments/environment.ts por environment.prod.ts. Confira o endereço da API do Railway nesse arquivo antes de publicar.
