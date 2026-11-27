const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { POSICOES, TIPOS, CARGA_MAXIMA } = require('../domain/regras');

const Jogador = sequelize.define('Jogador', {
  nome: { type: DataTypes.STRING(120), allowNull: false, validate: { notEmpty: true, len: [1, 120] } },
  posicao: { type: DataTypes.ENUM(...POSICOES), allowNull: false, validate: { isIn: [POSICOES] } },
  ativo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: 'jogadores', timestamps: false });

const Treino = sequelize.define('Treino', {
  codigo: { type: DataTypes.STRING(60), allowNull: false, unique: true, validate: { notEmpty: true, len: [1, 60] } },
  jogadorId: { type: DataTypes.INTEGER, allowNull: false },
  dataTreino: { type: DataTypes.DATE, allowNull: false, validate: { isDate: true } },
  tipo: { type: DataTypes.ENUM(...TIPOS), allowNull: false, validate: { isIn: [TIPOS] } },
  duracaoMin: { type: DataTypes.INTEGER, allowNull: false, validate: { isInt: true, min: 1 } },
  intensidade: { type: DataTypes.INTEGER, allowNull: false, validate: { isInt: true, min: 1, max: 10 } },
  carga: { type: DataTypes.DECIMAL(12, 2), allowNull: false, validate: { min: 0 } },
}, {
  tableName: 'treinos',
  timestamps: false,
  indexes: [{ fields: ['dataTreino'] }, { fields: ['jogadorId', 'dataTreino'] }],
});

// A linha com id 1 representa o limite atual do clube.
const Configuracao = sequelize.define('Configuracao', {
  id: { type: DataTypes.INTEGER, primaryKey: true },
  cargaMaximaSemanal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: { min: 0.01, max: CARGA_MAXIMA },
  },
}, { tableName: 'configuracao', timestamps: false });

Jogador.hasMany(Treino, { as: 'treinos', foreignKey: 'jogadorId', onDelete: 'RESTRICT' });
Treino.belongsTo(Jogador, { as: 'jogador', foreignKey: 'jogadorId', onDelete: 'RESTRICT' });

module.exports = { sequelize, Jogador, Treino, Configuracao };
