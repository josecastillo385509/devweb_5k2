const { describeCrud } = require('./helpers/crud-suite');
const { Product } = require('../models/relationals');

describeCrud('products', {
  seed: async () => {
    const spare = await Product.create({
      name: 'Stride Spare',
      brand: 'Stride-Co',
      category: 'Running',
      price: 1500,
      active: true,
    });
    return String(spare.id);
  },
  createBody: {
    name: 'Stride Nuevo',
    brand: 'Stride-Co',
    category: 'Running',
    price: 1899,
  },
});
