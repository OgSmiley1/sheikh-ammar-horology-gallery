// The workshop: geometry, finishes and dial tools shared by the study models.
// Units are millimetres. Case centre at the origin, dial facing +z, twelve o'clock at +y.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import GLYPHS from '../glyphs.json';

export { THREE };
export const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, atan2, PI } = Math;
export const MOBILE = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth < 760);
export const TEX = MOBILE ? 1536 : 2048;
export const V2 = (x, y) => new THREE.Vector2(x, y);
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = t => t * t * (3 - 2 * t);
let seed = 7;
export const reseed = n => { seed = n; };
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ————— canvases and textures
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function toTex(c, { srgb = true, repeat = null, aniso = 12 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
// a grey height field → tangent-space normals
export function normalsFrom(c, strength = 2, opts = {}) {
  const w = c.width, h = c.height, g = c.getContext('2d'), src = g.getImageData(0, 0, w, h).data, out = g.createImageData(w, h), o = out.data, wrap = !!opts.repeat;
  const H = new Uint8Array(w * h); for (let i = 0; i < H.length; i++) H[i] = src[i * 4]; const s = strength / 1020; // each slope is read over nine neighbours, so a cut edge stays clean under the loupe
  for (let y = 0; y < h; y++) { const u = (y ? y - 1 : wrap ? h - 1 : 0) * w, v = y * w, d = (y < h - 1 ? y + 1 : wrap ? 0 : y) * w; for (let x = 0; x < w; x++) {
    const a = x ? x - 1 : wrap ? w - 1 : 0, b = x < w - 1 ? x + 1 : wrap ? 0 : x, dx = (H[u + b] + 2 * H[v + b] + H[d + b] - H[u + a] - 2 * H[v + a] - H[d + a]) * s, dy = (H[d + a] + 2 * H[d + x] + H[d + b] - H[u + a] - 2 * H[u + x] - H[u + b]) * s, l = Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
    o[i] = (-dx / l * .5 + .5) * 255; o[i + 1] = (dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255;
  } }
  const n = canvas(w, h); n.getContext('2d').putImageData(out, 0, 0); return toTex(n, { srgb: false, ...opts });
}

// brushing that runs out from the centre: the light gathers into two opposite beams and turns with the watch
export function sunray(k = .8) { const S = 256, c = canvas(S), g = c.getContext('2d'), I = g.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = atan2(S / 2 - j - .5, i + .5 - S / 2), n = (j * S + i) * 4; I.data[n] = cos(a) * 127 + 128; I.data[n + 1] = sin(a) * 127 + 128; I.data[n + 2] = I.data[n + 3] = 255; } g.putImageData(I, 0, 0); return { anisotropy: k, anisotropyMap: toTex(c, { srgb: false }) }; }

// ————— what stands over a dial gives the dial back. A polished hand, a marker, the wall round the glass: every ray that leaves
// them towards the dial meets it here, at the place it really would, and brings home its colour instead of the empty room's.
export const mirror = {
  toWatch: { value: new THREE.Matrix4() }, face: { value: null }, at: { value: new THREE.Vector4(0, 15, 0, 0) }, // height, radius, −, on
  show(f) { this.face.value = f ? f.map : null; this.at.value.set(f ? f.z : 0, f ? f.r : 1, 0, f ? 1 : 0); }
};
const CHUNK = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );', '$& vec3 vRay = reflectVec;')
  .replace(/(envMapRotation \* reflectVec, roughness \);\s*)return envMapColor\.rgb \* envMapIntensity;/, `$1vec3 give = envMapColor.rgb;
    if (faceAt.w > 0.) { vec3 P = (toWatch * vec4(-vViewPosition, 1.)).xyz, Q = normalize(mat3(toWatch) * vRay); float d = P.z - faceAt.x;
      if (Q.z < -.01 && d > -.02) { float t = d / -Q.z; vec2 h = P.xy + Q.xy * t; float on = (1. - smoothstep(faceAt.y * .985, faceAt.y * 1.005, length(h))) * smoothstep(.01, .06, -Q.z);
        vec3 up = transpose(mat3(toWatch)) * vec3(0., 0., 1.); up = transformDirectionByInverseViewMatrix(up, viewMatrix);
        give = mix(give, textureLod(faceMap, h / (2. * faceAt.y) + .5, clamp(log2(1. + (roughness + .02) * t * 60. / max(-Q.z, .06)), 0., 8.)).rgb * (textureCubeUV(envMap, envMapRotation * up, 1.).rgb * 1.05 + .18), on); } }
    return give * envMapIntensity;`);
