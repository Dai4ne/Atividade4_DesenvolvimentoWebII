// Contrato utilizado pelo Swagger UI e disponível em /openapi.json.
const ref = (nome) => ({ $ref: '#/components/schemas/' + nome });
const json = (schema) => ({ 'application/json': { schema } });
const lista = (nome) => ({ type: 'array', items: ref(nome) });
const corpo = (nome) => ({ required: true, content: json(ref(nome)) });
const inteiro = { type: 'integer', minimum: 1, maximum: 2147483647 };
const data = { type: 'string', format: 'date', example: '2026-10-05' };
const posicao = { type: 'string', enum: ['G', 'Z', 'M', 'A'], example: 'G' };
const tipo = { type: 'string', enum: ['F', 'T', 'E'], example: 'F' };
const codigo = { type: 'string', minLength: 1, maxLength: 60, example: 'SWAGGER-01' };
const id = { name: 'id', in: 'path', required: true, schema: inteiro, example: 1 };

const mensagens = {
  400: 'Entrada inválida.',
  404: 'Recurso não encontrado.',
  409: 'Código duplicado ou jogador inativo.',
  500: 'Falha interna.',
};

function operacao(tag, summary, schema, { status = 200, erros = [400, 404], ...opcoes } = {}) {
  const responses = { [status]: { description: status === 201 ? 'Criado.' : 'Sucesso.', content: json(schema) } };
  for (const codigo of [...erros, 500]) {
    responses[codigo] = { description: mensagens[codigo], content: json(ref('Erro')) };
  }
  return { tags: [tag], summary, ...opcoes, responses };
}

