// Parametric 3D Steel & Alloy Rim Engineering Studio
// Builds a multi-part mechanical assembly directly from real Klassic catalog dimensions:
// diameter & width (in), centre bore, bolt PCD, bolt hole Ø, bolt count, offset (mm).
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const IN = 25.4;
const _projVec = new THREE.Vector3();

// Cached software-WebGL detection (only tunes cost, never drops geometry or features).
let _swGlCache = null;
export function isSoftwareGl() {
  if (_swGlCache !== null) return _swGlCache;
  try {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) { _swGlCache = false; return false; }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const ren = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    _swGlCache = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(ren);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    _swGlCache = false;
  }
  return _swGlCache;
}

export function supportsWebGL() {
  return !!(window.WebGL2RenderingContext || window.WebGLRenderingContext);
}

function num(v, fallback) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

// Normalised dimensions (mm) derived from a catalog row.
export function rimDims(spec) {
  const D = num(spec.dia, 10) * IN;
  const R = D / 2;
  const W = num(spec.width, 2.15) * IN;
  const half = W / 2;
  const flange = THREE.MathUtils.clamp(0.07 * D, 13, 24);
  const split = /split/i.test(spec.type || '');
  const well = split ? 0 : THREE.MathUtils.clamp(0.072 * D, 12, 24);
  const t = 2.6;
  const discR = R - well - t * 0.6;
  const pcd = num(spec.pcd, Math.min(discR * 1.2, 100));
  const holeD = num(spec.hole, 10);
  const holes = Math.max(3, Math.round(num(spec.holes, 4)));
  let bore = num(spec.bore, 0);
  if (!bore || bore / 2 > pcd / 2 - holeD) bore = Math.max(40, pcd - holeD * 3.2);
  let offset = num(spec.offset, half * 0.35);
  offset = THREE.MathUtils.clamp(offset, -half * 0.2, half * 0.95);
  return { D, R, W, half, flange, well, t, discR, pcd, holeD, holes, bore, offset, split };
}

/* ---------- procedural PBR textures (anisotropic brushed steel + tire tread + stamped spec ring) ---------- */
function makeBrushedMaps(maxAniso = 4) {
  const size = 256;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  rCtx.fillStyle = '#929292';
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic brushed-lathe micro-grooves
  let seed = 1994;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < size; y++) {
    const shade = 122 + Math.floor(rand() * 44);
    rCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rCtx.fillRect(0, y, size, 1);
    const bShade = 112 + Math.floor(rand() * 34);
    bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 420; i++) {
    const y = Math.floor(rand() * size);
    const x = Math.floor(rand() * size);
    const w = 32 + Math.floor(rand() * 110);
    const v = 90 + Math.floor(rand() * 90);
    bCtx.fillStyle = `rgba(${v},${v},${v},0.28)`;
    bCtx.fillRect(x, y, w, 1);
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAniso;

  // Tire tread bump map
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 256;
  tCanvas.height = 128;
  const tCtx = tCanvas.getContext('2d');
  tCtx.fillStyle = '#686868';
  tCtx.fillRect(0, 0, 256, 128);
  tCtx.fillStyle = '#b4b4b4';
  for (let i = 0; i < 16; i++) {
    const x = i * 16;
    tCtx.fillRect(x + 2, 16, 10, 42);
    tCtx.fillRect(x + 6, 70, 10, 42);
  }
  tCtx.fillStyle = '#383838';
  tCtx.fillRect(0, 60, 256, 8);
  const tireBump = new THREE.CanvasTexture(tCanvas);
  tireBump.wrapS = tireBump.wrapT = THREE.RepeatWrapping;
  tireBump.repeat.set(6, 2);
  tireBump.anisotropy = maxAniso;

  return { roughnessMap, bumpMap, tireBump };
}

