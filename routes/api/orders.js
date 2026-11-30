const express = require('express');
const { validateObjectId } = require('./validate-id');
const controller = require('../../controllers/api/orders');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');
const { orderOwner, orderOwnerOnUpdate, orderOwnerOnCreate } = require('./ownership');

const router = express.Router();

router.use(authenticate);
router.param('id', validateObjectId);

router.post('/', authorize('orders', 'create', 'own', { owner: orderOwnerOnCreate }), controller.create);
router.get('/', authorize('orders', 'read', 'any'), controller.list);
router.get('/mine', authorize('orders', 'read', 'own'), controller.mine);
router.get('/:id', authorize('orders', 'read', 'own', { owner: orderOwner }), controller.find);
router.put('/:id', authorize('orders', 'update', 'own', { owner: orderOwnerOnUpdate }), controller.update);
router.delete('/:id', authorize('orders', 'delete', 'any'), controller.destroy);

module.exports = router;
