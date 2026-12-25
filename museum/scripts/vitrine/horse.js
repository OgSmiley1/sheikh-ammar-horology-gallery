// The minute repeater 5278/500G-001 "Horse", in white gold: the horse of the desert, sawn and chased, over a grained chestnut dial.
// The relief is sculpted by scripts/build_horse_relief.py; here it becomes metal. The slide in the left flank strikes Ajman's time.
import { THREE, MOBILE, TEX, TAU, sin, cos, PI, min, max, abs, hypot, atan2, V2, clamp, lerp, smooth, rnd, group, mesh, at3, polish, satin, matte, gloss, glass, ringOf, circ, plate, lathe, cyl, loft, range, wristLoop, sheet, flip, circlePts, bar, applied, around, handOf, pivot, disc, guilloche, dialMat, canvas, toTex, normalsFrom, face, word, SANS, pane, crownOf, movement, screw, jewel, angleOf, whiteMetal } from './kit.js';
import { leatherStrap } from './leather.js';

const FILES = ['/assets/models/horse-slopes.webp', '/assets/models/horse-height.webp'], BOX = 346 / 12.6, X0 = (682 - 902.5) / 12.6, Y0 = (665.5 - 545) / 12.6, TALL = .74, R = 17.5; // the square the relief was drawn in, in millimetres from the pivot
let relief = null;
export async function loadHorse() {
  if (relief) return; const read = async src => { const i = new Image(); i.src = src; await i.decode(); const c = canvas(i.width, i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
  const [slopes, height] = await Promise.all(FILES.map(read)); relief = { slopes, height };
}
// a reading of one tile, between its points
const reader = (I, tiles, k) => { const n = I.height, W = I.width, D = I.data; return (u, v) => { const x = clamp(u * n - .5, 0, n - 1.001), y = clamp(v * n - .5, 0, n - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, q = (j * W + i + k * n) * 4; return ((D[q] * (1 - a) + D[q + 4] * a) * (1 - b) + (D[q + W * 4] * (1 - a) + D[q + W * 4 + 4] * a) * b) / 255; }; };

function horse() {
  const { slopes, height } = relief, tall = reader(height, 3, 0), cut = reader(height, 3, 1), N = MOBILE ? 330 : 560, st = 1 / N, sd = (u, v) => (cut(u, v) - .5) * .7, at = new Int32Array((N + 1) * (N + 1)).fill(-1), pos = [], uv = [], idx = [], cell = (i, j) => i >= 0 && j >= 0 && i < N && j < N && on[j * N + i], on = new Uint8Array(N * N), val = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) val[j * (N + 1) + i] = sd(i * st, j * st);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; on[j * N + i] = max(val[k], val[k + 1], val[k + N + 1], val[k + N + 2]) > 0 ? 1 : 0; }
  // the points outside the metal are drawn back onto the saw's cut, so every edge is as clean as the drawing
  const put = (i, j) => { const k = j * (N + 1) + i; if (at[k] >= 0) return at[k]; let u = i * st, v = j * st; if (val[k] <= 0) for (let t = 0; t < 3; t++) { const d = sd(u, v), e = .0016, gx = (sd(u + e, v) - sd(u - e, v)) / (2 * e), gy = (sd(u, v + e) - sd(u, v - e)) / (2 * e), l = gx * gx + gy * gy; if (l < 1) break; const m = clamp(-d / l, -st, st); u += gx * m; v += gy * m; } pos.push(X0 + u * BOX, Y0 - v * BOX, tall(u, v) * 1.2 * TALL); uv.push(u, 1 - v); return at[k] = pos.length / 3 - 1; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (cell(i, j)) { const a = put(i, j), b = put(i + 1, j), c = put(i, j + 1), d = put(i + 1, j + 1); (i + j) & 1 ? idx.push(a, c, b, b, c, d) : idx.push(a, c, d, a, d, b); }
  const flat = new Float32Array(pos.length); for (let i = 2; i < flat.length; i += 3) flat[i] = 1; // the slopes come from the drawing, not from the net
  const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('normal', new THREE.BufferAttribute(flat, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); top.setIndex(idx);
  // the walls the saw left
  const wp = [], wn = [], wi = [], wall = (p, q) => { const a = at[p[1] * (N + 1) + p[0]] * 3, b = at[q[1] * (N + 1) + q[0]] * 3, x = pos[b + 1] - pos[a + 1], y = pos[a] - pos[b], l = hypot(x, y) || 1, n = wp.length / 3; wp.push(pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2], pos[a], pos[a + 1], -.03, pos[b], pos[b + 1], -.03); for (let k = 0; k < 4; k++) wn.push(x / l, y / l, 0); wi.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (cell(i, j)) { if (!cell(i, j - 1)) wall([i + 1, j], [i, j]); if (!cell(i, j + 1)) wall([i, j + 1], [i + 1, j + 1]); if (!cell(i - 1, j)) wall([i, j], [i, j + 1]); if (!cell(i + 1, j)) wall([i + 1, j + 1], [i + 1, j]); }
  const side = new THREE.BufferGeometry(); side.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); side.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3)); side.setIndex(wi);
  // what the burin cut, and what stays dark at the bottom of it
  const n = slopes.height, nc = canvas(n), ng = nc.getContext('2d'), O = ng.createImageData(n, n), A = Math.atan(3.2) * 2, tan = Float32Array.from({ length: 256 }, (_, i) => 1.2 * Math.tan((i / 255 - .5) * A) * TALL * .92);
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q += 4) { const s = (j * slopes.width + i) * 4, x = -tan[slopes.data[s]], y = tan[slopes.data[s + n * 4]], l = Math.sqrt(x * x + y * y + 1); O.data[q] = (x / l * .5 + .5) * 255; O.data[q + 1] = (y / l * .5 + .5) * 255; O.data[q + 2] = (1 / l * .5 + .5) * 255; O.data[q + 3] = 255; }
  ng.putImageData(O, 0, 0); const h2 = height.height, sc = canvas(h2), sg = sc.getContext('2d'), Q = sg.createImageData(h2, h2);
  for (let j = 0, q = 0; j < h2; j++) for (let i = 0; i < h2; i++, q += 4) { const k = clamp(height.data[(j * height.width + i + 2 * h2) * 4] / 255 * 1.06, 0, 1), t = k ** 1.9; Q.data[q] = 255 * lerp(.13, 1, t); Q.data[q + 1] = 255 * lerp(.115, .985, t); Q.data[q + 2] = 255 * lerp(.1, .955, t); Q.data[q + 3] = 255; }
  sg.putImageData(Q, 0, 0);
  const skin = whiteMetal('horse', () => ({ map: toTex(sc), normalMap: toTex(nc, { srgb: false }), roughness: .3, envMapIntensity: .9, userData: { even: true } }));
  return group(mesh(top, skin), mesh(side, whiteMetal('sawn', () => ({ roughness: .34, envMapIntensity: .7, userData: { even: true } }))));
}