const filtrosTreinos = [
  { name: 'tipo', in: 'query', schema: tipo },
  { name: 'posicao', in: 'query', schema: posicao },
  { name: 'inicio', in: 'query', description: 'Primeiro dia incluído.', schema: data },
  { name: 'fim', in: 'query', description: 'Último dia incluído.', schema: { ...data, example: '2026-10-11' } },
];
const dadosJogador = {
  type: 'object',
  required: ['nome', 'posicao'],
  properties: { nome: { type: 'string', minLength: 1, maxLength: 120, example: 'Ana Ribeiro' }, posicao },
};
const dadosTreino = {
  type: 'object',
  required: ['codigo', 'jogadorId', 'dataTreino', 'tipo', 'duracaoMin', 'intensidade'],
  properties: {
    codigo, jogadorId: { ...inteiro, example: 1 }, dataTreino: { ...data, example: '2026-10-19' }, tipo,
    duracaoMin: { ...inteiro, example: 60 },
    intensidade: { type: 'integer', minimum: 1, maximum: 10, example: 8 },
  },
};
const limite = {
  type: 'number', minimum: 0.01, maximum: 9999999999.99, multipleOf: 0.01, example: 100,
};
const contagem = { type: 'integer', minimum: 0 };
const media = { type: 'number', nullable: true, example: 24.5 };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'API de Treinos Esportivos',
    version: '1.0.0',
    description: 'Cadastre jogadores e sessões para acompanhar a carga semanal.',
  },
  servers: [{ url: '/' }],
  tags: ['Jogadores', 'Configuração', 'Treinos', 'Relatórios'].map((name) => ({ name })),
  paths: {
    '/jogadores': {
      get: operacao('Jogadores', 'Listar jogadores', lista('Jogador'), { erros: [] }),
      post: operacao('Jogadores', 'Cadastrar jogador', ref('Jogador'), {
        status: 201, erros: [400], requestBody: corpo('DadosJogador'),
      }),
    },
    '/jogadores/{id}': {
      parameters: [id],
      get: operacao('Jogadores', 'Consultar jogador', ref('Jogador')),
      put: operacao('Jogadores', 'Atualizar nome e posição', ref('Jogador'), {
        requestBody: corpo('DadosJogador'),
      }),
    },
    '/jogadores/{id}/desativar': {
      parameters: [id],
      patch: operacao('Jogadores', 'Desativar jogador e preservar histórico', ref('Jogador')),
    },
    '/configuracao': {
      get: operacao('Configuração', 'Consultar limite semanal', ref('Configuracao'), { erros: [404] }),
      put: operacao('Configuração', 'Definir limite semanal', ref('Configuracao'), {
        erros: [400], requestBody: corpo('LimiteSemanal'),
      }),
    },
    '/treinos': {
      get: operacao('Treinos', 'Listar sessões e filtrar', lista('TreinoComJogador'), {
        erros: [400],
        parameters: [{ name: 'jogadorId', in: 'query', schema: inteiro }, ...filtrosTreinos],
      }),
      post: operacao('Treinos', 'Registrar treino e calcular carga', ref('Treino'), {
        status: 201, erros: [400, 404, 409], requestBody: corpo('DadosTreino'),
      }),
    },
    '/treinos/jogador/{id}': {
      parameters: [id],
      get: operacao('Treinos', 'Consultar treinos do jogador', lista('TreinoComJogador'), {
        parameters: filtrosTreinos,
      }),
    },
    '/treinos/{codigo}': {
      parameters: [{ name: 'codigo', in: 'path', required: true, schema: codigo }],
      delete: operacao('Treinos', 'Excluir treino pelo código', ref('Mensagem')),
    },
    '/relatorios/semanal': {
      get: operacao('Relatórios', 'Consolidar treinos de segunda a domingo', ref('Relatorio'), {
        parameters: [{
          name: 'data', in: 'query', required: true, schema: data,
          description: 'Qualquer dia da semana a consultar.',
        }],
      }),
    },
  },
  components: { schemas: {
    DadosJogador: dadosJogador,
    Jogador: {
      type: 'object', required: ['id', ...dadosJogador.required, 'ativo'],
      properties: { id: inteiro, ...dadosJogador.properties, ativo: { type: 'boolean', example: true } },
    },
    DadosTreino: dadosTreino,
    Treino: {
      type: 'object', required: ['id', ...dadosTreino.required, 'carga'],
      properties: { id: inteiro, ...dadosTreino.properties, carga: { type: 'number', example: 72 } },
    },
    TreinoComJogador: {
      allOf: [ref('Treino'), { type: 'object', required: ['jogador'], properties: { jogador: ref('Jogador') } }],
    },
    LimiteSemanal: {
      type: 'object', required: ['cargaMaximaSemanal'], properties: { cargaMaximaSemanal: limite },
    },
    Configuracao: {
      type: 'object', required: ['id', 'cargaMaximaSemanal'],
      properties: { id: { type: 'integer', enum: [1] }, cargaMaximaSemanal: limite },
    },
    CargaJogador: {
      type: 'object',
      properties: {
        jogadorId: inteiro, nome: { type: 'string' }, posicao, quantidadeTreinos: contagem,
        cargaSemanal: { type: 'number' },
        situacao: { type: 'string', enum: ['DENTRO DO LIMITE', 'RISCO DE SOBRECARGA'] },
      },
    },
    Relatorio: {
      type: 'object',
      properties: {
        semana: { type: 'object', properties: { inicio: data, fim: { ...data, example: '2026-10-11' } } },
        cargaMaximaSemanal: limite,
        totalTreinos: contagem,
        jogadores: lista('CargaJogador'),
        maiorCargaSemanal: lista('CargaJogador'),
        menorCargaSemanal: lista('CargaJogador'),
        jogadoresEmRisco: contagem,
        mediaPorTipo: {
          type: 'array',
          items: { type: 'object', properties: { tipo, cargaMediaPorSessao: media } },
        },
        porPosicao: {
          type: 'array',
          items: { type: 'object', properties: { posicao, quantidadeTreinos: contagem, cargaMediaPorSessao: media } },
        },
        criterioRanking: { type: 'string' },
        aviso: { type: 'string' },
      },
    },
    Erro: { type: 'object', required: ['erro'], properties: { erro: { type: 'string' } } },
    Mensagem: { type: 'object', required: ['mensagem'], properties: { mensagem: { type: 'string' } } },
  } },
};
