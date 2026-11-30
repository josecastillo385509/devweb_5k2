const { Customer, Order } = require('../models/documents');

const ORDER_STATUSES = ['Creado', 'Confirmado', 'Preparando', 'Enviado', 'Entregado', 'Cancelado'];
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function computeOrderTotals(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length > 0) {
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 0),
      0
    );
    const shipping = Number(order.totals?.shipping || 0);
    const discount = Number(order.totals?.discount || 0);
    const total = Math.max(0, subtotal + shipping - discount);
    return { subtotal, shipping, discount, total };
  }

  const subtotal = Number(order.totals?.subtotal ?? order.totals?.total ?? 0);
  const shipping = Number(order.totals?.shipping ?? 0);
  const discount = Number(order.totals?.discount ?? 0);
  const total = Number(order.totals?.total ?? Math.max(0, subtotal + shipping - discount));
  return { subtotal, shipping, discount, total };
}

function normalizeOrder(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const history = Array.isArray(raw.statusHistory) ? raw.statusHistory : [];
  const latestStatus = history.length > 0 ? history[history.length - 1].status : raw.status || 'Creado';
  const totals = computeOrderTotals(raw);

  return {
    ...raw,
    id: String(raw._id),
    totals,
    items: Array.isArray(raw.items) ? raw.items : [],
    shippingAddress: raw.shippingAddress || {},
    status: latestStatus,
    statusHistory: history,
  };
}

async function createOrder(data = {}) {
  const totals = computeOrderTotals(data);
  return Order.create({ ...data, totals });
}

async function listOrders({ status = '' } = {}) {
  const docs = await Order.find().populate('customerId');
  let list = docs.map(normalizeOrder);
  const cleanStatus = String(status || '').trim();
  if (cleanStatus) {
    list = list.filter((o) => o.status === cleanStatus);
  }
  return list;
}

async function listOrdersRaw() {
  return Order.find().populate('customerId');
}

async function listUserOrders(userId) {
  const customers = await Customer.find({ userID: userId });
  return Order.find({ customerId: { $in: customers.map((c) => c._id) } }).populate('customerId');
}

async function findOrderRaw(id) {
  if (!OBJECT_ID_REGEX.test(String(id || ''))) {
    return null;
  }
  return Order.findById(id).populate('customerId');
}

async function getOrderById(id) {
  const doc = await findOrderRaw(id);
  return normalizeOrder(doc);
}

async function updateOrder(id, body) {
  if (!OBJECT_ID_REGEX.test(String(id || ''))) {
    return null;
  }
  return Order.findByIdAndUpdate(id, body, { new: true, runValidators: true });
}

async function deleteOrder(id) {
  if (!OBJECT_ID_REGEX.test(String(id || ''))) {
    return null;
  }
  return Order.findByIdAndDelete(id);
}

function validateStatusInput(body = {}) {
  const status = String(body.status ?? '').trim();
  const note = String(body.note ?? '').trim();
  const errors = {};

  if (!ORDER_STATUSES.includes(status)) {
    errors.status = 'admin.orders.errors.statusInvalid';
  }
  if (note.length > 250) {
    errors.note = 'admin.orders.errors.noteTooLong';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: { status, note },
  };
}

async function appendOrderStatus(id, { status, note = '', changedById = null }) {
  if (!OBJECT_ID_REGEX.test(String(id || ''))) {
    return null;
  }
  const existing = await Order.findById(id).populate('customerId');
  if (!existing) {
    return null;
  }

  const raw = typeof existing.toObject === 'function' ? existing.toObject() : { ...existing };
  const currentHistory = Array.isArray(raw.statusHistory) ? [...raw.statusHistory] : [];
  currentHistory.push({
    status,
    changedById,
    changedAt: new Date(),
    note: String(note || '').trim(),
  });

  const updated = await Order.findByIdAndUpdate(
    id,
    { status, statusHistory: currentHistory },
    { new: true, runValidators: true }
  );
  return normalizeOrder(updated);
}

module.exports = {
  ORDER_STATUSES,
  computeOrderTotals,
  normalizeOrder,
  createOrder,
  listOrders,
  listOrdersRaw,
  listUserOrders,
  findOrderRaw,
  getOrderById,
  updateOrder,
  deleteOrder,
  validateStatusInput,
  appendOrderStatus,
};