// grains of enamel under a clear coat, chestnut in the middle and almost black at the edge; the horse leaves its own shade on it
function chestnut() {
  const S = TEX, k = 2 * R / S, col = canvas(S), hgt = canvas(S), C = col.getContext('2d', { willReadFrequently: true }), H = hgt.getContext('2d', { willReadFrequently: true }), I = C.createImageData(S, S), J = H.createImageData(S, S), cut = reader(relief.height, 3, 1), M = 197, cx = new Float32Array(M * M), cy = new Float32Array(M * M), ct = new Float32Array(M * M); for (let i = 0; i < M * M; i++) { cx[i] = rnd(); cy[i] = rnd(); ct[i] = rnd(); }
  const g = 1 / .118; // some eight grains to a millimetre
  for (let j = 0, q = 0; j < S; j++) for (let i = 0; i < S; i++, q += 4) {
    const x = (i + .5) * k - R, y = (j + .5) * k - R, r = hypot(x, y); if (r > R + .1) { I.data[q + 3] = J.data[q + 3] = 255; continue; }
    const u = (x + 40) * g, v = (y + 40) * g, iu = u | 0, iv = v | 0; let a = 9, b = 9, id = 0;
    for (let dv = -1; dv < 2; dv++) for (let du = -1; du < 2; du++) { const e = ((iv + dv) % M) * M + (iu + du) % M, dx = iu + du + cx[e] - u, dy = iv + dv + cy[e] - v, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = e; } else if (d < b) b = d; }
    const bead = clamp((Math.sqrt(b) - Math.sqrt(a)) * 1.6, 0, 1), hi = smooth(bead) * (.45 + .55 * ct[id]), spark = ct[id] > .95 ? 1.62 : ct[id] > .8 ? 1.2 : ct[id] < .3 ? .66 : 1, rim = smooth(clamp((r - 7) / 11.5, 0, 1));
    const hu = (x - X0) / BOX, hv = (y + Y0) / BOX, d = hu > 0 && hv > 0 && hu < 1 && hv < 1 ? (.5 - cut(hu, hv)) * .7 : 1, shade = d < 0 ? .3 : 1 - .62 * Math.exp(-d * 6.5), l = (.4 + .72 * hi) * spark * shade;
    I.data[q] = lerp(128, 36, rim) * l; I.data[q + 1] = lerp(70, 20, rim) * l; I.data[q + 2] = lerp(48, 16, rim) * l; J.data[q] = J.data[q + 1] = J.data[q + 2] = hi * 255; I.data[q + 3] = J.data[q + 3] = 255;
  }
  C.putImageData(I, 0, 0); H.putImageData(J, 0, 0); C.setTransform(1 / k, 0, 0, 1 / k, S / 2, S / 2); word(C, 'عجمان', 0, -10.1, '400 2.5px Amiri,serif', '#efe9df'); word(C, 'SWISS MADE', 0, 16.85, `500 .5px ${SANS}`, '#d8cfc4');
  return dialMat({ map: toTex(col), normalMap: normalsFrom(hgt, 1.5), roughness: .42, metalness: .42, clearcoat: .3, clearcoatRoughness: .28, envMapIntensity: .92 });
}

