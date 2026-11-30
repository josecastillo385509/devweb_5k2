const createError = require('http-errors');
const orderService = require('../../services/order.service');
const { setFlash } = require('../../utils/flash');

async function list(req, res, next) {
  try {
    const status = String(req.query.status || '').trim();
    const orders = await orderService.listOrders({ status });

    res.render('admin/orders/index', {
      title: req.__('admin.orders.pageTitle'),
      metaDescription: req.__('admin.orders.metaDescription'),
      sectionTitle: req.__('admin.orders.title'),
      activeAdmin: 'orders',
      orders,
      status,
      statuses: orderService.ORDER_STATUSES,
    });
  } catch (err) {
    next(err);
  }
}

async function detail(req, res, next) {
  try {
    const order = await orderService.getOrderById(req.params.id);
    if (!order) {
      return next(createError(404));
    }

    return res.render('admin/orders/detail', {
      title: `${req.__('admin.orders.detailTitle')} #${order.id.slice(-6)} | Stride-Co`,
      metaDescription: req.__('admin.orders.metaDescription'),
      sectionTitle: `${req.__('admin.orders.detailTitle')} #${order.id.slice(-6)}`,
      activeAdmin: 'orders',
      order,
      statuses: orderService.ORDER_STATUSES,
      values: { status: order.status, note: '' },
      errors: {},
    });
  } catch (err) {
    return next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const order = await orderService.getOrderById(req.params.id);
    if (!order) {
      return next(createError(404));
    }

    const validation = orderService.validateStatusInput(req.body);
    if (!validation.valid) {
      return res.status(400).render('admin/orders/detail', {
        title: `${req.__('admin.orders.detailTitle')} #${order.id.slice(-6)} | Stride-Co`,
        metaDescription: req.__('admin.orders.metaDescription'),
        sectionTitle: `${req.__('admin.orders.detailTitle')} #${order.id.slice(-6)}`,
        activeAdmin: 'orders',
        order,
        statuses: orderService.ORDER_STATUSES,
        values: validation.values,
        errors: validation.errors,
      });
    }

    await orderService.appendOrderStatus(order.id, {
      status: validation.values.status,
      note: validation.values.note,
      changedById: req.user ? req.user.id : null,
    });

    setFlash(res, 'admin.orders.statusUpdated', 'success');
    return res.redirect(`/admin/orders/${order.id}`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  detail,
  updateStatus,
};
