const config = require('config');
const path = require('path');
const i18n = require('i18n');

const SUPPORTED_LOCALES = ['en', 'es'];

i18n.configure({
  locales: SUPPORTED_LOCALES,
  defaultLocale: config.get('i18n.defaultLocale'),
  directory: path.join(__dirname, '..', 'locales'),
  objectNotation: true,
  autoReload: false,
  updateFiles: false,
  syncFiles: false,
});

function resolveSupportedLocale(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const firstToken = raw.split(',')[0].trim().split(';')[0].trim().toLowerCase();
  if (!firstToken) return null;
  const base = firstToken.split(/[-_]/)[0];
  return SUPPORTED_LOCALES.includes(base) ? base : null;
}

function detectLocale(req) {
  const defaultLocale = config.get('i18n.defaultLocale');

  // 1. ?lang query parameter
  if (req.query && typeof req.query.lang === 'string') {
    const fromQuery = resolveSupportedLocale(req.query.lang);
    return { locale: fromQuery || defaultLocale, persistCookie: Boolean(fromQuery) };
  }

  // 2. Cookie de idioma (conserva la elección al navegar en las vistas)
  if (req.cookies && typeof req.cookies.lang === 'string') {
    const fromCookie = resolveSupportedLocale(req.cookies.lang);
    if (fromCookie) {
      return { locale: fromCookie, persistCookie: false };
    }
  }

  // 3. Header Accept-Language
  if (req.headers && typeof req.headers['accept-language'] === 'string') {
    const fromHeader = resolveSupportedLocale(req.headers['accept-language']);
    if (fromHeader) {
      return { locale: fromHeader, persistCookie: false };
    }
  }

  // 4. Idioma por defecto
  return { locale: defaultLocale, persistCookie: false };
}

function buildLangUrl(req, targetLang) {
  const rawPath = `${req.baseUrl || ''}${req.path || '/'}`;
  const basePath = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
  const params = new URLSearchParams();
  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      if (k !== 'lang' && v !== undefined && v !== null && v !== '') {
        params.set(k, String(v));
      }
    }
  }
  params.set('lang', targetLang);
  return `${basePath}?${params.toString()}`;
}

function i18nMiddleware(req, res, next) {
  return i18n.init(req, res, () => {
    const { locale, persistCookie } = detectLocale(req);
    req.setLocale(locale);

    if (persistCookie && res && typeof res.cookie === 'function') {
      res.cookie('lang', locale, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });
    }

    const intlLocale = locale === 'es' ? 'es-MX' : 'en-US';
    const currencyFormatter = new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: 'MXN',
    });
    const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    if (res && res.locals) {
      res.locals.locale = locale;
      res.locals.__ = (...args) => (req.__ ? req.__(...args) : i18n.__(...args));
      res.locals.getLocale = () => locale;
      res.locals.formatCurrency = (amount) => currencyFormatter.format(Number(amount || 0));
      res.locals.formatDate = (value) => {
        if (!value) return '—';
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? '—' : dateFormatter.format(d);
      };
      res.locals.langUrl = (targetLang) => buildLangUrl(req, targetLang);
    }

    return next();
  });
}

module.exports = { i18n, i18nMiddleware, SUPPORTED_LOCALES };
