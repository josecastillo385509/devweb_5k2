const express = require('express');
const createError = require('http-errors');
const { authenticate } = require('../api/authenticate');

const router = express.Router();

router.use(authenticate);

router.get('/', (req, res, next) => {
  if (res.locals.can && res.locals.can('products', 'read', 'any')) {
    return res.redirect('/admin/products');
  }
  if (res.locals.can && res.locals.can('orders', 'read', 'any')) {
    return res.redirect('/admin/orders');
  }
  return next(createError(403));
});

module.exports = router;
