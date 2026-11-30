const express = require('express');
const controller = require('../../controllers/api/permissions');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('permissions', 'create', 'any'), controller.create);
router.get('/', authorize('permissions', 'read', 'any'), controller.list);
router.get('/:id', authorize('permissions', 'read', 'any'), controller.find);
router.put('/:id', authorize('permissions', 'update', 'any'), controller.update);
router.delete('/:id', authorize('permissions', 'delete', 'any'), controller.destroy);

module.exports = router;
