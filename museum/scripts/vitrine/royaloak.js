// The Royal Oak, twice: the Extra-Thin “Jumbo” 15202 and the Flying Tourbillon 26530TI.
import { flanks, hole, THREE, TAU, sin, cos, PI, min, max, abs, hypot, atan2, V2, clamp, smooth, lerp, rnd, group, mesh, at3, polish, satin, matte, lume, blued, ruby, glass, gloss, ringOf, circ, plate, lathe, dome, cyl, loft, range, cbox, wristLoop, chain, pin, along, clasp, sheet, shapeOf, circlePts, bar, rounded, applied, around, handOf, pivot, disc, dialMat, guilloche, ticks, word, pt, sign, SANS, dateWheel, gear, jewel, screw, spiral, balanceWheel, numeral, pane, sunray, movement, pearled, chaikin, extrude, angleOf, shade } from './kit.js';

const CORNERS = Array.from({ length: 8 }, (_, i) => (i + .5) * TAU / 8);
// eight gently arched sides that meet at true corners
const octagon = F => (d = 0) => t => { const s = TAU / 8, u = ((t + s / 2) % s + s) % s - s / 2, r = (F - d) * (1 + .046 * (u / (s / 2)) ** 2); return [cos(t) * r, sin(t) * r]; };

function shell(k, F, metal) { // case, bezel, screws, crown, bracelet. k scales the 39 mm drawing
  const P = polish(metal), S = satin(metal), L = { bracelet: group(), back: group(), body: group(), bezel: group() };
  const wide = y => { const a = abs(y); return a < 7.4 ? 19.35 : lerp(19.35, 13.5, (a - 7.4) / 12.8); }, top = y => .3 - max(0, abs(y) - 13) ** 2 * .024, bot = y => -4.3 - max(0, abs(y) - 11) ** 2 * .008;
  const ys = [-20.2, ...range(-20, -7.4, 14), ...range(-6, 6, 6), ...range(7.4, 20, 14), 20.2], C = .62;
  L.body.add(flanks([...ys, ...[-1, 1].flatMap(q => [15.1, 14.9, 14.5].map(v => v * q))].sort((a, b) => a - b), { w: wide, top, bot, inner: hole(15.1), c: C, cb: .5, face: S, edge: P }), lathe([[15.1, -4.3], [15.1, .3]].reverse(), matte(0x2a2b2e, .5, .8)));
  // the gasket shows as a dark line under the bezel
  L.body.add(ringOf([[octagon(F - .35)(), .2], [octagon(F - .35)(), .66], [circ(15.1), .66]], matte(0x17181a, .7), { corners: CORNERS }));
  const o = octagon(F);
  L.bezel.add(ringOf([[o(.12), .62], [o(), .8], [o(), 1.25], [o(1.15), 2.12], [circ(15.55), 2.2], [circ(15.2), 2.05], [circ(15.05), .75]], [P, P, P, S, P, P], { corners: CORNERS, n: 256 }));
  for (let i = 0; i < 8; i++) {
    const a = CORNERS[i], r = F * .905, hex = q => Array.from({ length: 6 }, (_, j) => V2(cos(j / 6 * TAU) * q, sin(j / 6 * TAU) * q)), g = group();
    g.add(plate(hex(1.24), 2.0, .16, [matte(0x0c0d0e, .8), matte(0x0c0d0e, .8)], { bevel: 0 }), plate(hex(1.14), 1.9, .44, [S, P], { bevel: .13, segs: 2 }));
    const slot = mesh(new THREE.BoxGeometry(.24, 1.92, .05), matte(0x050506, .9)); slot.position.z = 2.35; g.add(slot);
    const bolt = cyl(.42, 5.2, P, 20); bolt.position.z = -.75; g.add(bolt);
    L.bezel.add(at3(g, cos(a) * r, sin(a) * r, 0, a + PI / 2 + PI / 2)); g.rotation.z = a;
  }
  // six-sided crown on its short tube
  const crown = group(plate(chaikin(Array.from({ length: 6 }, (_, j) => V2(cos((j + .5) / 6 * TAU) * 2.95, sin((j + .5) / 6 * TAU) * 2.95)), 0), .6, 3, [P, S], { bevel: .42, segs: 2 }), cyl(1.9, 1.4, P, 32), at3(lathe([[1.7, 0], [1.7, .12], [1.45, .2], [0, .2]], P, 40), 0, 0, 3.55));
  crown.rotation.y = PI / 2; crown.position.set(19.5, 0, -1.9); L.body.add(crown);
  // sapphire back in a screwed ring
  const oct2 = octagon(17.2);
  L.back.add(ringOf([[circ(14.4), -4.4], [circ(14.6), -5.1], [oct2(.4), -5.1], [oct2(), -4.8], [oct2(), -4.2]], [P, S, P, P], { corners: CORNERS }));
  for (let i = 0; i < 8; i++) { const a = CORNERS[i], s = screw(.8, .3, P); s.rotation.y = PI; s.position.set(cos(a) * 15.9, sin(a) * 15.9, -5.2); L.back.add(group(s)); }
  const win = mesh(new THREE.CircleGeometry(14.5, 96), glass()); win.rotation.y = PI; win.position.z = -4.95; L.back.add(win);
  // the integrated bracelet: broad links joined by two studs, thinning to the clasp
  const loop = wristLoop({ y: 20.1, z: -2.6, ry: 26.6, rz: 21.6 }), W = q => lerp(27, 15.5, Math.pow(q, .82));
  L.bracelet.add(chain(loop, 5.7, (i, n, q, p, side) => {
    const h = .5 / n, a = W(max(0, q - h)), b = W(q + h), g = cbox(side > 0 ? a : b, p - .22, 2.75, .42, S, P, S, 'y', side > 0 ? b : a), m = (a + b) / 2, w = m * .125, y = (side > 0 ? 1 : -1) * p / 2;
    if (i < n - 1) for (const s of [-1, 1]) { g.add(at3(cbox(w + .34, 4.5, 2.6, .05, matte(0x0b0c0d, .9), matte(0x0b0c0d, .9)), s * m * .25, y, .12)); g.add(at3(cbox(w, 4.3, 2.9, .3, S, P, P), s * m * .25, y, .2)); }
    g.add(pin(m / 2, y * .55, .1, .46, i > n - 4)); return g;
  }, { start: .05, clasp: 22 }));
  L.bracelet.add(clasp(loop, 15.6, 21.6, S, P));
  if (k !== 1) for (const l of Object.values(L)) l.scale.setScalar(k);
  return { L, P, S };
}
const tilt = (i, j) => { const h = sin(i * 127.1 + j * 311.7) * 43758.5453, g = sin(i * 269.5 + j * 183.3) * 24634.6345; return [(h - Math.floor(h) - .5) * .3, (g - Math.floor(g) - .5) * .3]; };
const crystal = (r, z) => pane(r + .05, z, .02);