const overDial = s => { Object.assign(s.uniforms, { toWatch: mirror.toWatch, faceMap: mirror.face, faceAt: mirror.at }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 toWatch;uniform sampler2D faceMap;uniform vec4 faceAt;').replace('#include <envmap_physical_pars_fragment>', CHUNK); };
const metal = o => { const m = mat(o); m.onBeforeCompile = overDial; return m; };

// ————— finishes. Every material is made once, so parts that share one can be merged into one draw.
const lib = new Map(), once = (k, f) => { if (!lib.has(k)) lib.set(k, f()); return lib.get(k); };
const mat = o => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
// Three registers per-renderer dispose listeners on resources, not just on the renderer.
// Release the actual scene assets, including locally-created materials and temporary strap veils.
export function disposeObjects(roots, includeLibrary = false) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const material = m => { for (const x of [].concat(m || [])) if (x?.isMaterial) materials.add(x); };
  for (const root of roots) root?.traverse(o => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.isInstancedMesh) o.dispose();
    material(o.material); material(o.userData?.solid); material(o.userData?.veil);
  });
  if (includeLibrary) { for (const m of lib.values()) material(m); lib.clear(); }
  for (const m of materials) {
    for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    for (const uniform of Object.values(m.uniforms || {})) if (uniform?.value?.isTexture) textures.add(uniform.value);
  }
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
  for (const t of textures) t.dispose();
}
// satin grain: lines run along u, 1 uv unit = 1 mm
const grainCanvas = () => once('grain', () => {
  const S = 1024, c = canvas(S), g = c.getContext('2d'); g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const v = 196 + rnd() * 42 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(0, rnd() * S, S, 4 + rnd() * 16); }
  for (let i = 0; i < 6400; i++) { const v = 184 + rnd() * 71 | 0, L = S * (.25 + rnd()), x = rnd() * S, y = rnd() * S; g.fillStyle = `rgba(${v},${v},${v},${.14 + rnd() * .38})`; g.fillRect(x, y, L, .7 + rnd() * 1.5); g.fillRect(x - S, y, L, 1); }
  return c;
});
// a white metal with a finish of its own: an engraving, a relief
export const whiteMetal = (k, o) => once('w' + k, () => metal({ color: HUE.whiteGold, metalness: 1, roughness: .2, ...o() }));
const HUE = { steel: 0xd3d5d8, whiteGold: 0xdcdcda, titanium: 0xbfc0c1, gold: 0xe9c583, rose: 0xe0ad8c, rhodium: 0xc4c6ca, ruthenium: 0x6e7176, black: 0x26282c };
export const polish = (k = 'steel') => once('p' + k, () => metal({ color: HUE[k], metalness: 1, roughness: .07, envMapIntensity: 1.06 }));
export const satin = (k = 'steel') => once('s' + k, () => {
  const rep = [1 / 26, 1 / 11];
  return metal({ color: HUE[k], metalness: 1, roughness: .46, map: toTex(grainCanvas(), { repeat: rep }), roughnessMap: toTex(grainCanvas(), { srgb: false, repeat: rep }), bumpMap: toTex(grainCanvas(), { srgb: false, repeat: rep }), bumpScale: .28, anisotropy: .78, anisotropyRotation: PI / 2, envMapIntensity: 1.02 });
});
export const matte = (hex, r = .6, m = 0) => once(`m${hex}-${r}-${m}`, () => mat({ color: hex, roughness: r, metalness: m, envMapIntensity: m ? 1 : .5 }));
export const gloss = (hex, r = .12) => once(`g${hex}-${r}`, () => mat({ color: hex, roughness: r, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .5 }));
// luminous compound is a fine powder set in lacquer: close to, it has a grain
const powder = () => { const S = 128, c = canvas(S), g = c.getContext('2d'); g.fillStyle = '#999'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { const v = 90 + rnd() * 165 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; g.beginPath(); g.arc(rnd() * S, rnd() * S, .7 + rnd() * 1.5, 0, TAU); g.fill(); } return toTex(c, { srgb: false, repeat: [1 / 1.3, 1 / 1.3] }); };
export const lume = (hex = 0xf3f0e4) => once('l' + hex, () => mat({ color: new THREE.Color(hex).multiplyScalar(.86), roughness: .62, bumpMap: powder(), bumpScale: 1.1, emissive: hex, emissiveIntensity: .12, envMapIntensity: .34, userData: { lume: true } }));
export const blued = () => once('blued', () => mat({ color: 0x2a3f9a, metalness: 1, roughness: .16 }));
export const ruby = () => once('ruby', () => mat({ color: 0xc91a4e, roughness: .04, clearcoat: 1, emissive: 0x52001c, emissiveIntensity: .8 }));
export const lens = () => once('lens', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.1, depthWrite: false }));
export const glass = () => once('glass', () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: .045, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: .8, depthWrite: false }));

// what a sapphire gives back: the room itself, faintly, laid over the dial. Black glass, added to the picture.
export const sheen = () => once('sheen', () => new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .015, ior: 1.77, specularIntensity: .105, specularColor: 0xe9ebf3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, userData: { own: true } }));
// the polished chamfer of a sapphire: where the glass ends, it catches a thread of light
export const rim = () => once('rim', () => new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, roughness: .12, metalness: .2, transparent: true, opacity: .2, clearcoat: 1, envMapIntensity: 1.3, depthWrite: false, side: THREE.DoubleSide, userData: { own: true } }));
export const pane = (r, z, h, c = .42) => group(dome([[r - c, z], [0, z + h]], glass(), 96), dome([[r, z - .9], [r, z - c]], glass(), 96), dome([[r, z - c], [r - c, z]], rim(), 128));

// ————— geometry helpers
export const mesh = (g, m) => new THREE.Mesh(g, m);
export const group = (...o) => { const g = new THREE.Group(); if (o.length) g.add(...o); return g; };
// planar grain: mm-true uv with the brushing along `dir`; walls fall back to their own plane
export function grain(geo, dir = 'y') {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2), turn = max(1, Math.round(TAU * hypot(p.getX(0), p.getY(0)) / 26)) * 26 / TAU; // round a ring the grain closes on itself: a whole number of repeats, the same at every radius
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let u, v;
    if (dir === 'r') { const a = atan2(y, x) + (y < 0 ? TAU : 0); u = a * turn; v = hypot(x, y) + z * .7; }
    else if (dir === 'ray') { u = hypot(x, y); v = atan2(y, x) * 14; }
    else { const nx = abs(n.getX(i)); if (abs(n.getY(i)) > .72) { u = z; v = x; } else if (dir === 'y') { u = y; v = nx > .72 ? z : x; } else { u = x; v = nx > .72 ? z : y + z * .5; } }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
