// Klassic Wheels — Realistic Physics 3D Rolling Wheel Cinematic Intro
// Zero gimmicks/sparkles: authentic Newtonian gravity bounces, rubber sidewall contact-patch
// squash-and-stretch, exact 1:1 no-slip rolling kinematics (dTheta = -ds / R), clean tire peel
// & precision exploded rim showcase, with SEPARATE Desktop Widescreen & Phone Portrait director's cuts.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { PRODUCTS } from './data.js';
import { buildRim, isSoftwareGl, supportsWebGL } from './rim3d.js';

const el = document.getElementById('intro');
if (el) run();

const STORY_ACTS = [
  {
    kicker: '01 · BUILT FOR IMPACT',
    title: 'Born to absorb India’s roads.',
    sub: 'Heavy-duty steel rims engineered for real-world load, shock and smooth roll.',
  },
  {
    kicker: '02 · INSIDE THE RIM',
    title: 'Precision inside every turn.',
    sub: 'Pressed steel disc, flash-butt welded barrel and nano-CED metallic coat — IATF 16949 certified.',
  },
  {
    kicker: '03 · IN MOTION',
    title: '12 million+ rims rolling every year.',
    sub: 'Trusted by India’s leading OEMs across scooters, autos, cargo and farm vehicles.',
  },
];

// Analytical Newtonian multi-bounce profile (exact piecewise gravity arcs + damped rubber impact squash)
const GRAV = 23.5;
const BOUNCE_INIT_H = 1.68;
const BOUNCE_INIT_VY = -0.35;
const BOUNCE_RESTITUTION = [0.55, 0.50, 0.42];

const BOUNCE_SEGS = (() => {
  const segs = [];
  // Segment 0: initial drop from h0 with vy0
  const t0 = (-BOUNCE_INIT_VY + Math.sqrt(BOUNCE_INIT_VY * BOUNCE_INIT_VY + 2 * GRAV * BOUNCE_INIT_H)) / GRAV;
  let impactV = Math.abs(BOUNCE_INIT_VY - GRAV * t0);
  segs.push({ tStart: 0, tEnd: t0, h0: BOUNCE_INIT_H, v0: BOUNCE_INIT_VY, impactT: t0, squashAmp: 0.135 });

  let cursor = t0;
  for (let i = 0; i < BOUNCE_RESTITUTION.length; i++) {
    const vLaunch = impactV * BOUNCE_RESTITUTION[i];
    const dur = (2 * vLaunch) / GRAV;
    const end = cursor + dur;
    segs.push({
      tStart: cursor,
      tEnd: end,
      h0: 0,
      v0: vLaunch,
      impactT: end,
      squashAmp: [0.088, 0.052, 0.024][i],
    });
    impactV = vLaunch;
    cursor = end;
  }
  return { list: segs, settleT: cursor };
})();

function evalBounce(sec) {
  let height = 0;
  let squash = 0;
  let thump = 0;
  let activeImpactAge = -1;
  let activeImpactIdx = -1;

  for (let i = 0; i < BOUNCE_SEGS.list.length; i++) {
    const s = BOUNCE_SEGS.list[i];
    if (sec >= s.tStart && sec < s.tEnd) {
      const dt = sec - s.tStart;
      height = Math.max(0, s.h0 + s.v0 * dt - 0.5 * GRAV * dt * dt);
    }
    if (sec >= s.impactT) {
      const age = sec - s.impactT;
      if (age < 0.34) {
        // Critically-underdamped rubber sidewall compression pulse on impact
        const env = Math.exp(-15.5 * age);
        const wave = Math.sin(age * 34) * 0.85 + Math.exp(-26 * age) * 0.45;
        squash += s.squashAmp * env * Math.max(-0.22, wave);
        thump += s.squashAmp * Math.exp(-22 * age);
      }
      if (age < 0.48) {
        activeImpactAge = age;
        activeImpactIdx = i;
      }
    }
  }
  return { height, squash, thump, activeImpactAge, activeImpactIdx };
}

