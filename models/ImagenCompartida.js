// models/ImagenCompartida.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ImagenCompartida = sequelize.define('ImagenCompartida', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  imagenId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  usuarioOrigenId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  usuarioDestinoId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  fecha_comparticion: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'imagencompartida',  
  timestamps: false
});

module.exports = ImagenCompartida;
