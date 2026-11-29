const createError = require('http-errors');
const express = require('express');
const path = require('path');
const fs = require('fs');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
feat/automatized-jest-supertest
const i18n = require('./config/i18n');

const { i18nMiddleware } = require('./config/i18n');
main

const indexRouter = require('./routes/api/index');
const usersRouter = require('./routes/api/users');
const rolesRouter = require('./routes/api/roles');
const permissionsRouter = require('./routes/api/permissions');
const productsRouter = require('./routes/api/products');
const variantsRouter = require('./routes/api/variants');
const inventoryRouter = require('./routes/api/inventory');
const customersRouter = require('./routes/api/customers');
const ordersRouter = require('./routes/api/orders');
const authRouter = require('./routes/api/auth'); 
const indexWebRouter = require('./routes/web/index');

const app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// logging de solicitudes HTTP
const logDir = path.join(__dirname, 'logs');
fs.mkdirSync(logDir, {recursive: true});
const accessLogStream = fs.createWriteStream(path.join(logDir, 'access.log'), {flags: 'a'});

feat/automatized-jest-supertest
app.use(logger('combined', { stream: accessLogStream, skip: function() { return process.env.NODE_ENV === 'test'; } }));
app.use(logger('dev', { skip: function() { return process.env.NODE_ENV === 'test'; } }));

const isTest = process.env.NODE_ENV === 'test';
app.use(logger('dev', { skip: () => isTest }));
app.use(logger('combined', { stream: accessLogStream, skip: () => isTest }));
main
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(i18nMiddleware);
app.use(express.static(path.join(__dirname, 'public')));
app.use(i18n.init);

app.use('/', indexWebRouter);
app.use('/health', indexRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/roles', rolesRouter);
app.use('/api/permissions', permissionsRouter);
app.use('/api/products', productsRouter);
app.use('/api/variants', variantsRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/customers', customersRouter);
app.use('/api/orders', ordersRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// errores de autenticación de express-jwt (token inexistente, inválido o expirado)
app.use(function(err, req, res, next) {
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ message: req.__ ? req.__('errors.unauthorized') : 'Unauthorized' });
  }
  next(err);
});

app.use(function(err, req, res, _next) {
  const status = err.status || 500;
  res.status(status);
  let message = err.message;
  if (status === 404) {
    message = req.__ ? req.__('errors.notFound') : 'Not Found';
  } else if (status === 401) {
    message = req.__ ? req.__('errors.unauthorized') : 'Unauthorized';
  } else if (status === 403) {
    message = req.__ ? req.__('errors.forbidden') : 'Forbidden';
  }
  res.json({ message });
});

module.exports = app;