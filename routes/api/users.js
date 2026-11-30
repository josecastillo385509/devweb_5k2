const express = require('express');
const controller = require('../../controllers/api/users');
const { authenticate } = require('./authenticate');
const { authorize } = require('./authorize');
const { userOwner } = require('./ownership');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize('users', 'create', 'any'), controller.create);
router.get('/', authorize('users', 'read', 'any'), controller.list);
router.delete('/:id', authorize('users', 'delete', 'any'), controller.destroy);

router.get('/:id', authorize('users', 'read', 'own', { owner: userOwner }), controller.find);
router.put('/:id', authorize('users', 'update', 'own', { owner: userOwner }), controller.update);

module.exports = router;
