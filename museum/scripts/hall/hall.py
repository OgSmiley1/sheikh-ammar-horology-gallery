"""The hall of The Exhibition: geometry, stone, brass and light, baked once with Cycles.

  python hall.py preview <bay|dome|end|portrait|door> out.png     one look, a minute
  python hall.py bake <part> <size> <samples> outdir              light painted into one texture + a light mesh
  python hall.py mesh <part> <size> outdir                        the light mesh again, for a texture already painted at that size

Needs `pip install bpy` (Blender as a module). Metres, z up. Every surface is a patch
P(u,v) with its own rectangle in the texture, so nothing is unwrapped by hand: Cycles sees a
fine mesh with the carving in it, the browser gets a coarse one with the same coordinates."""
import sys, os, json, math, struct
import numpy as np
import bpy

pi, tau = math.pi, math.tau
HERE = os.path.dirname(os.path.abspath(__file__))
W, B = 3.0, 4.8                       # half width of a wing, length of one bay
rng = np.random.default_rng(7)

# ————— drawing: girih as a distance field, letters from the museum's own outlines
def girih(x, y):
    """distance to the lines of an eight-fold star pattern; one star per 2×2 cell"""
    x = (x + 1) % 2 - 1; y = (y + 1) % 2 - 1
    c = math.cos(math.radians(67.5)); d = np.full(x.shape, 9.0)
    for k in range(8):
        a = math.radians(22.5 + 45 * k); d = np.minimum(d, np.abs(x * math.cos(a) + y * math.sin(a) - c))
    ox, oy = np.abs(x), np.abs(y); inside = np.maximum(np.maximum(ox, oy), (ox + oy) / math.sqrt(2)) <= 1
    sx, sy = 1 - ox, 1 - oy; m = math.sqrt(2) - 1; e = np.full(x.shape, 9.0)
    for k in range(4):
        for s in (-1, 1):
            a = math.radians(45 + 90 * k + s * 67.5); e = np.minimum(e, np.abs(sx * math.cos(a) + sy * math.sin(a) - m * math.sin(math.radians(22.5))))
    return np.where(inside, d, e)

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
strap = lambda d, w, e: 1 - ss(w - e, w + e, d)

# ————— pointed arch: two arcs, sprung from jambs; `d` moves the outline outward
class Arch:
    def __init__(s, w, base, spring, c): s.w, s.base, s.spring, s.c, s.R = w, base, spring, c, w + c
    def at(s, u, d=0.0):
        """u 0…1 from the left foot over the point to the right foot → (y, z)"""
        u = np.asarray(u, float); m = np.abs(u * 2 - 1); L1 = s.spring - s.base; R = s.R + d; phi = np.arccos(np.clip(s.c / R, -1, 1))
        L2 = s.R * math.acos(s.c / s.R); k = L1 / (L1 + L2); q = 1 - m              # q 0 at a foot, 1 at the point
        z1 = s.base + q / k * L1; a = np.clip((q - k) / (1 - k), 0, 1) * phi
        y = np.where(q < k, s.w + d, -s.c + R * np.cos(a)); z = np.where(q < k, z1, s.spring + R * np.sin(a))
        return np.sign(u - .5 + 1e-12) * np.maximum(y, 0), z
    @property
    def length(s): return 2 * ((s.spring - s.base) + s.R * math.acos(s.c / s.R))
    @property
    def top(s): return s.spring + math.sqrt(s.R ** 2 - s.c ** 2)

# ————— patches
class Part:
    gap, lap = 5, 1.0                  # texels between two patches; how far a slice reaches over its neighbour, so that no crack shows
    def __init__(s, name): s.name, s.p = name, []
    def add(s, f, hi, lo, mat, size, ref=None, k=1.0, move=None): s.p.append(dict(f=f, hi=hi, lo=lo, mat=mat, size=size, ref=ref, k=k, move=move)); return s
