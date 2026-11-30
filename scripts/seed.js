#!/usr/bin/env node
// Uso: npm run seed
//
// 1. Crea las tablas si no existen (igual que bin/www).
// 2. Carga roles, permisos y la matriz (role_permissions) en SQL.
// 3. Carga productos, variantes e inventario de demostración en SQL.
// 4. Crea usuarios de demostración (seed.demoUsers=false para omitirlos).
// 5. Crea clientes y órdenes de demostración en MongoDB (seed.mongo=false para omitirlos).
const config = require('config');
const mongoose = require('mongoose');
const connectMongo = require('../config/mongoose');
const { seedRbac, seedDemoUsers, sequelize } = require('../db/seeds/rbac');
const { seedCatalog } = require('../db/seeds/catalog');
const { permissions, rolePermissions } = require('../db/seeds/rbac-matrix');

async function seedMongoDemo(users) {
  await connectMongo();
  const { Customer, Order } = require('../models/documents');
  const adminUser = users['admin@stride.co'];

  const demoCustomers = [
    { email: 'user@stride.co', name: 'Ana García' },
    { email: 'user2@stride.co', name: 'Carlos López' },
  ];

  for (const info of demoCustomers) {
    const user = users[info.email];
    let customer = await Customer.findOne({ userID: user.id });
    if (!customer) {
      customer = await Customer.create({
        userID: user.id,
        name: info.name,
        email: info.email,
        phone: '614-000-0000',
        addresses: [
          {
            type: 'SHIPPING',
            street: 'Av. Universidad',
            number: '100',
            city: 'Chihuahua',
            state: 'Chihuahua',
            postalCode: '31000',
            country: 'México',
          },
        ],
      });
    } else if (!customer.name) {
      customer.name = info.name;
      await customer.save();
    }

    const order = await Order.findOne({ customerId: customer._id });
    if (!order) {
      await Order.create({
        customerId: customer._id,
        paymentMethod: 'Tarjeta',
        items: [
          {
            productId: 1,
            variantId: 1,
            sku: 'RUN-X-BLK-26',
            name: 'Stride Runner X',
            quantity: 1,
            unitPrice: 1899,
          },
        ],
        totals: { subtotal: 1899, shipping: 0, discount: 0, total: 1899 },
        shippingAddress: {
          street: 'Av. Universidad',
          number: '100',
          city: 'Chihuahua',
          state: 'Chihuahua',
          postalCode: '31000',
          country: 'México',
        },
        status: 'Creado',
        statusHistory: [
          {
            status: 'Creado',
            changedById: adminUser ? adminUser.id : null,
            changedAt: new Date(),
            note: 'Pedido de ejemplo',
          },
        ],
      });
    }
  }
}

async function main() {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });

  await seedRbac();
  console.log(`RBAC: ${Object.keys(rolePermissions).length} roles, ${permissions.length} permisos`);
  for (const [role, keys] of Object.entries(rolePermissions)) console.log(`  ${role}: ${keys.length} permisos`);

  const products = await seedCatalog();
  console.log(`Catálogo listo: ${products.length} productos con variantes e inventario`);

  if (config.get('seed.demoUsers') !== false) {
    const password = config.has('seed.password') ? config.get('seed.password') : 'Passw0rd!';
    const users = await seedDemoUsers(password);
    console.log(`Usuarios de demostración listos (contraseña: ${password === 'Passw0rd!' ? 'Passw0rd!' : 'seed.password'})`);

    if (config.get('seed.mongo') !== false) {
      await seedMongoDemo(users);
      console.log('Clientes y órdenes de demostración listos en MongoDB');
    }
  }
}

main()
  .then(async () => {
    await sequelize.close();
    await mongoose.disconnect();
  })
  .catch(async (err) => {
    const detail = err.message || err.errors?.[0]?.message || err.parent?.code || err.code || String(err);
    console.error('Seed falló:', detail);
    if (String(detail).includes('ECONNREFUSED')) {
      console.error('Sugerencia: abre Docker Desktop y levanta las bases con: docker compose up -d mysql mongo');
    }
    await sequelize.close().catch(() => {});
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
