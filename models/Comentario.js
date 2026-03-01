const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Comentario = sequelize.define('Comentario', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  imagenId: { type: DataTypes.INTEGER, allowNull: false },
  autorId: { type: DataTypes.INTEGER, allowNull: false },
  texto: { type: DataTypes.TEXT, allowNull: true },
  fecha_comentario: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'comentarios',
  timestamps: false
});

module.exports = Comentario;
