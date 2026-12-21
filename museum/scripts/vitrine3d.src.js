// The Vitrine — a showroom-grade 3D viewer for the pieces His Highness has been
// photographed wearing. Engine behaviour follows the maison configurators (Emersya):
// the object, not the camera, turns under a fixed studio; drag carries momentum and
// glides to rest; zoom eases; frames are drawn only while something moves, and the
// resting frame is re-drawn supersampled (up to ~4K pixels) the moment it settles.
// Every model here is built from geometry by the museum — no maison's files, no logos.
// A real model can replace one at any time: give the piece a `glb` URL in PIECES.
// Bundled by scripts/build-vitrine3d.mjs into dist/vitrine3d.js (three.js, MIT).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import GLYPHS from './glyphs.json';

const TAU = Math.PI * 2;
const MOBILE = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth < 760);
const TEX = MOBILE ? 1024 : 2048;

// ————————————————————————————————————————— canvas + texture tools
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c, { srgb = true, repeat = null, aniso = 16 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
// grey height field (drawn by `draw`) → tangent-space normal map
function normalTex(size, draw, strength = 2, opts = {}) {
  const c = canvas(size); const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size); draw(g, size);
  const src = g.getImageData(0, 0, size, size).data, out = g.createImageData(size, size), o = out.data;
  const h = (x, y) => src[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * strength, dy = (h(x, y + 1) - h(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    o[i] = (-dx / l * .5 + .5) * 255; o[i + 1] = (dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return toTex(c, { srgb: false, ...opts });
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// fine satin brushing, as a roughness map (lines along U)
const brushTex = (() => { let t; return (rep = [1 / 6, 1 / 6]) => {
  if (!t) {
    const c = canvas(512), g = c.getContext('2d');
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { const y = rnd() * 512, v = 120 + rnd() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 512, .6 + rnd() * .9); }
    t = c;
  }
  return toTex(t, { srgb: false, repeat: rep });
}; })();

// ————————————————————————————————————————— materials
const SPECS = { steel: 0xc9cbcd, whiteGold: 0xd9dbdd, platinum: 0xd4d6d8, yellowGold: 0xe7c27d };
function metal(kind = 'steel', finish = 'polished', rep) {
  const brushed = finish === 'brushed';
  return new THREE.MeshPhysicalMaterial({
    color: SPECS[kind], metalness: 1, roughness: brushed ? .3 : .055,
    roughnessMap: brushed ? brushTex(rep) : null,
    anisotropy: brushed ? .75 : 0, anisotropyRotation: 0,
    envMapIntensity: 1.15
  });
}
const lume = (c = 0xf2efe2) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: 0 });
const blackMat = (r = .35) => new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: r, metalness: .1, clearcoat: .6, clearcoatRoughness: .2 });
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transparent: true, opacity: .07, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.3, depthWrite: false, side: THREE.FrontSide });
const diamondMat = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .55, roughness: 0, flatShading: true, ior: 2.42, specularIntensity: 1, clearcoat: 1, envMapIntensity: 2.8, iridescence: .55, iridescenceIOR: 1.9 });
function baguetteGeo(w, l, d) { const g = extrude(shapeOf([V2(-w / 2, -l / 2), V2(w / 2, -l / 2), V2(w / 2, l / 2), V2(-w / 2, l / 2)]), d, Math.min(w, l) * .22, 1, 4); g.translate(0, 0, -d / 2); return g; }

// ————————————————————————————————————————— geometry tools
const V2 = (x, y) => new THREE.Vector2(x, y);
function hull(pts) {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y), cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function chaikin(pts, n = 2) {
  for (let k = 0; k < n; k++) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push(V2(a.x * .75 + b.x * .25, a.y * .75 + b.y * .25), V2(a.x * .25 + b.x * .75, a.y * .25 + b.y * .75)); } pts = o; }
  return pts;
}
const circlePts = (r, n = 96, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, i) => V2(cx + r * Math.cos(a0 + i * TAU / n), cy + r * Math.sin(a0 + i * TAU / n)));
// regular polygon with flats at the top (n sides, "radius" to the flats)
function polyFlat(n, rFlat, round = 0) { const R = rFlat / Math.cos(Math.PI / n); const pts = Array.from({ length: n }, (_, i) => V2(R * Math.sin((i + .5) * TAU / n), R * Math.cos((i + .5) * TAU / n))); return round ? chaikin(pts, round) : pts; }
function shapeOf(pts, holes = []) { const s = new THREE.Shape(pts); for (const h of holes) s.holes.push(new THREE.Path(h.slice().reverse())); return s; }
function extrude(shape, depth, bevel = 0, segs = 4, curve = 64) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segs, curveSegments: curve });
  g.translate(0, 0, bevel); g.computeVertexNormals(); return g;
}
// ExtrudeGeometry groups: 0 caps, 1 sides (incl. bevel) → [top material, edge material]
function slab(pts, z0, depth, mats, { bevel = .25, holes = [], segs = 4 } = {}) {
  const m = new THREE.Mesh(extrude(shapeOf(pts, holes), depth, bevel, segs), mats);
  m.position.z = z0; return m;
}
function lathe(profile, mat, segs = 160) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => V2(r, z)), segs);
  g.rotateX(Math.PI / 2); g.computeVertexNormals();
  mat.side = THREE.DoubleSide; // a ring is seen from inside as well as outside
  return new THREE.Mesh(g, mat);
}
// a side-profile (y,z) extruded across x, centred on x0
function sideExtrude(pts, x0, width, mat, bevel = .3) {
  const g = extrude(shapeOf(pts), width, bevel, 3, 24);
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  g.translate(x0 - width / 2, 0, 0); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
const cyl = (r, h, mat, seg = 48, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, mat); };

// ————————————————————————————————————————— dials (canvas, y-down, mm)
function dialTex(R, draw, size = TEX) {
  const c = canvas(size), g = c.getContext('2d'), k = size / (2 * R);
  g.setTransform(k, 0, 0, k, size / 2, size / 2); draw(g, R, k);
  return toTex(c);
}
const at = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r];
function ticks(g, r1, r2, n, w, col, every = 0, w2 = w, r3 = r2) {
  g.strokeStyle = col; g.lineCap = 'butt';
  for (let i = 0; i < n; i++) { const a = i * TAU / n, big = every && i % every === 0; g.lineWidth = big ? w2 : w; g.beginPath(); g.moveTo(...at(r1, a)); g.lineTo(...at(big ? r3 : r2, a)); g.stroke(); }
}
function textAround(g, items, r, font, col) { g.fillStyle = col; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, a] of items) { g.save(); g.translate(...at(r, a)); g.rotate(a); g.fillText(t, 0, 0); g.restore(); } }
function dialMesh(R, map, { normalMap = null, rough = .35, metal = .2, clear = .5, z = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 128), new THREE.MeshPhysicalMaterial({ map, normalMap, roughness: rough, metalness: metal, clearcoat: clear, clearcoatRoughness: .15 }));
  m.position.z = z; return m;
}
// applied baton index: polished frame with lume
function baton(len, w, frameMat, lumeCol, h = .35) {
  const g = new THREE.Group();
  const s = shapeOf(chaikin([V2(-w / 2, -len / 2), V2(w / 2, -len / 2), V2(w / 2, len / 2), V2(-w / 2, len / 2)], 1));
  g.add(new THREE.Mesh(extrude(s, h, .08, 2, 8), frameMat));
  if (lumeCol != null) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w * .5, len * .78), lume(lumeCol)); l.position.z = h + .01; g.add(l); }
  return g;
}
function ring(n, r, make, { from = 0, skip = [] } = {}) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { if (skip.includes(i)) continue; const a = from + i * TAU / n, m = make(i); m.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); m.rotation.z = -a; g.add(m); } return g; }
// hands — shapes point up (+y) from the pivot
function hand(pts, mat, z, lumePts = null, lumeCol = 0xf2efe2, h = .22) {
  const g = new THREE.Group(), m = new THREE.Mesh(extrude(shapeOf(pts), h, .05, 1, 8), mat);
  g.add(m);
  if (lumePts) { const l = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(lumePts)), lume(lumeCol)); l.position.z = h + .01; g.add(l); }
  g.position.z = z; return g;
}
const sword = (L, w, tail = 2) => [V2(0, L), V2(w / 2, L * .82), V2(w / 2, 0), V2(w * .3, -tail), V2(-w * .3, -tail), V2(-w / 2, 0), V2(-w / 2, L * .82)];
const stick = (L, w, tail = 0) => [V2(-w / 2, -tail), V2(w / 2, -tail), V2(w / 2, L), V2(-w / 2, L)];
function setTime(h, m, s, hands) { // catalogue time 10:10:35
  if (hands.h) hands.h.rotation.z = -((h % 12) + m / 60) / 12 * TAU;
  if (hands.m) hands.m.rotation.z = -(m + s / 60) / 60 * TAU;
  if (hands.s) hands.s.rotation.z = -s / 60 * TAU;
}

