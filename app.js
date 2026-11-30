const createError = require('http-errors');
const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const { i18nMiddleware } = require('./config/i18n');
const { flashMiddleware } = require('./utils/flash');

const { attachOptionalUser } = require('./routes/api/authenticate');
const indexApiRouter = require('./routes/api/index');
const authApiRouter = require('./routes/api/auth');
const usersApiRouter = require('./routes/api/users');
const rolesApiRouter = require('./routes/api/roles');
const permissionsApiRouter = require('./routes/api/permissions');
const productsApiRouter = require('./routes/api/products');
const variantsApiRouter = require('./routes/api/variants');
const inventoryApiRouter = require('./routes/api/inventory');
const customersApiRouter = require('./routes/api/customers');
const ordersApiRouter = require('./routes/api/orders');

const storeWebRouter = require('./routes/web/store');
const authWebRouter = require('./routes/web/auth');
const adminWebRouter = require('./routes/web/admin');

const app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// logging de solicitudes HTTP
const logDir = path.join(__dirname, 'logs');
fs.mkdirSync(logDir, { recursive: true });
const accessLogStream = fs.createWriteStream(path.join(logDir, 'access.log'), { flags: 'a' });

const isTest = process.env.NODE_ENV === 'test';
app.use(logger('dev', { skip: () => isTest }));
app.use(logger('combined', { stream: accessLogStream, skip: () => isTest }));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(i18nMiddleware);
app.use(flashMiddleware);
app.use(express.static(path.join(__dirname, 'public')));

// Valores por defecto y sesión opcional para plantillas Pug
app.use((req, res, next) => {
  res.locals.currentUser = null;
  res.locals.can = () => false;
  res.locals.isProduction = process.env.NODE_ENV === 'production';
  next();
});
app.use(attachOptionalUser);

// Health check y rutas API (JSON)
app.use('/health', indexApiRouter);
app.use('/api/auth', authApiRouter);
app.use('/api/users', usersApiRouter);
app.use('/api/roles', rolesApiRouter);
app.use('/api/permissions', permissionsApiRouter);
app.use('/api/products', productsApiRouter);
app.use('/api/variants', variantsApiRouter);
app.use('/api/inventory', inventoryApiRouter);
app.use('/api/customers', customersApiRouter);
app.use('/api/orders', ordersApiRouter);

// Rutas Web (SSR con Pug)
app.use('/', authWebRouter);
app.use('/', storeWebRouter);
app.use('/admin', adminWebRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// errores de autenticación de express-jwt (token inexistente, inválido o expirado)
app.use(function (err, req, res, next) {
  if (err.name === 'UnauthorizedError') {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ message: req.__ ? req.__('errors.unauthorized') : 'Unauthorized' });
    }
    res.clearCookie('access_token', { path: '/' });
    const returnTo = encodeURIComponent(req.originalUrl || '/');
    return res.redirect(`/login?returnTo=${returnTo}`);
  }
  return next(err);
});

// Manejador central de errores: JSON en /api/* y vistas Pug en rutas web
app.use(function (err, req, res, _next) {
  const status = err.status || 500;

  if (req.originalUrl.startsWith('/api/')) {
    let message = err.message;
    if (status === 404) {
      message = req.__ ? req.__('errors.notFound') : 'Not Found';
    } else if (status === 401) {
      message = req.__ ? req.__('errors.unauthorized') : 'Unauthorized';
    } else if (status === 403) {
      message = req.__ ? req.__('errors.forbidden') : 'Forbidden';
    }
    return res.status(status).json({ message });
  }

  const viewCode = status === 403 ? '403' : status === 404 ? '404' : '500';
  const titleKey = `errorPages.${viewCode}.title`;
  const descKey = `errorPages.${viewCode}.description`;

  return res.status(status).render(`errors/${viewCode}`, {
    title: req.__ ? req.__(titleKey) : viewCode,
    metaDescription: req.__ ? req.__(descKey) : '',
    errorStack: process.env.NODE_ENV === 'production' ? null : err.stack,
    isProduction: process.env.NODE_ENV === 'production',
  });
});

module.exports = app;
