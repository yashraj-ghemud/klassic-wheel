import { PRODUCTS, SEGMENTS } from './data.js';
import { isPhone } from './main.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dash = (v) => (v === '' || v == null ? '—' : v);

/* ---------- technical drawing from the spec ---------- */
export function blueprint(p) {
  const D = p.dia * 25.4;
  const R = D / 2;
  const flange = Math.min(Math.max(0.07 * D, 13), 24);
  const split = /split/i.test(p.type);
  const well = split ? 0 : Math.min(Math.max(0.072 * D, 12), 24);
  const outer = R + flange;
  const k = 86 / outer;
  const c = 100;
  const pcd = +p.pcd || 100;
  const hole = +p.hole || 10;
  const n = +p.holes || 4;
  let bore = +p.bore || 0;
  if (!bore || bore / 2 > pcd / 2 - hole) bore = Math.max(40, pcd - hole * 3.2);
  const discR = R - well;
  let s = `<svg class="bp-svg" viewBox="0 0 200 200" aria-hidden="true">`;
  s += `<line class="x" x1="6" y1="${c}" x2="194" y2="${c}"/><line class="x" x1="${c}" y1="6" x2="${c}" y2="194"/>`;
  s += `<circle class="o" cx="${c}" cy="${c}" r="${outer * k}"/>`;
  s += `<circle class="t" cx="${c}" cy="${c}" r="${(outer - 3) * k}"/>`;
  s += `<circle class="t" cx="${c}" cy="${c}" r="${R * k}"/>`;
  if (!split) s += `<circle class="t" cx="${c}" cy="${c}" r="${discR * k}" stroke-dasharray="3 3"/>`;
  s += `<circle class="c" cx="${c}" cy="${c}" r="${(pcd / 2) * k}"/>`;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    s += `<circle class="h" cx="${(c + Math.cos(a) * (pcd / 2) * k).toFixed(2)}" cy="${(c + Math.sin(a) * (pcd / 2) * k).toFixed(2)}" r="${((hole / 2) * k).toFixed(2)}"/>`;
  }
  s += `<circle class="o" cx="${c}" cy="${c}" r="${(bore / 2) * k}"/>`;
  const la = Math.PI * 0.25;
  const px = c + Math.cos(la) * (pcd / 2) * k, py = c + Math.sin(la) * (pcd / 2) * k;
  s += `<path class="dim" d="M${px.toFixed(1)} ${py.toFixed(1)} L${(px + 26).toFixed(1)} ${(py + 26).toFixed(1)} h18"/>`;
  s += `<text x="${(px + 28).toFixed(1)}" y="${(py + 23).toFixed(1)}">PCD ${p.pcd}</text>`;
  s += `<text x="8" y="16">${p.dia}" × ${p.width}"</text>`;
  s += `<text x="8" y="194">${n}×Ø${p.hole}</text>`;
  if (p.bore) s += `<text x="192" y="16" text-anchor="end">Ø${p.bore}</text>`;
  s += `</svg>`;
  return s;
}

/* ---------- phone: the card passing the middle of the screen turns into its drawing ---------- */
const mid = new IntersectionObserver((entries) => {
  entries.forEach((e) => e.target.classList.toggle('bp', e.isIntersecting && isPhone.matches));
}, { rootMargin: '-42% 0px -42% 0px' });
function watchCards() {
  mid.disconnect();
  document.querySelectorAll('#grid .p-card:not(.noimg)').forEach((c) => mid.observe(c));
}

/* ---------- state ---------- */
const params = new URLSearchParams(location.search);
const state = {
  seg: SEGMENTS.some((s) => s.id === params.get('seg')) ? params.get('seg') : 'all',
  size: 'all',
  q: params.get('q') || '',
  view: 'grid',
};

const segOpts = [{ id: 'all', label: 'All' }, ...SEGMENTS.map((s) => ({ id: s.id, label: s.label }))];
const sizes = ['all', ...[...new Set(PRODUCTS.map((p) => p.dia))].sort((a, b) => a - b)];

