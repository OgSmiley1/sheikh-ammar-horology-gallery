"""The 29 archive collages, re-cut from the larger files their publisher still carries.

The repository's archive files are 800 px copies. The article they came from now carries the
same pictures at 1080 px (measured: the detail above 800 px is real, not an enlargement).
Framing is unchanged. The publisher's badge sits on the seam and is dropped with it.
Nothing here retouches, sharpens beyond the usual output mask, or invents any part of him.

The originals are not kept in this public repository. Save the article's pictures as
i1.jpg … i30.jpg in a folder, then from museum/:
  python3 scripts/build_archive_media.py <folder>
  node scripts/build-variants.mjs <the slugs it prints>
"""
import json
import sys
from pathlib import Path
from PIL import Image
import build_royal_media as royal

PAGE = 'https://blog.iflwatches.com/watch-collection-of-the-crown-prince-of-ajman/'
K = 1080 / 800
CLEAR = 27                               # the badge is a ~49 px disc centred on the seam at 1080
# number of the picture in the article -> slug
WHOLE = {
    1: 'h-moser-endeavour-tourbillon-vantablack-1804-0212', 3: 'rolex-day-date-18239-coral-red',
    5: 'audemars-piguet-royal-oak-chronograph-ice-blue-26317bc', 6: 'audemars-piguet-royal-oak-flying-tourbillon-salmon-26530ti',
    7: 'rolex-daytona-6263-quraysh-hawk', 10: 'richard-mille-rm-26-02-tourbillon-evil-eye',
    11: 'richard-mille-rm-68-01-tourbillon-cyril-kongo', 13: 'artisans-de-geneve-la-montoya-platinum-challenge',
    14: 'fp-journe-tourbillon-souverain-red-dial', 17: 'patek-philippe-calatrava-6007a-gray-blue',
    18: 'patek-philippe-nautilus-5711-1300a-olive-green', 21: 'patek-philippe-world-time-5230g-013-manama',
    22: 'richard-mille-rm-67-02-alexis-pinturault', 23: 'rolex-daytona-paul-newman-6239',
    24: 'rolex-daytona-paul-newman-6264-green-strap', 25: 'rolex-daytona-6265-paul-newman',
    26: 'rolex-cosmograph-daytona-abu-dhabi-aet-remould', 27: 'rolex-daytona-6241-john-player-special',
    28: 'rolex-cosmograph-daytona-116509-white-gold',
}
# Their watch half already comes from the maker at 1600 px (build_studio_media.py); only his half is replaced.
HIS_HALF = {
    4: 'audemars-piguet-royal-oak-perpetual-calendar-white-ceramic-26579cb', 8: 'rolex-gmt-master-ii-pepsi-126710blro',
    9: 'patek-philippe-perpetual-calendar-5271p-blue-sapphire', 12: 'audemars-piguet-royal-oak-jumbo-openworked-16204st',
    15: 'fp-journe-chronometre-a-resonance-platinum-grey', 16: 'patek-philippe-calatrava-5326g-001',
    19: 'patek-philippe-perpetual-calendar-5270p-green', 20: 'patek-philippe-nautilus-perpetual-calendar-5740',
    29: 'rolex-gmt-master-ii-pepsi-meteorite-126719', 30: 'audemars-piguet-royal-oak-extra-thin-jumbo-15202',
}


def his(im, slug, w, h):
    box = royal.PERSON_CROP.get(slug)
    box = tuple(round(v * K) for v in box) if box else (0, 0, 540, 1080)
    box = (box[0], box[1], min(box[2], 540 - CLEAR), box[3])
    grey, edge = im.convert('L'), 0      # a collage's black border is not part of his photograph
    if not box[0]:
        while edge < 32 and max(grey.crop((edge, 0, edge + 1, 1080)).tobytes()) < 40:
            edge += 1
    if edge:
        cut = round((edge + 5) * 1080 / 540 / 2)
        box = (edge + 5, cut, box[2], 1080 - cut)
    return royal.cover(im.crop(box), w, h)


def main():
    folder = Path(sys.argv[1])
    for n, slug in {**WHOLE, **HIS_HALF}.items():
        im = Image.open(folder / f'i{n}.jpg').convert('RGB')
        assert im.size == (1080, 1080), (n, im.size)
        path = royal.OUT / f'{slug}.webp'
        if n in WHOLE:
            out = Image.new('RGB', (1080, 1080))
            out.paste(his(im, slug, 540, 1080), (0, 0))
            out.paste(im.crop((540 + CLEAR, 0, 1080, 1080)), (540 + CLEAR, 0))
            out = out.filter(royal.SHARPEN)
        else:
            out = Image.open(path).convert('RGB')
            assert out.size == (1600, 1600), (slug, out.size)
            out.paste(his(im, slug, 800, 1600), (0, 0))
        out.save(path, 'WEBP', quality=90, method=6)
        print(slug)
    file = royal.DIST / 'watches.json'
    data = json.loads(file.read_text())
    where = {s: n for n, s in {**WHOLE, **HIS_HALF}.items()}
    for w in data['watches']:
        if w['slug'] in where:
            p = next(p for p in w['provenance'] if p.get('subject') == 'photograph')
            p['url'] = PAGE
            p['source'] = f'iflwatches article on his collection, picture {where[w["slug"]]} (1080 px); ' + p['source'].split('; ')[-1]
    file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
