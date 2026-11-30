const createError = require('http-errors');
const { can } = require('../../rbac/access-control');

function getForbidden(req) {
  return { message: req.__ ? req.__('errors.forbidden') : 'Forbidden' };
}

function isWebRequest(req) {
  return Boolean(req && req.originalUrl && !req.originalUrl.startsWith('/api/'));
}

function respondForbidden(req, res, next) {
  if (isWebRequest(req)) {
    return next(createError(403));
  }
  return res.status(403).json(getForbidden(req));
}

function respondNotFound(req, res, next) {
  if (isWebRequest(req)) {
    return next(createError(404));
  }
  return res.status(404).json({ message: req.__ ? req.__('errors.notFound') : 'Resource not found' });
}

function authorize(resource, action, possession = 'any', options = {}) {
  return async function authorizeMiddleware(req, res, next) {
    try {
      if (!req.user) {
        if (isWebRequest(req)) {
          const returnTo = encodeURIComponent(req.originalUrl || '/');
          return res.redirect(`/login?returnTo=${returnTo}`);
        }
        return res.status(401).json({ message: req.__ ? req.__('errors.unauthorized') : 'Unauthorized' });
      }

      const roleId = req.user.role_id;

      if (await can(roleId, resource, action, 'any')) {
        req.rbac = { resource, action, possession: 'any' };
        return next();
      }

      if (possession !== 'own') {
        return respondForbidden(req, res, next);
      }

      if (!(await can(roleId, resource, action, 'own'))) {
        return respondForbidden(req, res, next);
      }

      if (typeof options.owner === 'function') {
        const ownerId = await options.owner(req);
        if (ownerId === undefined || ownerId === null) {
          return respondNotFound(req, res, next);
        }
        if (String(ownerId) !== String(req.user.id)) {
          return respondForbidden(req, res, next);
        }
      }

      req.rbac = { resource, action, possession: 'own' };
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = { authorize };
