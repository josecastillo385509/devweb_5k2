const createError = require('http-errors');
const productService = require('../../services/product.service');

async function home(req, res, next) {
  try {
    const products = await productService.listFeatured(4);
    res.render('store/home', {
      title: req.__('store.home.title'),
      metaDescription: req.__('store.home.metaDescription'),
      activeNav: 'home',
      products,
    });
  } catch (err) {
    next(err);
  }
}

async function catalog(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();
    const page = req.query.page;
    const result = await productService.listActive({ q, category, page });

    res.render('store/catalog', {
      title: req.__('store.catalog.pageTitle'),
      metaDescription: req.__('store.catalog.metaDescription'),
      activeNav: 'catalog',
      ...result,
      q,
      category,
    });
  } catch (err) {
    next(err);
  }
}

async function detail(req, res, next) {
  try {
    const product = await productService.getActiveProductDetail(req.params.id);
    if (!product) {
      return next(createError(404));
    }

    return res.render('store/detail', {
      title: `${product.name} | Stride-Co`,
      metaDescription: product.description || req.__('store.catalog.metaDescription'),
      activeNav: 'catalog',
      product,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  home,
  catalog,
  detail,
};
