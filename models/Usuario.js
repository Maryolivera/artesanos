const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Usuario = sequelize.define('Usuario', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: false },
  nombre: { type: DataTypes.STRING(100), allowNull: false },
  apellido: { type: DataTypes.STRING(100), allowNull: false },
  foto_perfil: { type: DataTypes.STRING(255), allowNull: true },
  intereses: { type: DataTypes.TEXT, allowNull: true },
  antecedentes: { type: DataTypes.TEXT, allowNull: true },
  portafolioPublico: { type: DataTypes.TINYINT, defaultValue: 0 },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'usuarios',
  timestamps: false
});

module.exports = Usuario;
