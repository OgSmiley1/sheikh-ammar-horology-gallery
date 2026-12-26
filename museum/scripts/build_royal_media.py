"""Build the royal image set: every timepiece shown with H.H. Sheikh Ammar.

Outputs museum/dist/assets/royal/<slug>.webp (800x800) and writes
`royalImage` / `royalPairing` into museum/dist/watches.json.

Three kinds of source, never mixed up:
  diptych     archive split-screen collage (photo of His Highness | watch on black).
              Re-cut at the seam so the spotter badge that straddles it is dropped.
  photograph  a single photograph that already shows His Highness with the piece.
  portrait    no photograph of him with this piece exists in the archive, so an
              official portrait is set beside the maker's image. The site labels
              these honestly; the portrait never implies he is wearing the piece.

Nothing here retouches his face. Requires Pillow.  Run from the repo root:
  python3 museum/scripts/build_royal_media.py <slug> …
Name the slugs: a full rebuild also undoes the 1600 px watch halves build_studio_media.py set.
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / 'museum' / 'dist'
OUT = DIST / 'assets' / 'royal'
# Two output sizes, because the archive is two kinds of material.
#   ARCHIVE  the 29 split-screen collages arrive as 800 px files. Rendering them
#            larger would invent detail they do not contain, so they stay at 800.
#   NATIVE   the photographs and portraits come from 1080-1440 px originals. At 800
#            the person's half was being squeezed into 400 px; at 1200 it keeps 600,
#            which is what the lightbox actually enlarges.
ARCHIVE = 800
NATIVE = 1200
SIZE = ARCHIVE
HALF = SIZE // 2


def set_size(n):
    """Compose at n x n. The diptych crop boxes are absolute and were measured
    against the 800 px archive files, so those stay at ARCHIVE; everything else
    crops from its own source and scales cleanly."""
    global SIZE, HALF
    SIZE, HALF = n, n // 2
SEAM_CLEAR = 18  # the badge is a ~36px disc centred on the seam

# Mild unsharp mask: the archive is social-media-resolution source material (soft,
# re-compressed JPEGs). This counters that softness at output; it does not touch,
# retouch or alter the content of any photograph of His Highness.
SHARPEN = ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2)

# Person-panel crop box inside the 400x800 left half, where the default crops badly.
PERSON_CROP = {
    # a child stands in the left of this frame; keep only His Highness
    # (the box starts where the child's face ends, so the watch on his wrist stays in frame)
    'patek-philippe-world-time-5230g-013-manama': (96, 0, 400 - SEAM_CLEAR, 800),
    # a second man stands at the left edge
    'richard-mille-rm-67-02-alexis-pinturault': (120, 20, 400 - SEAM_CLEAR, 544),
}

# Maker images whose background removal left edge streaks: frame the watch by hand
# (fractions of width/height).
WATCH_BOX = {
    'patek-philippe-grand-complications-minute-repeater': (0.12, 0.0, 0.735, 0.93),
    'patek-philippe-grand-complications-110th-second-monopusher-chronograph': (0.14, 0.0, 0.81, 0.92),
    'audemars-piguet-royal-oak-perpetual-calendar-rd2-ultra-thin': (0.08, 0.0, 0.855, 1.0),
    'patek-philippe-aquanaut': (0.15, 0.0, 0.79, 0.95),
    'fp-journe-ffc-francis-ford-coppola-calibre-13003': (0.41, 0.08, 0.61, 0.97),
}

# 'cut': the watch beside him stands whole on black, never on a blurred copy of the photograph.
# The seven outlines are kept with their transparency in source-media/cut/<slug>.webp.
PHOTOGRAPHS = {
    # owner-supplied 7 Dec 2026 (celebwatchspotter-style post): His Highness wearing the
    # piece | the maker's clean studio render. Person box stops short of the pasted price
    # badge and the oversized marketing watch graphic at the left of the source frame.
    'xhevdet-rexhepi-minute-inerte': ('museum/source-media/xhevdet-rexhepi-minute-inerte-sheikh-ammar.jpg', ('split', [((462, 100, 1080, 764), 430), ((420, 1092, 688, 1336), 364)], (0.4, 0.25), None, 'cut')),
    'rolex-daytona-diw-motley-carbon': ('museum/dist/assets/watches/rolex-daytona-diw-motley-carbon.webp', ('split', [((232, 0, 660, 368), 344), ((100, 535, 350, 815), 450)], (0.5, 0.0), None, 'cut')),
    # Third-party composites lay the maker's render over His Highness. Re-cut each as a
    # diptych so the render never covers him and the watch is shown whole beside him.
    # owner-supplied 2 Oct 2026: His Highness wearing each piece, the maker's image of the
    # same piece beside him. Boxes stop short of every publisher mark, label and price.
    'fp-journe-tourbillon-souverain': ('museum/source-media/fp-journe-tourbillon-souverain-jade-sheikh-ammar.jpg', ('split', (0, 0, 700, 1220), (0.0, 0.3), (760, 150, 1440, 1220), 'contain')),
    'patek-philippe-calatrava': ('museum/source-media/patek-5278-horse-sheikh-ammar.jpg', ('split', (420, 140, 1080, 1250), (0.1, 0.3), None, 'cut')),
    'patek-philippe-grand-complications-110th-second-monopusher-chronograph': ('museum/source-media/patek-5470p-sheikh-ammar.jpg', ('split', (495, 60, 1080, 1270), (0.0, 0.3), 'museum/dist/assets/studio/patek-philippe-grand-complications-110th-second-monopusher-chronograph-front-1600.webp', 'cut')),
    'patek-philippe-grand-complications-minute-repeater': ('museum/source-media/patek-5178g-sheikh-ammar.jpg', ('split', [((455, 0, 1080, 672), 430), ((345, 1105, 557, 1298), 364)], (0.0, 0.3), None, 'cut')),
    # both boxes stop short of the publisher mark in the lower right
    # His face and the watch on his wrist cannot share one box without the publisher's pasted
    # render, so the panel stacks two cuts of the same photograph: face above, wrist below.
    'artisans-de-geneve-andrea-pirlo-rolex-submariner': ('museum/dist/assets/watches/andrea-pirlo-submariner.jpg', ('split', [((230, 20, 640, 560), 430), ((640, 560, 1000, 960), 364)], (0.5, 0.3), None, 'cut')),
    # one photograph, re-cut as a diptych: His Highness (right of frame) | the dragon dial (left)
    'rolex-6100-chinese-dragon-cloisonne': ('museum/dist/assets/watches/rolex-6100-sheikh-original.jpg', ('split', (480, 0, 1262, 835), (0.62, 0.3), None, 'cut')),
    # owner-supplied clean original, 26 Sept 2026: no publisher mark, no pasted render
    # the piece is too small on his wrist to read, so its plate stands beside him
    'lederer-cic-39-inverto-titanium': ('museum/source-media/lederer-cic-39-sheikh-ammar-clean.jpg', ('split', (0, 250, 820, 1890), (0.5, 0.3), 'museum/dist/assets/plates/lederer-cic-39-inverto-titanium.webp', 'contain')),
    # owner-supplied 26 Sept 2026. His Highness with the piece on his wrist | the maker's
    # render from the same post. Both boxes stop short of the price badge and publisher mark.
}

# Owner-supplied 22 Dec 2026. Each source is his half of the frame only, already clear of every
# publisher mark, name strip and price; the watch beside him is the record's own displayImage,
# whole, on black. Boxes are (left, top, right, bottom) at 1:2; a list stacks two cuts of the one
# photograph (face above, wrist below) where another person stands between them.
WORN = {
    'fp-journe-chronographe-fb': (0, 0, 510, 1020),
    'patek-philippe-aquanaut-travel-time-5650g-advanced-research': (95, 0, 560, 930),
    'patek-philippe-aquanaut-5168g-khaki-green': (55, 0, 520, 930),
    'patek-philippe-world-time-minute-repeater-5531g': [((28, 0, 318, 312), 430), ((118, 480, 558, 880), 364)],
    'patek-philippe-nautilus-5711-1a-olive-green': (60, 0, 525, 930),
    'patek-philippe-perpetual-calendar-chronograph-2499': (95, 0, 490, 790),
    'patek-philippe-minute-repeater-tourbillon-3939hp': (0, 0, 465, 930),
    'patek-philippe-minute-repeater-tourbillon-perpetual-calendar-5016p': (125, 0, 590, 930),
    'patek-philippe-nautilus-5610-1p-50th-anniversary': (70, 0, 535, 930),
    'patek-philippe-split-seconds-chronograph-5959p': (120, 0, 585, 930),
    'patek-philippe-chronograph-1463-tasti-tondi': (70, 0, 535, 930),
    'cartier-crash-skeleton-platinum': [((10, 0, 500, 527), 430), ((35, 946, 365, 1246), 364)],
    'fp-journe-tourbillon-souverain-gold-dial': (0, 98, 537, 1172),
    'akrivia-ak-06-steel': (0, 74, 500, 1074),
    'rolex-daytona-6241-champagne-paul-newman': (10, 40, 511, 1042),
    # found 26 Dec 2026 in public posts and an article; each source is already cut 1:2 to his half
    'audemars-piguet-royal-oak-perpetual-calendar-blue-ceramic-26579cs': (0, 0, 540, 1080),
    'rolex-centregraph-3346': (0, 0, 417, 834),
    'rolex-day-date-36-puzzle-128235': (0, 0, 436, 872),
    'fp-journe-centigraphe-souverain-platinum': (0, 0, 655, 1310),
    'simon-brette-chronometre-artisans-titanium': (0, 0, 735, 1470),
    'patek-philippe-perpetual-calendar-split-seconds-5004a': [((30, 40, 510, 556), 430), ((105, 946, 415, 1228), 364)],
}


def cut_panel(src):
    w = Image.open(src)
    if 'A' in w.getbands():
        w = w.convert('RGBA'); w = w.crop(w.getchannel('A').getbbox())
        flat = Image.new('RGB', w.size); flat.paste(w.convert('RGB'), (0, 0), w.getchannel('A')); w = flat
    else:                                # a maker's cut-out on the site's near-black
        w = w.convert('RGB'); mask = w.convert('L').point(lambda v: 255 if v > 26 else 0).filter(ImageFilter.MedianFilter(9))
        w = w.crop(mask.getbbox()); w = w.point(lambda v: max(0, round((v - 15) * 255 / 240)))
    k = min((HALF - 48) / w.width, (SIZE - 130) / w.height)
    w = w.resize((round(w.width * k), round(w.height * k)), Image.LANCZOS)
    out = Image.new('RGB', (HALF, SIZE)); out.paste(w, ((HALF - w.width) // 2, (SIZE - w.height) // 2)); return out


def worn(slug, boxes, watch):
    im = Image.open(ROOT / 'museum' / 'source-media' / f'{slug}-sheikh-ammar.jpg').convert('RGB')
    out = Image.new('RGB', (SIZE, SIZE))
    y = 0
    for box, h in boxes if isinstance(boxes, list) else [(boxes, 800)]:
        h = round(h * SIZE / 800)
        out.paste(cover(im.crop(box), HALF, h), (0, y)); y += h + 6
    w = Image.open(watch).convert('RGB')
    k = min((HALF - 48) / w.width, (SIZE - 130) / w.height)
    w = w.resize((round(w.width * k), round(w.height * k)), Image.LANCZOS)
    out.paste(w, (HALF + (HALF - w.width) // 2, (SIZE - w.height) // 2))
    return out


# (source, pre-crop box as fractions or None, cover focus). Nine distinct framings of
# four photographs; main() refuses to build if any two come out alike.
# sheikh-portrait-2 is head-and-shoulders, so it yields only one framing. Never mirror.
# Ordered so the distinct photographs are spent first. The archive holds only four
# of them, and the pairings are assigned round-robin, so the first four pairings now
# each get a different photograph instead of the first two photographs carrying six
# of seven between them. PORTRAIT_REUSE below holds the rest honest.
PORTRAITS = [
    ('museum/dist/images/sheikh/sheikh-portrait-1.webp', None, (0.5, 0.35)),
    ('museum/dist/images/sheikh-examining-watches.webp', None, (0.5, 0.5)),
    ('museum/dist/images/sheikh/sheikh-portrait-2.jpg', None, (0.45, 0.5)),
    # owner-supplied 26 Sept 2026: His Highness reading a watch book
    ('museum/source-media/sheikh-ammar-reading-watch-book.jpg', (0.4, 0.12, 0.95, 0.85), (0.5, 0.3)),
    ('museum/dist/images/sheikh/sheikh-portrait-1.webp', (0.0, 0.05, 0.78, 0.8), (0.55, 0.3)),
    ('museum/dist/images/sheikh-examining-watches.webp', (0.22, 0.04, 0.82, 0.72), (0.5, 0.35)),
    ('museum/dist/images/sheikh/sheikh-portrait-2.jpg', (0.05, 0.0, 0.85, 0.72), (0.5, 0.3)),
    ('museum/dist/images/sheikh/sheikh-portrait-1.webp', (0.1, 0.0, 0.95, 0.6), (0.5, 0.2)),
    ('museum/dist/images/sheikh-examining-watches.webp', (0.3, 0.02, 0.78, 0.46), (0.5, 0.4)),
    ('museum/dist/images/sheikh/sheikh-portrait-1.webp', (0.0, 0.25, 1.0, 1.0), (0.5, 0.2)),
]
# No single photograph may stand in for more than this many pairings. The dhash check
# below only proves two framings differ; it cannot tell that they are the same picture.
PORTRAIT_REUSE = 2


def cover(im, w, h, focus=(0.5, 0.5)):
    scale = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    x = round((im.width - w) * focus[0])
    y = round((im.height - h) * focus[1])
    return im.crop((x, y, x + w, y + h))


def contain_on_blur(im, w, h):
    back = cover(im, w, h).filter(ImageFilter.GaussianBlur(28))
    scale = min(w / im.width, h / im.height)
    fg = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    back.paste(fg, ((w - fg.width) // 2, (h - fg.height) // 2))
    return back


def desmear(im, bg, run=16, tol=40):
    """Background removal on some maker images smeared the watch's edge pixels out to
    the frame in horizontal streaks. A streak is a run of near-identical pixels that
    reaches the image edge; paint every such run back to the background."""
    im = im.copy()
    px = im.load()
    w, h = im.size
    near = lambda a, b: sum(abs(a[i] - b[i]) for i in range(3)) <= tol
    for y in range(h):
        for xs in (range(w - 1, 0, -1), range(0, w - 1)):
            xs = list(xs)
            step = -1 if xs[0] > xs[-1] else 1
            n = 0
            edge = px[xs[0], y]
            for x in xs:
                if near(px[x + step, y], edge):
                    n += 1
                else:
                    break
            if n >= run and not near(px[xs[0], y], bg):
                for x in xs[:n + 1]:
                    px[x, y] = bg
    return im


def trim_to_watch(im):
    """Crop a maker's image to the watch, ignoring flat background and edge artefacts."""
    rgb = im.convert('RGB')
    bg = rgb.getpixel((2, 2))
    px = rgb.load()
    w, h = rgb.size
    xs, ys = [], []
    for y in range(0, h, 3):
        for x in range(0, w, 3):
            p = px[x, y]
            if sum(abs(p[i] - bg[i]) for i in range(3)) > 60:
                xs.append(x); ys.append(y)
    if not xs:
        return rgb, bg
    xs.sort(); ys.sort()
    # trimmed percentiles so stray lines at the edges do not widen the box
    x0, x1 = xs[len(xs) // 50], xs[-len(xs) // 50 - 1]
    y0, y1 = ys[len(ys) // 200], ys[-len(ys) // 200 - 1]
    pad = 12
    return rgb.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad))), bg