// hand-placed occlusion: f(x,y,z,normal z) → 0…1 multiplies the metal
export function shade(geo, f) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i), n.getZ(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
function strips(rows, closed = false) { // rows: arrays of [x,y,z] of one length; one smooth sheet
  const pos = [], idx = [], N = rows[0].length;
  for (const r of rows) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < (closed ? N : N - 1); j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const flip = g => { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } g.computeVertexNormals(); return g; };
export const sheet = strips;
// A turned or milled ring, from the outside bottom, over the top, to the inside. rows: [fn θ→[x,y], z | fn θ→z];
// each step between rows is a machined facet with hard edges. `corners` splits the outline so its corners stay sharp.
export function ringOf(rows, mats, { n = 192, corners = null, dirs = [] } = {}) {
  const g = group(), spans = corners ? corners.map((c, i) => [c, corners[(i + 1) % corners.length] + (i === corners.length - 1 ? TAU : 0)]) : [[0, TAU]], per = Math.ceil(n / spans.length);
  for (let i = 0; i < rows.length - 1; i++) {
    const m = [].concat(mats)[min(i, [].concat(mats).length - 1)]; if (!m) continue;
    const geos = spans.map(([a, b]) => strips([rows[i], rows[i + 1]].map(([f, z]) => Array.from({ length: per + 1 }, (_, k) => { const t = a + (b - a) * k / per, p = f(t); return [p[0], p[1], typeof z === 'function' ? z(t) : z]; }))));
    if (!corners) for (const q of geos) seam(q, per + 1);
    for (const q of geos) g.add(mesh(grain(q, dirs[i] || 'y'), m));
  }
  return g;
}
function seam(g, N) { const n = g.attributes.normal; for (let r = 0; r < n.count / N; r++) { const a = r * N, b = a + N - 1, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
export const circ = r => t => [cos(t) * r, sin(t) * r];
// an outline given as points, read as a radius by angle; `d` moves it inwards
export function outline(pts) {
  const P = pts.map(p => [p.x ?? p[0], p.y ?? p[1]]);
  const R = t => { const dx = cos(t), dy = sin(t); let best = 0; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (abs(den) < 1e-9) continue; const s = (ax * ey - ay * ex) / den, q = (ax * dy - ay * dx) / den; if (s > 0 && q >= -1e-6 && q <= 1 + 1e-6 && s > best) best = s; } return best; };
  return (d = 0) => t => { const r = R(t) - d; return [cos(t) * r, sin(t) * r]; };
}
export function chaikin(pts, n = 2) { for (let k = 0; k < n; k++) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; o.push(V2(a.x * .75 + b.x * .25, a.y * .75 + b.y * .25), V2(a.x * .25 + b.x * .75, a.y * .25 + b.y * .75)); } pts = o; } return pts; }
export const circlePts = (r, n = 96, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => V2(cx + r * cos(i * TAU / n), cy + r * sin(i * TAU / n)));
export const shapeOf = (pts, holes = []) => { const s = new THREE.Shape(pts); for (const h of holes) s.holes.push(new THREE.Path(h.slice().reverse())); return s; };
export function extrude(shape, depth, bevel = 0, segs = 1, curve = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: max(.01, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segs, curveSegments: curve });
  g.translate(0, 0, bevel); return g;
}
// a flat part with a machined edge: [face, edge]
export function plate(pts, z, depth, mats, { bevel = .15, holes = [], segs = 1, dir = 'y' } = {}) { const g = extrude(pts.isShape ? pts : shapeOf(pts, holes), depth, bevel, segs); g.translate(0, 0, z); return mesh(grain(g, dir), mats); }
export function lathe(profile, m, segs = 160, dir = 'r') { // hard edge at every step of the profile
  const g = group(); for (let i = 0; i < profile.length - 1; i++) { const q = strips([profile[i], profile[i + 1]].map(([r, z]) => Array.from({ length: segs + 1 }, (_, k) => [cos(k / segs * TAU) * r, sin(k / segs * TAU) * r, z]))); seam(q, segs + 1); g.add(mesh(grain(q, dir), m)); } return g;
}
export function dome(profile, m, segs = 128) { const q = strips(profile.map(([r, z]) => Array.from({ length: segs + 1 }, (_, k) => [cos(k / segs * TAU) * r, sin(k / segs * TAU) * r, z]))); return mesh(grain(q, 'r'), m); }
export const cyl = (r, h, m, seg = 40, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.rotateX(PI / 2); return mesh(g, m); };
export const at3 = (o, x, y, z = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.z = rz; return o; };
// A solid lofted along y. f(y) → section points [x,z] from inside-bottom round the outside to inside-top.
// `faces`: [from, to, material] point ranges; a range is one smooth face, ranges meet at hard edges.
export function loft(ys, f, faces, { dir = 'y', caps = null, mirror = false } = {}) {
  const S = ys.map(f), g = group();
  for (const [a, b, m] of faces) {
    const rows = []; for (let k = a; k <= b; k++) rows.push(ys.map((y, i) => [mirror ? -S[i][k][0] : S[i][k][0], y, S[i][k][1]]));
    const q = strips(rows); if (mirror) flip(q); g.add(mesh(grain(q, dir), m));
  }
  if (caps) for (const e of [0, ys.length - 1]) {
    const sh = new THREE.ShapeGeometry(shapeOf(S[e].filter((q, i, a) => !i || hypot(q[0] - a[0][0], q[1] - a[0][1]) > 1e-6).map(p => V2(mirror ? -p[0] : p[0], p[1])))), p = sh.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), ys[e], p.getY(i));
    sh.computeVertexNormals(); const out = sh.attributes.normal.getY(0) * (e ? 1 : -1) > 0; if (!out) flip(sh); g.add(mesh(grain(sh, 'x'), caps));
  }
  return g;
}
// monotone table look-up with smooth interpolation
export function curve(t) { return x => { const a = abs(x); if (a <= t[0][0]) return t[0][1]; for (let i = 0; i < t.length - 1; i++) if (a <= t[i + 1][0]) { const p = t[max(0, i - 1)][1], q = t[i][1], r = t[i + 1][1], s = t[min(t.length - 1, i + 2)][1], u = (a - t[i][0]) / (t[i + 1][0] - t[i][0]); return .5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3); } return t[t.length - 1][1]; }; }
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ————— bracelet links. x across, y along, z outward; bottoms and end walls are shaded like a real joint
const linkShade = (d, l) => (x, y, z, nz) => (nz > .4 ? 1 : nz < -.4 ? .86 : .34 + .4 * clamp(z / d + .5, 0, 1)) * (abs(y) > l * .49 && nz < .4 ? .5 : 1);
export function cbox(w, l, d, c, face, edge, side = edge, dir = 'y', w2 = w) { // flat top, polished chamfers; w at the lower end, w2 at the upper
  const g = group(), W = w / 2, U = w2 / 2, L = l / 2, D = d / 2, r = (i, z) => [[-W + i, -L + i, z], [W - i, -L + i, z], [U - i, L - i, z], [-U + i, L - i, z]];
  const quad = (p, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); g.add(mesh(shade(grain(q, dir), linkShade(d, l)), m)); };
  const b = r(0, -D), m = r(0, D - c), t = r(c, D);
  quad(t, face); quad([b[3], b[2], b[1], b[0]], side);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([m[i], m[j], t[j], t[i]], edge); quad([b[i], b[j], m[j], m[i]], side); }
  return g;
}
export function barrel(w, l, d, crown, c, face, side = face, dir = 'y', seg = 10) { // rounded over its length, as a Jubilee link
  const L = l / 2, D = d / 2, arc = i => range(-L + i, L - i, seg).map(y => [y, D - crown * (y / L) ** 2 - i]);
  const row = (x, i) => arc(i).map(([y, z]) => [x, y, z]), g = group(), S = linkShade(d, l);
  const add = (q, m) => g.add(mesh(shade(grain(q, dir), S), m));
  add(flip(strips([row(-w / 2 + c, 0), row(w / 2 - c, 0)])), face);
  add(flip(strips([row(-w / 2, c * .8), row(-w / 2 + c, 0)])), side); add(flip(strips([row(w / 2 - c, 0), row(w / 2, c * .8)])), side);
  for (const s of [-1, 1]) { const q = strips([row(s * w / 2, c * .8), arc(c * .8).map(([y]) => [s * w / 2, y, -D])]); add(s > 0 ? flip(q) : q, side); }
  add(flip(strips([[[-w / 2, -L, -D], [w / 2, -L, -D]], [[-w / 2, L, -D], [w / 2, L, -D]]])), side);
  for (const s of [-1, 1]) { const y = s * L, z = D - crown, q = strips([[[-w / 2, y, -D], [w / 2, y, -D]], [[-w / 2, y, z], [w / 2, y, z]]]); add(s > 0 ? flip(q) : q, side); }
  return g;
}

