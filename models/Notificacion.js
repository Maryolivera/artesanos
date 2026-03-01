// models/Notificacion.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Notificacion = sequelize.define('Notificacion', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  usuarioId: { type: DataTypes.INTEGER, allowNull: false },
  tipo: { type: DataTypes.ENUM('solicitud','comentario'), allowNull: false },

  referenciaId: { type: DataTypes.INTEGER, allowNull: false },

  mensaje: { type: DataTypes.STRING(255), allowNull: false },
  leida: { type: DataTypes.TINYINT, defaultValue: 0 },
  fecha_creacion: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'notificaciones',
  timestamps: false
});

module.exports = Notificacion;