def loft(a, b): return lambda u, v: tuple(p + (q - p) * v for p, q in zip(a(u), b(u)))
def quad(o, U, V): return lambda u, v: tuple(o[i] + U[i] * u + V[i] * v for i in range(3))
def along(pts):                       # a moulding's profile as a function of its own length
    P = np.array(pts, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = L / L[-1]
    return (lambda v: (np.interp(v, t, P[:, 0]), np.interp(v, t, P[:, 1]))), L[-1], len(pts)

def pack(patches, size, gap=5):       # a skyline: each strip goes to the lowest place it fits, the density found by halving
    pad = gap / size
    def tryk(k):
        items = sorted(range(len(patches)), key=lambda i: (-min(patches[i]['size']) * patches[i]['k'], -max(patches[i]['size']) * patches[i]['k'])); sky = [(0.0, 1.0, pad)]; out = {}   # (x, width, height)
        for i in items:
            w, t = (max(patches[i]['size']) * patches[i]['k'] * k, min(patches[i]['size']) * patches[i]['k'] * k); turn = patches[i]['size'][0] < patches[i]['size'][1]; t = max(t, 6 / size); best = None
            for bw, bt, r in ((w, t, turn), (t, w, not turn)):
                W_, H_ = bw + pad, bt + pad
                for a in range(len(sky)):
                    x = sky[a][0]; y = 0; b = a
                    if x + W_ > 1 - pad: break
                    while b < len(sky) and sky[b][0] < x + W_ - 1e-12: y = max(y, sky[b][2]); b += 1
                    if y + H_ <= 1 and (best is None or (y + H_, x) < best[0]): best = ((y + H_, x), x, y, bw, bt, r)
            if best is None: return None
            _, x, y, bw, bt, r = best; out[i] = (x + pad, y, bw, bt, r); X1 = x + bw + pad; new = []
            for (sx, sw, sh) in sky:
                if sx < x: new.append((sx, min(sw, x - sx), sh))
                if sx + sw > X1: q = max(sx, X1); new.append((q, sx + sw - q, sh))
            new.append((x, bw + pad, y + bt + pad)); sky = sorted(n for n in new if n[1] > 1e-9)
        return out
    lo, hi = .001, 1.0
    for _ in range(26):
        m = (lo + hi) / 2
        if tryk(m): lo = m
        else: hi = m
    print(f'  {lo * size:.0f} px per metre'); return tryk(lo)

def grid(p, res, rect, light=False):  # the light mesh may lay its lines along the edges ('warp') and leave fine relief to the painting ('plain')
    nu, nv = res; u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij'); f = p['f']
    i = np.arange(nu)[:, None] * (nv + 1) + np.arange(nv)[None]; q = np.stack([i, i + nv + 1, i + nv + 2, i + 1], -1).reshape(-1, 4)
    if light and 'mesh' in p: X, u, v, q = p['mesh']()                    # drawn by hand, already in its chart
    else:
        if light: u, v = p['warp'](u, v) if 'warp' in p else (u, v); f = p.get('plain', f)
        X = np.stack([np.broadcast_to(np.asarray(c, float), u.shape) for c in f(u, v)], -1).reshape(-1, 3)
        if 'chart' in p: u, v = p['chart'](u, v)                          # the true shape laid flat, so that no texel is stretched
    if p['move']: X = np.stack(p['move'](*X.T), -1)
    x, y, w, t, turn = rect; s, r = (v, u) if turn else (u, v); uv = np.stack([x + s * w, y + r * t], -1).reshape(-1, 2)
    a, b, c = X[q[:, 0]], X[q[:, 1]], X[q[:, 2]]; d = X[q[:, 3]]; n = np.cross(c - a, d - b); mid = X[q].mean(1); ref = p['ref']
    to = (ref(mid) if callable(ref) else np.array(ref)) if ref is not None else np.stack([0 * mid[:, 0], mid[:, 1], 0 * mid[:, 2] + 2.2], -1) - mid
    if (n * to).sum() < 0: q = q[:, ::-1]
    return X, uv, q

# ————— stone, plaster, marble, brass
def material(name, img=None):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], out.inputs[0])
    geo = N.new('ShaderNodeNewGeometry')
    def noise(scale, detail=6, rough=.6, stretch=None):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        if stretch: mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(geo.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0])
        else: L.new(geo.outputs['Position'], n.inputs[0])
        return n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0]
    def ramp(fac, *stops):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = (*c, 1)
        L.new(fac, r.inputs[0]); return r.outputs[0]
    def bump(fac, dist):
        n = N.new('ShaderNodeBump'); n.inputs['Strength'].default_value = 1; n.inputs['Distance'].default_value = dist; L.new(fac, n.inputs['Height']); L.new(n.outputs[0], b.inputs['Normal'])
    rough, metal = .7, 0
    if name == 'stone': L.new(ramp(noise(2.3, 9, .62, (1, 1, 2.2)), (.25, (.50, .445, .37)), (.52, (.60, .545, .465)), (.8, (.69, .64, .555))), b.inputs[0]); bump(noise(34, 8, .7), .0022); rough = .62
    elif name == 'plaster': L.new(ramp(noise(1.7, 10, .66), (.25, (.016, .024, .021)), (.6, (.030, .043, .037)), (.85, (.050, .064, .054))), b.inputs[0]); bump(noise(22, 8, .7), .002); rough = .5
    elif name == 'dado': L.new(ramp(noise(1.6, 12, .72, (1, 1, 1.6)), (.3, (.012, .018, .016)), (.52, (.022, .034, .029)), (.575, (.12, .13, .11)), (.60, (.02, .031, .027)), (.8, (.03, .043, .037))), b.inputs[0]); rough = .22
    elif name == 'brass': b.inputs[0].default_value = (.62, .42, .19, 1); rough, metal = .42, .72
    elif name == 'wood': L.new(ramp(noise(3.2, 9, .6, (9, 9, .7)), (.3, (.060, .028, .013)), (.55, (.125, .062, .029)), (.8, (.20, .105, .050))), b.inputs[0]); bump(noise(26, 6, .6, (9, 9, .7)), .0015); rough = .42
    elif name == 'dark': b.inputs[0].default_value = (.02, .02, .02, 1)
    elif name == 'picture': b.inputs[0].default_value = (.10, .095, .09, 1)
    elif name.startswith('img:'):                                      # colours drawn by numpy, one texel to a point of the patch
        t = N.new('ShaderNodeTexImage'); t.image = img; uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'own'; L.new(uvn.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs[0]); rough = .3
        mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = .8; L.new(t.outputs[0], mul.inputs[6]); L.new(ramp(noise(1.1, 12, .74, (1, 1.5, 1)), (.28, (.62, .62, .62)), (.5, (.95, .95, .95)), (.56, (1.7, 1.65, 1.5)), (.6, (.95, .95, .95)), (.8, (1.25, 1.25, 1.25))), mul.inputs[7]); L.new(mul.outputs[2], b.inputs[0]); rough = .85 if name == 'img:heaven' else rough
    elif name.startswith('ink:'):                                       # gold letters on the dark band
        t = N.new('ShaderNodeTexImage'); t.image = img; uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'own'; L.new(uvn.outputs[0], t.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(t.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (.022, .034, .029, 1); mx.inputs[7].default_value = (.70, .48, .22, 1); L.new(mx.outputs[2], b.inputs[0]); bump(t.outputs[0], .012); rough = .4
    elif name.startswith('glow:'):                                      # daylight behind a lattice: the drawing says where
        t = N.new('ShaderNodeTexImage'); t.image = img; uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'own'; L.new(uvn.outputs[0], t.inputs[0]); b.inputs[0].default_value = (.46, .39, .30, 1); L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m

def image(name, a):                   # a: h×w×3 linear
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=True); px = np.ones((h, w, 4), np.float32); px[..., :3] = a; im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(px.ravel()); im.update(); return im

def emit(name, f, res, col, power, ref, one_sided=True):
    X, uv, q = grid(dict(f=f, ref=ref, move=None), res, (0, 0, 1, 1, False)); m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power; m.node_tree.links.new(e.outputs[0], o.inputs[0])
    return obj(name, X, q, None, [m], None)
def obj(name, X, q, uv, mats, mi, own=None):
    me = bpy.data.meshes.new(name); me.from_pydata(X.tolist(), [], q.tolist()); 
    for m in mats: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index', mi)
    if uv is not None:
        l = me.uv_layers.new(name='bake'); idx = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', idx); l.data.foreach_set('uv', uv[idx].ravel()); k = me.uv_layers.new(name='own'); k.data.foreach_set('uv', own[idx].ravel()); l.active = True; l.active_render = True
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

WARM, DAY = (1, .80, .60), (1, .95, .87)
def spot(at, to, power, deg, blend=.6, col=WARM, r=.05):
    l = bpy.data.lights.new('s', 'SPOT'); l.energy = power; l.color = col; l.spot_size = math.radians(deg); l.spot_blend = blend; l.shadow_soft_size = r; o = bpy.data.objects.new('s', l); o.location = at
    from mathutils import Vector
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
exec(open(os.path.join(HERE, 'rooms.py')).read())

def solid(part, size, res='hi'):      # one object of all a part's patches
    rects = pack(part.p, size, part.gap); Xs, uvs, qs, mi, own, names, n = [], [], [], [], [], [], 0
    for i, p in enumerate(part.p):
        X, uv, q = grid(p, p[res], rects[i]); U = np.meshgrid(np.linspace(0, 1, p[res][0] + 1), np.linspace(0, 1, p[res][1] + 1), indexing='ij'); o = np.stack(p['own'](*U) if 'own' in p else U, -1).reshape(-1, 2)
        if p['mat'] not in names: names.append(p['mat'])
        Xs.append(X); uvs.append(uv); own.append(o); qs.append(q + n); mi.append(np.full(len(q), names.index(p['mat']))); n += len(X)
    return np.concatenate(Xs), np.concatenate(uvs), np.concatenate(qs), np.concatenate(mi), np.concatenate(own), names

def scene(kind, size):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode, sc.render.threads = ('FIXED', int(os.environ['THREADS'])) if 'THREADS' in os.environ else ('AUTO', 0); sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 5; sc.cycles.glossy_bounces = 3; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.sample_clamp_indirect = 6
    DRAW.clear(); part = ROOMS[kind]['make'](); X, uv, q, mi, own, names = solid(part, size); mats = [material(n, DRAW.get(n)) for n in names]
    main = obj(kind, X, q, uv, mats, mi, own); half = [dict(p, move=lambda x, y, z: (-x, y, z)) for p in part.p if p.get('twin')]
    if half:                           # what is painted once and worn on both sides still has to stand in the light
        T = Part('twin'); T.p = half; X, uv, q, mi, own, names = solid(T, size); obj('twin', X, q, uv, [material(n, DRAW.get(n)) for n in names], mi, own)
    ROOMS[kind]['light'](main, mats); return part, main

def mend(part, size, png):             # corners tucked behind the next cell never saw the light: they take the tone of the plaster beside them, a little deeper, as a joint does
    im = bpy.data.images.load(png); im.colorspace_settings.name = 'Non-Color'; px = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(size, size, 4); g = part.gap // 2
    rects = pack(part.p, size, part.gap)
    for i, p in enumerate(part.p):
        x, y, w, t, _ = rects[i]
        if not p.get('twin') or p['mat'] != 'stone': continue
        a, b, c, d = max(int(x * size) - g, 0), max(int(y * size) - g, 0), int((x + w) * size) + g + 1, int((y + t) * size) + g + 1; C = px[b:d, a:c, :3]; bad = C.mean(-1) < .13
        for _ in range(3): q = np.pad(bad, 1); bad = bad | q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]
        F, k = C * ~bad[..., None], (~bad).astype(np.float32)
        while k.min() == 0 and k.max() > 0:
            Q, r = np.pad(F, ((1, 1), (1, 1), (0, 0))), np.pad(k, 1); n = r[:-2, 1:-1] + r[2:, 1:-1] + r[1:-1, :-2] + r[1:-1, 2:]; v = (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / np.maximum(n, 1)[..., None]; new = (k == 0) & (n > 0); F[new] = v[new]; k[new] = 1
        for _ in range(12): Q = np.pad(F, ((1, 1), (1, 1), (0, 0)), 'edge'); v = (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 4; F[bad] = v[bad]
        soft = bad.astype(np.float32)
        for _ in range(3): Q = np.pad(soft, 1, 'edge'); soft = (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:] + soft) / 5
        C[bad] = F[bad]; C *= (1 - .10 * soft)[..., None]
    im.pixels.foreach_set(px.ravel()); im.filepath_raw = png; im.file_format = 'PNG'; im.save()

if __name__ == '__main__':
    mode, kind = sys.argv[1:3]
    if mode == 'preview':
        scene(kind, 1024); sc = bpy.context.scene; sc.cycles.samples = int(os.environ.get('SPP', 40)); sc.cycles.use_denoising = True; c = bpy.data.cameras.new('c'); at, to, fov, w, h = ROOMS[kind]['look'][int(os.environ.get('LOOK', 0))]; c.angle = math.radians(fov); o = bpy.data.objects.new('c', c); o.location = at
        from mathutils import Vector
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); sc.camera = o; k = float(os.environ.get('K', 1)); sc.render.resolution_x, sc.render.resolution_y = int(w * k), int(h * k); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EV', 0)); sc.render.filepath = sys.argv[3]; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
    if mode == 'mesh': size, out = int(sys.argv[3]), sys.argv[4]; part = ROOMS[kind]['make']()
    if mode == 'bake':
        size, spp, out = int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; os.makedirs(out, exist_ok=True); part, main = scene(kind, size); sc = bpy.context.scene; sc.cycles.samples = spp; sc.cycles.use_denoising = False
        im = bpy.data.images.new('baked', size, size, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'
        for m in main.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        bpy.ops.object.select_all(action='DESELECT'); main.select_set(True); bpy.context.view_layer.objects.active = main
        b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = b.use_pass_diffuse = b.use_pass_glossy = b.use_pass_transmission = b.use_pass_emit = True; b.margin = max(4, size // 256); b.margin_type = 'EXTEND'; bpy.ops.object.bake(type='COMBINED')
        # the grain of the sampling is taken out by Open Image Denoise: the picture is photographed once more, flat
        for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
        m = bpy.data.materials.new('flat'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); t, e, o = N.new('ShaderNodeTexImage'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); t.image = im; t.interpolation = 'Closest'; K.new(t.outputs[0], e.inputs[0]); K.new(e.outputs[0], o.inputs[0])
        me = bpy.data.meshes.new('flat'); me.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)]); l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(m); bpy.context.collection.objects.link(bpy.data.objects.new('flat', me))
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; sc.camera = bpy.data.objects.new('c', c); sc.camera.location = (.5, .5, 1); bpy.context.collection.objects.link(sc.camera); sc.cycles.samples = 1; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.denoising_input_passes = 'RGB'
        sc.render.resolution_x = sc.render.resolution_y = size; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EV', .35)); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.join(out, kind + '.png'); bpy.ops.render.render(write_still=True); mend(part, size, sc.render.filepath)
    if mode == 'mend': mend(ROOMS[kind]['make'](), int(sys.argv[3]), sys.argv[4])
    if mode in ('bake', 'mesh'):
        # the light mesh: positions and texture coordinates in 16 bits, one block per moving piece
        rects = pack(part.p, size, part.gap); blocks = {}
        for i, p in enumerate(part.p):
            if p['mat'] == 'picture': continue
            X, uv, q = grid(p, p['lo'], rects[i], True); X = X * [part.lap, 1, 1]; L = blocks.setdefault('floor' if p.get('floor') else {None: 'body', 1: 'right', -1: 'left'}[p.get('leaf')], []); L.append((X, uv, q))
            if p.get('twin'): L.append((X * [-1, 1, 1], uv, q[:, ::-1]))
        head, body = {}, b''
        for name, L in blocks.items():
            n = 0; idx = []
            for X, uv, q in L: idx.append(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) + n); n += len(X)
            X, uv, idx = np.concatenate([l[0] for l in L]), np.concatenate([l[1] for l in L]), np.concatenate(idx); X = np.stack([X[:, 0], X[:, 2], -X[:, 1]], -1)      # y up, as the browser likes it
            tri = X[idx]; idx = idx[np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1) > 1e-9]; lo, hi = X.min(0), X.max(0); wide = n > 65535
            P16 = np.round((X - lo) / (hi - lo) * 65535).astype('<u2'); U16 = np.round(uv * 65535).astype('<u2'); I = idx.astype('<u4' if wide else '<u2').ravel(); head[name] = dict(n=int(n), i=int(len(I)), lo=lo.round(5).tolist(), size=(hi - lo).round(5).tolist(), wide=wide); body += P16.tobytes() + U16.tobytes() + I.tobytes(); body += b'\0' * (-len(body) % 4)
        j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); open(os.path.join(out, kind + '.bin'), 'wb').write(struct.pack('<I', len(j)) + j + body); print(kind, {k: (v['n'], v['i'] // 3) for k, v in head.items()})
