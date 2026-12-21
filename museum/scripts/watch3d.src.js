// The anatomy watch, in three dimensions. A generic round automatic — no maison's
// design, no logo — built from primitives so every part named on the Watchmaking page
// is a real object that can turn to face the reader, lift away, and glow.
// Bundled by scripts/build-watch3d.mjs into dist/watch3d.js; loaded by app.js only on
// the Watchmaking page, only when the stage nears the viewport, only with WebGL.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  LatheGeometry, Vector2, Vector3, CylinderGeometry, BoxGeometry, TorusGeometry, CircleGeometry,
  ExtrudeGeometry, Shape, Path, CanvasTexture, SRGBColorSpace, PMREMGenerator, ACESFilmicToneMapping,
  Color, TubeGeometry, CatmullRomCurve3, DirectionalLight, HemisphereLight, Raycaster, Vector2 as V2,
  RepeatWrapping
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const GOLD = 0xd8b46a;
// phones get lighter textures and a lower pixel ratio: the GPU budget is the frame rate
const MOBILE = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth < 768);
// the horologist's name for each mesh group, for anyone reading userData
const PART_ID = { balance: 'balance_wheel', escapement: 'escapement', tourbillon: 'tourbillon_cage', barrel: 'mainspring_barrel', rotor: 'rotor', repeater: 'minute_repeater_gongs', calibre: 'gear_train', crystal: 'sapphire_crystal', bezel: 'case_bezel', case: 'case_bezel' };

// ————— materials —————
const steel = (rough = .2) => new MeshPhysicalMaterial({ color: 0xdedbd5, metalness: 1, roughness: rough, clearcoat: .25 });
const gold = (rough = .26) => new MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: rough });
const blued = () => new MeshPhysicalMaterial({ color: 0x1d3a8a, metalness: 1, roughness: .28 });
const ruby = () => new MeshPhysicalMaterial({ color: 0xa3122a, metalness: 0, roughness: .08, clearcoat: 1, sheen: .4 });
// sapphire: a clear, faintly reflective glass; no transmission pass, so phones keep up
const sapphire = () => new MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, clearcoat: 1, transparent: true, opacity: .14, depthWrite: false, envMapIntensity: 1.4 });

function canvasTex(size, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 16;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const dialTexture = () => canvasTex(MOBILE ? 1024 : 2048, (g, s) => {
  const c = s / 2, k = s / 1024;
  const bg = g.createRadialGradient(c * .8, c * .7, 10 * k, c, c, c);
  bg.addColorStop(0, '#1a2b44'); bg.addColorStop(.7, '#0d1828'); bg.addColorStop(1, '#070d17');
  g.fillStyle = bg; g.fillRect(0, 0, s, s);
  g.translate(c, c);
  for (let i = 0; i < 360; i++) { // sunburst
    g.rotate(TAU / 360);
    g.strokeStyle = `rgba(255,255,255,${i % 2 ? .035 : .06})`;
    g.beginPath(); g.moveTo(0, 20 * k); g.lineTo(0, c); g.stroke();
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.translate(c, c);
  for (let i = 0; i < 60; i++) { // minute track
    const a = i * TAU / 60, r1 = c * .955, r2 = i % 5 ? c * .925 : c * .9;
    g.strokeStyle = i % 5 ? 'rgba(232,220,196,.55)' : 'rgba(232,220,196,.9)';
    g.lineWidth = (i % 5 ? 2 : 4) * k;
    g.beginPath(); g.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1); g.lineTo(Math.sin(a) * r2, -Math.cos(a) * r2); g.stroke();
  }
  g.fillStyle = '#d8bd8a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `400 ${92 * k}px Amiri, serif`; g.fillText('ع', 0, -c * .45);
  g.font = `500 ${30 * k}px Jost, sans-serif`; g.fillStyle = 'rgba(232,220,196,.85)';
  g.fillText('A J M A N', 0, c * .42);
  g.font = `400 ${22 * k}px Jost, sans-serif`; g.fillStyle = 'rgba(232,220,196,.6)';
  g.fillText('AUTOMATIC', 0, c * .52);
});
const perlage = () => canvasTex(MOBILE ? 256 : 512, (g, s) => {
  const k = s / 256;
  g.fillStyle = '#b9b9b6'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s + 32 * k; y += 22 * k) for (let x = 0; x < s + 32 * k; x += 22 * k) {
    const gr = g.createRadialGradient(x, y, 1, x, y, 16 * k);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.6, 'rgba(160,160,158,.25)'); gr.addColorStop(1, 'rgba(90,90,90,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 16 * k, 0, TAU); g.fill();
  }
}, 4);
const cotes = (tint = '#c9c9c6') => canvasTex(MOBILE ? 256 : 512, (g, s) => {
  const k = s / 256;
  g.fillStyle = tint; g.fillRect(0, 0, s, s);
  for (let i = -s; i < s * 2; i += 32 * k) {
    const gr = g.createLinearGradient(i, 0, i + 32 * k, 32 * k);
    gr.addColorStop(0, 'rgba(255,255,255,.0)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(0,0,0,.18)');
    g.save(); g.translate(i, 0); g.rotate(-Math.PI / 5); g.fillStyle = gr; g.fillRect(0, -s, 32 * k, s * 3); g.restore();
  }
}, 2);

