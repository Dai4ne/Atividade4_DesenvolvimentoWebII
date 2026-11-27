const { Configuracao } = require('../models');
const { CARGA_MAXIMA, ErroHttp, objeto } = require('../domain/regras');

function resposta(limite) {
  return { id: 1, cargaMaximaSemanal: Number(limite) };
}

async function consultarConfiguracao(transaction) {
  const configuracao = await Configuracao.findByPk(1, { transaction });
  if (!configuracao) throw new ErroHttp(404, 'Configure o limite semanal via PUT /configuracao.');
  return resposta(configuracao.cargaMaximaSemanal);
}

async function atualizarConfiguracao(dados) {
  const { cargaMaximaSemanal } = objeto(dados);
  if (!Number.isFinite(cargaMaximaSemanal) || cargaMaximaSemanal < 0.01 ||
      cargaMaximaSemanal > CARGA_MAXIMA || Number(cargaMaximaSemanal.toFixed(2)) !== cargaMaximaSemanal) {
    throw new ErroHttp(400, 'cargaMaximaSemanal deve ser um número positivo com até duas casas decimais.');
  }
  await Configuracao.upsert({ id: 1, cargaMaximaSemanal });
  return resposta(cargaMaximaSemanal);
}

module.exports = { consultarConfiguracao, atualizarConfiguracao };
