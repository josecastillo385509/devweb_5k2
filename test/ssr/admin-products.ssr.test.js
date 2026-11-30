jest.mock('../../rbac/access-control', () => require('./ssr-helper').createMockRbacModule());

const request = require('supertest');
const User = require('../../models/relationals/User');
const productService = require('../../services/product.service');
const { MOCK_USERS, cookieForUserId } = require('./ssr-helper');
const app = require('../../app');

describe('SSR F8 — Administración de productos (/admin/products)', () => {
  beforeEach(() => {
    jest.spyOn(User, 'findByPk').mockImplementation(async (id) => MOCK_USERS[Number(id)] || null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sin sesión redirige (302) a /login conservando returnTo', async () => {
    const res = await request(app).get('/admin/products');
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/login?returnTo=%2Fadmin%2Fproducts');
  });

  test('usuario sin permiso products:create:any recibe 403 con errors/403.pug', async () => {
    const res = await request(app)
      .get('/admin/products/new?lang=es')
      .set('Cookie', cookieForUserId(2)); // sales solo tiene products:read:any

    expect(res.status).toBe(403);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('403');
    expect(res.text).toContain('Acceso denegado');
  });

  test('GET /admin/products responde 200 HTML en es y en y oculta botones según permisos', async () => {
    jest.spyOn(productService, 'listAllProducts').mockResolvedValue([
      { id: 1, name: 'Stride Runner X', brand: 'Stride-Co', category: 'Running', price: 1899, active: true },
    ]);

    const adminRes = await request(app)
      .get('/admin/products?lang=es')
      .set('Cookie', cookieForUserId(1));
    expect(adminRes.status).toBe(200);
    expect(adminRes.text).toContain('Stride Runner X');
    expect(adminRes.text).toContain('Nuevo producto');

    const salesRes = await request(app)
      .get('/admin/products?lang=en')
      .set('Cookie', cookieForUserId(2));
    expect(salesRes.status).toBe(200);
    expect(salesRes.text).toContain('Stride Runner X');
    expect(salesRes.text).not.toContain('/admin/products/new');
  });

  test('GET /admin/products/:id/edit cuando no existe responde 404 con página de error', async () => {
    jest.spyOn(productService, 'getProductById').mockResolvedValue(null);

    const res = await request(app)
      .get('/admin/products/999/edit?lang=es')
      .set('Cookie', cookieForUserId(1));
    expect(res.status).toBe(404);
    expect(res.text).toContain('404');
  });

  test('POST /admin/products inválido responde 400 conservando valores y errores traducidos', async () => {
    const res = await request(app)
      .post('/admin/products?lang=es')
      .set('Cookie', cookieForUserId(1))
      .type('form')
      .send({ name: 'A', brand: 'Marca Capturada', category: 'Running', price: '-10', description: 'Texto capturado' });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Marca Capturada');
    expect(res.text).toContain('Texto capturado');
    expect(res.text).toContain('El nombre es obligatorio');
    expect(res.text).toContain('Ingresa un precio numérico mayor a 0.');
  });

  test('POST /admin/products válido aplica PRG (302 -> /admin/products) con mensaje flash de un solo uso', async () => {
    jest.spyOn(productService, 'createProduct').mockResolvedValue({ id: 10, name: 'Velocity Nuevo' });
    jest.spyOn(productService, 'listAllProducts').mockResolvedValue([
      { id: 10, name: 'Velocity Nuevo', brand: 'Stride-Co', category: 'Training', price: 2100, active: true },
    ]);

    const agent = request.agent(app);
    const postRes = await agent
      .post('/admin/products?lang=es')
      .set('Cookie', cookieForUserId(1))
      .type('form')
      .send({ name: 'Velocity Nuevo', brand: 'Stride-Co', category: 'Training', price: '2100', active: 'true' });

    expect(postRes.status).toBe(302);
    expect(postRes.headers.location).toBe('/admin/products');

    // Al seguir la redirección se muestra el mensaje flash una vez
    const flashCookie = (postRes.headers['set-cookie'] || []).find((c) => c.startsWith('stride_flash='));
    expect(flashCookie).toBeDefined();

    const getRes = await request(app)
      .get('/admin/products?lang=es')
      .set('Cookie', `${cookieForUserId(1)}; ${flashCookie.split(';')[0]}`);
    expect(getRes.status).toBe(200);
    expect(getRes.text).toContain('Producto creado correctamente.');
    // La respuesta limpia la cookie flash para que no vuelva a mostrarse
    expect((getRes.headers['set-cookie'] || []).join(';')).toContain('stride_flash=;');
  });
});