function makeStampTexture(spec, finish, maxAniso = 4) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const lightInk = finish === 'black' || finish === 'gunmetal';
  const stroke = lightInk ? 'rgba(241,238,232,0.44)' : 'rgba(27,30,34,0.42)';
  const textColor = lightInk ? 'rgba(241,238,232,0.56)' : 'rgba(27,30,34,0.52)';

  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 214, 0, Math.PI * 2);
  ctx.stroke();

  const label = `KLASSIC WHEELS  ·  ${spec.code || 'OEM'}  ·  ${spec.dia}×${spec.width} IN  ·  IATF 16949  ·  `;
  const r = 188;
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = (Math.PI * 2) / label.length;
  for (let i = 0; i < label.length; i++) {
    const a = i * step - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(label[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/* ---------- parametric geometry helpers ---------- */
function profile(d) {
  const { R, W, half, flange: h, well, split } = d;
  const p = [];
  const side = (s) => {
    const pts = [
      [R + h - 4, s * (half + 5)],
      [R + h, s * (half + 1.5)],
      [R + h - 3, s * (half - 1.2)],
      [R + 4, s * (half - 2.5)],
      [R, s * (half - 7)],
    ];
    return s < 0 ? pts : pts.reverse();
  };
  p.push(...side(-1));
  if (split) {
    p.push([R, -W * 0.08], [R - 2.5, -2], [R - 2.5, 2], [R, W * 0.08]);
  } else {
    p.push(
      [R, -half + W * 0.2],
      [R - well * 0.55, -half + W * 0.27],
      [R - well, -half + W * 0.34],
      [R - well, half - W * 0.34],
      [R - well * 0.55, half - W * 0.27],
      [R, half - W * 0.2],
    );
  }
  p.push(...side(1));
  return p.map(([r, z]) => new THREE.Vector2(r, z));
}

function tireProfile(d) {
  const { R, W, half, flange: h } = d;
  const treadR = R + h + Math.max(36, R * 0.36);
  const shoulderW = half + Math.max(12, W * 0.17);
  const treadW = half + Math.max(4, W * 0.06);
  const pts = [
    new THREE.Vector2(R + 2, -half + 3),
    new THREE.Vector2(R + h * 0.9, -half - 3),
    new THREE.Vector2(R + h + (treadR - R - h) * 0.45, -shoulderW),
    new THREE.Vector2(treadR - 4, -treadW),
    new THREE.Vector2(treadR, -treadW * 0.72),
    new THREE.Vector2(treadR + 1.2, 0),
    new THREE.Vector2(treadR, treadW * 0.72),
    new THREE.Vector2(treadR - 4, treadW),
    new THREE.Vector2(R + h + (treadR - R - h) * 0.45, shoulderW),
    new THREE.Vector2(R + h * 0.9, half + 3),
    new THREE.Vector2(R + 2, half - 3),
  ];
  return new THREE.SplineCurve(pts).getSpacedPoints(72);
}

function shell(points, t, samples = 140) {
  const curve = new THREE.SplineCurve(points);
  const pts = curve.getSpacedPoints(samples);
  const outer = [];
  const inner = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const tan = new THREE.Vector2().subVectors(b, a).normalize();
    const n = new THREE.Vector2(-tan.y, tan.x);
    outer.push(pts[i].clone());
    inner.push(pts[i].clone().addScaledVector(n, t));
  }
  return outer.concat(inner.reverse(), [outer[0].clone()]);
}

function lathe(profilePts, segs = 128) {
  const g = new THREE.LatheGeometry(profilePts.map((v) => new THREE.Vector2(v.x, v.y)), segs);
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function slotPath(r1, r2, a1, a2) {
  const rm = (r1 + r2) / 2;
  const w = (r2 - r1) / 2;
  const p = new THREE.Path();
  p.absarc(0, 0, r2, a1, a2, false);
  p.absarc(Math.cos(a2) * rm, Math.sin(a2) * rm, w, a2, a2 + Math.PI, false);
  p.absarc(0, 0, r1, a2, a1, true);
  p.absarc(Math.cos(a1) * rm, Math.sin(a1) * rm, w, a1 + Math.PI, a1 + 2 * Math.PI, false);
  return p;
}

function circlePath(cx, cy, r, holeWinding = true) {
  const p = new THREE.Path();
  p.absarc(cx, cy, r, 0, Math.PI * 2, holeWinding);
  return p;
}

/* ---------- composite 10+ part rim builder ---------- */
export function buildRim(spec, mats, opts = {}) {
  const d = rimDims(spec);
  const segs = opts.lowPoly ? 84 : 136;
  const group = new THREE.Group();
  const { R, t, discR, pcd, holeD, holes, bore, offset, half, split, well, W } = d;
  const a0 = Math.PI / 2;
  const parts = {};

  // Helper to register an axially explodable sub-assembly
  const addPart = (name, obj, explodeZ = 0) => {
    obj.userData.baseZ = obj.position.z;
    obj.userData.explodeZ = explodeZ;
    parts[name] = obj;
    group.add(obj);
    return obj;
  };

  // 1. Barrel / flanges
  const barrelGroup = new THREE.Group();
  const barrelGeo = lathe(shell(profile(d), t, opts.lowPoly ? 96 : 140), segs);
  const barrelMesh = new THREE.Mesh(barrelGeo, mats.body);
  barrelGroup.add(barrelMesh);

  // 2. Circumferential flash-butt / rim-to-disc weld bead inside well
  const weldR = split ? R - 2.2 : R - well + 1.2;
  const weldGeo = new THREE.TorusGeometry(weldR, 1.45, 10, segs);
  const weldMesh = new THREE.Mesh(weldGeo, mats.weld);
  weldMesh.position.z = split ? 0 : offset * 0.14;
  barrelGroup.add(weldMesh);

  addPart('barrel', barrelGroup, -W * 0.42);

  // 3. Disc: flat hub plate with bore, bolt holes, contoured vent slots
  const discGroup = new THREE.Group();
  const plateR = split ? discR : Math.max(pcd / 2 + holeD * 1.6, discR * 0.84);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, plateR, 0, Math.PI * 2, false);
  shape.holes.push(circlePath(0, 0, bore / 2));
  for (let i = 0; i < holes; i++) {
    const a = a0 + (i / holes) * Math.PI * 2;
    shape.holes.push(circlePath(Math.cos(a) * pcd / 2, Math.sin(a) * pcd / 2, holeD / 2));
  }
  const slotIn = pcd / 2 + holeD * 0.95;
  const slotOut = plateR - 7;
  if (slotOut - slotIn > 9) {
    const n = holes;
    const span = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const c = a0 + (i + 0.5) * span;
      const s = span * 0.27;
      shape.holes.push(slotPath(slotIn, slotOut, c - s, c + s));
    }
  }
  const plateZ = split ? 0 : offset;
  const plateGeo = new THREE.ExtrudeGeometry(shape, {
    depth: t, bevelEnabled: true, bevelThickness: 0.85, bevelSize: 0.85, bevelSegments: 2, curveSegments: opts.lowPoly ? 48 : 72,
  });
  plateGeo.translate(0, 0, plateZ - t / 2);
  const discMesh = new THREE.Mesh(plateGeo, mats.disc || mats.body);
  discGroup.add(discMesh);

  // 4. Micro-stamped spec ring decal on outboard disc face
  const stampIn = Math.max(bore / 2 + 2.5, (bore / 2 + pcd / 2) * 0.5 - 6);
  const stampOut = Math.min(pcd / 2 - holeD * 0.72, stampIn + 14);
  if (stampOut - stampIn > 4.5 && mats.stamp) {
    const stampGeo = new THREE.RingGeometry(stampIn, stampOut, 64);
    const stampMesh = new THREE.Mesh(stampGeo, mats.stamp);
    stampMesh.position.z = plateZ + t / 2 + 0.95;
    discGroup.add(stampMesh);
  }
  addPart('disc', discGroup, W * 0.45);

  // 5. Dish wall connecting plate to the well (pressed conical section)
  let dishGeo = null;
  if (!split && discR - plateR > 3) {
    const wellZ = THREE.MathUtils.clamp(plateZ * 0.15, -(half - W * 0.34) + 2, half - W * 0.34 - 2);
    const pts = [
      new THREE.Vector2(plateR - 1, plateZ),
      new THREE.Vector2(plateR + (discR - plateR) * 0.35, plateZ - (plateZ - wellZ) * 0.15),
      new THREE.Vector2(plateR + (discR - plateR) * 0.7, wellZ + (plateZ - wellZ) * 0.25),
      new THREE.Vector2(discR + t * 0.6, wellZ),
    ];
    dishGeo = lathe(shell(pts, t, 36), segs);
    const dishMesh = new THREE.Mesh(dishGeo, mats.body);
    addPart('dish', dishMesh, W * 0.12);
  }

  // 6. Rolled reinforcement lip around centre bore
  const lipGeo = new THREE.TorusGeometry(bore / 2 + 0.8, 1.8, 12, 96);
  lipGeo.translate(0, 0, plateZ + t / 2 + 0.2);
  const lipMesh = new THREE.Mesh(lipGeo, mats.body);
  addPart('boreLip', lipMesh, W * 0.78);

  // 7. Bolt-hole pressed bosses & chamfered lug seats
  const bossGroup = new THREE.Group();
  const bossGeo = new THREE.TorusGeometry(holeD / 2 + 2.3, 1.35, 10, 32);
  const seatGeo = new THREE.CylinderGeometry(holeD / 2 + 1.4, holeD / 2 + 2.6, 1.8, 24, 1, true);
  seatGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < holes; i++) {
    const a = a0 + (i / holes) * Math.PI * 2;
    const x = Math.cos(a) * pcd / 2;
    const y = Math.sin(a) * pcd / 2;
    const m = new THREE.Mesh(bossGeo, mats.body);
    m.position.set(x, y, plateZ + t / 2 + 0.65);
    bossGroup.add(m);
    const seat = new THREE.Mesh(seatGeo, mats.machined);
    seat.position.set(x, y, plateZ + t / 2 + 0.9);
    bossGroup.add(seat);
  }
  addPart('bosses', bossGroup, W * 1.02);

  // 8. Split clamping nuts (split wheels) OR machined wheel lug nuts preview (drop-centre)
  const fastenerGroup = new THREE.Group();
  if (split) {
    const inner = bore / 2 + 7;
    const outer = pcd / 2 - holeD - 2;
    if (outer - inner > 4) {
      const nutR = (inner + outer) / 2;
      const nutGeo = new THREE.CylinderGeometry(4.4, 4.4, 5.2, 6);
      nutGeo.rotateX(Math.PI / 2);
      const studGeo = new THREE.CylinderGeometry(2.3, 2.3, 8.5, 12);
      studGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < holes; i++) {
        const a = a0 + ((i + 0.5) / holes) * Math.PI * 2;
        const x = Math.cos(a) * nutR;
        const y = Math.sin(a) * nutR;
        const nut = new THREE.Mesh(nutGeo, mats.dark);
        nut.position.set(x, y, t + 2.6);
        fastenerGroup.add(nut);
        const stud = new THREE.Mesh(studGeo, mats.machined);
        stud.position.set(x, y, t + 2.2);
        fastenerGroup.add(stud);
      }
    }
  } else {
    // Low-profile flanged inspection collars on PCD to read sharply in exploded view
    const collarGeo = new THREE.CylinderGeometry(holeD * 0.46, holeD * 0.62, 3.2, 6);
    collarGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < holes; i++) {
      const a = a0 + (i / holes) * Math.PI * 2;
      const m = new THREE.Mesh(collarGeo, mats.dark);
      m.position.set(Math.cos(a) * pcd / 2, Math.sin(a) * pcd / 2, plateZ + t / 2 + 2.4);
      fastenerGroup.add(m);
    }
  }
  addPart('fasteners', fastenerGroup, W * 1.24);

  // 9. Multi-piece Valve Stem (rubber grommet + brass core + ribbed cap)
  const valveGroup = new THREE.Group();
  const stemR = split ? R - 3 : R - well - 1;
  const sa = a0 + Math.PI / holes;
  const rubberBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.8, 13, 16), mats.rubber);
  const brassNeck = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 8, 16), mats.brass);
  brassNeck.position.y = 10.5;
  const valveCap = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 5.5, 12), mats.dark);
  valveCap.position.y = 16.5;
  const valveInner = new THREE.Group();
  valveInner.add(rubberBase, brassNeck, valveCap);
  valveInner.rotation.z = Math.PI / 2;
  valveInner.position.set(Math.cos(sa) * (stemR - 11), Math.sin(sa) * (stemR - 11), 0);
  valveInner.rotation.z = sa + Math.PI / 2;
  valveGroup.add(valveInner);
  addPart('valve', valveGroup, -W * 0.14);

  // 10. Toggleable Tubeless Tire Fitment Sleeve
  const tireGeo = lathe(tireProfile(d), segs);
  const tireMesh = new THREE.Mesh(tireGeo, mats.tire);
  tireMesh.visible = !!opts.showTire;
  addPart('tire', tireMesh, -W * 0.72);

  // 11. Toggleable CAD Engineering Wireframe / Edge Overlay
  const wireGroup = new THREE.Group();
  const addEdges = (geo, targetPartName) => {
    if (!geo) return;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), mats.wire);
    edges.userData.followPart = targetPartName;
    wireGroup.add(edges);
  };
  addEdges(barrelGeo, 'barrel');
  addEdges(plateGeo, 'disc');
  if (dishGeo) addEdges(dishGeo, 'dish');
  wireGroup.visible = !!opts.showWire;
  group.add(wireGroup);
  parts.wireGroup = wireGroup;

  // 12. Cutaway Section Rim-Highlight Contour (visible only when cutaway is active)
  const cutCurve = new THREE.CatmullRomCurve3(
    profile(d).map((v) => new THREE.Vector3(0, v.x, v.y))
  );
  const cutTubeGeo = new THREE.TubeGeometry(cutCurve, 64, 1.35, 8, false);
  const cutHighlight = new THREE.Group();
  const topCut = new THREE.Mesh(cutTubeGeo, mats.cutAccent);
  const botCut = new THREE.Mesh(cutTubeGeo, mats.cutAccent);
  botCut.scale.y = -1;
  cutHighlight.add(topCut, botCut);
  cutHighlight.visible = false;
  addPart('cutHighlight', cutHighlight, -W * 0.42);

  // Normalise to unit radius (outer flange)
  const s = 1 / (R + d.flange);
  group.scale.setScalar(s);

  // Points of interest in local (unscaled) space for live callouts
  const ring = (r, z, n = 24) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z);
  });
  const poi = {
    flange: ring(R + d.flange - 1, half + 1),
    bolt: Array.from({ length: holes }, (_, i) => {
      const a = a0 + (i / holes) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * pcd / 2, Math.sin(a) * pcd / 2, plateZ + t);
    }),
    bore: ring(bore / 2 + 1, plateZ + t),
    plate: ring(plateR - 3, plateZ + t),
  };

  return { group, dims: d, poi, parts };
}

