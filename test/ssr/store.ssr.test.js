jest.mock('../../rbac/access-control', () => require('./ssr-helper').createMockRbacModule());

const request = require('supertest');
const User = require('../../models/relationals/User');
const productService = require('../../services/product.service');
const { MOCK_USERS, cookieForUserId } = require('./ssr-helper');
const app = require('../../app');

const MOCK_PRODUCTS = [
  {
    id: 1,
    name: 'Stride Runner X',
    brand: 'Stride-Co',
    category: 'Running',
    price: 1899,
    description: 'Ligereza y amortiguación para tus kilómetros diarios.',
    emoji: '👟',
    color: '#e9f1fd',
    active: true,
  },
];

describe('SSR F2 y F3 — Tienda: Inicio, Catálogo y Detalle (con mocks de servicio)', () => {
  beforeEach(() => {
    jest.spyOn(User, 'findByPk').mockImplementation(async (id) => MOCK_USERS[Number(id)] || null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('F2: GET / responde 200 text/html con productos destacados en el HTML y traduce es/en', async () => {
    jest.spyOn(productService, 'listFeatured').mockResolvedValue(MOCK_PRODUCTS);

    const resEs = await request(app).get('/?lang=es');
    expect(resEs.status).toBe(200);
    expect(resEs.headers['content-type']).toMatch(/text\/html/);
    expect(resEs.text).toContain('Stride Runner X');
    expect(resEs.text).toContain('Destacados');
    expect(resEs.text).toContain('lang="es"');

    const resEn = await request(app).get('/?lang=en');
    expect(resEn.status).toBe(200);
    expect(resEn.text).toContain('Stride Runner X');
    expect(resEn.text).toContain('Featured');
    expect(resEn.text).toContain('lang="en"');
  });

  test('F2: GET /products pasa filtros q, category y page al servicio y muestra estado vacío', async () => {
    const spy = jest.spyOn(productService, 'listActive').mockResolvedValue({
      products: [],
      total: 0,
      page: 2,
      totalPages: 2,
      categories: ['Running', 'Urbanos', 'Training'],
    });

    const res = await request(app).get('/products?q=runner&category=Running&page=2&lang=es');
    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledWith({ q: 'runner', category: 'Running', page: '2' });
    expect(res.text).toContain('No se encontraron productos con los filtros seleccionados.');
  });

  test('F3: GET /products/:id responde 200 HTML con <title>, <meta description> y disponibles calculados', async () => {
    jest.spyOn(productService, 'getActiveProductDetail').mockResolvedValue({
      ...MOCK_PRODUCTS[0],
      totalAvailable: 18,
      variants: [
        { id: 11, sku: 'RUN-X-BLK-26', size: '26', color: 'Negro', stock: 20, reserved: 2, available: 18 },
      ],
    });

    const res = await request(app).get('/products/1?lang=es');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('<title>Stride Runner X | Stride-Co</title>');
    expect(res.text).toContain('Ligereza y amortiguación');
    expect(res.text).toContain('18 disponibles');
  });

  test('F3: GET /products/:id cuando el producto no existe o está inactivo responde 404 con errors/404.pug', async () => {
    jest.spyOn(productService, 'getActiveProductDetail').mockResolvedValue(null);

    const res = await request(app).get('/products/999?lang=es');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('404');
    expect(res.text).toContain('Página no encontrada');
  });

  test('Seguridad en vistas: con usuario autenticado el HTML nunca incluye password_hash ni salt_key', async () => {
    jest.spyOn(productService, 'listFeatured').mockResolvedValue(MOCK_PRODUCTS);

    const res = await request(app).get('/').set('Cookie', cookieForUserId(1));
    expect(res.status).toBe(200);
    expect(res.text).not.toContain('password_hash');
    expect(res.text).not.toContain('salt_key');
    expect(res.text).not.toContain('secret_hash_must_never_leak');
  });
});
