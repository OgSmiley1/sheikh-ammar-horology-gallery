// The anatomy watch, in three dimensions. A grand complication of no maison's design and no
// logo: tourbillon, minute repeater, moon phase and chronograph, built from primitives so every part named on the Watchmaking page
// is a real object that can turn to face the reader, lift away, and glow.
// Bundled by scripts/build-watch3d.mjs into dist/watch3d.js; loaded by app.js only on
// the Watchmaking page, only when the stage nears the viewport, only with WebGL.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  LatheGeometry, Vector2, Vector3, CylinderGeometry, BoxGeometry, TorusGeometry, SphereGeometry, PlaneGeometry, ShapeGeometry,
  ExtrudeGeometry, Shape, Path, CanvasTexture, SRGBColorSpace, NoColorSpace, PMREMGenerator, ACESFilmicToneMapping,
  Color, TubeGeometry, CatmullRomCurve3, DirectionalLight, Raycaster, Vector2 as V2, BufferGeometry, Float32BufferAttribute,
  RepeatWrapping, Matrix4, ShapePath, CustomBlending, OneFactor, ZeroFactor, BackSide, DoubleSide, PCFShadowMap
} from 'three';
import GLYPHS from './glyphs.json';

const TAU = Math.PI * 2;
// phones get lighter textures and a lower pixel ratio: the GPU budget is the frame rate
const MOBILE = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth < 768);
// the horologist's name for each mesh group, for anyone reading userData
const PART_ID = { balance: 'balance_wheel', escapement: 'escapement', tourbillon: 'tourbillon_cage', barrel: 'mainspring_barrel', rotor: 'rotor', repeater: 'minute_repeater_gongs', calibre: 'gear_train', crystal: 'sapphire_crystal', bezel: 'case_bezel', case: 'case_middle', lugs: 'lugs', strap: 'strap', pushers: 'pushers', moon: 'moon_phase', counters: 'chronograph_counter' };

// ————— materials —————
const metal = (color, roughness, extra) => new MeshPhysicalMaterial({ color, metalness: 1, roughness, ...extra });
const steel = (rough = .14) => metal(0xe9e7e3, rough);
const rose = (rough = .1) => metal(0xeeb88f, rough);     // the case: warm rose gold
const gold = (rough = .22) => metal(0xe9bf78, rough);    // the train: gilt brass
const blued = () => metal(0x2348b8, .2);
const ruby = () => new MeshPhysicalMaterial({ color: 0xc0122f, metalness: 0, roughness: .06, clearcoat: 1, emissive: 0x000000 });
// sapphire: nothing but its own reflection, added over what lies beneath
const sapphire = (k = 1) => new MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: .02, ior: 1.77, transparent: true, depthWrite: false, blending: CustomBlending, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, envMapIntensity: k });

function canvasTex(size, draw, { repeat, data } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new CanvasTexture(c);
  t.colorSpace = data ? NoColorSpace : SRGBColorSpace;
  t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const DIAL_R = 16.25, CAGE_Y = -9.1;
const dialTexture = () => canvasTex(MOBILE ? 1024 : 2048, (g, s) => {
  const c = s / 2, k = s / 1024;
  const bg = g.createRadialGradient(c, c, 10 * k, c, c, c); // fumé: the blue deepens into night at the rim
  bg.addColorStop(0, '#2f6fae'); bg.addColorStop(.45, '#1c4a86'); bg.addColorStop(.8, '#0c2150'); bg.addColorStop(1, '#050d26');
  g.fillStyle = bg; g.fillRect(0, 0, s, s);
  g.translate(c, c);
  for (let i = 0; i < 300; i++) { // railway minute track, five divisions to the minute
    const a = i * TAU / 300, min = i % 5 === 0, five = i % 25 === 0;
    g.strokeStyle = `rgba(246,226,196,${five ? 1 : min ? .85 : .4})`; g.lineWidth = (five ? 3.4 : min ? 2 : 1) * k;
    const r1 = c * .972, r2 = c * (five ? .925 : min ? .938 : .952);
    g.beginPath(); g.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1); g.lineTo(Math.sin(a) * r2, -Math.cos(a) * r2); g.stroke();
  }
  g.fillStyle = '#f6e2c4'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `400 ${62 * k}px Amiri, serif`; g.fillText('عجمان', 0, -c * .36);
  g.font = `500 ${15 * k}px Jost, sans-serif`; g.letterSpacing = `${7 * k}px`; g.fillText('TOURBILLON', 3 * k, -c * .235);
});
// the engine-turned centre: rings that breathe in and out, as a rose engine cuts them
const guilloche = () => canvasTex(MOBILE ? 1024 : 2048, (g, s) => {
  const c = s / 2;
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); g.translate(c, c);
  g.lineWidth = s / 620;
  for (let r = .03; r < .66; r += .0125) for (const [sh, col] of [[0, 'rgba(255,255,255,.85)'], [.005, 'rgba(0,0,0,.85)']]) {
    g.strokeStyle = col; g.beginPath();
    for (let i = 0; i <= 720; i++) { const a = i / 720 * TAU, rr = (r + sh + Math.sin(a * 24 + (Math.round(r / .0125) % 2 ? Math.PI : 0)) * .0052 * Math.min(1, r * 4)) * c; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    g.stroke();
  }
  for (const r of [.69, .885]) { g.strokeStyle = '#fff'; g.lineWidth = s / 300; g.beginPath(); g.arc(0, 0, r * c, 0, TAU); g.stroke(); }
}, { data: true });
// the brushing direction, turned round the centre: what makes a sunray dial sweep with the light
const sunray = () => canvasTex(256, (g, s) => {
  const d = g.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const a = Math.atan2(s / 2 - y, x - s / 2), i = (y * s + x) * 4;
    d.data[i] = (-Math.sin(a) * .5 + .5) * 255; d.data[i + 1] = (Math.cos(a) * .5 + .5) * 255; d.data[i + 2] = 255; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
}, { data: true });
const perlage = () => canvasTex(512, (g, s) => {
  const n = 8, d = s / n;
  g.fillStyle = '#8f8d8a'; g.fillRect(0, 0, s, s);
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { // each spot is a tiny sunray, laid over the last
    const cx = x * d, cy = y * d, gr = g.createConicGradient(.6, cx, cy);
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 4 === 0 ? '#e6e4df' : i % 2 ? '#a9a7a3' : '#7d7b78');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, d * .66, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(40,38,36,.35)'; g.lineWidth = 1.5; g.stroke();
  }
}, { repeat: 1 / 9 });
const cotes = (lo, hi) => canvasTex(512, (g, s) => {
  for (let i = 0; i < 6; i++) {
    const w = s / 6, gr = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
    gr.addColorStop(0, lo); gr.addColorStop(.5, hi); gr.addColorStop(.97, lo); gr.addColorStop(1, '#55534f');
    g.fillStyle = gr; g.fillRect(i * w, 0, w, s);
  }
}, { repeat: 1 / 9 });
// alligator: rows of tiles, square at the centre and finer toward the edges
const alligator = bump => canvasTex(MOBILE ? 512 : 1024, (g, s) => {
  g.fillStyle = bump ? '#1a1a1a' : '#050a1a'; g.fillRect(0, 0, s, s);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const cols = [0, .07, .15, .24, .38, .62, .76, .85, .93, 1], rows = 13;
  for (let c = 0; c < cols.length - 1; c++) for (let r = -1; r < rows; r++) {
    const mid = c === 4, n = mid || c === 3 || c === 5 ? 1 : 2;
    for (let q = 0; q < n; q++) {
      const x = cols[c] * s + 3, w = (cols[c + 1] - cols[c]) * s - 6, h = s / rows / n, y = r * s / rows + q * h + (c % 2 ? h * .4 : 0) + 3, j = () => (rnd() - .5) * 9;
      const gr = g.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, Math.max(w, h) * .72), v = rnd() * 14;
      if (bump) { gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#c4c4c4'); gr.addColorStop(1, '#4a4a4a'); }
      else { gr.addColorStop(0, `rgb(${28 + v},${44 + v},${88 + v})`); gr.addColorStop(1, `rgb(${10 + v * .4},${18 + v * .4},${44 + v * .4})`); }
      g.fillStyle = gr; g.beginPath(); g.moveTo(x + j(), y + 5 + j()); g.quadraticCurveTo(x + w / 2, y + j() * .6, x + w + j() * .4, y + 5 + j()); g.quadraticCurveTo(x + w + 2, y + h / 2, x + w + j() * .4, y + h - 8 + j()); g.quadraticCurveTo(x + w / 2, y + h - 3, x + j(), y + h - 8 + j()); g.closePath(); g.fill();
    }
  }
  g.strokeStyle = bump ? '#fff' : '#caa06f'; g.lineWidth = s / 110; g.lineCap = 'round'; g.setLineDash([s / 42, s / 60]); // saddle stitch
  for (const x of [.055, .945]) { g.beginPath(); g.moveTo(x * s, 0); g.lineTo(x * s, s); g.stroke(); }
}, { data: bump });