export function buildRoyalOak() {
  const { L, P } = shell(1, 19.25, 'whiteGold'), W = polish('whiteGold'), dial = group(), R = 14.55;
  // Petite Tapisserie: small raised squares with engine-turned ground between them
  const Q = .8, g = guilloche(R, [228, 182, 132], (x, y) => {
    const r = hypot(x, y), lit = 1.13 - .0016 * r * r, e = smooth(clamp((13.4 - r) / .1, 0, 1)); if (!e) return [.5, .95 * lit]; const u = abs(((x / Q % 1) + 1) % 1 - .5) * 2, v = abs(((y / Q % 1) + 1) % 1 - .5) * 2, m = max(u, v), z = smooth(clamp((.75 - m) / .15, 0, 1));
    const [a, b] = tilt(Math.floor(x / Q), Math.floor(y / Q)), k = (((x / Q % 1) + 1) % 1 - .5) * a + (((y / Q % 1) + 1) % 1 - .5) * b; // no two squares stand quite level: each catches the lamp in its own moment
    return [lerp(.5, z * (.74 + k) + .06 * (1 - z) * (sin((x + y) * 34) + 1), e), lerp(.95, lerp(.66 + .09 * sin((x - y) * 34), 1.08 + .05 * sin(y * 46), z), e) * lit];
  }, c => { ticks(c, 60, 13.55, 14.2, .13, '#2a1a0c'); word(c, 'SWISS MADE', 0, 14.33, `500 .5px ${SANS}`, 'rgba(60,34,14,.85)'); }, 2.6);
  dial.add(disc(R, dialMat({ ...g, roughness: .3, metalness: .86, envMapIntensity: 1.12 }), .55));
  dial.add(lathe([[15.05, 1.7], [14.5, .57]], P));
  dial.add(at3(numeral('عجمان', 2.7, gloss(0x241a12, .22)), 0, 6.45, .6)); // the name is a piece of metal, set on the dial by hand
  const mark = (w, l) => applied(rounded(w, l), .42, W, rounded(w * .5, l - .5), lume(), .13);
  dial.add(at3(around(12, 10.85, i => i === 0 ? group(at3(mark(.68, 4.7), -.52, 0), at3(mark(.68, 4.7), .52, 0)) : mark(.7, 4.6), [3]), 0, 0, .55));
  const dw = dateWheel(2.35, 1.95, 600, '#241708', '#f0c78f'); dw.position.set(11.2, 0, .5 + .08); dial.add(dw, plate(bar(3, 2.6), .52, .24, [W, W], { bevel: .1, holes: [bar(2.35, 1.95)] }).translateX(11.2));
  const h = pivot(1.05, handOf(rounded(1.15, 8.6).map(p => V2(p.x, p.y + 3.7)), W, { inlay: rounded(.55, 7).map(p => V2(p.x, p.y + 4)), fill: lume() }), lathe([[1.1, 0], [1.1, .3], [.5, .36]], W, 40)), m = pivot(1.4, handOf(rounded(1.02, 12.9).map(p => V2(p.x, p.y + 5.85)), W, { inlay: rounded(.48, 11.2).map(p => V2(p.x, p.y + 6.2)), fill: lume() }), lathe([[.95, 0], [.95, .3], [.6, .42], [0, .42]], W, 40));
  const mv = movement(14.2, { rotor: 'gold', z: -1.55, beat: 2.75 });
  return { layers: { ...L, movement: mv.group, dial, hands: group(h, m), crystal: group(crystal(15.1, 2.3)) }, radius: 31, time(T) { h.rotation.z = angleOf.h(T.h, T.m, T.s); m.rotation.z = angleOf.m(T.m, T.s); return dw.userData.set(T.d); }, run: t => mv.tick(t), rotor: mv };
}

