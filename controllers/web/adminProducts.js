const createError = require('http-errors');
const productService = require('../../services/product.service');
const { setFlash } = require('../../utils/flash');

async function list(req, res, next) {
  try {
    const products = await productService.listAllProducts();
    res.render('admin/products/index', {
      title: req.__('admin.products.pageTitle'),
      metaDescription: req.__('admin.products.metaDescription'),
      sectionTitle: req.__('admin.products.title'),
      activeAdmin: 'products',
      products,
    });
  } catch (err) {
    next(err);
  }
}

function showNew(req, res) {
  res.render('admin/products/form', {
    title: `${req.__('admin.products.newTitle')} | Stride-Co`,
    metaDescription: req.__('admin.products.metaDescription'),
    sectionTitle: req.__('admin.products.newTitle'),
    activeAdmin: 'products',
    isEdit: false,
    formAction: '/admin/products',
    categories: productService.CATEGORIES,
    values: {
      name: '',
      brand: 'Stride-Co',
      category: 'Running',
      price: '',
      description: '',
      active: true,
    },
    errors: {},
  });
}

async function create(req, res, next) {
  try {
    const validation = productService.validateProductInput(req.body);
    if (!validation.valid) {
      return res.status(400).render('admin/products/form', {
        title: `${req.__('admin.products.newTitle')} | Stride-Co`,
        metaDescription: req.__('admin.products.metaDescription'),
        sectionTitle: req.__('admin.products.newTitle'),
        activeAdmin: 'products',
        isEdit: false,
        formAction: '/admin/products',
        categories: productService.CATEGORIES,
        values: validation.values,
        errors: validation.errors,
      });
    }

    await productService.createProduct(validation.cleaned);
    setFlash(res, 'admin.products.created', 'success');
    return res.redirect('/admin/products');
  } catch (err) {
    return next(err);
  }
}

async function showEdit(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
      return next(createError(404));
    }

    return res.render('admin/products/form', {
      title: `${req.__('admin.products.editTitle')} · ${product.name}`,
      metaDescription: req.__('admin.products.metaDescription'),
      sectionTitle: req.__('admin.products.editTitle'),
      activeAdmin: 'products',
      isEdit: true,
      formAction: `/admin/products/${product.id}`,
      categories: productService.CATEGORIES,
      values: product,
      errors: {},
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const existing = await productService.getProductById(req.params.id);
    if (!existing) {
      return next(createError(404));
    }

    const validation = productService.validateProductInput(req.body);
    if (!validation.valid) {
      return res.status(400).render('admin/products/form', {
        title: `${req.__('admin.products.editTitle')} · ${existing.name}`,
        metaDescription: req.__('admin.products.metaDescription'),
        sectionTitle: req.__('admin.products.editTitle'),
        activeAdmin: 'products',
        isEdit: true,
        formAction: `/admin/products/${existing.id}`,
        categories: productService.CATEGORIES,
        values: { ...validation.values, id: existing.id },
        errors: validation.errors,
      });
    }

    await productService.updateProduct(existing.id, validation.cleaned);
    setFlash(res, 'admin.products.updated', 'success');
    return res.redirect('/admin/products');
  } catch (err) {
    return next(err);
  }
}

async function toggleActive(req, res, next) {
  try {
    const updated = await productService.toggleProductActive(req.params.id);
    if (!updated) {
      return next(createError(404));
    }
    setFlash(res, 'admin.products.toggled', 'success');
    return res.redirect('/admin/products');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  showNew,
  create,
  showEdit,
  update,
  toggleActive,
};
