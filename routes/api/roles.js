const express = require('express');
const controller = require('../../controllers/api/roles');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('roles', 'create', 'any'), controller.create);
router.get('/', authorize('roles', 'read', 'any'), controller.list);
router.get('/:id', authorize('roles', 'read', 'any'), controller.find);
router.put('/:id', authorize('roles', 'update', 'any'), controller.update);
router.delete('/:id', authorize('roles', 'delete', 'any'), controller.destroy);

module.exports = router;
