"""Responsive sizes of His Highness's official photographs, for /his-highness/.

Source: the gallery on his own site, https://www.ammarbinhumaid.ae/en/media-gallery-photos.
Cropped and scaled only: nothing is retouched, sharpened or generated, and no photograph
that shows anyone beside him is used. Where a watch can be seen on his wrist it is not named:
it has not been identified. The originals are not kept in this repository. From museum/:
  python3 scripts/build_official_media.py <folder holding the gallery's files>
"""
import sys
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / 'dist' / 'images' / 'sheikh' / 'official'
# name: (gallery file, crop in fractions, widths)
SHOTS = {
    'studio': ('21.webp', (0, .03, 1, .72), (2000, 1200, 640)),
    'stallion': ('40.webp', (0, 0, 1, 1), (2560, 1600, 800)),
    'falcon': ('3.webp', (0, .1, 1, .8), (1600, 1000, 560)),
    'arabian': ('26.webp', (0, .1, 1, .8), (1600, 1000, 560)),
    'snow': ('14.webp', (0, 0, 1, 1), (1179, 800, 480)),
    'camel': ('11.webp', (0, .15, 1, .87), (1179, 800, 480)),
}
OUT.mkdir(parents=True, exist_ok=True)
for name, (file, box, widths) in SHOTS.items():
    src = next(Path(sys.argv[1]).glob(f'*_{file}'), None) or Path(sys.argv[1]) / file
    im = Image.open(src).convert('RGB')
    im = im.crop(tuple(round(b * s) for b, s in zip(box, im.size * 2)))
    for i, w in enumerate(widths):
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(OUT / f'{name}-{w}.avif', 'AVIF', quality=60, speed=4)
        if i:
            r.save(OUT / f'{name}-{w}.webp', 'WEBP', quality=82, method=6)
    print(name, im.size, '->', r.size)
