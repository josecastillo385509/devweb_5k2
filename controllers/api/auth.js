const config = require('config');
const authService = require('../../services/auth.service');

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ message: req.__('auth.requiredCredentials') });
    }

    const user = await authService.authenticateCredentials(email, password);
    if (!user) {
      return res.status(401).json({ message: req.__('auth.invalidCredentials') });
    }

    return res.json({
      message: req.__('auth.loginSuccess'),
      data: {
        token: authService.signToken(user),
        tokenType: 'Bearer',
        expiresIn: config.get('jwt.expiresIn'),
      },
    });
  } catch (err) {
    return next(err);
  }
}

function me(req, res) {
  res.json(req.user);
}

module.exports = { login, me };