function chips(el, opts, key, fmt) {
  el.innerHTML = opts.map((o) => {
    const id = typeof o === 'object' ? o.id : o;
    const label = typeof o === 'object' ? o.label : fmt(o);
    const count = PRODUCTS.filter((p) => id === 'all' || (key === 'seg' ? p.segment === id : p.dia === id)).length;
    return `<button class="chip" data-v="${id}" aria-pressed="${String(state[key]) === String(id)}">${esc(label)} <span class="count">${count}</span></button>`;
  }).join('');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state[key] = b.dataset.v === 'all' ? 'all' : (key === 'size' ? +b.dataset.v : b.dataset.v);
    $$('button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
    render();
  });
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  return PRODUCTS.filter((p) =>
    (state.seg === 'all' || p.segment === state.seg) &&
    (state.size === 'all' || p.dia === state.size) &&
    (!q || `${p.code} ${p.fittedOn} ${p.segmentLabel} ${p.type}`.toLowerCase().includes(q)));
}

function card(p, i) {
  const img = p.image ? `<img decoding="async" src="${p.image}" alt="${esc(p.code)} rim" loading="lazy">` : '';
  return `<button class="p-card${p.image ? '' : ' noimg'}" data-code="${p.code}" style="--i:${i}" aria-label="${esc(p.code)}, ${esc(p.fittedOn)} — open in 3D studio">
    <div class="top"><span class="code">${p.code}</span><span class="tag${/split/i.test(p.type) ? ' split' : ''}">${esc(p.type)}</span></div>
    <div class="vis">${img}${blueprint(p)}</div>
    <h4>${esc(p.fittedOn)}</h4>
    <span class="mini">${p.dia}×${p.width} · ${p.holes}×Ø${p.hole}${p.pcd ? ' · PCD ' + p.pcd : ''}</span>
    <div class="specs">
      <div><b>Rim</b><span>${p.dia}×${p.width}</span></div>
      <div><b>PCD</b><span>${dash(p.pcd)}</span></div>
      <div><b>Bolts</b><span>${p.holes}×${p.hole}</span></div>
    </div>
    <span class="inspect-cue"><span>Inspect in 3D</span><span>→</span></span>
  </button>`;
}

function row(p) {
  return `<tr data-code="${p.code}" tabindex="0">
    <td>${p.code}</td><td>${esc(p.fittedOn)}</td><td>${esc(p.segmentLabel)}</td><td>${esc(p.type)}</td>
    <td>${p.dia} × ${p.width}</td><td>${dash(p.bore)}</td><td>${dash(p.pcd)}</td><td>${dash(p.hole)}</td><td>${p.holes}</td><td>${dash(p.offset)}</td>
    <td>${p.image ? `<img decoding="async" src="${p.image}" alt="" loading="lazy">` : ''}</td></tr>`;
}

function render() {
  const list = filtered();
  $('#grid').innerHTML = list.map(card).join('');
  watchCards();
  $('#table tbody').innerHTML = list.map(row).join('');
  $('#count').textContent = `${list.length} of ${PRODUCTS.length} rims`;
  $('#empty').hidden = list.length > 0;
  $('#grid').hidden = state.view !== 'grid' || !list.length;
  $('#table').hidden = state.view !== 'table' || !list.length;
  const u = new URL(location.href);
  state.seg === 'all' ? u.searchParams.delete('seg') : u.searchParams.set('seg', state.seg);
  state.q ? u.searchParams.set('q', state.q) : u.searchParams.delete('q');
  history.replaceState(null, '', u);
}

