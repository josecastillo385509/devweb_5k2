jest.mock('../../rbac/access-control', () => require('./ssr-helper').createMockRbacModule());

const request = require('supertest');
const User = require('../../models/relationals/User');
const authService = require('../../services/auth.service');
const { MOCK_USERS } = require('./ssr-helper');
const app = require('../../app');

describe('SSR F1 — Inicio y cierre de sesión (/login, /logout)', () => {
  beforeEach(() => {
    jest.spyOn(User, 'findByPk').mockImplementation(async (id) => MOCK_USERS[Number(id)] || null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /login responde 200 HTML con <title>, <meta description> e idiomas es/en', async () => {
    const resEs = await request(app).get('/login?lang=es');
    expect(resEs.status).toBe(200);
    expect(resEs.headers['content-type']).toMatch(/text\/html/);
    expect(resEs.text).toContain('lang="es"');
    expect(resEs.text).toContain('<title>Stride-Co | Iniciar sesión</title>');
    expect(resEs.text).toContain('meta name="description"');
    expect(resEs.text).toContain('Correo electrónico');

    const resEn = await request(app).get('/login?lang=en');
    expect(resEn.status).toBe(200);
    expect(resEn.text).toContain('lang="en"');
    expect(resEn.text).toContain('<title>Stride-Co | Sign in</title>');
    expect(resEn.text).toContain('Email address');
  });

  test('POST /login con campos vacíos responde 400 conservando el correo y mostrando errores', async () => {
    const res = await request(app)
      .post('/login?lang=es')
      .type('form')
      .send({ email: 'admin@stride.co', password: '' });

    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('value="admin@stride.co"');
    expect(res.text).toContain('Ingresa tu contraseña.');
  });

  test('POST /login con credenciales incorrectas responde 400 sin conservar la contraseña', async () => {
    jest.spyOn(authService, 'authenticateCredentials').mockResolvedValue(null);

    const res = await request(app)
      .post('/login?lang=es')
      .type('form')
      .send({ email: 'admin@stride.co', password: 'ClaveIncorrecta123' });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Credenciales incorrectas o cuenta inactiva.');
    expect(res.text).toContain('value="admin@stride.co"');
    expect(res.text).not.toContain('ClaveIncorrecta123');
  });

  test('POST /login válido guarda cookie httpOnly access_token, redirige 302 (PRG) y nunca expone password_hash ni salt_key', async () => {
    jest.spyOn(authService, 'authenticateCredentials').mockResolvedValue(MOCK_USERS[1]);

    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'admin@stride.co', password: 'Passw0rd!', returnTo: '/admin/products' });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/products');
    const cookies = (res.headers['set-cookie'] || []).join(';');
    expect(cookies).toContain('access_token=');
    expect(cookies).toMatch(/HttpOnly/i);
    expect(res.text).not.toContain('password_hash');
    expect(res.text).not.toContain('salt_key');
    expect(res.text).not.toContain('secret_hash_must_never_leak');
  });

  test('POST /logout elimina la cookie access_token y redirige a /', async () => {
    const res = await request(app).post('/logout');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
    const cookies = (res.headers['set-cookie'] || []).join(';');
    expect(cookies).toContain('access_token=;');
  });
});
