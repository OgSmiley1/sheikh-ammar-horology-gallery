// The hall of The Exhibition: a rotunda under a dome, four wings, every piece in its own arch.
// Stone and light are painted beforehand by Cycles (hall.py); here they are only worn. The watch
// under the dome is the working tourbillon of In Your Hands, two and a half metres across.
// Metres, y up. A wing runs towards −z before it is turned to its place.
import { GL as THREE, PIECES, finished, ajman, disposeGalleryObjects } from './vitrine3d.js';

const OCULUS = 15.3, A = 7.8, B = 4.8, GAP = .5, EYE = 1.66, PIC = 1.86, PICX = 3.298, PICY = 1.92, PORT = [.98, 1.225, 2.62], TAU = Math.PI * 2;
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), smooth = t => t * t * (3 - 2 * t), step = (a, b, t) => smooth(clamp((t - a) / (b - a), 0, 1)), mix = (a, b, k) => a + (b - a) * k;
const turnTo = (a, b) => a + ((b - a + PI) % TAU + TAU) % TAU - PI;           // the short way round
const PHONE = matchMedia('(pointer: coarse)').matches || innerWidth < 760;

async function picture(src, flip = true) { const i = new Image(); i.decoding = 'async'; i.src = src; await i.decode(); const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.flipY = flip; t.anisotropy = 8; t.needsUpdate = true; return t; }
async function meshes(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), out = {}; let o = 4 + n;
  for (const [k, h] of Object.entries(head)) {
    const P = new Uint16Array(b, o, h.n * 3), U = new Uint16Array(b.slice(o + h.n * 6, o + h.n * 10)); const at = o + h.n * 10, size = h.i * (h.wide ? 4 : 2), I = h.wide ? new Uint32Array(b.slice(at, at + size)) : new Uint16Array(b.slice(at, at + size));
    const X = new Float32Array(P.length); for (let i = 0; i < X.length; i++) X[i] = h.lo[i % 3] + P[i] / 65535 * h.size[i % 3];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(X, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); out[k] = g; o = at + size; o += -o & 3;
  }
  return out;
}

