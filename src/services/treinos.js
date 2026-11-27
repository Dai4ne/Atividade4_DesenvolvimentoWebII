const { Op } = require('sequelize');
const { sequelize, Jogador, Treino } = require('../models');
const { consultarJogador } = require('./jogadores');
const {
  ErroHttp, POSICOES, TIPOS, dataCivil, somarDias, idPositivo, texto, escolha, objeto, calcularCarga,
} = require('../domain/regras');

function treinoJson(treino) {
  const dados = treino.toJSON();
  return { ...dados, dataTreino: dados.dataTreino.toISOString().slice(0, 10), carga: Number(dados.carga) };
}

async function registrarTreino(dados) {
  const treino = objeto(dados);
  const codigo = texto(treino.codigo, 'codigo', 60);
  const jogadorId = idPositivo(treino.jogadorId, 'jogadorId');
  const dataTreino = dataCivil(treino.dataTreino, 'dataTreino');
  const { tipo, duracaoMin, intensidade } = treino;
  const carga = calcularCarga(duracaoMin, intensidade, tipo);

  // A leitura com bloqueio mantém a verificação de ativo e o cadastro na mesma transação.
  return await sequelize.transaction(async (transaction) => {
    const jogador = await Jogador.findByPk(jogadorId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!jogador) throw new ErroHttp(404, 'Jogador não encontrado.');
    if (!jogador.ativo) throw new ErroHttp(409, 'O jogador está inativo.');
    const criado = await Treino.create(
      { codigo, jogadorId, dataTreino, tipo, duracaoMin, intensidade, carga }, { transaction },
    );
    return treinoJson(criado);
  });
}

async function listarTreinos(filtros = {}) {
  const where = {};
  const jogadorWhere = {};
  const { jogadorId, tipo, posicao, inicio, fim } = filtros;
  if (jogadorId !== undefined) where.jogadorId = idPositivo(jogadorId, 'jogadorId');
  if (tipo !== undefined) where.tipo = escolha(tipo, TIPOS, 'tipo');
  if (posicao !== undefined) jogadorWhere.posicao = escolha(posicao, POSICOES, 'posicao');

  const primeiroDia = inicio === undefined ? null : dataCivil(inicio, 'inicio');
  const ultimoDia = fim === undefined ? null : dataCivil(fim, 'fim');
  if (primeiroDia && ultimoDia && primeiroDia > ultimoDia) {
    throw new ErroHttp(400, 'inicio deve ser anterior ou igual a fim.');
  }
  if (primeiroDia || ultimoDia) {
    where.dataTreino = {};
    if (primeiroDia) where.dataTreino[Op.gte] = primeiroDia;
    if (ultimoDia) {
      const diaSeguinte = somarDias(ultimoDia, 1);
      where.dataTreino[diaSeguinte.getUTCFullYear() > 9999 ? Op.lte : Op.lt] =
        diaSeguinte.getUTCFullYear() > 9999 ? new Date('9999-12-31T23:59:59.999Z') : diaSeguinte;
    }
  }

  const treinos = await Treino.findAll({
    where,
    include: [{ association: 'jogador', where: jogadorWhere, required: true }],
    order: [['dataTreino', 'ASC'], ['id', 'ASC']],
  });
  return treinos.map(treinoJson);
}

async function listarTreinosDoJogador(id, filtros) {
  const jogador = await consultarJogador(id);
  return await listarTreinos({ ...filtros, jogadorId: jogador.id });
}

async function excluirTreino(codigo) {
  const removidos = await Treino.destroy({ where: { codigo: texto(codigo, 'codigo', 60) } });
  if (!removidos) throw new ErroHttp(404, 'Treino não encontrado.');
  return { mensagem: 'Treino excluído.' };
}

module.exports = { registrarTreino, listarTreinos, listarTreinosDoJogador, excluirTreino };
