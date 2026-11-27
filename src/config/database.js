const { Sequelize } = require('sequelize');

// O servidor e os scripts usam as mesmas variáveis de ambiente.
require('dotenv').config({ quiet: true });

module.exports = new Sequelize(
  process.env.DB_NAME || 'atividade4_treinos',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    dialect: 'mysql',
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    timezone: '+00:00',
    logging: false,
  },
);
