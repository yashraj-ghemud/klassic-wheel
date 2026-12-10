import { PROCESS, TESTING, CERTS } from './data.js';
import { observe, watchParallax } from './main.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

$('#proc').innerHTML = PROCESS.map((p, i) => `<article class="proc-row" data-reveal>
  <span class="n">${String(i + 1).padStart(2, '0')} / ${String(PROCESS.length).padStart(2, '0')}</span>
  <div><h3>${esc(p.k)}</h3><p>${esc(p.d)}</p></div>
  <div class="ph"><img decoding="async" src="${p.img}" alt="${esc(p.k)} at Klassic Wheels" loading="lazy" data-parallax="0.1"></div>
</article>`).join('');

$('#lab-wheel').innerHTML = TESTING.wheel.map((t, i) => `<li data-idx="${String(i + 1).padStart(2, '0')}">${esc(t)}</li>`).join('');
$('#lab-paint').innerHTML = TESTING.paint.map((t, i) => `<li data-idx="${String(i + 1).padStart(2, '0')}">${esc(t)}</li>`).join('');
$('#n-wheel').textContent = `${String(TESTING.wheel.length).padStart(2, '0')} tests`;
$('#n-paint').textContent = `${String(TESTING.paint.length).padStart(2, '0')} instruments`;

$('#certs').innerHTML = CERTS.map((c, i) => `<button class="cert-card" data-lightbox="${c.img}" data-caption="${esc(c.k)}" data-reveal style="--d:${i * 70}ms">
  <img decoding="async" src="${c.img}" alt="${esc(c.k)} certificate" loading="lazy">
  <h4>${esc(c.k)}</h4><p>${esc(c.d)}</p>
</button>`).join('');

/* ---------- Interactive Weld Penetration & Joint Cross-Section Lab Visualizer ---------- */
const weldModes = {
  penetration: {
    desc: 'Cross-sections of production welds are sectioned, etched and optically measured for penetration depth so every joint between rim well and hub disc holds under radial and cornering fatigue.',
    badge: 'FUSION DEPTH · ≥ 1.6 MM VERIFIED',
    layers: { pen: 1, haz: 0.18, load: 0.15 },
  },
  haz: {
    desc: 'Macro-etching reveals the Heat-Affected Zone (HAZ) grain transition around the weld nugget, verifying ductility and preventing brittle fracture under sudden kerb impact.',
    badge: 'HAZ PROFILE · CONTROLLED COOLING',
    layers: { pen: 0.25, haz: 1, load: 0.15 },
  },
  fatigue: {
    desc: 'During cornering and radial fatigue tests, bending moments transfer from the hub mounting face across the disc cone directly into the drop-centre well weld.',
    badge: 'LOAD PATH · RADIAL & CORNERING RIG',
    layers: { pen: 0.25, haz: 0.15, load: 1 },
  },
};

const diagramEl = $('#weld-diagram');
const descEl = $('#weld-desc');
if (diagramEl) {
  diagramEl.innerHTML = `<svg viewBox="0 0 420 220" role="img" aria-label="Cross-section of rim barrel to hub disc weld joint">
    <defs>
      <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.2"/>
      </pattern>
    </defs>
    <!-- Rim barrel cross-section -->
    <path d="M24 62 H112 L144 96 H276 L308 62 H396 V78 H316 L284 112 H136 L104 78 H24 Z" fill="url(#hatch)" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.6"/>
    <!-- Pressed hub disc arm -->
    <path d="M168 112 H190 L210 198 H186 Z" fill="url(#hatch)" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.6"/>
    <!-- HAZ halo layer -->
    <ellipse id="wl-haz" cx="182" cy="112" rx="34" ry="20" fill="var(--ember)" fill-opacity="0.22" stroke="var(--ember)" stroke-dasharray="4 3" stroke-width="1.4" style="transition:opacity .3s"/>
    <!-- Weld nugget penetration layer -->
    <g id="wl-pen" style="transition:opacity .3s">
      <path d="M162 112 Q182 93 200 112 Q182 124 162 112 Z" fill="var(--ember)" fill-opacity="0.82"/>
      <line x1="182" y1="95" x2="182" y2="122" stroke="#fff" stroke-width="1.4" stroke-dasharray="2 2"/>
      <line x1="182" y1="95" x2="246" y2="54" stroke="var(--ember)" stroke-width="1.2"/>
      <text x="252" y="57" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="var(--ink)">PENETRATION ZONE</text>
    </g>
    <!-- Fatigue load vector layer -->
    <g id="wl-load" style="transition:opacity .3s">
      <path d="M198 194 C194 156 186 132 182 112 C176 102 152 104 128 84 L74 70" fill="none" stroke="var(--ember)" stroke-width="2.4" stroke-dasharray="7 4"/>
      <polygon points="66,68 78,64 76,75" fill="var(--ember)"/>
      <text x="234" y="168" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="var(--ink)">BENDING MOMENT → WELL</text>
    </g>
    <!-- Labels -->
    <text x="26" y="48" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--ink-3)">RIM BARREL (DROP-CENTRE WELL)</text>
    <text x="220" y="198" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--ink-3)">PRESSED HUB DISC</text>
    <text id="wl-badge" x="26" y="208" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="var(--ember)">FUSION DEPTH · ≥ 1.6 MM VERIFIED</text>
  </svg>`;

  const setWeldMode = (key) => {
    const m = weldModes[key] || weldModes.penetration;
    if (descEl) descEl.textContent = m.desc;
    const badge = $('#wl-badge');
    if (badge) badge.textContent = m.badge;
    $('#wl-pen').style.opacity = String(m.layers.pen);
    $('#wl-haz').style.opacity = String(m.layers.haz);
    $('#wl-load').style.opacity = String(m.layers.load);
    document.querySelectorAll('[data-weld-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.weldMode === key));
    });
  };

  document.querySelector('#weld-modes')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-weld-mode]');
    if (btn) setWeldMode(btn.dataset.weldMode);
  });
  setWeldMode('penetration');
}

document.querySelectorAll('#proc [data-reveal], #certs [data-reveal]').forEach(observe);
watchParallax();
