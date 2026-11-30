const express = require('express');
const { validateNumericId } = require('./validate-id');
const controller = require('../../controllers/api/inventory');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');

const router = express.Router();

router.use(authenticate);
router.param('id', validateNumericId);

router.post('/', authorize('inventory', 'create', 'any'), controller.create);
router.get('/', authorize('inventory', 'read', 'any'), controller.list);
router.get('/:id', authorize('inventory', 'read', 'any'), controller.find);
router.put('/:id', authorize('inventory', 'update', 'any'), controller.update);
router.delete('/:id', authorize('inventory', 'delete', 'any'), controller.destroy);

module.exports = router;
