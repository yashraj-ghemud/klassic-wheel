import { PRODUCTS, HERO_RIMS, SEGMENTS, PROCESS, TESTING, AWARDS, CLIENTS } from './data.js';
import { observe, isPhone, onScrollFrame } from './main.js';
import { network } from './net.js';

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- hero: live 3D engineering studio with spec callouts & phone gyro ---------------- */
async function hero() {
  const canvas = $('#hero-rim');
  if (!canvas) return;
  const stage = canvas.parentElement;
  const dots = $('.hero-meta .dots');
  const now = $('.hero-meta .now');
  const specs = HERO_RIMS.map((c) => PRODUCTS.find((p) => p.code === c)).filter(Boolean);
  const DUR = 7200;

  const { supportsWebGL, RimStage, bindStudioDock } = await import('./rim3d.js');
  let rim = null;
  try {
    if (supportsWebGL()) {
      rim = new RimStage(canvas, { interactive: true, tilt: 0.38, autoSpin: 0.28 });
    }
  } catch {
    rim = null;
  }

  if (!rim) {
    const img = document.createElement('img');
    img.src = 'assets/img/Product_1.jpg';
    img.alt = 'Klassic steel wheel rims';
    img.className = 'hero-fallback';
    canvas.replaceWith(img);
    $('.annot', stage)?.remove();
    $('#hero-studio-dock')?.remove();
    return;
  }

  const annot = $('.annot', stage);
  const svg = $('svg', annot);
  const defs = [
    { poi: 'bolt', ax: 0.0, ay: 0.12, side: 'r' },
    { poi: 'flange', ax: 0.83, ay: 0.08, side: 'l' },
    { poi: 'bore', ax: 0.0, ay: 0.78, side: 'r' },
    { poi: 'plate', ax: 0.8, ay: 0.86, side: 'l' },
  ];
  const parts = defs.map((d) => {
    const lbl = document.createElement('div');
    lbl.className = 'lbl';
    annot.append(lbl);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', 3.5);
    svg.append(line, dot);
    return { ...d, lbl, line, dot };
  });

  const fmt = (v) => (v === '' || v == null ? '—' : v);
  function label(spec) {
    const holes = `${spec.holes} × Ø${spec.hole}`;
    parts[0].lbl.innerHTML = `<b>Bolt pattern</b>${holes} · PCD ${fmt(spec.pcd)}`;
    parts[1].lbl.innerHTML = `<b>Rim</b>${spec.dia} × ${spec.width} in · ${esc(spec.type)}`;
    parts[2].lbl.innerHTML = `<b>Centre bore</b>${spec.bore ? 'Ø' + spec.bore + ' mm' : 'Per drawing'}`;
    parts[3].lbl.innerHTML = `<b>Offset</b>${spec.offset !== '' ? spec.offset + ' mm' : 'Split, 0 mm'}`;
    requestAnimationFrame(sizeLabels);
    now.innerHTML = `${esc(spec.code)} · ${esc(spec.fittedOn)}`;
    const strip = $('.hero-specs');
    if (strip) {
      const v = {
        rim: `${spec.dia}×${spec.width}`,
        bolts: `${spec.holes}×Ø${spec.hole}`,
        pcd: fmt(spec.pcd),
        bore: spec.bore ? 'Ø' + spec.bore : '—',
      };
      strip.querySelectorAll('[data-s]').forEach((el, i) => {
        el.style.setProperty('--i', i);
        el.textContent = v[el.dataset.s];
        el.classList.remove('flip');
        void el.offsetWidth;
        el.classList.add('flip');
      });
    }
  }

  let visible = 0;
  const r = { width: stage.clientWidth, height: stage.clientHeight };
  const sizeLabels = () => parts.forEach((p) => { p.w = p.lbl.offsetWidth; p.h = p.lbl.offsetHeight; });
  new ResizeObserver(() => { r.width = stage.clientWidth; r.height = stage.clientHeight; sizeLabels(); }).observe(stage);

  rim.onFrame = () => {
    if (isPhone.matches) return;
    // Fade callouts smoothly during transitions, drag, explode, or cutaway so 3D view stays clean
    const busy = !!(rim.transition || rim.drag || rim.explode > 0.08 || rim.cutaway);
    const target = busy ? 0 : 1;
    const nv = visible + (target - visible) * (busy ? 0.25 : 0.09);
    if (Math.abs(nv - visible) > 0.001) annot.style.opacity = nv.toFixed(3);
    visible = nv;
    if (visible < 0.02) return;

    parts.forEach((p) => {
      const lw = p.w || 0;
      const lh = p.h || 0;
      let lx = p.ax * r.width;
      const ly = p.ay * r.height;
      if (lx + lw > r.width) lx = r.width - lw;
      p.lbl.style.transform = `translate(${lx}px, ${ly}px)`;
      const ex = p.side === 'r' ? lx + lw : lx;
      const ey = ly + lh / 2;
      const pt = rim.project(p.poi, { x: ex, y: ey });
      if (!pt) return;
      p.line.setAttribute('x1', ex);
      p.line.setAttribute('y1', ey);
      p.line.setAttribute('x2', pt.x);
      p.line.setAttribute('y2', pt.y);
      p.dot.setAttribute('cx', pt.x);
      p.dot.setAttribute('cy', pt.y);
    });
  };

  // Scroll imparts natural rolling momentum to the hero rim
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const dy = scrollY - lastY;
    lastY = scrollY;
    rim.scrollSpin += dy * 0.0038;
  }, { passive: true });

  // Featured rim switcher
  let idx = 0;
  let timer;
  let autoCycle = !reduced;

  function pauseCycle() {
    autoCycle = false;
    clearTimeout(timer);
    buttons.forEach((b) => b.classList.remove('on'));
  }

  const buttons = specs.map((s, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `${s.code} — ${s.fittedOn}`);
    b.style.setProperty('--dur', DUR + 'ms');
    b.addEventListener('click', () => { autoCycle = !reduced; go(i); });
    dots.append(b);
    return b;
  });

  function mark() {
    buttons.forEach((b, i) => {
      b.classList.remove('on');
      b.setAttribute('aria-selected', i === idx);
    });
    if (autoCycle) {
      void dots.offsetWidth;
      buttons[idx].classList.add('on');
    }
  }

  async function go(i, animate = true) {
    clearTimeout(timer);
    idx = (i + specs.length) % specs.length;
    mark();
    const spec = specs[idx];
    const done = rim.setSpec(spec, { animate, finish: spec.finish });
    if (!animate) label(spec);
    else setTimeout(() => label(spec), 500);
    await done;
    if (autoCycle) timer = setTimeout(() => go(idx + 1), DUR);
  }

  // Bind Unified Collapsible 3D Engineering Studio Dock
  bindStudioDock($('#hero-studio-dock'), rim, {
    onInteract: pauseCycle,
    hotkeys: true,
  });

  // Pause cycling when user drags the 3D rim manually
  canvas.addEventListener('pointerdown', pauseCycle);

  go(0, false);

  // Studio side arrows (desktop + phone) & touch swipe gesture
  $('.swipe.prev', stage)?.addEventListener('click', () => {
    rim.scrollSpin -= 0.75;
    go(idx - 1);
  });
  $('.swipe.next', stage)?.addEventListener('click', () => {
    rim.scrollSpin += 0.75;
    go(idx + 1);
  });
  let sx = 0, sy = 0, tracking = false;
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    sx = t.clientX;
    sy = t.clientY;
    tracking = true;
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx;
    const dy = t.clientY - sy;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.5 && !rim.drag) {
      rim.scrollSpin += dx > 0 ? -0.6 : 0.6;
      go(idx + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // Phone: Gyroscope Tilt-to-Inspect
  const gyroBtn = $('#gyro-btn');
  if (gyroBtn) {
    let gyroOn = false;
    const onOrient = (e) => {
      if (!gyroOn) return;
      const gx = (e.gamma || 0) / 35; // left-right tilt
      const gy = ((e.beta || 45) - 45) / 35; // front-back tilt around natural hold angle
      rim.setGyro(gx, gy);
    };
    gyroBtn.addEventListener('click', async () => {
      if (gyroOn) {
        gyroOn = false;
        removeEventListener('deviceorientation', onOrient);
        rim.setGyro(0, 0);
        gyroBtn.setAttribute('aria-pressed', 'false');
        gyroBtn.querySelector('span').textContent = 'Tilt 3D';
        return;
      }
      if (typeof DeviceOrientationEvent === 'undefined') {
        gyroBtn.querySelector('span').textContent = 'No sensor';
        return;
      }
      try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          const res = await DeviceOrientationEvent.requestPermission();
          if (res !== 'granted') return;
        }
        gyroOn = true;
        addEventListener('deviceorientation', onOrient, { passive: true });
        gyroBtn.setAttribute('aria-pressed', 'true');
        gyroBtn.querySelector('span').textContent = 'Tilt On';
        pauseCycle();
      } catch {
        gyroBtn.querySelector('span').textContent = 'Tilt off';
      }
    });
  }
}

