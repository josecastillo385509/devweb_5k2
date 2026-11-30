// Middleware de autenticación.
const config = require('config');
const { expressjwt } = require('express-jwt');
const User = require('../../models/relationals/User');

function verifyToken(req, res, next) {
  return expressjwt({
    secret: config.get('jwt.secret'),
    algorithms: [config.get('jwt.algorithm')],
    issuer: config.get('jwt.issuer'),
    audience: config.get('jwt.audience'),
  })(req, res, next);
}

async function loadUser(req, res, next) {
  try {
    const user = await User.findByPk(req.auth.sub);
    if (!user || !user.active) {
      return res.status(401).json({ message: req.__ ? req.__('errors.unauthorized') : 'Unauthorized' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

const authenticate = [verifyToken, loadUser];

module.exports = { authenticate };
