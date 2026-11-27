# API de treinos esportivos

Atividade Avaliativa 04 de Desenvolvimento Web II. API REST em Node.js, Express e MySQL com Sequelize. A aplicação permite cadastrar jogadores, registrar sessões, consultar o histórico e comparar a carga semanal com um limite definido pela comissão técnica.

## Como executar

Requisitos: Node.js 20 ou superior, npm e MySQL em execução. No MySQL Workbench, crie o banco de desenvolvimento:

```sql
CREATE DATABASE IF NOT EXISTS atividade4_treinos
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

Na pasta do projeto, execute:

```powershell
npm install
Copy-Item .env.example .env
```

Preencha no `.env` o host, a porta, o nome do banco, o usuário e a senha do seu MySQL. Em seguida execute:

```powershell
npm run db:setup
npm run db:seed
npm start
```

O Swagger fica em [http://localhost:3000/docs/](http://localhost:3000/docs/). A especificação está em [http://localhost:3000/openapi.json](http://localhost:3000/openapi.json). Se mudar `PORT`, use a porta configurada.

### Criação de tabelas e dados

O script `db:setup` executa `sequelize.sync()` explicitamente em desenvolvimento. A sincronização cria tabelas, índices e chave estrangeira a partir dos modelos. Execute-a uma vez após criar o banco. O comando `npm start` apenas verifica a conexão e inicia o servidor. Para evoluir um esquema já existente, use migrations do Sequelize.

O comando `db:seed` insere, em uma transação, seis atletas e vinte sessões entre 5 e 18 de outubro de 2026. Ele cria o limite de 100 pontos se ainda não houver configuração. Rode o seed em uma base dedicada à atividade. Se houver códigos `DEMO-01` a `DEMO-20` conflitantes, a transação é revertida. Consulte `GET /jogadores` para confirmar os IDs atribuídos.

## Endpoints

| Método | Rota | Finalidade |
| --- | --- | --- |
| POST | `/jogadores` | Cadastrar jogador ativo |
| GET | `/jogadores` | Listar jogadores |
| GET | `/jogadores/:id` | Consultar jogador |
| PUT | `/jogadores/:id` | Atualizar nome e posição |
| PATCH | `/jogadores/:id/desativar` | Desativar jogador e preservar seus treinos |
| GET | `/configuracao` | Consultar limite semanal |
| PUT | `/configuracao` | Criar ou atualizar limite semanal |
| POST | `/treinos` | Registrar uma sessão e calcular a carga |
| GET | `/treinos` | Listar sessões com dados do jogador |
| GET | `/treinos/jogador/:id` | Listar sessões de um jogador |
| DELETE | `/treinos/:codigo` | Excluir a sessão identificada pelo código |
| GET | `/relatorios/semanal?data=2026-10-05` | Consolidar a semana da data informada |

Os filtros da listagem são `jogadorId`, `tipo`, `posicao`, `inicio` e `fim`. As datas aceitam `AAAA-MM-DD` e o período inclui as duas pontas. A rota por jogador aceita os mesmos filtros com o atleta definido pelo caminho.

## Regras e relatório

- Posições `G` (goleiro), `Z` (zagueiro), `M` (meio-campista) e `A` (atacante).
- A carga é duração em minutos ÷ 10 × intensidade × multiplicador. Os multiplicadores são 1,5 para físico (`F`), 1,2 para técnico (`T`) e 1,0 para estratégico (`E`). A intensidade vai de 1 a 10 e a duração deve ser um inteiro positivo.
- O relatório usa datas civis armazenadas à meia-noite UTC. A consulta inclui a segunda-feira às 00h e termina imediatamente antes da segunda seguinte.
- O limite atual do clube vale para qualquer semana consultada. Uma soma exatamente igual ao limite recebe `DENTRO DO LIMITE`. Configure o valor com `PUT /configuracao` antes de consultar o relatório.
- O ranking inclui jogadores com ao menos uma sessão na semana, inclusive atletas desativados que tenham histórico nesse período. Em caso de empate, o relatório lista todos os jogadores empatados.
- Em semana vazia, o total e a contagem de risco são zero, os rankings ficam vazios e as médias ficam `null`. Tipos e posições sem sessões também têm média `null`. A média por posição é calculada sobre as sessões dos atletas daquela posição.
- O alerta é um indicador didático de carga de treino.

## Organização e uso de Sequelize e async/await

| Caminho | Responsabilidade |
| --- | --- |
| `src/server.js` e `src/app.js` | Conexão inicial, configuração HTTP, Swagger e tratamento central de erros |
| `src/config/database.js` | Credenciais via dotenv e instância Sequelize com dialeto MySQL |
| `src/models/index.js` | Tipos, validações e associações `Jogador.hasMany(Treino)` e `Treino.belongsTo(Jogador)` |
| `src/routes/index.js` e `src/controllers/index.js` | Mapeamento das rotas, execução dos serviços com `await` e respostas JSON |
| `src/services/` | Operações assíncronas, consultas, registro de sessões e relatório |
| `src/domain/regras.js` | Cálculo da carga, datas e validações compartilhadas |
| `src/docs/openapi.js` | Contrato OpenAPI com parâmetros, corpos, respostas e exemplos |
| `scripts/` | Criação de tabelas, dados de demonstração e seed transacional |
| `tests/` | Testes unitários e testes HTTP com MySQL |

A requisição passa pela rota e pelo controller, que aguarda o serviço. Os serviços chamam o Sequelize com `await` para criar, consultar, atualizar ou excluir registros. A listagem de treinos utiliza `findAll`, `where` e `include`. O relatório combina `count`, `fn`, `col` e `group` para calcular totais e médias no banco. O middleware retorna erros em JSON e mantém detalhes de banco e credenciais fora da resposta.

## Testes e roteiro para o Swagger

Execute os testes unitários com `npm test`.

Para executar os testes HTTP, crie um banco separado e vazio no Workbench:

```sql
CREATE DATABASE IF NOT EXISTS atividade4_treinos_test
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

