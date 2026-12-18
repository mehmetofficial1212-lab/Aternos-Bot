require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const { enqueueBotTask } = require('./bot-worker');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8kb' }));

const PORT = Number(process.env.PORT || 3000);
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || '';
const SITE_ORIGIN = process.env.SITE_ORIGIN || '';

if (SITE_ORIGIN) {
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (!origin || origin === SITE_ORIGIN) {
      if (origin) res.setHeader('Access-Control-Allow-Origin', SITE_ORIGIN);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
      return next();
    }
    return res.status(403).json({ error: 'Origin not allowed' });
  });
}

const reportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Çok fazla rapor gönderdin. Biraz sonra tekrar dene.' }
});

function validPlayerName(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(value);
}
function cleanText(value, max = 100) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
function requireAdmin(req, res, next) {
  if (!ADMIN_API_KEY || req.get('x-admin-key') !== ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'AternosSMP bot backend' });
});

// Public report endpoint. Add CAPTCHA/Turnstile before production use.
app.post('/api/report', reportLimiter, async (req, res) => {
  const reporter = cleanText(req.body?.reporter, 16);
  const target = cleanText(req.body?.reported, 16);
  const type = cleanText(req.body?.type, 35);
  const reason = cleanText(req.body?.reason, 110);

  if (!validPlayerName(reporter) || !validPlayerName(target) || !type || !reason) {
    return res.status(400).json({ error: 'Form bilgileri geçersiz.' });
  }
  if (reporter.toLowerCase() === target.toLowerCase()) {
    return res.status(400).json({ error: 'Kendini raporlayamazsın.' });
  }

  try {
    await enqueueBotTask({
      bot: 'report',
      target,
      reason: `${type}: ${reason}`.slice(0, 120)
    });
    return res.json({ ok: true, message: 'Rapor sunucuya iletildi.' });
  } catch (err) {
    console.error('Report bot error:', err.message);
    return res.status(503).json({ error: 'Rapor şu anda gönderilemedi. Daha sonra tekrar dene.' });
  }
});

// Call this ONLY from a trusted payment-provider webhook after server-side
// signature verification and confirmed paid status. Never from browser JS.
app.post('/api/admin/market-notification', requireAdmin, async (req, res) => {
  const paid = req.body?.paid === true;
  const username = cleanText(req.body?.username, 16);
  const product = cleanText(req.body?.product, 40);
  const allowedProducts = new Set([
    'ELITE', 'AVİP+', 'PREMIUM',
    '100 Kristal', '200 Kristal', '300 Kristal', '400 Kristal', '500 Kristal'
  ]);

  if (!paid) return res.status(400).json({ error: 'Payment is not confirmed.' });
  if (!validPlayerName(username) || !allowedProducts.has(product)) {
    return res.status(400).json({ error: 'Invalid order details.' });
  }

  try {
    await enqueueBotTask({ bot: 'market', product, username });
    return res.json({ ok: true, message: 'Market bildirimi sunucuya gönderildi.' });
  } catch (err) {
    console.error('Market bot error:', err.message);
    return res.status(503).json({ error: 'Market bildirimi gönderilemedi.' });
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: 'Geçersiz istek.' });
});

app.listen(PORT, () => {
  console.log(`AternosSMP backend listening on port ${PORT}`);
  if (!ADMIN_API_KEY) console.warn('UYARI: ADMIN_API_KEY ayarlanmamış. Market endpointi kullanılamaz.');
});