// the bezel is engraved as a braided mane: three hairs to a lock, over and under, all the way round
function braid() {
  const W = 256, Hh = 128, c = canvas(W, Hh), s = canvas(W, Hh), g = c.getContext('2d'), q = s.getContext('2d'), I = g.createImageData(W, Hh), J = q.createImageData(W, Hh);
  for (let j = 0, n = 0; j < Hh; j++) for (let i = 0; i < W; i++, n += 4) { const v = j / Hh, up = v < .5, w = abs(v - .5) * 2, t = i / W * 2 + (up ? 0 : .5) + w * .62, f = (t % 1 + 1) % 1, dome = Math.sqrt(max(0, 1 - (2 * f - 1) ** 2)) * (1 - w ** 5), hair = .5 + .5 * cos(f * 3 * TAU), edge = smooth(clamp((1 - w) * 7, 0, 1)), z = (dome * .82 + hair * .1 * dome) * edge; I.data[n] = I.data[n + 1] = I.data[n + 2] = z * 255; const d = 255 * lerp(.42, 1, clamp(z * 1.5, 0, 1)); J.data[n] = d; J.data[n + 1] = d * .985; J.data[n + 2] = d * .96; I.data[n + 3] = J.data[n + 3] = 255; }
  g.putImageData(I, 0, 0); q.putImageData(J, 0, 0); return { map: toTex(s, { repeat: [1, 1] }), normalMap: normalsFrom(c, 2.6, { repeat: [1, 1] }), roughness: .24 };
}

