// Semilla idempotente de productos, variantes e inventario basados en stride_co_mockup.html
const { Product, ProductVariant, Inventory } = require('../../models/relationals');

const DEMO_PRODUCTS = [
  {
    name: 'Stride Runner X',
    category: 'Running',
    brand: 'Stride-Co',
    price: 1899,
    description: 'Ligereza y amortiguación para tus kilómetros diarios.',
    active: true,
    emoji: '👟',
    color: '#e9f1fd',
    variants: [
      { sku: 'RUN-X-BLK-26', size: '26', color: 'Negro', stock: 20, reserved: 2 },
      { sku: 'RUN-X-BLK-27', size: '27', color: 'Negro', stock: 13, reserved: 0 },
    ],
  },
  {
    name: 'Street Motion',
    category: 'Urbanos',
    brand: 'Stride-Co',
    price: 1499,
    description: 'Silueta urbana para uso diario.',
    active: true,
    emoji: '👟',
    color: '#f3e9df',
    variants: [
      { sku: 'STM-WHT-26', size: '26', color: 'Blanco', stock: 24, reserved: 1 },
      { sku: 'STM-WHT-27', size: '27', color: 'Blanco', stock: 17, reserved: 0 },
    ],
  },
  {
    name: 'Velocity Pro',
    category: 'Training',
    brand: 'Stride-Co',
    price: 2199,
    description: 'Estabilidad y agarre en cada entrenamiento.',
    active: true,
    emoji: '👟',
    color: '#e6f0e9',
    variants: [
      { sku: 'VEL-BLU-27', size: '27', color: 'Azul', stock: 8, reserved: 0 },
    ],
  },
  {
    name: 'Everyday Lite',
    category: 'Urbanos',
    brand: 'Stride-Co',
    price: 1299,
    description: 'Comodidad sencilla para todos los días.',
    active: true,
    emoji: '👟',
    color: '#eae8f6',
    variants: [
      { sku: 'EDL-GRY-26', size: '26', color: 'Gris', stock: 31, reserved: 0 },
    ],
  },
];

async function seedCatalog() {
  const createdProducts = [];
  for (const item of DEMO_PRODUCTS) {
    const { variants, ...productData } = item;
    const [product] = await Product.findOrCreate({
      where: { name: productData.name },
      defaults: productData,
    });
    await product.update(productData);

    for (const v of variants) {
      const [variant] = await ProductVariant.findOrCreate({
        where: { sku: v.sku },
        defaults: {
          product_id: product.id,
          sku: v.sku,
          size: v.size,
          color: v.color,
          active: true,
        },
      });
      await variant.update({ product_id: product.id, size: v.size, color: v.color, active: true });

      const [inv] = await Inventory.findOrCreate({
        where: { variant_id: variant.id },
        defaults: { variant_id: variant.id, stock: v.stock, reserved: v.reserved },
      });
      await inv.update({ stock: v.stock, reserved: v.reserved });
    }
    createdProducts.push(product);
  }
  return createdProducts;
}

module.exports = { seedCatalog, DEMO_PRODUCTS };
