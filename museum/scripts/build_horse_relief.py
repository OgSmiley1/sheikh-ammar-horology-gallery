"""The white-gold horse of the Patek Philippe 5278/500G-001, sculpted as a relief for In Your Hands.

Its outline, its harness, its head and the places of its larger scrolls were traced by eye from the photograph in the
ledger. The openwork between them is composed the way an engraver composes it: every scroll grows out of the one before,
turning the other way, and curls in on itself to end in a bead; what is left between them is sawn out. Strands are domed
and chased, the neck and chest are round, the head stands proud of them, the saddle cloth is woven, the mane is combed.
Nothing of the photograph is read or shipped.

    python scripts/build_horse_relief.py        (needs numpy, scipy, opencv-python-headless, pillow)

writes, in dist/assets/models/, horse-slopes.webp (slope in x | slope in y) and horse-height.webp (height | distance from
the cut | how much of the sky each point sees). One tile is 27.46 mm square: see BOX in scripts/vitrine/horse.js.
"""
import sys, numpy as np, cv2
from pathlib import Path
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

ROOT = Path(__file__).resolve().parent.parent
CX, CY, MM = 902.5, 665.5, 12.6            # dial centre in the photograph, and pixels per millimetre
X0, Y0, N = 682, 545, 346                  # the square that is modelled, in photograph pixels
K = int(sys.argv[3]) if len(sys.argv) > 3 else 8                                      # working resolution: K samples per photograph pixel
S = N * K
OUT = int(sys.argv[1]) if len(sys.argv) > 1 else 1536

def spline(pts, closed=True, n=14):
    p = np.array(pts, float); m = len(p); out = []
    for i in range(m if closed else m - 1):
        a, b, c, d = (p[(i - 1) % m], p[i], p[(i + 1) % m], p[(i + 2) % m]) if closed else (p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, m - 1)])
        for t in np.linspace(0, 1, n, endpoint=False): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out)
at = lambda q: ((np.asarray(q, float) - [X0, Y0]) * K)
def fill(pts, smooth=True):
    m = np.zeros((S, S), np.uint8); q = at(spline(pts) if smooth else pts); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 1, shift=4); return m.astype(bool)
def line(pts, w, smooth=True):              # distance to an open curve, turned into a groove or a ridge of width w (photograph pixels)
    m = np.ones((S, S), np.uint8); q = at(spline(pts, False) if smooth else pts); cv2.polylines(m, [np.round(q * 16).astype(np.int32)], False, 0, 1, cv2.LINE_8, 4)
    return np.exp(-(edt(m) / (w * K)) ** 2)
ease = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
pillow = lambda d, r: np.sqrt(np.clip(1 - (1 - np.clip(d / r, 0, 1)) ** 2, 0, 1))
yy, xx = np.mgrid[0:S, 0:S]; px, py = xx / K + X0, yy / K + Y0
disc = np.hypot(px - CX, py - CY) < 220

# ——— the outline
MANE = [(783, 669), (788, 657), (789.5, 646), (791, 637), (797, 630), (806, 623), (816, 616), (826, 609), (838, 602), (849, 595), (861, 587), (875, 579), (890, 573), (905, 569), (920, 566.5), (940, 565), (960, 565), (975, 565), (983, 567), (987, 572), (990, 577)]
NECK = [(1019, 607), (1021, 616), (1022.5, 624), (1026, 631), (1028.5, 638), (1027.5, 644), (1024, 650), (1022, 660), (1021, 672), (1020.5, 688), (1022, 702), (1024, 712), (1022, 719), (1016, 723), (1010, 728), (1006, 735), (1002, 740), (994, 739), (985, 738), (977, 737.5), (971.5, 733), (969, 726), (969, 716), (971, 707), (971, 700), (969, 692), (967, 685), (963, 677), (957, 671.5), (949, 667.5), (941, 668.5), (933, 673), (925, 680), (918, 687.5), (912, 695.5), (908, 704), (905, 714), (903.5, 727), (904, 738), (907, 746), (909, 755), (910, 766), (914, 774), (917, 785), (916, 797), (911, 807), (905, 814), (898, 819), (895.5, 827), (890, 836), (884, 846), (878, 857), (872, 868), (864, 876), (858, 890)]
SADDLE = [(676, 692), (688, 693.5), (700, 695), (715, 696.5), (730, 694), (745, 688), (754, 680), (759, 669), (760.5, 656), (761.5, 645), (764, 642), (769, 647), (775.5, 654), (780, 663), (782, 671)]
EARS = [(990, 577), (994, 571), (999, 565), (1005, 559.5), (1007.5, 566), (1009, 572), (1013, 571), (1018, 567), (1021.5, 564.5), (1023, 572), (1022, 582), (1020, 591), (1018, 600)]
solid = fill([*spline(SADDLE, False, 6), *spline(MANE, False, 6), *spline(EARS, False, 6), *spline(NECK, False, 6), (800, 895), (690, 840), (676, 760)], False) & disc

