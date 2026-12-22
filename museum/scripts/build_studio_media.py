"""The maker's own photographs of a reference, shown second to his photograph.

His Highness's photograph always comes first on a folio; these are the views behind it:
the watch, its dial, its movement, at the resolution the maker published. Only a reference
that matches the piece exactly is listed. Nothing is generated or retouched: each view is a
crop of the maker's file, set on the site's own near-black where the maker supplied a cut-out.

Outputs  dist/assets/studio/<slug>-<view>-{1600,800}.{avif,webp}, -160.webp (thumbnail)
         dist/assets/studio/light-<n>-{wide,tall}-*.{avif,webp}  (the home page's macro sequence)
         `studio` on each record in dist/watches.json
The originals are the makers' and are not kept in this public repository. Fetch the files
named in SOURCES into a folder, then, from museum/:
  python3 scripts/build_studio_media.py <folder> [slug …]     (with slugs: only their views)
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

DIST = Path(__file__).resolve().parents[1] / 'dist'
OUT = DIST / 'assets' / 'studio'
NIGHT = (14, 13, 12)

FRONT = ('الساعة', 'The watch')
DIAL = ('الميناء', 'The dial')
MOVE = ('الحركة', 'The movement')
CASE = ('العلبة', 'The case')

# slug -> maker, source page, views: (key, label, file, mode)
#   mode 'pack'            the maker's cut-out, whole, on night
#   mode ('head', f)       the same cut-out, closer: f = share of the watch's width kept
#   mode ('box', x, y, w)  a square crop, in fractions of the picture's width / height / width
SOURCES = {
    'patek-philippe-nautilus-perpetual-calendar-5740': ('Patek Philippe', 'https://www.patek.com/en/collection/nautilus/5740-1g-001', [
        ('front', FRONT, 'patek_5740_1', 'pack'), ('dial', DIAL, 'patek_5740_6', ('box', 0, .28, 1)),
        ('moon', ('أطوار القمر', 'The moon'), 'patek_5740_4', ('box', 0, .22, 1)), ('movement', MOVE, 'patek_5740_3', 'disc')]),
    'patek-philippe-perpetual-calendar-5270p-green': ('Patek Philippe', 'https://www.patek.com/en/collection/grand-complications/5270p-014', [
        ('front', FRONT, 'patek_5270_1', 'pack'), ('dial', DIAL, 'patek_5270_4', ('box', 0, .3, 1)),
        ('moon', ('أطوار القمر', 'The moon'), 'patek_5270_6', ('box', 0, .3, 1)), ('movement', MOVE, 'patek_5270_2', ('box', 0, .3, 1))]),
    'patek-philippe-perpetual-calendar-5271p-blue-sapphire': ('Patek Philippe', 'https://www.patek.com/en/collection/grand-complications/5271-11p-010', [
        ('front', FRONT, 'patek_5271_1', 'pack'), ('dial', DIAL, 'patek_5271_4', ('box', 0, .3, 1)),
        ('case', ('الياقوت الأزرق', 'The sapphires'), 'patek_5271_8', ('box', 0, .18, 1)), ('movement', MOVE, 'patek_5271_2', ('box', 0, .2, 1))]),
    'patek-philippe-calatrava-5326g-001': ('Patek Philippe', 'https://www.patek.com/en/collection/complications/5326g-001', [
        ('front', FRONT, 'patek_5326_1', 'pack'), ('dial', DIAL, 'patek_5326_4', ('box', 0, .22, 1)),
        ('case', CASE, 'patek_5326_6', ('box', 0, .2, 1)), ('movement', MOVE, 'patek_5326_2', ('box', 0, .22, 1))]),
    'patek-philippe-grand-complications-minute-repeater': ('Patek Philippe', 'https://www.patek.com/en/collection/grand-complications/5178g-012', [
        ('front', FRONT, 'patek_5178_8', ('box', 0, .2, 1)), ('dial', DIAL, 'patek_5178_4', ('box', 0, .12, 1)),
        ('case', ('الغيوشيه', 'The guilloché'), 'patek_5178_6', ('box', 0, .22, 1)), ('movement', MOVE, 'patek_5178_2', ('box', 0, .22, 1))]),
    'patek-philippe-grand-complications-110th-second-monopusher-chronograph': ('Patek Philippe', 'https://www.patek.com/en/collection/grand-complications/5470p-001', [
        ('front', FRONT, 'patek_5470_1', 'pack'), ('dial', DIAL, 'patek_5470_4', ('box', 0, .3, 1)),
        ('case', ('عُشر الثانية', 'The tenth'), 'patek_5470_6', ('box', 0, .1, 1)), ('movement', MOVE, 'patek_5470_2', ('box', 0, .2, 1))]),
    'audemars-piguet-royal-oak-extra-thin-jumbo-15202': ('Audemars Piguet', 'https://www.audemarspiguet.com/us/en/watch-collection/royal-oak/15202BC.OO.1240BC.01', [
        ('front', FRONT, 'ap542', 'pack'), ('dial', DIAL, 'ap542', ('head', .8))]),
    'audemars-piguet-royal-oak-jumbo-openworked-16204st': ('Audemars Piguet', 'https://www.audemarspiguet.com/us/en/watch-collection/royal-oak/16204ST.OO.1240ST.01', [
        ('front', FRONT, 'xwatch-662', 'pack'), ('dial', ('الحركة المفرّغة', 'The openwork'), 'xwatch-662', ('head', .8))]),
    'audemars-piguet-royal-oak-perpetual-calendar-white-ceramic-26579cb': ('Audemars Piguet', 'https://www.audemarspiguet.com/us/en/watch-collection/royal-oak/26579CB.OO.1225CB.01', [
        ('front', FRONT, 'ap510', 'pack'), ('dial', DIAL, 'ap510', ('head', .8))]),
    'rolex-gmt-master-ii-pepsi-126710blro': ('Rolex', 'https://www.rolex.com/watches/gmt-master-ii', [
        ('front', FRONT, 'rolex_m126710blro-0001_2025', 'pack'), ('dial', DIAL, 'rolex_m126710blro-0001_2025', ('head', .84))]),
    'rolex-gmt-master-ii-pepsi-meteorite-126719': ('Rolex', 'https://www.rolex.com/watches/gmt-master-ii', [
        ('front', FRONT, 'rolex_m126719blro-0002_2025', 'pack'), ('dial', ('ميناء النيزك', 'The meteorite'), 'rolex_m126719blro-0002_2025', ('head', .84))]),
    'richard-mille-rm-26-02-tourbillon-evil-eye': ('Richard Mille', 'https://www.richardmille.com/historical-models/rm-26-02-tourbillon-evil-eye', [
        ('dial', ('عين النار', 'The eye of fire'), 'rm2602', ('box', .12, 0, .69))]),
    'richard-mille-rm-68-01-tourbillon-cyril-kongo': ('Richard Mille', 'https://www.richardmille.com/historical-models/rm-68-01-tourbillon-cyril-kongo', [
        ('front', FRONT, 'rm6801', ('box', .155, 0, .69))]),
    'fp-journe-chronometre-a-resonance-platinum-grey': ('F.P. Journe', 'https://www.fpjourne.com', [
        ('front', FRONT, 'fpj_38mm_Chronometre_a_Resonance_Ref_RN_Platine_c6f78eb729', 'pack'),
        ('dial', DIAL, 'fpj_38mm_Chronometre_a_Resonance_Ref_RN_Platine_c6f78eb729', ('head', .92))]),
    'patek-philippe-world-time-minute-repeater-5531g': ('Patek Philippe', 'https://www.patek.com/en/collection/grand-complications/5531g-001', [
        ('dial', ('المينا المقصوصة', 'The enamel'), 'patek_5531_4', ('box', 0, .2, 1)), ('front', DIAL, 'patek_5531_3', ('box', .2, 0, .5625)),
        ('case', ('مزلاج الصوت', 'The slide'), 'patek_5531_6', ('box', 0, .2, 1)), ('back', ('المشبك', 'The clasp'), 'patek_5531_8', ('box', 0, .1, 1))]),
    'patek-philippe-aquanaut-5168g-khaki-green': ('Patek Philippe', 'https://www.patek.com/en/collection/aquanaut/5168g-010', [
        ('front', FRONT, 'patek_5168_0', 'pack'), ('dial', DIAL, 'patek_5168_5', ('box', 0, .24, 1)),
        ('case', CASE, 'patek_5168_3', ('box', 0, .3, 1)), ('movement', MOVE, 'patek_5168_1', ('box', 0, .2, 1))]),
    'patek-philippe-nautilus-5610-1p-50th-anniversary': ('Patek Philippe', 'https://www.patek.com/en/collection/nautilus/5610-1p-001', [
        ('front', FRONT, 'patek_5610_8', ('box', 0, .15, 1)), ('dial', DIAL, 'patek_5610_6', ('box', 0, .2, 1)),
        ('case', CASE, 'patek_5610_4', ('box', 0, .2, 1)), ('movement', MOVE, 'patek_5610_3', ('box', .3, 0, .5625))]),
    'fp-journe-tourbillon-souverain-gold-dial': ('F.P. Journe', 'https://www.fpjourne.com/', [
        ('front', FRONT, 'ts_front.png', 'pack'), ('dial', DIAL, 'ts_front.png', ('head', .92))]),
    'fp-journe-chronographe-fb': ('F.P. Journe', 'https://www.fpjourne.com/collections/tokyo-boutique-anniversary-series/retrospective-chronographe-fb', [
        ('front', FRONT, 'fb_front.png', 'pack'), ('dial', DIAL, 'fb_front.png', ('head', .92)), ('movement', MOVE, 'fb_back.png', ('head', .96))]),
}

# The home page's macro sequence: slug, wide file (desktop), tall file (phone)
LIGHT = [
    ('patek-philippe-nautilus-perpetual-calendar-5740', 'patek_5740_5', 'patek_5740_4'),
    ('patek-philippe-perpetual-calendar-5270p-green', 'patek_5270_5', 'patek_5270_4'),
    ('patek-philippe-grand-complications-minute-repeater', 'patek_5178_7', 'patek_5178_6'),
    ('richard-mille-rm-26-02-tourbillon-evil-eye', 'rm2602', None),
    ('patek-philippe-calatrava-5326g-001', 'patek_5326_5', 'patek_5326_4'),
    ('patek-philippe-perpetual-calendar-5271p-blue-sapphire', 'patek_5271_7', 'patek_5271_8'),
    ('patek-philippe-grand-complications-110th-second-monopusher-chronograph', 'patek_5470_3', 'patek_5470_2'),
]


def solid_box(im):
    """The watch itself, without the maker's floor shadow."""
    a = im.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    return a.getbbox()