function run() {
  const root = document.documentElement;
  root.style.overflow = 'hidden';

  const canvas = el.querySelector('canvas.intro-3d');
  const storyBox = el.querySelector('.i-story');
  const kickerEl = el.querySelector('#i-kicker');
  const titleEl = el.querySelector('#i-title');
  const subEl = el.querySelector('#i-sub');
  const tickerEl = el.querySelector('#i-ticker');
  const tickerItems = [...el.querySelectorAll('#i-ticker [data-road]')];
  const brandEl = el.querySelector('#i-brand');
  const progFill = el.querySelector('#i-progress-fill');
  const chapters = [...el.querySelectorAll('.i-chapters li')];

  let done = false;
  const finish = (cleanup) => {
    if (done) return;
    done = true;
    try { cleanup?.(); } catch {}
    root.style.overflow = '';
    root.classList.remove('intro-on');
    el.remove();
    dispatchEvent(new Event('intro:done'));
  };

  if (!canvas) { finish(); return; }

  const isPhone = matchMedia('(max-width: 760px)').matches;
  const swGl = isSoftwareGl();

  let renderer = null;
  if (supportsWebGL()) {
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !swGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      renderer = null;
    }
  }

  if (!renderer) {
    run2DFallback(el, canvas, { storyBox, kickerEl, titleEl, subEl, tickerEl, tickerItems, brandEl, progFill, chapters }, isPhone, finish);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, swGl ? 1 : (isPhone ? 1.5 : 1.75)));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c0e12, isPhone ? 0.042 : 0.036);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.032).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(isPhone ? 39 : 29, 1, 0.1, 80);

  // Sculptural Automotive Studio Lighting Rig (clean softbox highlights, zero gimmicks)
  const hemi = new THREE.HemisphereLight(0xf2f6ff, 0x1a1d24, 0.72);
  const keyLight = new THREE.DirectionalLight(0xfff7ec, 2.35);
  keyLight.position.set(4.5, 7.2, 5.5);
  const rimBackLight = new THREE.DirectionalLight(0xb8d0f5, 1.45);
  rimBackLight.position.set(-5.0, 3.2, -4.5);
  const fillLight = new THREE.DirectionalLight(0xffe7d1, 0.75);
  fillLight.position.set(0.5, 1.8, 6.2);
  const warmAccent = new THREE.PointLight(0xe87b48, 0.85, 16, 1.6);
  warmAccent.position.set(-3.2, 1.2, 2.6);
  scene.add(hemi, keyLight, rimBackLight, fillLight, warmAccent);

  // Satin Automotive Studio Floor
  const FLOOR_Y = -1.28;
  const floorGeo = new THREE.PlaneGeometry(72, 72);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x12151b,
    metalness: 0.42,
    roughness: 0.44,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = FLOOR_Y;
  scene.add(floorMesh);

  // Subtle architectural studio floor reference lines (makes real rolling speed & depth unmistakable)
  const floorLinesGroup = new THREE.Group();
  const floorLineMat = new THREE.LineBasicMaterial({
    color: 0x5c6678,
    transparent: true,
    opacity: 0.22,
  });
  const linePts = [];
  if (isPhone) {
    // Portrait vertical studio runway tracks & subtle cross-markers
    for (const lx of [-1.65, -0.82, 0.82, 1.65]) {
      linePts.push(lx, FLOOR_Y + 0.005, -26, lx, FLOOR_Y + 0.005, 14);
    }
    for (let z = -22; z <= 12; z += 2.2) {
      linePts.push(-1.65, FLOOR_Y + 0.005, z, 1.65, FLOOR_Y + 0.005, z);
    }
  } else {
    // Widescreen horizontal studio track rails & distance ticks
    for (const lz of [-1.9, -0.78, 0.78, 1.9]) {
      linePts.push(-26, FLOOR_Y + 0.005, lz, 26, FLOOR_Y + 0.005, lz);
    }
    for (let x = -22; x <= 22; x += 2.2) {
      linePts.push(x, FLOOR_Y + 0.005, -1.9, x, FLOOR_Y + 0.005, 1.9);
    }
  }
  const floorLinesGeo = new THREE.BufferGeometry();
  floorLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  const floorLines = new THREE.LineSegments(floorLinesGeo, floorLineMat);
  floorLinesGroup.add(floorLines);
  scene.add(floorLinesGroup);

  // Realistic soft oval ground contact shadow (tightens & darkens on bounce impact, softens in air)
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
  sGrad.addColorStop(0.45, 'rgba(0,0,0,0.52)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowGeo = new THREE.PlaneGeometry(2.5, 1.25);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = FLOOR_Y + 0.009;
  scene.add(shadowMesh);

  // Subtle matte impact pressure ring on floor (pure tactile weight cue — zero glowing sparks)
  const rippleGeo = new THREE.RingGeometry(0.42, 0.46, 56);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xcbd3df,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
  rippleMesh.position.y = FLOOR_Y + 0.011;
  scene.add(rippleMesh);

  // Hero 3D Wheel + Pneumatic Tire Assembly (built with realistic studio PBR materials)
  const heroSpec = PRODUCTS.find((p) => p.code === 'FGH3020005') || PRODUCTS[0];
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    metalness: 0.06,
    roughness: 0.78,
    transparent: true,
    opacity: 1,
    side: THREE.DoubleSide,
  });
  const introMats = {
    body: new THREE.MeshPhysicalMaterial({
      color: 0xdbe1e7,
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    }),
    disc: new THREE.MeshPhysicalMaterial({
      color: 0xe4e8ec,
      metalness: 0.88,
      roughness: 0.30,
      clearcoat: 0.62,
      clearcoatRoughness: 0.22,
      side: THREE.DoubleSide,
    }),
    weld: new THREE.MeshStandardMaterial({ color: 0xb6bec6, metalness: 0.86, roughness: 0.36 }),
    machined: new THREE.MeshStandardMaterial({ color: 0xf0f3f6, metalness: 0.98, roughness: 0.14 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x262a30, metalness: 0.85, roughness: 0.32 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a355, metalness: 0.92, roughness: 0.24 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x17191d, metalness: 0.05, roughness: 0.85 }),
    tire: tireMat,
    wire: new THREE.LineBasicMaterial({ color: 0xd0d7e0, transparent: true, opacity: 0.3 }),
    cutAccent: new THREE.MeshBasicMaterial({ color: 0xe0562c }),
  };

  // Contact-patch hierarchy:
  // wheelRig (x, FLOOR_Y + bounceH, z, yaw, camber)
  //   -> squashGroup (scales around bottom contact patch so rubber compresses ON the floor!)
  //     -> axleGroup (y = R_TIRE)
  //       -> built.group (rotates around local Z for exact no-slip rolling!)
  const wheelRig = new THREE.Group();
  const squashGroup = new THREE.Group();
  const axleGroup = new THREE.Group();
  const built = buildRim(heroSpec, introMats, { lowPoly: swGl || isPhone, showTire: true, showWire: false });
  const tireObj = built.parts.tire;

  // Add subtle molded tread blocks around the tire circumference (in tireObj's local mm space!)
  // so every degree of rolling rotation reads crisply and realistically.
  let tirePeelDist = 140;
  if (tireObj) {
    tireObj.visible = true;
    tireObj.geometry.computeBoundingBox();
    const lBox = tireObj.geometry.boundingBox;
    const localOuterR = lBox ? Math.max(Math.abs(lBox.max.y), Math.abs(lBox.min.y)) : 165;
    const localW = lBox ? (lBox.max.z - lBox.min.z) : 100;
    tirePeelDist = localW * 1.55;

    const treadMat = new THREE.MeshStandardMaterial({
      color: 0x2c323c,
      metalness: 0.08,
      roughness: 0.62,
      transparent: true,
      opacity: 1,
    });
    const lugGeo = new THREE.BoxGeometry(localOuterR * 0.055, localOuterR * 0.045, localW * 0.78);
    const lugCount = isPhone ? 18 : 24;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, treadMat);
      lug.position.set(Math.cos(a) * (localOuterR - localOuterR * 0.015), Math.sin(a) * (localOuterR - localOuterR * 0.015), 0);
      lug.rotation.z = a + Math.PI / 2;
      tireObj.add(lug);
    }
    tireObj.userData.treadGeo = lugGeo;
    tireObj.userData.treadMat = treadMat;
  }

  // Measure exact world-space tire outer radius for sub-pixel floor contact!
  built.group.updateMatrixWorld(true);
  const wheelBox = new THREE.Box3().setFromObject(tireObj || built.group);
  const R_TIRE = Math.max(1.22, (wheelBox.max.y - wheelBox.min.y) * 0.5);
  const TIRE_BASE_Z = tireObj ? tireObj.position.z : 0;

  axleGroup.position.y = R_TIRE;
  axleGroup.add(built.group);
  squashGroup.add(axleGroup);
  wheelRig.add(squashGroup);
  scene.add(wheelRig);

  // Pre-allocated vectors for zero-GC smooth camera tracking
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const desiredCam = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  let aspectScale = 1;
  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    aspectScale = camera.aspect < 1 ? (1.14 / Math.max(camera.aspect, 0.44)) : 1;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  // Story Timeline (ms) — 5.85s smooth automotive film
  const ACT1 = [0, 1950];       // Realistic multi-bounce entry & no-slip roll to hero stance
  const ACT2 = [1950, 3450];    // Clean tire peel back + precision exploded rim reveal + remount
  const ACT3 = [3450, 4850];    // Smooth acceleration & realistic roll-out across studio road
  const ACT4 = [4850, 5850];    // Editorial brand lockup + silky dissolve into live homepage
  const EXIT = [5300, 5850];
  const TOTAL = ACT4[1];

  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const seg = (rng, t) => clamp((t - rng[0]) / (rng[1] - rng[0]), 0, 1);
  const eOut = (x) => 1 - Math.pow(1 - x, 3);
  const eIn = (x) => x * x * x;
  const eIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const smoothstep = (x) => x * x * (3 - 2 * x);

  let activeAct = -1;
  function syncStoryUI(actIdx, t) {
    if (actIdx !== activeAct && actIdx < STORY_ACTS.length) {
      activeAct = actIdx;
      const copy = STORY_ACTS[actIdx];
      storyBox?.classList.add('fade');
      setTimeout(() => {
        if (done) return;
        if (kickerEl) kickerEl.textContent = copy.kicker;
        if (titleEl) titleEl.textContent = copy.title;
        if (subEl) subEl.textContent = copy.sub;
        storyBox?.classList.remove('fade');
      }, activeAct === 0 ? 0 : 120);
    }
    if (actIdx >= 3) {
      storyBox?.classList.add('fade');
      brandEl?.classList.add('show');
    } else {
      brandEl?.classList.remove('show');
    }
    const inMotion = actIdx === 2;
    tickerEl?.classList.toggle('show', inMotion);
    if (inMotion) {
      const rp = seg(ACT3, t);
      const rIdx = Math.min(3, Math.floor(rp * 4));
      tickerItems.forEach((sp, i) => sp.classList.toggle('on', i === rIdx));
    }
    if (progFill) progFill.style.transform = `scaleX(${clamp(t / TOTAL, 0, 1).toFixed(4)})`;
    chapters.forEach((li, i) => {
      li.classList.toggle('on', i === actIdx);
      li.classList.toggle('done', i < actIdx);
    });
  }

  let start = null;
  let lastNow = null;
  let raf = 0;
  let wheelSpin = 0;
  let prevWx = isPhone ? -0.82 : -6.1;
  let prevWz = isPhone ? -10.8 : 0;
  let lastImpactIdx = -1;
  let rippleX = 0;
  let rippleZ = 0;

  const cleanup = () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', resize);
    removeEventListener('keydown', onKey);
    floorGeo.dispose(); floorMat.dispose();
    floorLinesGeo.dispose(); floorLineMat.dispose();
    shadowGeo.dispose(); shadowMat.dispose(); shadowTex.dispose();
    rippleGeo.dispose(); rippleMat.dispose();
    if (tireObj?.userData.treadGeo) tireObj.userData.treadGeo.dispose();
    if (tireObj?.userData.treadMat) tireObj.userData.treadMat.dispose();
    built.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    Object.values(introMats).forEach((m) => m.dispose());
    envTex.dispose();
    renderer.dispose();
  };

  function skip() {
    if (start === null) start = performance.now();
    const t = performance.now() - start;
    if (t < EXIT[0]) start -= (EXIT[0] - t);
  }
  const onKey = (e) => {
    if (!done && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) skip();
  };
  el.querySelector('.skip-intro')?.addEventListener('click', skip);
  addEventListener('keydown', onKey);

  // Initial camera placement tailored separately for Desktop Widescreen vs Phone Portrait
  if (isPhone) {
    camPos.set(0.35, 0.08, 4.95 * aspectScale);
    camTarget.set(-0.2, 0.25, -4.5);
  } else {
    camPos.set(-1.6, 0.35, 6.2);
    camTarget.set(-2.2, 0.1, 0);
  }

  function frame(now) {
    if (done) return;
    if (start === null) { start = now; lastNow = now; }
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    const t = now - start;
    const sec = t / 1000;

    const p1 = seg(ACT1, t);
    const p2 = seg(ACT2, t);
    const p3 = seg(ACT3, t);
    const p4 = seg(ACT4, t);
    const pExit = seg(EXIT, t);

    const actIdx = t < ACT1[1] ? 0 : t < ACT2[1] ? 1 : t < ACT3[1] ? 2 : 3;
    syncStoryUI(actIdx, t);

    // =========================================================================
    // REAL NEWTONIAN BOUNCE PHYSICS (Act 1)
    // =========================================================================
    const b = evalBounce(sec);
    const bounceH = b.height;
    const squash = b.squash;

    // =========================================================================
    // SEPARATE MOTION CHOREOGRAPHY: DESKTOP WIDESCREEN vs PHONE PORTRAIT
    // =========================================================================
    let wx = 0;
    let wz = 0;
    let yaw = 0;
    let camber = 0;
    let rollDist = 0;

    if (isPhone) {
      // PHONE PORTRAIT DIRECTOR'S CUT:
      // Bounces from deep vertical runway (-Z) straight toward viewer, carves a smooth banked turn-in,
      // settles cleanly in upper portrait showcase zone, reveals inside rim, then rolls past foreground!
      const HERO_Z = -0.35;
      const HERO_X = 0.0;

      if (t < ACT1[1]) {
        // Decelerating forward travel along runway from z = -10.8 -> -0.35
        const travel = 1 - Math.pow(1 - p1, 2.15);
        wz = THREE.MathUtils.lerp(-10.8, HERO_Z, travel);
        wx = THREE.MathUtils.lerp(-0.82, HERO_X, smoothstep(p1));
        // Carve smoothly from runway-aligned 3/4 (-1.22 rad) into showcase 3/4 (-0.36 rad) after bounce 2
        const steerP = smoothstep(clamp((p1 - 0.56) / 0.44, 0, 1));
        yaw = THREE.MathUtils.lerp(-1.22, -0.36, steerP);
        // Realistic centripetal bank/lean into the steering carve, damping smoothly to upright!
        camber = Math.sin(steerP * Math.PI) * 0.14;
      } else if (t < ACT2[1]) {
        wz = HERO_Z;
        wx = HERO_X;
        // Subtle gallery turntable sweep during rim cutaway/explode inspection
        yaw = -0.36 - Math.sin(p2 * Math.PI) * 0.34;
        camber = 0;
      } else {
        // Act 3 & 4: steer back toward foreground-right runway & accelerate powerfully past camera!
        const steerOut = smoothstep(clamp(p3 / 0.32, 0, 1));
        const accel = Math.pow(p3, 2.25) + p4 * 1.45;
        wz = HERO_Z + accel * 7.8;
        wx = HERO_X + accel * 0.72;
        yaw = THREE.MathUtils.lerp(-0.36, -1.30, steerOut);
        camber = -Math.sin(steerOut * Math.PI) * 0.12;
      }

      const dx = wx - prevWx;
      const dz = wz - prevWz;
      rollDist = Math.hypot(dx, dz);
      // Slight gentle idle spin in Act 2; exact 1:1 no-slip rolling during Act 1 & Act 3!
      wheelSpin -= rollDist / R_TIRE;
      if (actIdx === 1) wheelSpin -= dt * 0.38;
    } else {
      // DESKTOP WIDESCREEN DIRECTOR'S CUT:
      // Launches bouncing from off-screen LEFT (-6.1) -> 3 realistic bounces -> pure no-slip roll to
      // center-right (+0.58) -> gentle suspension settle -> tire peel & exploded showcase ->
      // accelerates smoothly and rolls powerfully out to the RIGHT (+8.2)!
      const HERO_X = 0.58;

      if (t < ACT1[1]) {
        // Physically smooth deceleration curve: fast horizontal speed during bounces, silky brake-in
        const travel = 1 - Math.pow(1 - p1, 2.05);
        wx = THREE.MathUtils.lerp(-6.1, HERO_X, travel);
        wz = THREE.MathUtils.lerp(-0.42, 0.0, smoothstep(p1));
        // Dynamic 3/4 rim visibility while rolling in (-0.24 rad), pivoting subtly into hero stance (-0.34 rad)
        yaw = THREE.MathUtils.lerp(-0.22, -0.34, smoothstep(clamp((p1 - 0.5) / 0.5, 0, 1)));
        // Gentle suspension pitch/camber settle as wheel comes to rest
        const settleP = clamp((p1 - 0.84) / 0.16, 0, 1);
        camber = settleP > 0 ? Math.sin(settleP * Math.PI * 2) * (1 - settleP) * 0.04 : 0;
      } else if (t < ACT2[1]) {
        wx = HERO_X;
        wz = 0;
        // Graceful studio turntable presentation during inside-the-rim reveal
        yaw = -0.34 - Math.sin(p2 * Math.PI) * 0.32;
        camber = 0;
      } else {
        // Act 3 & 4: realistic acceleration roll-out toward right side of widescreen!
        const accel = Math.pow(p3, 2.18) + p4 * 1.35;
        wx = HERO_X + accel * 7.8;
        wz = accel * 0.28;
        const alignP = smoothstep(clamp(p3 / 0.3, 0, 1));
        yaw = THREE.MathUtils.lerp(-0.34, -0.18, alignP);
        // Subtle torque-lean as acceleration kicks in
        camber = -Math.sin(clamp(p3 * 2.5, 0, 1) * Math.PI) * 0.065;
      }

      const dx = wx - prevWx;
      const dz = wz - prevWz;
      rollDist = Math.hypot(dx, dz) * (dx >= 0 ? 1 : -1);
      // Exact 1:1 no-slip rolling: negative Z rotation rolls clockwise toward +X!
      wheelSpin -= rollDist / R_TIRE;
      if (actIdx === 1) wheelSpin -= dt * 0.35;
    }

    prevWx = wx;
    prevWz = wz;

    // Apply contact-patch transforms (squash anchored cleanly to floor!)
    wheelRig.position.set(wx, FLOOR_Y + bounceH, wz);
    wheelRig.rotation.set(camber, yaw, 0);
    squashGroup.scale.set(1 + squash * 0.52, 1 - squash, 1 + squash * 0.36);
    built.group.rotation.z = wheelSpin;

    // Subtle floor track scrolling only during high-speed Act 3 roll-out to amplify road feel
    if (actIdx >= 2) {
      const floorShift = (p3 * p3) * 3.8 + p4 * 2.2;
      if (isPhone) floorLinesGroup.position.z = (floorShift % 2.2);
      else floorLinesGroup.position.x = -(floorShift % 2.2);
    } else {
      floorLinesGroup.position.set(0, 0, 0);
    }

    // Dynamic grounded contact shadow (tightens & darkens when touching floor, expands & softens at bounce peak)
    const airFactor = clamp(bounceH / 1.4, 0, 1);
    shadowMesh.position.set(wx, FLOOR_Y + 0.009, wz);
    shadowMesh.rotation.y = yaw;
    shadowMesh.scale.set(
      (1.0 + airFactor * 0.52) * (1 + squash * 0.45),
      1,
      (1.0 + airFactor * 0.48) * (1 + squash * 0.35)
    );
    const rollFade = actIdx === 3 ? Math.max(0, 1 - p4 * 2.4) : 1;
    shadowMat.opacity = (0.86 - airFactor * 0.54) * rollFade;

    // Subtle tactile studio floor pressure ring right where each bounce lands
    if (b.activeImpactIdx !== lastImpactIdx && b.activeImpactIdx >= 0) {
      lastImpactIdx = b.activeImpactIdx;
      rippleX = wx;
      rippleZ = wz;
    }
    if (b.activeImpactAge >= 0 && b.activeImpactAge < 0.45) {
      const rp = b.activeImpactAge / 0.45;
      const amp = [1.0, 0.68, 0.42, 0.22][lastImpactIdx] || 0.3;
      rippleMesh.visible = true;
      rippleMesh.position.set(rippleX, FLOOR_Y + 0.011, rippleZ);
      rippleMesh.scale.setScalar(0.85 + eOut(rp) * (2.6 * amp + 0.8));
      rippleMat.opacity = (1 - rp) * 0.26 * amp;
    } else {
      rippleMesh.visible = false;
    }

    // =========================================================================
    // ACT 2 (1.95s -> 3.45s): CLEAN TIRE PEEL & PRECISION EXPLODED RIM SHOWCASE
    // =========================================================================
    // Smooth bell curve: tire glides smoothly back off rim, rim breathes open cleanly, then closes & remounts!
    const peelIn = smoothstep(clamp(p2 / 0.24, 0, 1));
    const peelOut = smoothstep(clamp((1 - p2) / 0.24, 0, 1));
    const peelEnv = actIdx === 1 ? Math.min(peelIn, peelOut) : 0;

    if (tireObj) {
      const tireAlpha = 1 - peelEnv * 0.96;
      tireObj.visible = tireAlpha > 0.02;
      tireMat.opacity = tireAlpha;
      if (tireObj.userData.treadMat) tireObj.userData.treadMat.opacity = tireAlpha;
      // Tire glides straight back along hub axle cleanly as it fades (in local mm units)
      tireObj.position.z = TIRE_BASE_Z - peelEnv * tirePeelDist;
    }

    const expIn = smoothstep(clamp((p2 - 0.14) / 0.30, 0, 1));
    const expOut = smoothstep(clamp((0.86 - p2) / 0.28, 0, 1));
    const explodeAmt = actIdx === 1 ? Math.min(expIn, expOut) * 0.62 : 0;
    const parts = built.parts;
    for (const k of Object.keys(parts)) {
      if (k === 'wireGroup' || k === 'cutHighlight' || k === 'tire') continue;
      const obj = parts[k];
      if (!obj || obj.userData.baseZ === undefined) continue;
      obj.position.z = obj.userData.baseZ + obj.userData.explodeZ * explodeAmt;
    }

    // Fade wheel cleanly after it rolls off-screen in Act 4
    wheelRig.visible = !(actIdx === 3 && p4 > 0.45);

    // =========================================================================
    // CINEMATIC DAMPED CAMERA TRACKING (SEPARATE DESKTOP vs PHONE CHOREOGRAPHY)
    // =========================================================================
    if (isPhone) {
      const zBase = 4.65 * aspectScale;
      if (actIdx === 0) {
        // Low-angle vertical runway camera watching the wheel bounce straight toward you!
        desiredCam.set(
          THREE.MathUtils.lerp(0.32, 0.0, smoothstep(p1)),
          THREE.MathUtils.lerp(0.05, 0.42, smoothstep(p1)),
          zBase * THREE.MathUtils.lerp(1.06, 0.96, eOut(p1))
        );
        desiredLook.set(wx * 0.55, FLOOR_Y + R_TIRE + bounceH * 0.32 - 0.28, wz * 0.65);
      } else if (actIdx === 1) {
        // Intimate slightly elevated portrait studio inspection
        desiredCam.set(Math.sin(p2 * Math.PI) * 0.55, 0.56, zBase * 0.88);
        desiredLook.set(0, FLOOR_Y + R_TIRE - 0.25, -0.35);
      } else if (actIdx === 2) {
        // Slight drop down toward road level as the wheel rolls powerfully toward foreground
        desiredCam.set(-0.22 * p3, THREE.MathUtils.lerp(0.56, 0.12, p3), zBase * 0.98);
        desiredLook.set(wx * 0.4, FLOOR_Y + R_TIRE * 0.72 - 0.2, clamp(wz * 0.55, -0.4, 2.2));
      } else {
        desiredCam.set(0, 0.24, zBase * (1.04 - pExit * 0.14));
        desiredLook.set(0, -0.15, 0);
      }
    } else {
      if (actIdx === 0) {
        // Smooth studio dolly tracking the bouncing wheel from left into center-right hero pose
        desiredCam.set(
          THREE.MathUtils.lerp(-1.45, -0.35, eOut(p1)),
          THREE.MathUtils.lerp(0.28, 0.18, p1),
          THREE.MathUtils.lerp(6.1, 5.25, eOut(p1))
        );
        desiredLook.set(
          THREE.MathUtils.lerp(-1.9, 0.18, eOut(p1)),
          FLOOR_Y + R_TIRE + bounceH * 0.24,
          0
        );
      } else if (actIdx === 1) {
        // Sleek close-up studio glide around the rim during inside-the-rim reveal
        desiredCam.set(
          THREE.MathUtils.lerp(-0.35, 0.42, Math.sin(p2 * Math.PI)),
          0.32,
          THREE.MathUtils.lerp(5.25, 4.45, Math.sin(p2 * Math.PI))
        );
        desiredLook.set(0.28, FLOOR_Y + R_TIRE + 0.04, 0);
      } else if (actIdx === 2) {
        // Low dynamic follow-pan as wheel accelerates & rolls smoothly out right
        desiredCam.set(
          THREE.MathUtils.lerp(-0.25, 1.45, eIO(p3)),
          0.02,
          5.35
        );
        desiredLook.set(
          THREE.MathUtils.lerp(0.28, 2.85, eIO(p3)),
          FLOOR_Y + R_TIRE * 0.92,
          0
        );
      } else {
        desiredCam.set(0.4, 0.18, 5.5 - pExit * 0.6);
        desiredLook.set(0.2, 0.0, 0);
      }
    }

    // Subtle realistic vertical floor thump on bounce impacts (never jittery)
    const camThumpY = -b.thump * 0.22;
    camPos.x = THREE.MathUtils.damp(camPos.x, desiredCam.x, 4.6, dt);
    camPos.y = THREE.MathUtils.damp(camPos.y, desiredCam.y, 4.6, dt);
    camPos.z = THREE.MathUtils.damp(camPos.z, desiredCam.z, 4.6, dt);
    camTarget.x = THREE.MathUtils.damp(camTarget.x, desiredLook.x, 5.2, dt);
    camTarget.y = THREE.MathUtils.damp(camTarget.y, desiredLook.y, 5.2, dt);
    camTarget.z = THREE.MathUtils.damp(camTarget.z, desiredLook.z, 5.2, dt);

    camera.position.set(camPos.x, camPos.y + camThumpY, camPos.z);
    camera.lookAt(camTarget);

    renderer.render(scene, camera);

    if (pExit > 0) {
      const ep = eIn(pExit);
      el.style.opacity = String(1 - ep);
      el.style.transform = `scale(${(1 + ep * 0.028).toFixed(4)})`;
    }

    if (t >= TOTAL) return finish(cleanup);
    raf = requestAnimationFrame(frame);
  }

  raf = requestAnimationFrame(frame);
}

