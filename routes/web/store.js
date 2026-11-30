const express = require('express');
const storeController = require('../../controllers/web/store');

const router = express.Router();

router.get('/', storeController.home);
router.get('/products', storeController.catalog);
router.get('/products/:id', storeController.detail);

module.exports = router;