def on_night(im):
    bg = Image.new('RGBA', im.size, NIGHT + (255,))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def square(im, mode):
    if mode in ('pack', 'disc') or mode[0] == 'head':
        im = im.convert('RGBA')
        x0, y0, x1, y1 = solid_box(im)
        w, h = x1 - x0, y1 - y0
        if mode == 'pack':
            side = round(max(w, h) * 1.08)
        elif mode == 'disc':
            side = round(max(w, h) * 1.14)
        else:
            side = round(w * mode[1])
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        if mode != 'pack' and mode != 'disc':
            cx = x0 + round(w * .48)     # the crown is not part of the dial's symmetry
        flat = Image.new('RGBA', (side, side), NIGHT + (255,))
        flat.alpha_composite(im.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)))
        return flat.convert('RGB')
    _, x, y, w = mode
    im = im.convert('RGB')
    side = min(round(im.width * w), im.height)
    left, top = round(im.width * x), min(round(im.height * y), im.height - side)
    return im.crop((left, top, left + side, top + side))


def save(im, stem, width, fmt):
    if width < im.width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if fmt == 'avif':
        im.save(OUT / f'{stem}.avif', 'AVIF', quality=62, speed=4)
    else:
        im.save(OUT / f'{stem}.webp', 'WEBP', quality=82, method=6)


