const jogadores = require('../services/jogadores');
const treinos = require('../services/treinos');
const configuracao = require('../services/configuracao');
const relatorios = require('../services/relatorios');

// Cada ação aguarda seu serviço e delega o tratamento de erros ao middleware.
function responder(status, acao) {
  return async (req, res, next) => {
    try {
      res.status(status).json(await acao(req));
    } catch (erro) {
      next(erro);
    }
  };
}

module.exports = {
  cadastrarJogador: responder(201, (req) => jogadores.cadastrarJogador(req.body)),
  listarJogadores: responder(200, () => jogadores.listarJogadores()),
  consultarJogador: responder(200, (req) => jogadores.consultarJogador(req.params.id)),
  atualizarJogador: responder(200, (req) => jogadores.atualizarJogador(req.params.id, req.body)),
  desativarJogador: responder(200, (req) => jogadores.desativarJogador(req.params.id)),
  consultarConfiguracao: responder(200, () => configuracao.consultarConfiguracao()),
  atualizarConfiguracao: responder(200, (req) => configuracao.atualizarConfiguracao(req.body)),
  registrarTreino: responder(201, (req) => treinos.registrarTreino(req.body)),
  listarTreinos: responder(200, (req) => treinos.listarTreinos(req.query)),
  listarTreinosDoJogador: responder(200, (req) => treinos.listarTreinosDoJogador(req.params.id, req.query)),
  excluirTreino: responder(200, (req) => treinos.excluirTreino(req.params.codigo)),
  gerarRelatorioSemanal: responder(200, (req) => relatorios.gerarRelatorioSemanal(req.query.data)),
};
