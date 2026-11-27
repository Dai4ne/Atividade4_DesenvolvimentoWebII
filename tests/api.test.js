const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize, Configuracao, Jogador, Treino } = require('../src/models');
const { jogadores, montarTreinos, limite } = require('../scripts/massa');

let servidor;
let url;
let jogadoresCriados = [];
let bancoDeTestePreparado = false;

before(async () => {
  if (!sequelize.getDatabaseName().endsWith('_test')) {
    throw new Error('Use um banco de teste separado, com nome terminado em _test.');
  }
  await sequelize.sync();
  const contagens = await Promise.all([Jogador.count(), Treino.count(), Configuracao.count()]);
  if (contagens.some(Boolean)) throw new Error('O banco de teste deve estar vazio.');
  bancoDeTestePreparado = true;
  servidor = app.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  url = 'http://127.0.0.1:' + servidor.address().port;
});

after(async () => {
  try {
    if (servidor) await new Promise((resolve, reject) => servidor.close((erro) => erro ? reject(erro) : resolve()));
    if (bancoDeTestePreparado) {
      await sequelize.transaction(async (transaction) => {
        const ids = jogadoresCriados.map(({ id }) => id);
        if (ids.length) {
          await Treino.destroy({ where: { jogadorId: ids }, transaction });
          await Jogador.destroy({ where: { id: ids }, transaction });
        }
        await Configuracao.destroy({ where: { id: 1 }, transaction });
      });
    }
  } finally {
    await sequelize.close();
  }
});

async function chamar(metodo, rota, status, dados) {
  const response = await fetch(url + rota, {
    method: metodo,
    headers: dados === undefined ? undefined : { 'content-type': 'application/json' },
    body: dados === undefined ? undefined : JSON.stringify(dados),
  });
  const body = await response.json();
  assert.equal(response.status, status, metodo + ' ' + rota + ' ' + JSON.stringify(body));
  return body;
}

const porCodigo = (resposta) => resposta.map(({ codigo }) => codigo);
const cargas = (relatorio) => relatorio.jogadores.map(({ cargaSemanal }) => cargaSemanal);