# The watch beside him, re-set from the maker's own file. The archive collages carry it at
# 400 px; the maker's file is the same picture at three times the size. Where the two are
# the same picture they were registered (correlation above .9) and (scale, x, y) are those
# results, in the 400 x 800 half; the others are set to the same width and centre.
# His half of the picture is only enlarged, never sharpened, altered or regenerated.
SEAT = {
    'patek-philippe-perpetual-calendar-5270p-green': ('patek_5270_1', 0.28396, 200.2, 407.2, 994.5, 1483.5),
    'patek-philippe-nautilus-perpetual-calendar-5740': ('patek_5740_1', 0.27702, 200.2, 391.8, 969.5, 1532.5),
    'patek-philippe-perpetual-calendar-5271p-blue-sapphire': ('patek_5271_1', 0.26725, 200.2, 410.8, 993.5, 1480.5),
    'patek-philippe-calatrava-5326g-001': ('patek_5326_1', 0.26271, 200.0, 400.0, 998.5, 1537.5),
    'audemars-piguet-royal-oak-extra-thin-jumbo-15202': ('ap542', 0.31729, 202.1, 399.8, 1199.5, 959.5),
    'audemars-piguet-royal-oak-jumbo-openworked-16204st': ('xwatch-662', 0.29409, 207.1, 390.3, 1199.5, 960.0),
    'audemars-piguet-royal-oak-perpetual-calendar-white-ceramic-26579cb': ('ap510', 0.27764, 199.8, 399.8, 1199.0, 959.5),
    'rolex-gmt-master-ii-pepsi-126710blro': ('rolex_m126710blro-0001_2025', 0.26063, 200.0, 400.0, 1256.0, 1999.5),
    'rolex-gmt-master-ii-pepsi-meteorite-126719': ('rolex_m126719blro-0002_2025', 0.27423, 200.0, 400.0, 1255.5, 1998.0),
    'fp-journe-chronometre-a-resonance-platinum-grey': ('fpj_38mm_Chronometre_a_Resonance_Ref_RN_Platine_c6f78eb729', 0.34891, 196.8, 418.2, 1253.5, 1280.5),
}


