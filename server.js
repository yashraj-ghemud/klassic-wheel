import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer();

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const MIN_SECONDS = 3;
const MAX_PER_HOUR = 5;
const ALLOWED_TOPICS = new Set([
  'Product / quotation',
  'New development',
  'Supplier / vendor',
  'Careers',
  'Other',
]);

// In-memory stores (AI Studio filesystem is ephemeral)
const rateBuckets = new Map();
const enquiryLog = [];

app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const sanitizeField = (val, maxLen) => {
  if (typeof val !== 'string') return '';
  return val.replace(/\0/g, '').trim().slice(0, maxLen);
};

const oneLine = (str) => str.replace(/[\r\n\t]+/g, ' ').trim();

const handleEnquiry = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body || {};

  // Honeypot: pretend success so bots learn nothing
  if (sanitizeField(body.website, 200) !== '') {
    return res.status(200).json({
      ok: true,
      message: 'Thank you — your enquiry has reached our team.',
    });
  }

  // Timing check
  const t = Number.parseInt(body.t, 10) || 0;
  const ageSec = Math.floor(Date.now() / 1000) - Math.floor(t / 1000);
  if (t <= 0 || ageSec < MIN_SECONDS || ageSec > 86400) {
    return res.status(400).json({
      ok: false,
      message: 'Please reload the page and try again.',
    });
  }

  const rawTopic = oneLine(sanitizeField(body.topic, 40));
  const data = {
    name: oneLine(sanitizeField(body.name, 100)),
    company: oneLine(sanitizeField(body.company, 120)),
    email: oneLine(sanitizeField(body.email, 160)),
    phone: oneLine(sanitizeField(body.phone, 20)),
    topic: ALLOWED_TOPICS.has(rawTopic) ? rawTopic : 'Other',
    part: oneLine(sanitizeField(body.part, 40)),
    message: sanitizeField(body.message, 4000),
  };

  const errors = {};
  if (data.name.length < 2) {
    errors.name = 'Please enter your name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    errors.email = 'Please enter a valid email.';
  }
  if (
    !/^[0-9+\-\s()]{7,20}$/.test(data.phone) ||
    data.phone.replace(/\D/g, '').length < 7
  ) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (data.message.length < 5) {
    errors.message = 'Please tell us a little about what you need.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(422).json({
      ok: false,
      message: 'Please check the highlighted fields.',
      errors,
    });
  }

  // Per-IP rate limiting (hashed)
  const ipHash = crypto
    .createHash('sha256')
    .update(`${req.ip || ''}|kw`)
    .digest('hex');
  const nowSec = Math.floor(Date.now() / 1000);
  const recent = (rateBuckets.get(ipHash) || []).filter(
    (ts) => ts > nowSec - 3600,
  );
  if (recent.length >= MAX_PER_HOUR) {
    rateBuckets.set(ipHash, recent);
    return res.status(429).json({
      ok: false,
      message:
        'Too many enquiries from this connection. Please call +91 80805 29594.',
    });
  }
  recent.push(nowSec);
  rateBuckets.set(ipHash, recent);

  enquiryLog.push({
    received: new Date().toISOString(),
    ...data,
  });

  return res.status(200).json({
    ok: true,
    message:
      'Thank you — your enquiry has been recorded and our team will contact you.',
  });
};

app.post(
  ['/api/enquiry.php', '/api/enquiry'],
  upload.none(),
  express.urlencoded({ extended: false }),
  express.json(),
  handleEnquiry,
);

app.all(['/api/enquiry.php', '/api/enquiry'], (_req, res) => {
  res.setHeader('Allow', 'POST');
  res.status(405).json({ ok: false, message: 'Method not allowed.' });
});

// Block access to private source, server, and config files
const BLOCKED_PREFIXES = [
  '/_src',
  '/api',
  '/scripts',
  '/node_modules',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/wrangler.jsonc',
  '/README.md',
];

app.use((req, res, next) => {
  const reqPath = req.path;
  if (
    BLOCKED_PREFIXES.some(
      (prefix) => reqPath === prefix || reqPath.startsWith(`${prefix}/`),
    ) ||
    reqPath.endsWith('.py') ||
    reqPath.endsWith('.php')
  ) {
    return res.status(404).send('Not found');
  }
  next();
});

app.use(
  express.static(__dirname, {
    index: 'index.html',
    dotfiles: 'ignore',
  }),
);

app.listen(PORT, HOST, () => {
  console.log(`Klassic Wheels server running at http://${HOST}:${PORT}`);
});