function disposeTree(obj) {
  const geos = new Set();
  obj.traverse((o) => {
    if (o.geometry && !geos.has(o.geometry)) {
      geos.add(o.geometry);
      o.geometry.dispose();
    }
  });
}

const ease = (x) => 1 - Math.pow(1 - x, 3);
const easeIn = (x) => x * x * x;

const CAMERA_PRESETS = {
  studio: { rx: -0.08, ry: -0.34, distMul: 1.0 },
  face: { rx: 0.0, ry: 0.0, distMul: 0.96 },
  profile: { rx: 0.04, ry: -1.32, distMul: 1.06 },
  iso: { rx: 0.44, ry: -0.64, distMul: 1.08 },
};

/* ---------- RimStage WebGL Studio Controller ---------- */
export class RimStage {
  constructor(canvas, {
    finish = 'silver',
    interactive = true,
    autoSpin = 0.24,
    tilt = 0.34,
    fov = 28,
    distance = 4.6,
  } = {}) {
    this.canvas = canvas;
    this.interactive = interactive;
    this.autoSpin = autoSpin;
    this.baseTilt = tilt;
    this.swGl = isSoftwareGl();
    this.isMobile = matchMedia('(max-width: 760px)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.swGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const maxDpr = this.swGl ? 1 : (this.isMobile ? 1.5 : 1.75);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;

    const maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy?.() || 4, 8);
    this.maxAniso = maxAniso;
    this.maps = makeBrushedMaps(maxAniso);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    // Theme-synced 3-point + foundry rim lighting rig
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xd8d2c6, 0.55);
    this.scene.add(this.hemi);
    this.keyLight = new THREE.DirectionalLight(0xfff4e8, 1.7);
    this.keyLight.position.set(3.2, 4.2, 5.2);
    this.scene.add(this.keyLight);
    this.rimLight = new THREE.DirectionalLight(0xdbe8ff, 0.95);
    this.rimLight.position.set(-4.2, -1.2, -3.2);
    this.scene.add(this.rimLight);
    this.foundryLight = new THREE.PointLight(0xff6a36, 0, 10, 1.6);
    this.foundryLight.position.set(0.4, -2.4, 2.2);
    this.scene.add(this.foundryLight);

    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 50);
    this.baseDistance = distance;
    this.camera.position.set(0, 0, distance);

    // Animated local clipping plane for Cross-Section Cutaway
    this.clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 2.5);
    this.cutaway = false;
    this.clipPos = 2.5;

    // 4 calibrated PBR finishes + hardware materials
    const sharedClip = [this.clipPlane];
    this.mats = {
      silver: new THREE.MeshPhysicalMaterial({
        color: 0xd6dce0,
        metalness: 0.96,
        roughness: 0.28,
        roughnessMap: this.maps.roughnessMap,
        bumpMap: this.maps.bumpMap,
        bumpScale: 0.0022,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
        side: THREE.DoubleSide,
        clippingPlanes: sharedClip,
      }),
      satin: new THREE.MeshPhysicalMaterial({
        color: 0xe2e6ea,
        metalness: 0.86,
        roughness: 0.38,
        roughnessMap: this.maps.roughnessMap,
        bumpMap: this.maps.bumpMap,
        bumpScale: 0.0028,
        clearcoat: 0.52,
        clearcoatRoughness: 0.26,
        side: THREE.DoubleSide,
        clippingPlanes: sharedClip,
      }),
      black: new THREE.MeshPhysicalMaterial({
        color: 0x1a1d21,
        metalness: 0.36,
        roughness: 0.26,
        roughnessMap: this.maps.roughnessMap,
        bumpMap: this.maps.bumpMap,
        bumpScale: 0.0014,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        side: THREE.DoubleSide,
        clippingPlanes: sharedClip,
      }),
      raw: new THREE.MeshPhysicalMaterial({
        color: 0xadb4ba,
        metalness: 0.94,
        roughness: 0.48,
        roughnessMap: this.maps.roughnessMap,
        bumpMap: this.maps.bumpMap,
        bumpScale: 0.0065,
        clearcoat: 0.08,
        clearcoatRoughness: 0.42,
        side: THREE.DoubleSide,
        clippingPlanes: sharedClip,
      }),
      gunmetal: new THREE.MeshPhysicalMaterial({
        color: 0x454d56,
        metalness: 0.88,
        roughness: 0.36,
        roughnessMap: this.maps.roughnessMap,
        bumpMap: this.maps.bumpMap,
        bumpScale: 0.0032,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        side: THREE.DoubleSide,
        clippingPlanes: sharedClip,
      }),
      weld: new THREE.MeshStandardMaterial({
        color: 0x777e86,
        metalness: 0.85,
        roughness: 0.52,
        clippingPlanes: sharedClip,
      }),
      machined: new THREE.MeshStandardMaterial({
        color: 0xe3e7ea,
        metalness: 0.98,
        roughness: 0.18,
        clippingPlanes: sharedClip,
      }),
      dark: new THREE.MeshStandardMaterial({
        color: 0x2f343a,
        metalness: 0.82,
        roughness: 0.32,
        clippingPlanes: sharedClip,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: 0xc8a256,
        metalness: 0.92,
        roughness: 0.28,
        clippingPlanes: sharedClip,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x1a1c1e,
        metalness: 0.04,
        roughness: 0.82,
        clippingPlanes: sharedClip,
      }),
      tire: new THREE.MeshStandardMaterial({
        color: 0x202327,
        metalness: 0.02,
        roughness: 0.88,
        bumpMap: this.maps.tireBump,
        bumpScale: 0.025,
        side: THREE.DoubleSide,
        clippingPlanes: sharedClip,
      }),
      wire: new THREE.LineBasicMaterial({
        color: 0xe0562c,
        transparent: true,
        opacity: 0.72,
      }),
      cutAccent: new THREE.MeshBasicMaterial({
        color: 0xe0562c,
      }),
    };

    this.stampTex = null;
    this.stampMat = null;

    this.finish = finish;
    this.showTire = false;
    this.showWire = false;
    this.explode = 0;
    this.explodeTarget = 0;
    this.preset = 'studio';
    this.presetLocked = true;
    this.targetRot = { x: -0.08, y: -this.baseTilt };
    this.curRot = { x: -0.08, y: -this.baseTilt };
    this.distMul = 1.0;
    this.distMulTarget = 1.0;

    this.pivot = new THREE.Group();
    this.spinner = new THREE.Group();
    this.pivot.add(this.spinner);
    this.scene.add(this.pivot);

    this.spin = 0;
    this.spinVel = autoSpin;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.gyro = { x: 0, y: 0, tx: 0, ty: 0 };
    this.drag = null;
    this.scrollSpin = 0;
    this.visible = true;
    this.contextLost = false;
    this.transition = null;
    this.current = null;
    this.listeners = [];
    this.stateListeners = [];

    // Theme sync
    this.setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    this._onTheme = (e) => this.setTheme(e.detail?.theme || 'light');
    document.addEventListener('theme:change', this._onTheme);

    // WebGL context loss resilience
    this._onLost = (e) => { e.preventDefault(); this.contextLost = true; };
    this._onRestored = () => { this.contextLost = false; this.resize(); };
    canvas.addEventListener('webglcontextlost', this._onLost);
    canvas.addEventListener('webglcontextrestored', this._onRestored);

    this._resize = this.resize.bind(this);
    this.ro = new ResizeObserver(this._resize);
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { rootMargin: '120px' });
    this.io.observe(canvas);

    if (interactive) this._bindDrag();
    this._onMove = (e) => {
      if (this.drag) return;
      this.pointer.tx = (e.clientX / innerWidth) * 2 - 1;
      this.pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener('pointermove', this._onMove, { passive: true });

    this.clock = new THREE.Clock();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.afterDraw = null;
    this.onFrame = null;
    this._loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
  }

  setTheme(theme) {
    const dark = theme === 'dark';
    this.theme = dark ? 'dark' : 'light';
    if (dark) {
      this.renderer.toneMappingExposure = 1.15;
      this.hemi.color.setHex(0xd6e2f5);
      this.hemi.groundColor.setHex(0x2a1d17);
      this.hemi.intensity = 0.48;
      this.keyLight.color.setHex(0xffebd6);
      this.keyLight.intensity = 2.05;
      this.rimLight.color.setHex(0x9ec0ff);
      this.rimLight.intensity = 1.45;
      this.foundryLight.intensity = 1.05;
      this.mats.wire.color.setHex(0xff7e52);
      this.mats.cutAccent.color.setHex(0xff7e52);
    } else {
      this.renderer.toneMappingExposure = 1.06;
      this.hemi.color.setHex(0xffffff);
      this.hemi.groundColor.setHex(0xd8d2c6);
      this.hemi.intensity = 0.56;
      this.keyLight.color.setHex(0xfff4e8);
      this.keyLight.intensity = 1.72;
      this.rimLight.color.setHex(0xdbe8ff);
      this.rimLight.intensity = 0.96;
      this.foundryLight.intensity = 0;
      this.mats.wire.color.setHex(0xe0562c);
      this.mats.cutAccent.color.setHex(0xe0562c);
    }
  }

  _bindDrag() {
    const c = this.canvas;
    c.style.touchAction = 'pan-y';
    c.addEventListener('pointerdown', (e) => {
      this.presetLocked = false;
      this.drag = {
        x: e.clientX,
        y: e.clientY,
        rx: this.targetRot.x,
        ry: this.targetRot.y,
      };
      try { c.setPointerCapture(e.pointerId); } catch {}
      c.classList.add('is-dragging');
      this._emitState();
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      this.targetRot.y = this.drag.ry + dx * 0.0085;
      this.targetRot.x = THREE.MathUtils.clamp(this.drag.rx + dy * 0.0065, -1.15, 1.15);
    });
    const end = () => {
      if (!this.drag) return;
      this.drag = null;
      c.classList.remove('is-dragging');
      this._emitState();
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.cw = r.width;
    this.ch = r.height;
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / r.height;
    this._updateCameraZ();
  }

  _updateCameraZ() {
    const vHalf = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * this.camera.aspect);
    const explodePad = 1 + this.explode * 0.22;
    const tirePad = this.showTire ? 1.24 : 1.0;
    const baseZ = Math.max(this.baseDistance, (1.34 * tirePad) / Math.tan(Math.min(vHalf, hHalf)));
    this.camera.position.z = baseZ * this.distMul * explodePad;
    this.camera.updateProjectionMatrix();
  }

  _material(spec) {
    let body = this.mats.silver;
    let disc = this.mats.satin;
    if (this.finish === 'black') {
      body = this.mats.black;
      disc = this.mats.black;
    } else if (this.finish === 'raw') {
      body = this.mats.raw;
      disc = this.mats.raw;
    } else if (this.finish === 'gunmetal') {
      body = this.mats.gunmetal;
      disc = this.mats.gunmetal;
    }

    if (this.stampTex) this.stampTex.dispose();
    if (this.stampMat) this.stampMat.dispose();
    this.stampTex = makeStampTexture(spec, this.finish, this.maxAniso);
    this.stampMat = new THREE.MeshBasicMaterial({
      map: this.stampTex,
      transparent: true,
      depthWrite: false,
      clippingPlanes: [this.clipPlane],
    });
    return { ...this.mats, body, disc, stamp: this.stampMat };
  }

  _mount(spec) {
    const built = buildRim(spec, this._material(spec), {
      lowPoly: this.swGl || this.isMobile,
      showTire: this.showTire,
      showWire: this.showWire,
    });
    if (this.current) {
      this.spinner.remove(this.current.group);
      disposeTree(this.current.group);
    }
    this.current = { ...built, spec };
    this.spinner.add(built.group);
    this._applyExplode();
    if (this.current.parts.cutHighlight) {
      this.current.parts.cutHighlight.visible = this.cutaway;
    }
    this._updateCameraZ();
    this.listeners.forEach((fn) => fn(this.current));
  }

  _applyExplode() {
    if (!this.current) return;
    const e = this.explode;
    const parts = this.current.parts;
    for (const key of Object.keys(parts)) {
      if (key === 'wireGroup') continue;
      const p = parts[key];
      if (!p || p.userData.baseZ === undefined) continue;
      p.position.z = p.userData.baseZ + p.userData.explodeZ * e;
    }
    if (parts.wireGroup) {
      parts.wireGroup.children.forEach((line) => {
        const target = parts[line.userData.followPart];
        if (target) line.position.z = target.position.z;
      });
    }
  }

  _emitState() {
    const state = this.getState();
    this.stateListeners.forEach((fn) => fn(state));
  }

  getState() {
    return {
      finish: this.finish,
      explode: this.explodeTarget,
      cutaway: this.cutaway,
      preset: this.presetLocked ? this.preset : null,
      showTire: this.showTire,
      showWire: this.showWire,
      dragging: !!this.drag,
    };
  }

  onChange(fn) { this.listeners.push(fn); }
  onStateChange(fn) { this.stateListeners.push(fn); }

  setFinish(finish) {
    if (!['silver', 'black', 'raw', 'gunmetal'].includes(finish)) return;
    this.finish = finish;
    if (this.current) this._mount(this.current.spec);
    this._emitState();
  }

  setExplode(amount) {
    this.explodeTarget = THREE.MathUtils.clamp(Number(amount) || 0, 0, 1);
    // Slightly angle wheel so axial explosion reads clearly if user was straight-on
    if (this.explodeTarget > 0.15 && Math.abs(this.targetRot.y) < 0.25) {
      this.targetRot.y = -0.58;
      this.presetLocked = false;
    }
    this._emitState();
  }

  setCutaway(enabled) {
    this.cutaway = !!enabled;
    if (this.current?.parts.cutHighlight) {
      this.current.parts.cutHighlight.visible = this.cutaway;
    }
    if (this.cutaway && Math.abs(this.targetRot.y) < 0.22) {
      this.targetRot.y = -0.52;
      this.presetLocked = false;
    }
    this._emitState();
  }

  setTire(enabled) {
    this.showTire = !!enabled;
    if (this.current?.parts.tire) {
      this.current.parts.tire.visible = this.showTire;
    }
    this._updateCameraZ();
    this._emitState();
  }

  setWireframe(enabled) {
    this.showWire = !!enabled;
    if (this.current?.parts.wireGroup) {
      this.current.parts.wireGroup.visible = this.showWire;
    }
    this._emitState();
  }

  setCameraPreset(name) {
    const p = CAMERA_PRESETS[name] || CAMERA_PRESETS.studio;
    this.preset = name;
    this.presetLocked = true;
    this.targetRot.x = p.rx;
    this.targetRot.y = p.ry;
    this.distMulTarget = p.distMul;
    this._emitState();
  }

  setGyro(nx, ny) {
    this.gyro.tx = THREE.MathUtils.clamp(nx, -1, 1);
    this.gyro.ty = THREE.MathUtils.clamp(ny, -1, 1);
  }

  resetStudio({ keepFinish = false } = {}) {
    this.explodeTarget = 0;
    this.cutaway = false;
    this.showTire = false;
    this.showWire = false;
    if (!keepFinish) this.finish = 'silver';
    this.setCameraPreset('studio');
    if (this.current) {
      if (this.current.parts.tire) this.current.parts.tire.visible = false;
      if (this.current.parts.wireGroup) this.current.parts.wireGroup.visible = false;
      if (this.current.parts.cutHighlight) this.current.parts.cutHighlight.visible = false;
    }
    this._emitState();
  }

  setSpec(spec, { animate = true, finish } = {}) {
    if (finish) this.finish = finish;
    if (!this.current || !animate || this.reduced) {
      this._mount(spec);
      this._emitState();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.transition = { spec, t: 0, phase: 'out', resolve };
    });
  }

  project(name, near) {
    if (!this.current) return null;
    const list = this.current.poi[name];
    if (!list) return null;
    const r = { width: this.cw || this.canvas.clientWidth, height: this.ch || this.canvas.clientHeight };
    const m = this.current.group.matrixWorld;
    let best = null;
    for (const p of list) {
      _projVec.copy(p).applyMatrix4(m).project(this.camera);
      const pt = { x: (_projVec.x * 0.5 + 0.5) * r.width, y: (-_projVec.y * 0.5 + 0.5) * r.height, z: _projVec.z };
      const dist = near ? Math.hypot(pt.x - near.x, pt.y - near.y) : 0;
      if (!best || dist < best.dist) best = { ...pt, dist };
      if (!near) break;
    }
    return best;
  }

  loop() {
    this.raf = requestAnimationFrame(this._loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.visible || document.hidden || this.contextLost) return;

    // Roll transition between catalog specs
    let rollX = 0;
    if (this.transition) {
      const tr = this.transition;
      tr.t += dt / 0.52;
      if (tr.phase === 'out') {
        rollX = easeIn(Math.min(tr.t, 1)) * 3.6;
        if (tr.t >= 1) {
          this._mount(tr.spec);
          tr.phase = 'in';
          tr.t = 0;
          rollX = -3.6;
        }
      } else {
        rollX = -3.6 * (1 - ease(Math.min(tr.t, 1)));
        if (tr.t >= 1) {
          this.transition = null;
          rollX = 0;
          tr.resolve();
        }
      }
    }
    this.pivot.position.x = rollX;

    // Smoothly damp Explode, Cutaway Plane, Camera Distance, Pointer, and Gyro
    const prevExplode = this.explode;
    this.explode = THREE.MathUtils.damp(this.explode, this.explodeTarget, 6.5, dt);
    if (Math.abs(this.explode - prevExplode) > 0.0005) {
      this._applyExplode();
      this._updateCameraZ();
    }

    const clipTarget = this.cutaway ? 0.0 : 2.6;
    this.clipPos = THREE.MathUtils.damp(this.clipPos, clipTarget, 7.5, dt);
    this.clipPlane.constant = this.clipPos;

    const prevDist = this.distMul;
    this.distMul = THREE.MathUtils.damp(this.distMul, this.distMulTarget, 5.5, dt);
    if (Math.abs(this.distMul - prevDist) > 0.0005) this._updateCameraZ();

    this.pointer.x = THREE.MathUtils.damp(this.pointer.x, this.pointer.tx, 4.5, dt);
    this.pointer.y = THREE.MathUtils.damp(this.pointer.y, this.pointer.ty, 4.5, dt);
    this.gyro.x = THREE.MathUtils.damp(this.gyro.x, this.gyro.tx, 5.5, dt);
    this.gyro.y = THREE.MathUtils.damp(this.gyro.y, this.gyro.ty, 5.5, dt);

    // Slow spin pauses when inspecting Cutaway or high Explode so alignment stays crisp
    const spinFactor = this.cutaway ? 0.08 : (1 - this.explode * 0.55);
    if (!this.reduced) this.spin += this.spinVel * spinFactor * dt;
    this.spinner.rotation.z = -this.spin - rollX - this.scrollSpin;

    // Rotation damping
    this.curRot.x = THREE.MathUtils.damp(this.curRot.x, this.targetRot.x, 7.2, dt);
    this.curRot.y = THREE.MathUtils.damp(this.curRot.y, this.targetRot.y, 7.2, dt);

    const ambientX = (!this.drag && this.presetLocked && this.preset === 'studio') ? this.pointer.y * 0.08 : 0;
    const ambientY = (!this.drag && this.presetLocked && this.preset === 'studio') ? this.pointer.x * 0.14 : 0;

    this.pivot.rotation.x = this.curRot.x + ambientX + this.gyro.y * 0.28;
    this.pivot.rotation.y = this.curRot.y + ambientY + this.gyro.x * 0.36;

    this.renderer.render(this.scene, this.camera);
    if (this.afterDraw) this.afterDraw();
    if (this.onFrame) this.onFrame();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    document.removeEventListener('theme:change', this._onTheme);
    this.canvas.removeEventListener('webglcontextlost', this._onLost);
    this.canvas.removeEventListener('webglcontextrestored', this._onRestored);
    if (this._onMove) removeEventListener('pointermove', this._onMove);
    if (this.current) disposeTree(this.current.group);
    if (this.stampTex) this.stampTex.dispose();
    if (this.stampMat) this.stampMat.dispose();
    if (this.envTex) this.envTex.dispose();
    Object.values(this.maps).forEach((t) => t.dispose());
    Object.values(this.mats).forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}

