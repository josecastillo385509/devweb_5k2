const orderService = require('../../services/order.service');

async function create(req, res, next) {
  try {
    const order = await orderService.createOrder(req.body);
    res.status(201).json({
      message: req.__('orders.created'),
      data: order,
    });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const orders = await orderService.listOrdersRaw();
    res.status(200).json({
      message: req.__('orders.list'),
      data: orders,
    });
  } catch (err) {
    next(err);
  }
}

async function mine(req, res, next) {
  try {
    const orders = await orderService.listUserOrders(req.user.id);
    res.status(200).json({
      message: req.__('orders.mine'),
      data: orders,
    });
  } catch (err) {
    next(err);
  }
}

async function find(req, res, next) {
  try {
    const order = await orderService.findOrderRaw(req.params.id);
    if (!order) return res.status(404).json({ message: req.__('orders.notFound') });
    return res.status(200).json({
      message: req.__('orders.find'),
      data: order,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const order = await orderService.updateOrder(req.params.id, req.body);
    if (!order) return res.status(404).json({ message: req.__('orders.notFound') });
    return res.status(200).json({
      message: req.__('orders.updated'),
      data: order,
    });
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const order = await orderService.deleteOrder(req.params.id);
    if (!order) return res.status(404).json({ message: req.__('orders.notFound') });
    return res.status(200).json({
      message: req.__('orders.deleted'),
      data: { id: order._id },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { create, list, mine, find, update, destroy };
