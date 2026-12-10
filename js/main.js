// Shared behaviour for every page, including Dual-Theme Studio switching.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- dual-theme studio controller (Light Industrial <-> Dark Foundry) ---------- */
const THEME_KEY = 'kw-theme';
const metaTheme = $('#meta-theme-color') || $('meta[name="theme-color"]');

export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncThemeControls(theme) {
  $$('[data-theme-set]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeSet === theme));
  });
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#0e1114' : '#f4f1eb');
  }
}

export function setTheme(mode, { persist = true } = {}) {
  const theme = mode === 'dark' ? 'dark' : 'light';
  if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  if (persist) {
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }
  syncThemeControls(theme);
  document.dispatchEvent(new CustomEvent('theme:change', { detail: { theme } }));
}

syncThemeControls(getTheme());

document.addEventListener('click', (e) => {
  const themeBtn = e.target.closest('[data-theme-set]');
  if (themeBtn) {
    setTheme(themeBtn.dataset.themeSet);
    return;
  }
  const replayBtn = e.target.closest('[data-replay-intro]');
  if (replayBtn) {
    e.preventDefault();
    try { sessionStorage.removeItem('kw-intro'); } catch {}
    location.href = `index.html?intro=${Date.now()}`;
  }
});

/* ---------- nav state ---------- */
const page = document.body.dataset.page;
$$('[data-nav]').forEach((a) => {
  if (a.dataset.nav === page || (page === 'recognition' && a.dataset.nav === 'company' && a.closest('.dock'))) {
    a.setAttribute('aria-current', 'page');
  }
});
export const isPhone = matchMedia('(max-width: 760px)');
$$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---------- header + progress ---------- */
const header = $('.site-header');
const progress = $('.progress');
let lastY = scrollY;
let maxScroll = 0;
const measure = () => { maxScroll = document.documentElement.scrollHeight - innerHeight; };
new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
measure();

/* every scroll-driven effect runs once per frame, after the browser has scrolled */
const scrollFns = new Set();
export function onScrollFrame(fn) { scrollFns.add(fn); fn(); }
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; scrollFns.forEach((f) => f()); });
}, { passive: true });

function onScroll() {
  const y = scrollY;
  const max = maxScroll;
  if (progress) progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
  if (header) {
    header.classList.toggle('scrolled', y > 12);
    const menuOpen = document.body.classList.contains('menu-open');
    header.classList.toggle('hide', !menuOpen && y > 500 && y > lastY + 4);
    if (y < lastY - 4 || y < 500) header.classList.remove('hide');
  }
  lastY = y;
}
onScrollFrame(onScroll);

/* ---------- mobile sheet ---------- */
const menuBtn = $('.menu-btn');
const sheet = $('#sheet');
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menuBtn?.setAttribute('aria-expanded', open);
  menuBtn?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  sheet?.setAttribute('aria-hidden', !open);
  document.documentElement.style.overflow = open ? 'hidden' : '';
}
menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
sheet?.addEventListener('click', (e) => {
  if (e.target.closest('nav a')) setMenu(false);
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
});

/* ---------- split headings into words ---------- */
$$('[data-split]').forEach((el) => {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const s = document.createElement('span');
          s.style.setProperty('--i', i++);
          s.textContent = part;
          w.append(s);
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
  el.classList.add('split');
});

/* ---------- reveal on enter ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.dispatchEvent(new CustomEvent('reveal'));
    io.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
export function observe(el) { io.observe(el); }
$$('[data-reveal], [data-split], [data-odo], .tl-item').forEach(observe);

/* ---------- odometer numbers: <span data-odo="12"> ---------- */
$$('[data-odo]').forEach((el) => {
  const target = String(el.dataset.odo);
  el.textContent = '';
  el.classList.add('odo');
  el.setAttribute('aria-label', target);
  [...target].forEach((ch, i) => {
    if (!/\d/.test(ch)) { const s = document.createElement('span'); s.textContent = ch; el.append(s); return; }
    const col = document.createElement('span');
    col.className = 'col';
    col.style.setProperty('--i', i);
    col.setAttribute('aria-hidden', 'true');
    const seq = [];
    for (let k = 0; k < 20; k++) seq.push(k % 10);
    for (let k = 0; k <= +ch; k++) seq.push(k);
    seq.forEach((d) => { const s = document.createElement('span'); s.textContent = d; col.append(s); });
    el.append(col);
  });
  el.addEventListener('reveal', () => {
    $$('.col', el).forEach((col) => {
      const n = col.children.length - 1;
      col.style.transform = `translateY(-${n}em)`;
    });
  });
});