/* ---------- Reusable Unified Studio Dock Binder ---------- */
export function bindStudioDock(shellEl, stage, { onInteract, hotkeys = false } = {}) {
  if (!shellEl || !stage) return;
  const toggleBtn = shellEl.querySelector('[data-sd-collapse]');
  const explodeInput = shellEl.querySelector('[data-sd-explode]');
  const explodeVal = shellEl.querySelector('[data-sd-explode-val]');
  const cutawayBtn = shellEl.querySelector('[data-sd-cutaway]');
  const tireBtn = shellEl.querySelector('[data-sd-tire]');
  const wireBtn = shellEl.querySelector('[data-sd-wire]');
  const swatchBtns = [...shellEl.querySelectorAll('[data-sd-finish]')];
  const camBtns = [...shellEl.querySelectorAll('[data-sd-cam]')];

  const notify = () => { if (onInteract) onInteract(); };

  const sync = (st = stage.getState()) => {
    if (explodeInput) explodeInput.value = String(Math.round(st.explode * 100));
    if (explodeVal) explodeVal.textContent = `${Math.round(st.explode * 100)}%`;
    if (cutawayBtn) cutawayBtn.setAttribute('aria-pressed', String(st.cutaway));
    if (tireBtn) tireBtn.setAttribute('aria-pressed', String(st.showTire));
    if (wireBtn) wireBtn.setAttribute('aria-pressed', String(st.showWire));
    swatchBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sdFinish === st.finish)));
    camBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sdCam === st.preset)));
  };

  toggleBtn?.addEventListener('click', () => {
    const collapsed = shellEl.classList.toggle('collapsed');
    toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    const lbl = toggleBtn.querySelector('span');
    if (lbl) lbl.textContent = collapsed ? 'Studio controls' : 'Hide controls';
  });

  explodeInput?.addEventListener('input', () => {
    const v = Number(explodeInput.value) / 100;
    stage.setExplode(v);
    notify();
  });

  cutawayBtn?.addEventListener('click', () => {
    stage.setCutaway(!stage.cutaway);
    notify();
  });

  tireBtn?.addEventListener('click', () => {
    stage.setTire(!stage.showTire);
    notify();
  });

  wireBtn?.addEventListener('click', () => {
    stage.setWireframe(!stage.showWire);
    notify();
  });

  swatchBtns.forEach((b) => b.addEventListener('click', () => {
    stage.setFinish(b.dataset.sdFinish);
    notify();
  }));

  camBtns.forEach((b) => b.addEventListener('click', () => {
    stage.setCameraPreset(b.dataset.sdCam);
    notify();
  }));

  if (hotkeys) {
    addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'h' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) {
        toggleBtn?.click();
      }
    });
  }

  stage.onStateChange(sync);
  sync();
  return { sync };
}
