const { Permission } = require('../../models/relationals');

async function create(req, res, next) {
  try {
    const { key, description } = req.body;
    const permission = await Permission.create({ key, description });
    res.status(201).json({
      message: req.__('permissions.created'),
      data: permission,
    });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const permissions = await Permission.findAll();
    res.json({
      message: req.__('permissions.list'),
      data: permissions,
    });
  } catch (err) {
    next(err);
  }
}

async function find(req, res, next) {
  try {
    const permission = await Permission.findByPk(req.params.id);
    if (!permission) return res.status(404).json({ message: req.__('permissions.notFound') });
    return res.json({
      message: req.__('permissions.find'),
      data: permission,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const permission = await Permission.findByPk(req.params.id);
    if (!permission) return res.status(404).json({ message: req.__('permissions.notFound') });
    const changes = {
      key: req.body.key ? req.body.key : permission.key,
      description: req.body.description ? req.body.description : permission.description,
    };
    await permission.update(changes);
    return res.json({
      message: req.__('permissions.updated'),
      data: permission,
    });
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const permission = await Permission.findByPk(req.params.id);
    if (!permission) return res.status(404).json({ message: req.__('permissions.notFound') });
    await permission.destroy();
    return res.json({
      message: req.__('permissions.deleted'),
      data: permission,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { create, list, find, update, destroy };
