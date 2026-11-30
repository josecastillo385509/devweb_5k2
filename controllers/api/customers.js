const { Customer } = require('../../models/documents');

async function create(req, res, next) {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json({
      message: req.__('customers.created'),
      data: customer,
    });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const customers = await Customer.find();
    res.status(200).json({
      message: req.__('customers.list'),
      data: customers,
    });
  } catch (err) {
    next(err);
  }
}

async function find(req, res, next) {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: req.__('customers.notFound') });
    return res.status(200).json({
      message: req.__('customers.find'),
      data: customer,
    });
  } catch (err) {
    return next(err);
  }
}

async function mine(req, res, next) {
  try {
    const customers = await Customer.find({ userID: req.user.id });
    res.status(200).json({
      message: req.__('customers.mine'),
      data: customers,
    });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!customer) return res.status(404).json({ message: req.__('customers.notFound') });
    return res.status(200).json({
      message: req.__('customers.updated'),
      data: customer,
    });
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ message: req.__('customers.notFound') });
    return res.status(200).json({
      message: req.__('customers.deleted'),
      data: { id: customer._id },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { create, list, mine, find, update, destroy };