/* ---------------- customer marquee ---------------- */
function marquee() {
  const track = $('.marquee-track');
  if (!track) return;
  const html = CLIENTS.map((c) => `<img decoding="async" src="${c.img}" alt="${esc(c.n)}" loading="lazy">`).join('');
  track.innerHTML = html + html.replace(/alt="[^"]*"/g, 'alt="" aria-hidden="true"');
}

/* ---------------- segments ---------------- */
function segments() {
  const el = $('#segs');
  if (!el) return;
  el.innerHTML = SEGMENTS.map((s, i) => {
    const count = PRODUCTS.filter((p) => p.segment === s.id).length;
    return `<a class="seg" href="products.html?seg=${s.id}" data-reveal style="--d:${i * 70}ms">
      <span class="no">0${i + 1}</span>
      <h3>${esc(s.long)}</h3>
      <p>${esc(s.note)}</p>
      <div class="art"><img decoding="async" class="rim" src="${s.rim}" alt="" loading="lazy"><img decoding="async" class="veh" src="${s.vehicle}" alt="" loading="lazy"></div>
      <div class="foot"><span>${count} design${count === 1 ? '' : 's'}</span><span class="arr"><svg width="12" height="12" viewBox="0 0 14 14"><path d="M2 7h10M8 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span></div>
    </a>`;
  }).join('');
  el.querySelectorAll('[data-reveal]').forEach(observe);
}

