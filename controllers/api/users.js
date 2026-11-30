const User = require('../../models/relationals/User');
const Role = require('../../models/relationals/Role');
const { hashPassword } = require('../../utils/password');

async function create(req, res, next) {
  const { name, lastName, email, roleId, password } = req.body;
  if (!password) return res.status(400).json({ message: req.__('users.passwordRequired') });
  try {
    const passwordData = await hashPassword(password);
    const user = await User.create({
      first_name: name,
      last_name: lastName,
      email,
      role_id: roleId,
      password_hash: passwordData.securePassword,
      salt_key: passwordData.saltKey,
    });
    return res.status(201).json({
      message: req.__('users.created'),
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

async function list(req, res, next) {
  try {
    const users = await User.findAll({
      attributes: ['first_name', 'last_name', 'email'],
      include: { model: Role, as: 'role' },
    });
    res.json({
      message: req.__('users.list'),
      data: users,
    });
  } catch (err) {
    next(err);
  }
}

async function find(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['first_name', 'last_name', 'email'],
      include: { model: Role, as: 'role' },
    });
    if (!user) return res.status(404).json({ message: req.__('users.notFound') });
    return res.json({
      message: req.__('users.find'),
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: req.__('users.notFound') });

    const { name, lastName, email, password } = req.body;
    const changes = {
      first_name: name ? name : user.first_name,
      last_name: lastName ? lastName : user.last_name,
      email: email ? email : user.email,
    };

    if (password) {
      const passwordData = await hashPassword(password);
      changes.password_hash = passwordData.securePassword;
      changes.salt_key = passwordData.saltKey;
    }

    await user.update(changes);
    return res.json({
      message: req.__('users.updated'),
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: req.__('users.notFound') });
    await user.destroy();
    return res.json({
      message: req.__('users.deleted'),
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { create, list, find, update, destroy };