HEAD = fill([(990, 577), (984, 585), (979, 597), (975, 612), (972, 628), (971, 645), (969, 660), (962, 676), (968, 688), (971, 700), (966, 742), (1034, 742), (1034, 600), (1024, 556), (1000, 556)], False) & solid
cloth = fill([(676, 706), (715, 708), (745, 703), (757, 698), (757.5, 819), (735, 819), (676, 790)], False) & solid
seat = fill([*spline(SADDLE[:9], False, 8), (757, 698), (745, 703), (715, 708), (676, 705)], False) & solid
BAND = ([(757, 690), (775, 690.5), (795, 693), (815, 698), (835, 705), (855, 712.5), (875, 720), (892, 728), (912, 737)], [(757, 701), (775, 702), (795, 706), (815, 711), (835, 718), (855, 727), (875, 736), (892, 744), (912, 752)])
band = fill([*spline(BAND[0], False, 8), *spline(BAND[1], False, 8)[::-1]], False) & solid
inner = [(783, 671), (795, 661), (806, 648), (817, 637), (829, 629), (842, 621), (855, 612), (868, 603), (884, 596), (902, 592), (922, 587), (942, 584), (962, 583), (980, 581), (991, 577)]
mane = fill([*spline(MANE, False, 8), *spline(inner, False, 8)[::-1]], False) & solid
work = solid & ~HEAD & ~cloth & ~seat & ~band & ~mane

