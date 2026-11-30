const Role = require('../../models/relationals/Role');
const Permission = require('../../models/relationals/Permission');

async function create(req, res, next) {
  try {
    const role = await Role.create(req.body);
    if (req.body.permissionIds) await role.setPermissions(req.body.permissionIds);
    res.status(201).json({
      message: req.__('roles.created'),
      data: role,
    });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const roles = await Role.findAll({ include: { model: Permission, as: 'permissions' } });
    res.json({
      message: req.__('roles.list'),
      data: roles,
    });
  } catch (err) {
    next(err);
  }
}

async function find(req, res, next) {
  try {
    const role = await Role.findByPk(req.params.id, { include: { model: Permission, as: 'permissions' } });
    if (!role) return res.status(404).json({ message: req.__('roles.notFound') });
    return res.json({
      message: req.__('roles.find'),
      data: role,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ message: req.__('roles.notFound') });
    await role.update(req.body);
    if (req.body.permissionIds) await role.setPermissions(req.body.permissionIds);
    return res.json({
      message: req.__('roles.updated'),
      data: role,
    });
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ message: req.__('roles.notFound') });
    await role.destroy();
    return res.json({
      message: req.__('roles.deleted'),
      data: role,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { create, list, find, update, destroy };
