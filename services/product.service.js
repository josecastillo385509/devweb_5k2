const { Op } = require('sequelize');
const { Product, ProductVariant, Inventory } = require('../models/relationals');

const CATEGORIES = ['Running', 'Urbanos', 'Training'];
const CATEGORY_COLORS = {
  Running: '#e9f1fd',
  Urbanos: '#f3e9df',
  Training: '#e6f0e9',
};

function toPlainProduct(product) {
  const raw = product && typeof product.toJSON === 'function' ? product.toJSON() : { ...product };
  raw.price = Number(raw.price || 0);
  raw.category = raw.category || 'Running';
  raw.brand = raw.brand || 'Stride-Co';
  raw.emoji = raw.emoji || '👟';
  raw.color = raw.color || CATEGORY_COLORS[raw.category] || '#e9f1fd';
  return raw;
}

async function listFeatured(limit = 4) {
  const rows = await Product.findAll({
    where: { active: true },
    order: [['id', 'ASC']],
    limit,
  });
  return rows.map(toPlainProduct);
}

async function listActive({ q = '', category = '', page = 1, pageSize = 8 } = {}) {
  const cleanQ = String(q || '').trim();
  const cleanCategory = String(category || '').trim();
  const currentPage = Math.max(1, parseInt(page, 10) || 1);

  const where = { active: true };
  if (cleanCategory) {
    where.category = cleanCategory;
  }
  if (cleanQ) {
    where[Op.or] = [
      { name: { [Op.like]: `%${cleanQ}%` } },
      { brand: { [Op.like]: `%${cleanQ}%` } },
      { description: { [Op.like]: `%${cleanQ}%` } },
    ];
  }

  const { rows, count } = await Product.findAndCountAll({
    where,
    order: [['id', 'ASC']],
    limit: pageSize,
    offset: (currentPage - 1) * pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  return {
    products: rows.map(toPlainProduct),
    total: count,
    page: currentPage,
    totalPages,
    categories: CATEGORIES,
  };
}

async function getActiveProductDetail(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const product = await Product.findOne({
    where: { id: numericId, active: true },
    include: [
      {
        model: ProductVariant,
        as: 'variants',
        where: { active: true },
        required: false,
        include: [{ model: Inventory, as: 'inventory', required: false }],
      },
    ],
  });

  if (!product) {
    return null;
  }

  const plain = toPlainProduct(product);
  const variants = (plain.variants || []).map((v) => {
    const stock = Number(v.inventory?.stock ?? 0);
    const reserved = Number(v.inventory?.reserved ?? 0);
    const available = Math.max(0, stock - reserved);
    return {
      id: v.id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      stock,
      reserved,
      available,
    };
  });

  const totalAvailable = variants.reduce((sum, v) => sum + v.available, 0);

  return {
    ...plain,
    variants,
    totalAvailable,
  };
}

async function listAllProducts() {
  const rows = await Product.findAll({ order: [['id', 'ASC']] });
  return rows.map(toPlainProduct);
}

async function getProductById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }
  const product = await Product.findByPk(numericId);
  return product ? toPlainProduct(product) : null;
}

function validateProductInput(body = {}) {
  const values = {
    name: String(body.name ?? '').trim(),
    brand: String(body.brand ?? '').trim(),
    category: String(body.category ?? '').trim(),
    price: String(body.price ?? '').trim(),
    description: String(body.description ?? '').trim(),
    active: body.active === true || body.active === 'true' || body.active === 'on' || body.active === '1',
  };

  const errors = {};
  if (!values.name || values.name.length < 2) {
    errors.name = 'admin.products.errors.nameRequired';
  }
  if (!values.brand) {
    errors.brand = 'admin.products.errors.brandRequired';
  }
  if (!CATEGORIES.includes(values.category)) {
    errors.category = 'admin.products.errors.categoryInvalid';
  }
  const parsedPrice = Number(values.price);
  if (values.price === '' || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
    errors.price = 'admin.products.errors.priceInvalid';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values,
    cleaned: {
      name: values.name,
      brand: values.brand,
      category: values.category,
      price: Number.isNaN(parsedPrice) ? 0 : parsedPrice,
      description: values.description,
      active: values.active,
      emoji: '👟',
      color: CATEGORY_COLORS[values.category] || '#e9f1fd',
    },
  };
}

async function createProduct(data = {}) {
  const category = data.category || 'Running';
  const created = await Product.create({
    name: data.name || 'Producto',
    brand: data.brand || 'Stride-Co',
    category,
    price: data.price !== undefined ? Number(data.price) : 0,
    description: data.description || '',
    active: data.active !== undefined ? Boolean(data.active) : true,
    emoji: data.emoji || '👟',
    color: data.color || CATEGORY_COLORS[category] || '#e9f1fd',
  });
  return toPlainProduct(created);
}

async function updateProduct(id, data = {}) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }
  const product = await Product.findByPk(numericId);
  if (!product) {
    return null;
  }

  const changes = {};
  if (data.name !== undefined) changes.name = data.name;
  if (data.brand !== undefined) changes.brand = data.brand;
  if (data.category !== undefined) {
    changes.category = data.category;
    changes.color = data.color || CATEGORY_COLORS[data.category] || product.color;
  }
  if (data.price !== undefined) changes.price = Number(data.price);
  if (data.description !== undefined) changes.description = data.description;
  if (data.active !== undefined) changes.active = Boolean(data.active);

  await product.update(changes);
  return toPlainProduct(product);
}

async function toggleProductActive(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }
  const product = await Product.findByPk(numericId);
  if (!product) {
    return null;
  }
  await product.update({ active: !product.active });
  return toPlainProduct(product);
}

async function deleteProduct(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }
  const product = await Product.findByPk(numericId);
  if (!product) {
    return null;
  }
  const snapshot = toPlainProduct(product);
  await product.destroy();
  return snapshot;
}

module.exports = {
  CATEGORIES,
  listFeatured,
  listActive,
  getActiveProductDetail,
  listAllProducts,
  getProductById,
  validateProductInput,
  createProduct,
  updateProduct,
  toggleProductActive,
  deleteProduct,
};
