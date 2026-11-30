const request = require('supertest');
const config = require('config');
const jwt = require('jsonwebtoken');
const app = require('../app');
const { resetDatabase, PASSWORD, User } = require('./helpers/rbac-db');

describe('Auth API (/api/auth)', () => {
  let users;
  let validUser;
  let validToken;

  beforeEach(async () => {
    users = await resetDatabase();
    validUser = users.admin;
    validToken = jwt.sign(
      { sub: String(validUser.id) },
      config.get('jwt.secret'),
      {
        expiresIn: config.get('jwt.expiresIn'),
        issuer: config.get('jwt.issuer'),
        audience: config.get('jwt.audience'),
        algorithm: config.get('jwt.algorithm'),
      }
    );
  });

  describe('POST /api/auth/login', () => {
    test('debe responder 200 y entregar token con credenciales válidas', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Login successful');
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.tokenType).toBe('Bearer');
      expect(res.body.data.expiresIn).toBe(config.get('jwt.expiresIn'));

      const decoded = jwt.verify(res.body.data.token, config.get('jwt.secret'), {
        issuer: config.get('jwt.issuer'),
        audience: config.get('jwt.audience'),
      });
      expect(decoded.sub).toBe(String(validUser.id));
    });

    test('debe responder 400 si falta el email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: PASSWORD });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Email and password are required');
    });

    test('debe responder 400 si falta el password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Email and password are required');
    });

    test('debe responder 400 si email o password no son strings', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 12345, password: ['abc'] });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Email and password are required');
    });

    test('debe responder 401 si el usuario no existe', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@stride.co', password: PASSWORD });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('message');
    });

    test('debe responder 401 si el usuario existe pero está inactivo', async () => {
      await User.update({ active: false }, { where: { id: validUser.id } });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: PASSWORD });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('message');
    });

    test('debe responder 401 si la contraseña es incorrecta', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: 'WrongPassword!' });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('message');
    });
  });

  describe('GET /api/auth/me', () => {
    test('debe responder 200 con el perfil del usuario autenticado', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('email', validUser.email);
      expect(res.body).not.toHaveProperty('password_hash');
      expect(res.body).not.toHaveProperty('salt_key');
    });

    test('debe responder 401 si no se envía header Authorization', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Unauthorized');
    });

    test('debe responder 401 con token inválido', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token_invalido_123');

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Unauthorized');
    });

    test('debe responder 401 si el token expiró', async () => {
      const expiredToken = jwt.sign(
        { sub: String(validUser.id) },
        config.get('jwt.secret'),
        {
          expiresIn: '0s',
          issuer: config.get('jwt.issuer'),
          audience: config.get('jwt.audience'),
          algorithm: config.get('jwt.algorithm'),
        }
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Unauthorized');
    });

    test('debe responder 401 si el usuario del token ya no está activo', async () => {
      await User.update({ active: false }, { where: { id: validUser.id } });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Unauthorized');
    });
  });
});