# ——— the scrolls. Each is a centre line with a width that tapers; `layer` keeps the highest, so one strand passes over another
rel, cover = np.zeros((S, S)), np.zeros((S, S), bool)
def strand(pts, w0, w1, lift=0., ball=0., smooth=True):
    global rel, cover
    q = spline(pts, False, 10) if smooth else np.asarray(pts, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; n = int(L[-1] * K / 1.5) + 2; t = np.linspace(0, L[-1], n); q = np.c_[np.interp(t, L, q[:, 0]), np.interp(t, L, q[:, 1])]
    wid = np.interp(t / L[-1], [0, .12, .55, 1], [w0 * .8, w0, (w0 + w1) / 2, w1]) / 2; r = max(w0, w1) / 2 + ball + 2
    x0, y0 = (np.floor((q.min(0) - r - [X0, Y0]) * K)).astype(int).clip(0, S - 1); x1, y1 = (np.ceil((q.max(0) + r - [X0, Y0]) * K)).astype(int).clip(1, S); 
    if x1 <= x0 or y1 <= y0: return
    m = np.ones((y1 - y0, x1 - x0), np.uint8); who = np.zeros(m.shape, np.int32); g = np.round((q - [X0, Y0]) * K).astype(int) - [x0, y0]; ok = (g[:, 0] >= 0) & (g[:, 1] >= 0) & (g[:, 0] < m.shape[1]) & (g[:, 1] < m.shape[0]); m[g[ok, 1], g[ok, 0]] = 0; who[g[ok, 1], g[ok, 0]] = np.nonzero(ok)[0]
    d, (iy, ix) = edt(m, return_indices=True); d /= K; i = who[iy, ix]; w = blur(wid[i], .5 * K); c = d / w
    top = np.where(c < 1, np.clip(1 - np.clip(c, 0, 1) ** 2, 0, 1) ** .55 * (.62 + .1 * w), 0)
    top -= np.where(c < 1, np.clip(w / 2.4, 0, 1) * (.17 * np.exp(-((c - .46) / .11) ** 2) + .1 * np.exp(-((c - .74) / .07) ** 2)), 0)               # two chased lines on either side of the spine
    tan = np.gradient(q, axis=0)[i]; gx_, gy_ = x0 / K + X0 + np.arange(m.shape[1])[None] / K - q[i][..., 0], y0 / K + Y0 + np.arange(m.shape[0])[:, None] / K - q[i][..., 1]; s1, side = t[i], np.sign(tan[..., 0] * gy_ - tan[..., 1] * gx_) if w0 > 3 else 0
    top -= np.where((c < .92) & (c > .5) & (side > 0), .055 * (.5 + .5 * np.cos((s1 + c * 1.6) * 2 * np.pi / 1.25)), 0)                              # and short cuts across its outer flank
    if ball: e = np.hypot(*(np.mgrid[y0:y1, x0:x1] / K + np.array([Y0, X0])[:, None, None] - q[-1][::-1][:, None, None])) / ball; top = np.maximum(top, np.where(e < 1, .16 + .92 * np.sqrt(np.clip(1 - e ** 2, 0, 1)), 0)); c = np.where(e < 1, 0, c)
    part = rel[y0:y1, x0:x1]; hit = c < 1; new = top + lift
    # where a strand passes beneath, it dips into the shade of the one above
    keep = hit & (new > part); part[keep] = new[keep]; cover[y0:y1, x0:x1] |= hit
def curl(c, R, a0, turn, w0, w1, lead=(), ball=2.2, lift=0., squash=1., tilt=0.):       # a volute round `c`, entered at angle a0 (degrees, y down), `turn` turns, + clockwise
    n = max(10, int(abs(turn) * 26)); t = np.linspace(0, 1, n); a = np.radians(a0) + turn * 2 * np.pi * t; r = R * (1 - .8 * t ** .85); x, y = r * np.cos(a), r * np.sin(a) * squash; k = np.radians(tilt)
    strand([*lead, *np.c_[c[0] + x * np.cos(k) - y * np.sin(k), c[1] + x * np.sin(k) + y * np.cos(k)]], w0, w1, lift, ball)
def leaf(a, b, w, bend=0., lift=.02):                                                    # an acanthus leaf from a to b, with its veins
    global rel, cover
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); u = (b - a) / L; n = np.array([-u[1], u[0]]); r = w + abs(bend) + 1
    x0, y0 = ((np.minimum(a, b) - r - [X0, Y0]) * K).astype(int).clip(0, S - 2); x1, y1 = ((np.maximum(a, b) + r - [X0, Y0]) * K).astype(int).clip(1, S); X, Y = px[y0:y1, x0:x1] - a[0], py[y0:y1, x0:x1] - a[1]
    t = (X * u[0] + Y * u[1]) / L; v = X * n[0] + Y * n[1] - 4 * t * (1 - t) * bend; ok = (t > 0) & (t < 1); tt = np.clip(t, 0, 1); half = w * np.sin(np.pi * tt ** .72) ** .8 * (1 + .1 * np.cos(tt * L * 2.4)) + 1e-6; c = np.abs(v) / half; hit = ok & (c < 1)
    top = np.clip(1 - c ** 2, 0, 1) ** .55 * (.45 + .12 * half) - .16 * np.exp(-(v / .42) ** 2) * (half > .9) - .09 * (.5 + .5 * np.cos((t * L - np.abs(v) * .9) * 2.4 + np.pi)) * np.clip(c * 1.6, 0, 1)
    rel[y0:y1, x0:x1] = np.where(hit, np.maximum(rel[y0:y1, x0:x1], top + lift), rel[y0:y1, x0:x1]); cover[y0:y1, x0:x1] |= hit

