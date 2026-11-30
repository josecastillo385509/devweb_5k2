const config = require('config');
const jwt = require('jsonwebtoken');
const User = require('../models/relationals/User');
const { verifyPassword } = require('../utils/password');

function signToken(user) {
  const jwtOptions = {
    expiresIn: config.get('jwt.expiresIn'),
    issuer: config.get('jwt.issuer'),
    audience: config.get('jwt.audience'),
    algorithm: config.get('jwt.algorithm'),
  };

  return jwt.sign({ sub: String(user.id) }, config.get('jwt.secret'), jwtOptions);
}

async function authenticateCredentials(email, password) {
  const normalizedEmail = String(email).trim();
  const user = await User.findOne({ where: { email: normalizedEmail } });
  if (!user || !user.active) {
    return null;
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return null;
  }

  return user;
}

module.exports = {
  signToken,
  authenticateCredentials,
};
