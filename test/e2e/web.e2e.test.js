const http = require('http');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../app');
const { sequelize } = require('../../models/relationals');
const { seedRbac, seedDemoUsers } = require('../../db/seeds/rbac');
const { seedCatalog } = require('../../db/seeds/catalog');

const DEMO_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@stride.co';
const DEMO_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'Passw0rd!';

describe('E2E Web SSR — Flujo completo de sesión con cookies (request.agent)', () => {
  let server = null;
  let baseTarget = process.env.E2E_BASE_URL || null;

  beforeAll(async () => {
    if (!baseTarget) {
      await sequelize.authenticate();
      await sequelize.sync({ force: true });
      await seedRbac();
      await seedDemoUsers(DEMO_PASSWORD);
      await seedCatalog();

      server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const { port } = server.address();
      baseTarget = `http://127.0.0.1:${port}`;
    }
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      await sequelize.close().catch(() => {});
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect().catch(() => {});
      }
    }
  });

  test('POST /login -> abrir página protegida (/admin/products) -> POST /logout -> página protegida redirige a /login', async () => {
    const agent = request.agent(baseTarget);

    // 1. Antes de iniciar sesión, la ruta protegida redirige a /login
    const unauthRes = await agent.get('/admin/products');
    expect(unauthRes.status).toBe(302);
    expect(unauthRes.headers.location).toContain('/login');

    // 2. Iniciar sesión por formulario (conserva la cookie access_token en el agent)
    const loginRes = await agent
      .post('/login')
      .type('form')
      .send({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        returnTo: '/admin/products',
      });
    expect(loginRes.status).toBe(302);
    expect(loginRes.headers.location).toBe('/admin/products');

    // 3. Abrir la página protegida con la cookie de sesión activa
    const protectedRes = await agent.get('/admin/products?lang=es');
    expect(protectedRes.status).toBe(200);
    expect(protectedRes.headers['content-type']).toMatch(/text\/html/);
    expect(protectedRes.text).toContain('Stride Runner X');
    expect(protectedRes.text).not.toContain('password_hash');
    expect(protectedRes.text).not.toContain('salt_key');

    // 4. Cerrar sesión
    const logoutRes = await agent.post('/logout');
    expect(logoutRes.status).toBe(302);
    expect(logoutRes.headers.location).toBe('/');

    // 5. Al volver a abrir la página protegida sin sesión, redirige a /login
    const afterLogoutRes = await agent.get('/admin/products');
    expect(afterLogoutRes.status).toBe(302);
    expect(afterLogoutRes.headers.location).toContain('/login');
  });
});
