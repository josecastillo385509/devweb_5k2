const express = require('express');
const authController = require('../../controllers/web/auth');

const router = express.Router();

router.get('/login', authController.showLogin);
router.post('/login', authController.submitLogin);
router.post('/logout', authController.logout);

module.exports = router;
