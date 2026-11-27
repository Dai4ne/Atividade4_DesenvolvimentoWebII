const app = require('./app');
const { sequelize } = require('./models');

async function iniciar() {
  try {
    await sequelize.authenticate();
    const porta = Number(process.env.PORT || 3000);
    const servidor = app.listen(porta, () => console.log('Swagger disponível em http://localhost:' + porta + '/docs/'));
    servidor.on('error', async (erro) => {
      console.error('Não foi possível iniciar o servidor:', erro.code);
      await sequelize.close();
      process.exitCode = 1;
    });
  } catch (erro) {
    console.error('Não foi possível conectar ao MySQL. Verifique o serviço e as variáveis DB_*.');
    await sequelize.close();
    process.exitCode = 1;
  }
}

void iniciar();
