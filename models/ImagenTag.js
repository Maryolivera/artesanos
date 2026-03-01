// models/ImagenTag.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ImagenTag = sequelize.define('ImagenTag', {
  imagenId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true
  },
  tagId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true
  }
}, {
  tableName: 'imagen_tags',  
  
  timestamps: false
});

module.exports = ImagenTag;
