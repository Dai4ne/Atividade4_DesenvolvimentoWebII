const { Router } = require('express');
const controller = require('../controllers');

const router = Router();

router.post('/jogadores', controller.cadastrarJogador);
router.get('/jogadores', controller.listarJogadores);
router.get('/jogadores/:id', controller.consultarJogador);
router.put('/jogadores/:id', controller.atualizarJogador);
router.patch('/jogadores/:id/desativar', controller.desativarJogador);
router.get('/configuracao', controller.consultarConfiguracao);
router.put('/configuracao', controller.atualizarConfiguracao);
router.post('/treinos', controller.registrarTreino);
router.get('/treinos', controller.listarTreinos);
router.get('/treinos/jogador/:id', controller.listarTreinosDoJogador);
router.delete('/treinos/:codigo', controller.excluirTreino);
router.get('/relatorios/semanal', controller.gerarRelatorioSemanal);

module.exports = router;
