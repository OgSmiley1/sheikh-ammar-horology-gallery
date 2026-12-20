// The home hero's slides: the official portrait first (and alone, under reduced motion),
// then photographs of His Highness with a piece. Read by build-pages.mjs (markup) and
// build-variants.mjs (images), so the two can never disagree.
// A diptych is never cropped: it is shown whole ("contain") over its own blurred colour
// field, so neither His Highness nor the timepiece is ever cut.
const R = slug => ({
  slug, kind: 'diptych', src: `/assets/royal/${slug}.webp`, ambient: `/assets/royal/v/${slug}-ambient.webp`,
  avif: `/assets/royal/v/${slug}-400.avif 400w, /assets/royal/v/${slug}-800.avif 800w`,
  webp: `/assets/royal/v/${slug}-400.webp 400w, /assets/royal/${slug}.webp 800w`
});
export const HERO_SLIDES = [
  { slug: null, kind: 'portrait', src: '/images/sheikh/sheikh-portrait-1.webp', ambient: '/images/sheikh/v/sheikh-portrait-1-ambient.webp',
    avif: '/images/sheikh/v/sheikh-portrait-1-420.avif 420w, /images/sheikh/v/sheikh-portrait-1-840.avif 840w',
    webp: '/images/sheikh/v/sheikh-portrait-1-420.webp 420w, /images/sheikh/sheikh-portrait-1.webp 840w' },
  R('rolex-daytona-6263-quraysh-hawk'),
  R('patek-philippe-calatrava'),
  R('fp-journe-tourbillon-souverain'),
  R('rolex-6100-chinese-dragon-cloisonne'),
  R('xhevdet-rexhepi-minute-inerte')
];
