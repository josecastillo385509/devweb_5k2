const { DataTypes } = require('sequelize');
const sequelize = require('../../config/sequelize');

const Product = sequelize.define('Product', {
  category_id: { type: DataTypes.INTEGER },
  category: { type: DataTypes.STRING(60), defaultValue: 'Running' },
  name: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT, defaultValue: '' },
  brand: { type: DataTypes.STRING(100), defaultValue: 'Stride-Co' },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  emoji: { type: DataTypes.STRING(16), defaultValue: '👟' },
  color: { type: DataTypes.STRING(20), defaultValue: '#e9f1fd' },
  active: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'products',
  timestamps: true,
});

module.exports = Product;
