const express = require('express');
const controller = require('../../controllers/api/products');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('products', 'create', 'any'), controller.create);
router.get('/', authorize('products', 'read', 'any'), controller.list);
router.get('/:id', authorize('products', 'read', 'any'), controller.find);
router.put('/:id', authorize('products', 'update', 'any'), controller.update);
router.delete('/:id', authorize('products', 'delete', 'any'), controller.destroy);

module.exports = router;
