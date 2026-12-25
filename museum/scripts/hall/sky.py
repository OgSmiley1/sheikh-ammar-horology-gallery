"""The sky under the dome: the stars as they stood over Ajman at first light (the sun 18° below the horizon) on
31 March 1969, the day His Highness was born. Nothing here is decorative: every point is a star of the Hipparcos
catalogue, turned to its true height and bearing, and Mars and Jupiter are where they were.

  python sky.py stars <d3-celestial/data> <out>/sky.bin      needs ephem; the data is `npm pack d3-celestial` (BSD)
  python sky.py clear <baked>/dome.png                       paints the old rosettes out of an older bake, once (needs opencv)

sky.bin: uint16 stars, uint16 lines; a star is bearing, height (uint16, whole turn / quarter turn), size, warmth (uint8);
a line of the Horse is bearing, height, bearing, height (uint16)."""
import json, math, struct, sys

def sky(data, out):
    import ephem
    ob = ephem.Observer(); ob.lat, ob.lon, ob.pressure = '25.41', '55.44', 0
    lo, hi = float(ephem.Date('1969/3/31 00:00')), float(ephem.Date('1969/3/31 02:00'))
    for _ in range(48):
        ob.date = (lo + hi) / 2; lo, hi = ((lo + hi) / 2, hi) if ephem.Sun(ob).alt < math.radians(-18) else (lo, (lo + hi) / 2)
    print('first light', ephem.Date(ob.date), 'UTC')
    def place(ra, dec):
        b = ephem.FixedBody(); b._ra, b._dec, b._epoch = math.radians(ra % 360), math.radians(dec), ephem.J2000; b.compute(ob); return float(b.az), float(b.alt)
    stars = []
    for f in json.load(open(f'{data}/stars.6.json'))['features']:
        ra, dec = f['geometry']['coordinates']; m, bv = f['properties']['mag'], float(f['properties']['bv'] or .6); stars.append((m, bv, *place(ra, dec), ra, dec))
    lines, horse = [], [f for f in json.load(open(f'{data}/constellations.lines.json'))['features'] if f['id'] == 'Peg'][0]['geometry']['coordinates']
    for path in horse:
        for a, b in zip(path, path[1:]):
            A, B = place(*a), place(*b)
            if A[1] > 0 and B[1] > 0: lines.append((*A, *B))   # what had not yet risen is not drawn
    near = lambda s: any(math.hypot(((s[4] - p[0] + 180) % 360 - 180) * math.cos(math.radians(p[1])), s[5] - p[1]) < .1 for path in horse for p in path)
    up = [(m - 1.5, 1.25, az, alt) if near(s) else (m, bv, az, alt) for s in stars for m, bv, az, alt in [s[:4]] if alt > 0 and (m < 5.1 or near(s))]
    for b, bv in ((ephem.Mars(ob), 1.5), (ephem.Jupiter(ob), .8)): up.append((b.mag, bv, float(b.az), float(b.alt)))
    up.sort(key=lambda s: s[0]); u = lambda v, full: min(65535, max(0, round(v / full * 65535))); tau = 2 * math.pi
    raw = struct.pack('<HH', len(up), len(lines)) + b''.join(struct.pack('<HHBB', u(az, tau), u(alt, tau / 4), round(255 * min(1, max(0, (5.4 - m) / 7.7))), round(255 * min(1, max(0, (bv + .3) / 2.1)))) for m, bv, az, alt in up)
    raw += b''.join(struct.pack('<4H', u(a, tau), u(b, tau / 4), u(c, tau), u(d, tau / 4)) for a, b, c, d in lines)
    open(out, 'wb').write(raw); print(len(up), 'stars,', len(lines), 'lines,', len(raw), 'bytes')

def clear(png):
    import cv2, numpy as np
    im = cv2.imread(png, -1); k = im.shape[0] / 1400; x0, x1, y0, y1 = (int(v * k) for v in (704, 1197, 1094, 1400)); r = im[y0:y1, x0:x1, :3].astype(np.float32); h, w = r.shape[:2]
    red = r[..., 2]; gold = (red - cv2.GaussianBlur(cv2.medianBlur(red.astype(np.uint8), 61).astype(np.float32), (0, 0), 8)) > 6
    hole = np.zeros((h, w), np.float32); step = 134.8
    for i in range(9):
        for y in ((177, 503) if i % 2 == 0 else (14, 340, 664)): x = 3 + i * step; cv2.rectangle(hole, (int(x - (54 if i < 4 else 44 if i < 6 else 27)), y - 56), (int(x + (54 if i < 4 else 44 if i < 6 else 27)), y + 56), 1, -1)
    ok = ((cv2.dilate(gold.astype(np.uint8), np.ones((9, 9), np.uint8)) == 0) & (hole == 0)).astype(np.float32); blur = lambda a: cv2.GaussianBlur(a, (0, 0), 26)
    fill = blur(r * ok[..., None]) / (blur(ok) + 1e-4)[..., None]; rib = np.zeros((h, w), np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(gold.astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] > 9000: rib[l == i] = 1
    m = cv2.GaussianBlur(hole, (0, 0), 4) * (1 - cv2.GaussianBlur(cv2.dilate(rib, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.2)); im[y0:y1, x0:x1, :3] = np.clip(r * (1 - m[..., None]) + fill * m[..., None], 0, 255); cv2.imwrite(png, im)

if __name__ == '__main__': sky(*sys.argv[2:]) if sys.argv[1] == 'stars' else clear(sys.argv[2])