/* ---------- parallax (re-queried so page scripts can add elements later) ---------- */
const onScreen = new Set();
const pio = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target))), { rootMargin: '120px 0px' });
const seenPx = new WeakSet();
export function watchParallax() {
  $$('[data-parallax]').forEach((el) => { if (!seenPx.has(el)) { seenPx.add(el); pio.observe(el.parentElement); el.parentElement._px = el; } });
}
if (!reduced) {
  watchParallax();
  onScrollFrame(() => {
    if (isPhone.matches) return;
    const rects = [...onScreen].map((box) => [box._px, box.getBoundingClientRect()]);
    rects.forEach(([el, r]) => {
      const k = parseFloat(el.dataset.parallax) || 0.12;
      const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      el.style.transform = `translate3d(0, ${(-c * k * 100).toFixed(2)}%, 0)`;
    });
  });
}

/* ---------- lightbox ---------- */
const lb = $('.lightbox');
export function openLightbox(src, cap = '') {
  if (!lb) return;
  const img = $('img', lb);
  img.src = src;
  img.alt = cap;
  $('.cap', lb).textContent = cap;
  lb.classList.add('open');
  $('.close', lb).focus();
}
function closeLightbox() { lb?.classList.remove('open'); }
lb?.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('.close')) closeLightbox(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-lightbox]');
  if (!t) return;
  e.preventDefault();
  openLightbox(t.dataset.lightbox, t.dataset.caption || '');
});

/* ---------- sub-navigation highlighting ---------- */
const sub = $('.subnav');
if (sub) {
  const links = $$('a', sub);
  const targets = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const so = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  targets.forEach((t) => so.observe(t));
}

/* ---------- timeline fill ---------- */
const tl = $('.timeline');
if (tl) {
  const fill = $('.fill', tl);
  const upd = () => {
    const r = tl.getBoundingClientRect();
    const p = Math.min(Math.max((innerHeight * 0.6 - r.top) / r.height, 0), 1);
    fill.style.height = `calc(${(p * 100).toFixed(2)}% - 60px * ${p.toFixed(3)})`;
  };
  onScrollFrame(upd);
}

/* ---------- smooth wheel scrolling on mouse/trackpad devices ---------- */
const html = document.documentElement;
if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let target = scrollY, cur = scrollY, running = false, last = 0;
  const scrollable = (n) => {
    for (; n && n !== document.body && n !== html; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return true;
    }
    return false;
  };
  const step = (now) => {
    const dt = Math.min(now - last, 50) || 16.7;
    last = now;
    cur += (target - cur) * (1 - Math.pow(1 - 0.11, dt / 16.7));
    if (Math.abs(target - cur) < 0.4) { cur = target; running = false; }
    scrollTo(0, cur);
    if (running) requestAnimationFrame(step);
  };
  const go = (y) => {
    if (!running) { cur = scrollY; last = performance.now(); }
    target = Math.max(0, Math.min(y, maxScroll));
    if (!running) { running = true; requestAnimationFrame(step); }
  };
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (html.style.overflow === 'hidden' || scrollable(e.target)) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    go((running ? target : scrollY) + d);
  }, { passive: false });
  addEventListener('scroll', () => { if (!running) target = cur = scrollY; }, { passive: true });
  ['keydown', 'pointerdown'].forEach((t) => addEventListener(t, () => { running = false; target = cur = scrollY; }, { passive: true }));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    const off = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
    go(el.getBoundingClientRect().top + scrollY - off);
    history.replaceState(null, '', a.getAttribute('href'));
  });
}