/* ---------------- process: pinned horizontal roll ---------------- */
function process() {
  const sec = $('#process');
  if (!sec) return;
  const track = $('.roll-track', sec);
  track.innerHTML = PROCESS.map((p, i) => `<article class="step">
      <div class="ph"><img decoding="async" src="${p.img}" alt="${esc(p.k)} at Klassic Wheels" loading="lazy"><span class="n">${String(i + 1).padStart(2, '0')}</span></div>
      <h3>${esc(p.k)}</h3><p>${esc(p.d)}</p>
    </article>`).join('');
  const steps = [...track.querySelectorAll('.step')];
  const wheel = $('.road .wheel', sec);
  const trail = $('.road .trail', sec);
  const road = $('.road', sec);
  const cur = $('.roll-count .cur', sec);
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    if (still.matches) { track.style.transform = ''; return; }
    let p;
    if (isPhone.matches) {
      track.style.transform = '';
      const max = track.scrollWidth - track.clientWidth;
      p = max > 0 ? Math.min(Math.max(track.scrollLeft / max, 0), 1) : 0;
    } else {
      const r = sec.getBoundingClientRect();
      const total = r.height - innerHeight;
      p = Math.min(Math.max(-r.top / total, 0), 1);
      const maxX = track.scrollWidth - innerWidth + Math.max(innerWidth * 0.06, 40);
      track.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px,0,0)`;
    }
    const rw = road.clientWidth - wheel.clientWidth;
    const x = p * rw;
    const radius = wheel.clientWidth / 2;
    wheel.style.transform = `translateX(${x.toFixed(1)}px) rotate(${(x / radius) * (180 / Math.PI)}deg)`;
    trail.style.width = `${(x + radius).toFixed(1)}px`;
    const activeIdx = Math.min(PROCESS.length - 1, Math.round(p * (PROCESS.length - 1)));
    cur.textContent = String(activeIdx + 1).padStart(2, '0');
    steps.forEach((s, i) => s.classList.toggle('is-active', i === activeIdx));
  }
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) update(); }, { rootMargin: '200px 0px' }).observe(sec);
  onScrollFrame(() => { if (near) update(); });
  let tq = false;
  track.addEventListener('scroll', () => { if (tq) return; tq = true; requestAnimationFrame(() => { tq = false; update(); }); }, { passive: true });
  addEventListener('resize', update);
  isPhone.addEventListener('change', update);
  update();
}

/* ---------------- lab lists (numbered engineering spec rows) ---------------- */
function lab() {
  const wheelEl = $('#lab-wheel');
  const paintEl = $('#lab-paint');
  if (wheelEl) wheelEl.innerHTML = TESTING.wheel.map((t, i) => `<li data-idx="${String(i + 1).padStart(2, '0')}">${esc(t)}</li>`).join('');
  if (paintEl) paintEl.innerHTML = TESTING.paint.map((t, i) => `<li data-idx="${String(i + 1).padStart(2, '0')}">${esc(t)}</li>`).join('');
}

/* ---------------- awards rail ---------------- */
function awards() {
  const el = $('#awards-rail');
  if (!el) return;
  el.innerHTML = AWARDS.filter((a) => a.img).slice(0, 9).map((a) => `<article class="award">
    <div class="ph"><img decoding="async" src="${a.img}" alt="${esc(a.t)} — ${esc(a.from)}" loading="lazy"></div>
    <div class="body"><span class="yr">${esc(a.y || 'Award')}</span><h4>${esc(a.t)}</h4><span class="from">${esc(a.from)}</span></div>
  </article>`).join('');
}

marquee();
segments();
process();
lab();
network($('#net-svg'), $('#net-list'));
awards();

if (document.documentElement.classList.contains('intro-on')) {
  const c = $('#hero-rim');
  if (c) {
    c.style.opacity = '0';
    c.style.transition = 'opacity .85s cubic-bezier(.16,1,.3,1), transform 1s cubic-bezier(.16,1,.3,1)';
    c.style.transform = 'scale(.94) rotate(-6deg)';
  }
  addEventListener('intro:done', () => setTimeout(() => {
    const run = () => hero().then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (c) { c.style.opacity = ''; c.style.transform = ''; }
    })));
    'requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 400 }) : run();
  }, 180), { once: true });
} else {
  hero();
}