// ————— shapes —————
function gearShape(teeth, r, tooth = .5, hole = .5, club = false, solid = false) {
  const sh = new Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = i * TAU / teeth, a1 = a0 + TAU / teeth * .25, a2 = a0 + TAU / teeth * .5, a3 = a0 + TAU / teeth * .75;
    const pt = (rr, a) => [Math.cos(a) * rr, Math.sin(a) * rr];
    const p0 = pt(r - tooth, a0), p1 = pt(r, a1), p2 = pt(r, club ? a1 + .02 : a2), p3 = pt(r - tooth, a3);
    if (i === 0) sh.moveTo(...p0); else sh.lineTo(...p0);
    sh.lineTo(...p1); sh.lineTo(...p2); sh.lineTo(...p3);
  }
  sh.closePath();
  const h = new Path(); h.absarc(0, 0, hole, 0, TAU, true); sh.holes.push(h);
  if (r > 2.4 && !solid) { // crossings: five slim spokes, as a finished wheel is cut
    const n = 5, ro = r * .8, ri = r * .3, d = .13;
    for (let k = 0; k < n; k++) {
      const a = k * TAU / n + .4, b = a + TAU / n, w = new Path();
      w.absarc(0, 0, ro, a + d * .6, b - d * .6, false); w.absarc(0, 0, ri, b - d * 1.6, a + d * 1.6, true); w.closePath(); sh.holes.push(w);
    }
  }
  return sh;
}
const disc = (r, hx, hy, hr) => { const s = new Shape(); s.absarc(0, 0, r, 0, TAU); if (hr) { const h = new Path(); h.absarc(hx, hy, hr, 0, TAU, true); s.holes.push(h); } return s; };
const extrude = (shape, depth, bevel = .08, curveSegments = 32) => new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments });
// a turned profile whose faces stay flat and whose edges catch one thin line of light
function lathe(pts, seg = MOBILE ? 96 : 160, e = .07) {
  const v = pts.map(p => new Vector2(...p)), out = [v[0]];
  for (let i = 1; i < v.length - 1; i++) for (const [q, m] of [[v[i - 1], 2], [v[i - 1], 1], [v[i + 1], 1], [v[i + 1], 2]]) {
    const d = q.clone().sub(v[i]), l = d.length(); out.push(v[i].clone().add(d.multiplyScalar(Math.min(e * m, l * .24 * m) / l)));
  }
  out.push(v[v.length - 1]);
  const g = new LatheGeometry(out, seg); g.rotateX(Math.PI / 2); return g;
}
// flat-cut facets from a list of triangles
function facets(tris) { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(tris.flat(2), 3)); g.computeVertexNormals(); return g; }
// a dauphine hand: two mirror facets meeting on one ridge
function dauphine(len, w, tail, h = .3) {
  const T = [0, -tail, h], N = [0, len, h], L = [-w, len * .12, 0], R = [w, len * .12, 0], t = [0, -tail, 0], n = [0, len, 0];
  return facets([[T, N, L], [T, R, N], [L, N, n], [T, L, t], [N, R, n], [R, T, t], [t, L, n], [t, n, R]]);
}
// an applied baton: a hipped roof, polished on every slope
function baton(w, l, h) {
  const a = [-w / 2, -l / 2, 0], b = [w / 2, -l / 2, 0], c = [w / 2, l / 2, 0], d = [-w / 2, l / 2, 0], p = [0, -l / 2 + w * .5, h], q = [0, l / 2 - w * .5, h];
  return facets([[a, b, p], [b, c, q], [b, q, p], [c, d, q], [d, a, p], [d, p, q]]);
}
// applied numerals: Eastern Arabic, cut from Amiri by the vitrine's own glyph file
function glyph(text, size, depth, mat) {
  const k = size / 1000, group = new Group(), shapes = [...text].map(ch => {
    const G = GLYPHS[ch], sp = new ShapePath(), tok = G.d.match(/[MLQCZ]|-?[\d.]+/g); let i = 0, c = 'M';
    const x = () => +tok[i++] * k, y = () => -tok[i++] * k;
    while (i < tok.length) {
      if (/[MLQCZ]/.test(tok[i])) c = tok[i++];
      if (c === 'M') sp.moveTo(x(), y()); else if (c === 'L') sp.lineTo(x(), y()); else if (c === 'Q') sp.quadraticCurveTo(x(), y(), x(), y()); else if (c === 'C') sp.bezierCurveTo(x(), y(), x(), y(), x(), y());
    }
    return { shapes: sp.toShapes(true), w: (G.bb[2] - G.bb[0]) * k, x0: G.bb[0] * k, cy: -(G.bb[1] + G.bb[3]) / 2 * k };
  });
  let x = -(shapes.reduce((a, g) => a + g.w, 0) + size * .07 * (shapes.length - 1)) / 2;
  for (const g of shapes) {
    const m = new Mesh(new ExtrudeGeometry(g.shapes, { depth, bevelEnabled: true, bevelSize: .05, bevelThickness: .07, bevelSegments: 2, curveSegments: 10 }), mat);
    m.position.set(x - g.x0, -shapes[0].cy, 0); m.castShadow = true; m.userData.part = 'dial'; group.add(m); x += g.w + size * .07;
  }
  return group;
}
// a strap half: a padded section swept along the curve a strap takes from the lugs
function strapGeometry(sign) {
  const path = new CatmullRomCurve3([[20.6, -2.7], [24.6, -3.6], [30, -7], [34.6, -13.5], [36.6, -22], [36.4, -30]].map(([y, z]) => new Vector3(0, y * sign, z)));
  const N = 48, M = 28, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = path.getPoint(t), tg = path.getTangent(t), nrm = new Vector3(0, -tg.z, tg.y).multiplyScalar(sign), hw = 9.75 - t * 1.6, th = 1.5 - t * .5;
    for (let j = 0; j <= M; j++) {
      const a = j / M * TAU, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .35 * hw, y = Math.sin(a), u = x / hw, pad = (y > 0 ? th * (1.25 - .5 * u ** 4) : th * .7) * Math.sign(y) * Math.abs(y) ** .6;
      pos.push(x, c.y + nrm.y * pad, c.z + nrm.z * pad); uv.push(u * .5 + .5, t * 1.5);
    }
  }
  const W = M + 1; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * W + j, b = a + W; sign > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// the photographer's tent: a dark room, long softboxes, one hard sparkle, black flags for contrast
function studio(renderer) {
  // graded walls, so that a flat polished face carries a gradient and never one dead tone
  const wall = canvasTex(512, (g, n) => {
    const v = g.createLinearGradient(0, 0, 0, n); [[0, '#e9e1d6'], [.3, '#8d8073'], [.5, '#4a4038'], [.72, '#1b1713'], [1, '#5d5147']].forEach(q => v.addColorStop(...q));
    g.fillStyle = v; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 6; i++) { const x = (i + .5) * n / 6, h = g.createLinearGradient(x - n / 12, 0, x + n / 12, 0), c = i % 2 ? '255,236,214' : '0,0,0'; h.addColorStop(0, `rgba(${c},0)`); h.addColorStop(.5, `rgba(${c},.34)`); h.addColorStop(1, `rgba(${c},0)`); g.fillStyle = h; g.fillRect(x - n / 12, 0, n / 6, n); }
  });
  const s = new Scene(); s.add(new Mesh(new SphereGeometry(60, 48, 24), new MeshBasicMaterial({ map: wall, side: BackSide })));
  const box = (w, h, x, y, z, k, warm = 1) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k, k * (.96 + .04 * (1 - warm)), k * (1 - .14 * warm)), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(54, 22, 0, 42, 14, 7);        // overhead bank
  box(10, 64, -40, 6, 16, 9);       // left strip
  box(6, 60, 42, 2, 10, 7, 0);      // right strip, cooler
  box(64, 9, 0, -30, 30, 1.6);      // low bounce
  box(46, 14, 0, 20, -42, 3);       // rim behind
  box(80, 50, -8, 18, 52, 1.15);     // broad, quiet front fill
  box(8, 8, 24, 26, 36, 14);        // the sparkle
  box(24, 44, -34, 4, -34, 2.4); box(24, 44, 34, 4, -34, 2.4, 0); // the caseback's own light
  const pm = new PMREMGenerator(renderer), env = pm.fromScene(s, .012).texture; pm.dispose(); return env;
}

