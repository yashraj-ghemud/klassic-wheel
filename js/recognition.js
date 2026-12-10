import { AWARDS, CLIENTS } from './data.js';
import { observe } from './main.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

$('#aw-grid').innerHTML = AWARDS.map((a, i) => `<article class="award" data-cat="${a.cat}"${a.img ? ` data-lightbox="${a.img}" data-caption="${esc(a.t)} — ${esc(a.from)}${a.y ? ', ' + esc(a.y) : ''}" tabindex="0" role="button"` : ''} data-reveal style="--d:${(i % 3) * 80}ms">
  ${a.img ? `<div class="ph"><img decoding="async" src="${a.img}" alt="${esc(a.t)} from ${esc(a.from)}" loading="lazy"></div>` : ''}
  <div class="body">${a.y ? `<span class="yr">${esc(a.y)}</span>` : ''}<h4>${esc(a.t)}</h4><span class="from">${esc(a.from)}</span><p>${esc(a.d)}</p></div>
</article>`).join('');
$$('#aw-grid [data-reveal]').forEach(observe);

const count = $('#aw-count');
function filter(cat) {
  let n = 0;
  $$('#aw-grid .award').forEach((el) => {
    const show = cat === 'all' || el.dataset.cat === cat;
    el.classList.toggle('hide', !show);
    if (show) { n++; el.classList.add('in'); }
  });
  count.textContent = `${n} award${n === 1 ? '' : 's'}`;
}
$('#aw-filter').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('#aw-filter button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  filter(b.dataset.cat);
});
filter('all');
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches?.('.award[data-lightbox]')) e.target.click();
});

$('#logos').innerHTML = CLIENTS.map((c, i) => `<div class="logo-tile" data-reveal style="--d:${(i % 4) * 60}ms"><img decoding="async" src="${c.img}" alt="${esc(c.n)}" loading="lazy"></div>`).join('');
$$('#logos [data-reveal]').forEach(observe);