chips($('#f-seg'), segOpts, 'seg');
chips($('#f-size'), sizes, 'size', (v) => (v === 'all' ? 'Any size' : `${v}″`));
const qi = $('#f-q');
qi.value = state.q;
qi.addEventListener('input', () => { state.q = qi.value; render(); });
$$('.view-toggle button').forEach((b) => b.addEventListener('click', () => {
  state.view = b.dataset.view;
  $$('.view-toggle button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  render();
}));
render();

/* ---------- vehicles ---------- */
const seen = new Set();
$('#fitted').innerHTML = PRODUCTS.filter((p) => p.vehicle && !seen.has(p.vehicle) && seen.add(p.vehicle))
  .map((p) => `<a href="#" data-code="${p.code}"><img decoding="async" src="${p.vehicle}" alt="${esc(p.fittedOn)}" loading="lazy"><span>${esc(p.fittedOn)}</span><small>${p.code} · ${p.dia}″ rim</small></a>`).join('');

/* ---------- drawer with Full 3D Engineering Studio ---------- */
const drawer = $('#drawer');
let stage = null;
let dockBound = null;
let lastFocus = null;

async function ensureStage() {
  if (stage !== null) return stage;
  const { supportsWebGL, RimStage, bindStudioDock } = await import('./rim3d.js');
  if (!supportsWebGL()) {
    stage = false;
    $('#d-canvas').replaceWith(Object.assign(document.createElement('div'), { className: 'viewer-badge', textContent: '3D view needs WebGL' }));
    return stage;
  }
  try {
    stage = new RimStage($('#d-canvas'), { interactive: true, autoSpin: 0.34, tilt: 0.44, distance: 4.4 });
    dockBound = bindStudioDock($('#drawer-studio-dock'), stage);
  } catch {
    stage = false;
    $('#d-canvas').replaceWith(Object.assign(document.createElement('div'), { className: 'viewer-badge', textContent: '3D view needs WebGL' }));
  }
  return stage;
}

async function open(code) {
  const p = PRODUCTS.find((x) => x.code === code);
  if (!p) return;
  lastFocus = document.activeElement;
  $('#d-seg').textContent = `${p.code} · ${p.segmentLabel}`;
  $('#d-title').textContent = p.fittedOn;
  $('#d-fit').textContent = `${p.type} steel rim, ${p.dia} × ${p.width} inch.`;
  const items = [
    ['Rim diameter', `${p.dia} in`],
    ['Rim width', `${p.width} in`],
    ['Centre bore', p.bore ? `Ø ${p.bore}` : '—'],
    ['Bolt PCD', dash(p.pcd)],
    ['Bolt hole', `Ø ${p.hole}`],
    ['No. of bolts', p.holes],
    ['Offset', dash(p.offset)],
    ['Type', p.type],
  ];
  $('#d-dl').innerHTML = items.map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`).join('');
  $('#d-photos').innerHTML = [p.image, p.vehicle].filter(Boolean).map((src) => `<button data-lightbox="${src}" data-caption="${esc(p.code)} · ${esc(p.fittedOn)}" style="border:0;padding:0;background:none"><img decoding="async" src="${src}" alt=""></button>`).join('');
  $('#d-enquire').href = `contact.html?part=${encodeURIComponent(p.code)}#enquiry`;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  document.documentElement.style.overflow = 'hidden';
  $('.close', drawer).focus();

  const s = await ensureStage();
  if (s) {
    s.resetStudio({ keepFinish: true });
    s.resize();
    await s.setSpec(p, { animate: !!s.current, finish: p.finish || 'silver' });
    dockBound?.sync();
  }
}

function close() {
  $('.panel', drawer).style.transform = '';
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  document.documentElement.style.overflow = '';
  lastFocus?.focus?.();
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-code]');
  if (t && !e.target.closest('.drawer')) { e.preventDefault(); open(t.dataset.code); }
});
$('#table').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset.code) open(e.target.dataset.code);
});
drawer.addEventListener('click', (e) => { if (e.target.classList.contains('scrim') || e.target.closest('.close')) close(); });
addEventListener('keydown', (e) => {
  if (!drawer.classList.contains('open')) return;
  if (e.key === 'Escape' && !document.querySelector('.lightbox.open')) close();
  if (e.key === 'Tab') {
    const f = $$('button, a[href], input, [tabindex="0"]', $('.panel', drawer)).filter((x) => x.offsetParent);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});

/* phone: pull the sheet down by its handle (or scrolled-to-top info pane) to close */
{
  const panel = $('.panel', drawer);
  const zones = [$('.grab', drawer), $('.info', drawer)].filter(Boolean);
  let y0 = null, dy = 0;
  zones.forEach((z) => {
    z.addEventListener('touchstart', (e) => {
      if (!isPhone.matches) return;
      if (z.classList.contains('info') && z.scrollTop > 0) return;
      y0 = e.touches[0].clientY; dy = 0;
      panel.style.transition = 'none';
    }, { passive: true });
    z.addEventListener('touchmove', (e) => {
      if (y0 === null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      panel.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    z.addEventListener('touchend', () => {
      if (y0 === null) return;
      y0 = null;
      panel.style.transition = '';
      if (dy > 110) close(); else panel.style.transform = '';
    });
  });
}
