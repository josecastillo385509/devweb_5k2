const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.render('errors/404', {
    title: req.__('store.home.title'),
    metaDescription: req.__('store.home.metaDescription'),
  });
});

module.exports = router;
