const { sequelize } = require('../src/models');

async function prepararTabelas() {
  try {
    await sequelize.authenticate();
    // Cria as tabelas ausentes sem alterar as que já existem.
    await sequelize.sync();
    console.log('Tabelas preparadas.');
  } catch (erro) {
    console.error('Falha ao preparar tabelas:', erro.name);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

void prepararTabelas();
