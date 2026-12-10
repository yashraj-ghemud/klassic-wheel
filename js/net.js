import { LOCATIONS } from './data.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- network: distance rings from Ahmednagar ---------------- */
function haversine(a, b) {
  const R = 6371;
  const toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat);
  const dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function network(svg, list) {
  if (!svg) return;
  const W = 600, H = 630;
  const lon0 = 68.6, lon1 = 82.2, lat0 = 10.2, lat1 = 31;
  const k = Math.cos((20 * Math.PI) / 180);
  const sx = W / ((lon1 - lon0) * k);
  const sy = H / (lat1 - lat0);
  const s = Math.min(sx, sy);
  const ox = (W - (lon1 - lon0) * k * s) / 2;
  const P = (lat, lng) => [ox + (lng - lon0) * k * s, (lat1 - lat) * s];
  const kmPx = s / 111.2;

  const hq = LOCATIONS.find((l) => l.kind.startsWith('Headquarters'));
  const ahm = LOCATIONS.filter((l) => l.hq);
  const others = LOCATIONS.filter((l) => !l.hq);
  const nodes = [
    { key: 'ahm', city: 'Ahmednagar', state: 'Maharashtra', lat: hq.lat, lng: hq.lng, hq: true, sub: `HQ · ${ahm.length - 1} plants + office`, km: 0 },
    ...others.map((l) => ({ key: l.city.toLowerCase(), city: l.city, state: l.state, lat: l.lat, lng: l.lng, sub: l.kind, km: haversine(hq, l) })),
  ];
  const [hx, hy] = P(hq.lat, hq.lng);

  let g = '';
  for (let lat = Math.ceil(lat0); lat <= lat1; lat++) {
    for (let lng = Math.ceil(lon0); lng <= lon1; lng++) {
      const [x, y] = P(lat, lng);
      g += `<circle class="grid-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${lat % 5 === 0 && lng % 5 === 0 ? 2 : 1.1}"/>`;
    }
  }
  [5, 10, 15, 20, 25, 30].forEach((lat) => { const [, y] = P(lat, lon0); if (y > 10 && y < H - 6) g += `<text class="ring-lbl" x="8" y="${y - 4}">${lat}°N</text>`; });
  [70, 75, 80].forEach((lng) => { const [x] = P(lat0, lng); g += `<text class="ring-lbl" x="${x + 4}" y="${H - 8}">${lng}°E</text>`; });
  [500, 1000, 1500].forEach((km) => {
    g += `<circle class="ring" cx="${hx}" cy="${hy}" r="${km * kmPx}"/>`;
    const a = Math.PI * 0.8;
    g += `<text class="ring-lbl" text-anchor="end" x="${(hx + Math.cos(a) * km * kmPx - 4).toFixed(1)}" y="${(hy + Math.sin(a) * km * kmPx + 12).toFixed(1)}">${km.toLocaleString('en-IN')} km</text>`;
  });
  g += `<text class="compass" x="${W - 30}" y="26">N ↑</text>`;

  nodes.slice(1).forEach((n, i) => {
    const [x, y] = P(n.lat, n.lng);
    const mx = (hx + x) / 2, my = (hy + y) / 2;
    const dx = x - hx, dy = y - hy;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(60, len * 0.22) * (i % 2 ? 1 : -1);
    const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
    const d = `M${hx},${hy} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
    g += `<path class="route" d="${d}" pathLength="1" data-key="${n.key}"/>`;
    g += `<path class="route-flow" d="${d}" style="animation-delay:${i * -0.6}s"/>`;
  });

  const labelPos = { manesar: [12, -6], tapukara: [12, 14], vithalapur: [-12, 4, 'end'], baramati: [-12, 10, 'end'], narsapura: [12, 4], ahm: [16, -2] };
  nodes.forEach((n) => {
    const [x, y] = P(n.lat, n.lng);
    const [lx, ly, anchor] = labelPos[n.key] || [12, 4];
    g += `<g class="node${n.hq ? ' hq' : ''}" data-key="${n.key}" tabindex="0" role="button" aria-label="${esc(n.city)}, ${esc(n.state)}">
      ${n.hq ? `<circle class="hq-ring" cx="${x}" cy="${y}" r="16"/><circle class="hq-ring" cx="${x}" cy="${y}" r="24" stroke-dasharray="3 4"/>` : ''}
      <circle class="c" cx="${x}" cy="${y}" r="${n.hq ? 8 : 6}"/>
      <text x="${x + lx}" y="${y + ly}" text-anchor="${anchor || 'start'}">${esc(n.city)}</text>
      <text class="sub" x="${x + lx}" y="${y + ly + 13}" text-anchor="${anchor || 'start'}">${n.km ? '~' + Math.round(n.km / 10) * 10 + ' km' : 'HQ'}</text>
    </g>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = g;

  svg.querySelectorAll('.route').forEach((p, i) => {
    p.style.strokeDasharray = 1;
    p.style.strokeDashoffset = 1;
    p.style.transition = `stroke-dashoffset 1.6s cubic-bezier(.2,.7,.1,1) ${300 + i * 140}ms`;
  });
  const host = svg.closest('[data-reveal]') || svg;
  const draw = () => svg.querySelectorAll('.route').forEach((p) => { p.style.strokeDashoffset = 0; });
  if (host.classList.contains('in')) draw(); else host.addEventListener('reveal', draw, { once: true });

  if (list) {
    list.innerHTML = nodes.map((n) => `<div class="net-item" data-key="${n.key}" tabindex="0">
      <div><span class="k">${esc(n.state)}</span><h4>${esc(n.city)}</h4><span class="k">${esc(n.sub)}</span></div>
      <div class="km">${n.km ? '~' + Math.round(n.km).toLocaleString('en-IN') + ' km' : 'Home base'}</div>
    </div>`).join('');
  }
  const setOn = (key) => {
    svg.querySelectorAll('.node').forEach((el) => el.classList.toggle('on', el.dataset.key === key));
    svg.querySelectorAll('.route').forEach((el) => el.classList.toggle('on', el.dataset.key === key));
    list?.querySelectorAll('.net-item').forEach((el) => el.classList.toggle('on', el.dataset.key === key));
  };
  const narrow = matchMedia('(max-width: 760px)');
  svg.addEventListener('click', (e) => {
    const t = e.target.closest('[data-key]');
    if (!t) return;
    setOn(t.dataset.key);
    const item = list?.querySelector(`[data-key="${t.dataset.key}"]`);
    if (item && narrow.matches) list.scrollTo({ left: item.offsetLeft - list.clientWidth / 2 + item.offsetWidth / 2, behavior: 'smooth' });
  });
  list?.addEventListener('click', (e) => { const t = e.target.closest('[data-key]'); if (t) setOn(t.dataset.key); });
  [svg, list].forEach((root) => root?.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-key]');
    if (t) setOn(t.dataset.key);
  }));
  [svg, list].forEach((root) => root?.addEventListener('focusin', (e) => {
    const t = e.target.closest('[data-key]');
    if (t) setOn(t.dataset.key);
  }));
}