test('API completa com MySQL, dois relatórios e respostas HTTP de erro', async (t) => {
  await t.test('Swagger abre e o contrato contempla as rotas', async () => {
    const resposta = await fetch(url + '/docs/');
    assert.equal(resposta.status, 200);
    assert.match(await resposta.text(), /swagger/i);
    for (const arquivo of ['swagger-ui.css', 'swagger-ui-bundle.js', 'swagger-ui-standalone-preset.js', 'swagger-initializer.js']) {
      const asset = await fetch(url + '/docs/' + arquivo, { method: 'HEAD' });
      assert.equal(asset.status, 200);
    }
    const contrato = await chamar('GET', '/openapi.json', 200);
    assert.equal(Object.values(contrato.paths).flatMap(Object.keys).filter((chave) => chave !== 'parameters').length, 12);
  });

  await t.test('cria seis jogadores e vinte treinos, persistindo as cargas', async () => {
    await chamar('GET', '/configuracao', 404);
    await chamar('PUT', '/configuracao', 400, { cargaMaximaSemanal: -1 });
    assert.equal((await chamar('PUT', '/configuracao', 200, { cargaMaximaSemanal: 90 })).cargaMaximaSemanal, 90);
    await chamar('PUT', '/configuracao', 200, { cargaMaximaSemanal: limite });
    assert.equal((await chamar('GET', '/configuracao', 200)).cargaMaximaSemanal, 100);
    await chamar('POST', '/jogadores', 400, { nome: 'Inválido', posicao: 'X' });
    for (const jogador of jogadores) {
      jogadoresCriados.push(await chamar('POST', '/jogadores', 201, jogador));
    }
    assert.equal((await chamar('GET', '/jogadores', 200)).length, 6);
    const atleta = jogadoresCriados[0];
    assert.equal((await chamar('GET', '/jogadores/' + atleta.id, 200)).nome, atleta.nome);
    await chamar('PUT', '/jogadores/' + atleta.id, 200, { nome: 'Ana Ribeiro Silva', posicao: 'G' });
    for (const treino of montarTreinos(jogadoresCriados)) {
      const resposta = await chamar('POST', '/treinos', 201, treino);
      if (treino.codigo === 'DEMO-01') assert.equal(resposta.carga, 72);
    }
  });

  await t.test('combina filtros e valida o cadastro de treinos', async () => {
    const treino = montarTreinos(jogadoresCriados)[0];
    const id = treino.jogadorId;
    const resultados = await chamar('GET', '/treinos?jogadorId=' + id + '&tipo=F&posicao=G&inicio=2026-10-05&fim=2026-10-11', 200);
    assert.deepEqual(porCodigo(resultados), ['DEMO-01']);
    assert.equal(resultados[0].jogador.nome, 'Ana Ribeiro Silva');
    assert.equal(resultados[0].carga, 72);
    assert.deepEqual(porCodigo(await chamar('GET', '/treinos/jogador/' + id + '?fim=2026-10-11', 200)), ['DEMO-01', 'DEMO-02']);
    await chamar('GET', '/treinos?fim=2026-10-01&inicio=2026-10-02', 400);
    await chamar('GET', '/treinos/jogador/2147483647', 404);
    await chamar('POST', '/treinos', 409, treino);
    await chamar('POST', '/treinos', 400, { ...treino, codigo: 'INV-01', intensidade: 11 });
    await chamar('POST', '/treinos', 400, { ...treino, codigo: 'INV-02', duracaoMin: 0 });
    await chamar('POST', '/treinos', 404, { ...treino, codigo: 'INV-03', jogadorId: 2147483647 });
    const desativado = await chamar('PATCH', '/jogadores/' + id + '/desativar', 200);
    assert.equal(desativado.ativo, false);
    await chamar('POST', '/treinos', 409, { ...treino, codigo: 'INV-04' });
    assert.equal((await chamar('GET', '/treinos/jogador/' + id, 200)).length, 3);
  });

  await t.test('compara semanas, empate, limite exato, médias e semana vazia', async () => {
    const primeira = await chamar('GET', '/relatorios/semanal?data=2026-10-11', 200);
    const segunda = await chamar('GET', '/relatorios/semanal?data=2026-10-12', 200);
    assert.deepEqual(primeira.semana, { inicio: '2026-10-05', fim: '2026-10-11' });
    assert.equal(primeira.totalTreinos, 12);
    assert.deepEqual(cargas(primeira), [108, 100, 54, 30, 30, 36]);
    assert.equal(primeira.jogadores[1].situacao, 'DENTRO DO LIMITE');
    assert.equal(primeira.jogadoresEmRisco, 1);
    assert.equal(primeira.maiorCargaSemanal[0].nome, 'Ana Ribeiro Silva');
    assert.deepEqual(primeira.menorCargaSemanal.map(({ nome }) => nome), ['Daniela Alves', 'Elisa Rocha']);
    assert.deepEqual(primeira.mediaPorTipo.map(({ cargaMediaPorSessao }) => cargaMediaPorSessao), [40.5, 24, 25]);
    assert.deepEqual(primeira.porPosicao.map(({ quantidadeTreinos }) => quantidadeTreinos), [2, 4, 2, 4]);
    assert.deepEqual(primeira.porPosicao.map(({ cargaMediaPorSessao }) => cargaMediaPorSessao), [54, 32.5, 27, 16.5]);
    assert.equal(segunda.totalTreinos, 8);
    assert.deepEqual(cargas(segunda), [15, 114, 36, 18, 27, 52.8]);
    assert.equal(segunda.jogadoresEmRisco, 1);
    assert.equal(segunda.maiorCargaSemanal[0].nome, 'Bruno Costa');
    assert.deepEqual(segunda.mediaPorTipo.map(({ cargaMediaPorSessao }) => cargaMediaPorSessao), [45, 29.6, 19.5]);
    assert.deepEqual(segunda.porPosicao.map(({ quantidadeTreinos }) => quantidadeTreinos), [1, 3, 1, 3]);
    assert.deepEqual(segunda.porPosicao.map(({ cargaMediaPorSessao }) => cargaMediaPorSessao), [15, 47, 36, 23.6]);
    const vazia = await chamar('GET', '/relatorios/semanal?data=2026-10-26', 200);
    assert.equal(vazia.totalTreinos, 0);
    assert.deepEqual(vazia.menorCargaSemanal, []);
    assert.deepEqual(vazia.maiorCargaSemanal, []);
    assert.ok(vazia.mediaPorTipo.every(({ cargaMediaPorSessao }) => cargaMediaPorSessao === null));
    assert.ok(vazia.porPosicao.every(({ quantidadeTreinos, cargaMediaPorSessao }) => quantidadeTreinos === 0 && cargaMediaPorSessao === null));
    await chamar('GET', '/relatorios/semanal?data=2026-02-29', 400);
  });

  await t.test('exclui sessão pelo código e retorna 404 na segunda tentativa', async () => {
    await chamar('DELETE', '/treinos/DEMO-20', 200);
    await chamar('DELETE', '/treinos/DEMO-20', 404);
    assert.equal((await chamar('GET', '/relatorios/semanal?data=2026-10-12', 200)).totalTreinos, 7);
  });

  await t.test('simula falha na camada de dados e verifica resposta 500 sem detalhes', async (subteste) => {
    const { ConnectionError } = require('sequelize');
    subteste.mock.method(Treino, 'findAll', async () => {
      throw new ConnectionError(new Error('Detalhe privado simulado para o teste'));
    });
    assert.deepEqual(await chamar('GET', '/treinos', 500), { erro: 'Erro interno do servidor.' });
  });
});