// ————— shapes —————
function gearShape(teeth, r, tooth = .5, hole = .5, club = false) {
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
  if (r > 2.4) for (let k = 0; k < 4; k++) { // lightening holes: the wheel's spokes
    const a = k * TAU / 4 + .4, rr = r * .55, w = new Path();
    w.absarc(Math.cos(a) * rr, Math.sin(a) * rr, r * .22, 0, TAU, true); sh.holes.push(w);
  }
  return sh;
}
const extrude = (shape, depth, bevel = .08) => new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 });
const lathe = (pts, seg = 128) => { const g = new LatheGeometry(pts.map(([r, z]) => new Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; };
function handShape(len, w, tail = 0) {
  const s = new Shape();
  s.moveTo(0, -tail); s.lineTo(w, len * .08); s.lineTo(w * .55, len * .82); s.lineTo(0, len); s.lineTo(-w * .55, len * .82); s.lineTo(-w, len * .08); s.closePath();
  return s;
}

export function mount(stage, { reduced = false, onPick } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage3d';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.add(new HemisphereLight(0xfff6e8, 0x2a2420, .6));
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(30, 40, 60); scene.add(key);
  const rim = new DirectionalLight(0xd8bd8a, .8); rim.position.set(-40, -10, -50); scene.add(rim);
  const camera = new PerspectiveCamera(28, 1, .1, 1000);
  camera.position.set(0, 0, 120);

  const watch = new Group(); scene.add(watch);
  const parts = {}; // part name → [meshes]
  const add = (part, mesh, parent = watch) => { mesh.userData.part = part; mesh.userData.partId = PART_ID[part] || part; (parts[part] ||= []).push(mesh); parent.add(mesh); return mesh; };

  // case: middle case, lugs, caseback ring
  add('case', new Mesh(lathe([[15.4, -4.6], [18.4, -4.6], [19.5, -3.9], [20.1, -3], [20.1, 1.5], [19.7, 2.3], [16.4, 2.3]]), steel(.18)));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const lugShape = new Shape(); lugShape.moveTo(-1.3, 0); lugShape.lineTo(1.3, 0); lugShape.lineTo(1.05, 6); lugShape.absarc(0, 6, 1.05, 0, Math.PI); lugShape.closePath();
    const lug = add('case', new Mesh(extrude(lugShape, 3, .6), steel(.16)));
    lug.position.set(sx * 9.4, sy * 17.6, -2.4); lug.rotation.z = sy < 0 ? Math.PI : 0; lug.rotateX(-.28);
  }
  // bezel, with its engraved minute scale
  const bezel = add('bezel', new Mesh(lathe([[16.2, 2.3], [19.7, 2.3], [19.4, 3.3], [17.1, 3.95], [16.2, 3.95]]), steel(.14)));
  for (let i = 0; i < 60; i++) {
    const a = i * TAU / 60, big = i % 5 === 0;
    const m = new Mesh(new BoxGeometry(big ? .5 : .25, big ? 1.5 : .8, .12), gold(.3));
    m.position.set(Math.sin(a) * 18.3, Math.cos(a) * 18.3, 3.62); m.rotation.set(-.28 * Math.cos(a), .28 * Math.sin(a), -a);
    bezel.add(m); m.userData.part = 'bezel';
  }
  // crystal: domed sapphire
  const crystal = add('crystal', new Mesh(lathe([[0, 4.55], [8, 4.45], [13.5, 4.2], [16.3, 3.95], [16.3, 3.2], [0, 3.2]]), sapphire()));
  // dial with applied gold indices
  const dial = add('dial', new Mesh(new CircleGeometry(16.25, 128), new MeshStandardMaterial({ map: dialTexture(), roughness: .45, metalness: .25 })));
  dial.position.z = 1;
  add('dial', new Mesh(lathe([[16.25, 1], [16.4, 2.3], [16.2, 2.3]]), new MeshStandardMaterial({ color: 0x0d1828, roughness: .5 })));
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    for (const off of i === 0 ? [-.9, .9] : [0]) {
      const ix = new Mesh(new BoxGeometry(.9, i % 3 ? 2.6 : 3.4, .45), gold(.2));
      const r = 12.6;
      ix.position.set(Math.sin(a) * r + Math.cos(a) * off, Math.cos(a) * r - Math.sin(a) * off, 1.3); ix.rotation.z = -a;
      dial.add(ix); ix.userData.part = 'dial';
    }
  }
  // hands
  const hour = add('hands', new Mesh(extrude(handShape(8.6, .85), .14, .04), gold(.18))); hour.position.z = 1.55;
  const minute = add('hands', new Mesh(extrude(handShape(13, .6), .14, .04), gold(.18))); minute.position.z = 1.8;
  const second = add('hands', new Mesh(extrude(handShape(14.2, .18, 3.4), .08, 0), new MeshPhysicalMaterial({ color: 0xb5493f, metalness: .6, roughness: .3 }))); second.position.z = 2.05;
  add('hands', new Mesh(new CylinderGeometry(.75, .75, .5, 32).rotateX(Math.PI / 2), gold(.2))).position.z = 2.2;
  // crown (knurled) and two pushers
  const crownG = new Group(); crownG.userData.part = 'crown'; crownG.position.set(20.1, 0, -.6); watch.add(crownG);
  const knurl = new CylinderGeometry(2.9, 2.9, 3.4, 48, 1);
  const p = knurl.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r > 2) { const k = Math.round(a / (TAU / 48)) % 2 ? 2.62 : 2.9; p.setX(i, Math.cos(a) * k); p.setZ(i, Math.sin(a) * k); } }
  knurl.computeVertexNormals();
  add('crown', new Mesh(new CylinderGeometry(1, 1, 1.8, 24).rotateZ(Math.PI / 2), steel(.2)), crownG).position.x = .8;
  add('crown', new Mesh(knurl.rotateZ(Math.PI / 2), steel(.22)), crownG).position.x = 3.2;
  add('crown', new Mesh(new CylinderGeometry(2.3, 2.3, .4, 48).rotateZ(Math.PI / 2), gold(.2)), crownG).position.x = 4.95;
  for (const a of [.78, -.78]) {
    const pg = new Group(); pg.position.set(Math.cos(a) * 19.7, Math.sin(a) * 19.7, -.6); pg.rotation.z = a; watch.add(pg);
    add('crown', new Mesh(new CylinderGeometry(.7, .7, 1.6, 20).rotateZ(Math.PI / 2), steel(.2)), pg).position.x = .8;
    add('crown', new Mesh(new CylinderGeometry(1.35, 1.35, 1.6, 32).rotateZ(Math.PI / 2), steel(.18)), pg).position.x = 2.2;
  }

  // ————— the movement, seen through the exhibition caseback —————
  const mvt = new Group(); mvt.rotation.y = Math.PI; watch.add(mvt); // its +z faces the caseback
  add('calibre', new Mesh(new CylinderGeometry(15.6, 15.6, 1.2, 96).rotateX(Math.PI / 2), new MeshStandardMaterial({ map: perlage(), color: 0xd0d0cc, metalness: .9, roughness: .38 })), mvt).position.z = -.2;
  const backRing = add('case', new Mesh(lathe([[13.4, -4.4], [15.5, -4.4], [15.5, -5.1], [13.4, -5.1]]), steel(.25)));
  backRing.position.z = 0;
  // the caseback sapphire reflects less than the front: head-on, a full reflection would wash out the movement
  const backGlass = sapphire(); backGlass.envMapIntensity = .35; backGlass.opacity = .08;
  add('crystal', new Mesh(new CylinderGeometry(13.5, 13.5, .5, 96).rotateX(Math.PI / 2), backGlass)).position.z = -4.85;
  const POS = { barrel: [-5.6, 6.4], center: [0, 0], third: [4.6, 3.8], fourth: [5.8, -2.4], cage: [-3.6, -8.6] };
  const at = (m, [x, y], z) => { m.position.set(x, y, z); return m; };
  const barrel = at(add('barrel', new Mesh(extrude(gearShape(64, 5.4, .35, 1), .9, .05), gold(.24)), mvt), POS.barrel, .5);
  add('barrel', new Mesh(new CylinderGeometry(1.4, 1.4, 1.2, 6).rotateX(Math.PI / 2), steel(.25)), barrel).position.z = .9;
  const wheels = [
    at(add('calibre', new Mesh(extrude(gearShape(56, 4.2, .3, .4), .4, .03), gold(.24)), mvt), POS.center, .55),
    at(add('calibre', new Mesh(extrude(gearShape(48, 3.2, .26, .35), .4, .03), gold(.24)), mvt), POS.third, .6),
    at(add('calibre', new Mesh(extrude(gearShape(40, 2.6, .24, .3), .4, .03), gold(.24)), mvt), POS.fourth, .65)
  ];
  for (const w of wheels) w.userData.layer = 'train';
  // the tourbillon: a three-armed cage turning once a minute, carrying escapement and balance
  const cage = new Group(); cage.userData.part = 'tourbillon'; at(cage, POS.cage, 0); mvt.add(cage);
  for (const z of [.2, 1.95]) add('tourbillon', new Mesh(new TorusGeometry(4.7, z > 1 ? .22 : .17, 10, 96), steel(.1)), cage).position.z = z;
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + .5;
    const arm = add('tourbillon', new Mesh(new BoxGeometry(4.7, .48, .2), steel(.08)), cage); arm.position.set(Math.cos(a) * 2.35, Math.sin(a) * 2.35, 2.1); arm.rotation.z = a;
    add('tourbillon', new Mesh(new CylinderGeometry(.26, .26, 1.8, 12).rotateX(Math.PI / 2), steel(.12)), cage).position.set(Math.cos(a) * 4.7, Math.sin(a) * 4.7, 1.08);
    add('tourbillon', new Mesh(new CylinderGeometry(.3, .3, .2, 12).rotateX(Math.PI / 2), blued()), cage).position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 2.25);
  }
  const escape = at(add('escapement', new Mesh(extrude(gearShape(15, 1.4, .42, .2, true), .3, .02), blued()), cage), [2.6, -1.6], .6);
  const pallet = new Group(); at(pallet, [1.1, -2.6], .8); pallet.scale.setScalar(.55); pallet.userData.base = 2.05; pallet.rotation.z = 2.05; cage.add(pallet);
  const forkShape = new Shape(); forkShape.moveTo(-2.6, .35); forkShape.lineTo(2.2, .35); forkShape.lineTo(2.6, 1.3); forkShape.lineTo(2.9, -.5); forkShape.lineTo(-2.4, -.35); forkShape.lineTo(-2.9, -1.4); forkShape.lineTo(-3.2, .4); forkShape.closePath();
  add('escapement', new Mesh(extrude(forkShape, .25, .02), steel(.18)), pallet);
  for (const x of [2.7, -3]) add('escapement', new Mesh(new BoxGeometry(.35, .9, .35), ruby()), pallet).position.set(x, x > 0 ? .9 : -1, .2);
  const balance = new Group(); at(balance, [0, 0], 1.25); balance.scale.setScalar(.86); cage.add(balance);
  add('balance', new Mesh(new TorusGeometry(3.3, .32, 16, 96), gold(.18)), balance);
  for (const a of [0, Math.PI / 2]) add('balance', new Mesh(new BoxGeometry(6.6, .3, .2), gold(.2)), balance).rotation.z = a;
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; add('balance', new Mesh(new CylinderGeometry(.22, .22, .5, 12).rotateX(Math.PI / 2), gold(.15)), balance).position.set(Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0); }
  const spiral = []; for (let i = 0; i <= 420; i++) { const t = i / 420, a = t * TAU * 8, r = .55 + t * 2.1; spiral.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, .35)); }
  add('balance', new Mesh(new TubeGeometry(new CatmullRomCurve3(spiral), 840, .045, 5), blued()), balance);
  // bridges with Côtes de Genève, and their jewels
  const bridgeMat = new MeshStandardMaterial({ map: cotes(), color: 0xd6d6d2, metalness: .9, roughness: .3 });
  // skeleton bridges: narrow arms, so the barrel, train and balance stay in view
  const bar = (x1, y1, x2, y2, w) => {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * w, ny = Math.cos(a) * w, sh = new Shape();
    sh.moveTo(x1 + nx, y1 + ny); sh.lineTo(x2 + nx, y2 + ny); sh.absarc(x2, y2, w, a + Math.PI / 2, a - Math.PI / 2, true);
    sh.lineTo(x1 - nx, y1 - ny); sh.absarc(x1, y1, w, a - Math.PI / 2, a + Math.PI / 2, true);
    return sh;
  };
  for (const [x1, y1, x2, y2, w, z] of [[-13.4, 9.6, -5.6, 6.4, 1.3, 1.3], [-5.6, 6.4, 1.6, 9.8, 1.1, 1.3], [-2, 13, 6.8, -4.2, 1.2, 1.3], [0, 0, 9.4, 6, 1, 1.3], [12.6, -3, 5.8, -2.4, 1, 1.3], [-13.2, -5.6, -3.6, -8.6, 1.05, 2.6]])
    add('bridges', new Mesh(extrude(bar(x1, y1, x2, y2, w), .6, .12), bridgeMat), mvt).position.z = z;
  for (const [x, y, z] of [[-5.6, 6.4, 2.1], [0, 0, 2.1], [4.6, 3.8, 2.1], [5.8, -2.4, 2.1], [-3.6, -8.6, 3.2]]) {
    const j = add('bridges', new Mesh(new CylinderGeometry(.42, .42, .3, 20).rotateX(Math.PI / 2), ruby()), mvt); j.position.set(x, y, z); j.userData.partId = 'ruby_jewels';
  }
  // minute repeater: two coiled gongs around the movement and their hammers
  const hammers = [];
  // they run round the open half of the movement, inside the caseback opening, clear of barrel and cage
  for (const [r, z] of [[12.25, 1.0], [12.9, 1.4]]) {
    const pts = []; for (let i = 0; i <= 90; i++) { const a = 1.48 - i / 90 * 2.9; pts.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, z)); }
    add('repeater', new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 180, .26, 10), steel(.06)), mvt);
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
  for (const [x, y] of [[-9, 9], [7.4, 6.4], [-11, 2], [7, -5], [-9.6, -10]]) add('bridges', new Mesh(new CylinderGeometry(.55, .55, .3, 20).rotateX(Math.PI / 2), blued()), mvt).position.set(x, y, 2.15);
  // rotor
  const rotorShape = new Shape(); rotorShape.absarc(0, 0, 14.6, 0, Math.PI); rotorShape.lineTo(-1.8, 0); rotorShape.absarc(0, 0, 1.8, Math.PI, 0, true); rotorShape.closePath();
  const rotor = add('rotor', new Mesh(extrude(rotorShape, .6, .1), new MeshStandardMaterial({ map: cotes('#d9b56c'), color: 0xe8c47c, metalness: 1, roughness: .25 })), mvt);
  rotor.position.z = 3.1;
  add('rotor', new Mesh(new TorusGeometry(13.9, .7, 12, 64, Math.PI), gold(.2)), rotor).position.z = .3;

  // ————— views: where the watch turns for each part —————
  const B = Math.PI;
  // the rotor's half-disc covers [angle, angle + π]; park it a quarter-turn past the part
  const park = ([x, y]) => Math.atan2(y, x) + Math.PI / 2;
  const VIEWS = {
    overview: { yaw: -.55, pitch: .35, zoom: 1, at: [0, 0, 0] },
    case: { yaw: -.75, pitch: .45, zoom: 1, at: [0, 0, 0] },
    bezel: { yaw: -.25, pitch: .55, zoom: 1.35, at: [0, 4, 3], lift: [bezel, 4] },
    crystal: { yaw: -.3, pitch: .5, zoom: 1.25, at: [0, 0, 3], lift: [crystal, 7] },
    dial: { yaw: 0, pitch: .08, zoom: 1.4, at: [0, 0, 1], lift: [crystal, 7] },
    hands: { yaw: -.08, pitch: .12, zoom: 1.75, at: [0, 2, 1.5], lift: [crystal, 7] },
    crown: { yaw: -1.2, pitch: .22, zoom: 1.9, at: [21, 0, 0] },
    calibre: { yaw: B, pitch: .12, zoom: 1.25, at: [0, 0, -3], rotorPark: park(POS.fourth) },
    // escape wheel and balance ride in the cage, so their views frame the cage's centre
    escapement: { yaw: B + .15, pitch: .22, zoom: 4.4, at: [3.6, -8.6, -3], rotorPark: park(POS.cage) },
    balance: { yaw: B - .15, pitch: .22, zoom: 4.6, at: [3.6, -8.6, -3], rotorPark: park(POS.cage) },
    tourbillon: { yaw: B, pitch: .3, zoom: 3.7, at: [3.6, -8.6, -3], rotorPark: park(POS.cage) },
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
  const glow = new Color(0x9a7430), hoverGlow = new Color(0x3d2e12), none = new Color(0);
  // exploded view: each layer slides along the watch's axis; dial side forward, movement side back
  const layers = [];
  for (const o of watch.children) {
    if (o === mvt) continue;
    const part = o.userData.part, off = part === 'crystal' && o.position.z < 0 ? -21 : ({ crystal: 15, bezel: 10, hands: 6.5, dial: 3.2 })[part];
    if (off) layers.push([o, o.position.z, off]);
  }
  for (const o of mvt.children) {
    const off = ({ train: 2.4, barrel: 3, repeater: 1.6, tourbillon: 5.2, bridges: 8.5, rotor: 13 })[o.userData.layer || o.userData.part];
    if (off) layers.push([o, o.position.z, off]);
  }
  let explode = 0, explodeGoal = 0, playing = !reduced, speed = 1, mt = 0, hovered = null;

  function paint() {
    for (const [name, meshes] of Object.entries(parts)) for (const m of meshes) {
      if (!m.material?.emissive) continue;
      if (!m.material.userData.cloned) { m.material = m.material.clone(); m.material.userData.cloned = true; }
      m.material.emissive.copy(name === picked ? glow : name === hovered ? hoverGlow : none);
      // one part at a time: what is not chosen steps back and turns to glass, so the
      // chosen part stands alone instead of competing with the rest of the movement.
      const c = m.material.color; if (!c) continue;
      const d = m.material.userData;
      if (!d.base) { d.base = c.clone(); d.baseOpacity = m.material.opacity; d.baseTransparent = m.material.transparent; }
      const aside = picked && name !== picked && name !== 'crystal';
      c.copy(d.base).multiplyScalar(aside ? .42 : 1);
      m.material.opacity = aside ? .26 : d.baseOpacity;
      m.material.transparent = aside ? true : d.baseTransparent;
      m.material.depthWrite = aside ? false : true;
    }
  }
  function select(part) {
    picked = VIEWS[part] ? part : null;
    goal = { ...(VIEWS[part] || VIEWS.overview) };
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
    dragging = false;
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
      const names = Object.keys(parts).filter(n => VIEWS[n]);
      const i = names.indexOf(picked), d = e.key === 'ArrowRight' ? 1 : -1;
      const next = names[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + names.length) % names.length];
      if (onPick) onPick(next); else select(next);
    } else if (e.key === 'Escape' && picked) { e.preventDefault(); select(null); }
  });

  // ————— the loop runs only while the stage is on screen —————
  let raf = 0, visible = true;
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight || w;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = 118 * Math.max(1, .9 / camera.aspect); camera.updateProjectionMatrix(); wake();
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = reduced ? 1 : 1 - Math.pow(.0012, dt);
    if (!dragging) { view.yaw += (goal.yaw - view.yaw) * k; view.pitch += (goal.pitch - view.pitch) * k; }
    view.zoom += (goal.zoom - view.zoom) * k; view.at.lerp(new Vector3(...goal.at), k);
    userZoom += (userGoal - userZoom) * k; panX += (panGX - panX) * k; panY += (panGY - panY) * k;
    for (const [m, v] of lifts) { const target = goal.lift?.[0] === m ? goal.lift[1] : 0; lifts.set(m, v + (target - v) * k); }
    explode += (explodeGoal - explode) * k;
    for (const [o, base, off] of layers) o.position.z = base + explode * off + (lifts.get(o) || 0);
    if (!picked && !dragging && !reduced) goal.yaw = VIEWS.overview.yaw + Math.sin(now / 4200) * .35;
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
      if (speed === 1) setHands(Date.now());
    } else if (rotorGoal != null) rotorAngle += (rotorGoal - rotorAngle) * k;
    rotor.rotation.z = rotorAngle;
    watch.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    const off = view.at.clone().applyEuler(watch.rotation);
    watch.position.copy(off.multiplyScalar(-1));
    camera.zoom = view.zoom * userZoom * (stage.clientWidth < 600 ? .82 : 1) * (1 - explode * .3); camera.position.x = panX; camera.position.y = panY; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const settled = Math.abs(goal.yaw - view.yaw) + Math.abs(goal.pitch - view.pitch) + Math.abs(goal.zoom - view.zoom) + Math.abs(userGoal - userZoom) + Math.abs(panGX - panX) + Math.abs(panGY - panY) + Math.abs(explodeGoal - explode) < .001;
    if (visible && !document.hidden && (!reduced || playing || !settled)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  if (reduced) setInterval(() => { if (visible) wake(); }, 1000);

  stage.prepend(canvas);
  stage.classList.add('has-3d');
  size();
  setHands(Date.now());
  return {
    select,
    setPlaying(on) { playing = !!on; wake(); return playing; },
    setSpeed(x) { speed = x; wake(); },
    // 0 = assembled, 1 = every layer apart; turned to a three-quarter view so the stack reads
    setExplode(x) { explodeGoal = Math.max(0, Math.min(1, x)); if (x > 0 && !picked && !dragging) Object.assign(goal, { yaw: -.75, pitch: 1.0 }); if (reduced) snap(); wake(); },
    reset() { explodeGoal = 0; hovered = null; select(null); },
    zoomBy(f) { setUserZoom(userGoal * f); return +userGoal.toFixed(3); },
    resetZoom,
    get zoom() { return +userZoom.toFixed(3); },
    get zoomGoal() { return +userGoal.toFixed(3); },
    get pan() { return [+panX.toFixed(2), +panY.toFixed(2)]; },
    parts: Object.keys(parts)
  };
}
