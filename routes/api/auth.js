const express = require('express');
const controller = require('../../controllers/api/auth');
const { authenticate } = require('./authenticate');

const router = express.Router();

router.post('/login', controller.login);
router.get('/me', authenticate, controller.me);

module.exports = router;
