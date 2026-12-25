// A leather strap made the way a strap maker makes one: two pieces cut to the curve of the case, padded,
// lined, stitched by hand, their edges painted, closed by a pin buckle with two keepers.
import { THREE, TAU, PI, sin, cos, abs, min, max, V2, clamp, lerp, smooth, rnd, group, mesh, at3, polish, satin, matte, canvas, toTex, normalsFrom, sheet, flip, along, cyl, cbox, plate, rounded, extrude, shapeOf } from './kit.js';

// alligator: wide square scales down the middle, small ones at the sides; every groove is its own
function hide([r, g, b]) {
  const W = 640, H = 1280, c = canvas(W, H), q = canvas(W, H), C = c.getContext('2d'), Q = q.getContext('2d'), I = C.createImageData(W, H), J = Q.createImageData(W, H);
  const N = 64, grid = Float32Array.from({ length: N * N }, rnd), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), at = (a, b) => grid[((b % N + N) % N) * N + (a % N + N) % N]; return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };
  const rows = 10, cols = [0, .075, .165, .275, .505, .735, .84, .925, 1], sub = [3, 2, 2, 1, 1, 2, 2, 3], tone = Array.from({ length: 999 }, rnd);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x / 80, ny = y / 80, U = clamp(x / W + (noise(nx, ny) - .5) * .05, 0, .9999); let k = 0; while (cols[k + 1] < U) k++;
    const V = y / H * rows * sub[k] + (k % 2) * .5 + (noise(nx + 9, ny + 31) - .5) * .42, j = Math.floor(V), wrap = ((j % (rows * sub[k])) + rows * sub[k]) % (rows * sub[k]);
    const du = min(U - cols[k], cols[k + 1] - U) * W, dv = min(V - j, j + 1 - V) * H / rows / sub[k], a = max(0, 13 - du), b2 = max(0, 13 - dv), d = 13 - Math.sqrt(a * a + b2 * b2); // a rounded cell
    const h = smooth(clamp((d + 1) / 11, 0, 1)), crease = noise(x / 7, y / 26) * .5 + noise(x / 3.2, y / 3.2) * .5, z = h * (.82 + .1 * min(1, d / 13)) + (crease - .5) * .075 * h, t = (.5 + .5 * h) * (.86 + .28 * tone[(k * 97 + wrap * 13) % 999]) * (.93 + .14 * crease), n = (y * W + x) * 4;
    I.data[n] = r * t; I.data[n + 1] = g * t; I.data[n + 2] = b * t; J.data[n] = J.data[n + 1] = J.data[n + 2] = z * 255; I.data[n + 3] = J.data[n + 3] = 255;
  }
  C.putImageData(I, 0, 0); Q.putImageData(J, 0, 0);
  return new THREE.MeshPhysicalMaterial({ map: toTex(c, { repeat: [1, 1] }), normalMap: normalsFrom(q, 2.1, { repeat: [1, 1] }), aoMap: toTex(q, { srgb: false, repeat: [1, 1] }), aoMapIntensity: .6, roughness: .44, clearcoat: .1, clearcoatRoughness: .4, envMapIntensity: .55, vertexColors: true });
}

// smooth calf, waxed and burnished: lighter where a hand has rubbed it, darker towards the edges, with the finest of pores
function calf([r, g, b]) {
  const W = 512, H = 1024, c = canvas(W, H), q = canvas(W, H), C = c.getContext('2d'), Q = q.getContext('2d'), I = C.createImageData(W, H), J = Q.createImageData(W, H), N = 64, grid = Float32Array.from({ length: N * N }, rnd), noise = (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), at = (a, b) => grid[((b % py + py) % py) * N + (a % px + px) % px]; return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };
  for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, n += 4) { const e = abs(x / W - .5) * 2, cloud = noise(x / 64, y / 64, 8, 16) * .6 + noise(x / 16, y / 32, 32, 32) * .4, pore = noise(x / 2.5, y / 2.6, 64, 64), wrinkle = noise(x / 18, y / 5, 64, 64), l = (1.16 - .5 * smooth(clamp((e - .35) / .65, 0, 1))) * (.84 + .3 * cloud) * (.95 + .08 * pore), z = .5 + (pore - .5) * .34 + (wrinkle - .5) * .3; I.data[n] = r * l; I.data[n + 1] = g * l * (.96 + .06 * cloud); I.data[n + 2] = b * l * .98; J.data[n] = J.data[n + 1] = J.data[n + 2] = z * 255; I.data[n + 3] = J.data[n + 3] = 255; }
  C.putImageData(I, 0, 0); Q.putImageData(J, 0, 0); return new THREE.MeshPhysicalMaterial({ map: toTex(c, { repeat: [1, 1] }), normalMap: normalsFrom(q, .8, { repeat: [1, 1] }), roughness: .46, clearcoat: .28, clearcoatRoughness: .42, envMapIntensity: .62, vertexColors: true });
}

