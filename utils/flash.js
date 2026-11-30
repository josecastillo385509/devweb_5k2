const FLASH_COOKIE = 'stride_flash';

function setFlash(res, key, type = 'success') {
  const payload = JSON.stringify({ key, type });
  res.cookie(FLASH_COOKIE, payload, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 1000,
  });
}

function flashMiddleware(req, res, next) {
  res.locals.flash = null;
  const raw = req.cookies && req.cookies[FLASH_COOKIE];
  if (raw) {
    res.clearCookie(FLASH_COOKIE, { path: '/' });
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.key) {
        res.locals.flash = {
          type: parsed.type || 'success',
          message: req.__ ? req.__(parsed.key) : parsed.key,
        };
      }
    } catch {
      res.locals.flash = null;
    }
  }
  next();
}

module.exports = { FLASH_COOKIE, setFlash, flashMiddleware };