export function buildHorse() {
  const W = polish('whiteGold'), S = satin('whiteGold'), K = matte(0x0c0a09, .85), body = group(), bezel = group();
  // a round case, its flank hollowed a little so that the light runs along it in one line
  const flank = sheet(range(0, 1, 14).map(t => { const r = 19.85 - .28 * sin(PI * t), z = lerp(-5, .15, t); return range(0, 240, 240).map(i => [cos(i / 240 * TAU) * r, sin(i / 240 * TAU) * r, z]); })); if (flank.attributes.normal.getX(0) < 0) flip(flank); { const a = flank.attributes.normal, n = 241; for (let j = 0; j < 15; j++) a.setXYZ(j * n + 240, a.getX(j * n), a.getY(j * n), a.getZ(j * n)); }
  body.add(mesh(flank, W), lathe([[19.85, .15], [19.98, .28], [19.98, .52], [19.8, .68], [17.6, .68]], W, 240), lathe([[18.9, -5.65], [19.6, -5.35], [19.85, -5]], W, 200), lathe([[17.5, .6], [17.5, -5.2]], matte(0x2a2b2e, .5, .8)));
  // four straight lugs, bright on top and brushed on their flanks, falling towards the wrist
  const ys = [...range(13.6, 22.2, 14), 22.75, 23], fall = y => .1 - max(0, y - 14) ** 1.75 * .098, lug = m => loft(ys, y => { const e = y > 22.5 ? .22 : 0, a = 10.45 + e * .4, b = lerp(13.75, 12.85, smooth(clamp((y - 13.6) / 8, 0, 1))) - e, t = fall(y) - e, u = lerp(-4.7, -6.5, (y - 13.6) / 9.4) + e; return [[a, u], [b - .3, u], [b, u + .3], [b, t - .42], [b - .12, t - .2], [b - .42, t], [(a + b) / 2, t + .13], [a + .22, t], [a, t - .22], [a, u]]; }, [[0, 1, S], [1, 2, W], [2, 3, S], [3, 5, W], [5, 7, W], [7, 8, W], [8, 9, S]], { caps: W, mirror: m });
  for (const z of [0, PI]) for (const m of [false, true]) body.add(at3(lug(m), 0, 0, 0, z)); for (const s of [-1, 1]) for (const x of [-1, 1]) { const o = group(screw(.6, .24, W)); o.rotation.y = x * PI / 2; o.position.set(x * 12.9, s * 21, -4.1); body.add(o); }
  // the crown, and the slide that wakes the gongs: it runs in a bed cut into the left flank
  const crown = crownOf(2.95, 2.7, 24, W, group(cyl(2.4, .16, W, 48), at3(lathe([[2.4, .08], [1.6, .2], [0, .26]], W, 48), 0, 0, 0))); crown.position.set(20.1, 0, -2.4); const neck = cyl(1.7, 1.4, W, 32); neck.rotation.y = PI / 2; neck.position.set(19.9, 0, -2.4); body.add(crown, neck);
  const arc = (r0, r1, a, c = PI) => [...range(c - a, c + a, 28).map(t => V2(cos(t) * r1, sin(t) * r1)), ...range(c + a, c - a, 28).map(t => V2(cos(t) * r0, sin(t) * r0))];
  body.add(plate(arc(19, 19.92, .5), -3.8, 2.9, [K, K], { bevel: 0 }), plate(arc(19.3, 20.12, .52), -3.98, .22, [W, W], { bevel: .06 }), plate(arc(19.3, 20.12, .52), -.98, .22, [W, W], { bevel: .06 }));
  const slide = pivot(0, plate(arc(19.2, 20.62, .335), -3.68, 2.62, [W, W], { bevel: .24, segs: 3 }), plate(arc(20.3, 21.25, .05, PI - .27), -3.5, 2.3, [W, W], { bevel: .2, segs: 3 })); body.add(slide);
  // bezel: a bright step, the engraved braid, a bright ring that leads the eye down to the dial
  const n = 480, ring = sheet(range(0, 1, 5).map(t => range(0, n, n).map(i => { const r = lerp(19.42, 18.32, t), a = i / n * TAU; return [cos(a) * r, sin(a) * r, 1.42 + .62 * t + .1 * sin(PI * t)]; }))), uv = []; for (let j = 0; j <= 5; j++) for (let i = 0; i <= n; i++) uv.push(i / n * 74, j / 5); if (ring.attributes.normal.getZ(0) < 0) flip(ring); ring.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  bezel.add(lathe([[19.72, .7], [19.9, .86], [19.9, 1.2], [19.72, 1.4], [19.5, 1.44], [19.42, 1.36]], W, 240), mesh(ring, whiteMetal('braid', braid)), lathe([[18.32, 1.98], [18.24, 2.1], [18.05, 2.24], [17.8, 2.27], [17.62, 2.16], [17.52, 1.9], [17.5, .02]], W, 240));
  // the dial, its bare white-gold batons, and the horse
  const dial = group(disc(R + .3, chestnut(), 0), around(12, 14.75, i => { const l = i ? i % 3 ? 2.75 : 3 : 3.2; return applied(bar(.56, l), .42, W, null, null, .13); }, [7, 8]), at3(horse(), 0, 0, 0)); { const o = dial.children[0].geometry, p = o.attributes.position, t = o.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / (2 * R) + .5, p.getY(i) / (2 * R) + .5); }
  // lances of white gold, filled with chestnut lacquer
  const brown = gloss(0x6e2a14, .1), lance = (l, w, tail) => { const q = [[.34, 0], [.42, .7], [w * .82, l * .2], [w, l * .32], [w * .86, l * .55], [w * .42, l * .82], [.05, l]], f = k => [...q.map(([x, y]) => V2(x * k(y), y)), ...q.slice(0, -1).reverse().map(([x, y]) => V2(-x * k(y), y))], inner = [[w * .4, l * .19], [w * .6, l * .32], [w * .48, l * .55], [w * .16, l * .8]]; return handOf(f(() => 1), W, { h: .26, bevel: .1, inlay: [...inner.map(([x, y]) => V2(x, y)), ...inner.slice().reverse().map(([x, y]) => V2(-x, y))], fill: brown }); };
  const boss = (r, h, pin) => { const o = group(lathe([[r, 0], [r, h], [r - .07, h + .07]], W, 48), lathe([[r - .07, h + .07], [pin ? .34 : 0, h + .07]], S, 48)); if (pin) o.add(lathe([[.34, h + .07], [.34, h - .04], [.27, h - .04]], K, 28), lathe([[.27, h - .04], [.27, h + .13], [.2, h + .19], [0, h + .21]], W, 28)); return o; }, h = pivot(1.02, lance(10.1, .92), boss(1.16, .24)), m = pivot(1.38, lance(16.3, .86), boss(1.12, .26, true));
  // the movement, wound by a small gold rotor sunk into its plate; two gongs that go round it almost twice, two hammers
  const mv = movement(13.6, { rotor: null, z: -2.2, beat: 3 }), G = polish('gold'), P = polish(), back = group(); back.rotation.y = PI; back.position.z = -2.2; const mov = group(mv.group, back);
  const gong = (r, z, a) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(range(0, 1, 150).map(t => { const q = a + t * TAU * 1.72; return new THREE.Vector3(cos(q) * (r - t * .42), sin(q) * (r - t * .42), z + t * .32); })), 420, .17, 9, false), polish('ruthenium'));
  back.add(lathe([[17.4, 1.2], [17.4, 2.9], [16.9, 3.1]], W, 160), lathe([[16.9, 2], [13.7, 2]], S, 160), gong(15.62, 2.7, -1.9), gong(14.86, 2.7, -2.05), at3(plate(bar(2.9, 2.1), 2.1, 1.3, [S, W], { bevel: .2, segs: 2 }), -4.9, -14.35, 0, -.33), at3(screw(.55, .26, P), -5.6, -14.12, 3.45), at3(screw(.55, .26, P), -4.2, -14.6, 3.45));
  const hammer = (a, r) => { const o = pivot(0, plate([V2(-.75, -.6), V2(.75, -.6), V2(1.15, 1.6), V2(1.5, 3.4), V2(1.2, 4.5), V2(-1.2, 4.5), V2(-1.5, 3.4), V2(-1.15, 1.6)], 0, .9, [S, W], { bevel: .24, segs: 3 }), at3(group(cyl(.62, .3, G, 28), at3(screw(.4, .22, P), 0, 0, .2)), 0, 0, .85)); const q = group(o); q.position.set(cos(a) * r, sin(a) * r, 2.45); q.rotation.z = a - PI / 2 + .1; back.add(q); return o; }, low = hammer(-.74, 10.2), high = hammer(-.3, 10.2);
  const seat = [-5.7, 6], ray = guilloche(4.6, [214, 172, 98], (x, y) => { const a = atan2(y, x) / TAU * 90, r = hypot(x, y), u = ((a + .9 * sin(r * 1.1)) % 1 + 1) % 1, k = 1 - abs(2 * u - 1); return [k, .8 + .24 * k]; }, null, 1.6, 512), rot = pivot(2.1, disc(3.5, whiteMetal('ray', () => ({ ...ray, color: 0xffffff, roughness: .26 })), .42), lathe([[3.4, .1], [3.4, .55], [3.5, .62], [3.62, .55], [3.62, .1]], G, 90)); { const pie = (r0, r1) => [...range(PI, TAU, 48).map(t => V2(cos(t) * r1, sin(t) * r1)), ...range(TAU, PI, 48).map(t => V2(cos(t) * r0, sin(t) * r0))]; rot.add(plate(pie(3.55, 4.6), .05, .85, [satin('gold'), G], { bevel: .12, segs: 2 }), at3(group(cyl(.95, .3, G, 36), at3(screw(.55, .2, P), 0, 0, .22)), 0, 0, .5)); } rot.position.set(seat[0], seat[1], 2.1);
  back.add(at3(group(lathe([[5.7, 1.4], [5.7, 2.3], [5.5, 2.5], [5, 2.5], [4.85, 2.3], [4.85, 1.4]], W, 100), at3(mesh(new THREE.CircleGeometry(4.9, 64), K), 0, 0, 1.75)), seat[0], seat[1]), rot);
  const lid = group(ringOf([[circ(15.9), -5.7], [circ(16.2), -6.25], [circ(18.1), -6.25], [circ(18.9), -5.9], [circ(18.9), -5.2]], [W, S, W, W], { n: 240, dirs: ['y', 'r'] })), win = mesh(new THREE.CircleGeometry(16, 96), glass()); win.rotation.y = PI; win.position.z = -6.1; lid.add(win); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, o = group(screw(.62, .2, W)); o.rotation.y = PI; o.position.set(cos(a) * 17.2, sin(a) * 17.2, -6.28); lid.add(o); }
  const loop = wristLoop({ y: 20.4, z: -3.4, ry: 27.3, rz: 21.8 }), strap = leatherStrap(loop, { w0: 20.3, w1: 16.4, t: 3.6, lug: 20.35, z0: -3.1, skin: 'calf', rgb: [118, 58, 36], edge: 0x2f160c, thread: 0xe9e2d2, lining: 0x8a5c3c, metal: 'whiteGold' });
  // the strike: a list of blows, each with its moment and its gong; the slide is drawn, then creeps home as the train runs down
  const Z = { list: null, t: 0, end: 0, lo: 0, hi: 0, s: 0 };
  return { layers: { back: lid, bracelet: strap, body, movement: mov, dial, hands: group(h, m), bezel, crystal: group(pane(17.56, 2.1, .55, .3)) }, radius: 32, beat: 1, press: { strike: [-20.9, 0, -2.4] },
    time(T) { h.rotation.z = angleOf.h(T.h, T.m, T.s); m.rotation.z = angleOf.m(T.m, T.s); return false; }, run: t => { mv.tick(t); rot.rotation.z = .4 * sin(t * .5) + .8; }, rotor: null,
    do(n, v) { if (n === 'strike' && Array.isArray(v)) Object.assign(Z, { list: v, t: 0, end: max(...v.map(b => b.at)) + .5, k: 0 }); else if (n === 'strike' || n === 'hush') Z.list = null; return { on: !!Z.list, t: Z.t }; },
    act(dt, real) {
      let live = false; if (Z.list) { Z.t += real; while (Z.k < Z.list.length && Z.list[Z.k].at <= Z.t) Z[Z.list[Z.k++].gong] = 1; if (Z.t > Z.end) Z.list = null; live = true; }
      const goal = Z.list ? Z.t < .15 ? 1 : max(0, 1 - Z.t / Z.end) : 0; if (abs(goal - Z.s) > 1e-3) { Z.s += (goal - Z.s) * (1 - Math.exp(-dt * 16)); live = true; } else Z.s = goal; slide.rotation.z = -.15 * Z.s;
      for (const [k, o, s] of [['lo', low, 1], ['hi', high, 1]]) { if (Z[k] > 0) { Z[k] = max(0, Z[k] - dt * 5.5); live = true; } o.rotation.z = s * (Z[k] > .72 ? (1 - Z[k]) / .28 * -.2 : -.2 * smooth(Z[k] / .72)); } return live;
    },
    anchors: { hammers: () => [-10.2, -5.6, -5.2], gongs: () => [-11.5, 10.2, -4.9], rotor: () => [5.7, 6, -5.2] },
    reset() { Object.assign(Z, { list: null, t: 0, lo: 0, hi: 0, s: 0 }); slide.rotation.z = low.rotation.z = high.rotation.z = 0; } };
}
