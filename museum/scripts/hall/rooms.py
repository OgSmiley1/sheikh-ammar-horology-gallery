# The rooms themselves. Read by hall.py.
DRAW = {}
A = 7.8                                # the rotunda: from its centre to a wall
Z0, ZC, ZV = .46, 4.5, 4.86            # top of the dado, foot of the cornice, spring of the vault
NICHE = Arch(1.42, Z0, 2.42, .42)      # the arch each picture hangs in
GATE = Arch(2.62, .0, 3.45, .36)       # rotunda to wing
PIC = 1.86                             # a picture is square

def outline_rect(arch, edge, top, u):  # the point of the surrounding rectangle that belongs to a point of the arch
    q = 1 - np.abs(np.asarray(u) * 2 - 1); L1 = arch.spring - arch.base; k = L1 / (arch.length / 2); t = np.clip((q - k) / (1 - k), 0, 1); s = np.sign(np.asarray(u) - .5 + 1e-12); c = .5
    y = np.where(t < c, edge, edge * (1 - (t - c) / (1 - c))); z = np.where(q < k, arch.base + q / k * L1, np.where(t < c, arch.spring + (top - arch.spring) * t / c, top)); return s * y, z

def strapwork(P, place, arch, ref, d0, d1, x, cell, name='stone', relief=.028, hi=26):
    """a band of carved stars that follows the arch"""
    n = max(4, round(arch.length / cell) // 2 * 2); w = d1 - d0
    def f(u, v):
        h = strap(girih(u * n * 2 + 1, (v - .5) * 2 * (w / (arch.length / n))), .105, .05); edge = ss(0, .05, v) * ss(0, .05, 1 - v); y, z = arch.at(u, d0 + v * w); return place(y, z, x + relief * (1 - h) * edge)
    P.add(f, (int(arch.length * 150), int(w * 170)), (60 if arch is NICHE else 128, 1), name, (arch.length, w), ref)

def opening(P, place, inward, arch, depth, edge, top, mats=('stone', 'stone'), band=(.10, .40), cx=(0, 0, 0)):
    """a pointed arch in a wall: carved band, mouldings, reveal"""
    ref = np.array(inward, float); toward = lambda mid: np.array(cx) - mid
    d0, d1 = band; S = 60 if arch is NICHE else 128
    P.add(lambda u, v: place(*[p + (q - p) * v for p, q in zip(arch.at(u, d1 + .09), outline_rect(arch, edge, top, u))], 0 * u), (160, 40), (S, 1), mats[0], (arch.length * 1.15, .7), ref, .85)
    prof, L, k = along([(d1 + .09, 0), (d1 + .075, -.03), (d1 + .035, -.045), (d1 + .012, -.02), (d1, .0)]); P.add(lambda u, v: place(*arch.at(u, prof(v)[0]), prof(v)[1]), (240, 16), (S, 4), mats[0], (arch.length, L), ref)
    strapwork(P, place, arch, ref, d0, d1, .0, .30)
    prof2, L2, k2 = along([(d0, .0), (d0 - .015, -.022), (d0 - .05, -.022), (d0 - .066, .0), (0, .012), (0, .05)]); P.add(lambda u, v: place(*arch.at(u, prof2(v)[0]), prof2(v)[1]), (240, 24), (S, 5), 'brass' if mats[1] == 'plaster' else mats[0], (arch.length, L2), ref)
    P.add(lambda u, v: place(*arch.at(u, 0), .05 + v * (depth - .05)), (240, 24), (S, 1), mats[1] if mats[1] != 'plaster' else 'stone', (arch.length, depth), toward)

def back(P, place, inward, arch, depth, mat, k=1.0, res=(120, 120), lo=(40, 1)):
    P.add(lambda u, v: place(*(lambda a: (a[0] * v, a[1]))(arch.at(u / 2 + .5)), depth + 0 * u), res, lo, mat, (arch.top - arch.base, arch.w), inward, k)
    P.add(lambda u, v: place(*(lambda a: (-a[0] * v, a[1]))(arch.at(u / 2 + .5)), depth + 0 * u), res, lo, mat, (arch.top - arch.base, arch.w), inward, k)

def run(P, f, profile, length, mat, ref, hi=60, lo=1, **k):       # a straight moulding: f(t, a, b)
    p, L, n = along(profile); P.add(lambda u, v: f(u, *p(v)), (hi, 8 * (n - 1)), (lo, n - 1), mat, (length, L), ref, **k)

DADO = [(0, 0), (-.05, 0), (-.05, .36), (-.035, .385), (-.035, .40), (-.052, .43), (-.052, Z0), (0, Z0)]
CORNICE = [(0, ZC), (-.03, ZC), (-.03, ZC + .05), (-.075, ZC + .10), (-.15, ZC + .135), (-.15, ZC + .16), (-.30, ZC + .19), (-.32, ZC + .21), (-.32, ZC + .27), (-.29, ZC + .28), (-.29, ZC + .20)]
VR, VC = 3.36, .36                     # the vault is two arcs
def vault(t, d=0.0): a = t * math.acos(VC / VR); return -VC + (VR + d) * np.cos(a), ZV + (VR + d) * np.sin(a)

def marble_bay(n=1200):                # half a bay of floor: dark marble, an ivory margin, stars in brass
    y, x = np.meshgrid(np.linspace(0, B, n), np.linspace(0, W, int(n * W / B)), indexing='ij'); e = .006
    c = np.zeros((*x.shape, 3)); dark, ivory, brass = np.array([.018, .026, .023]), np.array([.42, .37, .29]), np.array([.55, .37, .16]); c[:] = dark
    r = np.hypot(x, y - B / 2); th = np.arctan2(y - B / 2, x); f = (th + pi / 8) % (pi / 4) - pi / 8
    star = np.minimum.reduce([np.abs(np.abs(r * np.cos((th - pi / 8 + pi / 8) % (pi / 4) - pi / 8 + s)) - R) for R in (1.0,) for s in (0,)])
    d = np.full(x.shape, 9.0)
    for k in range(16):                # {16/6} star, drawn once in brass
        a = tau * k / 16; d = np.minimum(d, np.where(r < 1.42, np.abs(x * math.cos(a) + (y - B / 2) * math.sin(a) - 1.4 * math.cos(pi * 6 / 16)), 9))
    c = c + (brass - c) * strap(d, .007, e)[..., None]; c = c + (brass - c) * strap(np.abs(r - 1.42), .012, e)[..., None]; c = c + (ivory - c) * strap(np.abs(r - 1.54), .05, e)[..., None]; c = c + (ivory - c) * (1 - ss(.17, .18, r))[..., None]
    for X, w, col in ((2.28, .13, ivory), (2.12, .008, brass), (2.44, .008, brass)): c = c + (col - c) * strap(np.abs(x - X), w, e)[..., None]
    return np.swapaxes(c, 0, 1)[:, :].copy()

def lattice_image(nx, ny, w, h, cell, power, col=DAY, wide=.085):  # light through a pierced screen, seen from inside
    y, x = np.meshgrid((np.arange(ny) + .5) / ny * h, (np.arange(nx) + .5) / nx * w, indexing='ij'); d = girih(x / cell * 2 + 1, y / cell * 2 + 1); o = ss(wide, wide + .05, d); return o[..., None] * np.array(col) * power

def make_bay():
    P = Part('bay'); R = lambda a, z, d: (W + d, B / 2 + a, z); IN = (-1, 0, 0); mid = (W - 1.2, B / 2, 2.2)
    DRAW['img:floor'] = image('floor', marble_bay()); P.add(quad((0, 0, 0), (0, B, 0), (W, 0, 0)), (8, 8), (4, 2), 'img:floor', (B, W), (0, 0, 1), 1.0); P.p[-1]['floor'] = 1
    edge = B / 2 - .36
    opening(P, R, IN, NICHE, .34, edge, ZC, ('stone', 'plaster'), cx=mid); back(P, R, IN, NICHE, .34, 'plaster', .6)
    P.add(quad((W, B / 2 - NICHE.w, Z0), (0, 2 * NICHE.w, 0), (.34, 0, 0)), (20, 6), (1, 1), 'dado', (2 * NICHE.w, .34), (0, 0, 1))
    run(P, lambda u, a, z: (W + a, u * B, z), DADO, B, 'dado', IN)
    for y0, s in ((0, 1), (B, -1)):    # the pilaster is shared by two bays: half here, half next door
        run(P, lambda u, a, z, y0=y0, s=s: (W - .26 + a, y0 + s * u * .36, z), DADO, .36, 'dado', IN); run(P, lambda u, a, z, y0=y0, s=s: (W - .26 + u * .26, y0 + s * (.36 - a), z), DADO, .26, 'dado', (0, s, 0))
        def face(u, v, y0=y0, s=s):    # a sunk panel with a carved chain of stars
            a, z = u * .36, Z0 + v * (ZC - Z0); inset = ss(.0, .012, .27 - a) * ss(0, .012, v * (ZC - Z0) - .10) * ss(0, .012, (1 - v) * (ZC - Z0) - .10); h = strap(girih(a / .27, z / .27), .10, .05); bead = ss(0, .02, .22 - a) * ss(0, .02, v * (ZC - Z0) - .15) * ss(0, .02, (1 - v) * (ZC - Z0) - .15); return W - .26 + inset * (.022 - .017 * h * bead), y0 + s * a, z
        P.add(face, (64, 620), (1, 1), 'stone', (.36, ZC - Z0), IN); P.add(quad((W - .26, y0 + s * .36, Z0), (.26, 0, 0), (0, 0, ZC - Z0)), (8, 60), (1, 1), 'stone', (.26, ZC - Z0), (0, s, 0))
    P.add(quad((W, 0, ZC), (0, B, 0), (-.25, 0, 0)), (60, 8), (1, 1), 'stone', (B, .25), (0, 0, -1), .6)
    run(P, lambda u, a, z: (W - .22 + a, u * B, z), CORNICE, B, 'stone', lambda m: np.array((W - .9, B / 2, ZC + .16)) - m, 80)
    P.add(quad((W - .29, 0, ZC + .2), (0, B, 0), (.4, 0, 0)), (8, 4), (1, 1), 'stone', (B, .4), (0, 0, 1), .4)
    P.add(quad((W, 0, ZC + .2), (0, B, 0), (0, 0, ZV - ZC - .2)), (8, 4), (1, 1), 'stone', (B, .16), IN, .5)
    # the vault: ribs, a field of low stars, and down its spine a screen with the daylight behind it
    T = .74
    def field(u, v):
        t, y = v * T, u * B; edge = ss(.30, .34, y) * ss(.30, .34, B - y) * ss(0, .02, v - .03) * ss(0, .02, .97 - v); h = strap(girih((y - B / 2) / .42, t * 4.6 / .42), .10, .05); x, z = vault(t, edge * (.045 - .04 * h)); return x, y, z
    P.add(field, (520, 380), (4, 10), 'stone', (B, 3.7), lambda m: np.array((0, 0, 2)) * [1, 0, 1] + m * [0, 1, 0] - m, .55)
    for y0, s in ((0, 1), (B, -1)):
        run(P, lambda u, a, b, y0=y0, s=s: (*(lambda q: (q[0], y0 + s * a, q[1]))(vault(u, b)),), [(0, -.14), (.16, -.14), (.18, -.12), (.21, -.11), (.23, -.08), (.23, 0)], 5.0, 'stone', lambda m: np.array((0, 0, 2)) * [1, 0, 1] + m * [0, 1, 0] - m, 60, 14)
    DRAW['glow:spine'] = image('spine', np.swapaxes(lattice_image(420, 1360, 1.32, B - .46, .46, 3.4), 0, 1))
    def spine(u, v): x, z = vault(T + v * (1 - T), .02); return x, .23 + u * (B - .46), z
    P.add(spine, (40, 16), (2, 4), 'glow:spine', (B - .46, 1.3), lambda m: (0, 0, -1), .7)
    run(P, lambda u, a, b: (*(lambda q: (q[0], .23 + u * (B - .46), q[1]))(vault(T + a, b)),), [(-.012, 0), (-.012, -.035), (.004, -.035), (.004, .02)], B, 'brass', lambda m: np.array((0, 0, 2)) * [1, 0, 1] + m * [0, 1, 0] - m, 8, 1)
    # the frame, its picture, the lamp above it
    zc, h = 1.92, PIC / 2; F = [(0, .34), (0, .285), (.012, .27), (.03, .275), (.045, .255), (.062, .25), (.075, .262), (.075, .34)]
    for i in range(4):
        def bar(u, a, b, i=i): s = (u * 2 - 1) * (h + a); r = h + a; y, z = ((s, r), (r, -s), (-s, -r), (-r, s))[i]; return W + b, B / 2 + y, zc + z
        run(P, bar, F, PIC, 'brass', lambda m, i=i: np.array((W - .6, B / 2, zc)) - m, 40)
    P.add(quad((W + .30, B / 2 - h, zc - h), (0, PIC, 0), (0, 0, PIC)), (4, 4), (1, 1), 'picture', (PIC, PIC), IN, .08)
    def rod(u, v): a = v * tau; return W + .14 + .02 * np.cos(a), B / 2 + (u - .5) * 1.0, zc + h + .26 + .02 * np.sin(a)
    P.add(rod, (30, 24), (1, 8), 'brass', (1, .125), lambda m: m - np.stack([0 * m[:, 0] + W + .14, m[:, 1], 0 * m[:, 2] + zc + h + .26], -1))
    for s in (-1, 1):
        P.add(lambda u, v, s=s: (W + .14 + u * .2, B / 2 + s * .3 + .008 * np.cos(v * tau), zc + h + .26 + .008 * np.sin(v * tau) + .03 * np.sin(u * pi)), (12, 12), (4, 4), 'brass', (.2, .05), (0, 0, 1))
    return P

def light_bay(main, mats):
    from mathutils import Matrix
    side = main.data
    objs = []
    for k in range(-2, 3):
        for sx in (1, -1):
            if k == 0 and sx == 1: continue
            o = bpy.data.objects.new(f'n{k}{sx}', side); o.matrix_world = Matrix.Translation((0, k * B, 0)) @ Matrix.Diagonal((sx, 1, 1, 1)); bpy.context.collection.objects.link(o)
    for k in range(-2, 3):
        y = k * B + B / 2
        for s in (1, -1):
            spot((s * .3, y, ZC + .9), (s * (W + .1), y, 2.1), 330, 66, 1); spot((s * .9, y, ZC + .5), (s * 1.0, y, 0), 34, 70, 1)
            l = bpy.data.lights.new('rod', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = .96, .02, 5, WARM; o = bpy.data.objects.new('rod', l); o.location = (s * (W + .14), y, 1.92 + PIC / 2 + .235); o.rotation_euler = (0, s * -.5, pi / 2); bpy.context.collection.objects.link(o)
            c = bpy.data.lights.new('cove', 'AREA'); c.shape = 'RECTANGLE'; c.size, c.size_y, c.energy, c.color = B, .05, 34, WARM; o = bpy.data.objects.new('cove', c); o.location = (s * (W - .36), y, ZC + .225); o.rotation_euler = (pi, 0, pi / 2); bpy.context.collection.objects.link(o)
    emit('ends', quad((-3.4, -2 * B, -.1), (6.8, 0, 0), (0, 0, 8.4)), (1, 1), (1, .85, .66), .10, (0, 1, 0)); emit('ends2', quad((-3.4, 3 * B, -.1), (6.8, 0, 0), (0, 0, 8.4)), (1, 1), (1, .85, .66), .10, (0, -1, 0))


# ————— the rotunda: one eighth, turned round eight times
ZD, ZM, ZS, ZT = 7.45, 8.35, 10.35, 15.2   # wall top, top of the written band, spring of the dome, its crown
T8 = math.tan(pi / 8); S8 = A * T8
def disc_floor(n=1700):                # the great star; drawn over the whole wedge, x across, y out
    y, x = np.meshgrid(np.linspace(0, A, n), np.linspace(-S8, S8, int(n * 2 * T8)), indexing='ij'); r = np.hypot(x, y); e = .005
    dark, ivory, brass, green = np.array([.018, .026, .023]), np.array([.46, .405, .32]), np.array([.55, .37, .16]), np.array([.035, .085, .068]); c = np.zeros((*x.shape, 3)); c[:] = dark
    put = lambda c, m, col: c + (col - c) * m[..., None]
    def star(R, k, q=16):
        d = np.full(x.shape, 9.0)
        for j in range(q): d = np.minimum(d, np.abs(x * math.cos(tau * j / q) + y * math.sin(tau * j / q) - R * math.cos(pi * k / q)))
        return np.where(r < R + .02, d, 9)
    def rays(R0, R1, q, w):            # a compass of kites between two circles
        th = (np.arctan2(x, y) + pi / q) % (tau / q) - pi / q; t = np.clip((r - R0) / (R1 - R0), 0, 1); return ((r > R0) & (r < R1)) * strap(np.abs(th) * r, w * np.minimum(t / .28, (1 - t) / .72).clip(0, 1) * r / R1, e)
    c = put(c, ((r > 2.0) & (r < 6.35)) * 1.0, ivory * .92); c = put(c, rays(2.0, 6.2, 16, .74), dark); c = put(c, rays(2.0, 5.2, 32, .30) * (rays(2.0, 6.2, 16, .78) < .5), green)
    c = put(c, strap(star(6.2, 7), .008, e), brass); c = put(c, strap(star(6.2, 5), .006, e) * (r > 2), brass)
    for R, w, col in ((2.0, .022, brass), (6.35, .022, brass), (6.62, .16, dark), (6.86, .014, brass)): c = put(c, strap(np.abs(r - R), w, e), col)
    edge = A - y; c = put(c, strap(np.abs(edge - .42), .07, e) * (r > 6.9), ivory); c = put(c, strap(np.abs(edge - .3), .008, e) * (r > 6.9), brass)
    return c.copy()

def written(nx=3000, ny=360):          # «الوقتُ يمضي، والأثرُ يبقى» — the museum's own line, in Amiri
    from PIL import Image, ImageDraw, ImageFont
    import io; from fontTools.ttLib import TTFont
    f = TTFont(os.path.join(HERE, '../../dist/fonts/amiri-arabic-400-normal.woff2')); f.flavor = None; b = io.BytesIO(); f.save(b); font = ImageFont.truetype(io.BytesIO(b.getvalue()), 250, layout_engine=ImageFont.Layout.RAQM)
    im = Image.new('L', (nx, ny)); d = ImageDraw.Draw(im); d.text((nx / 2, ny * .60), 'الوقتُ يمضي، والأثرُ يبقى', font=font, fill=255, anchor='ms', direction='rtl', language='ar')
    box = im.getbbox(); a = np.asarray(im, np.float32) / 255; a = np.roll(a, (ny - box[1] - box[3]) // 2, 0); X = np.arange(nx)
    for x0 in (90, nx - 90):           # a star at each end closes the line
        y, x = np.mgrid[0:ny, 0:nx]; dx, dy = np.abs(x - x0), np.abs(y - ny / 2); a = np.maximum(a, 1 - ss(43, 45, np.minimum(np.maximum(dx, dy), (dx + dy) / math.sqrt(2))))
    return np.repeat(a[::-1, :, None], 3, 2)

def dome_r(th, t):                     # radius and height of the shell above the written band
    zone = .30; octo = A / np.cos(th); R0, R1 = octo, 6.55
    z = np.where(t < zone, ZM + (ZS - ZM) * t / zone, 0); r = np.full(np.shape(t), 0.0)
    tiers, n = 4, (3, 4, 5, 6); q = np.clip(t / zone, 0, 1) * tiers; k = np.minimum(q.astype(int), tiers - 1); f = q - k
    for i in range(tiers):
        g0, g1 = i / tiers, (i + 1) / tiers; mixr = lambda g: (1 - g) * R0 + g * R1 + (0 if g == 0 else 0); a0, a1 = mixr(g0), mixr(g1) - (.0 if i == tiers - 1 else .10); a0 = a0 - (.10 if i else 0)
        c = ((th / (pi / 8) + 1) / 2 * n[i]) % 1 * 2 - 1; arch = .10 + .74 * (1 - np.abs(c) ** 1.7) ** .8; hollow = .10 * (1 - c * c) * ss(0, .25, f); step = ss(arch - .05, arch + .05, f); r = np.where((k == i) & (t < zone), a0 + hollow * (1 - step) - (a0 - a1) * step, r)
    s = np.clip((t - zone) / (1 - zone), 0, 1); c0, Rr = 1.05, 6.55 + 1.05; a = s * math.acos((c0 + .95) / Rr); h = ZS + Rr * np.sin(a) * (ZT - ZS) / (Rr * math.sin(math.acos((c0 + .95) / Rr))); rr = -c0 + Rr * np.cos(a)
    d = np.full(np.shape(t), 9.0)      # two families of ribs cross and make the stars
    for sgn in (1, -1):
        w = (th + sgn * s * pi * .5) % (pi / 8); d = np.minimum(d, np.minimum(w, pi / 8 - w) * rr)
    w = th % (pi / 8); rib = strap(d, .055, .03) * ss(0, .02, s) * ss(0, .03, 1 - s); field = strap(np.abs((s * 22) % 1 - .5), .06, .05) * .0
    return np.where(t < zone, r, rr - .085 * rib), np.where(t < zone, z, h), rib

def heaven(nx=1500, ny=2400):          # the dome is painted as the night: gold ribs over a green nearly black. Its stars are the real ones, set by sky.py
    th, s = np.meshgrid((np.linspace(0, 1, nx) * 2 - 1) * pi / 8, np.linspace(0, 1, ny)); r, z, rib = dome_r(th, .30 + s * .70)
    m = ss(.35, .7, rib)[..., None]; return (np.array((.016, .034, .030)) * (1 - m) + np.array((.80, .54, .24)) * m).astype(np.float32)

# ————— the muqarnas. Al-Kashi's cells, built the way a plasterer builds them: on a lattice of points
# drawn in plan, each cell stands on two walls that meet in a crease and lets both lean forward until
# they close in one point; the walls of the next tier rise from the arches below. Painted for a sixteenth
# of the round and worn mirrored, so nothing is stretched and no joint is seen.
CELLS, RING = 10, 6.55                 # cells to a side of the octagon; radius at which the dome springs
ZQ = (9.06, 9.38, 9.70, 10.01, 10.29)  # where the first hoods spring, then the head of each tier
GQ = (0, .27, .53, .77, 1)             # how far each row of points has come forward, from the wall to the ring
LEAN, JAMB = math.radians(76), .26     # a hood rises straight for a quarter of its height, then leans in an arc of less than 90°, so its arch is pointed
def knot(i, h):                        # row i, half-step h (0 on the axis of a side, CELLS in the corner)
    if h > CELLS: x, y = knot(i, 2 * CELLS - h); c = math.sqrt(.5); return np.array((y - x, y + x)) * c      # past the corner: the next side
    a = h / CELLS * pi / 8; g = GQ[i] + (0 if i != 2 else -.06 if h % 4 == 0 else .06); return np.array((S8 * h / CELLS * (1 - g) + RING * math.sin(a) * g, A * (1 - g) + RING * math.cos(a) * g))
def hood(t): a = np.maximum(t - .2, 0) / .8 * LEAN; return (1 - np.cos(a)) / (1 - math.cos(LEAN)), np.minimum(t / .2, 1) * JAMB + (1 - JAMB) * np.sin(a) / math.sin(LEAN)   # forward, up

def wing(P, i, h):                     # half a cell: from its crease to its edge, with the piece of wall under it down to the arches of the tier below
    c, e = (h, h + 1) if h % 2 == (i + 1) % 2 else (h + 1, h); far = 2 * c - e
    p, s, s2 = knot(max(i - 1, 0), c), knot(i, e), knot(i, far); L = float(np.hypot(*(s - p))); low, top = i > 0, i < 4
    H0 = ZQ[i] - ZQ[i - 1] if low else 0.0; H = ZQ[i + 1] - ZQ[i] if top else 0.0; q = knot(i + 1, c) if top else p
    def side(d): n = np.array((-d[1], d[0])) / np.hypot(*d); return n if n @ p > 0 else -n
    n1, n2 = side(s - p), side(s2 - p); b = n1 + n2; b = b / (b @ n1)      # set back square to the wall, and along the bisector at the crease
    T = np.linspace(0, 1, 200); fa, fz = hood(T); D = float(np.hypot(*(q - (p + s) / 2))); M = np.r_[0, np.cumsum(np.hypot(np.diff(fa) * D, np.diff(fz) * H))]; full = H0 + M[-1]; ka, kz = hood(np.linspace(0, 1, 50)); bend = T >= .2; vb = H0 / full
    def split(u, v):                   # → height along the skin, forward, up
        z0 = -H0 + H0 * np.interp(u, fa[bend], fz[bend]) if low else 0 * u; w = v < vb if top else v < 2; m = np.where(w, z0 * (1 - v / max(vb, 1e-9)), (v - vb) / max(1 - vb, 1e-9) * M[-1]); t = np.interp(m, M, T) if top else 0 * m; a, z = hood(t); return m, np.where(w, 0, a), np.where(w, m, z * H)
    def f(u, v):
        m, a, z = split(u, v); X = p[:, None, None] + (s - p)[:, None, None] * u; X = X + (q[:, None, None] - X) * a
        rim = np.full(u.shape, 9.0)
        if low: rim = np.minimum(rim, np.min(np.hypot(u[..., None] * L * (1 - a[..., None]) - ka * L, m[..., None] + H0 - kz * H0), -1))
        if top: rim = np.where(m > 0, np.minimum(rim, (1 - u) * L * (1 - a)), rim)
        line = (1 - ss(.012, .017, np.abs(m + .016))) if low else 0; deep = np.where(m > 0, .034 * ss(.0, .007, rim), .012 * ss(.018, .025, rim) * (1 - line)) - .012 * line; w = b[:, None, None] * (1 - u) + n1[:, None, None] * u; lean = np.hypot(np.gradient(a, axis=1) * D, np.gradient(z, axis=1)) + 1e-9
        up = np.gradient(a, axis=1) * D / lean; out = np.gradient(z, axis=1) / lean if top else 1.0; X = X + w * deep * np.where(m > 0, out, 1); return X[0], X[1], ZQ[i] + z + deep * np.where(m > 0, up, 0)
    def light():                       # as few points as its lines need; the edge has the same points on both sides
        K = 8; X, U, V, Q = [], [], [], []; tk = np.r_[0, np.linspace(.2, 1, K + 1)]; ta, tz = hood(tk); add = lambda xy, z, u, m: (X.append((*xy, z)), U.append(u), V.append((m + H0) / full))
        if low:
            add(p, ZQ[i], 0, 0)
            for a, z in zip(ta[1:], tz[1:]): add(p + (s - p) * a, ZQ[i - 1] + H0 * z, a, -H0 + H0 * z)
            Q += [(0, k + 1, k + 2, k + 2) for k in range(K)]
        if top:
            o = len(X)
            for a, z, m in zip(ta, tz, np.interp(tk, T, M)): add(p + (q - p) * a, ZQ[i] + H * z, 0, m); add(s + (q - s) * a, ZQ[i] + H * z, 1, m)
            Q += [(o + 2 * k, o + 2 * k + 1, o + 2 * k + 3, o + 2 * k + 2) for k in range(K + 1)]
        return np.array(X), np.array(U, float), np.array(V), np.array(Q)
    P.add(f, (44, 96), (1, 1), 'stone', (L, full), lambda m: np.array((0, 0, 5.0)) - m, FINE); P.p[-1].update(chart=lambda u, v: (u, (split(u, v)[0] + H0) / full), mesh=light, twin=True)
FINE = 1.6                             # texels, against the walls

def muqarnas(P):
    for i in range(5):
        for h in range(CELLS): wing(P, i, h)
    def star(u, v):                    # the small ceiling between the last points and the ring
        a = u * pi / 8; h = np.minimum((u * CELLS).astype(int), CELLS - 1); k = np.array([knot(4 - j % 2, j) for j in range(CELLS + 1)]); p, q = k[h], k[h + 1]; d = np.stack([np.sin(a), np.cos(a)], -1); e = q - p
        r = (p[..., 0] * e[..., 1] - p[..., 1] * e[..., 0]) / (d[..., 0] * e[..., 1] - d[..., 1] * e[..., 0]); r = r + (RING - .03 - r) * v; return r * d[..., 0], r * d[..., 1], ZQ[4] + 0 * r
    P.add(star, (CELLS * 12, 8), (CELLS, 1), 'stone', (2.6, .42), (0, 0, -1), FINE); P.p[-1]['twin'] = True
    # a gilt fillet, from which the dome springs
    p, L, n = along([(RING - .03, ZQ[4]), (RING - .055, ZQ[4] + .012), (RING - .055, ZQ[4] + .036), (RING - .03, ZQ[4] + .05), (RING + .01, ZS)]); P.add(lambda u, v: (p(v)[0] * np.sin(u * pi / 8), p(v)[0] * np.cos(u * pi / 8), p(v)[1]), (60, 24), (10, n - 1), 'brass', (2.6, L), lambda m: np.array((0, 0, 9.0)) - m, FINE); P.p[-1]['twin'] = True
    # under each of the first hoods a window: pierced plaster with the morning behind it
    w, z0 = S8 / CELLS, ZM - .02; O = Arch(.172, z0, 8.76, .10); DRAW['glow:qamariyya'] = image('qamariyya', qamariyya(O))
    def corners(u, v):                 # the light wall must own its two upper corners, or a black chink opens above every window
        k = 2 * (O.spring - O.base) / O.length; at = np.linspace(0, 1, 17)
        for q in (k, k + .5 * (1 - k)):
            for t in (q / 2, 1 - q / 2): at[np.argmin(np.abs(np.linspace(0, 1, 17) - t))] = t
        return at[np.rint(u * 16).astype(int)], v
    for h in range(1, CELLS, 2):
        c = S8 * h / CELLS; place = lambda a, z, d, c=c: (c + a, A + d, z)
        def wall(u, v, place=place): y0, z0_ = O.at(u, .0); y1, z1 = outline_rect(O, w, ZQ[0], u); y, z = y0 + (y1 - y0) * v, z0_ + (z1 - z0_) * v; g = np.hypot(y - y0, z - z0_); return place(y, z, -.014 * ss(.0, .006, g) * (1 - ss(.026, .034, g)) + 0 * u)
        flat = lambda u, v, place=place: place(*[p + (q - p) * v for p, q in zip(O.at(u, 0), outline_rect(O, w, ZQ[0], u))], 0 * u)
        P.add(wall, (120, 40), (16, 1), 'stone', (O.length * 1.2, .20), (0, -1, 0), FINE); P.p[-1].update(plain=flat, warp=corners, twin=True)
        P.add(lambda u, v, place=place: place(*O.at(u, -.03 * v), .13 * v), (80, 16), (16, 1), 'stone', (O.length, .135), lambda m, c=c: np.array((c, A, 8.6)) - m, 1.2); P.p[-1]['twin'] = True
        def pane(u, v, place=place): z = z0 + v * (O.top - .03 - z0); r = O.R - .03; x = np.where(z < O.spring, O.w - .03, -O.c + np.sqrt(np.maximum(r * r - np.maximum(z - O.spring, 0) ** 2, O.c ** 2))); return place(x * (2 * u - 1), z, .13 + 0 * u)
        P.add(pane, (10, 40), (1, 12), 'glow:qamariyya', (2 * O.w - .06, O.top - .03 - z0), (0, -1, 0), 2.4); P.p[-1].update(own=lambda u, v, pane=pane, c=c: ((pane(u, v)[0] - c) / (2 * O.w) + .5, v), twin=True); P.p[-1]['chart'] = P.p[-1]['own']

def qamariyya(O, nx=300):              # eight-fold stars, the light paler above and golden towards the sill
    w, h = 2 * O.w, O.top - .03 - O.base; ny = int(nx * h / w); y, x = np.meshgrid((np.arange(ny) + .5) / ny * h, ((np.arange(nx) + .5) / nx - .5) * w, indexing='ij'); cell = .17
    d = girih(x / cell * 2, y / cell * 2); o = ss(.10, .15, d); k = (y / h)[..., None]; col = np.array((1, .66, .34)) * (1 - k) + np.array((1, .90, .74)) * k; return o[..., None] * col * GLOW
GLOW, HEAVEN = 1.6, 1.0

def make_dome():
    P = Part('dome'); P.gap, P.lap = 12, 1.0002; IN = (0, -1, 0); R = lambda a, z, d: (a, A + d, z); C = (0, 0, 3)
    DRAW['img:star'] = image('star', disc_floor()); P.add(lambda u, v: ((u * 2 - 1) * v * S8, v * A, 0 * u), (30, 30), (2, 8), 'img:star', (2 * S8, A), (0, 0, 1), 1.0); P.p[-1]['floor'] = 1
    P.p[-1]['own'] = lambda u, v: ((( u * 2 - 1) * v + 1) / 2, v)
    opening(P, R, IN, GATE, .5, S8, ZD, ('stone', 'stone'), (.14, .46), cx=(0, A, 2.2))
    for s in (-1, 1):                  # a slender engaged column in each corner of the octagon
        c0 = np.array([s * (S8 - .02), A - .05]); rr = .19
        def shaft(u, v, c0=c0, s=s):
            z = .46 + v * (ZD - .46 - .55); a = (u - .5) * pi; tw = .011 * np.cos(a * 12 + z * 4.2); q = rr + tw; ang = -pi / 2 - s * pi / 8 * 1.0 + (u - .5) * pi * .82; return c0[0] + q * np.cos(ang), c0[1] + q * np.sin(ang), z
        if s == 1: P.add(shaft, (90, 700), (10, 1), 'stone', (.5, ZD - 1.0), lambda m, c0=c0: np.stack([m[:, 0] - c0[0], m[:, 1] - c0[1] , 0 * m[:, 2]], -1), .9)
        for prof, mat in (([(.30, 0), (.30, .30), (.25, .33), (.26, .37), (.22, .40), (.19, .46)], 'dado'), ([(.19, ZD - .55), (.23, ZD - .53), (.23, ZD - .48), (.20, ZD - .46), (.22, ZD - .30), (.30, ZD - .10), (.32, ZD - .08), (.32, ZD)], 'brass')) if s == 1 else ():   # its neighbour brings the other
            p, L, n = along(prof); P.add(lambda u, v, p=p, c0=c0, s=s: (c0[0] + p(v)[0] * np.cos(-pi / 2 - s * pi / 8 + (u - .5) * pi * .86), c0[1] + p(v)[0] * np.sin(-pi / 2 - s * pi / 8 + (u - .5) * pi * .86), p(v)[1]), (40, 40), (8, n - 1), mat, (.8, L), lambda m, c0=c0: np.stack([m[:, 0] - c0[0], m[:, 1] - c0[1], 0 * m[:, 2]], -1))
        a0, a1 = GATE.w + .02, S8 - .1
        run(P, lambda u, a, z, s=s: (s * (GATE.w + u * (S8 - GATE.w)), A + a, z), DADO, S8 - GATE.w, 'dado', IN, 20)
        P.add(lambda u, v, s=s: (s * (GATE.w), A - .05 + u * .55, v * Z0), (10, 10), (1, 1), 'dado', (.55, Z0), (-s, 0, 0))
    wide = lambda u, d: (u * 2 - 1) * (A + d) * T8
    prof = [(0, ZD), (-.04, ZD), (-.04, ZD + .05), (-.12, ZD + .12), (-.12, ZD + .15), (-.03, ZD + .17), (.0, ZD + .20)]
    run(P, lambda u, a, z: (wide(u, a), A + a, z), prof, 2 * S8, 'stone', lambda m: np.array((0, A - 1.5, ZD - .3)) - m, 80)
    ink = image('line', written()); DRAW['ink:line'] = ink
    P.add(lambda u, v: (wide(u, 0), A + 0 * u, ZD + .20 + v * (ZM - ZD - .30)), (60, 12), (1, 1), 'ink:line', (2 * S8, ZM - ZD - .30), IN, 1.0)
    prof = [(0, ZM - .10), (-.10, ZM - .08), (-.16, ZM - .03), (-.16, ZM + .02), (-.13, ZM + .03), (-.13, ZM - .02), (.1, ZM - .02)]
    run(P, lambda u, a, z: (wide(u, a), A + a, z), prof, 2 * S8, 'stone', lambda m: np.array((0, A - 1.5, ZM - .6)) - m, 80)
    muqarnas(P); inward = lambda m: np.array((0, 0, 9.5)) - m
    def upper(u, v): s = .30 + v * .70; th = u * pi / 8; r, z, _ = dome_r(th, s); return r * np.sin(th), r * np.cos(th), z
    DRAW['img:heaven'] = image('heaven', heaven()); P.add(upper, (260, 760), (10, 26), 'img:heaven', (2.3, 7.6), inward, HEAVEN); P.p[-1].update(own=lambda u, v: ((u + 1) / 2, v), twin=True)
    def calm(u, v): s = .30 + v * .70; th = u * pi / 8; r, z, rib = dome_r(th, s); r = r + .085 * rib; return r * np.sin(th), r * np.cos(th), z
    P.p[-1]['plain'] = calm
    P.add(lambda u, v: ((.95 - .12 * v) * np.sin((u * 2 - 1) * pi / 8), (.95 - .12 * v) * np.cos((u * 2 - 1) * pi / 8), ZT + v * .3), (20, 8), (4, 1), 'brass', (.75, .3), lambda m: np.array((0, 0, 1)) * m - m)
    # the dais
    p, L, n = along([(1.72, 0), (1.72, .13), (1.69, .15), (1.52, .15), (1.52, .30), (1.49, .32)]); P.add(lambda u, v: (p(v)[0] * np.sin((u * 2 - 1) * pi / 8), p(v)[0] * np.cos((u * 2 - 1) * pi / 8), p(v)[1]), (30, 40), (6, n - 1), 'dado', (1.35, L), lambda m: m * [1, 1, 0] + [0, 0, 1])
    P.add(lambda u, v: (1.49 * v * np.sin((u * 2 - 1) * pi / 8), 1.49 * v * np.cos((u * 2 - 1) * pi / 8), .32 + 0 * u), (20, 20), (6, 1), 'dado', (1.2, 1.49), (0, 0, 1))
    P.add(lambda u, v: ((1.30 + .025 * v) * np.sin((u * 2 - 1) * pi / 8), (1.30 + .025 * v) * np.cos((u * 2 - 1) * pi / 8), .324 + 0 * u), (20, 2), (6, 1), 'brass', (1.05, .03), (0, 0, 1))
    return P

def light_dome(main, mats):
    from mathutils import Matrix
    for k in range(1, 8):
        for d in (main.data, bpy.data.objects['twin'].data): o = bpy.data.objects.new(f'w{k}', d); o.matrix_world = Matrix.Rotation(tau * k / 8, 4, 'Z'); bpy.context.collection.objects.link(o)
    for k in range(8):
        a = tau * k / 8; M = Matrix.Rotation(a, 4, 'Z')
        c = bpy.data.lights.new('cove', 'AREA'); c.shape = 'RECTANGLE'; c.size, c.size_y, c.energy, c.color = 2 * S8 - .4, .05, 30, WARM; o = bpy.data.objects.new('cove', c); o.matrix_world = M @ Matrix.Translation((0, A - .12, ZM + .03)) @ Matrix.Rotation(pi - .35, 4, 'X'); bpy.context.collection.objects.link(o)
        for at, to, p, d in (((0, 3.2, 8.1), (0, A, 7.3), 150, 60), ((0, -5.6, 7.7), (0, 2.6, 13.9), 480, 72), ((0, 4.6, 7.4), (S8 - .2, A, 3.4), 210, 50), ((0, 4.6, 7.4), (-S8 + .2, A, 3.4), 210, 50), ((2.6, 5.9, 8.2), (-.6, 7.2, 9.9), 60, 95), ((-2.6, 5.9, 8.2), (.6, 7.2, 9.9), 60, 95)): spot(M @ __import__('mathutils').Vector(at), M @ __import__('mathutils').Vector(to), p, d, 1)
        for j in (-1, 0, 1): V = __import__('mathutils').Vector; t = pi / 12 * j; spot(M @ V((0, 0, 14.6)), M @ V((7.2 * math.sin(t), 7.2 * math.cos(t), 9.45)), 620, 15, .7, DAY, .22)      # daylight on the muqarnas, from where the oculus is
        X = quad((-2.6, A + .5, 0), (5.2, 0, 0), (0, 0, 6.3)); q = emit(f'wing{k}', X, (1, 1), (1, .80, .58), .16, (0, -1, 0)); q.matrix_world = M
    emit('sky', lambda u, v: (.84 * v * np.sin(u * tau), .84 * v * np.cos(u * tau), ZT + .3 + 0 * u), (48, 1), DAY, 34, (0, 0, -1))
    s = spot((0, 0, ZT + .1), (0, 0, 0), 1500, 40, .5, DAY, .5)
    # the watch that hangs here keeps some of the light from the floor
    X, uv, q = grid(dict(f=lambda u, v: (1.05 * np.sin(v * pi) * np.cos(u * tau), .5 * np.sin(v * pi) * np.sin(u * tau), 4.8 + 1.4 * np.cos(v * pi)), ref=lambda m: m - np.array((0, 0, 4.8)), move=None), (32, 16), (0, 0, 1, 1, False)); obj('watch', X, q, None, [material('dark')], None)

# ————— the end of a wing, and the wall that holds his portrait
END = Arch(1.75, Z0, 2.75, .5)
def make_end(portrait=False):
    P = Part('portrait' if portrait else 'end'); IN = (0, -1, 0); R = lambda a, z, d: (a, d, z); mid = (0, -1.2, 2.4)
    opening(P, R, IN, END, .42, W, 8.32, ('stone', 'plaster' if portrait else 'stone'), (.14, .52), cx=mid)
    run(P, lambda u, a, z: ((u * 2 - 1) * W, a, z), DADO, 2 * W, 'dado', IN); P.add(quad((-END.w, 0, Z0), (2 * END.w, 0, 0), (0, .42, 0)), (20, 6), (1, 1), 'dado', (2 * END.w, .42), (0, 0, 1))
    P.add(quad((-W, -.6, 0), (2 * W, 0, 0), (0, .6, 0)), (20, 6), (1, 1), 'dado', (2 * W, .6), (0, 0, 1), .5); P.p[-1]['floor'] = 1
    if portrait:
        back(P, R, IN, END, .42, 'plaster'); w, h, zc = PORT; F = [(0, .42), (0, .345), (.02, .325), (.045, .335), (.07, .305), (.10, .295), (.13, .32), (.13, .42)]
        for i in range(4):
            def bar(u, a, b, i=i): L = (h, w, h, w)[i]; O = (w, h, w, h)[i]; s = (u * 2 - 1) * (L + a); r = O + a; x, z = ((r, s), (-s, r), (-r, -s), (s, -r))[i]; return x, b, zc + z
            run(P, bar, F, 2 * (h, w, h, w)[i], 'brass', lambda m: np.array((0, -.8, zc)) - m, 60)
        P.add(quad((-w, .38, zc - h), (2 * w, 0, 0), (0, 0, 2 * h)), (4, 4), (1, 1), 'picture', (2 * w, 2 * h), IN, .06)
    else:
        def screen(): H = END.top - END.base; return lattice_image(900, 1100, 2 * END.w, H, .50, 5.2)
        DRAW['glow:screen'] = image('screen', np.swapaxes(screen(), 0, 1)); back2 = lambda u, v: (lambda a: (a[0] * v, a[1]))(END.at(u / 2 + .5))
        for s in (1, -1):
            f = lambda u, v, s=s: (s * back2(u, v)[0], .36 + 0 * u, back2(u, v)[1]); P.add(f, (120, 60), (40, 1), 'glow:screen', (END.top - END.base, END.w), IN, 1.0); P.p[-1]['own'] = lambda u, v, s=s: ((back2(u, v)[1] - END.base) / (END.top - END.base), (s * back2(u, v)[0] / END.w + 1) / 2)
    return P
PORT = (.98, 1.225, 2.62)              # half width, half height, centre: four by five
def light_end(main, mats):
    side = make_bay(); X, uv, q, mi, own, names = solid(side, 512, 'lo'); from mathutils import Matrix
    ms = [material(n, DRAW.get(n)) for n in names]; o0 = obj('bay', X, q, uv, ms, mi, own); o0.location = (0, -B - .0, 0); o1 = bpy.data.objects.new('bay2', o0.data); o1.matrix_world = Matrix.Translation((0, -B, 0)) @ Matrix.Diagonal((-1, 1, 1, 1)); bpy.context.collection.objects.link(o1)
    for s in (1, -1):
        spot((s * .5, -B / 2, ZC + .9), (s * (W + .3), -B / 2, 1.95), 190, 52, .85); c = bpy.data.lights.new('cove', 'AREA'); c.shape = 'RECTANGLE'; c.size, c.size_y, c.energy, c.color = B, .05, 34, WARM; o = bpy.data.objects.new('cove', c); o.location = (s * (W - .36), -B / 2, ZC + .225); o.rotation_euler = (pi, 0, pi / 2); bpy.context.collection.objects.link(o)
        spot((s * 1.6, -2.6, 5.0), (s * 1.9, 0, 3.2), 230, 70, 1)
    if main.name.startswith('portrait'): spot((0, -3.2, 5.6), (0, .4, 2.5), 420, 44, .8)
    emit('far', quad((-3.4, -B - .02, -.1), (6.8, 0, 0), (0, 0, 8.4)), (1, 1), (1, .85, .66), .14, (0, 1, 0))

# ————— the doors, seen from outside
DOOR = Arch(1.62, .0, 2.95, .55)
def make_door():
    P = Part('door'); IN = (0, -1, 0); R = lambda a, z, d: (a, d, z); mid = (0, -1.2, 2.4)
    opening(P, R, IN, DOOR, .30, 3.9, 7.4, ('stone', 'stone'), (.16, .62), cx=mid)
    for s in (-1, 1): run(P, lambda u, a, z, s=s: (s * (DOOR.w + u * (3.9 - DOOR.w)), a, z), DADO, 3.9 - DOOR.w, 'dado', IN)
    P.add(quad((-3.9, -5, 0), (7.8, 0, 0), (0, 5.3, 0)), (30, 20), (1, 1), 'dado', (7.8, 5.3), (0, 0, 1), .5); P.p[-1]['floor'] = 1
    for s in (-1, 1): P.p += leaf(s)
    return P
def leaf(s, d=.20):                    # one door: stars in the panels, brass at the edges and the ring to pull
    Q = Part('leaf'); IN = (0, -1, 0); H = DOOR.top - .02
    def f(u, v):
        a, z = DOOR.at(u / 2 + .5); x = np.maximum(a - .006, 0) * v; edge = np.minimum(np.minimum(x - .05, (a - .006) - x - .05), 9); rails = np.minimum.reduce([np.abs(z - q) - .075 for q in (.09, 1.02, 1.22, 2.92, 3.12)]); inn = np.minimum(edge, rails)
        h = strap(girih((x - DOOR.w / 2) / .27, (z - 2.07) / .27), .095, .05); g = ss(0, .015, inn); return s * x, d + .034 * g - .030 * h * ss(.02, .035, inn), z
    Q.add(f, (760, 340), (30, 3), 'wood', (DOOR.top, DOOR.w), IN, 1.15); Q.p[-1]['leaf'] = s
    def side(u, v): a, z = DOOR.at(u / 2 + .5); return s * (.004 + 0 * u), d + v * .09, u * H
    Q.add(side, (20, 4), (1, 1), 'wood', (H, .09), (-s, 0, 0)); Q.p[-1]['leaf'] = s
    for z in (.09, 1.02, 1.22, 2.92, 3.12):
        for i in range(7):
            x0 = .12 + i * (DOOR.w - .24) / 6
            Q.add(lambda u, v, x0=x0, z=z: (s * x0 + .024 * v * np.cos(u * tau), d - .016 * np.sqrt(np.clip(1 - v * v, 0, 1)), z + .024 * v * np.sin(u * tau)), (16, 6), (8, 2), 'brass', (.15, .03), IN, 1.6); Q.p[-1]['leaf'] = s
    Q.add(lambda u, v: (s * .19 + (.115 + .013 * np.cos(v * tau)) * np.cos(u * tau), d - .03 + .013 * np.sin(v * tau), 1.12 + (.115 + .013 * np.cos(v * tau)) * np.sin(u * tau)), (60, 12), (28, 6), 'brass', (.72, .08), lambda m, s=s: m - np.stack([s * .19 + .115 * (m[:, 0] - s * .19) / np.hypot(m[:, 0] - s * .19, m[:, 2] - 1.12), 0 * m[:, 0] + d - .03, 1.12 + .115 * (m[:, 2] - 1.12) / np.hypot(m[:, 0] - s * .19, m[:, 2] - 1.12)], -1), 1.6); Q.p[-1]['leaf'] = s
    return Q.p
def light_door(main, mats):
    for s in (-1, 1): spot((s * 2.2, -4.2, 7.6), (s * 2.0, 0, 4.2), 900, 92, 1); spot((s * .9, -3.6, 6.4), (s * .7, .2, 1.9), 620, 62, 1); spot((s * 1.4, -2.6, 5.6), (s * 1.2, -1.6, 0), 130, 80, 1)
    for s in (-1, 1): spot((s * .8, -2.3, .12), (s * .62, .2, 2.95), 130, 60, 1)      # from the floor: without these the arch leaves its shadow on the leaves, and they carry it with them when they open
    emit('sill', quad((-1.6, .32, .004), (3.2, 0, 0), (0, .3, 0)), (1, 1), WARM, 6, (0, 0, 1))

LOOKB = ((-.6, -2 * B + 1.2, 1.7), (.5, B, 2.3), 74, 960, 640)
ROOMS = {
 'bay': dict(make=make_bay, light=light_bay, look=[LOOKB, ((-1.2, B / 2, 1.75), (W, B / 2, 2.1), 66, 900, 700)]),
 'dome': dict(make=make_dome, light=light_dome, look=[((0, -7.2, 1.7), (0, 2, 4.2), 88, 760, 800), ((0, -3, 1.7), (0, 2, 12), 95, 800, 700), ((2.95, .15, 1.66), (3.89, 4.43, 12.3), 73.5, 960, 600), ((0, -4.7, 1.66), (0, -.7, 5.03), 73.5, 960, 600), ((1.5, 0, 4.6), (1.5, 7, 9.35), 38, 960, 640)]),
 'end': dict(make=make_end, light=light_end, look=[((0, -4.6, 1.7), (0, 0, 2.9), 70, 700, 760)]),
 'portrait': dict(make=lambda: make_end(True), light=light_end, look=[((0, -4.6, 1.7), (0, 0, 2.9), 70, 700, 760)]),
 'door': dict(make=make_door, light=light_door, look=[((0, -5.2, 1.7), (0, 0, 2.3), 62, 760, 820)]),
}