export function mount(stage, { reduced = false, onPick, labels = null } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage3d';
  canvas.setAttribute('role', 'application');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, MOBILE ? 1.75 : 2); let dpr = DPR, slow = 0, fast = 0;
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.environment = studio(renderer);
  const glass = k => { const m = sapphire(k); m.envMap = scene.environment; return m; };
  const key = new DirectionalLight(0xfff2e2, 1.35); key.position.set(-26, 46, 70); scene.add(key);
  key.castShadow = true; key.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); key.shadow.radius = 3; key.shadow.normalBias = .06; key.shadow.bias = -.0006;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 160 });
  const rim = new DirectionalLight(0xd8bd8a, 1); rim.position.set(-40, -10, -50); scene.add(rim);
  const camera = new PerspectiveCamera(28, 1, .1, 1000);
  camera.position.set(0, 0, 120);

  const watch = new Group(); scene.add(watch);
  const parts = {}; // part name → [meshes]
  const add = (part, mesh, parent = watch) => { mesh.userData.part = part; mesh.userData.partId = PART_ID[part] || part; if (part !== 'crystal') mesh.castShadow = mesh.receiveShadow = true; (parts[part] ||= []).push(mesh); parent.add(mesh); return mesh; };

  // case: a turned middle with a brushed flank between two polished bevels, and four sculpted lugs
  add('case', new Mesh(lathe([[15.5, -4.6], [18.2, -4.7], [19.6, -3.7], [20, -3.1], [20, 1.1], [19.5, 1.9], [18.9, 2.2], [16.3, 2.2]]), rose(.13)));
  const lugShape = new Shape();
  lugShape.moveTo(13.4, 1.9); lugShape.lineTo(17.6, 1.9); lugShape.bezierCurveTo(21.4, 1.7, 24.6, -.6, 26.1, -5); lugShape.quadraticCurveTo(26.2, -6.1, 25.1, -6.1); lugShape.lineTo(23.7, -5.9); lugShape.bezierCurveTo(21.8, -4.7, 19, -4.3, 13.4, -4.3); lugShape.closePath();
  const lugG = extrude(lugShape, 2.5, .42, 20); lugG.translate(0, 0, -1.25); lugG.applyMatrix4(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const lug = add('lugs', new Mesh(lugG, rose(.09))); lug.position.x = sx * 11.3; if (sy < 0) lug.rotation.z = Math.PI; }
  // the strap belongs to the picture, not to the anatomy: it steps away when a part is chosen
  const strapMat = new MeshPhysicalMaterial({ map: alligator(false), bumpMap: alligator(true), bumpScale: 7, roughness: .42, clearcoat: .35, clearcoatRoughness: .35, transparent: true });
  for (const t of [strapMat.map, strapMat.bumpMap]) t.wrapT = RepeatWrapping;
  const straps = [1, -1].map(s => { const m = new Mesh(strapGeometry(s), strapMat); m.receiveShadow = true; m.userData.part = 'strap'; m.userData.partId = 'strap'; watch.add(m); return m; });
  // bezel: polished dome, a fine coin edge, and an engraved minute scale
  const bezel = add('bezel', new Mesh(lathe([[16.2, 2.2], [19, 2.2], [19.25, 2.7], [19.1, 3.1], [18.5, 3.75], [17.3, 4.2], [16.35, 4.2], [16.2, 3.9]]), rose(.05)));
  const coin = new CylinderGeometry(19.42, 19.42, .5, 180 * 2, 1, true), cp = coin.attributes.position;
  for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)), r = Math.round(a / TAU * 360) % 2 ? 19.22 : 19.46; cp.setX(i, Math.cos(a) * r); cp.setZ(i, Math.sin(a) * r); }
  const coinM = new Mesh(coin.toNonIndexed().rotateX(Math.PI / 2), rose(.12)); coinM.geometry.computeVertexNormals(); coinM.position.z = 2.46; coinM.userData.part = 'bezel'; bezel.add(coinM);
  const tickMat = metal(0x3a2014, .5);
  for (let i = 0; i < 60; i++) {
    const a = i * TAU / 60, big = i % 5 === 0, m = new Mesh(new BoxGeometry(big ? .2 : .1, big ? .95 : .6, .05), tickMat);
    m.position.set(Math.sin(a) * 17.85, Math.cos(a) * 17.85, 3.99); m.rotation.set(-.36 * Math.cos(a), .36 * Math.sin(a), -a); m.userData.part = 'bezel'; bezel.add(m);
  }
  // crystal: domed sapphire, only its reflections
  const crystal = add('crystal', new Mesh(lathe([[0, 5.15], [4, 5.1], [8, 4.95], [12, 4.68], [15, 4.4], [16.1, 4.15]], 128, 0), glass(.5)));
  // glass is nothing but reflection, so when it is chosen a fine rim of light draws its edge
  const edge = new MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0, depthWrite: false }); edge.userData.edge = true;
  for (const [r, z, w] of [[16.05, 4.2, .13], [12, 4.7, .05], [6, 5.04, .04]]) { const m = add('crystal', new Mesh(new TorusGeometry(r, w, 10, 128), edge), crystal); m.position.z = z; m.castShadow = m.receiveShadow = false; }
  // dial: fumé sunray with an engine-turned centre, opened at six over the tourbillon
  const dialG = new ShapeGeometry(disc(DIAL_R, 0, CAGE_Y, 4.95), 128), dp = dialG.attributes.position, du = dialG.attributes.uv;
  for (let i = 0; i < dp.count; i++) du.setXY(i, dp.getX(i) / DIAL_R / 2 + .5, dp.getY(i) / DIAL_R / 2 + .5);
  const dial = add('dial', new Mesh(dialG, metal(0xffffff, .34, { map: dialTexture(), bumpMap: guilloche(), bumpScale: 1.6, anisotropy: .85, anisotropyMap: sunray(), metalness: .92 })));
  dial.position.z = 1;
  add('dial', new Mesh(lathe([[16.05, .95], [16.35, 2.4], [16.35, 3.6]], 128), metal(0x16294f, .3))); // rehaut
  add('dial', new Mesh(lathe([[4.75, .1], [4.75, 1.22], [4.95, 1.34], [5.3, 1.3], [5.42, 1.02]], 96), rose(.06))).position.y = CAGE_Y;
  const onDial = (m, x, y, r = 0) => { m.position.set(x, y, .02); m.rotation.z = r; m.castShadow = true; m.userData.part = 'dial'; dial.add(m); };
  onDial(glyph('١٢', 6.2, .3, rose(.08)), 0, 11.5);
  const ixMat = rose(.05);
  for (let i = 1; i < 12; i++) if (i !== 6) { const a = i * TAU / 12, l = i % 3 ? 2.7 : 1.7, r = 14.1 - l / 2; onDial(new Mesh(baton(.82, l, .5), ixMat), Math.sin(a) * r, Math.cos(a) * r, -a); }
  // the moon at nine: a night sky carrying two gold moons, turned to the moon's true age tonight
  const SUB = 7.75, ring = (part, x, r) => { const m = add(part, new Mesh(lathe([[r - .3, .02], [r - .28, .3], [r, .38], [r + .24, .2], [r + .3, 0]], 96, .03), rose(.06)), dial); m.position.set(x, .9, 0); return m; };
  const subTex = draw => canvasTex(512, (g, s) => { g.translate(s / 2, s / 2); draw(g, s / 2); });
  const face = (part, x, r, map, extra) => { const m = add(part, new Mesh(new CylinderGeometry(r, r, .04, 72).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), metal(0xffffff, .38, { map, metalness: .55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .5, ...extra })), dial); m.position.set(x, .9, .05); return m; };
  ring('moon', -SUB, 3.25);
  const sky = face('moon', -SUB, 3, subTex((g, c) => {
    const n = g.createRadialGradient(0, 0, 0, 0, 0, c); n.addColorStop(0, '#16306e'); n.addColorStop(1, '#040a20'); g.fillStyle = n; g.beginPath(); g.arc(0, 0, c, 0, TAU); g.fill();
    let q = 11; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; g.fillStyle = '#f3d9a4';
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * c * .92; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, c * (.008 + rnd() * .014), 0, TAU); g.fill(); }
  }));
  const moonDisc = new Group(); moonDisc.userData.part = 'moon'; moonDisc.position.set(-SUB, .9, .1); dial.add(moonDisc);
  for (const y of [1.62, -1.62]) { const m = add('moon', new Mesh(new SphereGeometry(1.02, 36, 18), metal(0xfff0c8, .34)), moonDisc); m.scale.z = .22; m.position.y = y; }
  // the plate that hides the waning moon: two arcs, as every moon-phase aperture is cut
  const veil = new Shape(); veil.absarc(0, 0, 3, Math.PI, TAU, false); veil.absarc(1.78, 0, 1.22, 0, Math.PI, false); veil.absarc(-1.78, 0, 1.22, 0, Math.PI, false); veil.closePath();
  const plate = add('moon', new Mesh(extrude(veil, .12, .04, 40), rose(.28)), dial); plate.position.set(-SUB, .9, .36);
  { const age = ((Date.now() / 864e5 - 10962.7597) / 29.530588853 % 1 + 1) % 1; moonDisc.rotation.z = Math.PI / 2 - age * Math.PI; }
  // the chronograph counter at three: thirty minutes, one slim hand
  ring('counters', SUB, 3.25);
  face('counters', SUB, 3, subTex((g, c) => {
    g.fillStyle = '#0a1d45'; g.beginPath(); g.arc(0, 0, c, 0, TAU); g.fill();
    for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(255,255,255,${i % 2 ? .05 : .11})`; g.lineWidth = c * .02; g.beginPath(); g.arc(0, 0, c * (.06 + i * .036), 0, TAU); g.stroke(); }
    for (let i = 0; i < 30; i++) { const a = i * TAU / 30, big = i % 5 === 0; g.strokeStyle = '#f6e2c4'; g.lineWidth = c * (big ? .03 : .015); g.beginPath(); g.moveTo(Math.sin(a) * c * .94, -Math.cos(a) * c * .94); g.lineTo(Math.sin(a) * c * (big ? .8 : .86), -Math.cos(a) * c * (big ? .8 : .86)); g.stroke(); }
    g.fillStyle = '#f6e2c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${c * .25}px "IBM Plex Sans Arabic", sans-serif`;
    for (const [s, a] of [['٣٠', 0], ['١٠', TAU / 3], ['٢٠', TAU * 2 / 3]]) g.fillText(s, Math.sin(a) * c * .62, -Math.cos(a) * c * .62);
  }));
  const tally = add('counters', new Mesh(dauphine(2.3, .2, .7, .12), rose(.05)), dial); tally.position.set(SUB, .9, .22);
  add('counters', new Mesh(new CylinderGeometry(.3, .3, .3, 24).rotateX(Math.PI / 2), rose(.05)), dial).position.set(SUB, .9, .24);
  // hands
  const hour = add('hands', new Mesh(dauphine(8.7, .95, 2), rose(.05))); hour.position.z = 1.95;
  const minute = add('hands', new Mesh(dauphine(13.2, .72, 2.4), rose(.05))); minute.position.z = 2.3;
  const second = add('hands', new Mesh(dauphine(14.4, .14, 3.8, .1), rose(.12))); second.position.z = 2.7;
  second.add(new Mesh(new CylinderGeometry(.5, .5, .1, 32).rotateX(Math.PI / 2), second.material)); second.children[0].position.y = -3.3; second.children[0].userData.part = 'hands';
  add('hands', new Mesh(lathe([[0, .5], [.45, .45], [.72, .2], [.72, -1.4]], 48), rose(.05))).position.z = 2.45;
  // crown, deeply fluted, set with a cabochon; and two pump pushers
  const crownG = new Group(); crownG.userData.part = 'crown'; crownG.position.set(19.5, 0, -1); watch.add(crownG);
  const flute = new Shape(); for (let i = 0; i < 28; i++) { const a = i * TAU / 28; for (const [d, r] of [[0, 2.95], [.35, 3], [.5, 2.62], [.85, 2.62]]) flute[i || d ? 'lineTo' : 'moveTo'](Math.cos(a + d * TAU / 28) * r, Math.sin(a + d * TAU / 28) * r); } flute.closePath();
  add('crown', new Mesh(new CylinderGeometry(1.5, 1.7, 1.4, 32).rotateZ(Math.PI / 2), rose(.12)), crownG).position.x = .5;
  add('crown', new Mesh(extrude(flute, 2.9, .3).rotateY(Math.PI / 2), rose(.09)), crownG).position.x = 1.3;
  add('crown', new Mesh(lathe([[1.6, 0], [2.45, 0], [2.2, .35], [1.6, .4]], 64).rotateY(Math.PI / 2), rose(.05)), crownG).position.x = 4.45;
  const cab = add('crown', new Mesh(new SphereGeometry(1.75, 40, 20), new MeshPhysicalMaterial({ color: 0x0a2a86, roughness: .03, clearcoat: 1, ior: 1.77 })), crownG); cab.scale.x = .5; cab.position.x = 4.55;
  for (const a of [.62, -.62]) {
    const pg = new Group(); pg.userData.part = 'pushers'; pg.position.set(Math.cos(a) * 19.5, Math.sin(a) * 19.5, -1); pg.rotation.z = a; watch.add(pg);
    add('pushers', new Mesh(new CylinderGeometry(.8, .8, 2.2, 24).rotateZ(Math.PI / 2), rose(.1)), pg).position.x = 1;
    add('pushers', new Mesh(lathe([[0, 1.7], [1.05, 1.7], [1.4, 1.4], [1.4, .3], [1.2, 0], [0, 0]], 48).rotateY(Math.PI / 2), rose(.06)), pg).position.x = 1.7;
  }

  // ————— the movement, seen through the exhibition caseback —————
  const mvt = new Group(); mvt.rotation.y = Math.PI; watch.add(mvt); // its +z faces the caseback
  add('calibre', new Mesh(extrude(disc(15.6, 0, CAGE_Y, 4.85), 1, .06, 96), metal(0x8d8a88, .34, { map: perlage() })), mvt).position.z = -.75;
  const back = add('case', new Mesh(lathe([[13.5, -4.3], [13.5, -5], [13.9, -5.35], [15.4, -5.25], [16.6, -4.6]]), rose(.08)));
  // the caseback sapphire reflects less than the front: head-on, a full reflection would wash out the movement
  add('crystal', new Mesh(new CylinderGeometry(13.6, 13.6, .3, 96).rotateX(Math.PI / 2), glass(.12))).position.z = -4.85;
  const POS = { barrel: [-5.6, 6.4], center: [0, 0], third: [4.6, 3.8], fourth: [6.6, -1.6], cage: [0, CAGE_Y] };
  const at = (m, [x, y], z) => { m.position.set(x, y, z); return m; };
  const barrel = at(add('barrel', new Mesh(extrude(gearShape(72, 5.4, .3, 1, false, true), .9, .05), gold(.24)), mvt), POS.barrel, .5);
  add('barrel', new Mesh(lathe([[1.6, .1], [4.3, .1], [4.5, 0]], 96), gold(.12)), barrel).position.z = .95;
  add('barrel', new Mesh(new CylinderGeometry(1.4, 1.4, .5, 6).rotateX(Math.PI / 2), steel(.15)), barrel).position.z = 1.15;
  const wheels = [
    at(add('calibre', new Mesh(extrude(gearShape(64, 4.2, .28, .4), .3, .04), gold(.16)), mvt), POS.center, .55),
    at(add('calibre', new Mesh(extrude(gearShape(56, 3.2, .24, .35), .3, .04), gold(.16)), mvt), POS.third, .75),
    at(add('calibre', new Mesh(extrude(gearShape(48, 2.6, .22, .3), .3, .04), gold(.16)), mvt), POS.fourth, .6)
  ];
  for (const w of wheels) { w.userData.layer = 'train'; const pin = add('calibre', new Mesh(new CylinderGeometry(.42, .42, 1, 16).rotateX(Math.PI / 2), steel(.08)), w); pin.position.z = .2; }
  // the tourbillon: a three-armed cage turning once a minute, carrying escapement and balance
  const cage = new Group(); cage.userData.part = 'tourbillon'; cage.scale.setScalar(.93); at(cage, POS.cage, 0); mvt.add(cage);
  for (const z of [.2, 1.95]) add('tourbillon', new Mesh(new TorusGeometry(4.7, z > 1 ? .22 : .15, 12, 96), steel(.05)), cage).position.z = z;
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + .5;
    for (const [z, r] of [[2.05, 0], [0, 0]]) { const arm = add('tourbillon', new Mesh(baton(.62, 4.7, .2), steel(.05)), cage); arm.position.set(Math.cos(a) * 2.35, Math.sin(a) * 2.35, z); arm.rotation.set(z ? 0 : Math.PI, 0, z ? a - Math.PI / 2 : Math.PI / 2 + a); if (!z) arm.scale.x = .75; }
    add('tourbillon', new Mesh(new CylinderGeometry(.26, .26, 1.8, 16).rotateX(Math.PI / 2), steel(.06)), cage).position.set(Math.cos(a) * 4.7, Math.sin(a) * 4.7, 1.08);
    for (const z of [2.22, -.02]) add('tourbillon', new Mesh(new CylinderGeometry(.3, .3, .16, 16).rotateX(Math.PI / 2), blued()), cage).position.set(Math.cos(a) * 4.3, Math.sin(a) * 4.3, z);
  }
  for (const z of [2.3, -.12]) { add('tourbillon', new Mesh(new CylinderGeometry(.62, .62, .2, 32).rotateX(Math.PI / 2), gold(.1)), cage).position.z = z; add('tourbillon', new Mesh(new SphereGeometry(.36, 20, 12), ruby()), cage).position.z = z; }
  const escape = at(add('escapement', new Mesh(extrude(gearShape(15, 1.4, .42, .2, true), .25, .02), blued()), cage), [2.6, -1.6], .6);
  const pallet = new Group(); at(pallet, [1.1, -2.6], .8); pallet.scale.setScalar(.55); pallet.userData.base = 2.05; pallet.rotation.z = 2.05; cage.add(pallet);
  const forkShape = new Shape(); forkShape.moveTo(-2.6, .35); forkShape.lineTo(2.2, .35); forkShape.lineTo(2.6, 1.3); forkShape.lineTo(2.9, -.5); forkShape.lineTo(-2.4, -.35); forkShape.lineTo(-2.9, -1.4); forkShape.lineTo(-3.2, .4); forkShape.closePath();
  add('escapement', new Mesh(extrude(forkShape, .25, .02), steel(.1)), pallet);
  for (const x of [2.7, -3]) add('escapement', new Mesh(new BoxGeometry(.35, .9, .35), ruby()), pallet).position.set(x, x > 0 ? .9 : -1, .2);
  const balance = new Group(); at(balance, [0, 0], 1.25); balance.scale.setScalar(.86); cage.add(balance);
  add('balance', new Mesh(new TorusGeometry(3.3, .3, 16, 96), gold(.08)), balance);
  for (const a of [0, Math.PI / 2]) add('balance', new Mesh(new BoxGeometry(6.6, .26, .18), gold(.1)), balance).rotation.z = a;
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; const w = add('balance', new Mesh(new CylinderGeometry(.18, .18, .42, 12), gold(.08)), balance); w.position.set(Math.cos(a) * 3.62, Math.sin(a) * 3.62, 0); w.rotation.z = a - Math.PI / 2; }
  const spiral = []; for (let i = 0; i <= 420; i++) { const t = i / 420, a = t * TAU * 8, r = .55 + t * 2.1; spiral.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, .35)); }
  add('balance', new Mesh(new TubeGeometry(new CatmullRomCurve3(spiral), MOBILE ? 420 : 840, .045, 5), blued()), balance);
  // bridges: Côtes de Genève on the flats, mirror anglage on every edge
  const bridgeMat = [metal(0xf2efe9, .24, { map: cotes('#a9a6a0', '#efece6') }), steel(.04)];
  // skeleton bridges: narrow arms, so the barrel, train and balance stay in view
  const bar = (x1, y1, x2, y2, w) => {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * w, ny = Math.cos(a) * w, sh = new Shape();
    sh.moveTo(x1 + nx, y1 + ny); sh.lineTo(x2 + nx, y2 + ny); sh.absarc(x2, y2, w, a + Math.PI / 2, a - Math.PI / 2, true);
    sh.lineTo(x1 - nx, y1 - ny); sh.absarc(x1, y1, w, a - Math.PI / 2, a - Math.PI * 1.5, true);
    return sh;
  };
  for (const [x1, y1, x2, y2, w, z] of [[-13, 9, -5.6, 6.4, 1.5, 1.4], [-5.6, 6.4, 1.6, 11, 1.3, 1.4], [0, 0, 4.6, 3.8, 1.25, 1.42], [4.6, 3.8, 10.6, 7.4, 1.25, 1.4], [13, -3.4, 6.6, -1.6, 1.2, 1.4], [-13.2, -.6, 0, 0, 1.3, 1.38]])
    add('bridges', new Mesh(extrude(bar(x1, y1, x2, y2, w), .6, .22, 24), bridgeMat), mvt).position.z = z;
  for (const [x, y, z] of [[-5.6, 6.4, 2.25], [0, 0, 2.25], [4.6, 3.8, 2.25], [6.6, -1.6, 2.25], [1.6, 11, 2.25]]) { // jewels in gold chatons
    const j = add('bridges', new Mesh(new SphereGeometry(.42, 24, 12), ruby()), mvt); j.scale.z = .5; j.position.set(x, y, z); j.userData.partId = 'ruby_jewels';
    add('bridges', new Mesh(lathe([[.42, 0], [.46, .12], [.78, .1], [.84, -.1]], 40, .02), gold(.05)), mvt).position.set(x, y, z);
  }
  // minute repeater: two coiled gongs around the movement and their hammers
  const hammers = [];
  // they run round the open half of the movement, inside the caseback opening, clear of barrel and cage
  for (const [r, z] of [[12.25, 1.0], [12.9, 1.4]]) {
    const pts = []; for (let i = 0; i <= 90; i++) { const a = 1.48 - i / 90 * 2.2; pts.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, z)); }
    add('repeater', new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 180, .24, 12), steel(.04)), mvt);
  }
  add('repeater', new Mesh(new BoxGeometry(1.4, 1.4, 1), steel(.2)), mvt).position.set(Math.cos(1.52) * 12.6, Math.sin(1.52) * 12.6, .95);
  for (const [k, a] of [[0, 1.2], [1, 1.0]]) {
    // each hammer pivots inside the gongs and points outward; its head rests a hair from the gong
    const h = new Group(); h.userData.part = 'repeater'; at(h, [Math.cos(a) * 9.9, Math.sin(a) * 9.9], .95 + k * .3); mvt.add(h);
    add('repeater', new Mesh(new BoxGeometry(2.2, .4, .28), blued()), h).position.x = 1.1;
    add('repeater', new Mesh(new CylinderGeometry(.45, .45, .42, 16).rotateX(Math.PI / 2), steel(.15)), h).position.x = 2.1 + k * .5;
    add('repeater', new Mesh(new CylinderGeometry(.32, .32, .5, 16).rotateX(Math.PI / 2), ruby()), h);
    h.rotation.z = a; h.userData.base = a; hammers.push(h);
  }
  for (const [x, y, r] of [[-12, 8.65, .4], [9.7, 6.85, 1.1], [-12.2, -.55, .9], [12.1, -3.15, 2.2]]) { // heat-blued screws, slotted
    const sc = add('bridges', new Mesh(new CylinderGeometry(.62, .62, .34, 28).rotateX(Math.PI / 2), blued()), mvt); sc.position.set(x, y, 2.05);
    const slot = new Mesh(new BoxGeometry(1.24, .14, .06), tickMat); slot.position.z = .16; slot.rotation.z = r; slot.userData.part = 'bridges'; sc.add(slot);
  }
  // rotor
  // an open rotor: a heavy gold rim on three slender arms, so the movement is never hidden
  const rotorShape = new Shape();
  rotorShape.absarc(0, 0, 14.4, 0, Math.PI); rotorShape.lineTo(-1.9, -.35); rotorShape.absarc(0, 0, 1.95, Math.PI * 1.06, -Math.PI * .06, true); rotorShape.closePath();
  for (let i = 0; i < 4; i++) { const w = Math.PI / 4, a = i * w, h = new Path(), o = .075, q = .22; h.absarc(0, 0, 11, a + (i ? o : .09), a + w - (i < 3 ? o : .09), false); h.absarc(0, 0, 3, a + w - (i < 3 ? q : .3), a + (i ? q : .3), true); h.closePath(); rotorShape.holes.push(h); }
  const rimShape = new Shape(); rimShape.absarc(0, 0, 14.4, .02, Math.PI - .02); rimShape.absarc(0, 0, 12.9, Math.PI - .02, .02, true); rimShape.closePath();
  const rotor = add('rotor', new Mesh(extrude(rotorShape, .5, .16, 64), [rose(.3), rose(.05)]), mvt);
  rotor.position.z = 3.1;
  add('rotor', new Mesh(extrude(rimShape, .55, .16, 64), rose(.06)), rotor).position.z = .5;

  // ————— views: where the watch turns for each part —————
  const B = Math.PI;
  // the rotor's half-disc covers [angle, angle + π]; park it a quarter-turn past the part
  const park = ([x, y]) => Math.atan2(y, x) + Math.PI / 2;
  const VIEWS = {
    overview: { yaw: -.36, pitch: .22, zoom: .86, at: [0, 0, -2] },
    lugs: { yaw: -.55, pitch: .5, zoom: 1.5, at: [0, 17, -1] },
    strap: { yaw: -.5, pitch: .35, zoom: .8, at: [0, 0, -8] },
    pushers: { yaw: -.95, pitch: .3, zoom: 1.7, at: [17, 5, 0] },
    moon: { yaw: -.12, pitch: .22, zoom: 3.6, at: [-SUB, .9, 1], lift: [crystal, 7] },
    counters: { yaw: -.12, pitch: .22, zoom: 3.6, at: [SUB, .9, 1], lift: [crystal, 7] },
    back: { yaw: B - .22, pitch: .2, zoom: .86, at: [0, 0, -2], rotorPark: Math.PI * .45 },
    case: { yaw: -.75, pitch: .45, zoom: 1, at: [0, 0, 0] },
    bezel: { yaw: -.25, pitch: .55, zoom: 1.35, at: [0, 4, 3], lift: [bezel, 4] },
    crystal: { yaw: -.62, pitch: .5, zoom: 1.12, at: [0, 0, 5], lift: [crystal, 9] },
    dial: { yaw: -.3, pitch: .3, zoom: 1.4, at: [0, 0, 1], lift: [crystal, 7] },
    hands: { yaw: -.35, pitch: .35, zoom: 1.75, at: [0, 2, 1.5], lift: [crystal, 7] },
    crown: { yaw: -1.2, pitch: .22, zoom: 1.9, at: [21, 0, 0] },
    calibre: { yaw: B, pitch: .12, zoom: 1.25, at: [0, 0, -3], rotorPark: park(POS.fourth) },
    // escape wheel and balance ride in the cage, so their views frame the cage's centre
    escapement: { yaw: B + .15, pitch: .22, zoom: 4.4, at: [0, CAGE_Y, -2], rotorPark: park(POS.cage) },
    balance: { yaw: B - .15, pitch: .22, zoom: 4.6, at: [0, CAGE_Y, -2], rotorPark: park(POS.cage) },
    tourbillon: { yaw: B, pitch: .3, zoom: 3.7, at: [0, CAGE_Y, -2], rotorPark: park(POS.cage) },
    repeater: { yaw: B + .28, pitch: .3, zoom: 2.2, at: [-7.5, 2.5, -3], rotorPark: park([12, 1]), strike: true },
    barrel: { yaw: B, pitch: .2, zoom: 2.4, at: [5.6, 6.4, -3], rotorPark: park(POS.barrel) },
    rotor: { yaw: B + .25, pitch: .35, zoom: 1.2, at: [0, 0, -3], spin: true },
    bridges: { yaw: B - .2, pitch: .3, zoom: 1.5, at: [0, 0, -3], rotorPark: park(POS.third) }
  };
  const view = { yaw: VIEWS.overview.yaw, pitch: VIEWS.overview.pitch, zoom: 1, at: new Vector3() };
  // the visitor's own zoom and pan ride on top of each part's framing, so choosing a part re-frames cleanly
  const UZMIN = .7, UZMAX = 6; let userZoom = 1, userGoal = 1, panX = 0, panY = 0, panGX = 0, panGY = 0;
  let goal = { ...VIEWS.overview }, picked = null, rotorAngle = .4, rotorGoal = null, last = performance.now(), dragging = false;
  const lifts = new Map([[bezel, 0], [crystal, 0]]);
  const glow = new Color(0x1e1407), hoverGlow = new Color(0x35260e), none = new Color(0);
  // exploded view: each layer slides along the watch's axis; dial side forward, movement side back
  const layers = [];
  for (const o of watch.children) {
    const part = o.userData.part, off = o === mvt ? -11 : o === back || part === 'crystal' && o.position.z < 0 ? -36 : ({ crystal: 31, bezel: 24, hands: 17.5, dial: 11 })[part];
    if (off) layers.push([o, o.position.z, off]);
  }
  for (const o of mvt.children) {
    const off = ({ train: 3, barrel: 4, repeater: 1.6, tourbillon: 5.5, bridges: 10, rotor: 16 })[o.userData.layer || o.userData.part];
    if (off) layers.push([o, o.position.z, off]);
  }
  let turned = false, names = !!labels, film = false, touched = -1e4, explode = 0, explodeGoal = 0, playing = !reduced, speed = 1, mt = 0, hovered = null;

  // every part keeps its own copy of its materials, so one can be lit while the others step back
  const shades = new Map(Object.entries(parts).map(([name, meshes]) => {
    const own = new Map(), list = [];
    const take = m => { if (!own.has(m)) { const c = m.clone(); c.userData = { ...m.userData }; own.set(m, c); list.push({ m: c, color: c.color.clone(), opacity: c.opacity, transparent: c.transparent, depthWrite: c.depthWrite, env: c.envMapIntensity }); } return own.get(m); };
    for (const root of meshes) root.traverse(o => { if (o.isMesh && (o.userData.part || name) === name && !o.userData.shaded) { o.userData.shaded = true; o.material = Array.isArray(o.material) ? o.material.map(take) : take(o.material); } });
    return [name, list];
  }));
  // one part at a time: what is not chosen steps back and turns to glass, so the
  // chosen part stands alone instead of competing with the rest of the movement
  function paint() {
    for (const [name, list] of shades) for (const d of list) {
      const { m } = d, aside = picked && name !== picked && name !== 'crystal', k = name === 'crystal' || name === 'dial' ? .12 : name === 'bridges' ? .3 : 1;
      if (m.emissive) m.emissive.copy(name === picked ? glow : name === hovered ? hoverGlow : none).multiplyScalar(k);
      if (m.userData.edge) { m.opacity = name === picked ? .85 : 0; continue; }
      // the glass has nothing to show but what lies under it, so the watch stays present beneath it
      const soft = /crystal|strap|lugs|moon|counters/.test(picked);
      m.color.copy(d.color).multiplyScalar(aside ? soft ? .6 : .45 : 1);
      if (name === 'crystal') m.envMapIntensity = d.env * (picked === 'crystal' ? 2.4 : 1);
      m.opacity = aside ? soft ? .32 : .11 : name === 'crystal' && picked && picked !== name ? .2 : d.opacity;
      const tr = aside || d.transparent; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.depthWrite = aside ? false : d.depthWrite;
    }
  }
  function select(part) {
    picked = VIEWS[part] && part !== 'back' && part !== 'overview' ? part : null;
    if (picked) turned = Math.cos(VIEWS[part].yaw) < 0;
    goal = { ...(VIEWS[part] || (turned ? VIEWS.back : VIEWS.overview)) };
    userGoal = 1; panGX = panGY = 0; canvas.dataset.zoom = '1.00';
    rotorGoal = goal.rotorPark == null ? null : rotorAngle + (((goal.rotorPark - rotorAngle) % TAU) + TAU * 1.5) % TAU - Math.PI;
    paint();
    if (reduced) snap();
    wake();
  }
  function snap() { userZoom = userGoal; panX = panGX; panY = panGY; Object.assign(view, { yaw: goal.yaw, pitch: goal.pitch, zoom: goal.zoom }); view.at.set(...goal.at); for (const k of lifts.keys()) lifts.set(k, goal.lift?.[0] === k ? goal.lift[1] : 0); if (rotorGoal != null) rotorAngle = rotorGoal; explode = explodeGoal; }

  // ————— time: the hands keep Ajman time (UTC+4) —————
  function setHands(now) {
    const d = new Date(now + 4 * 3600e3), s = d.getUTCSeconds() + (reduced ? 0 : Math.floor(d.getUTCMilliseconds() / 125) / 8), m = d.getUTCMinutes() + s / 60, h = (d.getUTCHours() % 12) + m / 60;
    second.rotation.z = -s * TAU / 60; minute.rotation.z = -m * TAU / 60; hour.rotation.z = -h * TAU / 12;
  }

  // ————— drag to turn; a tap picks the part under the finger —————
  const ray = new Raycaster(), ndc = new V2();
  let px = 0, py = 0, moved = 0, vx = 0, vy = 0, lastTap = 0;
  // one finger turns the watch; two fingers pinch to zoom and slide to pan; the wheel, the keys and
  // the buttons zoom too; a double tap returns to the framing of the chosen part
  const pts = new Map(); let pinchD = 0, pinchX = 0, pinchY = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const panLimit = () => Math.max(0, 40 * (1 - 1 / (userGoal * Math.max(1, goal.zoom))));
  function setUserZoom(z) { userGoal = clamp(z, UZMIN, UZMAX); const l = panLimit(); panGX = clamp(panGX, -l, l); panGY = clamp(panGY, -l, l); if (reduced) { userZoom = userGoal; panX = panGX; panY = panGY; } canvas.dataset.zoom = userGoal.toFixed(2); wake(); }
  function panBy(dx, dy) {
    const l = panLimit(); if (!l) return;
    const wpp = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z / Math.max(.01, camera.zoom) / Math.max(1, stage.clientHeight);
    panGX = clamp(panGX - dx * wpp, -l, l); panGY = clamp(panGY + dy * wpp, -l, l);
  }
  const mid = () => { const [a, b] = [...pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
  function resetZoom() { userGoal = 1; panGX = panGY = 0; if (reduced) { userZoom = 1; panX = panY = 0; } canvas.dataset.zoom = '1.00'; wake(); }
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    touched = performance.now();
    if (pts.size === 1) { dragging = true; moved = 0; px = e.clientX; py = e.clientY; }
    else if (pts.size === 2) { dragging = false; moved = 99; [pinchX, pinchY, pinchD] = mid(); }
    wake();
  });
  // the part under a point. A tag may sit on a group (the cage, the crown, a hammer),
  // so walk up from the mesh the ray struck until a tag appears.
  const tagOf = o => { for (let n = o; n; n = n.parent) if (n.userData.part) return n.userData.part; return null; };
  const at2 = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(watch, true).filter(h => h.object.material && tagOf(h.object));
    // the crystal covers everything in front; prefer whatever lies under it
    return (hits.find(h => tagOf(h.object) !== 'crystal') || hits[0])?.object;
  };
  // thin parts — the seconds hand is a fifth of a millimetre wide on screen — are easy
  // to miss by a pixel, so a near miss searches a small ring around the point.
  const pick = e => {
    const direct = at2(e.clientX, e.clientY);
    if (direct) return tagOf(direct);
    for (const rad of [6, 12]) for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, o = at2(e.clientX + Math.cos(a) * rad, e.clientY + Math.sin(a) * rad);
      if (o) return tagOf(o);
    }
    return null;
  };
  let hoverQueued = false;
  canvas.addEventListener('pointermove', e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size >= 2) {
      const [mx, my, d] = mid();
      if (pinchD > 0 && d > 0) setUserZoom(userGoal * d / pinchD);
      panBy(mx - pinchX, my - pinchY);
      pinchX = mx; pinchY = my; pinchD = d; wake(); return;
    }
    if (!dragging && e.pointerType === 'mouse' && !hoverQueued) {
      hoverQueued = true;
      requestAnimationFrame(() => { hoverQueued = false; const h = pick(e); if (h !== hovered) { hovered = h; canvas.style.cursor = h ? 'pointer' : 'grab'; paint(); wake(); } });
    }
    if (!dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    vx = dx * .01; vy = dy * .01; goal.yaw += vx; goal.pitch = Math.max(-1.3, Math.min(1.3, goal.pitch + vy)); view.yaw = goal.yaw; view.pitch = goal.pitch; wake();
  });
  canvas.addEventListener('pointerup', e => {
    const was = pts.size; pts.delete(e.pointerId);
    if (was > 1) { pinchD = 0; if (pts.size === 1) { [px, py] = [...pts.values()][0]; dragging = true; } return; }
    dragging = false; touched = performance.now();
    if (moved > 6) return;
    const now = performance.now();
    if (now - lastTap < 320) { lastTap = 0; resetZoom(); return; }
    lastTap = now;
    const part = pick(e);
    if (part && onPick) onPick(part);
  });
  canvas.addEventListener('pointercancel', () => { pts.clear(); pinchD = 0; dragging = false; });
  canvas.addEventListener('pointerleave', () => { if (hovered) { hovered = null; paint(); wake(); } });
  // at rest a downward wheel is the visitor reading on, so the page keeps it
  canvas.addEventListener('wheel', e => { if (userGoal <= 1.001 && e.deltaY > 0) return; e.preventDefault(); setUserZoom(userGoal * Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .01 : .0016))); }, { passive: false });

  // keyboard, for anyone not using a pointer: zoom, and walk the parts one at a time
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    const step = { '+': 1.3, '=': 1.3, '-': 1 / 1.3, _: 1 / 1.3 }[e.key];
    if (step) { e.preventDefault(); setUserZoom(userGoal * step); }
    else if (e.key === '0') { e.preventDefault(); resetZoom(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const list = labels ? Object.keys(labels) : Object.keys(parts).filter(n => VIEWS[n]);
      const i = list.indexOf(picked), d = e.key === 'ArrowRight' ? 1 : -1;
      const next = list[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + list.length) % list.length];
      if (onPick) onPick(next); else select(next);
    } else if (e.key === 'Escape' && picked) { e.preventDefault(); select(null); }
  });

  // ————— the film: six shots, and the page's own scroll is the projector —————
  // [progress, yaw, pitch, zoom, look-at, exploded]
  const SHOTS = [
    [0, -.62, .62, 3.1, [1, 9, 1], 0], [.1, -.3, .5, 2.9, [-1, 9.5, 1], 0],
    [.2, -.5, .26, .86, [0, 0, -2], 0], [.28, -.3, .22, .9, [0, 0, -2], 0],
    [.37, -.92, .42, 1.02, [0, 0, -1], 1], [.41, -.86, .42, 1.02, [0, 0, -1], 1], [.53, Math.PI + 1.05, .34, 1.02, [0, 0, -3], 1],
    [.63, TAU - .28, .22, 3.5, [0, CAGE_Y, 0], 0], [.7, TAU + .22, .12, 4.3, [0, CAGE_Y, 0], 0],
    [.82, TAU + Math.PI - .4, .3, 1.15, [0, 0, -3], 0], [.9, TAU + Math.PI + .2, .22, 1.7, [-2, 3, -3], 0],
    [1, TAU * 2 - .5, .3, .86, [0, 0, -2], 0]
  ];
  const smooth = t => t * t * (3 - 2 * t);
  function play(p) {
    let i = 0; while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
    const a = SHOTS[i], b = SHOTS[i + 1], t = smooth(clamp((p - a[0]) / (b[0] - a[0]), 0, 1)), m = (x, y) => x + (y - x) * t;
    goal = { yaw: m(a[1], b[1]), pitch: m(a[2], b[2]), zoom: m(a[3], b[3]), at: a[4].map((v, k) => m(v, b[4][k])) };
    explodeGoal = m(a[5], b[5]); if (shift[0] * (document.documentElement.dir === 'rtl' ? 1 : -1) < 0) size(); wake();
  }

  // ————— the names, written on the watch: a tag for every part in view, tied to it by a line —————
  // [part, the object it belongs to, a point on that object, faces: 1 dial side, 2 caseback, 4 opened]
  const third = wheels[1], ANCHORS = [
    ['strap', watch, [2, 27, -4], 1], ['lugs', watch, [-11.3, 22.4, .6], 1], ['bezel', bezel, [-14.6, 11.4, 4], 5], ['crystal', crystal, [-7.6, 8.6, 4.9], 5],
    ['dial', dial, [-9.6, -8, .1], 5], ['moon', dial, [-SUB, 2.4, .4], 1], ['hands', minute, [0, 8.5, .2], 5], ['pushers', watch, [18.6, 13.2, -.6], 1], ['crown', crownG, [3.4, 0, 2.6], 5],
    ['counters', dial, [SUB, .9, .4], 1], ['tourbillon', cage, [0, 0, -.2], 5], ['case', watch, [-15, -13.2, -1], 5],
    ['tourbillon', cage, [3.2, -3.2, 2], 2], ['balance', cage, [-2.4, 1.6, 2], 2], ['escapement', cage, [1.6, -1.8, 1], 2], ['barrel', barrel, [-1.5, 3.5, 1], 6], ['bridges', mvt, [7.6, 5.6, 2.1], 6],
    ['calibre', third, [2.1, -1.4, .3], 6], ['repeater', mvt, [12.6, .6, 1.4], 2], ['rotor', rotor, [0, 13.6, .5], 6]
  ];
  const tags = document.createElement('div'); tags.className = 'tags'; tags.setAttribute('aria-hidden', 'true'); tags.dir = 'ltr';
  const NS = 'http://www.w3.org/2000/svg', wires = document.createElementNS(NS, 'svg'); tags.append(wires);
  const TAGS = !labels ? [] : ANCHORS.map(([part, o, p, faces]) => {
    const el = document.createElement('button'), line = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
    el.type = 'button'; el.tabIndex = -1; el.dataset.part = part; el.onclick = () => onPick?.(part); dot.setAttribute('r', 2.6); wires.append(line, dot); tags.append(el);
    return { part, o, p: new Vector3(...p), faces, el, line, dot, on: false, x: 0, y: 0, w: 0, side: 0 };
  });
  function nameTags() { const ar = document.documentElement.lang !== 'en'; for (const t of TAGS) { t.el.textContent = labels[t.part]?.[ar ? 'ar' : 'en'] || ''; t.el.dir = ar ? 'rtl' : 'ltr'; t.w = 0; } wake(); }
  const v3 = new Vector3();
  function layTags(k) {
    const w = stage.clientWidth, h = stage.clientHeight, face = explode > .45 ? 4 : Math.cos(view.yaw) > 0 ? 1 : 2, live = names && !film && (picked || userGoal < 1.35) && !(explode > .05 && explode <= .45);
    const show = [];
    for (const t of TAGS) {
      const on = live && !!(t.faces & face || picked) && (picked ? t.part === picked && (t.faces & (Math.cos(goal.yaw) > 0 ? 1 : 2) || t.faces === 4) : true);
      if (on) { v3.copy(t.p); t.o.localToWorld(v3).project(camera); t.ax = (v3.x + 1) / 2 * w; t.ay = (1 - v3.y) / 2 * h; t.w ||= t.el.offsetWidth; show.push(t); }
      if (on !== t.on) { t.on = on; t.fresh = on; t.el.classList.toggle('on', on); t.line.style.opacity = t.dot.style.opacity = on ? 1 : 0; }
    }
    // the leftmost half of the parts is named on the left, the rest on the right; each column keeps its parts' own order
    show.sort((a, b) => a.ax - b.ax);
    const half = Math.ceil(show.length / 2), top = 12, foot = h - 58, H = 32;
    for (const [col, side] of picked ? [[show, show[0]?.ax > w / 2 ? 1 : -1]] : [[show.slice(0, half), -1], [show.slice(half), 1]]) {
      col.sort((a, b) => a.ay - b.ay);
      const gap = Math.min(H + 12, (foot - top - H) / Math.max(1, col.length - 1)); let y = top;
      col.forEach((t, i) => { t.ty = Math.max(y, Math.min(foot - H - gap * (col.length - 1 - i), t.ay - H / 2)); y = t.ty + gap; t.side = side; t.tx = side < 0 ? 10 : w - 10 - t.w; });
    }
    let busy = false;
    for (const t of show) {
      if (t.fresh) { t.x = t.tx; t.y = t.ty; t.fresh = false; }
      t.x += (t.tx - t.x) * k; t.y += (t.ty - t.y) * k; if (Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y) > .5) busy = true;
      t.el.style.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px)`;
      const ex = t.side < 0 ? t.x + t.w : t.x, ey = t.y + H / 2, bend = ex - t.side * 12;
      t.line.setAttribute('d', `M${ex.toFixed(1)} ${ey.toFixed(1)}H${bend.toFixed(1)}L${t.ax.toFixed(1)} ${t.ay.toFixed(1)}`); t.dot.setAttribute('cx', t.ax.toFixed(1)); t.dot.setAttribute('cy', t.ay.toFixed(1));
    }
    return busy;
  }

  // ————— the loop runs only while the stage is on screen —————
  let raf = 0, visible = true, shift = [0, 0];
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight || w;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = 118 * Math.max(1, .9 / camera.aspect);
    // beside the film's words, never under them
    shift = !film ? [0, 0] : w >= 980 ? [document.documentElement.dir === 'rtl' ? .15 : -.15, 0] : [0, .13];
    if (film) camera.setViewOffset(w, h, shift[0] * w, shift[1] * h, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); wake();
  }
  function frame(now) {
    raf = 0;
    const real = (now - last) / 1000, dt = Math.min(.05, real); last = now;
    // the camera eases by the clock, not by the frame: a slow machine arrives just as soon
    const k = reduced ? 1 : 1 - Math.pow(.0012, Math.min(.4, real));
    if (!dragging) { view.yaw += (goal.yaw - view.yaw) * k; view.pitch += (goal.pitch - view.pitch) * k; }
    // the polished bridges face the softboxes squarely: the back is exposed as a photographer would, for its highlights
    renderer.toneMappingExposure = 1.12 - .62 * clamp(.25 - 1.6 * Math.cos(view.yaw), 0, 1);
    view.zoom += (goal.zoom - view.zoom) * k; view.at.lerp(new Vector3(...goal.at), k);
    userZoom += (userGoal - userZoom) * k; panX += (panGX - panX) * k; panY += (panGY - panY) * k;
    for (const [m, v] of lifts) { const target = goal.lift?.[0] === m ? goal.lift[1] : 0; lifts.set(m, v + (target - v) * k); }
    explode += (explodeGoal - explode) * k;
    const strapGoal = picked === 'strap' ? 1 : picked ? picked === 'lugs' ? .3 : 0 : Math.max(0, 1 - explode * 2.4); strapMat.opacity += (strapGoal - strapMat.opacity) * k;
    for (const m of straps) m.visible = strapMat.opacity > .02; strapMat.depthWrite = strapMat.opacity > .6;
    for (const [o, base, off] of layers) o.position.z = base + explode * off + (lifts.get(o) || 0);
    if (!picked && !dragging && !reduced && !film && now - touched > 2600) goal.yaw = (turned ? VIEWS.back : VIEWS.overview).yaw + Math.sin(now / 4200) * (names ? .1 : .35);
    // the movement runs at 28,800 vph: a 4 Hz balance, eight escape-wheel steps a second,
    // the tourbillon cage once a minute; its own clock, so it can pause or slow to a quarter
    if (playing) {
      mt += dt * speed;
      const t = mt;
      balance.rotation.z = Math.sin(t * TAU * 4) * 4.2;
      pallet.rotation.z = pallet.userData.base + Math.sign(Math.sin(t * TAU * 4)) * .12;
      escape.rotation.z = -Math.floor(t * 8) * TAU / 30;
      cage.rotation.z = t * TAU / 60;
      wheels[2].rotation.z = t * TAU / 60; wheels[1].rotation.z = -t * TAU / 450; wheels[0].rotation.z = t * TAU / 3600; barrel.rotation.z = -t * TAU / 28800;
      if (goal.spin) rotorAngle += dt * speed * 2.4;
      else if (rotorGoal != null) rotorAngle += (rotorGoal - rotorAngle) * k;
      else rotorAngle += dt * speed * .35;
      // the repeater, when chosen: hours low, quarters in pairs, minutes high — a hammer's flick
      hammers.forEach((h, i) => { const ph = (t * 2.2 + i * .5) % 1; h.rotation.z = h.userData.base + (goal.strike && ph < .14 ? -.22 * Math.sin(ph / .14 * Math.PI) : 0); });
      tally.rotation.z = -Math.floor(t / 60) * TAU / 30;
      if (speed === 1) setHands(Date.now());
    } else if (rotorGoal != null) rotorAngle += (rotorGoal - rotorAngle) * k;
    rotor.rotation.z = rotorAngle;
    watch.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    const off = view.at.clone().applyEuler(watch.rotation);
    watch.position.copy(off.multiplyScalar(-1));
    camera.zoom = view.zoom * userZoom * (stage.clientWidth < 600 ? .82 : 1) * (1 - explode * (camera.aspect < 1 ? .4 : .36)); camera.position.x = panX; camera.position.y = panY; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const laying = TAGS.length && layTags(k);
    // sharpness follows the machine: it gives way before the motion does, and comes back when there is room
    if (dt > .026) { fast = 0; if (++slow > 24 && dpr > .75) { dpr = Math.max(.75, dpr - .25); slow = 0; size(); } } else { slow = Math.max(0, slow - 1); if (dt < .0125 && ++fast > 240 && dpr < DPR) { dpr = Math.min(DPR, dpr + .25); fast = 0; size(); } }
    const settled = Math.abs(goal.yaw - view.yaw) + Math.abs(goal.pitch - view.pitch) + Math.abs(goal.zoom - view.zoom) + Math.abs(userGoal - userZoom) + Math.abs(panGX - panX) + Math.abs(panGY - panY) + Math.abs(explodeGoal - explode) < .001;
    if (visible && !document.hidden && (!reduced || playing || !settled || laying)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const ro = new ResizeObserver(size), io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); });
  ro.observe(stage); io.observe(stage);
  document.addEventListener('visibilitychange', wake);
  if (reduced) setInterval(() => { if (visible) wake(); }, 1000);

  stage.prepend(canvas);
  if (labels) { stage.append(tags); nameTags(); document.fonts?.ready.then(nameTags); new MutationObserver(nameTags).observe(document.documentElement, { attributeFilter: ['lang'] }); }
  stage.classList.add('has-3d');
  size();
  setHands(Date.now());
  return {
    canvas, select,
    // the scroll film drives the watch; leaving it hands the same object to the visitor
    play(p) { if (!film) { film = true; canvas.style.pointerEvents = 'none'; canvas.tabIndex = -1; select(null); size(); play(p); snap(); } play(p); },
    settle() { if (!film) return; film = false; canvas.style.pointerEvents = ''; canvas.tabIndex = 0; view.yaw = ((view.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; explodeGoal = 0; select(null); },
    // one WebGL context, moved between the film and the bench
    moveTo(next) { if (next === stage) return; ro.unobserve(stage); io.unobserve(stage); stage = next; stage.prepend(canvas); if (labels) stage.append(tags); stage.classList.add('has-3d'); ro.observe(stage); io.observe(stage); visible = true; size(); },
    setPlaying(on) { playing = !!on; wake(); return playing; },
    setSpeed(x) { speed = x; wake(); },
    // 0 = assembled, 1 = every layer apart; turned to a three-quarter view so the stack reads
    setExplode(x) { explodeGoal = Math.max(0, Math.min(1, x)); if (x > 0 && !picked && !dragging) Object.assign(goal, { yaw: -.92, pitch: stage.clientWidth < stage.clientHeight ? .8 : .42 }); if (reduced) snap(); wake(); },
    reset() { explodeGoal = 0; hovered = null; turned = false; select(null); },
    // turn it over: the dial side, or the movement through its sapphire back
    turn(on = !turned) { turned = on; explodeGoal = 0; select(null); return turned; },
    get turned() { return turned; },
    setNames(on) { names = !!on; wake(); return names; },
    zoomBy(f) { setUserZoom(userGoal * f); return +userGoal.toFixed(3); },
    resetZoom,
    get zoom() { return +userZoom.toFixed(3); },
    get zoomGoal() { return +userGoal.toFixed(3); },
    get pan() { return [+panX.toFixed(2), +panY.toFixed(2)]; },
    parts: Object.keys(parts)
  };
}