/* ---------- Graceful 2D Canvas Fallback if WebGL is unavailable ---------- */
function run2DFallback(el, canvas, ui, isPhone, finish) {
  const ctx = canvas.getContext('2d');
  if (!ctx) { finish(); return; }
  const T = 4800;
  let start = null;
  let raf = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener('resize', resize);

  const exitNow = () => finish(() => { cancelAnimationFrame(raf); removeEventListener('resize', resize); });
  el.querySelector('.skip-intro')?.addEventListener('click', exitNow);

  let lastAct = -1;
  function frame(now) {
    if (start === null) start = now;
    const t = now - start;
    const p = Math.min(t / T, 1);
    const actIdx = p < 0.34 ? 0 : p < 0.62 ? 1 : p < 0.84 ? 2 : 3;

    if (actIdx !== lastAct && actIdx < STORY_ACTS.length) {
      lastAct = actIdx;
      const c = STORY_ACTS[actIdx];
      if (ui.kickerEl) ui.kickerEl.textContent = c.kicker;
      if (ui.titleEl) ui.titleEl.textContent = c.title;
      if (ui.subEl) ui.subEl.textContent = c.sub;
    }
    if (actIdx >= 3) {
      ui.storyBox?.classList.add('fade');
      ui.brandEl?.classList.add('show');
    }
    ui.tickerEl?.classList.toggle('show', actIdx === 2);
    if (ui.progFill) ui.progFill.style.transform = `scaleX(${p.toFixed(4)})`;
    ui.chapters.forEach((li, i) => { li.classList.toggle('on', i === actIdx); li.classList.toggle('done', i < actIdx); });

    const w = innerWidth;
    const h = innerHeight;
    const R = Math.min(w, h) * (isPhone ? 0.18 : 0.16);
    const groundY = h * (isPhone ? 0.56 : 0.66);
    const b = evalBounce((t / 1000) * 1.15);

    let cx = w * 0.58;
    let cy = groundY - R - b.height * R * 0.72;
    let sc = 1;
    let spin = 0;

    if (isPhone) {
      const p1 = Math.min(p / 0.34, 1);
      const p3 = Math.max(0, (p - 0.62) / 0.28);
      sc = 0.45 + Math.pow(p1, 0.7) * 0.55 + p3 * 0.65;
      cx = w * 0.5;
      cy = groundY - R * sc - b.height * R * 0.6 + p3 * h * 0.45;
      spin = (p1 * 6 + p3 * 8);
    } else {
      const p1 = Math.min(p / 0.34, 1);
      const p3 = Math.max(0, (p - 0.62) / 0.28);
      const travel = 1 - Math.pow(1 - p1, 2);
      cx = -R * 1.4 + travel * (w * 0.58 + R * 1.4) + Math.pow(p3, 2) * (w * 0.7);
      spin = (cx / R);
    }

    ctx.clearRect(0, 0, w, h);
    // Floor horizon line
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();

    if (p < 0.88) {
      // Ground shadow
      ctx.fillStyle = `rgba(0,0,0,${(0.55 - Math.min(b.height * 0.25, 0.35)).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 4, R * sc * (0.95 + b.squash * 0.5), R * sc * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wheel + tire with squash anchored to bottom contact patch
      ctx.save();
      ctx.translate(cx, cy + R * sc);
      ctx.scale(sc * (1 + b.squash * 0.45), sc * (1 - b.squash));
      ctx.translate(0, -R);
      ctx.rotate(spin);

      // Tire
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1e23';
      ctx.fill();
      ctx.lineWidth = R * 0.22;
      ctx.strokeStyle = '#252930';
      ctx.stroke();

      // Rim barrel & bolts
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = '#d6dce2';
      ctx.fill();
      ctx.fillStyle = '#2a2f36';
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42, R * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (p > 0.88) el.style.opacity = String(1 - (p - 0.88) / 0.12);
    if (p >= 1) return exitNow();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
}