// ————————————————————————————————————————— bracelets and straps
// The closed wrist loop lives in the y–z plane; the watch sits on its front arc.
function wristLoop({ lugY, lugZ, ry = 27, rz = 21.5 }) {
  const p0 = Math.asin(Math.min(.98, lugY / ry)), zc = lugZ - rz * Math.cos(p0);
  const P = f => new THREE.Vector3(0, ry * Math.sin(f), zc + rz * Math.cos(f));
  // arc-length table from the 12 o'clock lug (f=p0) round the back to the 6 o'clock lug (f=TAU-p0)
  const N = 600, tab = [0]; let prev = P(p0);
  for (let i = 1; i <= N; i++) { const q = P(p0 + (TAU - 2 * p0) * i / N); tab.push(tab[i - 1] + q.distanceTo(prev)); prev = q; }
  const L = tab[N];
  const fAt = s => { let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; tab[mid] < s ? lo = mid : hi = mid; } const t = (s - tab[lo]) / (tab[hi] - tab[lo] || 1); return p0 + (TAU - 2 * p0) * (lo + t) / N; };
  const frame = s => { const f = fAt(s), pos = P(f); const T = new THREE.Vector3(0, ry * Math.cos(f), -rz * Math.sin(f)).normalize(); const X = new THREE.Vector3(1, 0, 0); const Nn = new THREE.Vector3().crossVectors(X, T).normalize(); return { pos, T, N: Nn, X }; };
  return { L, frame, zc, ry, rz };
}
function placeAlong(loop, s, obj) {
  const { pos, T, N, X } = loop.frame(s);
  obj.matrixAutoUpdate = true;
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, T, N));
  obj.position.copy(pos); return obj;
}
// link chain: `parts` = [{ geo, mat, x }] built in link-local space (x across, y along, z outward)
function chain(loop, pitch, makeLink, { taper = () => 1, start = 0, end = 0 } = {}) {
  const g = new THREE.Group(), L = loop.L - start - end, n = Math.round(L / pitch), p = L / n;
  for (let i = 0; i < n; i++) { const s = start + (i + .5) * p, link = makeLink(i, n, taper(s / loop.L)); g.add(placeAlong(loop, s, link)); }
  return g;
}
// a strap swept along the loop: rounded-rect section, width w(u), thickness t
function strapGeometry(loop, w0, w1, t, { s0 = 0, s1 = loop.L, steps = 220, corner = .9 } = {}) {
  const sec = []; const cr = Math.min(corner, t / 2);
  for (let i = 0; i < 4; i++) for (let j = 0; j <= 5; j++) { const a = i * Math.PI / 2 + j / 5 * Math.PI / 2; sec.push([Math.cos(a) * cr, Math.sin(a) * cr, i]); }
  const pos = [], uv = [], idx = [], K = sec.length;
  for (let i = 0; i <= steps; i++) {
    const s = s0 + (s1 - s0) * i / steps, u = s / loop.L;
    const mid = 1 - Math.abs(u - .5) * 2, width = w1 + (w0 - w1) * (1 - mid);
    const { pos: P, N, X } = loop.frame(s);
    for (let k = 0; k < K; k++) {
      const [cx, cy, q] = sec[k], sx = (q === 0 || q === 3) ? 1 : -1, sy = (q === 0 || q === 1) ? 1 : -1;
      const x = sx * (width / 2 - cr) + cx, y = sy * (t / 2 - cr) + cy;
      pos.push(P.x + X.x * x + N.x * y, P.y + X.y * x + N.y * y, P.z + X.z * x + N.z * y);
      uv.push(.5 + x / width, s / 40);
    }
  }
  for (let i = 0; i < steps; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K, c = a + K, d = b + K; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function leatherMats(base, { croc = false, stitch = '#e9e4d8' } = {}) {
  const S = 1024, c = canvas(S), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .06})`; g.fillRect(rnd() * S, rnd() * S, 2, 2); }
  g.strokeStyle = stitch; g.lineWidth = 6; g.setLineDash([22, 14]);
  for (const x of [S * .075, S * .925]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
  const map = toTex(c, { repeat: [1, 1] });
  const nrm = normalTex(512, (h, s) => {
    if (croc) { // rectangular scales, larger in the middle of the strap
      let y = 0; while (y < s) { const rh = 26 + rnd() * 16; let x = 30; while (x < s - 30) { const rw = (x > s * .3 && x < s * .7 ? 60 : 34) + rnd() * 12; h.fillStyle = '#b5b5b5'; h.beginPath(); h.roundRect(x + 3, y + 3, rw - 6, rh - 6, 7); h.fill(); x += rw; } y += rh; }
    } else for (let i = 0; i < 5000; i++) { const v = 100 + rnd() * 70 | 0; h.fillStyle = `rgb(${v},${v},${v})`; h.beginPath(); h.arc(rnd() * s, rnd() * s, 1 + rnd() * 3, 0, TAU); h.fill(); }
  }, croc ? 3 : 1.5, { repeat: [1, 1] });
  return new THREE.MeshPhysicalMaterial({ map, normalMap: nrm, roughness: croc ? .42 : .6, sheen: .4, sheenColor: 0xffffff, sheenRoughness: .6, clearcoat: croc ? .35 : 0, clearcoatRoughness: .4 });
}
function pinBuckle(loop, s, width, mat) {
  const g = new THREE.Group();
  const frame = sideExtrude([V2(-width / 2 - 1.4, 0), V2(width / 2 + 1.4, 0), V2(width / 2 + 1.4, 1.6), V2(-width / 2 - 1.4, 1.6)], 0, 1, mat);
  const outline = chaikin([V2(-width / 2 - 1.6, -4), V2(width / 2 + 1.6, -4), V2(width / 2 + 1.6, 7), V2(-width / 2 - 1.6, 7)], 2);
  const inner = chaikin([V2(-width / 2 + .2, -2.4), V2(width / 2 - .2, -2.4), V2(width / 2 - .2, 5.4), V2(-width / 2 + .2, 5.4)], 2);
  const b = slab(outline, 0, 1.6, [mat, mat], { bevel: .45, holes: [inner] }); g.add(b);
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(.45, 7, 4, 12), mat); tongue.position.set(0, 0, 1.4); g.add(tongue);
  frame.visible = false;
  return placeAlong(loop, s, g);
}

// ————————————————————————————————————————— the pieces
// common: case centre at the origin, dial normal +z, 12 o'clock +y.

function oysterCase({ R = 18.5, lugW = 20, lugY = 23.5, metalKind = 'steel', crownGuards = false, pushers = false, h = 12.5, crownR = 3.6 }) {
  const g = new THREE.Group(), pol = metal(metalKind, 'polished'), br = metal(metalKind, 'brushed', [1 / 4, 1 / 4]);
  // case middle, back and bezel seat as one lathe profile
  g.add(lathe([[0, -h * .52], [R * .62, -h * .52], [R * .78, -h * .47], [R * .86, -h * .42], [R * .92, -h * .3], [R, -h * .17], [R + .15, -h * .02], [R + .1, h * .14], [R - .6, h * .19], [R - .8, h * .2]], br));
  g.add(lathe([[R * .55, -h * .53], [R * .78, -h * .48], [R * .84, -h * .44]], pol)); // caseback chamfer
  // lugs: side profile (y,z) extruded across x
  for (const sy of [1, -1]) for (const sx of [1, -1]) {
    let pts = [V2(R - 3, h * .12), V2(lugY - 2, h * .05), V2(lugY + .8, -h * .05), V2(lugY + 1, -h * .22), V2(lugY - .5, -h * .33), V2(R - 3, -h * .33)];
    if (sy < 0) pts = pts.map(p => V2(-p.x, p.y)).reverse();
    g.add(sideExtrude(pts, sx * (lugW / 2 + 1.35), 2.7, [br, pol], .45));
  }
  if (crownGuards) g.add(slab(chaikin([V2(R - 2, -5.2), V2(R + 2.4, -4.6), V2(R + 2.9, 0), V2(R + 2.4, 4.6), V2(R - 2, 5.2)], 2), -h * .26, h * .36, [br, pol], { bevel: .5 }));
  // crown along +x, fluted
  const crown = new THREE.Group();
  const cb = cyl(crownR, 3.4, pol, 64); cb.rotation.y = Math.PI / 2; crown.add(cb);
  for (let i = 0; i < 36; i++) { const a = i * TAU / 36, f = new THREE.Mesh(new THREE.BoxGeometry(3.2, .42, .5), pol); f.position.set(0, Math.cos(a) * crownR, Math.sin(a) * crownR); f.rotation.x = -a; crown.add(f); }
  const tube = cyl(1.6, 2.4, pol); tube.rotation.y = Math.PI / 2; tube.position.x = -2.4; crown.add(tube);
  crown.position.set(R + (crownGuards ? 3.4 : 2.4), 0, -h * .08); g.add(crown);
  if (pushers) for (const a of [Math.PI / 6, -Math.PI / 6]) {
    const p = new THREE.Group(); const stem = cyl(1.1, 2.6, pol); stem.rotation.y = Math.PI / 2; const head = cyl(2.1, 2.2, pol, 48); head.rotation.y = Math.PI / 2; head.position.x = 2.3;
    p.add(stem, head); p.position.set(Math.cos(a) * (R + 1.3), Math.sin(a) * (R + 1.3), -h * .06); p.rotation.z = a; g.add(p);
  }
  return { group: g, pol, br };
}

// 1 · Rolex GMT-Master II “Pepsi”, 126710BLRO — black dial, red/blue bezel, Jubilee
function buildPepsi() {
  const R = 20, g = new THREE.Group(), { group: c, pol, br } = oysterCase({ R: 19.6, lugW: 20, lugY: 23.8, crownGuards: true, h: 12.2 }); g.add(c);
  const zTop = 12.2 * .2;
  // coin-edge bezel + ceramic insert
  g.add(lathe([[15.4, zTop], [19.4, zTop], [19.75, zTop + .5], [19.75, zTop + 1.9], [19.3, zTop + 2.25], [15.4, zTop + 2.25]], pol));
  for (let i = 0; i < 120; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.32, .5, 1.2), pol); const a = i * TAU / 120; b.position.set(Math.sin(a) * 19.8, Math.cos(a) * 19.8, zTop + 1.15); b.rotation.z = -a; g.add(b); }
  const insert = dialTex(19.2, (x, Rr) => {
    x.fillStyle = '#7a0f1a'; x.beginPath(); x.arc(0, 0, Rr, -Math.PI, 0); x.fill();
    x.fillStyle = '#1b2f7a'; x.beginPath(); x.arc(0, 0, Rr, 0, Math.PI); x.fill();
    const gr = x.createRadialGradient(-6, -8, 1, 0, 0, Rr); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = gr; x.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr);
    const nums = []; for (let i = 2; i < 24; i += 2) if (i !== 0) nums.push([String(i), i / 24 * TAU]);
    textAround(x, nums, 17.3, '600 2.25px "Helvetica Neue", Arial, sans-serif', '#e6e0d4');
    ticks(x, 18.4, 16.6, 24, .35, '#e6e0d4', 2, .1, 18.4);
    x.fillStyle = '#e6e0d4'; x.beginPath(); x.moveTo(0, -16.2); x.lineTo(1.3, -18.4); x.lineTo(-1.3, -18.4); x.closePath(); x.fill();
  });
  const ins = new THREE.Mesh(new THREE.RingGeometry(15.6, 19.2, 160, 1), new THREE.MeshPhysicalMaterial({ map: insert, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 }));
  fixRingUV(ins.geometry, 19.2); ins.position.z = zTop + 2.27; g.add(ins);
  // rehaut + dial
  g.add(lathe([[14.6, .3], [15.5, zTop + 2.2], [15.6, zTop + 2.2]], new THREE.MeshPhysicalMaterial({ color: 0x0c0d0f, roughness: .45, metalness: 0, clearcoat: .6 })));
  const dial = dialTex(14.6, (x, Rr) => {
    x.fillStyle = '#060708'; x.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr);
    ticks(x, 14.3, 13.5, 60, .14, '#e8e3d8', 5, .16, 13.5);
  });
  g.add(dialMesh(14.6, dial, { rough: .08, metal: 0, clear: 1, z: .3 }));
  const wg = metal('whiteGold', 'polished');
  // applied indices: circles, batons at 6/9, triangle at 12, date at 3
  const ind = new THREE.Group(); ind.position.z = .3;
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue; const a = i * TAU / 12, r = 11.7; let m;
    if (i === 0) { const s = shapeOf([V2(0, -1.8), V2(1.5, 1.2), V2(-1.5, 1.2)]); m = new THREE.Group(); m.add(new THREE.Mesh(extrude(s, .42, .1, 2, 4), wg)); const l = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf([V2(0, -1.1), V2(.95, .8), V2(-.95, .8)])), lume()); l.position.z = .43; m.add(l); }
    else if (i === 6 || i === 9) m = baton(3.6, 1.3, wg, 0xf2efe2, .42);
    else { m = new THREE.Group(); m.add(cyl(1.05, .42, wg, 40)); m.children[0].position.z = .21; const l = new THREE.Mesh(new THREE.CircleGeometry(.72, 40), lume()); l.position.z = .43; m.add(l); }
    m.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); m.rotation.z = -a; ind.add(m);
  }
  g.add(ind);
  // date window + cyclops
  const dw = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), new THREE.MeshBasicMaterial({ map: dialTex(2, (x) => { x.fillStyle = '#fafaf6'; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#111'; x.font = '700 2.1px "Helvetica Neue", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('20', 0, .1); }, 256) }));
  dw.position.set(11.3, 0, .32); g.add(dw);
  const wf = slab([V2(9.5, -1.5), V2(13.1, -1.5), V2(13.1, 1.5), V2(9.5, 1.5)], .3, .3, [wg, wg], { bevel: .08, holes: [[V2(9.7, -1.3), V2(12.9, -1.3), V2(12.9, 1.3), V2(9.7, 1.3)]] }); g.add(wf);
  // hands: Mercedes hour, sword minute, red GMT arrow, lollipop seconds
  const hh = { h: hand(mercedes(7.4), wg, .9, null), m: hand(sword(12.2, 1.4, 1.5), wg, 1.25, sword(10.4, .7, -1)), s: hand(stick(12.8, .32, 3.5), wg, 1.6) };
  const gmt = hand([V2(0, 13.6), V2(1.1, 11.6), V2(.25, 11.6), V2(.2, 0), V2(-.2, 0), V2(-.25, 11.6), V2(-1.1, 11.6)], new THREE.MeshPhysicalMaterial({ color: 0xb3121e, roughness: .25, clearcoat: 1 }), 1.08);
  const lol = cyl(.75, .22, wg); lol.position.set(0, 9.2, .11); hh.s.add(lol);
  setTime(10, 10, 35, hh); gmt.rotation.z = -(14.3 / 24) * TAU;
  g.add(hh.h, hh.m, hh.s, gmt, capCyl(wg, 1.3, 1.9));
  // crystal + cyclops
  const cr = lathe([[0, zTop + 2.45], [15.45, zTop + 2.42], [15.5, zTop + 2.3]], glassMat(), 96); g.add(cr);
  const cy = new THREE.Mesh(new THREE.SphereGeometry(4.6, 32, 16, 0, TAU, 0, .42), glassMat()); cy.scale.set(.78, .6, .45); cy.rotation.x = Math.PI / 2; cy.position.set(11.3, 0, zTop + 2.4 - 1.8); g.add(cy);
  // Jubilee: five-piece links, brushed outer, polished centre
  const loop = wristLoop({ lugY: 21.6, lugZ: -2.4 });
  g.add(chain(loop, 3.5, (i, n, k) => {
    const L = new THREE.Group(), w = Math.round((20 - (1 - Math.abs(k - .5) * 2) * 3) * 4) / 4;
    for (const sx of [-1, 1]) { const o = new THREE.Mesh(rbox(w * .24, 3.3, 2.7, .75), br); o.position.x = sx * w * .38; L.add(o); }
    for (const [x, y] of [[0, -.88], [-w * .17, .88], [w * .17, .88]]) { const m = new THREE.Mesh(rbox(w * .2, 1.62, 2.35, .7), pol); m.position.set(x, y, .2); L.add(m); }
    const bed = new THREE.Mesh(rbox(w * .55, 3.4, 1.4, .3), br); bed.position.z = -.5; L.add(bed);
    return L;
  }));
  g.add(claspBlock(loop, 18, br, pol));
  return { group: g, radius: 32 };
}
function capCyl(mat, r, z = 1.9) { const c = cyl(r, .6, mat, 40); c.position.z = z; return c; }
function mercedes(L) {
  const s = new THREE.Shape(); s.moveTo(-.45, -1.5); s.lineTo(.45, -1.5); s.lineTo(.45, L - 3.2); s.absarc(0, L - 2, 1.5, -Math.PI / 2 + .3, TAU - Math.PI / 2 - .3, false); s.lineTo(.25, L); s.lineTo(-.25, L); s.lineTo(-.45, L - 3.2); s.closePath();
  return s.getPoints(48);
}
function fixRingUV(geo, R) { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + .5, p.getY(i) / (2 * R) + .5); uv.needsUpdate = true; }
// round the edges of a box by pushing vertices toward a rounded box (cheap, smooth enough under PBR)
function rounded(box, r) {
  box.computeBoundingBox(); const b = box.boundingBox, h = new THREE.Vector3().subVectors(b.max, b.min).multiplyScalar(.5);
  const nb = new THREE.BoxGeometry(h.x * 2, h.y * 2, h.z * 2, 6, 6, 6); box.copy(nb);
  const p = box.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3(h.x - r, h.y - r, h.z - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-inner.x, Math.min(inner.x, v.x)), Math.max(-inner.y, Math.min(inner.y, v.y)), Math.max(-inner.z, Math.min(inner.z, v.z)));
    const d = v.clone().sub(c); if (d.lengthSq() > 0) d.setLength(r); p.setXYZ(i, c.x + d.x, c.y + d.y, c.z + d.z);
  }
  box.computeVertexNormals(); return box;
}
const RB = new Map();
function rbox(w, h, d, r) { const k = [w, h, d, r].map(v => v.toFixed(2)).join(); if (!RB.has(k)) RB.set(k, rounded(new THREE.BoxGeometry(w, h, d), Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01))); return RB.get(k); }
function claspBlock(loop, w, br, pol) {
  const g = new THREE.Group(); const b = new THREE.Mesh(rounded(new THREE.BoxGeometry(w, 30, 2.6), .9), br); g.add(b);
  const crown = new THREE.Mesh(rounded(new THREE.BoxGeometry(w * .42, 9, .6), .25), pol); crown.position.z = 1.4; g.add(crown);
  return placeAlong(loop, loop.L / 2, g);
}

// 2 · Rolex Cosmograph Daytona 6239 “Paul Newman” — steel, tachymeter, blue alligator
function buildPaulNewman() {
  const g = new THREE.Group(), { group: c, pol, br } = oysterCase({ R: 18.2, lugW: 19, lugY: 23, pushers: true, h: 12, crownR: 3.1 }); g.add(c);
  const zTop = 12 * .2;
  // steel tachymeter bezel, engraved
  const tachy = dialTex(18.6, (x, Rr) => {
    x.fillStyle = '#d3d6da'; x.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr);
    for (let i = 0; i < 900; i++) { const a = rnd() * TAU; x.strokeStyle = `rgba(255,255,255,${rnd() * .25})`; x.lineWidth = .03; x.beginPath(); x.arc(0, 0, 15 + rnd() * 3.6, a, a + .3); x.stroke(); }
    const vals = [400, 300, 250, 200, 180, 160, 150, 140, 130, 120, 110, 100, 90, 80, 75, 70, 65, 60];
    textAround(x, vals.map(v => [String(v), 3600 / v / 60 * TAU]), 16.9, '600 1.25px "Helvetica Neue", Arial', '#16181b');
    for (const v of vals) { const a = 3600 / v / 60 * TAU; x.strokeStyle = '#16181b'; x.lineWidth = .14; x.beginPath(); x.moveTo(...at(18.1, a)); x.lineTo(...at(17.6, a)); x.stroke(); }
  });
  g.add(lathe([[14.3, zTop], [18.25, zTop], [18.4, zTop + .6], [18.2, zTop + 1.3], [14.6, zTop + 1.3]], pol));
  const tb = new THREE.Mesh(new THREE.RingGeometry(14.7, 18.15, 160, 1), new THREE.MeshPhysicalMaterial({ map: tachy, metalness: 1, roughness: .26, color: 0xffffff }));
  fixRingUV(tb.geometry, 18.6); tb.position.z = zTop + 1.36; tb.rotation.x = 0; g.add(tb);
  g.add(lathe([[13.9, .3], [14.6, zTop + 1.4]], new THREE.MeshPhysicalMaterial({ color: 0xf0ece2, roughness: .5 })));
  const sub = [[-6.4, 0], [6.4, 0], [0, 6.2]];
  const dial = dialTex(14, (x, Rr) => {
    x.fillStyle = '#0d0d0e'; x.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr);
    // exotic outer track: cream with black seconds and red numerals
    x.fillStyle = '#f1ebdc'; x.beginPath(); x.arc(0, 0, Rr, 0, TAU); x.arc(0, 0, 11.6, 0, TAU, true); x.fill();
    ticks(x, 13.9, 12.9, 300, .04, '#141414', 5, .1, 12.5);
    textAround(x, [15, 30, 45, 60].map(v => [String(v), v / 60 * TAU]), 12.25, '600 .85px "Helvetica Neue", Arial', '#b2281c');
    x.strokeStyle = '#b2281c'; x.lineWidth = .1; x.beginPath(); x.arc(0, 0, 11.65, 0, TAU); x.stroke();
    for (const [sx, sy] of sub) {
      const yy = -sy; x.fillStyle = '#f1ebdc'; x.beginPath(); x.arc(sx, yy, 3.6, 0, TAU); x.fill();
      x.strokeStyle = '#16171a'; x.lineWidth = .08; for (let i = 0; i < 60; i++) { const a = i * TAU / 60, r2 = i % 5 ? 3.2 : 2.85; x.beginPath(); x.moveTo(sx + Math.sin(a) * 3.55, yy - Math.cos(a) * 3.55); x.lineTo(sx + Math.sin(a) * r2, yy - Math.cos(a) * r2); x.stroke(); }
      x.strokeStyle = '#16171a'; x.lineWidth = .06; x.beginPath(); x.arc(sx, yy, 2.4, 0, TAU); x.stroke();
    }
  });
  g.add(dialMesh(14, dial, { rough: .3, metal: 0, clear: .6, z: .3 }));
  // sub-dial counter rings (slightly sunk)
  for (const [sx, sy] of sub) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.62, .09, 8, 64), metal('steel', 'polished')); r.position.set(sx, sy, .32); g.add(r); }
  const pol2 = metal('steel', 'polished');
  const bt = ring(12, 10.4, () => baton(2.2, .6, pol2, 0xeae2cc, .3), { skip: [3, 6, 9] }); bt.position.z = .3; g.add(bt);
  const hh = { h: hand(stick(7.4, .95, 1.2), pol2, .8, stick(6.6, .45, -1), 0xeae2cc), m: hand(stick(11.8, .8, 1.4), pol2, 1.05, stick(11, .38, -1.2), 0xeae2cc) };
  setTime(10, 10, 35, hh); g.add(hh.h, hh.m);
  const chrono = hand(stick(13.4, .26, 3.6), pol2, 1.3); g.add(chrono);
  for (const [sx, sy] of sub) { const sh = hand(stick(3.2, .26, .7), new THREE.MeshPhysicalMaterial({ color: 0xf6f3ea, roughness: .3, metalness: .1 }), .55); sh.position.x = sx; sh.position.y = sy; sh.rotation.z = -rnd() * TAU; g.add(sh); const cap = cyl(.34, .3, pol2); cap.position.set(sx, sy, .7); g.add(cap); }
  g.add(capCyl(pol2, 1.2, 1.55));
  // vintage domed crystal
  g.add(lathe([[0, zTop + 3.1], [7, zTop + 2.85], [12, zTop + 2.25], [14.5, zTop + 1.5], [14.6, zTop + 1.2]], glassMat(), 96));
  // blue alligator strap and pin buckle
  const loop = wristLoop({ lugY: 21.2, lugZ: -2.3, ry: 26.5, rz: 21 });
  const strap = new THREE.Mesh(strapGeometry(loop, 19, 15.5, 3.4, { corner: 1.2 }), leatherMats('#1a2646', { croc: true, stitch: '#d9d4c6' }));
  g.add(strap);
  g.add(pinBuckle(loop, loop.L / 2 + 6, 15.5, pol));
  return { group: g, radius: 31 };
}

// 3 · Patek Philippe Nautilus 5711/1300A — olive dial, baguette bezel, 1-3-1 bracelet
function nautilusOutline(r = 19.4) { // rounded octagon, wider across 3–9
  const pts = []; for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8; const R = r / Math.cos(Math.PI / 8); pts.push(V2(Math.sin(a) * R * 1.0, Math.cos(a) * R * .95)); }
  return chaikin(pts, 3);
}
function buildNautilus() {
  const g = new THREE.Group(), pol = metal('steel', 'polished'), br = metal('steel', 'brushed', [1 / 5, 1 / 5]);
  // case middle with the ears at 3 and 9
  const earPts = [...nautilusOutline(19.6), V2(21.6, 8.4), V2(22.2, 6), V2(22.2, -6), V2(21.6, -8.4), V2(-21.6, 8.4), V2(-22.2, 6), V2(-22.2, -6), V2(-21.6, -8.4)];
  const body = chaikin(hull(earPts), 2);
  g.add(slab(body, -4.6, 5.6, [br, pol], { bevel: .9, segs: 5 }));
  g.add(slab(nautilusOutline(18.4), -5.6, 1.4, [pol, pol], { bevel: .5 }));
  // bezel: polished chamfered octagon; diamonds set in it
  const bez = nautilusOutline(19.2), hole = circlePts(15.6, 128);
  g.add(slab(bez, .8, 1.9, [pol, pol], { bevel: .7, holes: [hole], segs: 6 }));
  const dia = diamondMat(), setting = metal('whiteGold', 'polished');
  const bag = baguetteGeo(1.25, 3.6, .9);
  const R8 = 17.25 / Math.cos(Math.PI / 8);
  for (let s = 0; s < 8; s++) {
    const a0 = (s + .5) * TAU / 8, a1 = (s + 1.5) * TAU / 8, p0 = V2(Math.sin(a0) * R8, Math.cos(a0) * R8 * .95), p1 = V2(Math.sin(a1) * R8, Math.cos(a1) * R8 * .95);
    const n = 6; for (let k = 0; k < n; k++) {
      const t = (k + .5) / n, x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t, ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const d = new THREE.Mesh(bag, dia); d.position.set(x * .985, y * .985, 2.75); d.rotation.z = ang; d.scale.set((p0.distanceTo(p1) / n) * .9 / 1.25, .78, 1); g.add(d);
    }
  }
  // dial: olive sunburst with horizontal embossing
  const dial = dialTex(15.6, (x, Rr) => {
    const gr = x.createRadialGradient(-3, -4, 1, 0, 0, Rr); gr.addColorStop(0, '#6f7b50'); gr.addColorStop(.6, '#4f5a37'); gr.addColorStop(1, '#2d3420');
    x.fillStyle = gr; x.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr);
    for (let i = 0; i < 360; i++) { const a = i * TAU / 360; x.strokeStyle = `rgba(255,255,240,${i % 2 ? .012 : .03})`; x.lineWidth = .012; x.beginPath(); x.moveTo(0, 0); x.lineTo(...at(Rr, a)); x.stroke(); }
    ticks(x, 15.2, 14.6, 60, .08, 'rgba(240,236,220,.85)');
    x.fillStyle = 'rgba(240,236,220,.9)'; x.font = '500 .75px "Helvetica Neue", Arial'; x.textAlign = 'center'; x.fillText('AUTOMATIC', 0, -4.6);
  });
  const ribs = normalTex(1024, (h, s) => { for (let y = 0; y < s; y += 16) { const gr = h.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#4a4a4a'); gr.addColorStop(.35, '#d0d0d0'); gr.addColorStop(.65, '#d0d0d0'); gr.addColorStop(1, '#4a4a4a'); h.fillStyle = gr; h.fillRect(0, y, s, 16); } }, 4);
  g.add(dialMesh(15.6, dial, { normalMap: ribs, rough: .32, metal: .2, clear: .7, z: 1.15 }));
  const wg = metal('whiteGold', 'polished');
  // baguette hour markers, as on the 1300A
  const mk = new THREE.Group(); mk.position.z = 1.15;
  for (let i = 0; i < 12; i++) { if (i === 3) continue; const a = i * TAU / 12; const m = new THREE.Group(); const fr = baton(i === 0 ? 3.3 : 2.9, i === 0 ? 2 : 1.1, wg, null, .35); m.add(fr); const d = new THREE.Mesh(bag, dia); d.scale.set(.6, .6, .45); d.position.z = .4; m.add(d); if (i === 0) { const d2 = d.clone(); d.position.x = -.45; d2.position.x = .45; m.add(d2); } m.position.set(Math.sin(a) * 12.4, Math.cos(a) * 12.4, 0); m.rotation.z = -a; mk.add(m); }
  g.add(mk);
  const dw = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2), new THREE.MeshBasicMaterial({ map: dialTex(2, (x) => { x.fillStyle = '#f5f3ec'; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#1a1a1a'; x.font = '600 2px "Helvetica Neue", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('20', 0, .1); }, 256) }));
  dw.position.set(12.3, 0, 1.17); g.add(dw);
  const hh = { h: hand(sword(8.6, 1.7, 1.6), wg, 1.7, sword(7, .8, -1.5)), m: hand(sword(13, 1.45, 1.6), wg, 2, sword(11.4, .7, -1.5)), s: hand(stick(13.6, .28, 3.4), wg, 2.3) };
  setTime(10, 10, 35, hh); g.add(hh.h, hh.m, hh.s, capCyl(wg, 1.6, 2.6));
  g.add(lathe([[0, 3.25], [15.8, 3.1], [15.9, 2.6]], glassMat(), 96));
  // 1-3-1 bracelet: brushed outer links, polished narrow links around a brushed centre
  const loop = wristLoop({ lugY: 20.4, lugZ: -2.6, ry: 26.5, rz: 22 });
  const outer = rounded(new THREE.BoxGeometry(6.2, 5.2, 3.6), 1), mid = rounded(new THREE.BoxGeometry(1.4, 5.2, 3.2), .6), ctr = rounded(new THREE.BoxGeometry(6.4, 5.2, 3.3), .9);
  g.add(chain(loop, 5.6, (i, n, k) => {
    const L = new THREE.Group(), w = 26 - Math.min(1, Math.abs(k - .5) * 2) * 0 - (1 - Math.abs(k - .5) * 2) * 6;
    const sc = w / 26;
    for (const sx of [-1, 1]) { const o = new THREE.Mesh(outer, br); o.position.x = sx * 9.8 * sc; o.scale.x = sc; L.add(o); const m = new THREE.Mesh(mid, pol); m.position.set(sx * 5.9 * sc, 0, -.1); L.add(m); }
    const c2 = new THREE.Mesh(ctr, br); c2.scale.x = sc; L.add(c2); return L;
  }, { start: 2.5, end: 2.5 }));
  // first link sits in the case: polished curved end piece
  g.add(claspBlock(loop, 20, br, pol));
  return { group: g, radius: 32 };
}

// 4 · Audemars Piguet Royal Oak Extra-Thin “Jumbo” 15202 — salmon tapisserie, octagon, screws
function buildRoyalOak() {
  const g = new THREE.Group(), pol = metal('whiteGold', 'polished'), br = metal('whiteGold', 'brushed', [1 / 4, 1 / 4]);
  const pts = [...circlePts(19.5, 64), V2(13.4, 23), V2(-13.4, 23), V2(13.4, -23), V2(-13.4, -23), V2(15.5, 17), V2(-15.5, 17), V2(15.5, -17), V2(-15.5, -17)];
  g.add(slab(chaikin(hull(pts), 1), -4.2, 4.6, [br, pol], { bevel: .6 }));
  g.add(slab(circlePts(17.5, 96), -5.1, 1.2, [pol, pol], { bevel: .4 })); // caseback
  // the gasket (visible dark ring) and the octagonal bezel
  g.add(slab(polyFlat(8, 18.9, 0), .2, .5, [0,0].map(() => new THREE.MeshPhysicalMaterial({ color: 0x3a3c40, roughness: .5, metalness: .3 })), { bevel: .1, holes: [circlePts(15.3, 128)] }));
  const bez = slab(polyFlat(8, 18.4, 0), .7, 1.6, [br, pol], { bevel: .55, holes: [circlePts(15.1, 128)], segs: 5 }); g.add(bez);
  // eight hexagonal screws, slots aligned to the centre
  const hexMat = metal('whiteGold', 'polished');
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * TAU / 8, R = 16.9 / Math.cos(Math.PI / 8) * .93, s = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, .5, 6), hexMat); head.rotation.x = Math.PI / 2; head.rotation.y = a; s.add(head);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(1.15, .16, .2), blackMat(.6)); slot.position.z = .2; slot.rotation.z = -a; s.add(slot);
    s.position.set(Math.sin(a) * R, Math.cos(a) * R, 2.5); g.add(s);
  }
  // salmon Petite Tapisserie
  const dial = dialTex(15, (x, Rr) => {
    const gr = x.createRadialGradient(-2, -3, 1, 0, 0, Rr); gr.addColorStop(0, '#e9b98f'); gr.addColorStop(1, '#c98f68'); x.fillStyle = gr; x.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr);
    x.fillStyle = '#c98f68'; x.beginPath(); x.arc(0, 0, Rr, 0, TAU); x.arc(0, 0, 13.4, 0, TAU, true); x.fill();
    ticks(x, 14.8, 13.7, 60, .08, '#5b3a24', 5, .1);
  });
  const tap = normalTex(1024, (h, s) => { const n = 64, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x0 = i * q, y0 = j * q; const grd = h.createLinearGradient(x0, y0, x0 + q, y0 + q); grd.addColorStop(0, '#f2f2f2'); grd.addColorStop(1, '#5a5a5a'); h.fillStyle = grd; h.fillRect(x0 + 1.5, y0 + 1.5, q - 3, q - 3); h.fillStyle = '#202020'; h.fillRect(x0, y0, q, 1.5); h.fillRect(x0, y0, 1.5, q); } }, 3);
  g.add(dialMesh(15, dial, { normalMap: tap, rough: .38, metal: .25, clear: .5, z: .6 }));
  const wg = metal('whiteGold', 'polished');
  const bt = ring(12, 11.2, i => baton(i === 0 ? 4 : 3.6, i === 0 ? 1.5 : .95, wg, 0xf4f1e6, .38), { skip: [3] }); bt.position.z = .6; g.add(bt);
  const dw = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), new THREE.MeshBasicMaterial({ map: dialTex(2, (x) => { x.fillStyle = '#f7f4ee'; x.fillRect(-2, -2, 4, 4); x.fillStyle = '#222'; x.font = '600 1.9px "Helvetica Neue", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('20', 0, .1); }, 256) }));
  dw.position.set(11.4, 0, .62); g.add(dw);
  const hh = { h: hand(stick(8, 1.5, 1.6), wg, 1.1, stick(7, .7, -1)), m: hand(stick(12.6, 1.25, 1.6), wg, 1.35, stick(11.6, .6, -1)) };
  setTime(10, 10, 35, hh); g.add(hh.h, hh.m, capCyl(wg, 1.5, 1.6));
  g.add(lathe([[0, 2.45], [15.2, 2.42], [15.3, 2]], glassMat(), 96));
  // integrated bracelet: wide trapezoid links alternating with small polished bridges, tapering
  const loop = wristLoop({ lugY: 22.4, lugZ: -2.1, ry: 27, rz: 21.5 });
  g.add(chain(loop, 6.6, (i, n, k) => {
    const L = new THREE.Group(), taper = 1 - (1 - Math.abs(k - .5) * 2) * .32, w = Math.round(26.5 * taper * 4) / 4;
    const b = new THREE.Mesh(rbox(w, 4.6, 3.1, .8), br); b.position.y = .8; L.add(b);
    for (const sx of [-1, 1]) { const s2 = new THREE.Mesh(rbox(w * .3, 1.7, 2.3, .6), pol); s2.position.set(sx * w * .27, -2.45, -.25); L.add(s2); }
    return L;
  }, { start: .5, end: .5 }));
  g.add(claspBlock(loop, 17, br, pol));
  return { group: g, radius: 32 };
}

// 0 · Audemars Piguet Royal Oak Flying Tourbillon, steel, salmon dial with Eastern Arabic
// numerals — the hero piece. Built to the photograph His Highness was seen wearing:
// polar "tunnel" guilloché, applied numerals cut from the Amiri font, and a flying
// tourbillon at six whose cage turns once a minute while the balance beats at 3 Hz.
function glyphShapes(ch, size) {
  const G = GLYPHS[ch], k = size / 1000, sp = new THREE.ShapePath(), tok = G.d.match(/[MLQCZ]|-?[\d.]+/g); let i = 0, c = 'M';
  const n = () => +tok[i++] * k, ny = () => -tok[i++] * k;
  while (i < tok.length) {
    if (/[MLQCZ]/.test(tok[i])) c = tok[i++];
    if (c === 'M') sp.moveTo(n(), ny()); else if (c === 'L') sp.lineTo(n(), ny());
    else if (c === 'Q') sp.quadraticCurveTo(n(), ny(), n(), ny());
    else if (c === 'C') sp.bezierCurveTo(n(), ny(), n(), ny(), n(), ny());
    else if (c === 'Z') { const sub = sp.currentPath; if (sub) sub.autoClose = true; }
  }
  return { shapes: sp.toShapes(true), w: (G.bb[2] - G.bb[0]) * k, x0: G.bb[0] * k, cy: -(G.bb[1] + G.bb[3]) / 2 * k };
}
// a numeral in applied, polished metal; digits run left to right
function numeral(str, size, mat) {
  const g = new THREE.Group(), parts = [...str].map(ch => glyphShapes(ch, size)), gap = size * .06;
  let x = 0; const total = parts.reduce((s, p) => s + p.w, 0) + gap * (parts.length - 1);
  for (const p of parts) {
    const geo = new THREE.ExtrudeGeometry(p.shapes, { depth: .26, bevelEnabled: true, bevelThickness: .1, bevelSize: .055, bevelSegments: 3, curveSegments: 10 });
    geo.translate(-total / 2 + x - p.x0, -p.cy, 0); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat)); x += p.w + gap;
  }
  return g;
}
function gearShape(r, teeth, depth = .32, holes = []) {
  const pts = []; for (let i = 0; i < teeth * 4; i++) { const a = i * TAU / (teeth * 4), q = i % 4; const rr = q === 1 || q === 2 ? r : r - depth; pts.push(V2(Math.cos(a) * rr, Math.sin(a) * rr)); }
  return shapeOf(pts, holes);
}
function buildRoyalOakTourbillon() {
  const g = new THREE.Group(), pol = metal('steel', 'polished'), br = metal('steel', 'brushed', [1 / 4, 1 / 4]);
  // ——— case, gasket, bezel, screws (41 mm)
  const pts = [...circlePts(19.5, 64), V2(13.4, 23), V2(-13.4, 23), V2(13.4, -23), V2(-13.4, -23), V2(15.5, 17), V2(-15.5, 17), V2(15.5, -17), V2(-15.5, -17)];
  g.add(slab(chaikin(hull(pts), 1), -4.6, 5, [br, pol], { bevel: .6, holes: [circlePts(15.6, 160)] }));
  g.add(slab(circlePts(17.5, 96), -5.5, 1.2, [pol, pol], { bevel: .4 }));
  const mvt = new THREE.Mesh(new THREE.CircleGeometry(15.7, 96), new THREE.MeshPhysicalMaterial({ color: 0x24262a, metalness: .8, roughness: .45 })); mvt.position.z = -3.3; g.add(mvt);
  g.add(lathe([[15.65, -3.3], [15.65, .5]], new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, metalness: .6, roughness: .5 }), 160));
  g.add(slab(polyFlat(8, 18.9, 0), .2, .5, [0, 0].map(() => new THREE.MeshPhysicalMaterial({ color: 0x1c1d20, roughness: .55, metalness: .2 })), { bevel: .1, holes: [circlePts(15.3, 128)] }));
  g.add(slab(polyFlat(8, 18.4, 0), .7, 1.6, [br, pol], { bevel: .55, holes: [circlePts(15.1, 128)], segs: 5 }));
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * TAU / 8, R = 16.9 / Math.cos(Math.PI / 8) * .93, s = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, .5, 6), pol); head.rotation.x = Math.PI / 2; head.rotation.y = a; s.add(head);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(1.15, .16, .2), blackMat(.6)); slot.position.z = .2; slot.rotation.z = -a; s.add(slot);
    s.position.set(Math.sin(a) * R, Math.cos(a) * R, 2.5); g.add(s);
  }
  // crown with flutes, and its guard collar
  const crown = new THREE.Group(); const cb = cyl(2.7, 3, pol, 10); cb.rotation.y = Math.PI / 2; crown.add(cb);
  const tube = cyl(1.4, 2, pol, 32); tube.rotation.y = Math.PI / 2; tube.position.x = -2.2; crown.add(tube);
  crown.position.set(21.2, 0, -1.6); g.add(crown);
  // ——— dial: polar "tunnel" guilloché, salmon, with the tourbillon aperture at six
  const R = 15.1, AX = 0, AY = -7.8, AR = 5.6;
  const SZ = MOBILE ? 1536 : 3072, N = 48, Q = 1 + TAU / N;
  const hCan = canvas(SZ), hc = hCan.getContext('2d'), hd = hc.createImageData(SZ, SZ), cCan = canvas(SZ), cc = cCan.getContext('2d'), cd = cc.createImageData(SZ, SZ);
  for (let py = 0; py < SZ; py++) for (let px = 0; px < SZ; px++) {
    const x = (px + .5) / SZ * 2 * R - R, y = R - (py + .5) / SZ * 2 * R, r = Math.hypot(x, y), i = (py * SZ + px) * 4;
    let hgt = 0, lit = 0;
    if (r > .9 && r < 13.9) {
      const u = (Math.atan2(y, x) / TAU * N + N) % 1, v = (Math.log(r / .9) / Math.log(Q)) % 1;
      const e = Math.min(u, 1 - u, v, 1 - v); hgt = Math.min(1, Math.max(0, (e - .06) / .14)); lit = e;
    } else if (r >= 13.9) hgt = .55;
    const hv = hgt * 255 | 0; hd.data[i] = hd.data[i + 1] = hd.data[i + 2] = hv; hd.data[i + 3] = 255;
    // colour: warm salmon, grooves a shade deeper, a soft bloom toward the centre
    const bloom = Math.max(0, 1 - r / 15) * 18, groove = hgt < .5 ? 22 * (1 - hgt * 2) : 0;
    cd.data[i] = Math.min(255, 226 + bloom - groove * .6); cd.data[i + 1] = Math.min(255, 150 + bloom * .7 - groove); cd.data[i + 2] = Math.min(255, 118 + bloom * .5 - groove); cd.data[i + 3] = 255;
  }
  hc.putImageData(hd, 0, 0); cc.putImageData(cd, 0, 0);
  cc.save(); cc.setTransform(SZ / (2 * R), 0, 0, SZ / (2 * R), SZ / 2, SZ / 2);
  cc.strokeStyle = 'rgba(120,70,48,.55)'; cc.lineWidth = .05; cc.beginPath(); cc.arc(0, 0, 14.05, 0, TAU); cc.stroke();
  for (let k = 0; k < 60; k++) { const a = k * TAU / 60; cc.lineWidth = k % 5 ? .05 : .09; cc.beginPath(); cc.moveTo(...at(14.15, a)); cc.lineTo(...at(k % 5 ? 14.6 : 14.85, a)); cc.stroke(); }
  cc.fillStyle = 'rgba(95,55,38,.8)'; cc.font = '500 .55px "Helvetica Neue", Arial'; cc.textAlign = 'center'; cc.fillText('SWISS MADE', 0, 14.55 - .05);
  cc.restore();
  const hTex = (() => { // height → normal
    const src = hd.data, out = hc.createImageData(SZ, SZ), o = out.data, H = (x, y) => src[(Math.min(SZ - 1, Math.max(0, y)) * SZ + Math.min(SZ - 1, Math.max(0, x))) * 4] / 255, s = 2.2;
    for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * s, dy = (H(x, y + 1) - H(x, y - 1)) * s, l = Math.hypot(dx, dy, 1), i = (y * SZ + x) * 4; o[i] = (-dx / l * .5 + .5) * 255; o[i + 1] = (dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255; }
    hc.putImageData(out, 0, 0); return toTex(hCan, { srgb: false });
  })();
  const dshape = shapeOf(circlePts(R, 192), [circlePts(AR, 96, AX, AY)]), dgeo = new THREE.ShapeGeometry(dshape, 24);
  fixRingUV(dgeo, R);
  const dialMat = new THREE.MeshPhysicalMaterial({ map: toTex(cCan), normalMap: hTex, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .3, metalness: .45, clearcoat: .55, clearcoatRoughness: .12, sheen: .3, sheenColor: 0xffd2b0 });
  const dial = new THREE.Mesh(dgeo, dialMat); dial.position.z = .55; g.add(dial);
  // polished flange between dial and bezel
  g.add(lathe([[14.95, .55], [15.25, 1.3], [15.35, 1.3]], pol, 160));
  // ——— applied Eastern Arabic numerals, upright; six and seven give way to the tourbillon
  const wg = metal('whiteGold', 'polished');
  const nums = new THREE.Group(); nums.position.z = .56;
  const AR_D = '٠١٢٣٤٥٦٧٨٩', toAr = n => String(n).replace(/\d/g, d => AR_D[d]);
  for (let hr = 1; hr <= 12; hr++) {
    if (hr === 6) continue;
    const side = hr === 5 || hr === 7, a = hr / 12 * TAU + (hr === 5 ? -.1 : hr === 7 ? .1 : 0), rr = side ? 12.5 : 11.55, m = numeral(toAr(hr), side ? 3.1 : hr >= 10 ? 3.5 : 3.7, wg);
    m.position.set(Math.sin(a) * rr, Math.cos(a) * rr, 0); nums.add(m);
  }
  g.add(nums);
  // ——— hands: faceted batons in white gold, at the catalogue's ten past ten
  const faceted = (L, w, tail) => { const s = shapeOf([V2(0, L + .4), V2(w / 2, L - .3), V2(w / 2, 0), V2(w * .35, -tail), V2(-w * .35, -tail), V2(-w / 2, 0), V2(-w / 2, L - .3)]); const geo = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelThickness: .16, bevelSize: w * .42, bevelSegments: 1, curveSegments: 4 }); geo.computeVertexNormals(); return geo; };
  const hh = { h: new THREE.Group().add(new THREE.Mesh(faceted(8.4, 1.25, 1.5), wg)), m: new THREE.Group().add(new THREE.Mesh(faceted(12.9, 1.05, 1.6), wg)) };
  hh.h.position.z = 1.25; hh.m.position.z = 1.6; setTime(10, 10, 0, hh); g.add(hh.h, hh.m, capCyl(wg, .95, 1.95));
  // ——— movement visible through the aperture
  const plateMat = new THREE.MeshPhysicalMaterial({ color: 0x2c2e33, metalness: .85, roughness: .38, normalMap: normalTex(512, (h2, s2) => { for (let k = 0; k < 900; k++) { const x = rnd() * s2, y = rnd() * s2, r = 10 + rnd() * 8, grd = h2.createRadialGradient(x, y, 0, x, y, r); grd.addColorStop(0, '#9a9a9a'); grd.addColorStop(.8, '#6a6a6a'); grd.addColorStop(1, 'rgba(128,128,128,0)'); h2.fillStyle = grd; h2.beginPath(); h2.arc(x, y, r, 0, TAU); h2.fill(); } }, 2, { repeat: [1 / 6, 1 / 6] }) });
  const well = lathe([[AR + .05, .55], [AR + .05, -3.2], [0, -3.2]], plateMat, 96); well.position.set(AX, AY, 0); g.add(well);
  const bevelRing = lathe([[AR - .02, .56], [AR + .45, .95], [AR + .6, .95]], pol, 128); bevelRing.position.set(AX, AY, 0); g.add(bevelRing);
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe8c78c, metalness: 1, roughness: .18 });
  const fixedWheel = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(5.3, 74, .22, [circlePts(4.6, 120)]), { depth: .35, bevelEnabled: false, curveSegments: 4 }), gold);
  fixedWheel.position.set(AX, AY, -2.2); g.add(fixedWheel);
  // the cage: lower frame, three polished arms (flying — no bridge above), balance, escapement
  const cage = new THREE.Group(); cage.position.set(AX, AY, -1.2); g.add(cage);
  const steelPol = metal('steel', 'polished'), ruby = new THREE.MeshPhysicalMaterial({ color: 0xd81b55, roughness: .05, metalness: 0, transmission: .35, thickness: .5, clearcoat: 1, emissive: 0x3a0010 });
  cage.scale.setScalar(.9);
  cage.add(lathe([[4.25, -.9], [4.6, -.9], [4.6, -.55], [4.25, -.55]], steelPol, 96));
  for (let k = 0; k < 3; k++) {
    const a = k * TAU / 3 + Math.PI / 2, armG = new THREE.Group(); armG.rotation.z = a;
    const arm = slab(chaikin([V2(0, -.42), V2(4.9, -.3), V2(5.25, 0), V2(4.9, .3), V2(0, .42)], 2), 1.15, .38, [steelPol, steelPol], { bevel: .12 }); armG.add(arm);
    const pad = cyl(.62, .4, steelPol, 32); pad.position.set(4.95, 0, 1.34); armG.add(pad);
    const scr = cyl(.36, .28, steelPol, 24); scr.position.set(4.95, 0, 1.6); armG.add(scr);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(.55, .09, .1), blackMat(.7)); slot.position.set(4.95, 0, 1.75); slot.rotation.z = k; armG.add(slot);
    const post = cyl(.26, 2.1, steelPol, 16); post.position.set(4.42, 0, .25); armG.add(post);
    cage.add(armG);
  }
  const hub = cyl(1.05, .5, steelPol, 48); hub.position.z = 1.4; cage.add(hub);
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(.42, 32, 16, 0, TAU, 0, Math.PI / 2), ruby); jewel.rotation.x = Math.PI / 2; jewel.position.z = 1.62; cage.add(jewel);
  // balance wheel: gold rim with two arms and eight timing screws; blued hairspring
  const balance = new THREE.Group(); balance.position.z = .15; cage.add(balance);
  balance.add(new THREE.Mesh(new THREE.TorusGeometry(3.25, .2, 12, 96), gold));
  for (const a of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.BoxGeometry(6.4, .34, .18), gold); b.rotation.z = a / 2; balance.add(b); }
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8, sc = cyl(.22, .34, gold, 12); sc.rotation.z = a; sc.rotation.y = Math.PI / 2; sc.position.set(Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0); balance.add(sc); }
  const springPts = []; for (let k = 0; k <= 520; k++) { const t = k / 520, a = t * 11 * TAU, r = .45 + t * 1.55; springPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, .32)); }
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 1200, .022, 5, false), new THREE.MeshPhysicalMaterial({ color: 0x33427a, metalness: .9, roughness: .3 }));
  cage.add(spring);
  const esc = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(1.15, 15, .3, [circlePts(.6, 24)]), { depth: .2, bevelEnabled: false }), steelPol); esc.position.set(-2.4, -1.4, -.5); cage.add(esc);
  const fork = slab([V2(-.2, -1.5), V2(.2, -1.5), V2(.25, 1.5), V2(-.25, 1.5)], -.2, .18, [steelPol, steelPol], { bevel: 0 }); fork.position.set(-1.2, -.9, 0); fork.rotation.z = .9; cage.add(fork);
  // ——— crystal
  g.add(lathe([[0, 2.45], [15.2, 2.42], [15.3, 2]], glassMat(), 96));
  // ——— bracelet
  const loop = wristLoop({ lugY: 22.4, lugZ: -2.3, ry: 27, rz: 21.5 });
  g.add(chain(loop, 6.6, (i, n, k) => {
    const L = new THREE.Group(), taper = 1 - (1 - Math.abs(k - .5) * 2) * .32, w = Math.round(26.5 * taper * 4) / 4;
    const b = new THREE.Mesh(rbox(w, 4.6, 3.1, .8), br); b.position.y = .8; L.add(b);
    for (const sx of [-1, 1]) { const s2 = new THREE.Mesh(rbox(w * .3, 1.7, 2.3, .6), pol); s2.position.set(sx * w * .27, -2.45, -.25); L.add(s2); }
    return L;
  }, { start: .5, end: .5 }));
  g.add(claspBlock(loop, 17, br, pol));
  g.scale.setScalar(41 / 39);
  // ——— motion: cage turns once a minute; balance at 21,600 vph (3 Hz); escape wheel steps with it
  let t0 = null;
  const tick = t => {
    if (t0 === null) t0 = t; const s = t - t0;
    cage.rotation.z = -s / 60 * TAU;
    balance.rotation.z = 1.75 * Math.sin(s * TAU * 3);
    spring.rotation.z = balance.rotation.z * .55; spring.scale.setScalar(1 + .025 * Math.sin(s * TAU * 3));
    esc.rotation.z = -Math.floor(s * 6) / 15 * TAU / 2;
    fork.rotation.z = .9 + .12 * Math.sign(Math.sin(s * TAU * 3));
  };
  return { group: g, radius: 33, tick };
}

// 5 · Richard Mille RM 67-02 — Quartz TPT tonneau, skeleton calibre, rubber strap
function tonneau(a, b, n = 3.2, N = 160, bulge = .06) {
  return Array.from({ length: N }, (_, i) => { const t = i * TAU / N, c = Math.cos(t), s = Math.sin(t); const x = a * Math.sign(c) * Math.abs(c) ** (2 / n) * (1 + bulge * (1 - s * s)), y = b * Math.sign(s) * Math.abs(s) ** (2 / n); return V2(x, y); });
}
function buildRM() {
  const g = new THREE.Group();
  // Quartz TPT: white layers with grey striations
  const S = 1024, c = canvas(S), x = c.getContext('2d'); x.fillStyle = '#f2f1ee'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) { const y = rnd() * S, amp = 2 + rnd() * 5, f = .006 + rnd() * .012, ph = rnd() * 6, v = 175 + rnd() * 45 | 0; x.strokeStyle = `rgba(${v},${v},${v + 3},${.18 + rnd() * .3})`; x.lineWidth = .5 + rnd() * 1.1; x.beginPath(); for (let px = 0; px <= S; px += 8) x.lineTo(px, y + Math.sin(px * f + ph) * amp); x.stroke(); }
  const qtpt = new THREE.MeshPhysicalMaterial({ map: toTex(c, { repeat: [1 / 30, 1 / 30] }), roughness: .38, metalness: 0, clearcoat: .55, clearcoatRoughness: .25 });
  const ti = new THREE.MeshPhysicalMaterial({ color: 0xa9adb2, metalness: 1, roughness: .36 });
  const a = 19.35, b = 23.6;
  const inner0 = tonneau(a - 4.6, b - 4.8, 3.6, 160, .04);
  g.add(slab(tonneau(a, b), -4.4, 4.2, [qtpt, qtpt], { bevel: 1.4, segs: 6, holes: [inner0] }));
  g.add(slab(tonneau(a - .8, b - .8), -5.4, 1.4, [qtpt, qtpt], { bevel: .6 }));
  const inner = tonneau(a - 4.6, b - 4.8, 3.6, 160, .04);
  g.add(slab(tonneau(a - .4, b - .4), -.4, 2.4, [qtpt, qtpt], { bevel: 1, holes: [inner], segs: 5 }));
  // spline screws in the bezel
  const scr = metal('steel', 'polished');
  const screwLine = tonneau(a - 2.4, b - 2.4, 3.2, 160);
  for (let i = 0; i < 8; i++) {
    const p = screwLine[Math.round(i * 20) % 160], s = new THREE.Group(); const hd = cyl(1.05, .45, ti, 5); hd.rotation.z = i; s.add(hd); const r = cyl(1.3, .2, scr, 40); r.position.z = -.25; s.add(r);
    s.position.set(p.x, p.y, 2.2); g.add(s);
  }
  // the movement: dark baseplate, gears, then skeletonised bridges
  const plate = slab(inner, -2.2, .6, [0,0].map(() => new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: .8, roughness: .45 })), { bevel: .1 }); g.add(plate);
  const gearMat = metal('steel', 'polished'), redMat = new THREE.MeshPhysicalMaterial({ color: 0xc1121f, roughness: .3, clearcoat: 1 }), blueMat = new THREE.MeshPhysicalMaterial({ color: 0x1d3e9c, roughness: .3, clearcoat: 1 });
  for (const [gx, gy, gr] of [[-5, -8, 4.6], [5.5, -6.8, 3.4], [0, 8.5, 3.9], [-7, 5, 2.6], [7.5, 6.5, 2.8]]) {
    const teeth = Math.round(gr * 9), pts = []; for (let i = 0; i < teeth * 2; i++) pts.push(V2(Math.cos(i * Math.PI / teeth) * (i % 2 ? gr : gr - .35), Math.sin(i * Math.PI / teeth) * (i % 2 ? gr : gr - .35)));
    const m = slab(pts, -1.5, .4, [gearMat, gearMat], { bevel: 0, holes: [circlePts(gr * .7, 48)] }); m.position.x = gx; m.position.y = gy; g.add(m);
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.4, gr * 1.4, .35), gearMat); sp.position.set(gx, gy, -1.3); sp.rotation.z = k * Math.PI / 4; g.add(sp); }
  }
  // bridges: a sculpted X in grade-5 titanium with the French colours
  const bridge = (w, L, ang, mat, z) => { const m = new THREE.Mesh(rounded(new THREE.BoxGeometry(w, L, .9), .35), mat); m.rotation.z = ang; m.position.z = z; return m; };
  g.add(bridge(3.2, 34, .62, ti, -.4), bridge(3.2, 34, -.62, ti, -.2));
  g.add(bridge(1.1, 26, .62, blueMat, .15), bridge(1.1, 26, -.62, redMat, .3));
  const rim = slab(tonneau(a - 4.6, b - 4.8, 3.6, 160, .04), -.9, .8, [ti, ti], { bevel: .2, holes: [tonneau(a - 6.2, b - 6.4, 3.6, 160, .04)] }); g.add(rim);
  // flange numerals
  const flangeTex = dialTex(b, (x2) => { x2.clearRect(-b, -b, 2 * b, 2 * b); x2.fillStyle = '#f2f2f2'; x2.font = '700 2.3px "Helvetica Neue", Arial'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; for (const [t, xx, yy] of [['12', 0, -16.1], ['3', 12.6, 0], ['6', 0, 16.1], ['9', -12.6, 0]]) x2.fillText(t, xx, yy); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * b, 2 * b), new THREE.MeshBasicMaterial({ map: flangeTex, transparent: true })); fl.position.z = .55; g.add(fl);
  const hh = { h: hand([V2(-.9, -1.4), V2(.9, -1.4), V2(.5, 8.6), V2(-.5, 8.6)], new THREE.MeshPhysicalMaterial({ color: 0xe8e8e8, metalness: .9, roughness: .2 }), 1.2, [V2(-.3, 1), V2(.3, 1), V2(.25, 7.6), V2(-.25, 7.6)], 0xffffff), m: hand([V2(-.75, -1.6), V2(.75, -1.6), V2(.4, 13.2), V2(-.4, 13.2)], new THREE.MeshPhysicalMaterial({ color: 0xe8e8e8, metalness: .9, roughness: .2 }), 1.45, [V2(-.25, 1), V2(.25, 1), V2(.2, 12), V2(-.2, 12)], 0xffffff) };
  setTime(10, 10, 35, hh); g.add(hh.h, hh.m, capCyl(redMat, 1.1, 1.7));
  g.add(slab(inner, 1.9, .25, [glassMat(), glassMat()], { bevel: 0 }));
  // crown: titanium with a red collar
  const cr = new THREE.Group(); const cb = cyl(3.3, 3.6, ti, 10); cb.rotation.y = Math.PI / 2; cr.add(cb); const col = cyl(3.45, .8, redMat, 48); col.rotation.y = Math.PI / 2; col.position.x = -1.6; cr.add(col);
  cr.position.set(a + 2.6, 0, -1.6); g.add(cr);
  // integrated blue rubber strap
  const loop = wristLoop({ lugY: 21.5, lugZ: -3.2, ry: 27, rz: 22 });
  const rub = new THREE.MeshPhysicalMaterial({ color: 0x1f3a8f, roughness: .62, sheen: .5, sheenColor: 0x6c86d6, clearcoat: .1 });
  g.add(new THREE.Mesh(strapGeometry(loop, 26, 20, 4.2, { corner: 1.8 }), rub));
  g.add(claspBlock(loop, 20, ti, ti));
  return { group: g, radius: 32 };
}

export const PIECES = [
  { id: 60005, key: 'royal-oak-tourbillon', build: buildRoyalOakTourbillon },
  { id: 60020, key: 'nautilus', build: buildNautilus },
  { id: 60006, key: 'royal-oak', build: buildRoyalOak },
  { id: 60011, key: 'paul-newman', build: buildPaulNewman },
  { id: 60009, key: 'pepsi', build: buildPepsi },
  { id: 60026, key: 'rm-67-02', build: buildRM }
];

// ————————————————————————————————————————— the studio (graded walls: a flat steel face carries a gradient)
function studio(renderer) {
  const s = new THREE.Scene();
  const room = new THREE.SphereGeometry(60, 48, 24), col = [];
  const p = room.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 60, a = Math.atan2(p.getZ(i), p.getX(i)), v = (.07 + .62 * Math.max(0, y) ** .8 + .05 * (1 + y)) * (1 + .42 * Math.sin(a * 5 + .6) * (1 - y * y)); col.push(v, v, v * 1.02); }
  room.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  const box = (w, h, x, y, z, k, look = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(...look); s.add(m); };
  box(46, 26, 0, 40, 12, 7);      // overhead softbox
  box(9, 60, -38, 4, 14, 9);      // left strip
  box(9, 60, 38, 2, 8, 6.5);      // right strip
  box(70, 10, 0, -22, 36, 1.4);   // low front bounce
  box(50, 16, 0, 18, -40, 5);     // rim behind
  box(14, 14, 26, 24, 34, 12);    // a hard key for sparkle
  for (const [x, k] of [[-46, 1.5], [-23, .5], [0, 1], [23, .5], [46, 1.6]]) box(22, 52, x, 10, 56, k);     // broad front fill: flat steel faces read silver, not black
  const flag = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  flag(18, 60, -24, 0, 34); flag(18, 60, 30, 0, -10); // black flags give the steel its contrast
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(s, .015).texture; pm.dispose();
  return env;
}

// ————————————————————————————————————————— the viewer
export function mount(stage, { background = 0xf4f2ee, onReady, onSelect, reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  stage.appendChild(renderer.domElement);
  const canvasEl = renderer.domElement; canvasEl.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; canvasEl.tabIndex = 0;
  canvasEl.setAttribute('role', 'img');
  const scene = new THREE.Scene(); scene.background = new THREE.Color(background);
  scene.environment = studio(renderer);
  const key = new THREE.DirectionalLight(0xfff6ea, 1.5); key.position.set(-34, 52, 70); scene.add(key);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  key.castShadow = true; key.shadow.mapSize.setScalar(MOBILE ? 1024 : 2048); key.shadow.radius = 3; key.shadow.normalBias = .05; key.shadow.bias = -.0005;
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 190 });
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 2000);
  const holder = new THREE.Group(); scene.add(holder);
  const cache = new Map(); let current = null, radius = 32;

  // pixel budget: interactive frames light, the resting frame supersampled toward 4K
  const DPR = devicePixelRatio || 1, liveDPR = Math.min(DPR, MOBILE ? 1.5 : 1.25), maxPixels = 3840 * 2160 * 1.15;
  let animDPR = Math.min(DPR, MOBILE ? 1.6 : 2);
  let w = 1, h = 1, hiDPR = Math.min(DPR * (MOBILE ? 1 : 1.5), 3), rest = true;
  function resize() { const r = stage.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height); hiDPR = Math.min(DPR * (MOBILE ? 1 : 1.5), 3, Math.sqrt(maxPixels / (w * h))); animDPR = Math.min(DPR, MOBILE ? 1.6 : 2, Math.sqrt(2560 * 1600 / (w * h))); renderer.setPixelRatio(rest ? (current && current.tick && !reduced ? animDPR : hiDPR) : liveDPR); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); dirty(); }

  // camera distance fitted to the piece; zoom is a multiplier on it
  let dist = 120, zoom = 1, zoomGoal = 1;
  const ZMIN = .32, ZMAX = 1.7;
  function fit() { const f = THREE.MathUtils.degToRad(camera.fov) / 2, fh = Math.atan(Math.tan(f) * Math.min(1, camera.aspect)); dist = radius / Math.sin(fh) * 1.02; }

  // orientation: quaternion on the object; momentum as an angular velocity (rad/s about screen axes)
  const HOME = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, -.38, 0));
  const q = new THREE.Quaternion().copy(HOME), vel = new THREE.Vector2(), tmpQ = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  let homing = null; // {from, t}
  function turn(dx, dy) { tmpQ.setFromAxisAngle(Y, dx); q.premultiply(tmpQ); tmpQ.setFromAxisAngle(X, dy); q.premultiply(tmpQ); q.normalize(); }

  let raf = 0, last = 0, hiTimer = 0;
  function dirty() { rest = false; clearTimeout(hiTimer); hiTimer = 0; if (renderer.getPixelRatio() !== liveDPR) { renderer.setPixelRatio(liveDPR); draw(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function settle() { clearTimeout(hiTimer); hiTimer = setTimeout(() => { hiTimer = 0; rest = true; renderer.setPixelRatio(hiDPR); renderer.setSize(w, h, false); draw(); }, 140); }
  const target = new THREE.Vector3();
  function draw() { holder.quaternion.copy(q); camera.position.set(target.x, target.y, dist * zoom); camera.lookAt(target); renderer.render(scene, camera); }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; raf = 0; let moving = false;
    if (!dragging && vel.lengthSq() > 1e-6) { turn(vel.x * dt, vel.y * dt); const k = Math.exp(-dt * 3.4); vel.multiplyScalar(k); moving = vel.lengthSq() > 1e-5; if (!moving) vel.set(0, 0); }
    if (Math.abs(zoomGoal - zoom) > 1e-4) { zoom += (zoomGoal - zoom) * (1 - Math.exp(-dt * 9)); moving = true; } else zoom = zoomGoal;
    if (homing) { homing.t = Math.min(1, homing.t + dt / .9); const e = 1 - (1 - homing.t) ** 3; q.slerpQuaternions(homing.from, HOME, e); if (homing.t < 1) moving = true; else homing = null; }
    if (dragging) moving = true;
    const ticking = !!(current && current.tick && !reduced && !window.__vitrineManualClock);
    if (ticking) current.tick(now / 1000);
    if (!moving && ticking) { // the movement is alive: keep drawing, at the resting resolution
      if (!rest) { rest = true; renderer.setPixelRatio(animDPR); renderer.setSize(w, h, false); }
      draw(); raf = requestAnimationFrame(frame); return;
    }
    draw();
    if (moving) raf = requestAnimationFrame(frame); else settle();
  }

  // pointers: one finger turns, two fingers pinch; double-tap returns home
  const pts = new Map(); let dragging = false, lx = 0, ly = 0, lt = 0, pinch = 0, lastTap = 0, travel = 0; const samples = [];
  const SPEED = () => Math.PI / Math.min(w, h) * 1.35;
  canvasEl.addEventListener('pointerdown', e => { try { canvasEl.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); homing = null; if (pts.size === 1) { dragging = true; lx = e.clientX; ly = e.clientY; lt = performance.now(); vel.set(0, 0); travel = 0; samples.length = 0; } else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } stage.classList.add('is-grabbing'); dirty(); });
  canvasEl.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1 && dragging) { const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now(); lx = e.clientX; ly = e.clientY; travel += Math.abs(dx) + Math.abs(dy); const k = SPEED(); turn(dx * k, dy * k); samples.push([now, dx * k, dy * k]); while (samples.length > 2 && now - samples[0][0] > 160) samples.shift(); dirty(); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomGoal = THREE.MathUtils.clamp(zoomGoal * pinch / d, ZMIN, ZMAX); pinch = d; dirty(); }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
    if (pts.size === 0) {
      stage.classList.remove('is-grabbing');
      if (dragging && samples.length && performance.now() - samples[samples.length - 1][0] < 110) { const now = performance.now(), recent = samples.filter(x => now - x[0] < 120), s = recent.length > 1 ? recent : samples.slice(-2); if (s.length > 1) { const span = Math.max(16, now - s[0][0]); let sx = 0, sy = 0; for (const x of s) { sx += x[1]; sy += x[2]; } vel.set(sx / span * 1000, sy / span * 1000); const m = vel.length(); if (m > 9) vel.multiplyScalar(9 / m); } }
      dragging = false;
      if (travel < 6) { const now = performance.now(); if (now - lastTap < 320) { home(); lastTap = 0; } else lastTap = now; }
      dirty();
    }
  };
  canvasEl.addEventListener('pointerup', up); canvasEl.addEventListener('pointercancel', up);
  canvasEl.addEventListener('wheel', e => { e.preventDefault(); zoomGoal = THREE.MathUtils.clamp(zoomGoal * Math.exp(e.deltaY * (e.deltaMode ? .05 : .0016)), ZMIN, ZMAX); dirty(); }, { passive: false });
  canvasEl.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-.6, 0], ArrowRight: [.6, 0], ArrowUp: [0, -.6], ArrowDown: [0, .6] }[e.key];
    if (k) { vel.set(k[0] * 2.2, k[1] * 2.2); e.preventDefault(); dirty(); }
    else if (e.key === '+' || e.key === '=') { zoomGoal = Math.max(ZMIN, zoomGoal / 1.25); dirty(); }
    else if (e.key === '-') { zoomGoal = Math.min(ZMAX, zoomGoal * 1.25); dirty(); }
    else if (e.key === '0' || e.key === 'Home') { home(); e.preventDefault(); }
  });
  function home() { homing = { from: q.clone(), t: 0 }; zoomGoal = 1; vel.set(0, 0); dirty(); }

  function get(piece) {
    if (cache.has(piece.key)) return cache.get(piece.key);
    seed = 7 + piece.id % 97;
    const built = piece.build(); built.group.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; const m = [].concat(o.material)[0]; if (!m.transparent) o.castShadow = o.receiveShadow = true; });
    cache.set(piece.key, built); return built;
  }
  async function loadGLB(piece) { // a maison-grade model, when one is supplied
    const gltf = await new GLTFLoader().loadAsync(piece.glb); const g = gltf.scene, box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()); g.position.sub(c);
    const built = { group: new THREE.Group().add(g), radius: box.getSize(new THREE.Vector3()).length() / 2 }; cache.set(piece.key, built); return built;
  }
  async function show(piece, { intro = true } = {}) {
    const built = piece.glb && !cache.has(piece.key) ? await loadGLB(piece).catch(() => get(piece)) : get(piece);
    if (current) holder.remove(current.group); current = built; holder.add(built.group); radius = built.radius; fit();
    if (intro && !reduced) { q.copy(HOME); turn(-1.1, .25); homing = { from: q.clone(), t: 0 }; } else q.copy(HOME);
    zoom = intro && !reduced ? 1.14 : 1; zoomGoal = 1; vel.set(0, 0);
    canvasEl.setAttribute('aria-label', piece.label || ''); onSelect && onSelect(piece); dirty();
  }
  // 3D thumbnails for the rail: rendered once, through the same studio
  function thumbnail(piece, tw = 120, th = 168) {
    const b = get(piece), prevBg = scene.background; holder.remove(...holder.children); holder.add(b.group);
    renderer.setPixelRatio(1); renderer.setSize(tw * 2, th * 2, false); camera.aspect = tw / th; camera.updateProjectionMatrix();
    const f = THREE.MathUtils.degToRad(camera.fov) / 2, fh = Math.atan(Math.tan(f) * Math.min(1, camera.aspect));
    holder.quaternion.setFromEuler(new THREE.Euler(-.05, -.18, 0)); camera.position.set(0, 0, b.radius / Math.sin(fh) * .92); camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    const c = canvas(tw * 2, th * 2); c.getContext('2d').drawImage(renderer.domElement, 0, 0, tw * 2, th * 2);
    holder.remove(b.group); scene.background = prevBg; return c.toDataURL('image/webp', .9);
  }
  function restoreView() { holder.remove(...holder.children); if (current) holder.add(current.group); resize(); }

  const ro = new ResizeObserver(resize); ro.observe(stage); resize();
  onReady && onReady();
  function tickAt(t) { if (current && current.tick) current.tick(t); draw(); }
  function pose(x, y, z = 0, zm = 1) { homing = null; vel.set(0, 0); q.setFromEuler(new THREE.Euler(x, y, z)); zoom = zoomGoal = zm; draw(); }
  return { get velocity() { return [vel.x, vel.y]; }, get orientation() { return q.toArray().map(v => +v.toFixed(3)); }, get zoom() { return +zoom.toFixed(3); }, show, home, thumbnail, restoreView, pose, tickAt, aim(x, y) { target.set(x, y, 0); draw(); }, zoomBy: f => { zoomGoal = THREE.MathUtils.clamp(zoomGoal * f, ZMIN, ZMAX); dirty(); }, renderer, dispose() { ro.disconnect(); renderer.dispose(); } };
}