# the frame: a cord along every edge of the openwork
re = edt(work) / K; cord = np.where(work & (re < 3.4), np.clip(1 - ((re - 1.5) / 1.9) ** 2, 0, 1) ** .55 * .62, 0); cover |= work & (re < 3.4)
# the places of the scrolls: those traced from the watch first, then the largest that still fits, down to the smallest a saw would cut
Q = 2; low = lambda a: a[K // Q // 2::K // Q, K // Q // 2::K // Q]; free = edt(low(work)) / Q - 2.6; gy, gx = np.mgrid[0:free.shape[0], 0:free.shape[1]]; gx, gy = (gx + .5) / Q + X0, (gy + .5) / Q + Y0; discs = []
def place(x, y, r, near=0): # move to the roomiest point near by, take what room there is, note which scroll it touches
    global free
    f = np.where(np.hypot(gx - x, gy - y) <= near, np.minimum(free, r) - np.hypot(gx - x, gy - y) * .05, -9) if near else np.where((gx == x) & (gy == y), free, -9); j = np.unravel_index(f.argmax(), f.shape); x, y = gx[j], gy[j]; r = min(free[j], r)
    if r < 5.4: return False
    k = min(range(len(discs)), key=lambda i: abs(np.hypot(x - discs[i][0], y - discs[i][1]) - discs[i][2] - r)) if discs else None; discs.append((x, y, r + .55, k)); free = np.minimum(free, np.hypot(gx - x, gy - y) - r); return True
for x, y, r in [(794, 751, 18), (850, 666, 17), (932, 612, 15), (831, 745, 14), (893, 611, 13), (885, 765, 13), (816, 681, 11), (873, 800, 12.5), (880, 708, 11), (801, 838, 11), (849, 846, 11.5), (925, 650, 11.5), (787, 806, 11), (838, 811, 11), (884, 655, 10), (958, 603, 9.5), (776, 722, 9)]: place(x, y, r, 7)
while True:
    j = np.unravel_index(free.argmax(), free.shape)
    if not place(gx[j], gy[j], 13): break
turn, ring = {}, lambda x, y, r, an: np.c_[x + r * np.cos(an), y + r * np.sin(an)]
for i, (x, y, r, k) in enumerate(discs):
    way = turn[i] = -turn[k] if k is not None else 1; w = np.clip(.39 * r, 2.7, 7); a0 = np.arctan2(discs[k][1] - y, discs[k][0] - x) if k is not None else -2.2; t = np.linspace(0, 1.5, 100); out, end = r - w / 2, max(.3 * r, 1.7)
    rad = np.where(t < .45, out, out - (out - end) * np.clip((t - .45) / 1.05, 0, 1) ** .9); path = ring(x, y, rad, a0 + way * 2 * np.pi * t)
    if k is not None and np.hypot(x - discs[k][0], y - discs[k][1]) < r + discs[k][2] + 2.5: X, Y, R, _ = discs[k]; path = np.r_[ring(X, Y, R - w * .4, a0 + np.pi + turn[k] * 2 * np.pi * np.linspace(-min(.2, 5 / R), -.02, 14)), path]    # it leaves the scroll before it along the same curve
    strand(path, w, w * .5, .05 * (i % 3), max(1.3, .21 * r), False)
# leaves spring from the scrolls into the room between them: each takes the longest way across its gap and stops short of the far side
room = edt(low(work & ~cover & (re > 3.4))) / Q
for x, y, r, _ in discs: room = np.where(np.hypot(gx - x, gy - y) < r - 1, 0, room)
for _ in range(400):
    j = np.unravel_index(room.argmax(), room.shape); r = room[j]; c = np.array([gx[j], gy[j]])
    if r < 2.7: break
    def run(v): # how far one can go before meeting metal
        for d in np.arange(.5, 26, .5):
            i, l = int((c[1] + v[1] * d - Y0) * Q), int((c[0] + v[0] * d - X0) * Q)
            if not (0 <= i < room.shape[0] and 0 <= l < room.shape[1]) or room[i, l] <= 0: return d
        return 26.
    dirs = [np.array([np.cos(q), np.sin(q)]) for q in np.linspace(0, 2 * np.pi, 48, endpoint=False)]; runs = [run(v) for v in dirs]; far = max(range(48), key=lambda i: runs[i] + .35 * runs[(i + 24) % 48]); back = min(range(far + 15, far + 34), key=lambda i: runs[i % 48]) % 48
    A, T = c + dirs[back] * (runs[back] + 1), c + dirs[far] * runs[far] * .8; M = np.linalg.norm(T - A); n_ = np.array([-(T - A)[1], (T - A)[0]]) / M; leaf(A, T, min(.5 * r + .4, 3.2), -np.dot((A + T) / 2 - c, n_) * .8, .04)
    room = np.minimum(room, np.maximum(0, np.hypot(gx - c[0], gy - c[1]) - r * 1.5)); room = np.where(low(cover), 0, room)
# the three long leaves that rise from the breast band
for A, B, w, bend, up in (((902, 729), (889, 688), 4.6, -3, .22), ((904, 729), (922, 682), 4.6, 3, .22), ((903, 729), (905, 679), 3.8, 0, .3)): leaf(A, B, w, bend, up)
# what is left is sawn out, with a lip left standing round every opening
gap = work & ~cover & (re > 3.4); holes = blur((edt(gap) / K > .75).astype(np.float32), .8 * K) > .5; n, lab, st, _ = cv2.connectedComponentsWithStats(holes.astype(np.uint8)); holes = np.isin(lab, [i for i in range(1, n) if st[i][4] > 9 * K * K])
metal = blur((solid & ~holes).astype(np.float32), .3 * K) > .5; first = edt(metal | ~solid) / K; web = .42 * pillow(first, 2.4) + .1 * pillow(first, 7) - .1 * np.exp(-((first - 1.9) / .4) ** 2) - .04 * (.5 + .5 * np.cos((first - 3) * 2 * np.pi / 1.5)) * ease((first - 2.4) / 1)
rel = np.maximum(np.maximum(rel, cord), web); rel = np.where(work & metal, blur(rel, .2 * K), 0)

# ——— the modelling, in millimetres
body, dist = edt(solid) / K, edt(metal) / K
volume = blur(pillow(body, 46), 3.2 * K)                                                # the round of the neck and the chest
h = .3 * volume + np.where(work, .05 + .25 * rel, .16)
# the head stands proud of the neck; brow, cheek and muzzle are round
step = ease((edt(HEAD) - edt(~HEAD)) / K / 2.4 * .5 + .5); hd = edt(HEAD) / K; h += step * (.1 + .16 * blur(pillow(hd, 15), 1.2 * K))
g = lambda pts, w, d: line(pts, w) * d * HEAD
h -= g([(986, 583), (979, 602), (977, 622), (978, 645), (980, 670), (982, 692)], .55, .055) + g([(990, 584), (983, 603), (981, 623), (982, 645), (984, 670), (986, 692)], .55, .055)   # the cheek strap
h += g([(988, 583.5), (981, 602.5), (979, 622.5), (980, 645), (982, 670), (984, 692)], 1.2, .05)
h -= g([(970, 690), (985, 692.5), (1002, 692), (1021, 690)], .5, .055) + g([(970, 696), (985, 698.5), (1002, 698), (1021, 696)], .5, .055); h += g([(970, 693), (985, 695.5), (1002, 695), (1021, 693)], 1.6, .05)
h -= g([(984, 601), (995, 606), (1008, 607), (1020, 603)], .5, .05) + g([(983, 606), (995, 611), (1008, 612), (1021, 608)], .5, .05); h += g([(984, 603.5), (995, 608.5), (1008, 609.5), (1020, 605.5)], 1.3, .045)
jowl = np.clip(1 - np.hypot((px - 984) / 19, (py - 655) / 34), 0, 1); h += HEAD * .16 * ease(jowl * 1.5) + HEAD * .1 * np.exp(-(((px - 1003) / 9) ** 2 + ((py - 643) / 13) ** 2)) + HEAD * .1 * np.exp(-(((px - 1000) / 15) ** 2 + ((py - 716) / 15) ** 2))      # the jowl, the bone round the eye, the muzzle
h -= g([(986, 634), (988, 650), (992, 664), (997, 676), (1003, 688)], .8, .075); h += g([(989.5, 648), (994, 663), (999, 675), (1005, 687)], 1.6, .035)                                       # the line of the cheek
h -= g([(1010, 612), (1013.5, 626), (1013, 646), (1011.5, 668), (1012, 688)], .7, .06); h += g([(1017.5, 610), (1019, 626), (1018, 650), (1016.5, 688)], 2.6, .07)                             # the bone of the nose
h -= g([(974, 706), (978.5, 714), (979, 724), (975.5, 732)], .7, .06) + g([(984, 737), (985, 730), (990, 727.5), (997, 731)], .8, .09); h += g([(981.5, 706), (984, 716), (983, 726)], 1.6, .035)  # lip and mouth
flow = np.where(hd < 9, .5 + .5 * np.cos(hd * 2 * np.pi / 1.3), .5) * np.clip(1 - hd / 9, 0, 1) * ease((hd - 1) / 1.5); h -= HEAD * .02 * flow                                                # fine cuts that follow the edge
ex, ey = (px - 999.5) * .94 + (py - 644) * .34, (py - 644) * .94 - (px - 999.5) * .34; almond = np.abs(ey) / np.clip(3.6 * (1 - (ex / 6.6) ** 2), .15, None); inside = (np.abs(ex) < 6.6) & (almond < 1)
h += HEAD * np.where(inside, .1 * np.sqrt(np.clip(1 - (np.hypot(ex, ey) / 3.9) ** 2, 0, 1)) - .035, 0); lid = np.abs(np.hypot(ex / 1.55, ey) - 4.5); h += HEAD * (.085 * np.exp(-(lid / .95) ** 2) - .05 * np.exp(-((np.hypot(ex / 1.5, ey) - 6.4) / .5) ** 2) * (ey < 1) - .06 * np.exp(-(((ex) / 1.1) ** 2 + (ey / 1.1) ** 2)))
nr, na = np.hypot(px - 1001, (py - 718) * 1.05), np.arctan2(py - 718, px - 1001); h += HEAD * (-.15 * np.exp(-(nr / 2.4) ** 2) + .075 * np.exp(-((nr - 4.4 - .28 * na) / 1.05) ** 2) - .045 * np.exp(-((nr - 6.9 - .28 * na) / .5) ** 2) * (nr < 9))
for a, b in (((1000, 588), (1004.5, 566)), ((1017, 589), (1020.5, 570))): h -= g([a, ((a[0] + b[0]) / 2 - .6, (a[1] + b[1]) / 2), b], 1.7, .12)                                               # the ears are hollow
# the mane is combed: every lock starts at the crest and falls towards the neck
crest = at(spline(MANE, False, 40)); cm = np.ones((S, S), np.uint8); idx = np.zeros((S, S), np.int32); L = np.r_[0, np.cumsum(np.hypot(*np.diff(crest, axis=0).T))] / K
q = np.round(crest).astype(int).clip(0, S - 1); cm[q[:, 1], q[:, 0]] = 0; idx[q[:, 1], q[:, 0]] = np.arange(len(q)); d, (iy, ix) = edt(cm, return_indices=True); s = blur(L[idx[iy, ix]], 1.4 * K); d = d / K
lock = s / 2.6 + d * .17 + .25 * np.sin(s / 9) + .16 * np.sin(d * .35 + s * .2); w = (lock % 1) - .5; h += np.where(mane, .085 * (1 - (2 * np.abs(w)) ** 2.2) + .02 * np.cos(lock * 6 * np.pi) - .05 + .07 * ease(edt(mane) / K / 3), 0)
# the breast band: six cords laid side by side
a, b = (blur(edt(~line(p, .4).__gt__(.5)) / K, .6 * K) for p in BAND); t = a / (a + b + 1e-6); h += np.where(band, .1 + .05 * np.abs(np.sin(t * 6 * np.pi)) ** .7 - .02, 0)
# the saddle cloth: two woven ribbons, over and under, and a plaited border
u, v, W = (px + py) / 2 ** .5, (px - py) / 2 ** .5, 9.2; i, j = np.floor(u / W), np.floor(v / W); fu, fv = u / W - i - .5, v / W - j - .5; over = ((i + j) % 2) == 0
c1, c2 = np.where(over, fv, fu), np.where(over, fu, fv); weave = .1 * np.sqrt(np.clip(1 - (2.02 * c1) ** 2, 0, 1)) * (.55 + .45 * np.cos(np.pi * c2 * .92)) + .012 * np.cos(c1 * 9 * np.pi); inside = cloth & (px < 741)
plait = (py + np.abs(px - 749) * .95) / 6.4 % 1 - .5; rope = .09 * np.sqrt(np.clip(1 - (2 * plait) ** 2, 0, 1)) * (1 - .35 * np.exp(-((px - 749) / .8) ** 2)); rim = cloth & (px >= 742)
h = np.where(cloth, .3 * volume + .12, h); h += np.where(inside, weave, 0) + np.where(rim, rope, 0); h += cloth * (.1 * np.exp(-((px - 741.5) / .9) ** 2) + .1 * np.exp(-((px - 756.6) / 1.1) ** 2))
se = edt(seat) / K; h = np.where(seat, .3 * volume + .1 + .16 * pillow(se, 7) - .04 * np.exp(-((se - 2.2) / .5) ** 2), h)
h = np.where(metal, h, 0); h = np.where(metal, blur(h, .16 * K), 0)

# ——— out: slopes, height, and the sky each point sees
k = MM / K * 1.0; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * (K * MM); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * (K * MM)
gx, gy = (np.where(metal, x, 0) for x in (gx, gy)); far = metal & (dist > .25); ni = edt(~far, return_distances=False, return_indices=True); gx, gy = gx[ni[0], ni[1]], gy[ni[0], ni[1]]   # past the edge the last slope goes on, so nothing bleeds in
LIM = 2.4; enc = lambda g: np.clip(np.arctan(g / 1.2) / np.arctan(LIM / 1.2 * 1.6) * .5 + .5, 0, 1); low = lambda a: cv2.resize(a.astype(np.float32), (OUT, OUT), interpolation=cv2.INTER_AREA)
ao = np.ones_like(h)
for sg, am in ((.8, 1.6), (2.4, 2), (7, 1.3)): ao -= np.clip(blur(h, sg * K) - h, 0, None) * am
print('height', h.max().round(3), 'mm; metal', metal.mean().round(3), 'slopes', np.percentile(np.abs(gx), 99).round(2))
edge = np.clip((edt(metal) - edt(~metal)) / K / MM / .35, -1, 1) * .5 + .5; out = ROOT / 'dist/assets/models'; out.mkdir(parents=True, exist_ok=True)       # how far each point lies from the saw's cut: ±0.35 mm
tile = np.hstack([low(enc(gx)), low(enc(gy))]); half = lambda a: cv2.resize(a.astype(np.float32), (OUT // 2, OUT // 2), interpolation=cv2.INTER_AREA); near = np.where(metal, h, h[tuple(edt(~metal, return_distances=False, return_indices=True))])
Image.fromarray((np.clip(tile, 0, 1) * 255 + .5).astype(np.uint8)).save(out / 'horse-slopes.webp', quality=80, method=6)
Image.fromarray((np.clip(np.hstack([half(near / 1.2), half(edge), half(np.where(metal, ao, .3))]), 0, 1) * 255 + .5).astype(np.uint8)).save(out / 'horse-height.webp', quality=88, method=6)
print({p.name: p.stat().st_size for p in out.iterdir()})
if len(sys.argv) > 2:   # a quick look, lit from the upper left
    n = np.dstack([-gx, gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True); lit = np.clip(n @ np.array([-.45, .55, .7]), 0, 1); r = 2 * (n[..., 2:] * n) - [0, 0, 1]; sky = ease(r[..., 1] * .5 + .5) * .7 + .9 * ease((r[..., 0] * -.7 + r[..., 1] * .4 - .3) * 3)
    im = np.where(metal, (lit * .4 + sky * .55) * np.clip(ao, .2, 1), .1); Image.fromarray((np.clip(im, 0, 1) ** .8 * 255).astype(np.uint8)).resize((1500, 1500), Image.LANCZOS).save(sys.argv[2], quality=92)
