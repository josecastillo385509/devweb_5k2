const express = require('express');
const { validateNumericId } = require('./validate-id');
const controller = require('../../controllers/api/variants');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');

const router = express.Router();

router.use(authenticate);
router.param('id', validateNumericId);

router.post('/', authorize('variants', 'create', 'any'), controller.create);
router.get('/', authorize('variants', 'read', 'any'), controller.list);
router.get('/:id', authorize('variants', 'read', 'any'), controller.find);
router.put('/:id', authorize('variants', 'update', 'any'), controller.update);
router.delete('/:id', authorize('variants', 'delete', 'any'), controller.destroy);

module.exports = router;
