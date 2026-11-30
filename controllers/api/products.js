const productService = require('../../services/product.service');

async function create(req, res, next) {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({
      message: req.__('products.created'),
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const products = await productService.listAllProducts();
    res.json({
      message: req.__('products.list'),
      data: products,
    });
  } catch (err) {
    next(err);
  }
}

async function find(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({
        message: req.__('products.notFound'),
      });
    }
    return res.json({
      message: req.__('products.find'),
      data: product,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    if (!product) {
      return res.status(404).json({
        message: req.__('products.notFound'),
      });
    }
    return res.json({
      message: req.__('products.updated'),
      data: product,
    });
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const product = await productService.deleteProduct(req.params.id);
    if (!product) {
      return res.status(404).json({
        message: req.__('products.notFound'),
      });
    }
    return res.json({
      message: req.__('products.deleted'),
      data: product,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { create, list, find, update, destroy };
