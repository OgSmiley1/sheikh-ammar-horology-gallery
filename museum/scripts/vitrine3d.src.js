// In Your Hands — a 3D viewer for the pieces His Highness has been photographed wearing.
// The object, not the camera, turns under a fixed studio; drag carries momentum and glides
// to rest. Every watch keeps Ajman's real time, can be opened layer by layer, and does what
// the real one does: the chronograph starts and stops, the second time zone travels, the
// tourbillon turns once a minute.
// Every model is built from geometry by the museum, measured from photographs — no maison's
// files, no logos. A real model can replace one at any time: give the piece a `glb` URL.
// Models: scripts/vitrine/*.js. Bundled by scripts/build-vitrine3d.mjs (three.js, MIT).
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { THREE, MOBILE, canvas, clamp, smooth, sheen, bake, reseed, disposeObjects, mirror } from './vitrine/kit.js';
import { occlude } from './vitrine/occlusion.js';
import { exposure, aim, FRAMES } from './vitrine/exposure.js';
import { buildRoyalOak, buildRoyalOakTourbillon } from './vitrine/royaloak.js';
import { buildPepsi, buildPaulNewman } from './vitrine/rolex.js';
import { buildNautilus } from './vitrine/nautilus.js';
import { buildRM } from './vitrine/rm.js';
import { buildHorse, loadHorse } from './vitrine/horse.js';

export const PIECES = [
  { id: 90008, key: 'horse', glow: [0xffffff, 0], load: loadHorse, build: buildHorse },
  { id: 60005, key: 'royal-oak-tourbillon', glow: [0x7dffc0, .8], build: buildRoyalOakTourbillon },
  { id: 60020, key: 'nautilus', glow: [0x8dffb4, 1], build: buildNautilus },
  { id: 60006, key: 'royal-oak', glow: [0x7dffc0, 1], build: buildRoyalOak },
  { id: 60011, key: 'paul-newman', glow: [0xcfd98a, .1], build: buildPaulNewman },
  { id: 60009, key: 'pepsi', glow: [0x3f9bff, 1.15], build: buildPepsi },
  { id: 60026, key: 'rm-67-02', glow: [0x7dffc0, 1], build: buildRM }
];