def flatten(src):
    """Maker cut-outs carry their background-removal smears as half-transparent pixels.
    Keep only the solid watch and set it on black."""
    im = Image.open(src)
    if 'A' not in im.getbands():
        return im.convert('RGB')
    im = im.convert('RGBA')
    alpha = im.getchannel('A').point(lambda v: 255 if v >= 200 else 0)
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.new('RGB', im.size, (0, 0, 0))
    out.paste(im.convert('RGB'), (0, 0), alpha)
    return out


def watch_panel(slug, src):
    im = flatten(src)
    if slug in WATCH_BOX:
        f = WATCH_BOX[slug]
        watch = im.crop((round(f[0] * im.width), round(f[1] * im.height), round(f[2] * im.width), round(f[3] * im.height)))
        bg = watch.getpixel((2, 2))
    else:
        im = desmear(im, im.getpixel((2, 2)))
        watch, bg = trim_to_watch(im)
    watch = desmear(watch, bg)
    panel = Image.new('RGB', (HALF, SIZE), bg)
    scale = min((HALF - 40) / watch.width, (SIZE - 120) / watch.height)
    watch = watch.resize((round(watch.width * scale), round(watch.height * scale)), Image.LANCZOS)
    panel.paste(watch, ((HALF - watch.width) // 2, (SIZE - watch.height) // 2))
    return panel


def diptych(slug, src):
    im = Image.open(src).convert('RGB')
    person = im.crop(PERSON_CROP.get(slug, (0, 0, HALF - SEAM_CLEAR, SIZE)))
    person = cover(person, HALF, SIZE)
    watch = im.crop((HALF + SEAM_CLEAR, 0, SIZE, SIZE))
    canvas = Image.new('RGB', (SIZE, SIZE), (0, 0, 0))
    canvas.paste(person, (0, 0))
    canvas.paste(watch, (HALF + SEAM_CLEAR, 0))
    return canvas


def dhash(im):
    g = im.convert('L').resize((9, 8), Image.LANCZOS)
    px = list(g.tobytes())
    return [px[r * 9 + c] > px[r * 9 + c + 1] for r in range(8) for c in range(8)]


MIN_PORTRAIT_DISTANCE = 12  # of 64 bits; the pair that looked identical measured 2


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data_path = DIST / 'watches.json'
    data = json.loads(data_path.read_text())
    portrait_i = 0
    portrait_panels = []
    portrait_sources = []
    only = set(sys.argv[1:])             # name the slugs to build; with none, everything is rebuilt
    for w in data['watches']:
        slug = w['slug']
        if only and slug not in only:
            continue
        display = DIST / w['displayImage'].lstrip('/')
        archive = slug not in PHOTOGRAPHS and slug not in WORN and display.name.endswith('_800x.webp')
        set_size(ARCHIVE if archive else NATIVE)
        if slug in WORN:
            out = worn(slug, WORN[slug], display)
            pairing = 'photograph'
        elif slug in PHOTOGRAPHS:
            src, mode = PHOTOGRAPHS[slug]
            im = Image.open(ROOT / src).convert('RGB')
            if isinstance(mode, tuple) and mode[0] == 'split':
                _, person_box, focus, watch_box, *fit = mode
                out = Image.new('RGB', (SIZE, SIZE))
                if isinstance(person_box, list):  # stacked cuts of one photograph
                    y = 0
                    for box, h in person_box:  # heights are written for an 800 px frame
                        h = round(h * SIZE / 800)
                        out.paste(cover(im.crop(box), HALF, h, (0.5, 0.5)), (0, y)); y += h + 6
                else:
                    out.paste(cover(im.crop(person_box), HALF, SIZE, focus), (0, 0))
                fit_panel = contain_on_blur if fit == ['contain'] else cover
                if fit == ['cut']:
                    panel = cut_panel(ROOT / (watch_box or f'museum/source-media/cut/{slug}.webp'))
                elif isinstance(watch_box, tuple) and isinstance(watch_box[0], str):
                    other, box = watch_box
                    panel = fit_panel(Image.open(ROOT / other).convert('RGB').crop(box), HALF, SIZE)
                elif isinstance(watch_box, str):
                    plate, _ = trim_to_watch(Image.open(ROOT / watch_box).convert('RGB'))
                    plate = plate.resize((plate.width * 3, plate.height * 3), Image.LANCZOS)
                    panel = Image.new('RGB', (HALF, SIZE), plate.getpixel((2, 2)))
                    plate.thumbnail((HALF - 24, SIZE - 120), Image.LANCZOS)
                    panel.paste(plate, ((HALF - plate.width) // 2, (SIZE - plate.height) // 2))
                else:
                    panel = fit_panel(im.crop(watch_box), HALF, SIZE)
                out.paste(panel, (HALF, 0))
            elif isinstance(mode, tuple):
                out = im.crop(mode).resize((SIZE, SIZE), Image.LANCZOS)
            elif mode == 'contain':
                out = contain_on_blur(im, SIZE, SIZE)
            else:
                out = cover(im, SIZE, SIZE, (0.5, 0.0) if mode == 'cover-top' else (0.5, 0.5))
            pairing = 'photograph'
        elif archive:
            out = diptych(slug, display)
            pairing = 'photograph'
        else:
            # Owner's directive, 21 Dec 2026: every piece is shown in a photograph of His
            # Highness wearing that piece. A portrait set beside a watch he is not wearing is
            # no longer allowed; such records live in source-media/awaiting-photograph.json.
            raise SystemExit(f'{slug}: no photograph of His Highness wearing this piece — withdraw it')
            src, box, focus = PORTRAITS[portrait_i % len(PORTRAITS)]
            portrait_i += 1
            portrait_sources.append(src)
            source = Image.open(ROOT / src).convert('RGB')
            if box:
                source = source.crop((round(box[0] * source.width), round(box[1] * source.height), round(box[2] * source.width), round(box[3] * source.height)))
            person = cover(source, HALF, SIZE, focus)
            portrait_panels.append((slug, dhash(person)))
            out = Image.new('RGB', (SIZE, SIZE))
            out.paste(person, (0, 0))
            out.paste(watch_panel(slug, display), (HALF, 0))
            pairing = 'portrait'
        out = out.filter(SHARPEN)
        out.save(OUT / f'{slug}.webp', 'WEBP', quality=90, method=6)
        w['royalImage'] = f'/assets/royal/{slug}.webp'
        w['royalPairing'] = pairing
    from collections import Counter
    for photo, n in Counter(portrait_sources).items():
        if n > PORTRAIT_REUSE:
            raise SystemExit(f'one photograph stands in for {n} pairings (max {PORTRAIT_REUSE}): {photo}')
    for i, (a, ha) in enumerate(portrait_panels):
        for b, hb in portrait_panels[i + 1:]:
            d = sum(x != y for x, y in zip(ha, hb))
            if d < MIN_PORTRAIT_DISTANCE:
                raise SystemExit(f'portrait framings too alike ({d}/64): {a} / {b}')
    data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    counts = {}
    for w in data['watches']:
        counts[w['royalPairing']] = counts.get(w['royalPairing'], 0) + 1
    print('royal media built:', counts)


if __name__ == '__main__':
    main()