// ————— the closed wrist loop, in the y–z plane; the watch sits on its front arc
export function wristLoop({ y, z, ry = 27, rz = 21.5 }) {
  const p0 = Math.asin(min(.985, y / ry)), zc = z - rz * cos(p0), P = f => new THREE.Vector3(0, ry * sin(f), zc + rz * cos(f));
  const N = 700, tab = [0]; let prev = P(p0);
  for (let i = 1; i <= N; i++) { const q = P(p0 + (TAU - 2 * p0) * i / N); tab.push(tab[i - 1] + q.distanceTo(prev)); prev = q; }
  const fAt = s => { let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; tab[mid] < s ? lo = mid : hi = mid; } return p0 + (TAU - 2 * p0) * (lo + (s - tab[lo]) / (tab[hi] - tab[lo] || 1)) / N; };
  const X = new THREE.Vector3(1, 0, 0);
  return { L: tab[N], R: ry * ry / rz, frame(s) { const f = fAt(s), T = new THREE.Vector3(0, ry * cos(f), -rz * sin(f)).normalize(); return { pos: P(f), T, X, N: new THREE.Vector3().crossVectors(X, T) }; } };
}
export function along(loop, s, o) { const { pos, T, N, X } = loop.frame(s); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, T, N)); o.position.copy(pos); return o; }
// make(i, n, k): k runs 0 at the case to 1 at the clasp
export function chain(loop, pitch, make, { start = 0, clasp = 0 } = {}) {
  const g = group(), half = loop.L / 2 - start - clasp / 2, n = Math.round(half / pitch), p = half / n;
  for (let i = 0; i < n; i++) { const k = (i + .5) / n; g.add(along(loop, start + (i + .5) * p, make(i, n, k, p, 1)), along(loop, loop.L - start - (i + .5) * p, make(i, n, k, p, -1))); }
  return g;
}
// the head of a pin or a screw in the flank of a link, at x = side × w
export function pin(w, y = 0, z = 0, r = .42, slot = true) { return group(...[-1, 1].map(s => { const g = group(cyl(r + .1, .02, matte(0x0b0c0d, .9), 16), at3(cyl(r, .07, polish(), 16), 0, 0, .02)); if (slot) g.add(at3(mesh(new THREE.BoxGeometry(r * 1.7, r * .26, .04), matte(0x08090a, .8)), 0, 0, .05, .5 + y)); g.position.set(s * w, y, z); g.rotation.y = s * PI / 2; return g; })); }
// A folding clasp: a cover in three parts cut to the curve of the wrist, engraved; two push-pieces on its flanks;
// inside, two hinged blades of polished steel over a pearled plate.
export function clasp(loop, w, l, face, edge, d = 2.6) {
  const g = group(), R = loop.R, W = w / 2, hi = d / 2 + .1, dip = y => -y * y / 2 / R, F = matte(0x0b0c0d, .9);
  const slab = (a, b, x, lo, up, c, f, e, u) => { const ys = [a, a + c, a + c + .01, ...range(a + c + .3, b - c - .3, 10), b - c - .01, b - c, b]; return loft(ys, y => { const z = dip(y), t = up - (y === a || y === b ? c : 0); return [[-x, lo + z], [x, lo + z], [x, t - c + z], [x - c, t + z], [-x + c, t + z], [-x, t - c + z], [-x, lo + z]]; }, [[0, 1, u], [1, 2, f], [2, 3, e], [3, 4, f], [4, 5, e], [5, 6, f]], { caps: e }); };
  const L = l / 2, m = l * .21, P = polish();
  g.add(slab(-L, -m - .07, W, hi - 1.15, hi, .24, face, edge, face), slab(m + .07, L, W, hi - 1.15, hi, .24, face, edge, face), slab(-m, m, W, hi - 1.15, hi + .06, .26, face, edge, face), slab(-L + .3, L - .3, W - .35, hi - 1.3, hi - .3, .02, F, F, pearled()));
  for (const [a, b, x] of [[-L + .9, 1.2, w * .3], [-1.2, L - .9, w * .17]]) g.add(slab(a, b, x, hi - 2.15, hi - 1.55, .14, P, P, face));
  for (const y of [-L + 1, L - 1]) { const h = cyl(.62, w * .62, P, 20); h.rotation.y = PI / 2; h.position.set(0, y, hi - 1.75 + dip(y)); g.add(h); }
  for (const s of [-1, 1]) { const b = plate(rounded(.7, m * 1.1), 0, .5, [face, P], { bevel: .12, segs: 2 }); b.rotation.y = s * PI / 2; b.position.set(s * (W + .02), 0, hi - .56); g.add(b); }
  const pw = min(w * .5, 7.4), ph = pw * .42, band = sheet(range(-ph / 2, ph / 2, 8).map(y => [[-pw / 2, y, hi + .072 + dip(y)], [pw / 2, y, hi + .072 + dip(y)]])); if (band.attributes.normal.getZ(0) < 0) flip(band);
  band.setAttribute('uv', new THREE.Float32BufferAttribute(range(0, 1, 8).flatMap(v => [1, 1 - v, 0, 1 - v]), 2));
  g.add(mesh(band, once('cut', () => { const c = canvas(512, 215), q = c.getContext('2d'); for (const [y, k] of [[3, 'rgba(255,255,255,.75)'], [0, '#26282c']]) word(q, 'عجمان', 256, 96 + y, `700 170px ${NASKH}`, k); return mat({ map: toTex(c), transparent: true, metalness: .7, roughness: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); })));
  return along(loop, loop.L / 2, g);
}

// a strap swept along the loop: padded, with a real section
export function strap(loop, w0, w1, t, m, { from = 0, to = loop.L, steps = 200, pad = .8, thin = .72, len = 40 } = {}) {
  const K = 26, sec = Array.from({ length: K }, (_, k) => { const a = k / K * TAU, c = cos(a), s = sin(a); return [Math.sign(c) * abs(c) ** .22, Math.sign(s) * abs(s) ** .55]; }), rows = [], uv = [];
  for (let i = 0; i <= steps; i++) {
    const s = lerp(from, to, i / steps), k = 1 - abs(s / loop.L - .5) * 2, w = lerp(w0, w1, smooth(min(1, k * 1.25))), th = t * lerp(1, thin, min(1, k * 3)), { pos, N, X } = loop.frame(s);
    rows.push([...sec, sec[0]].map(([x, y], j) => { const h = y * th / 2 + (y > 0 ? pad * (1 - x * x) * (1 - k * .8) : 0); uv.push((1 - x) / 2, s / len); return [X.x * x * w / 2, pos.y + N.y * h, pos.z + N.z * h]; }));
  }
  const g = strips(rows); const n = g.attributes.normal; g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  let out = 0; for (let i = 0; i < n.count; i++) out += n.getX(i) * g.attributes.position.getX(i); if (out < 0) flip(g);
  return mesh(g, m);
}

// ————— dials
export const pt = (r, a) => [sin(a) * r, -cos(a) * r]; // canvas is y-down; a from twelve, clockwise
export function face(R, draw, size = TEX) { const c = canvas(size), g = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * R); g.setTransform(k, 0, 0, k, size / 2, size / 2); draw(g, R, k); return c; }
export function ticks(g, n, r1, r2, w, col, skip = null) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n; i++) { if (skip && skip(i)) continue; const a = i * TAU / n; g.moveTo(...pt(r1, a)); g.lineTo(...pt(r2, a)); } g.stroke(); }
export function word(g, t, x, y, font, col, rot = 0, align = 'center') { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.font = font; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); }
export const SANS = '"Jost","Helvetica Neue",Arial,sans-serif', NASKH = '"Amiri",serif';
// the study models carry the name of the emirate where the maker's name would stand
export const sign = (g, y, size, col) => word(g, 'عجمان', 0, y, `400 ${size}px ${NASKH}`, col);
export function disc(R, mats, z = 0, holes = []) { // flat dial with uv over ±R
  const g = holes.length ? new THREE.ShapeGeometry(shapeOf(circlePts(R, 180), holes), 24) : new THREE.CircleGeometry(R, 160), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + .5, p.getY(i) / (2 * R) + .5);
  const m = mesh(g, mats); m.position.z = z; m.userData.faceR = R; return m;
}
export const dialMat = o => mat({ roughness: .35, metalness: .3, clearcoat: .35, clearcoatRoughness: .2, ...o });
export function annulus(r0, r1, R, m, z) { const g = new THREE.RingGeometry(r0, r1, 192, 1), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + .5, p.getY(i) / (2 * R) + .5); const o = mesh(g, m); o.position.z = z; return o; }
export const canvasMat = (c, o = {}) => mat({ map: toTex(c), roughness: .5, envMapIntensity: .5, ...o });