// ————— the studio. Steel shows nothing but the room it stands in, so the room is mostly dark: broad boxes of light that
// fall away across their length, black flags between them, and three small bright lamps for the sparks on an edge.
function studio(renderer) {
  const s = new THREE.Scene(), room = new THREE.SphereGeometry(60, 64, 48), p = room.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { // the air: darker below, a slow diagonal of light where the visitor stands
    const x = p.getX(i) / 60, y = p.getY(i) / 60, z = p.getZ(i) / 60, v = .085 + .2 * smooth(clamp(y * .5 + .5, 0, 1)) + smooth(clamp(z * 1.25 - .2, 0, 1)) * (.2 + .62 * smooth(clamp(.52 + y * .85 - x * .42, 0, 1))); col.push(v, v, v * 1.035);
  }
  room.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  // a box of light: `k` in the middle, soft at its edges, and falling to `far` of that towards one end (along x or y)
  const box = (w, h, x, y, z, k, { edge = .16, far = 1, along = 'x', tint = [1, 1, 1] } = {}) => {
    const g = new THREE.PlaneGeometry(w, h, 24, 24), q = g.attributes.position, c = [];
    for (let i = 0; i < q.count; i++) { const a = q.getX(i) / w + .5, b = q.getY(i) / h + .5, u = 1 - Math.abs(a * 2 - 1), v = 1 - Math.abs(b * 2 - 1), f = k * (edge + (1 - edge) * smooth(clamp(Math.min(u, v) * 2.4, 0, 1))) * (far + (1 - far) * smooth(along === 'x' ? a : b)); c.push(f * tint[0], f * tint[1], f * tint[2]); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  const warm = [1, .982, .95], cool = [.955, .98, 1];
  box(64, 30, 0, 44, 14, 3.1, { far: .34, tint: warm }); box(11, 66, -43, 4, 14, 5.4, { far: .3, along: 'y', tint: warm }); box(10, 60, 43, 2, 8, 4.4, { far: .26, along: 'y', tint: cool });
  box(76, 10, 0, -31, 34, 1.15, { far: .4 }); box(70, 40, 0, -48, 4, .72, { edge: .4 }); box(52, 14, 0, 18, -42, 4.2, { tint: cool });
  box(9, 9, 25, 27, 35, 13, { edge: .3, tint: warm }); box(5, 5, -30, -14, 42, 9, { edge: .3 }); box(4, 26, -14, 20, 50, 3.4, { edge: .2 });
  const flag = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  flag(8, 60, -31, 0, 27); flag(9, 60, 33, 0, 22); flag(60, 7, 0, 31, 33); flag(50, 9, 0, -21, 42);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(s, .006, .1, 100, { size: MOBILE ? 256 : 512 }); pm.dispose(); s.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
  return env;
}

// how far each layer lifts when a watch is opened, and in what order it goes
const LIFT = { back: [-13, 0], bracelet: [0, 0], body: [0, 0], movement: [9, .5], tourbillon: [14, .42], dial: [18, .34], hands: [24, .26], bezel: [31, .12], crystal: [38, 0] };

export function ajman(ms = Date.now()) { const d = new Date(ms + 144e5); return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds() + d.getUTCMilliseconds() / 1000, d: d.getUTCDate(), ms }; }

// The hall of The Exhibition (scripts/hall/hall3d.src.js) runs on this same engine: it borrows these parts, and one finished watch.
// the plate that the polished parts above it give back
function faceOf(dial) { let f = null; dial && dial.updateMatrixWorld(true); dial && dial.traverse(o => { if (!f && o.isMesh && o.userData.faceR) { const m = o.matrixWorld, k = m.getMaxScaleOnAxis(); f = { map: o.material.map, r: o.userData.faceR * k, z: m.elements[14], layer: dial }; } }); return f; }
const { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, MeshBasicMaterial, Texture, CanvasTexture, Vector3, Color, DirectionalLight, PMREMGenerator, AdditiveBlending, DoubleSide, RepeatWrapping, SRGBColorSpace, NeutralToneMapping } = THREE;
export const GL = { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, PlaneGeometry, MeshBasicMaterial, Texture, CanvasTexture, Vector3, Color, DirectionalLight, PMREMGenerator, AdditiveBlending, DoubleSide, RepeatWrapping, SRGBColorSpace, NeutralToneMapping };
export const disposeGalleryObjects = roots => disposeObjects(roots, true);
export function finished(piece, renderer) {
  reseed(7 + piece.id % 97); const b = piece.build(); b.group = new THREE.Group(); b.glow = piece.glow; b.face = faceOf(b.layers.dial);
  for (const l of Object.values(b.layers)) { l.userData.z = l.position.z; bake(l); b.group.add(l); }
  b.time && b.time({ h: 10, m: 9, s: 36, d: 20, ms: 0 }); // with the hands apart: folded over one another at twelve, one would lie in the other's shade for good
  b.shade = occlude(renderer, Object.values(b.layers)); return b;
}

export function mount(stage, { background = 0xf4f2ee, onReady, onSelect, onFrame, onAct, reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.16;
  stage.appendChild(renderer.domElement);
  const canvasEl = renderer.domElement; canvasEl.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; canvasEl.tabIndex = 0; canvasEl.setAttribute('role', 'img');
  const scene = new THREE.Scene(); scene.background = new THREE.Color(background); const environment = studio(renderer); scene.environment = environment.texture;
  const key = new THREE.DirectionalLight(0xfff4e6, 2.5); key.position.set(-30, 50, 72); scene.add(key);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.radius = 2.4; key.shadow.normalBias = .04; key.shadow.bias = -.0004; key.shadow.intensity = .8;
  Object.assign(key.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 10, far: 190 });
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 2000), holder = new THREE.Group(); scene.add(holder);
  // the watch lies in a place: a soft shadow on the wall behind it, as wide as the side it shows
  const cast = (() => {
    const c = canvas(256), g = c.getContext('2d'), I = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const x = (i % 256 - 127.5) / 127.5, y = ((i >> 8) - 127.5) / 127.5, d = (Math.abs(x) ** 2.5 + Math.abs(y) ** 2.5) ** .4; I.data[i * 4 + 3] = 255 * smooth(clamp((1 - d) * 1.25, 0, 1)) ** 1.35; } g.putImageData(I, 0, 0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x1d1710, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = -1; scene.add(m); return m;
  })(), ax = new THREE.Vector3();
  function shadow() { let W = 0, H = 0; for (const [i, k] of [[0, 21], [1, 31], [2, 11]]) { ax.setComponent(i, k); ax.setComponent((i + 1) % 3, 0); ax.setComponent((i + 2) % 3, 0); ax.applyQuaternion(holder.quaternion); W += ax.x * ax.x; H += ax.y * ax.y; } W = Math.sqrt(W); H = Math.sqrt(H); cast.scale.set(W * 1.62, H * 1.42, 1); cast.position.set(5 - light.x * 7, -7 - light.y * 5, -30); cast.material.opacity = .54 * (1 - night) * (1 - .6 * open); }
  // the light answers the hand: a mouse, or a phone that is tilted, carries the studio round the watch,
  // so every edge flashes and every window of light slides over the glass as it would on a wrist
  const light = new THREE.Vector2(), lightGoal = new THREE.Vector2(), lean = new THREE.Vector2(), leanGoal = new THREE.Vector2(), leanQ = new THREE.Quaternion(), leanE = new THREE.Euler(), keyAt = new THREE.Vector3(-30, 50, 72);
  function carry() { scene.environmentRotation.set(light.y * .42, light.x * .62, 0); key.position.copy(keyAt).applyEuler(leanE.set(-light.y * .3, light.x * .45, 0)); }
  const cache = new Map(), film = exposure(renderer, scene, camera); let current = null, radius = 32;

  // The picture is drawn as sharp as the screen allows. If a phone cannot keep up while the
  // watch turns, the resolution steps down until it can, and comes back at rest.
  const DPR = window.devicePixelRatio || 1, top = Math.min(MOBILE ? DPR : Math.max(DPR, 1.5), 3), maxPixels = MOBILE ? 3.4e6 : 8.4e6;
  let w = 1, h = 1, cap = top, live = Math.min(top, 2), ratio = 0;
  const setRatio = r => { r = Math.min(r, cap); if (Math.abs(r - ratio) > .01) { ratio = r; renderer.setPixelRatio(r); renderer.setSize(w, h, false); } };
  function resize() { const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return; w = r.width; h = r.height; cap = Math.min(top, Math.sqrt(maxPixels / (w * h))); ratio = 0; setRatio(top); camera.aspect = w / h; camera.updateProjectionMatrix(); aside(); fit(); draw(); dirty(); }

  // lights out: the studio goes dark in a second and the luminous material gives back what it took in
  const day = new THREE.Color(background), dark = new THREE.Color(0x0b0c0e), hueA = new THREE.Color(), hueB = new THREE.Color(); let night = 0, nightGoal = 0;
  function dusk() {
    const e = smooth(night); scene.background.copy(day).lerp(dark, e); scene.environmentIntensity = 1 - .955 * e; key.intensity = 2.5 * (1 - .975 * e);
    if (!current) return; const [hue, power] = current.glow || [0xffffff, 0];
    current.group.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!m.emissive) return; const u = m.userData; if (u.e0 == null) { u.e0 = m.emissiveIntensity; u.hex = m.emissive.getHex(); } if (u.lume) { m.emissive.copy(hueA.setHex(u.hex)).lerp(hueB.setHex(hue), e); m.emissiveIntensity = u.e0 + (1.15 * power - u.e0) * e; } else m.emissiveIntensity = u.e0 * (1 - .97 * e); });
  }
  // what glows also glows into the air round it
  const halo = canvas(2); halo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;filter:contrast(1.5) blur(7px) saturate(1.4);display:none'; halo.setAttribute('aria-hidden', 'true'); stage.appendChild(halo);
  function shine() { const on = night > .02; if (on !== (halo.style.display !== 'none')) halo.style.display = on ? 'block' : 'none'; if (!on) return; const W = Math.round(w / 2), H = Math.round(h / 2); if (halo.width !== W || halo.height !== H) { halo.width = W; halo.height = H; } halo.style.opacity = .85 * night; halo.getContext('2d').drawImage(canvasEl, 0, 0, W, H); }
  // the loupe: the same watch, drawn again through a narrower window and copied under the glass
  let glassAt = null;
  let glassN = 0; // the glass has its own small exposure
  function magnify(j) {
    const { x, y, r, ctx } = glassAt, m = Math.max(1.6, Math.min(glassAt.m, zoom / .085)), D = Math.floor(2 * r * ratio); if (D > canvasEl.width || D > canvasEl.height) return;
    const e = j ? aim(glassN) : aim(0); glassN = j ? glassN : 0; camera.setViewOffset(w, h, side * w + x - r / m + e[0] / m / ratio, y - r / m + e[1] / m / ratio, 2 * r / m, 2 * r / m); renderer.setViewport(0, 0, 2 * r, 2 * r); renderer.setScissor(0, 0, 2 * r, 2 * r); renderer.setScissorTest(true); renderer.render(scene, camera);
    ctx.globalAlpha = 1 / ++glassN; ctx.drawImage(canvasEl, 0, canvasEl.height - D, D, D, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalAlpha = 1; renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); aside();
  }

  let dist = 120, zoom = 1, zoomGoal = 1, open = 0, openGoal = 0, near = false;
  const ZMIN = .13, ZMAX = 1.7;
  function fit() { const f = THREE.MathUtils.degToRad(camera.fov) / 2, fh = Math.atan(Math.tan(f) * Math.min(1, camera.aspect)); dist = radius / Math.sin(fh) * 1.02; }
  const HOME = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1, -.34, 0)), q = HOME.clone(), vel = new THREE.Vector2(), tmpQ = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const focus = new THREE.Vector3(), focusGoal = new THREE.Vector3(), target = new THREE.Vector3(), shift = new THREE.Vector3(), v3 = new THREE.Vector3();
  let homing = null; // {from, to, t, d}
  function turn(dx, dy) { tmpQ.setFromAxisAngle(Y, dx); q.premultiply(tmpQ); tmpQ.setFromAxisAngle(X, dy); q.premultiply(tmpQ); q.normalize(); }
  const go = (to, d = 1.1) => { homing = { from: q.clone(), to, t: 0, d }; vel.set(0, 0); };

  // ——— drawing: only when something has changed, and never off screen
  let last2 = false, late = 0, weak = false, more = 0; let raf = 0, last = 0, seen = true, step = -1, slow = 1, clock = 0, avg = 12, good = 0, disposed = false, fast = null;
  const dirty = () => { if (near !== zoomGoal < .74) stage.classList.toggle('is-near', near = zoomGoal < .74); /* close to, the page's words step aside for the watch */ if (!raf && seen && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function layers() { if (!current || !current.layers) return; for (const [n, l] of Object.entries(current.layers)) { const [z, late] = LIFT[n] || [0, 0], e = smooth(clamp((open * 1.5 - late) / .98, 0, 1)); l.position.z = l.userData.z + z * e; if (n === 'crystal') l.traverse(o => { if (o.isMesh && !o.material.userData.own) o.material.opacity = .045 + .16 * open; }); } }
  // for a look at the back the strap dissolves, grain by grain, and returns when the watch turns round again
  let bare = 0, bareGoal = 0;
  function strip() {
    const l = current && current.layers && current.layers.bracelet; if (!l) return; l.visible = bare < .995;
    l.traverse(o => { if (!o.isMesh) return; const u = o.userData; if (bare > .005) { if (!u.veil) { u.solid = o.material; u.veil = o.material.clone(); u.veil.onBeforeCompile = o.material.onBeforeCompile; u.veil.alphaHash = true; } o.material = u.veil; u.veil.opacity = 1 - smooth(bare); } else if (u.solid) o.material = u.solid; });
  }
  function draw() { film.restart(); take(0); onFrame && onFrame(); shine(); }
  // one frame of the exposure: a step within the pixel, a point of the lens, a point of the lamp (still.js, `aim`)
  const LENS = .62, LAMP = 12;
  function take(i) {
    const [px, py, lx, ly, kx, ky] = aim(i), D = dist * zoom - 1.2, unit = h / (2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    holder.quaternion.copy(q).premultiply(leanQ.setFromEuler(leanE.set(lean.y, lean.x, 0))); carry(); key.position.x += kx * LAMP; key.position.y += ky * LAMP; shadow(); layers(); target.copy(focus).applyQuaternion(q).add(shift);
    camera.position.set(target.x, target.y, target.z + dist * zoom); camera.lookAt(target); camera.position.x += lx * LENS; camera.position.y += ly * LENS;
    holder.updateMatrixWorld(); camera.updateMatrixWorld(); mirror.show(current?.face); mirror.toWatch.value.copy(holder.matrixWorld).invert().multiply(camera.matrixWorld);
    if (glassAt) { magnify(i); renderer.shadowMap.autoUpdate = false; }
    if (i) camera.setViewOffset(w, h, side * w + px / ratio - lx * LENS * unit, py / ratio + ly * LENS * unit, w, h); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = true; if (i) aside();
  }
  const expose = () => { film.add(take, .0012 * zoom); shine(); };
  // the picture steps aside for a panel of text: a share of the stage's width
  let side = 0, sideGoal = 0;
  const aside = () => { if (side) camera.setViewOffset(w, h, side * w, 0, w, h); else camera.clearViewOffset(); };
  const facingBack = () => v3.set(0, 0, 1).applyQuaternion(q).z < .15;
  const alive = () => current && !reduced && (current.live || open > .02 || facingBack());
  function setTime(ms = Date.now()) {
    if (!current || !current.time) return false;
    const T = ajman(fast ? fast.at(ms) : ms); if (current.beat) T.s = Math.floor(T.s * current.beat) / current.beat;
    const n = Math.floor(T.ms * (current.beat || .25) / 1000); if (n === step && !fast) return false; step = n; current.time(T, ms); return true;
  }
  function frame(now) {
    const gap = now - last, dt = Math.min(.1, gap / 1000); last = now; raf = 0; if (disposed || !seen) return; let moving = false;
    if (!dragging && vel.lengthSq() > 1e-6) { turn(vel.x * dt, vel.y * dt); vel.multiplyScalar(Math.exp(-dt * 3.2)); moving = vel.lengthSq() > 1e-5; if (!moving) vel.set(0, 0); }
    if (Math.abs(zoomGoal - zoom) > 1e-4) { zoom += (zoomGoal - zoom) * (1 - Math.exp(-dt * 5)); moving = true; } else zoom = zoomGoal;
    if (focus.distanceToSquared(focusGoal) > 1e-5) { focus.lerp(focusGoal, 1 - Math.exp(-dt * 5)); moving = true; } else focus.copy(focusGoal);
    if (Math.abs(openGoal - open) > 1e-3) { open += Math.sign(openGoal - open) * Math.min(Math.abs(openGoal - open), dt * .62); moving = true; } else open = openGoal;
    if (bare !== bareGoal) { bare += Math.sign(bareGoal - bare) * Math.min(Math.abs(bareGoal - bare), dt * 1.1); strip(); moving = true; }
    if (homing) { homing.t = Math.min(1, homing.t + dt / homing.d); q.slerpQuaternions(homing.from, homing.to, 1 - (1 - homing.t) ** 3); if (homing.t < 1) moving = true; else homing = null; }
    if (Math.abs(sideGoal - side) > 5e-4) { side += (sideGoal - side) * (1 - Math.exp(-dt * 5)); aside(); moving = true; } else if (side !== sideGoal) { side = sideGoal; aside(); }
    if (night !== nightGoal) { night += Math.sign(nightGoal - night) * Math.min(Math.abs(nightGoal - night), dt * 1.05); dusk(); moving = true; }
    if (light.distanceToSquared(lightGoal) > 1e-6) { light.lerp(lightGoal, 1 - Math.exp(-dt * 6)); moving = true; }
    if (lean.distanceToSquared(leanGoal) > 1e-7) { lean.lerp(leanGoal, 1 - Math.exp(-dt * 9)); moving = true; }
    if (swing) { const p = swing(clock); q.setFromEuler(leanE.set(p[0], p[1], p[2])); zoom = zoomGoal = p[3]; focus.set(...p[4]); focusGoal.copy(focus); shift.y = p[5] || 0; moving = true; }
    if (dragging) moving = true;
    const manual = window.__vitrineManualClock, breathing = alive() && !manual; let changed = false, shading = false;
    if (current && current.shade) { // some twenty frames' work, and lighter still under a visitor's hand
      if (current.shade.next(dragging ? 5 : 12)) { current.shade = null; changed = true; } else shading = true;
    }
    if (!manual) { clock += dt * slow; if (setTime()) changed = true; if (current && current.act && current.act(dt, gap / 1000)) changed = moving = true; if (fast) moving = true; if (breathing && current.run) { current.run(clock); changed = true; } }
    if (moving || breathing) { // hold a smooth pace
      if (gap < 120 && !shading) avg += (gap - avg) * .08;
      if (avg > 21) { live = Math.max(1, live * .88); avg = 14; good = 0; } else if (avg < 17.5 && ++good > 90 && live < top) { live = Math.min(top, live + .25); good = 0; }
      const r0 = ratio; setRatio(live); if (r0 !== ratio) film.restart();
    } else if (ratio < Math.min(top, cap) - .01) { setRatio(top); film.restart(); changed = true; }
    // at rest the picture goes on gathering light; a device that cannot keep pace keeps the plain picture instead
    if (!moving && last2 && gap > 75 && ++late > 2) weak = true; last2 = false;
    const develop = film.ok && !weak && !manual && !moving && !shading && !quiet && ratio && (breathing || changed || film.n < FRAMES); if (changed) more = 3;
    if (develop) { expose(); last2 = true; more--; onFrame && changed && onFrame(); }
    else if ((moving || changed) && !(quiet && shading)) draw(); // behind a still picture, prepare first and draw after
    if (moving || breathing || shading || (develop && (film.n < FRAMES || more > 0))) raf = requestAnimationFrame(frame); else if (!reduced && !manual && current) wait();
  }
  let timer = 0; // between two beats of a still watch the phone sleeps
  function wait() { clearTimeout(timer); const b = current.beat || .25, ms = 1000 / b; timer = setTimeout(dirty, ms - Date.now() % ms + 2); }

  // ——— one finger turns, two pinch; a tap can press what is under it; a double tap comes home
  const handlers = new AbortController(), listen = (type, fn, options = {}) => canvasEl.addEventListener(type, fn, { ...options, signal: handlers.signal });
  const pts = new Map(), samples = []; let dragging = false, lx = 0, ly = 0, pinch = 0, lastTap = 0, travel = 0;
  const SPEED = () => Math.PI / Math.min(w, h) * 1.35 * Math.min(1, zoom + .25);
  listen('pointerdown', e => { try { canvasEl.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); homing = null; if (pts.size === 1) { dragging = true; lx = e.clientX; ly = e.clientY; vel.set(0, 0); travel = 0; samples.length = 0; } else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); travel = 99; } stage.classList.add('is-grabbing'); dirty(); });
  listen('pointermove', e => {
    if (e.pointerType === 'mouse' && !reduced) { const r = canvasEl.getBoundingClientRect(); lightGoal.set(clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)); dirty(); }
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1 && dragging) { const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now(), k = SPEED(); lx = e.clientX; ly = e.clientY; travel += Math.abs(dx) + Math.abs(dy); turn(dx * k, dy * k); samples.push([now, dx * k, dy * k]); while (samples.length > 2 && now - samples[0][0] > 160) samples.shift(); dirty(); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomGoal = clamp(zoomGoal * pinch / d, ZMIN, ZMAX); pinch = d; dirty(); }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
    if (!pts.size) {
      stage.classList.remove('is-grabbing');
      if (dragging && samples.length && performance.now() - samples[samples.length - 1][0] < 110) { const now = performance.now(), recent = samples.filter(x => now - x[0] < 120), s = recent.length > 1 ? recent : samples.slice(-2); if (s.length > 1) { const span = Math.max(16, now - s[0][0]); let sx = 0, sy = 0; for (const x of s) { sx += x[1]; sy += x[2]; } vel.set(sx / span * 1000, sy / span * 1000); const m = vel.length(); if (m > 9) vel.multiplyScalar(9 / m); } }
      dragging = false;
      if (travel < 7 && e.type === 'pointerup') { vel.set(0, 0); const r = canvasEl.getBoundingClientRect(), hit = pressAt(e.clientX - r.left, e.clientY - r.top), now = performance.now(); if (hit) { onAct && onAct(hit); lastTap = 0; } else if (now - lastTap < 320) { onAct ? onAct('home') : home(); lastTap = 0; } else lastTap = now; }
      dirty();
    }
  };
  listen('pointerleave', e => { if (e.pointerType === 'mouse' && !pts.size) { lightGoal.set(0, 0); dirty(); } });
  listen('pointerup', up); listen('pointercancel', up);
  listen('wheel', e => { e.preventDefault(); zoomGoal = clamp(zoomGoal * Math.exp(e.deltaY * (e.deltaMode ? .05 : .0016)), ZMIN, ZMAX); dirty(); }, { passive: false });
  listen('keydown', e => {
    const k = { ArrowLeft: [-.6, 0], ArrowRight: [.6, 0], ArrowUp: [0, -.6], ArrowDown: [0, .6] }[e.key];
    if (k) { homing = null; vel.set(k[0] * 2.2, k[1] * 2.2); e.preventDefault(); dirty(); }
    else if (e.key === '+' || e.key === '=') zoomBy(.8); else if (e.key === '-') zoomBy(1.25); else if (e.key === '0' || e.key === 'Home') { onAct ? onAct('home') : home(); e.preventDefault(); }
  });
  const zoomBy = f => { zoomGoal = clamp(zoomGoal * f, ZMIN, ZMAX); dirty(); };
  // a point of the watch, in stage pixels; the third number is how squarely it faces the visitor
  function project(p, layer) { v3.set(p[0], p[1], p[2] || 0); const l = current && current.layers && current.layers[layer]; if (l) v3.multiplyScalar(l.scale.x).add(l.position); v3.applyQuaternion(holder.quaternion); const z = v3.z; v3.project(camera); return [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h, z]; }
  function pressAt(x, y) { if (!current || !current.press || open > .1) return null; let best = null, d = Math.max(26, w * .035); for (const [name, p] of Object.entries(current.press)) { const [a, b] = project(p), k = Math.hypot(a - x, b - y); if (k < d) { d = k; best = name; } } return best; }

  function home() { go(HOME); bareGoal = 0; zoomGoal = 1; focusGoal.set(0, 0, 0); openGoal = 0; slow = 1; dirty(); }
  // a guided view: { turn: [x, y, z], at: [x, y, z], zoom, open, bare }
  function look(v) { const to = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(v.turn || [-.1, -.34, 0]))); if (reduced) { q.copy(to); homing = null; } else go(to, v.d || 1.3); zoomGoal = v.zoom || 1; focusGoal.set(...(v.at || [0, 0, 0])); openGoal = v.open || 0; bareGoal = v.bare ? 1 : 0; if (reduced) { bare = bareGoal; strip(); zoom = zoomGoal; focus.copy(focusGoal); open = openGoal; } slow = v.slow || 1; dirty(); draw(); }

  function get(piece) {
    if (cache.has(piece.key)) return cache.get(piece.key);
    const b = finished(piece, renderer); if (window.__vitrineManualClock) { b.shade.next(1e9); b.shade = null; } // the film and the thumbnails wait for it; a visitor does not
    b.group.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (!o.material.transparent) o.castShadow = o.receiveShadow = true; });
    if (b.layers.crystal) for (const o of [...b.layers.crystal.children]) if (o.isMesh && !o.material.userData.own) { const s = new THREE.Mesh(o.geometry, sheen()); s.frustumCulled = false; s.renderOrder = 2; o.parent.add(s); }
    cache.set(piece.key, b); return b;
  }
  async function loadGLB(piece) { const g = (await new GLTFLoader().loadAsync(piece.glb)).scene; if (disposed) { disposeObjects([g]); return null; } const box = new THREE.Box3().setFromObject(g); g.position.sub(box.getCenter(new THREE.Vector3())); const b = { group: new THREE.Group().add(g), radius: box.getSize(new THREE.Vector3()).length() / 2 }; cache.set(piece.key, b); return b; }
  async function show(piece, { intro = true } = {}) {
    if (document.fonts && document.fonts.load) await Promise.race([Promise.all(['400 20px Amiri', '600 20px Jost', '500 20px Jost'].map(f => document.fonts.load(f, f.includes('Amiri') ? 'عجمان' : '20'))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
    if (piece.load && !cache.has(piece.key)) await piece.load(); // a relief is fetched only for the watch that carries it
    if (disposed) return; const b = piece.glb && !cache.has(piece.key) ? await loadGLB(piece).catch(() => disposed ? null : get(piece)) : get(piece);
    if (disposed || !b) return;
    if (current) { bare = bareGoal = 0; strip(); holder.remove(current.group); current.reset && current.reset(); } current = b; film.follow(b.group); mirror.show(b.face); holder.add(b.group); radius = b.radius; fit(); step = -1; fast = null; setTime(); dusk();
    open = openGoal = 0; slow = 1; focus.set(0, 0, 0); focusGoal.set(0, 0, 0); q.copy(HOME); zoom = zoomGoal = 1; vel.set(0, 0); homing = null;
    if (intro && !reduced) { turn(-1.05, .22); go(HOME); zoom = 1.12; }
    if (b.run) b.run(clock); canvasEl.setAttribute('aria-label', piece.label || ''); onSelect && onSelect(piece); draw(); dirty();
  }
  function thumbnail(piece, tw = 120, th = 168) { // for the rail: rendered once, through the same studio
    const b = get(piece), bg = scene.background, was = current; holder.remove(...holder.children); holder.add(b.group); current = b; b.time && b.time({ h: 10, m: 9, s: 36, d: 20, ms: Date.UTC(2026, 11, 20, 6, 9, 36) }); scene.background = null; cast.visible = false; renderer.setClearColor(0, 0);
    camera.clearViewOffset(); renderer.setPixelRatio(1); renderer.setSize(tw * 2, th * 2, false); camera.aspect = tw / th; camera.updateProjectionMatrix();
    const f = THREE.MathUtils.degToRad(camera.fov) / 2, fh = Math.atan(Math.tan(f) * Math.min(1, camera.aspect)); holder.quaternion.setFromEuler(new THREE.Euler(-.05, -.2, 0)); camera.position.set(0, 0, b.radius / Math.sin(fh) * .9); camera.lookAt(0, 0, 0); renderer.render(scene, camera);
    const c = canvas(tw * 2, th * 2); c.getContext('2d').drawImage(renderer.domElement, 0, 0); holder.remove(b.group); scene.background = bg; cast.visible = true; current = was; return c.toDataURL('image/webp', .92);
  }
  // a watch left running behind words: fn(seconds) says where it stands, [x, y, z, zoom, at, shift up]
  let swing = null, quiet = false;
  function restoreView() { holder.remove(...holder.children); if (current) holder.add(current.group); ratio = 0; resize(); }

  const ro = new ResizeObserver(resize); ro.observe(stage);
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; /* the latest word, when several arrive together */ if (seen) { step = -1; dirty(); } else { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); } }); io.observe(stage);
  resize(); onReady && onReady();
  return {
    get velocity() { return [vel.x, vel.y]; }, get orientation() { return q.toArray().map(v => +v.toFixed(3)); }, get zoom() { return +zoom.toFixed(3); }, get open() { return open; }, get sharpness() { return ratio; }, get model() { return current; }, get size() { return [w, h]; },
    show, home, look, project, zoomBy, thumbnail, restoreView, renderer, scene, wake: dirty,
    speed(k) { slow = k; dirty(); },
    // the room's own colour follows the studio, so the edge of the stage never shows
    get paper() { return '#' + scene.background.getHexString(); }, get night() { return night; }, get shaded() { return !!current && !current.shade; },
    lights(on) { nightGoal = on ? 0 : 1; if (reduced) { night = nightGoal; dusk(); draw(); } dirty(); },
    loupe(o) { glassAt = o; draw(); dirty(); },
    // a tilted hand, in radians: the watch leans with it a little, and the light slides across
    tilt(x, y) { lightGoal.set(clamp(x * 2.2, -1.2, 1.2), clamp(y * 2.2, -1.2, 1.2)); leanGoal.set(clamp(x * .5, -.3, .3), clamp(y * .5, -.3, .3)); dirty(); },
    aside(k) { sideGoal = k; if (reduced) { side = k; aside(); draw(); } dirty(); },
    // the hands may run ahead for a lesson: from → to (ms), taking `secs`
    timeLapse(from, to, secs, done) { const t0 = Date.now(); if (reduced) { current.time(ajman(to)); draw(); done && done(); return; } fast = { at(ms) { const k = clamp((ms - t0) / secs / 1000, 0, 1); if (k === 1 && done) { const d = done; done = null; setTimeout(d, 0); } return from + (to - from) * k; } }; dirty(); },
    // a control of the watch itself: a pusher, a crown, a bezel
    act(name, arg) { const r = current && current.do ? current.do(name, arg) : undefined; dirty(); return r; },
    realTime() { fast = null; step = -1; setTime(); draw(); dirty(); },
    tickAt(t, ms) { if (current) { if (ms != null && current.time) current.time(ajman(ms), ms); current.run && current.run(t); } draw(); },
    pose(x, y, z = 0, zm = 1, at, o = 0) { homing = null; vel.set(0, 0); q.setFromEuler(new THREE.Euler(x, y, z)); zoom = zoomGoal = zm; open = openGoal = o; focus.set(...(at || [0, 0, 0])); focusGoal.copy(focus); draw(); },
    // the finished photograph at once: for stills, thumbnails and the film
    settle(n = FRAMES) { film.restart(); for (let i = 0; i < n; i++) film.add(take, 1e9); shine(); },
    set quiet(on) { quiet = on; dirty(); },
    swing(fn) { swing = fn; homing = null; dirty(); },
    aim(x, y) { shift.set(x, y, 0); draw(); },
    dispose() {
      if (disposed) return;
      disposed = true; handlers.abort(); pts.clear(); samples.length = 0; cancelAnimationFrame(raf); clearTimeout(timer); ro.disconnect(); io.disconnect();
      if (current?.face?.map === mirror.face.value) mirror.show(null);
      film.follow(null); film.dispose();
      for (const b of cache.values()) b.shade?.dispose();
      // The cache can contain watches outside the scene. Explicit disposal removes renderer listeners.
      disposeGalleryObjects([scene, ...[...cache.values()].map(b => b.group)]);
      key.shadow.dispose(); environment.dispose(); scene.environment = null;
      holder.clear(); scene.clear(); cache.clear(); current = null; fast = null; swing = null;
      renderer.dispose(); renderer.forceContextLoss();
      canvasEl.remove(); canvasEl.width = canvasEl.height = 1; halo.remove(); halo.width = halo.height = 1;
    }   // dispose() alone keeps the GL context until collection
  };
}
