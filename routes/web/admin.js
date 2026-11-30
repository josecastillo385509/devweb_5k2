const express = require('express');
const createError = require('http-errors');
const { authenticate } = require('../api/authenticate');
const { authorize } = require('../api/authorize');
const adminProductsController = require('../../controllers/web/adminProducts');
const adminOrdersController = require('../../controllers/web/adminOrders');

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

// F8 — Administración de productos
router.get('/products', authorize('products', 'read', 'any'), adminProductsController.list);
router.get('/products/new', authorize('products', 'create', 'any'), adminProductsController.showNew);
router.post('/products', authorize('products', 'create', 'any'), adminProductsController.create);
router.get('/products/:id/edit', authorize('products', 'update', 'any'), adminProductsController.showEdit);
router.post('/products/:id', authorize('products', 'update', 'any'), adminProductsController.update);
router.post('/products/:id/delete', authorize('products', 'delete', 'any'), adminProductsController.toggleActive);

// F11 — Administración de pedidos
router.get('/orders', authorize('orders', 'read', 'any'), adminOrdersController.list);
router.get('/orders/:id', authorize('orders', 'read', 'any'), adminOrdersController.detail);
router.post('/orders/:id/status', authorize('orders', 'update', 'any'), adminOrdersController.updateStatus);

module.exports = router;
