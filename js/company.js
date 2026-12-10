import { JOURNEY, LEADERS } from './data.js';
import { observe } from './main.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const tl = $('#timeline');
tl.insertAdjacentHTML('beforeend', JOURNEY.map((j) => `<div class="tl-item">
  <span class="yr">${j.y}</span><span class="dot"></span>
  <div><h4>${esc(j.t)}</h4><p>${esc(j.d)}</p></div>
</div>`).join(''));
tl.querySelectorAll('.tl-item').forEach(observe);

const initials = (n) => n.replace(/^K\.\s*/, 'K ').split(/\s+/).map((w) => w[0]).join('').slice(0, 2);
$('#leaders').innerHTML = LEADERS.map((l, i) => `<article class="leader" data-reveal style="--d:${i * 60}ms">
  <div class="mono-ring" aria-hidden="true">${initials(l.name)}</div>
  <div><h4>${esc(l.name)}</h4><div class="role">${esc(l.role)}</div>${l.q ? `<div class="q">${esc(l.q)}</div>` : ''}</div>
</article>`).join('');
document.querySelectorAll('#leaders [data-reveal]').forEach(observe);

// timeline fill is driven by main.js; re-run it once items exist
dispatchEvent(new Event('scroll'));
