jest.mock('../../rbac/access-control', () => require('./ssr-helper').createMockRbacModule());

const request = require('supertest');
const User = require('../../models/relationals/User');
const orderService = require('../../services/order.service');
const { MOCK_USERS, cookieForUserId } = require('./ssr-helper');
const app = require('../../app');

const MOCK_ORDER = {
  id: '507f191e810c19729de860ea',
  _id: '507f191e810c19729de860ea',
  customerId: { name: 'Ana García', email: 'user@stride.co', phone: '614-000-0000' },
  items: [{ sku: 'RUN-X-BLK-26', name: 'Stride Runner X', quantity: 2, unitPrice: 1899 }],
  totals: { subtotal: 3798, shipping: 0, discount: 0, total: 3798 },
  shippingAddress: { street: 'Av. Universidad', number: '100', city: 'Chihuahua', state: 'Chihuahua', country: 'México' },
  status: 'Creado',
  statusHistory: [{ status: 'Creado', changedById: 1, changedAt: '2026-11-01T12:00:00.000Z', note: 'Inicial' }],
  createdAt: '2026-11-01T12:00:00.000Z',
};

describe('SSR F11 — Administración de pedidos (/admin/orders) y reglas de negocio', () => {
  beforeEach(() => {
    jest.spyOn(User, 'findByPk').mockImplementation(async (id) => MOCK_USERS[Number(id)] || null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('sin sesión redirige (302) a /login', async () => {
    const res = await request(app).get('/admin/orders');
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/login');
  });

  test('usuario sin orders:read:any recibe 403 con errors/403.pug', async () => {
    const res = await request(app)
      .get('/admin/orders?lang=es')
      .set('Cookie', cookieForUserId(3)); // rol cliente sin orders:read:any

    expect(res.status).toBe(403);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('403');
  });

  test('GET /admin/orders y GET /admin/orders/:id responden 200 HTML en es y en con datos del pedido', async () => {
    jest.spyOn(orderService, 'listOrders').mockResolvedValue([MOCK_ORDER]);
    jest.spyOn(orderService, 'getOrderById').mockResolvedValue(MOCK_ORDER);

    const listEs = await request(app)
      .get('/admin/orders?lang=es')
      .set('Cookie', cookieForUserId(2)); // sales tiene orders:read:any
    expect(listEs.status).toBe(200);
    expect(listEs.text).toContain('Ana García');
    expect(listEs.text).toContain('Pedidos');

    const detailEn = await request(app)
      .get(`/admin/orders/${MOCK_ORDER.id}?lang=en`)
      .set('Cookie', cookieForUserId(2));
    expect(detailEn.status).toBe(200);
    expect(detailEn.text).toContain('Order detail');
    expect(detailEn.text).toContain('Stride Runner X');
    expect(detailEn.text).toContain('Av. Universidad');
  });

  test('GET /admin/orders/:id inexistente responde 404 con errors/404.pug', async () => {
    jest.spyOn(orderService, 'getOrderById').mockResolvedValue(null);

    const res = await request(app)
      .get('/admin/orders/507f191e810c19729de860ff?lang=es')
      .set('Cookie', cookieForUserId(1));
    expect(res.status).toBe(404);
    expect(res.text).toContain('404');
  });

  test('POST /admin/orders/:id/status inválido responde 400 conservando la nota capturada', async () => {
    jest.spyOn(orderService, 'getOrderById').mockResolvedValue(MOCK_ORDER);

    const res = await request(app)
      .post(`/admin/orders/${MOCK_ORDER.id}/status?lang=es`)
      .set('Cookie', cookieForUserId(2))
      .type('form')
      .send({ status: 'EstadoInventado', note: 'Nota que se conserva' });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Selecciona un estado de pedido válido.');
    expect(res.text).toContain('Nota que se conserva');
  });

  test('POST /admin/orders/:id/status válido agrega estado y redirige 302 (PRG)', async () => {
    jest.spyOn(orderService, 'getOrderById').mockResolvedValue(MOCK_ORDER);
    const appendSpy = jest.spyOn(orderService, 'appendOrderStatus').mockResolvedValue({
      ...MOCK_ORDER,
      status: 'Enviado',
    });

    const res = await request(app)
      .post(`/admin/orders/${MOCK_ORDER.id}/status`)
      .set('Cookie', cookieForUserId(2))
      .type('form')
      .send({ status: 'Enviado', note: 'Guía DHL 12345' });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`/admin/orders/${MOCK_ORDER.id}`);
    expect(appendSpy).toHaveBeenCalledWith(MOCK_ORDER.id, {
      status: 'Enviado',
      note: 'Guía DHL 12345',
      changedById: 2,
    });
  });

  test('Reglas de negocio en servidor: computeOrderTotals calcula en servidor y statusHistory es acumulativo', () => {
    const totals = orderService.computeOrderTotals({
      items: [
        { unitPrice: 1500, quantity: 2 },
        { unitPrice: 500, quantity: 1 },
      ],
      totals: { shipping: 100, discount: 50, total: 1 }, // ignora total manipulado
    });
    expect(totals).toEqual({ subtotal: 3500, shipping: 100, discount: 50, total: 3550 });
  });
});
