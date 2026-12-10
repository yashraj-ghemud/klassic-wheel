// Assemble static HTML pages: _src/pages/*.html + _src/partials/*.html -> root *.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '_src');
const PARTIALS_DIR = path.join(SRC, 'partials');
const PAGES_DIR = path.join(SRC, 'pages');

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const V = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}`;

const parts = {};
for (const file of fs.readdirSync(PARTIALS_DIR)) {
  if (!file.endsWith('.html')) continue;
  parts[path.basename(file, '.html')] = fs.readFileSync(path.join(PARTIALS_DIR, file), 'utf8');
}

for (const file of fs.readdirSync(PAGES_DIR).sort()) {
  if (!file.endsWith('.html')) continue;
  const stem = path.basename(file, '.html');
  const raw = fs.readFileSync(path.join(PAGES_DIR, file), 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  const meta = m ? JSON.parse(m[1]) : {};
  const body = m ? raw.slice(m[0].length) : raw;

  if (!('page' in meta)) meta.page = stem;
  if (!('canonical' in meta)) meta.canonical = stem === 'index' ? '' : file;
  if (!('scripts' in meta)) meta.scripts = '<script type="module" src="js/main.js"></script>';

  let html = parts.head + parts.header + body + parts.footer;
  for (const [k, v] of Object.entries(meta)) {
    html = html.replaceAll(`{{${k}}}`, String(v));
  }
  html = html.replaceAll('{{v}}', V);

  const unfilled = html.match(/\{\{\w+\}\}/g);
  if (unfilled) {
    console.error(`${file}: unfilled placeholders`, [...new Set(unfilled)]);
    process.exit(1);
  }
  fs.writeFileSync(path.join(ROOT, file), html, 'utf8');
  console.log('built', file);
}
