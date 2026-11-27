const { sequelize, Jogador, Treino, Configuracao } = require('../src/models');
const { calcularCarga, dataCivil } = require('../src/domain/regras');
const { jogadores, montarTreinos, limite } = require('./massa');

async function popular() {
  try {
    // Uma falha em qualquer inserção desfaz a carga inteira.
    const resultado = await sequelize.transaction(async (transaction) => {
      const atletas = [];
      for (const jogador of jogadores) {
        atletas.push(await Jogador.create(jogador, { transaction }));
      }
      for (const treino of montarTreinos(atletas)) {
        const { dataTreino, duracaoMin, intensidade, tipo } = treino;
        await Treino.create({
          ...treino, dataTreino: dataCivil(dataTreino), carga: calcularCarga(duracaoMin, intensidade, tipo),
        }, { transaction });
      }
      const [configuracao] = await Configuracao.findOrCreate({
        where: { id: 1 }, defaults: { cargaMaximaSemanal: limite }, transaction,
      });
      return { atletas, limiteAtual: Number(configuracao.cargaMaximaSemanal) };
    });
    console.log('6 jogadores e 20 treinos cadastrados. Limite atual: ' + resultado.limiteAtual);
    for (const { id, nome } of resultado.atletas) console.log(nome + ' (ID ' + id + ')');
  } catch (erro) {
    const mensagem = erro.name === 'SequelizeUniqueConstraintError'
      ? 'Já há códigos DEMO cadastrados. A massa desta execução foi revertida.'
      : 'Falha ao cadastrar a massa: ' + erro.name;
    console.error(mensagem);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

void popular();