def royal(item):
    slug, (file, scale, tx, ty, cx, cy) = item
    path = DIST / 'assets' / 'royal' / f'{slug}.webp'
    old = Image.open(path).convert('RGB')
    half = old.width // 2
    out = Image.new('RGBA', (1600, 1600), (0, 0, 0, 255))
    edge = 0                             # a collage's black border is not part of his photograph
    grey = old.convert('L')
    while edge < 24 and max(grey.crop((edge, 0, edge + 1, old.height)).getdata()) < 40:
        edge += 1
    if edge:                             # keep his proportions: take the same share off the height
        cut = round(edge * old.height / half / 2)
        old_half = old.crop((edge + 4, cut, half, old.height - cut))
    else:
        old_half = old.crop((0, 0, half, old.height))
    out.paste(old_half.resize((800, 1600), Image.LANCZOS), (0, 0))
    watch = Image.open(FOLDER / file).convert('RGBA')
    s = scale * 2
    watch = watch.resize((round(watch.width * s), round(watch.height * s)), Image.LANCZOS)
    left, top = round(tx * 2 - cx * s), round(ty * 2 - cy * s)
    panel = Image.new('RGBA', (800, 1600), (0, 0, 0, 255))
    panel.alpha_composite(watch, (max(left, 0), max(top, 0)), (max(-left, 0), max(-top, 0)))
    out.paste(panel, (800, 0))
    out.convert('RGB').save(path, 'WEBP', quality=88, method=6)
    return slug, 'royal', round(1 / scale, 2)


def view(job):
    src, stem, mode, = job
    sq = square(Image.open(src), mode)
    big = min(1600, sq.width)            # never larger than the maker's own file
    for w, tag in ((big, 1600), (800, 800)):
        save(sq, f'{stem}-{tag}', w, 'avif')
        save(sq, f'{stem}-{tag}', w, 'webp')
    save(sq, f'{stem}-160', 160, 'webp')
    return stem, sq.width


def light(job):
    n, wide, tall = job
    w = Image.open(wide).convert('RGB')
    if tall:
        t = Image.open(tall).convert('RGB')
    else:                                # a tall crop of the wide picture
        cw = round(w.height * 9 / 16)
        t = w.crop((round(w.width * .47) - cw // 2, 0, round(w.width * .47) - cw // 2 + cw, w.height))
    for im, tag, sizes in ((w, 'wide', (1920, 1200)), (t, 'tall', (1080, 640))):
        for s in sizes:
            save(im, f'light-{n}-{tag}-{s}', s, 'avif')
        save(im, f'light-{n}-{tag}-{sizes[1]}', sizes[1], 'webp')
    return f'light-{n}', w.size


FOLDER = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def main():
    folder, only = FOLDER, set(sys.argv[2:])
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = [(folder / f, f'{slug}-{key}', mode) for slug, (_, _, vs) in SOURCES.items() if not only or slug in only for key, _, f, mode in vs]
    with ProcessPoolExecutor() as ex:
        for r in ex.map(royal, [] if only else SEAT.items()):
            print(*r)
        for r in ex.map(view, jobs):
            print(*r)
        for r in ex.map(light, [(i + 1, folder / w, folder / t if t else None) for i, (_, w, t) in enumerate([] if only else LIGHT)]):
            print(*r)
    file = DIST / 'watches.json'
    data = json.loads(file.read_text())
    for w in data['watches']:
        s = SOURCES.get(w['slug'])
        if s:
            w['studio'] = {'maker': s[0], 'source': s[1], 'views': [{'key': k, 'ar': l[0], 'en': l[1]} for k, l, _, _ in s[2]]}
        else:
            w.pop('studio', None)
    file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
