const config = require('config');
const jwt = require('jsonwebtoken');
const { expressjwt } = require('express-jwt');
const User = require('../../models/relationals/User');
const { getAccessControl } = require('../../rbac/access-control');

function extractToken(req) {
  if (req.cookies && req.cookies.access_token) {
    return req.cookies.access_token;
  }
  if (req.headers && typeof req.headers.authorization === 'string') {
    const match = req.headers.authorization.match(/^Bearer\s+(.+)$/i);
    if (match) return match[1];
  }
  return null;
}

function isWebRequest(req) {
  return Boolean(req.originalUrl && !req.originalUrl.startsWith('/api/'));
}

async function buildSyncCan(roleId) {
  if (!roleId) return () => false;
  const { ac, roleNamesById } = await getAccessControl();
  const roleName = roleNamesById.get(String(roleId));
  if (!roleName || !ac.hasRole(roleName)) return () => false;

  return function syncCan(resource, action, possession = 'any') {
    const method = `${action}${possession === 'own' ? 'Own' : 'Any'}`;
    if (typeof ac.can(roleName)[method] !== 'function') return false;
    try {
      return ac.can(roleName)[method](resource).granted;
    } catch {
      return false;
    }
  };
}

function verifyToken(req, res, next) {
  return expressjwt({
    secret: config.get('jwt.secret'),
    algorithms: [config.get('jwt.algorithm')],
    issuer: config.get('jwt.issuer'),
    audience: config.get('jwt.audience'),
    getToken: extractToken,
  })(req, res, next);
}

async function loadUser(req, res, next) {
  try {
    const user = await User.findByPk(req.auth.sub);
    if (!user || !user.active) {
      if (isWebRequest(req)) {
        res.clearCookie('access_token', { path: '/' });
        const returnTo = encodeURIComponent(req.originalUrl || '/');
        return res.redirect(`/login?returnTo=${returnTo}`);
      }
      return res.status(401).json({ message: req.__ ? req.__('errors.unauthorized') : 'Unauthorized' });
    }
    req.user = user;
    if (isWebRequest(req) && res && res.locals) {
      res.locals.currentUser = typeof user.toJSON === 'function' ? user.toJSON() : user;
      res.locals.can = await buildSyncCan(user.role_id);
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

async function attachOptionalUser(req, res, next) {
  if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
    return next();
  }
  const token = extractToken(req);
  if (!token) {
    return next();
  }
  try {
    const payload = jwt.verify(token, config.get('jwt.secret'), {
      algorithms: [config.get('jwt.algorithm')],
      issuer: config.get('jwt.issuer'),
      audience: config.get('jwt.audience'),
    });
    const user = await User.findByPk(payload.sub);
    if (!user || !user.active) {
      res.clearCookie('access_token', { path: '/' });
      return next();
    }
    req.user = user;
    res.locals.currentUser = typeof user.toJSON === 'function' ? user.toJSON() : user;
    res.locals.can = await buildSyncCan(user.role_id);
    return next();
  } catch {
    res.clearCookie('access_token', { path: '/' });
    return next();
  }
}

const authenticate = [verifyToken, loadUser];

module.exports = { authenticate, attachOptionalUser, extractToken };