export function buildRoyalOakTourbillon() {
  const { L, P, S } = shell(41 / 39, 19.25, 'titanium'), W = polish('whiteGold'), St = polish('steel'), G = polish('gold'), k = 41 / 39, dial = group(), tour = group(), R = 15.4, AY = -8.15, AR = 6.15;
  // the tapisserie radiates from the tourbillon: rays from the cage, and cells that grow with their distance from it
  const N = 84, Q = Math.log(1 + TAU / N * 1.02), g = guilloche(R, [188, 138, 116], (x, y) => {
    const r = hypot(x, y - AY), e = smooth(clamp(min(15.1 - hypot(x, y), r - AR - .25) / .1, 0, 1)); if (!e) return [.5, .9];
    const u = abs(((atan2(y - AY, x) / TAU * N) % 1 + 1) % 1 - .5) * 2, v = abs(((Math.log(r / AR) / Q) % 1 + 1) % 1 - .5) * 2, m = max(u, v), z = smooth(clamp((.84 - m) / .15, 0, 1)), warm = 1 - r / 46;
    const fu = (((atan2(y - AY, x) / TAU * N) % 1) + 1) % 1 - .5, fv = (((Math.log(r / AR) / Q) % 1) + 1) % 1 - .5, [a, b] = tilt(Math.floor(atan2(y - AY, x) / TAU * N), Math.floor(Math.log(r / AR) / Q));
    return [lerp(.5, z * (.76 + fu * a * 1.2 + fv * b * 1.2), e), lerp(.9, lerp(.66, 1 + .1 * warm, z) * (.92 + .14 * warm), e)];
  }, c => { c.fillStyle = '#0a0a0c'; c.beginPath(); c.arc(0, -AY, AR, 0, TAU); c.fill(); word(c, 'SWISS MADE', 0, 15.05, `500 .5px ${SANS}`, 'rgba(70,34,20,.85)'); }, 2.4);
  const mat = dialMat({ ...g, roughness: .27, metalness: .88, envMapIntensity: 1.15, iridescence: .28, iridescenceIOR: 1.4 });
  dial.add(disc(R, mat, .5, [circlePts(AR, 120, 0, AY)]), lathe([[15.85, 1.75], [15.35, .52]], P));
  dial.add(at3(lathe([[AR + .28, .5], [AR + .24, .72], [AR + .02, .74], [AR, .5], [AR, -.4]], W, 120), 0, AY));
  dial.add(at3(numeral('عجمان', 2.5, W), 0, 5.15, .5));
  // applied Eastern Arabic numerals; six gives its place to the tourbillon
  const D = '٠١٢٣٤٥٦٧٨٩', ar = n => String(n).replace(/\d/g, d => D[d]);
  for (let i = 1; i <= 12; i++) { if (i === 6) continue; const low = i === 5 || i === 7, a = i / 12 * TAU + (i === 5 ? -.04 : i === 7 ? .04 : 0), r = low ? 12.9 : 12.1; dial.add(at3(numeral(ar(i), low ? 4.5 : i > 9 ? 5.2 : 5.5, [satin('whiteGold'), W], { depth: .26, bt: .13, bs: .1 }), sin(a) * r, cos(a) * r, .5)); }
  const h = pivot(1.1, handOf(rounded(1.1, 8.4).map(p => V2(p.x, p.y + 3.6)), W, { inlay: rounded(.5, 6.6).map(p => V2(p.x, p.y + 4)), fill: lume() }), lathe([[1.15, 0], [1.15, .3], [.5, .36]], W, 40)), m = pivot(1.45, handOf(rounded(.95, 13.5).map(p => V2(p.x, p.y + 6.15)), W, { inlay: rounded(.42, 11.6).map(p => V2(p.x, p.y + 6.6)), fill: lume() }), lathe([[.95, 0], [.95, .3], [.6, .42], [0, .42]], W, 40));
  // ——— the flying tourbillon: held from below only, so nothing crosses in front of it
  tour.position.set(0, AY, 0);
  tour.add(at3(mesh(new THREE.CircleGeometry(AR + .4, 72), matte(0x0b0c0e, .55, .6)), 0, 0, -3.3), lathe([[AR + .02, -3.3], [AR + .02, .4]].reverse(), matte(0x141518, .45, .7), 96));
  tour.add(at3(gear(5.7, 96, polish('rhodium'), { h: .3, tooth: .28, rim: .55, spokes: 3, hub: .9 }), 0, 0, -2.9));
  const cage = pivot(-1.1);
  cage.add(lathe([[5.45, -1.2], [5.45, -.92], [5.1, -.92], [5.1, -1.2]], St, 120), lathe([[5.45, .8], [5.45, 1], [5.2, 1.06], [5.02, 1], [5.02, .8]], St, 120));
  for (let i = 0; i < 3; i++) {
    const a = PI / 2 + i / 3 * TAU, arm = group();
    arm.add(plate(chaikin([V2(.6, -.34), V2(3.6, -.17), V2(4.6, -.22), V2(5.35, -.95), V2(5.55, -.6), V2(5.3, 0), V2(5.55, .6), V2(5.35, .95), V2(4.6, .22), V2(3.6, .17), V2(.6, .34)], 2), .95, .3, [satin('steel'), St], { bevel: .1, segs: 2, dir: 'x' }));
    arm.add(at3(screw(.42, .3, St), 4.95, .02, 1.34), at3(cyl(.2, 1.9, St, 14), 5.22, 0, 0), plate(chaikin([V2(.6, -.3), V2(5.3, -.2), V2(5.3, .2), V2(.6, .3)], 1), -1.18, .24, [S, St], { bevel: .06, dir: 'x' })); arm.rotation.z = a; cage.add(arm);
  }
  cage.add(lathe([[1.15, .85], [1.15, 1.3], [.95, 1.44], [.62, 1.44], [.55, 1.3]], St, 48), at3(dome([[.6, 0], [.5, .14], [.2, .2], [0, .2]], ruby(), 32), 0, 0, 1.28));
  const bal = pivot(.1, balanceWheel(3.7, G), cyl(.16, 1.9, St, 12)), hair = pivot(.42, spiral(.4, 2.15, 10, 0, blued(), .028)); cage.add(bal, hair);
  const esc = pivot(-.62, gear(1.35, 15, St, { h: .16, tooth: .42, rim: .18, spokes: 4 }), cyl(.13, 1, St, 10)); esc.position.set(-2.75, -2, -.62);
  const fork = pivot(-.5, plate([V2(-.16, -1.1), V2(.16, -1.1), V2(.2, .6), V2(.95, 1.05), V2(.85, 1.3), V2(0, .95), V2(-.85, 1.3), V2(-.95, 1.05), V2(-.2, .6)], 0, .18, [St, St], { bevel: .04 }), at3(cyl(.12, .5, ruby(), 10), .85, 1.12, .1), at3(cyl(.12, .5, ruby(), 10), -.85, 1.12, .1)); fork.position.set(-1.35, -1.05, -.5); fork.rotation.z = 2.2;
  cage.add(esc, fork, at3(jewel(.3), -2.75, -2, -.2)); tour.add(cage);
  const mv = movement(14.6, { rotor: 'gold', z: -3.68, beat: 3, flat: .46 }); 
  tour.userData.air = .45;
  const lays = { ...L, movement: mv.group, tourbillon: group(tour), dial, hands: group(h, m), crystal: group(crystal(15.9, 2.42)) };
  return { layers: lays, radius: 32.5, live: true, anchors: Object.fromEntries([['escape', -2.75, -2, -1.5], ['fork', -1.35, -1.05, -1.4], ['balance', 2.6, 2.6, -1], ['arm', 0, 4.95, .3]].map(([n, x, y, z]) => [n, () => { const a = cage.rotation.z; return [x * cos(a) - y * sin(a), AY + x * sin(a) + y * cos(a), z]; }])),
    time(T) { h.rotation.z = angleOf.h(T.h, T.m, T.s); m.rotation.z = angleOf.m(T.m, T.s); return false; },
    run(t) { const b = sin(t * TAU * 3), n = Math.floor(t * 6 + .25); cage.rotation.z = -(n + clamp(((t * 6 + .25) % 1) * 5, 0, 1)) / 360 * TAU; bal.rotation.z = 2.3 * b; hair.rotation.z = 1.1 * b; hair.scale.setScalar(1 + .05 * b); esc.rotation.z = -(n + clamp(((t * 6 + .25) % 1) * 5, 0, 1)) / 30 * TAU; fork.rotation.z = 2.2 + .13 * clamp(b * 6, -1, 1); mv.tick(t); }, rotor: mv };
}
