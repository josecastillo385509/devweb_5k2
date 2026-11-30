const express = require('express');
const { validateObjectId } = require('./validate-id');
const controller = require('../../controllers/api/customers');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');
const { customerOwner, customerOwnerOnUpdate, customerOwnerOnCreate } = require('./ownership');

const router = express.Router();

router.use(authenticate);
router.param('id', validateObjectId);

router.post('/', authorize('customers', 'create', 'own', { owner: customerOwnerOnCreate }), controller.create);
router.get('/', authorize('customers', 'read', 'any'), controller.list);
router.get('/mine', authorize('customers', 'read', 'own'), controller.mine);
router.get('/:id', authorize('customers', 'read', 'own', { owner: customerOwner }), controller.find);
router.put('/:id', authorize('customers', 'update', 'own', { owner: customerOwnerOnUpdate }), controller.update);
router.delete('/:id', authorize('customers', 'delete', 'any'), controller.destroy);

module.exports = router;