Em PowerShell, aponte temporariamente para o banco de teste:

```powershell
$env:DB_NAME = 'atividade4_treinos_test'
npm run test:api
Remove-Item Env:DB_NAME
```

A suíte cria as tabelas e usa uma instância HTTP local. Ela cadastra a massa pela API, verifica os relatórios, testa um erro interno simulado e remove os dados que gerou. Use um banco dedicado terminado em `_test` para essa execução.

### Requisições e resultados esperados

Abra o Swagger, expanda cada operação e use **Try it out** → **Execute**. As capturas de evidência devem mostrar a rota, os parâmetros ou o JSON enviado, o status e a área **Response body**. Primeiro confirme os IDs em `GET /jogadores` e o limite de 100 com `PUT /configuracao`.

| Operação | Dados | Resultado esperado |
| --- | --- | --- |
| GET `/jogadores` | Sem parâmetros, após o seed | `200`, seis atletas e as quatro posições |
| PUT `/configuracao` | `{"cargaMaximaSemanal":100}` | `200`, limite de 100 |
| GET `/treinos` | ID da Ana, tipo `F`, início `2026-10-05`, fim `2026-10-11` | `200`, `DEMO-01` com carga `72` e objeto `jogador` |
| GET `/relatorios/semanal` | Data `2026-10-05` | `200`, 12 treinos, Ana com 108 em risco, Bruno com 100 dentro do limite |
| GET `/relatorios/semanal` | Data `2026-10-12` | `200`, 8 treinos, Bruno com 114 em risco, Ana com 15 |
| GET `/relatorios/semanal` | Data `2026-10-26` | `200`, zero treinos, médias `null` e rankings vazios |
| POST `/treinos` | Código `DEMO-01` e demais campos válidos | `409`, código já cadastrado |
| POST `/treinos` | Novo código e intensidade `11` | `400`, intensidade inválida |
| POST `/treinos` | Novo código e duração `0` | `400`, duração inválida |
| POST `/treinos` | Novo código e jogadorId `2147483647` em base de demonstração | `404`, jogador não encontrado |
| PATCH `/jogadores/:id/desativar` | ID da Ana. Depois tente cadastrar uma sessão para ela e consultar seu histórico | `200` com `ativo: false`, `409` no cadastro e `200` no histórico |
| DELETE `/treinos/:codigo` | Crie uma sessão temporária e envie seu código duas vezes | `200` na primeira chamada e `404` na segunda |

Para um exemplo de **POST /treinos** com resposta `201`, use a sessão abaixo antes de desativar a atleta. Troque `jogadorId` pelo ID real da Ana. A data foi escolhida fora das semanas comparadas. O cálculo manual é (60 ÷ 10) × 8 × 1,5 = **72 pontos**.

```json
{
  "codigo": "SWAGGER-01",
  "jogadorId": 1,
  "dataTreino": "2026-10-19",
  "tipo": "F",
  "duracaoMin": 60,
  "intensidade": 8
}
```

Para testar os erros da tabela, reutilize esse JSON e mude o campo indicado. Use códigos distintos nos testes de entrada inválida e de atleta inativo. Depois, use `SWAGGER-01` para testar a exclusão.

Para obter a resposta `500` no Swagger em ambiente de teste, inicie a API usando uma instância MySQL dedicada, deixe o Swagger aberto e desligue apenas essa instância. Execute `GET /treinos` e confira o corpo `{"erro":"Erro interno do servidor."}`. A suíte HTTP também cobre esse retorno com uma falha simulada, sem interromper o MySQL.

### Comparação esperada com o seed

| Indicador | 5 a 11 de outubro | 12 a 18 de outubro |
| --- | ---: | ---: |
| Treinos | 12 | 8 |
| Atletas em risco | 1 | 1 |
| Carga Ana (G) | 108 | 15 |
| Carga Bruno (Z) | 100 | 114 |
| Carga Caio (M) | 54 | 36 |
| Carga Daniela (A) | 30 | 18 |
| Carga Elisa (Z) | 30 | 27 |
| Carga Fábio (A) | 36 | 52,8 |
| Média por tipo F / T / E | 40,5 / 24 / 25 | 45 / 29,6 / 19,5 |
| Sessões por posição G / Z / M / A | 2 / 4 / 2 / 4 | 1 / 3 / 1 / 3 |
| Média por posição G / Z / M / A | 54 / 32,5 / 27 / 16,5 | 15 / 47 / 36 / 23,6 |
