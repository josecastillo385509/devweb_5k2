const createError = require('http-errors');
const mongoose = require('mongoose');
const { Customer, Order } = require('../../models/documents');

async function ownerOfCustomerId(customerId) {
  if (!mongoose.isValidObjectId(customerId)) throw createError(400, 'customerId must be a valid ObjectId');
  const customer = await Customer.findById(customerId);
  if (!customer) throw createError(400, 'customerId does not match any customer');
  return customer.userID;
}

async function orderOwner(req) {
  const order = await Order.findById(req.params.id).populate('customerId');
  if (!order) return undefined;
  return order.customerId ? order.customerId.userID : null;
}

async function orderOwnerOnUpdate(req) {
  const current = await orderOwner(req);
  if (current === undefined || String(current) !== String(req.user.id)) return current;

  if (req.body && req.body.customerId !== undefined) {
    const target = await ownerOfCustomerId(req.body.customerId);
    if (String(target) !== String(req.user.id)) return target;
  }
  return current;
}

async function orderOwnerOnCreate(req) {
  return ownerOfCustomerId(req.body && req.body.customerId);
}

async function customerOwner(req) {
  const customer = await Customer.findById(req.params.id);
  return customer ? customer.userID : undefined;
}

async function customerOwnerOnUpdate(req) {
  const current = await customerOwner(req);
  if (current === undefined || String(current) !== String(req.user.id)) return current;

  if (req.body && req.body.userID !== undefined && String(req.body.userID) !== String(current)) {
    return req.body.userID;
  }
  return current;
}

async function customerOwnerOnCreate(req) {
  return req.body && req.body.userID !== undefined ? req.body.userID : null;
}

async function userOwner(req) {
  return req.params.id;
}

module.exports = {
  orderOwner,
  orderOwnerOnUpdate,
  orderOwnerOnCreate,
  customerOwner,
  customerOwnerOnUpdate,
  customerOwnerOnCreate,
  userOwner,
};
