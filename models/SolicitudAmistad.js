const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SolicitudAmistad = sequelize.define('SolicitudAmistad', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  deId: { type: DataTypes.INTEGER, allowNull: false },
  paraId: { type: DataTypes.INTEGER, allowNull: false },
  estado: { type: DataTypes.ENUM('pendiente','aceptada','rechazada'), defaultValue: 'pendiente' },
  fecha_solicitud: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'solicitudesamistad',
  timestamps: false
});

module.exports = SolicitudAmistad;
