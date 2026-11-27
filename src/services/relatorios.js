const { Op, fn, col, Transaction } = require('sequelize');
const { Treino, sequelize } = require('../models');
const { POSICOES, TIPOS, semanaDe } = require('../domain/regras');
const { consultarConfiguracao } = require('./configuracao');

const quantidade = [fn('COUNT', col('Treino.id')), 'quantidadeTreinos'];
const media = [fn('ROUND', fn('AVG', col('Treino.carga')), 2), 'cargaMediaPorSessao'];
const dataIso = (data) => data.toISOString().slice(0, 10);

function extremos(jogadores) {
  if (!jogadores.length) return { maiorCargaSemanal: [], menorCargaSemanal: [] };
  const cargas = jogadores.map(({ cargaSemanal }) => cargaSemanal);
  const maior = cargas.reduce((a, b) => Math.max(a, b));
  const menor = cargas.reduce((a, b) => Math.min(a, b));
  return {
    maiorCargaSemanal: jogadores.filter((jogador) => jogador.cargaSemanal === maior),
    menorCargaSemanal: jogadores.filter((jogador) => jogador.cargaSemanal === menor),
  };
}

async function gerarRelatorioSemanal(data) {
  const { inicio, fim, fimExclusivo } = semanaDe(data);
  const where = { dataTreino: { [Op.gte]: inicio, [Op.lt]: fimExclusivo } };

  // As consultas compartilham a mesma visão dos dados durante o relatório.
  return await sequelize.transaction(
    { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
    async (transaction) => {
      const { cargaMaximaSemanal } = await consultarConfiguracao(transaction);
      const totalTreinos = await Treino.count({ where, transaction });
      const porJogador = await Treino.findAll({
        where, transaction, raw: true,
        attributes: [
          'jogadorId', [col('jogador.nome'), 'nome'], [col('jogador.posicao'), 'posicao'],
          [fn('SUM', col('Treino.carga')), 'cargaSemanal'], quantidade,
        ],
        include: [{ association: 'jogador', attributes: [], required: true }],
        group: [col('Treino.jogadorId'), col('jogador.nome'), col('jogador.posicao')],
        order: [['jogadorId', 'ASC']],
      });
      const porTipo = await Treino.findAll({
        where, transaction, raw: true,
        attributes: ['tipo', media], group: [col('Treino.tipo')],
      });
      const porPosicao = await Treino.findAll({
        where, transaction, raw: true,
        attributes: [[col('jogador.posicao'), 'posicao'], quantidade, media],
        include: [{ association: 'jogador', attributes: [], required: true }],
        group: [col('jogador.posicao')],
      });

      const jogadores = porJogador.map((linha) => {
        const cargaSemanal = Number(linha.cargaSemanal);
        return {
          ...linha, cargaSemanal, quantidadeTreinos: Number(linha.quantidadeTreinos),
          situacao: cargaSemanal > cargaMaximaSemanal ? 'RISCO DE SOBRECARGA' : 'DENTRO DO LIMITE',
        };
      });
      const tipos = new Map(porTipo.map((linha) => [linha.tipo, linha]));
      const posicoes = new Map(porPosicao.map((linha) => [linha.posicao, linha]));
      const lerMedia = (linha) => linha ? Number(linha.cargaMediaPorSessao) : null;

      return {
        semana: { inicio: dataIso(inicio), fim: dataIso(fim) },
        cargaMaximaSemanal,
        totalTreinos,
        jogadores,
        ...extremos(jogadores),
        jogadoresEmRisco: jogadores.filter((jogador) => jogador.cargaSemanal > cargaMaximaSemanal).length,
        mediaPorTipo: TIPOS.map((tipo) => ({ tipo, cargaMediaPorSessao: lerMedia(tipos.get(tipo)) })),
        porPosicao: POSICOES.map((posicao) => ({
          posicao,
          quantidadeTreinos: Number(posicoes.get(posicao)?.quantidadeTreinos ?? 0),
          cargaMediaPorSessao: lerMedia(posicoes.get(posicao)),
        })),
        criterioRanking: 'Jogadores com pelo menos um treino na semana. Todos os empatados são exibidos.',
        aviso: 'Indicador didático de carga de treino.',
      };
    },
  );
}

module.exports = { gerarRelatorioSemanal };