export async function build(stage, { items, portrait, crop = [.5, .5], reduced = false, onStop, onLoad, onTap, sign }) {


  // ——— what has to arrive before the doors can open
  // (literal paths, so the verifier sees them)
  let got = 0; const need = 12, tick = p => p.then(v => { onLoad && onLoad(++got / need); return v; });
  const LIGHT = [PHONE ? '/assets/hall/bay-2k.webp' : '/assets/hall/bay-3k.webp', PHONE ? '/assets/hall/dome-2k.webp' : '/assets/hall/dome-3k.webp', '/assets/hall/end.webp', '/assets/hall/portrait.webp', '/assets/hall/door.webp', portrait];
  // Load the required assets before allocating a WebGL context; a failed request cannot strand a renderer.
  const inputs = await Promise.allSettled([tick(fetch('/assets/hall/sky.bin').then(r => r.arrayBuffer())), ...['bay', 'dome', 'end', 'portrait', 'door'].map(k => tick(meshes(`/assets/hall/${k}.bin`))), ...LIGHT.map(u => tick(picture(u)))]);
  const failure = inputs.find(r => r.status === 'rejected');
  if (failure) { for (const r of inputs) if (r.status === 'fulfilled') r.value?.dispose?.(); throw failure.reason; }
  const [heaven, bay, dome, end, port, door, tBay, tDome, tEnd, tPort, tDoor, tHim] = inputs.map(r => r.value);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }), el = renderer.domElement; el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; el.tabIndex = 0; el.setAttribute('role', 'img'); stage.appendChild(el);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06; renderer.setClearColor(0x000000);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, .08, 90), real = new THREE.Group(), under = new THREE.Group(); under.scale.y = -1; scene.add(real, under);

  // ——— stone: the painted light, with a grain of its own close to
  const grain = (() => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), I = g.createImageData(S, S); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < S * S; i++) { const v = 128 + (r() + r() + r() - 1.5) * 70; I.data.set([v, v, v, 255], i * 4); } g.putImageData(I, 0, 0); g.globalAlpha = .55; g.filter = 'blur(1.2px)'; g.drawImage(c, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const stone = (map, k) => { const m = new THREE.MeshBasicMaterial({ map, toneMapped: false }); m.onBeforeCompile = s => { s.uniforms.gr = { value: grain }; s.fragmentShader = 'uniform sampler2D gr;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb *= 1. + (texture2D(gr, vMapUv * ${k.toFixed(1)}).g - .5) * .42;`); }; return m; };
  // polished marble: looked at from above it is itself, along its length it is a mirror
  const marble = map => { const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true }); m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n wp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'varying vec3 wp;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float ct = abs(normalize(cameraPosition - wp).y); diffuseColor.a = 1. - mix(.16, .62, pow(1. - ct, 3.));'); }; return m; };
  const M = { bay: stone(tBay, 11), dome: stone(tDome, 19), end: stone(tEnd, 10), port: stone(tPort, 10), door: stone(tDoor, 11), fBay: marble(tBay), fDome: marble(tDome), fEnd: marble(tEnd), fPort: marble(tPort), fDoor: marble(tDoor) };

  // ——— a maison's name, gilt on a lacquered panel hung just inside the arch into its wing
  function lettering({ ar, en, sub } = {}) {
    if (!ar) return null; const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const gold = g.createLinearGradient(0, 0, 0, H); gold.addColorStop(0, '#f3dfae'); gold.addColorStop(.48, '#c9a461'); gold.addColorStop(.52, '#a8833f'); gold.addColorStop(1, '#e7cf98');
    const R = 46; g.fillStyle = '#0d1311'; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, R); g.fill();
    g.strokeStyle = gold; g.lineWidth = 6; g.beginPath(); g.roundRect(26, 26, W - 52, H - 52, R - 16); g.stroke(); g.lineWidth = 2; g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, R - 26); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.shadowColor = 'rgba(30,18,6,.55)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.fillStyle = gold;
    let size = 200; g.font = `700 ${size}px Amiri, 'Noto Naskh Arabic', serif`; while (g.measureText(ar).width > W * .84 && size > 90) { size -= 8; g.font = `700 ${size}px Amiri, 'Noto Naskh Arabic', serif`; }
    g.fillText(ar, W / 2, sub ? 178 : 205);
    g.direction = 'ltr'; g.font = `400 70px 'Cormorant Garamond', 'Jost', serif`; g.letterSpacing = '14px'; g.fillText(en.toUpperCase(), W / 2, sub ? 318 : 360);
    if (sub) { g.font = `400 54px 'IBM Plex Sans Arabic', sans-serif`; g.letterSpacing = '0px'; g.direction = 'rtl'; g.globalAlpha = .82; let k = 54; while (g.measureText(sub).width > W * .84 && k > 30) { k -= 4; g.font = `400 ${k}px 'IBM Plex Sans Arabic', sans-serif`; } g.fillText(sub, W / 2, 412); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // several copies of a piece of stone, set in place once and drawn as one
  function gather(g, places) { // places: [mirrored, turn, x, z]
    const P = g.attributes.position.array, U = g.attributes.uv.array, I = g.index.array, n = P.length / 3, X = new Float32Array(P.length * places.length), W = new Uint16Array(U.length * places.length), K = new Uint32Array(I.length * places.length);
    places.forEach(([m, a, x, z], q) => { const c = cos(a), s = sin(a); for (let i = 0; i < n; i++) { const px = P[i * 3] * (m ? -1 : 1), pz = P[i * 3 + 2] + z, o = (q * n + i) * 3; X[o] = (px + x) * c + pz * s; X[o + 1] = P[i * 3 + 1]; X[o + 2] = pz * c - (px + x) * s; } W.set(U, q * U.length); for (let i = 0; i < I.length; i += 3) { const o = q * I.length + i, b = q * n; K[o] = I[i] + b; K[o + 1] = I[i + (m ? 2 : 1)] + b; K[o + 2] = I[i + (m ? 1 : 2)] + b; } });
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(X, 3)); r.setAttribute('uv', new THREE.BufferAttribute(W, 2, true)); r.setIndex(new THREE.BufferAttribute(K, 1)); return r;
  }
  const put = (g, m, floor, group = [real, under]) => { const a = new THREE.Mesh(g, m); group[0].add(a); if (floor) { a.renderOrder = 1; return a; } const b = new THREE.Mesh(g, m); group[1].add(b); return a; };
  const eight = Array.from({ length: 8 }, (_, k) => [0, k * PI / 4, 0, 0]); put(gather(dome.body, eight), M.dome); put(gather(dome.floor, eight), M.fDome, true);

  // ——— the wings. Turned left from the way in: a positive angle turns −z towards −x.
  const start = -(A + GAP), wings = []; let N = 0;
  const HOUSES = [['Patek Philippe'], ['Rolex', 'Artisans de Genève'], ['Audemars Piguet', 'Richard Mille', 'Cartier', 'H. Moser & Cie'], null], ANGLE = [-PI / 2, -PI / 4, PI / 4, PI / 2];
  const flat = new THREE.PlaneGeometry(PIC, PIC), stops = [];
  HOUSES.forEach((names, k) => {
    const mine = names ? names.flatMap(n => items.filter(w => w.brand === n)) : items.filter(w => !HOUSES.some(h => h && h.includes(w.brand))), bays = Math.ceil(mine.length / 2), g = [new THREE.Group(), new THREE.Group()]; real.add(g[0]); under.add(g[1]); g.forEach(x => { x.rotation.y = ANGLE[k]; });
    const at = Array.from({ length: bays }, (_, b) => [[0, 0, 0, start - b * B], [1, 0, 0, start - b * B]]).flat(); put(gather(bay.body, at), M.bay, false, g); put(gather(bay.floor, at), M.fBay, true, g); const far = [[0, 0, 0, start - bays * B]]; put(gather(end.body, far), M.end, false, g); put(gather(end.floor, far), M.fEnd, true, g);
    const wing = { k, a: ANGLE[k], bays, g, len: bays * B }; wings.push(wing);
    if (sign && mine.length) { const t = lettering(sign([...new Set(mine.map(w => w.brand))])); if (t) { const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }), o = put(new THREE.PlaneGeometry(2.4, .6), m, false, g), q = g[1].children[g[1].children.length - 1]; for (const x of [o, q]) x.position.set(0, 3.36, start - .35); wing.sign = t; } }
    mine.forEach((w, i) => {              // down the right-hand wall, back along the left
      const right = i < bays, b = right ? i : 2 * bays - 1 - i, z = start - (b + .5) * B, s = right ? 1 : -1, m = new THREE.MeshBasicMaterial({ color: 0x0b0a09, toneMapped: false }), p = put(flat, m, false, g), q = g[1].children[g[1].children.length - 1];
      for (const o of [p, q]) { o.position.set(s * PICX, PICY, z); o.rotation.y = -s * PI / 2; } stops.push({ kind: 'piece', w, wing, s, z, m, n: ++N });
    });
  });
  // the wall that holds his portrait faces the doors; two screens of daylight close the other sides
  put(gather(port.body, [[0, 0, 0, start]]), M.port); put(gather(port.floor, [[0, 0, 0, start]]), M.fPort, true);
  { const ratio = tHim.image.width / tHim.image.height, [w, h] = PORT, want = w / h, g = new THREE.PlaneGeometry(2 * w, 2 * h), u = g.attributes.uv; const cut = crop; if (ratio > want) { const s = want / ratio; for (let i = 0; i < u.count; i++) u.setX(i, cut[0] - s / 2 + u.getX(i) * s); } const m = new THREE.MeshBasicMaterial({ map: tHim, toneMapped: false }), p = put(g, m); const q = under.children[under.children.length - 1]; for (const o of [p, q]) o.position.set(0, PORT[2], start - .375); }
  const blind = [[0, PI * 3 / 4, 0, start], [0, -PI * 3 / 4, 0, start]]; put(gather(end.body, blind), M.end); put(gather(end.floor, blind), M.fEnd, true);
  // the doors stand in the south; once a guest is inside they are seen from within
  const gate = [new THREE.Group(), new THREE.Group()]; real.add(gate[0]); under.add(gate[1]); put(door.body, M.door, false, gate); put(door.floor, M.fDoor, true, gate); const leaves = [];
  for (const [k, s] of [['left', -1], ['right', 1]]) gate.forEach(g => { const h = new THREE.Group(); h.position.set(s * 1.62, 0, -.29); const m = new THREE.Mesh(door[k], M.door); m.position.set(-s * 1.62, 0, .29); h.add(m); g.add(h); leaves.push([h, s]); });
  let ajar = 0; const swing = k => { ajar = k; for (const [h, s] of leaves) h.rotation.y = s * -1.72 * k; };
  const DOORZ = A + GAP + .36; let inside = false; const facing = out => gate.forEach(g => { g.position.z = out ? DOORZ : DOORZ - .36; g.rotation.y = out ? 0 : PI; }); facing(true);

  // ——— the sky over Ajman at first light on the day he was born (scripts/hall/sky.py): each star at its own bearing and height,
  // gilded on the shell of the dome (heights a little opened out near the horizon, as on an astrolabe's plate). East is to the guest's right; the Horse, rising there, is drawn from star to star when they look up at it.
  const HORSE = .72, sky = (() => {
    const D = new DataView(heaven), n = D.getUint16(0, true), m = D.getUint16(2, true), C = 1.05, R = 7.6, top = Math.acos(2 / R), P = [], Q = [], K = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const at = (az, alt, off, v) => { const g = alt ** .78 * top, r = R * cos(g) - C - off, t = az - 1.326 + HORSE; return v.set(r * sin(t), 10.35 + 4.85 * sin(g) / .9648 - off * .3, -r * cos(t)); };
    const quad = (o, u, w, q, k) => { const i = P.length / 3; for (let j = 0; j < 4; j++) { const x = j % 2 * 2 - 1, y = (j >> 1) * 2 - 1; P.push(o.x + u.x * x + w.x * y, o.y + u.y * x + w.y * y, o.z + u.z * x + w.z * y); Q.push(q ? (x + 1) / 2 : x, y); K.push(...k); } I.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); };
    for (let i = 0; i < n; i++) { const o = 4 + i * 6, az = D.getUint16(o, true) / 65535 * TAU, alt = D.getUint16(o + 2, true) / 65535, z = D.getUint8(o + 4) / 255, size = .034 + .21 * z ** 1.7, off = z > .3 ? .13 : .05;
      at(az, alt, off, a); at(az + .01, alt, off, b).sub(a).normalize().multiplyScalar(size); at(az, alt + .01, off, c).sub(a).normalize().multiplyScalar(size); quad(a.clone(), b, c, 0, [z, D.getUint8(o + 5) / 255, (i * .618) % 1]); }
    for (let i = 0; i < m; i++) { const o = 4 + n * 6 + i * 8, [a0, h0, a1, h1] = [0, 2, 4, 6].map(j => D.getUint16(o + j, true) / 65535); for (let j = 0; j < 8; j++) { const e = k => at(mix(a0, a1, .06 + .88 * k / 8) * TAU, mix(h0, h1, .06 + .88 * k / 8), .13, new THREE.Vector3()); const p = e(j), q = e(j + 1), d = q.clone().sub(p).multiplyScalar(.5), w = c.copy(p).cross(d).normalize().multiplyScalar(.034).clone(); quad(p.add(q).multiplyScalar(.5), d, w, 1, [-1, (i + j / 8) / m, 0]); } }
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['uv', Q, 2], ['k', K, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), s)); g.setIndex(I);
    const u = { t: { value: 0 }, drawn: { value: reduced ? 1.2 : 0 } }, M = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); M.defines = { USE_UV: '' };
    M.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec3 k; varying vec3 vk; varying vec2 q;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vk = k; q = uv;');
      s.fragmentShader = 'uniform float t, drawn; varying vec3 vk; varying vec2 q;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        float f; vec3 ink = mix(vec3(.93, .96, 1.), vec3(1., .72, .38), vk.y); vec2 p = abs(q);
        if (vk.x < 0.) { f = (1. - p.y * p.y) * .85 * smoothstep(0., .08, drawn - vk.y); ink = vec3(1., .78, .46); }
        else { float r = length(q), e = min(max(p.x, p.y), (p.x + p.y) * .7071), big = smoothstep(.3, .5, vk.x), w = fwidth(r) + .02, edge = mix(.62, .4, big); f = 1. - smoothstep(edge - w, edge + w, mix(r, e, big)); f += big * .4 * exp(-r * r * 5.) * (1. - r * r); f *= mix(.5, 1., smoothstep(0., .4, vk.x)) * (.82 + .18 * sin(t * (1. + vk.z) + vk.z * 40.)); }
        diffuseColor = vec4(ink, clamp(f, 0., 1.));`); };
    const o = put(g, M); o.renderOrder = 2; return u;
  })();
  // ——— the light that falls from the dome, and the dust in it
  const beam = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), I = g.createImageData(128, 128); for (let i = 0; i < 16384; i++) { const u = (i % 128) / 127.5 * 2 - 1, v = (i >> 7) / 127, e = max(0, 1 - u * u); I.data.set([255, 240, 214, 255 * e * e * (.16 + .84 * (1 - v) ** 1.6) * smooth(clamp((1 - v) / .18, 0, 1))], i * 4); } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), G = new THREE.PlaneGeometry(4.6, 14.9, 1, 1), p = G.attributes.position; p.setX(0, -.95); p.setX(1, .95); const o = new THREE.Mesh(G, m); o.position.y = 7.8; o.renderOrder = 4; scene.add(o); return o; })();
  const dust = (() => { const n = 170, P = new Float32Array(n * 12), U = new Float32Array(n * 8), I = []; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 2.3, y = Math.random() * 7 + .5; for (let j = 0; j < 4; j++) { P.set([r * cos(a), y, r * sin(a)], (i * 4 + j) * 3); U.set([j % 2 * 2 - 1, (j >> 1) * 2 - 1], (i * 4 + j) * 2); } const o = i * 4; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); const u = { t: { value: 0 } }, m = new THREE.MeshBasicMaterial({ color: 0xffe9c4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.defines = { USE_UV: '' }; m.onBeforeCompile = s => { s.uniforms.t = u.t; s.vertexShader = 'uniform float t; varying vec2 q; varying float tw;\n' + s.vertexShader.replace('#include <project_vertex>', 'float k = position.x * 7. + position.z * 11.; vec3 d = position; d.y = .4 + mod(position.y + t * .05, 7.5); d.x += sin(t * .13 + k) * .3; d.z += cos(t * .11 + k) * .3; vec4 mvPosition = modelViewMatrix * vec4(d, 1.); mvPosition.xy += uv * .011; gl_Position = projectionMatrix * mvPosition; q = uv; tw = .35 + .65 * abs(sin(t * .7 + k));'); s.fragmentShader = 'varying vec2 q; varying float tw;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= smoothstep(1., .1, length(q)) * .6 * tw;'); }; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return u; })();

  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, '#fffaf0'); r.addColorStop(1, '#ffeccb'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false })); o.material.map.colorSpace = THREE.SRGBColorSpace; o.rotation.x = PI / 2; o.position.y = OCULUS; real.add(o); } // daylight
  // ——— the watch under the dome: it reflects this very room, and keeps Ajman's time
  const Z = .061, HANG = 5.3, hang = new THREE.Group(), key = new THREE.DirectionalLight(0xfff6ea, 1.7); key.position.set(2, 12, 7); scene.add(key); { const front = new THREE.DirectionalLight(0xeef3ff, 2.6); front.position.set(-3.2, 3.4, 9); scene.add(front); } hang.position.y = HANG; hang.rotation.order = 'YXZ'; hang.rotation.x = .5; hang.scale.setScalar(Z); scene.add(hang); let watch = null, environment = null;
  function hangWatch() {
    // the room is photographed from where the watch hangs, with its lamps at their true strength, and becomes what the steel reflects
    const s = new THREE.Scene(), glow = (g, k, x, y, z, rx = 0) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * .975, k * .94), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.rotation.x = rx; s.add(m); return m; };
    const was = real.parent; s.add(real); const lamps = [glow(new THREE.PlaneGeometry(4.2, 4.2), 16, 0, 13.5, 0, PI / 2), glow(new THREE.PlaneGeometry(5, 1.1), 5.5, 0, 9.4, 6.4), glow(new THREE.PlaneGeometry(1, 5.6), 5, -5.6, 5, 5.4), glow(new THREE.PlaneGeometry(1.4, 4.4), 3.6, 6.2, 5, 4.4), glow(new THREE.PlaneGeometry(7, 2.6), 3.4, 0, .6, 6.6)]; lamps[2].lookAt(0, HANG, 0); lamps[4].lookAt(0, HANG, 0); lamps[3].lookAt(0, HANG, 0);
    const pm = new THREE.PMREMGenerator(renderer), tone = renderer.toneMapping; environment = pm.fromScene(s, .004, .1, 60, { position: new THREE.Vector3(0, HANG, 0) }); scene.environment = environment.texture; pm.dispose(); renderer.toneMapping = tone; was.add(real); for (const l of lamps) { l.geometry.dispose(); l.material.dispose(); }
    scene.environmentIntensity = 1.25; watch = finished(PIECES.find(p => p.key === 'royal-oak-tourbillon'), renderer); watch.group.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); hang.add(watch.group);
  }

  // ——— the pictures arrive as one walks towards them
  const srcOf = (w, near) => { const set = (w.royalSrcset && (w.royalSrcset.webp || w.royalSrcset.avif) || '').split(',').map(x => x.trim().split(' ')).filter(x => x[1]).map(([u, s]) => [u, parseInt(s)]).sort((a, b) => a[1] - b[1]), want = PHONE ? 800 : 1100, hit = set.find(x => x[1] >= want); return hit ? hit[0] : w.royalImage || w.displayImage; };
  let busy = 0; const dim = new THREE.Color(0x0b0a09), lit = new THREE.Color(0xffffff);
  function pictures() {
    const list = stops.filter(s => s.kind === 'piece').map(s => [s, s.wing.g[0].visible ? hypot(...away(s)) : 99]).sort((a, b) => a[1] - b[1]);
    for (const [s, d] of list) { if (d < 24 && !s.tex && busy < 3) { s.tex = 'coming'; busy++; picture(srcOf(s.w)).then(t => { if (dead) { t.dispose(); return; } s.tex = t; s.m.map = t; s.m.needsUpdate = true; s.on = 0; }).catch(() => { s.tex = null; s.dead = true; }).finally(() => { busy--; }); } else if (d > 40 && s.tex && s.tex.dispose) { s.m.map = null; s.m.needsUpdate = true; s.m.color.copy(dim); s.tex.dispose(); s.tex = null; } }
  }
  const world = (wing, x, z) => [x * cos(wing.a) + z * sin(wing.a), z * cos(wing.a) - x * sin(wing.a)], away = s => { const [x, z] = world(s.wing, s.s * PICX, s.z); return [x - pos.x, z - pos.z]; };

  // ——— the guest: where they stand, where they look
  const pos = new THREE.Vector3(0, EYE, DOORZ + 5), view = { yaw: 0, pitch: .07 }, look = { yaw: 0, pitch: 0 }, vel = { f: 0, yaw: 0, pitch: 0 }; let w = 1, h = 1, tall = false, moving = null, here = null, at = -1, playing = false, wait = 0, clock = 0, veil = 0;
  let FOV = 50, zk = 0, card = 0, offY = 0, snap = false, framed = null, roaming = false, leveling = false, lastNear = 0; const tanV = () => Math.tan(FOV * PI / 360);
  function stand(s) {                    // where to stand for a stop: x, z, yaw, pitch, eye height
    if (s.kind === 'watch') { const d = clamp(1.3 / (tanV() * min(1, camera.aspect)), 4.7, 6.2); return { x: 0, z: d, yaw: 0, pitch: max(atan2(HANG - EYE, d) + .04, atan2(PORT[2] + PORT[1] + .16 - EYE, d - start) + camera.fov * PI / 360), y: EYE }; } // his portrait stays out of the frame here, so that no words cross it
    if (s.kind === 'sky') { const t = HORSE + .8, r = tall ? 2.2 : 2.95, x = r * sin(t), z = -r * cos(t), hx = 5.9 * sin(HORSE), hz = -5.9 * cos(HORSE); return { x, z, yaw: atan2(x - hx, z - hz), pitch: atan2((tall ? 11.4 : 12.3) - EYE, hypot(hx - x, hz - z)), y: EYE }; }
    if (s.kind === 'portrait') { const d = clamp(1.36 / (tanV() * min(.86, camera.aspect)), 2.6, 5.2); return { x: 0, z: start + d, yaw: 0, pitch: atan2(PORT[2] - (tall ? .34 : .42) - EYE, d), y: EYE }; }
    const d = clamp(max(1.07 / (tanV() * camera.aspect), 1.36 / tanV()), 2.2, 5.4), [x, z] = world(s.wing, s.s * (PICX - d), s.z); return { x, z, yaw: s.wing.a - s.s * PI / 2, pitch: atan2(PICY - (tall ? .42 : .30) - EYE, d), y: EYE };
  }
  const place = p => { if (hypot(p.x, p.z) < A - .2) return { room: null }; for (const g of wings) { const x = p.x * cos(g.a) - p.z * sin(g.a), z = p.x * sin(g.a) + p.z * cos(g.a); if (z < start + 1 && abs(x) < 3.4) return { room: g, x, z }; } return { room: null }; };
  function route(from, to, s) {          // the points a person would walk through
    const a = place(from), b = s.wing || null, P = [[from.x, from.z]];
    if (a.room && a.room === b) { if (abs(a.z - s.z) > B * 1.6) { P.push(world(b, a.x * .25, mix(a.z, s.z, .25)), world(b, s.s * -.35, mix(a.z, s.z, .8))); } P.push([to.x, to.z]); return P; }
    if (a.room) { if (a.z < start - B) P.push(world(a.room, 0, a.z + 2.2)); P.push(world(a.room, 0, start)); }
    const ang = p => atan2(-p[0], -p[1]), last = P[P.length - 1], a0 = ang(last), goal = b ? b.a : s.kind === 'portrait' ? 0 : s.kind === 'sky' ? -HORSE - .8 : PI, a1 = turnTo(a0, goal), n = Math.ceil(abs(a1 - a0) / .5); // round the dais, never through it
    if (hypot(...last) > 1) for (let i = a.room ? 0 : 1; i < n; i++) { const q = mix(a0, a1, i / n), r = 5.1; P.push([-r * sin(q), -r * cos(q)]); }
    if (b) { P.push(world(b, 0, start + .4)); if (abs(s.z - start) > B) P.push(world(b, s.s * -.3, s.z + 2.4)); } P.push([to.x, to.z]); return P;
  }
  function curve(P) { if (P.length < 3) return { at: t => [mix(P[0][0], P[1][0], t), mix(P[0][1], P[1][1], t)], len: hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) }; const Q = [P[0], ...P, P[P.length - 1]], pts = []; for (let i = 1; i < Q.length - 2; i++) for (let k = 0; k < 14; k++) { const t = k / 14, t2 = t * t, t3 = t2 * t; pts.push([0, 1].map(j => .5 * (2 * Q[i][j] + (Q[i + 1][j] - Q[i - 1][j]) * t + (2 * Q[i - 1][j] - 5 * Q[i][j] + 4 * Q[i + 1][j] - Q[i + 2][j]) * t2 + (3 * Q[i][j] - Q[i - 1][j] - 3 * Q[i + 1][j] + Q[i + 2][j]) * t3))); } pts.push(P[P.length - 1]); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const len = L[L.length - 1]; return { len, at: t => { const d = t * len; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); return [mix(pts[i - 1][0], pts[i][0], k), mix(pts[i - 1][1], pts[i][1], k)]; } }; }
  const list = [{ kind: 'watch' }, { kind: 'sky' }, { kind: 'portrait' }, ...stops];
  function go(i, quick = false) {
    if (entering) { entering = null; inside = true; facing(false); swing(0); if (pos.z > A - .6) pos.z = A - .6; }
    if (!inside) { inside = true; facing(false); swing(0); }
    roaming = leveling = false; at = (i + list.length) % list.length; const s = list[at], to = stand(s); view.yaw += look.yaw; view.pitch += look.pitch; look.yaw = look.pitch = vel.f = vel.yaw = vel.pitch = 0; here = null; onStop && onStop(s, at, false);
    if (reduced || quick) { moving = null; pos.set(to.x, to.y, to.z); view.yaw = to.yaw; view.pitch = to.pitch; snap = true; arrive(s); veil = 1; return; }
    const c = curve(route(pos, to, s)), near = c.len < B * 1.7 && abs(turnTo(view.yaw, to.yaw) - view.yaw) < .5; moving = { s, to, c, near, t: 0, d: near ? clamp(1.1 + c.len * .32, 1.2, 3) : clamp(1.4 + c.len / 3.6, 2.4, 9), y0: view.yaw, p0: view.pitch }; wake();
  }
  function arrive(s) { moving = null; here = s; wait = s.kind === 'piece' ? 5.2 : s.kind === 'sky' ? 9 : 4.6; onStop && onStop(s, list.indexOf(s), true); wake(); }

  // ——— the way in
  let entering = null;
  function enter() { if (inside) return; if (reduced) { inside = true; facing(false); swing(0); go(0); return; } entering = { t: 0 }; wake(); }
  function walkIn(dt) {
    // heavy carved doors (owner, 28 Dec 2026: "slowly, like a real door"): a breath of stillness, then the leaves gather way from rest and
    // settle open over five and a half seconds; the guest stands and watches, steps in at 3.2 s, and crosses the threshold (61% of the walk,
    // near 6.4 s) only after the leaves are fully open at 6.2 s
    entering.t += dt; const t = entering.t, to = stand(list[0]); swing(smooth(step(.6, 6.2, t))); const k = step(3.2, 8.8, t), u = step(5.8, 7.9, t) * (1 - step(8.8, 11.8, t)); pos.set(0, EYE, mix(DOORZ + 5, to.z, k)); view.yaw = 0; view.pitch = mix(.07, to.pitch, step(5.6, 9.2, t)) + u * .34;
    if (!inside && pos.z < A - .4) { inside = true; } if (inside && t > 9.0 && ajar === 1) { facing(false); swing(0); } if (t > 11.9) { entering = null; at = 0; arrive(list[0]); }
  }

  // ——— the hand
  const pts = new Map(); let pinch = 0, travel = 0, downAt = 0, lx = 0, ly = 0;
  const free = () => { roaming = true; if (moving) { moving = null; } if (playing) { playing = false; onStop && onStop(here, at, !!here, true); } };
  const handlers = new AbortController(), listen = (type, fn, options = {}) => el.addEventListener(type, fn, { ...options, signal: handlers.signal });
  listen('pointerdown', e => { if (entering) return; try { el.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); travel = 0; downAt = performance.now(); lx = e.clientX; ly = e.clientY; pinch = 0; vel.yaw = vel.pitch = 0; });
  listen('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { const dx = e.clientX - lx, dy = e.clientY - ly; travel += abs(dx) + abs(dy); lx = e.clientX; ly = e.clientY; if (travel > 8) { free(); const k = camera.fov * PI / 180 / h * 1.25; look.yaw += dx * k; look.pitch += dy * k; vel.yaw = mix(vel.yaw, dx * k * 60, .4); vel.pitch = mix(vel.pitch, dy * k * 60, .4); settle(); } }
    else { const [a, b] = [...pts.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { free(); walk((d - pinch) * .02); } pinch = d; travel = 99; } wake(); });
  const up = e => { if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && travel < 9 && performance.now() - downAt < 500) tap(e.clientX, e.clientY); wake(); }; listen('pointerup', up); listen('pointercancel', up);
  listen('wheel', e => { e.preventDefault(); if (entering || !inside) return; free(); vel.f = clamp(vel.f - e.deltaY * (e.deltaMode ? .1 : .0045), -5, 5); wake(); }, { passive: false });
  const settle = () => { look.pitch = clamp(view.pitch + look.pitch, -.75, 1.25) - view.pitch; };
  function walk(d) {                    // forwards along the gaze, kept off the walls and the dais
    const y = view.yaw + look.yaw, x = pos.x - sin(y) * d, z = pos.z - cos(y) * d, r = hypot(x, z); let ok = [x, z];
    if (r < 2.7) ok = [x / r * 2.7, z / r * 2.7]; else if (r > 6.5) { let best = null; for (const g of wings) { const u = x * cos(g.a) - z * sin(g.a), v = x * sin(g.a) + z * cos(g.a); if (v < 0 && abs(u) < 3.2 && v > start - g.len) { best = world(g, clamp(u, -2.1, 2.1), clamp(v, start - g.len + .9, 0)); break; } } const pv = place(pos).room; ok = best || (pv ? [pos.x, pos.z] : [x / r * 6.5, z / r * 6.5]); }
    if (hypot(...ok) !== hypot(pos.x, pos.z)) { pos.x = ok[0]; pos.z = ok[1]; if (here && here.kind !== 'piece') { here = null; onStop && onStop(null, at, false); } }
  }
  function framing() {                 // the lens and lift that draw the piece whole above its card
    const s = here && here.kind === 'piece' && !moving && !entering ? here : null; let f = FOV, o = 0;
    if (s && card > 0) { const top = 76, room = max(140, h - card - top), px = min(room * .92, w * .9), d = hypot(...away(s)); f = clamp(2 * Math.atan(PIC * h / (2 * d * px)) * 180 / PI, FOV * .55, FOV * 1.65);
      const a = Math.atan2(PICY - pos.y, d) - (view.pitch + look.pitch), cy = -Math.tan(a) / Math.tan(f * PI / 360) * h / 2, want = top + room / 2 - h / 2; o = cy - want; }
    else if (s) f = FOV * .84;
    return [f, o, s];
  }
  function lens(changed = true) { if (!changed) return; if (abs(offY) > .5) camera.setViewOffset(w, h, 0, offY, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  function standing() {
    const y = view.yaw + look.yaw; let best = null, bd = 9;
    for (const s of stops) { if (!s.wing.g[0].visible) continue; const [dx, dz] = away(s), d = hypot(dx, dz); if (d > 4.4) continue; const off = abs(turnTo(y, atan2(-dx, -dz)) - y); if (off < .5 && d < bd) { bd = d; best = s; } }
    if (best && best !== here) { here = best; at = list.indexOf(best); onStop && onStop(best, at, true); }
    else if (!best && here && here.kind === 'piece') { const [dx, dz] = away(here), d = hypot(dx, dz), off = abs(turnTo(y, atan2(-dx, -dz)) - y); if (d > 5.2 || off > .95) { here = null; onStop && onStop(null, at, false); } }
  }
  const v = new THREE.Vector3(), screen = (x, y, z) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  function boxOf(s) { const [x, z] = world(s.wing, s.s * PICX, s.z), [tx, tz] = world(s.wing, 0, 1), o = world(s.wing, 0, 0), dx = tx - o[0], dz = tz - o[1], c = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = screen(x + dx * a * PIC / 2, PICY + b * PIC / 2, z + dz * a * PIC / 2); if (!p) return null; c.push(p); } const X = c.map(p => p[0]), Y = c.map(p => p[1]); return [min(...X), min(...Y), max(...X), max(...Y)]; }
  function tap(cx, cy) { if (!inside) return; const r = el.getBoundingClientRect(), x = cx - r.left, y = cy - r.top; let best = null, d = 1e9;
    for (const s of stops) { if (!s.wing.g[0].visible) continue; const b = boxOf(s); if (b && x > b[0] - 8 && x < b[2] + 8 && y > b[1] - 8 && y < b[3] + 8) { const k = hypot(...away(s)); if (k < d) { d = k; best = s; } } }
    if (best) { if (here === best) onTap && onTap(best); else { playing = false; go(list.indexOf(best)); } return; }
    const c = screen(0, HANG, 0); if (c && hypot(pos.x, pos.z) < A && hypot(c[0] - x, c[1] - y) < h * .22) { if (here && here.kind === 'watch') onTap && onTap(here); else { playing = false; go(0); } } }

  // ——— every frame
  const cap = PHONE ? 2.4e6 : 5.2e6; let ratio = 1, slow = 0, raf = 0, last = 0, dead = false, lastPics = 0;
  function resize() { const r = stage.getBoundingClientRect(); if (!r.width) return; w = r.width; h = r.height; tall = w < h; camera.aspect = w / h; FOV = tall ? 62 : 50; if (!zk) camera.fov = FOV; if (abs(offY) > .5) camera.setViewOffset(w, h, 0, offY, w, h); camera.updateProjectionMatrix(); ratio = min(devicePixelRatio || 1, PHONE ? 2.2 : 2, Math.sqrt(cap / (w * h))); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); if (here && !moving) { const t = stand(here); pos.set(t.x, t.y, t.z); view.yaw = t.yaw; view.pitch = t.pitch; } if (raf) draw(); wake(); }
  function see() { // only the rooms that can be seen are drawn
    const p = place(pos), y = view.yaw + look.yaw; for (const g of wings) { const open = abs(turnTo(0, g.a - y)) < 1.25 + (tall ? 0 : .25); const on = p.room ? p.room === g : inside || ajar > 0 ? open : false; g.g[0].visible = g.g[1].visible = on; }
    hang.visible = beam.visible = !p.room || cos(y - p.room.a) < .3; real.children[0].visible = true;
  }
  function draw() {
    camera.rotation.set(view.pitch + look.pitch, view.yaw + look.yaw, 0, 'YXZ'); camera.position.copy(pos); see(); beam.rotation.y = atan2(pos.x, pos.z); renderer.render(scene, camera);
  }
  function frame(now) {
    raf = 0; if (dead) return; const gap = now - last, dt = min(.05, gap / 1000); last = now; clock += dt;
    if (entering) walkIn(min(.25, gap / 1000)); /* on a slow device the doors skip frames, never time */ else if (moving) {
      const m = moving; m.t = min(1, m.t + dt / m.d); const k = m.near ? smooth(m.t) : m.t * m.t * m.t * (m.t * (m.t * 6 - 15) + 10), [x, z] = m.c.at(k); const [ax, az] = m.c.at(min(1, k + .06)); pos.x = x; pos.z = z; pos.y = EYE + (m.near ? 0 : sin(m.t * m.c.len * 4.1) * .006 * sin(m.t * PI));
      if (m.near) { view.yaw = mix(m.y0, turnTo(m.y0, m.to.yaw), k); } else { if (hypot(ax - x, az - z) > .02) m.dir = atan2(-(ax - x), -(az - z)); const a = turnTo(m.y0, m.dir ?? m.y0), one = mix(m.y0, a, step(0, .3, m.t)); view.yaw = mix(one, turnTo(one, m.to.yaw), step(.5, .97, m.t)); } view.pitch = mix(m.p0, m.to.pitch, m.near ? k : step(.45, 1, m.t)) * 1; if (m.t === 1) arrive(m.s);
    } else {
      if (!pts.size) { look.yaw += vel.yaw * dt; look.pitch += vel.pitch * dt; vel.yaw *= Math.exp(-dt * 4); vel.pitch *= Math.exp(-dt * 4); settle(); }
      if (abs(vel.f) > .01) { walk(vel.f * dt); vel.f *= Math.exp(-dt * 2.6); if (!pts.size) leveling = true; }   // a person walking looks ahead, not at the dome
      if (leveling && !pts.size) { const tot = view.pitch + look.pitch, d = .05 - tot; look.pitch += d * (1 - Math.exp(-dt * 2.4)); if (abs(d) < .01 && abs(vel.f) < .01) leveling = false; }
      if (roaming && inside && !playing && now - lastNear > 180) { lastNear = now; standing(); }
      if (playing && here && !pts.size && !document.documentElement.dataset.reading) {   // the tour waits for the spoken guide to finish
        wait -= dt; if (wait < 0) { go(at + 1); } }
    }
    // before a piece the picture is drawn whole in the room above its card, never under it: the camera narrows or widens until it fits there, and the view is lifted to its middle
    { const [f, o, s] = framing(), k = 1 - Math.exp(-dt * (s ? 4 : 3)), f0 = camera.fov, o0 = offY; camera.fov += (f - camera.fov) * k; offY += (o - offY) * k; zk = s ? 1 : 0; lens(abs(camera.fov - f0) > 1e-3 || abs(offY - o0) > .05);
      if (framed && s && abs(camera.fov - f) < .08 && abs(offY - o) < .6) { const done = framed; framed = null; done(); } }
    if (watch) { if (!reduced) { watch.run && watch.run(clock); hang.rotation.y = .5 * sin(clock * .16); hang.position.y = HANG + .03 * sin(clock * .5); } const t = Date.now(); watch.time && watch.time(ajman(t), t); if (watch.shade && watch.shade.next(4)) watch.shade = null; }
    dust.t.value = clock; if (!reduced) { sky.t.value = clock; if (here && here.kind === 'sky') sky.drawn.value = min(1.2, sky.drawn.value + dt / 4); } if (now - lastPics > 250) { lastPics = now; pictures(); } for (const s of stops) if (s.on != null && s.on < 1) { s.on = min(1, s.on + dt * 1.6); s.m.color.copy(dim).lerp(lit, smooth(s.on)); }
    // a slower device gets fewer pixels, never a missed step; the size changes before the drawing, for changing it wipes the picture
    if (gap > 42 && gap < 400) slow++; else slow = max(0, slow - .5); if (slow > 24 && ratio > 1) { ratio = max(1, ratio * .82); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); slow = 0; }
    draw();
    wake();
  }
  function wake() { if (!raf && !dead && !document.hidden) { if (!last) last = performance.now(); raf = requestAnimationFrame(frame); } }
  const back = () => { last = performance.now(); wake(); }; document.addEventListener('visibilitychange', back); const ro = new ResizeObserver(resize); ro.observe(stage); resize(); hangWatch(); draw(); onLoad && onLoad(1); wake();
  return {
    enter, go, renderer, camera, pos, view, list, next: () => go(at + 1), prev: () => go(max(0, at - 1)), get at() { return at; }, get here() { return here; }, get inside() { return inside; }, get moving() { return !!moving || !!entering; }, get playing() { return playing; }, get picture() { if (here && here.kind === 'portrait') { const a = screen(-PORT[0], PORT[2] + PORT[1], start - .375), b = screen(PORT[0], PORT[2] - PORT[1], start - .375); return [a[0], a[1], b[0], b[1]]; } return here && here.kind === 'piece' ? boxOf(here) : null; },
    turn(d) { free(); look.yaw += d; wake(); }, room(px, then) { card = px; framed = then || null; if (snap || reduced) { snap = false; const [f, o] = framing(); camera.fov = f; offY = o; lens(); if (framed) { const done = framed; framed = null; done(); } } wake(); }, tilt(d) { free(); leveling = false; look.pitch += d; settle(); wake(); }, level() { free(); leveling = true; wake(); },
    play(on) { playing = on; if (on && !moving && !entering && inside) { if (here) wait = min(wait, .4); else go(max(0, at)); } wake(); }, walk(d) { free(); vel.f = clamp(vel.f + d, -5, 5); wake(); },
    // for the checks: how close the walk between two stops comes to the walls and to the dais, in metres (negative: through them)
    strays(i, j) { const a = stand(list[i]), b = stand(list[j]), c = curve(route(a, b, list[j])); let worst = 9; for (let k = 0; k <= 160; k++) { const [x, z] = c.at(k / 160), r = hypot(x, z); let room = r > 1.72 ? A - max(...wings.map(g => 0), ...[0, 1, 2, 3, 4, 5, 6, 7].map(q => abs(x * sin(q * PI / 4) + z * cos(q * PI / 4)))) : -1; if (r < A) room = min(room, r - 1.72); for (const g of wings) { const u = x * cos(g.a) - z * sin(g.a), v = x * sin(g.a) + z * cos(g.a); if (v < -5 && v > start - g.len) room = max(room, (v > start - .1 ? 2.62 : 3) - abs(u)); } if (list[j].kind === 'portrait' || list[i].kind === 'portrait') room = max(room, z < -5 && abs(x) < 1.6 ? .2 : -9); worst = min(worst, room); } return worst; },
    peek(x, y, z, yaw, pitch, door = null) { moving = entering = null; inside = door == null; if (door == null) facing(false); swing(door || 0); pos.set(x, y, z); view.yaw = yaw; view.pitch = pitch; look.yaw = look.pitch = 0; draw(); },
    close() { if (dead) return; dead = true; handlers.abort(); pts.clear(); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', back);
      watch?.shade?.dispose(); disposeGalleryObjects([scene]); environment?.dispose(); scene.environment = null; scene.clear(); watch = null;
      for (const s of stops) { s.tex?.dispose?.(); s.tex = null; } for (const t of [tBay, tDome, tEnd, tPort, tDoor, tHim, grain]) t.dispose();
      renderer.dispose(); renderer.forceContextLoss(); el.remove(); el.width = el.height = 1; }
  };
}