// applied markers and hands. A faceted bar has a roof ridge that splits the light, as a real applied index does
// The top of a hand or a marker is never dead flat: the last polish leaves it slightly crowned, and the light runs across it.
export function crowned(o, k = .22) {
  const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, b = new THREE.Box3().setFromBufferAttribute(p), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) if (n.getZ(i) > .98) { v.set((p.getX(i) - c.x) / s.x * 2 * k, (p.getY(i) - c.y) / s.y * k * .7, 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return o;
}
export const rounded = (w, l, n = 6) => { const r = w / 2, L = l / 2 - r, p = []; for (let i = 0; i <= n; i++) p.push(V2(cos(i / n * PI) * r, L + sin(i / n * PI) * r)); for (let i = 0; i <= n; i++) p.push(V2(-cos(i / n * PI) * r, -L - sin(i / n * PI) * r)); return p; };
export const bar = (w, l) => [V2(-w / 2, -l / 2), V2(w / 2, -l / 2), V2(w / 2, l / 2), V2(-w / 2, l / 2)];
// luminous material poured into its bed: a fine dark line where metal and paint meet, the paint itself slightly domed
function bed(g, pts, h, fill, d, b) { const c = new THREE.Box2().setFromPoints(pts), m = c.getCenter(V2(0, 0)), s = c.getSize(V2(0, 0)), out = k => pts.map(p => V2(m.x + (p.x - m.x) * (1 + k / s.x), m.y + (p.y - m.y) * (1 + k / s.y))); g.add(plate(out(.09), h - .06, .064, [matte(0x34363a, .5, .6), matte(0x34363a, .5, .6)], { bevel: 0 }), crowned(at3(mesh(extrude(shapeOf(pts), d, b, 2), fill), 0, 0, h - d + .07), .34)); }
export function applied(pts, h, metal, inlay = null, fill = null, bevel = .12) { const g = group(crowned(plate(pts, 0, h, [metal, metal], { bevel, segs: 2 }))); if (inlay) bed(g, inlay, h, fill, .14, .04); return g; }
export const around = (n, r, make, skip = []) => { const g = group(); for (let i = 0; i < n; i++) if (!skip.includes(i)) { const a = i * TAU / n, m = make(i); if (m) g.add(at3(m, sin(a) * r, cos(a) * r, 0, -a)); } return g; };
export function handOf(pts, metal, { h = .24, bevel = .09, inlay = null, fill = null, holes = [] } = {}) { const g = group(crowned(plate(pts, 0, h, [metal, metal], { bevel, segs: 2, holes }), .3)); if (inlay) bed(g, inlay, h, fill, .1, .03); return g; }
export const pivot = (z, ...o) => { const g = group(...o); g.position.z = z; g.userData.live = true; return g; };
// something set on a sloping bezel: at angle `a`, radius `r`; `up` keeps a figure upright instead of following the ring
export const onCone = (o, a, r, z, tilt, up = 0) => { const q = group(o); o.rotation.z += up ? a : 0; q.rotation.x = -tilt; q.position.set(0, r, z); const p = group(q); p.rotation.z = -a; return p; };
export const angleOf = { h: (h, m, s = 0) => -((h % 12) + m / 60 + s / 3600) / 12 * TAU, m: (m, s = 0) => -(m + s / 60) / 60 * TAU, s: s => -s / 60 * TAU };
export function glyphs(ch, size) {
  const G = GLYPHS[ch], k = size / 1000, sp = new THREE.ShapePath(), tok = G.d.match(/[MLQCZ]|-?[\d.]+/g); let i = 0, c = 'M'; const n = () => +tok[i++] * k, ny = () => -tok[i++] * k;
  while (i < tok.length) { if (/[MLQCZ]/.test(tok[i])) c = tok[i++]; if (c === 'M') sp.moveTo(n(), ny()); else if (c === 'L') sp.lineTo(n(), ny()); else if (c === 'Q') sp.quadraticCurveTo(n(), ny(), n(), ny()); else if (c === 'C') sp.bezierCurveTo(n(), ny(), n(), ny(), n(), ny()); else if (c === 'Z') { const s = sp.currentPath; if (s) s.autoClose = true; } }
  return { shapes: sp.toShapes(true), w: (G.bb[2] - G.bb[0]) * k, x0: G.bb[0] * k, cy: -(G.bb[1] + G.bb[3]) / 2 * k };
}
export function numeral(str, size, m, { depth = .2, bt = .12, bs = .06, seg = 10 } = {}) { // a word that is drawn whole stays whole, its letters joined
  const g = group(), parts = (GLYPHS[str] ? [str] : [...str]).map(ch => glyphs(ch, size)), gap = size * .06; let x = 0; const total = parts.reduce((s, p) => s + p.w, 0) + gap * (parts.length - 1);
  for (const p of parts) { const q = new THREE.ExtrudeGeometry(p.shapes, { depth, bevelEnabled: bt > 0, bevelThickness: bt, bevelSize: bs, bevelSegments: 3, curveSegments: seg }); q.translate(-total / 2 + x - p.x0, -p.cy, 0); g.add(mesh(q, m)); x += p.w + gap; }
  return g;
}
export function dateWheel(w, h, font = 700, ink = '#141414', paper = '#fbfaf6') { // the day in Ajman, on its own small wheel
  const c = canvas(256, Math.round(256 * h / w)), t = toTex(c), m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); let shown = 0;
  m.userData.live = true;
  m.userData.set = d => { if (d === shown) return false; shown = d; const g = c.getContext('2d'); g.fillStyle = paper; g.fillRect(0, 0, c.width, c.height); g.fillStyle = ink; g.font = `${font} ${c.height * .82}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), c.width / 2, c.height * .54, c.width * .9); t.needsUpdate = true; return true; };
  m.userData.set(20); return m;
}

// ————— wheels and the movement
export function gear(r, teeth, m, { h = .25, tooth = r * .07 + .08, rim = r * .16, spokes = 5, hub = r * .2, z = 0 } = {}) {
  const pts = []; for (let i = 0; i < teeth; i++) for (const [f, k] of [[0, 0], [.22, 1], [.42, 1], [.62, 0]]) { const a = (i + f) / teeth * TAU, q = k ? r : r - tooth; pts.push(V2(cos(a) * q, sin(a) * q)); }
  const holes = [], ri = r - tooth - rim; if (spokes && ri > hub * 1.3) for (let i = 0; i < spokes; i++) { const a0 = (i + .1) / spokes * TAU, a1 = (i + .9) / spokes * TAU, p = []; for (let k = 0; k <= 8; k++) { const a = lerp(a0, a1, k / 8); p.push(V2(cos(a) * ri, sin(a) * ri)); } for (let k = 8; k >= 0; k--) { const a = lerp(a0 + .12, a1 - .12, k / 8); p.push(V2(cos(a) * hub, sin(a) * hub)); } holes.push(p); }
  return plate(pts, z, h, [m, m], { bevel: min(.04, h / 4), holes, dir: 'r' });
}
export function jewel(r = .5) { return group(cyl(r * 1.45, .14, polish('gold'), 28), at3(dome([[r, 0], [r * .8, .1], [r * .3, .13], [r * .28, .02]], ruby(), 28), 0, 0, .08)); }
export function screw(r = .5, h = .24, m = polish()) { const s = at3(mesh(new THREE.BoxGeometry(r * 1.9, r * .24, .06), matte(0x08090a, .8)), 0, 0, h / 2 + .01, rnd() * PI); return group(lathe([[r, -h / 2], [r, h / 2 - .06], [r - .06, h / 2], [0, h / 2]], m, 28), s); }
export function spiral(r0, r1, turns, z, m, wire = .024) { const p = []; for (let k = 0; k <= turns * 40; k++) { const t = k / (turns * 40), a = t * turns * TAU, r = lerp(r0, r1, t); p.push(new THREE.Vector3(cos(a) * r, sin(a) * r, z)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), turns * 44, wire, 4, false), m); }
export function balanceWheel(r, m = polish('gold')) { const g = group(lathe([[r, -.2], [r, .2], [r - .3, .2], [r - .3, -.2]], m, 72)); for (let i = 0; i < 3; i++) g.add(at3(plate(bar(.3, r - .1), -.08, .16, [m, m], { bevel: .03 }), sin(i / 3 * TAU) * (r - .1) / 2, cos(i / 3 * TAU) * (r - .1) / 2, 0, -i / 3 * TAU)); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, s = cyl(.17, .3, m, 12); s.rotation.set(0, PI / 2, 0); g.add(at3(group(s), cos(a) * (r + .08), sin(a) * (r + .08), 0, a)); } return g; }
const striped = () => once('striped', () => { // Geneva stripes: each band is dressed at its own angle, so one is bright where the next is dark
  const c = canvas(512), h = canvas(512), g = c.getContext('2d'), q = h.getContext('2d');
  for (let y = 0; y < 512; y++) { const u = y % 128 / 128, v = 150 + 92 * u | 0, z = 40 + 170 * u ** 1.4 | 0; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(0, y, 512, 1); q.fillStyle = `rgb(${z},${z},${z})`; q.fillRect(0, y, 512, 1); }
  for (let i = 0; i < 1500; i++) { const y = rnd() * 512, k = rnd() * 40 - 20 | 0; g.fillStyle = `rgba(${200 + k},${200 + k},${200 + k},.28)`; g.fillRect(rnd() * 512 - 200, y, 420, 1); }
  const rep = [1 / 8, 1 / 8]; return mat({ color: 0xdfe1e4, metalness: 1, roughness: .27, map: toTex(c, { repeat: rep }), normalMap: normalsFrom(h, 7, { repeat: rep }), anisotropy: .4 });
});
const pearled = () => once('pearled', () => { // perlage: overlapping turned spots
  const c = canvas(512), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); const spot = (x, y) => { g.save(); g.beginPath(); g.arc(x, y, 40, 0, TAU); g.clip(); g.fillStyle = '#8c8c8c'; g.fillRect(x - 40, y - 40, 80, 80); g.lineWidth = 1.4; for (let r = 39; r > 1; r -= 3) { const v = 110 + rnd() * 70 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } g.restore(); };
  for (let y = 0; y <= 576; y += 64) for (let x = 0; x <= 576; x += 64) spot(x, y); return mat({ color: 0xb6b9be, metalness: 1, roughness: .3, normalMap: normalsFrom(c, 1.6, { repeat: [1 / 8, 1 / 8] }) }); });
export { striped, pearled };
// A self-winding or hand-wound movement seen from the back, turning: a schematic, not a maker's calibre.
export function movement(R, { rotor = 'gold', z = 0, beat = 4, chrono = false, front = null, flat = 1 } = {}) {
  const g = group(), st = striped(), P = polish(), G = polish('gold'), back = group(); back.rotation.y = PI; g.add(plate(circlePts(R, 120), -.9, 1.4, [front || pearled(), P], { bevel: .15 }), back); g.position.z = z; g.scale.z = flat;
  const b = (pts, zz = .9) => back.add(plate(chaikin(pts, 3), zz, .8, [st, P], { bevel: .24, segs: 3, dir: 'x' }));
  const k = R / 14, gem = (x, y, z, r = .5) => back.add(at3(group(lathe([[r * 1.75, 0], [r * 1.6, .1], [r * 1.05, .1], [r, -.05]], G, 36), at3(jewel(r), 0, 0, -.12)), x * k, y * k, z)), S = l => l.map(([x, y]) => V2(x * k, y * k));
  b(S([[-13, -1], [-12.4, 5], [-8, 10.5], [-1, 13.2], [3.4, 12.6], [3, 7], [-2, 3.4], [-4, -1]]));
  b(S([[4.4, 12.4], [9, 10], [12.8, 4.2], [13, 0], [8.4, -.8], [4.6, 2], [4.2, 7]]));
  b(S([[-13, -2.2], [-4.4, -2.2], [-2.8, -5.4], [-6, -8], [-10, -8.8], [-12.4, -5.4]]));
  b(S([[1, -12.9], [6, -12.6], [8.4, -8.2], [5.6, -6.4], [1.4, -7.4], [.2, -8.6], [1.2, -9.8], [3, -10]]), 1.45); // the balance cock, reaching over the wheel
  if (!front) { // under the dial: the wheels that carry the hands, the winding stem and its levers
    const on = (o, x, y, z = .9) => g.add(at3(o, x * k, y * k, z)), lev = pts => g.add(plate(chaikin(S(pts), 3), .9, .3, [satin(), P], { bevel: .1, segs: 2 }));
    on(gear(2.3 * k, 30, G, { h: .24, spokes: 0 }), 0, 0); on(gear(2.9 * k, 48, P, { h: .18, spokes: 5 }), 4.6, 1.6); on(gear(1.5 * k, 20, G, { h: .3, spokes: 0 }), 7.9, -1.2); on(gear(3.6 * k, 62, G, { h: .16, spokes: 6 }), -5, -5.4);
    lev([[13.4, -.7], [9.6, -.7], [9.6, .7], [13.4, .7]]); lev([[11.6, 1.8], [8.8, 5.6], [5, 7.2], [4.6, 6], [7.6, 4.4], [10, 1.4]]); lev([[-12.6, 2], [-9, 7.6], [-3, 10.6], [-2.6, 9.4], [-7.6, 6.4], [-11, 1.6]]); lev([[3, -12.8], [9, -9.6], [11.6, -5], [10.2, -4.6], [7.6, -8.2], [2.4, -11.2]]);
    for (const [x, y] of [[6, 6.4], [10.6, 2.6], [-11.4, 2.6], [-3.6, 9.6], [3.6, -11.8], [10.6, -5.6], [-1, -11.6], [-12, -3]]) on(screw(.6, .3, P), x, y, 1.25); for (const [x, y] of [[4.6, 1.6], [-5, -5.4], [-6, 2.4], [1, 7], [.6, -6.6]]) on(jewel(.46), x, y, .95);
  }
  const wheels = [[[-5.4, 6.6], 4.3, 64, .5, .12], [[4.4, 5.2], 3.1, 52, .35, -.35], [[8.2, .2], 2.4, 44, .3, 1], [[3.2, -.6], 2.1, 40, .62, -2.4], [[-1.9, -3], 1.5, 15, .7, 5]].map(([[x, y], r, n, zz, w], i) => { const q = pivot(0, gear(r * k, n, i < 4 ? G : P, i < 4 ? { h: .22 } : { h: .18, tooth: .4, rim: .2, spokes: 4 }), cyl(.3, .9, P, 16)); q.position.set(x * k, y * k, zz + .1); q.userData.w = w; back.add(q); return q; });
  for (const [x, y] of [[-5.4, 6.6], [4.4, 5.2], [8.2, .2], [-1, 10.4], [-9, -4.6]]) gem(x, y, 1.7); gem(1.2, -8.6, 2.25, .55); gem(3.2, -.6, 1.2, .4);
  for (const [x, y, z] of [[-11, 2.6], [1.8, 11.4], [11.4, 3], [-10.8, -6.8], [6, -11.4, 2.3], [-5, -4], [6.6, 10.4], [-3, 1]]) { const o = at3(screw(.68, .3, chrono ? blued() : P), x * k, y * k, z || 1.76); back.add(at3(lathe([[1.02, .02], [.7, -.02]], P, 32), x * k, y * k, z || 1.72), o); }
  const bal = pivot(0, balanceWheel(3.7 * k)); bal.position.set(1.2 * k, -8.6 * k, 1.02); const sp = spiral(.35, 1.9 * k, 9, .3, blued()); bal.add(sp); back.add(bal);
  let rot = null;
  if (rotor) { // a heavy rim, brushed and bevelled, engraved with the name of the emirate
    const m = polish(rotor), f = satin(rotor), arc = (r0, z0, r1, z1, k, t) => { const q = sheet(range(0, k, k).map(j => range(0, 72, 72).map(i => { const a = PI + i / 72 * PI, r = lerp(r0, r1, j / k); return [cos(a) * r, sin(a) * r, lerp(z0, z1, j / k)]; }))); return mesh(grain(q, 'r'), t); }, wing = s => { const x0 = R - 3.5, x1 = R - .5, q = sheet([[[x0 + .2, .9], [x1 - .2, .9]], [[x0, 0], [x1, 0]]].map(r => r.map(([x, z]) => [x * s, 0, z]))); return mesh(s > 0 ? flip(q) : q, m); }, ink = canvas(1024, 160), q = ink.getContext('2d');
    q.fillStyle = '#2a1c08'; q.font = '700 92px Amiri,serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (const x of [180, 512, 844]) q.fillText('عجمان', x, 74); for (const x of [346, 678]) { q.beginPath(); q.arc(x, 84, 7, 0, TAU); q.fill(); }
    const band = sheet([R - 3, R - .75].map(r => range(0, 60, 60).map(i => { const t = PI + .55 + i / 60 * (PI - 1.1); return [cos(t) * r, sin(t) * r, .925]; }))), uv = []; for (let j = 0; j < 2; j++) for (let i = 0; i <= 60; i++) uv.push(i / 60, j ? 0 : 1); band.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (band.attributes.normal.getZ(0) < 0) flip(band);
    const cutIn = mesh(band, once('cutIn' + rotor, () => mat({ map: toTex(ink), transparent: true, metalness: .6, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
    rot = pivot(2.35, arc(R - .7, .9, R - 3.3, .9, 6, f), arc(R - .5, .68, R - .7, .9, 1, m), arc(R - .5, 0, R - .5, .68, 1, m), arc(R - 3.3, .9, R - 3.5, .68, 1, m), arc(R - 3.5, .68, R - 3.5, 0, 1, m), wing(1), wing(-1), cutIn, plate([V2(-R + 2, -.6), V2(R - 2, -.6), V2(R - 3, .5), V2(2.6, 2.3), V2(-2.6, 2.3), V2(-R + 3, .5)], .12, .4, [f, m], { bevel: .12, segs: 2, holes: [circlePts(1.1, 24), ...[-1, 1].map(s => circlePts(1.9, 32, s * 5.6, .32).map(p => V2(p.x, (p.y - .32) * .36 + .42)))] }), lathe([[1.8, 0], [1.8, .7], [1.55, .9], [1.15, .92], [1.1, .8], [.45, .8]], P, 48)); back.add(rot); }
  return { group: g, rotor: rot, tick(t, spin = 0) { for (const q of wheels) q.rotation.z = Math.floor(t * beat * 2) / (beat * 2) * q.userData.w * .6; bal.rotation.z = 2.2 * sin(t * TAU * beat); if (rot) rot.rotation.z = .5 + spin + .12 * sin(t * .5); } };
}

// ————— assembly: named layers that can be lifted apart, each merged down to one draw per finish
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), bins = new Map(), gone = [];
  (function walk(o) {
    for (const c of [...o.children]) { if (c.userData.live) { if (c.isMesh) continue; const home = c.parent, m = c.matrix.clone(); bakeLive(c); if (home !== root) { const w = new THREE.Matrix4().multiplyMatrices(inv, home.matrixWorld).multiply(m); if (home.userData.live) continue; if (home.matrixWorld.equals(root.matrixWorld)) root.add(c); else { const holder = group(c); holder.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, home.matrixWorld)); holder.userData.keep = true; root.add(holder); } } continue; } if (c.userData.keep) continue; walk(c); }
    if (o.isMesh && o !== root && !o.userData.live) {
      const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      for (const [geo, m] of split(o)) { geo.applyMatrix4(M); if (M.determinant() < 0 && geo.index) { const i = geo.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } } if (!bins.has(m)) bins.set(m, []); bins.get(m).push(geo); }
      gone.push(o);
    }
  })(root);
  for (const o of gone) o.parent && o.parent.remove(o);
  const keep = new Set(); root.traverse(o => { if (o.isMesh || o.userData.live) for (let p = o; p && p !== root; p = p.parent) keep.add(p); }); (function prune(o) { for (const c of [...o.children]) keep.has(c) ? prune(c) : o.remove(c); })(root);
  for (const [m, list] of bins) root.add(new THREE.Mesh(mergeGeometries(list, false), m));
  return root;
}
function bakeLive(g) { const live = g.userData.live; g.userData.live = false; const p = g.position.clone(), r = g.rotation.clone(), s = g.scale.clone(), parent = g.parent; if (parent) parent.remove(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); bake(g); g.position.copy(p); g.rotation.copy(r); g.scale.copy(s); if (parent) parent.add(g); g.userData.live = live; }
function split(o) {
  const src = o.geometry, mats = [].concat(o.material), parts = mats.length > 1 && src.groups.length ? src.groups.map(g => [g.start, g.count, mats[g.materialIndex] || mats[0]]) : [[0, Infinity, mats[0]]];
  return parts.map(([start, count, m]) => {
    const g = new THREE.BufferGeometry(), whole = count === Infinity;
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const a = src.attributes[k]; let arr;
      if (a) arr = whole || src.index ? new Float32Array(a.array) : new Float32Array(a.array.subarray(start * n, (start + count) * n)); else arr = new Float32Array((whole || src.index ? src.attributes.position.count : count) * n).fill(k === 'color' ? 1 : 0);
      g.setAttribute(k, new THREE.BufferAttribute(arr, n));
    }
    const N = g.attributes.position.count; g.setIndex(new THREE.BufferAttribute(src.index ? new Uint32Array(whole ? src.index.array : src.index.array.slice(start, start + count)) : Uint32Array.from({ length: N }, (_, i) => i), 1));
    return [g, m];
  });
}

// a dial cut by an engine: f(x, y) → [height 0…1, light 0…1.2]; returns colour and relief
export function guilloche(R, rgb, f, after, strength = 2.4, size = TEX) {
  const c = canvas(size), h = canvas(size), g = c.getContext('2d', { willReadFrequently: true }), q = h.getContext('2d', { willReadFrequently: true }), C = g.createImageData(size, size), H = q.createImageData(size, size), k = 2 * R / size;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const [z, l] = f((i + .5) * k - R, R - (j + .5) * k), n = (j * size + i) * 4; for (let m = 0; m < 3; m++) { C.data[n + m] = rgb[m] * l; H.data[n + m] = z * 255; } C.data[n + 3] = H.data[n + 3] = 255; }
  g.putImageData(C, 0, 0); q.putImageData(H, 0, 0);
  if (after) { g.setTransform(1 / k, 0, 0, 1 / k, size / 2, size / 2); after(g); }
  return { map: toTex(c), normalMap: normalsFrom(h, strength) };
}

// both flanks of a case, hollow in the middle: `inner(y)` is where the metal stops
export function flanks(ys, { w, top, bot, inner, c = .4, cb = .4, lean = 1.25, face, edge, side = face, under = face }) {
  const g = group(); for (const mirror of [false, true]) g.add(loft(ys, y => { const W = w(y), t = top(y), b = bot(y), n = inner(y) || -.012; return [[n, b], [W - cb, b], [W, b + cb], [W, t - c], [W - c * lean, t], [n, t], [n, b]]; }, [[0, 1, under], [1, 2, edge], [2, 3, side], [3, 4, edge], [4, 5, face], [5, 6, side]], { caps: face, mirror })); return g;
}
export const hole = r => y => abs(y) >= r ? 0 : Math.sqrt(r * r - y * y);
export function crownOf(r, len, n, metal, end) { // fluted grip, along +x
  const R = t => { const u = (t / TAU * n % 1 + 1) % 1, k = r - .3 * max(0, 1 - abs(u - .5) * 5); return [cos(t) * k, sin(t) * k]; }, g = group(ringOf([[circ(r - .6), 0], [R, .4], [R, len - .5], [circ(r - .55), len]], metal, { n: n * 10 }), at3(end || cyl(r - .5, .12, metal, 48), 0, 0, len)); g.rotation.y = PI / 2; return g;
}
export const ease = (v, to, dt, k = 14) => abs(to - v) < 1e-4 ? to : v + (to - v) * (1 - Math.exp(-dt * k));
