const { Jogador } = require('../models');
const { ErroHttp, POSICOES, idPositivo, objeto, texto, escolha } = require('../domain/regras');

function dadosJogador(dados) {
  const { nome, posicao } = objeto(dados);
  return { nome: texto(nome, 'nome', 120), posicao: escolha(posicao, POSICOES, 'posicao') };
}

async function cadastrarJogador(dados) {
  return await Jogador.create(dadosJogador(dados));
}

async function listarJogadores() {
  return await Jogador.findAll({ order: [['id', 'ASC']] });
}

async function consultarJogador(id) {
  const jogador = await Jogador.findByPk(idPositivo(id));
  if (!jogador) throw new ErroHttp(404, 'Jogador não encontrado.');
  return jogador;
}

async function atualizarJogador(id, dados) {
  const campos = dadosJogador(dados);
  const jogador = await consultarJogador(id);
  return await jogador.update(campos);
}

async function desativarJogador(id) {
  const jogador = await consultarJogador(id);
  return await jogador.update({ ativo: false });
}

module.exports = { cadastrarJogador, listarJogadores, consultarJogador, atualizarJogador, desativarJogador };