export function leatherStrap(loop, { w0, w1, t, lug, z0, lead = 7.5, rgb = [15, 26, 62], thread = 0x141f47, lining = 0x3a3d4d, metal = 'steel', skin = 'hide', edge: rimHex = 0x080d1f }) {
  const g = group(), top = skin === 'calf' ? calf(rgb) : hide(rgb), edge = matte(rimHex, .5), under = matte(lining, .82), sew = matte(thread, .7), band = matte(skin === 'calf' ? 0x5a2813 : 0x101b42, .5), P = polish(metal), S = satin(metal), X = new THREE.Vector3(1, 0, 0), L = loop.L, mid = L / 2;
  // the first millimetres leave the case almost level, pass the spring bar, then fall with the wrist
  const near = loop.frame(lead), p0 = new THREE.Vector3(0, lug, z0), m0 = new THREE.Vector3(0, .97, -.24).multiplyScalar(lead), m1 = near.T.clone().multiplyScalar(lead);
  const half = d => { if (d >= lead) return loop.frame(d); const u = d / lead, u2 = u * u, u3 = u2 * u, P1 = near.pos, f = (a, b, c, e) => p0.clone().multiplyScalar(a).addScaledVector(m0, b).addScaledVector(P1, c).addScaledVector(m1, e); const T = f(6 * u2 - 6 * u, 3 * u2 - 4 * u + 1, 6 * u - 6 * u2, 3 * u2 - 2 * u).normalize(); return { pos: f(2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, 3 * u2 - 2 * u3, u3 - u2), T, X, N: new THREE.Vector3().crossVectors(X, T) }; };
  const frame = s => { if (s <= mid) return half(s); const f = half(L - s); return { pos: f.pos.clone().setY(-f.pos.y), T: f.T.clone().setZ(-f.T.z), X, N: f.N.clone().setY(-f.N.y) }; };
  const calfskin = skin === 'calf', pads = d => 1.05 * (1 - smooth(clamp(d / 34, 0, 1))) * (calfskin ? smooth(clamp((d - 2.5) / 1.5, 0, 1)) - .1 * Math.exp(-(((d - 2.5) / .45) ** 2)) : smooth(clamp(d / 5 + .35, 0, 1)));
  const width = d => lerp(w0, w1, smooth(clamp(d / mid * 1.2, 0, 1))), thick = d => t * lerp(1, .56, smooth(clamp(d / mid * 1.7, 0, 1)));
  // one piece: from the case (d = 0) to d1; `lift` raises it over the other, `tip` rounds its end
  const piece = (far, d1, lift, tip) => {
    const steps = 110, K = 20, rows = [], uv = [], at = d => frame(far ? L - d : d), sec = [];
    for (let j = 0; j <= K; j++) sec.push([lerp(-1, 1, j / K), 1]);                       // the padded face
    const h2 = x => 1 - .16 * max(0, abs(x) - .86) / .14;
    for (let i = 0; i <= steps; i++) { const d = d1 * i / steps, { pos, N, T } = at(d), end = tip ? Math.sqrt(max(0, 1 - max(0, (d - d1 + 8.5) / 8.5) ** 2.6)) : 1, w = width(d) / 2 * max(end, .02), th = thick(d), pad = pads(d), up = lift(d);
      const row = (x, h) => { const c = d < lead ? (Math.sqrt(lug * lug - (x * w) ** 2) - lug) * (1 - d / lead) ** 1.4 * (far ? -1 : 1) : 0; return [x * w, pos.y + N.y * (h + up) + (d < lead ? c : 0), pos.z + N.z * (h + up)]; };
      rows.push({ face: sec.map(([x]) => { uv.push((x * w / (w1 / 2 + 2.2) + 1) / 2, (far ? 1.37 : 0) + d / 40); return row(x, th / 2 * h2(x) + pad * (1 - abs(x) ** 2.4)); }), r: [row(1, th / 2 * .84), row(1.012, th * .2), row(1.012, -th * .3), row(.985, -th / 2)], l: [row(-.985, -th / 2), row(-1.012, -th * .3), row(-1.012, th * .2), row(-1, th / 2 * .84)], b: Array.from({ length: 9 }, (_, j) => row(lerp(.985, -.985, j / 8), -th / 2)) }); }
    const make = (k, m) => { const q = sheet(rows.map(r => r[k])); // turn each skin outwards
      const o = q.attributes.normal, p = q.attributes.position, i = (k === 'face' || k === 'b' ? 40 : 40) * rows[0][k].length + (rows[0][k].length >> 1), n = at(d1 * 40 / steps).N, want = k === 'face' ? n : k === 'b' ? n.clone().negate() : X.clone().multiplyScalar(k === 'r' ? 1 : -1); if (o.getX(i) * want.x + o.getY(i) * want.y + o.getZ(i) * want.z < 0) flip(q); if (k === 'face') q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.add(mesh(q, m)); };
    make('face', top); make('r', edge); make('l', edge); make('b', under);
    for (const i of [0, steps]) { const r = rows[i], n = r.face.length, lo = r.face.map((_, j) => { const a = r.b[0], b = r.b[8], u = 1 - j / (n - 1), f = r.face[j]; return [f[0], i ? lerp(b[1], a[1], u) : f[1] + (a[1] - r.face[0][1]), lerp(b[2], a[2], u)]; }), q = sheet([r.face, lo]), dir = (i ? 1 : -1) * (far ? -1 : 1); if (q.attributes.normal.getY(n >> 1) * at(i ? d1 : 0).T.y * dir * (far ? 1 : 1) < 0) flip(q); g.add(mesh(q, edge)); }
    // saddle stitch, a hand's width of thread at a time; a cross stitch closes it near the case
    const cord = calfskin ? .33 : .17, inset = calfskin ? 2.35 : 1.75, pitch = calfskin ? 1.62 : 2.05, st = new THREE.CapsuleGeometry(cord, calfskin ? 1.35 : 1.25, calfskin ? 4 : 2, calfskin ? 10 : 7), seat = (d, x, turn = 0) => { const { pos, T, N } = at(d), w = width(d) / 2, th = thick(d), pad = pads(d), u = x / w, o = mesh(st, sew); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, T, N)); o.rotateZ(turn); o.scale.z = .8; o.position.copy(pos).addScaledVector(N, lift(d) + th / 2 * h2(u) + pad * (1 - abs(u) ** 2.4) - (calfskin ? -.04 : .05)).setX(x); if (d < lead) o.position.y += (Math.sqrt(lug * lug - x * x) - lug) * (1 - d / lead) ** 1.4 * (far ? -1 : 1); g.add(o); };
    const stop = tip ? d1 - 9 : d1 - 2; for (let d = calfskin ? 4.7 : 5.4; d < stop; d += pitch) for (const x of [-1, 1]) seat(d, x * (width(d) / 2 - inset), calfskin ? -.3 : x * .06);
    if (calfskin) for (const x of [-1, 1]) seat(3.75, x * (width(4) / 2 - 1.5), x * -.95);
    if (tip) for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * PI, w = width(d1) / 2 - inset; seat(d1 - 8.6 + sin(a) * 6.6, cos(a) * w * .98, far ? -a : a); }
    else if (skin === 'hide') for (let x = -w0 / 2 + 3.4; x < w0 / 2 - 3; x += 2.05) seat(5.2, x + .4, PI / 2);
    return at;
  };
  const over = mid + 25, rise = d => 2.35 * smooth(clamp((d - mid + 17) / 9, 0, 1));
  piece(false, mid + 3, () => 0, false); const at = piece(true, over, rise, true);
  // holes, punched through and burnished; the pin sits in the third
  const on = (d, h, o) => { const f = at(d), q = group(o); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, f.T, f.N)); q.position.copy(f.pos).addScaledVector(f.N, rise(d) + h); g.add(q); return q; };
  const face = d => thick(d) / 2; for (let k = -2; k < 4; k++) on(mid + 1 + k * 5.4, face(mid + 1 + k * 5.4) - .02, mesh(new THREE.CylinderGeometry(.78, .78, .06, 20).rotateX(PI / 2), matte(0x030409, .95)));
  // the buckle: one frame, brushed on top and polished round the edge, its pin and its bar
  const bw = w1 + 5, bh = 10.4, r = (w, h, k) => { const p = [], n = 8; for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const q = (a + i / n) * PI / 2; p.push(V2(sx * (w / 2 - k) + cos(q) * k, sy * (h / 2 - k) + sin(q) * k)); } return p; };
  on(mid - 3.2, -.55, group(plate(r(bw, bh, 2.6), 0, 1.9, [S, P], { bevel: .5, segs: 3, holes: [r(w1 + 1.2, bh - 4.6, .8)], dir: 'x' }), at3(plate(rounded(1.7, 8.8), 1.55, .85, [P, P], { bevel: .3, segs: 3 }), 0, .7, 0)));
  // two keepers, one fixed and one free
  for (const d of [mid + 8.6, mid + 17.5]) { const h = thick(d) + 2.75, ring = extrude(shapeOf(r(width(d) + 2, h + 1.7, 1), [r(width(d) + .5, h, .6)]), 4, .3, 2); ring.rotateX(PI / 2); ring.translate(0, 2, 0); on(d, -1.2, mesh(ring, band)); }
  return g;
}
