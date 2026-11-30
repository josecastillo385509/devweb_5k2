const authService = require('../../services/auth.service');
const { setFlash } = require('../../utils/flash');

function sanitizeReturnTo(raw) {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/';
  }
  return trimmed;
}

function showLogin(req, res) {
  const returnTo = sanitizeReturnTo(req.query.returnTo || '/admin');
  res.render('auth/login', {
    title: req.__('login.pageTitle'),
    metaDescription: req.__('login.metaDescription'),
    values: { email: '' },
    errors: {},
    authError: null,
    returnTo,
  });
}

async function submitLogin(req, res, next) {
  try {
    const email = String(req.body.email ?? '').trim();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const returnTo = sanitizeReturnTo(req.body.returnTo || req.query.returnTo || '/');
    const errors = {};

    if (!email || !email.includes('@')) {
      errors.email = 'login.errors.emailRequired';
    }
    if (!password) {
      errors.password = 'login.errors.passwordRequired';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).render('auth/login', {
        title: req.__('login.pageTitle'),
        metaDescription: req.__('login.metaDescription'),
        values: { email },
        errors,
        authError: null,
        returnTo,
      });
    }

    const user = await authService.authenticateCredentials(email, password);
    if (!user) {
      return res.status(400).render('auth/login', {
        title: req.__('login.pageTitle'),
        metaDescription: req.__('login.metaDescription'),
        values: { email },
        errors: {},
        authError: req.__('login.errors.invalidCredentials'),
        returnTo,
      });
    }

    const token = authService.signToken(user);
    res.cookie('access_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    setFlash(res, 'auth.loginSuccess', 'success');
    return res.redirect(returnTo);
  } catch (err) {
    return next(err);
  }
}

function logout(req, res) {
  res.clearCookie('access_token', { path: '/' });
  return res.redirect('/');
}

module.exports = {
  showLogin,
  submitLogin,
  logout,
};
