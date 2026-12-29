'use strict';
// The watch that runs behind the title of the collection page: the Royal Oak flying tourbillon of
// In Your Hands, keeping Ajman's real time. A still picture of the same model stands there first;
// the live one replaces it only where WebGL2, motion and data allow, and sleeps when out of sight.
// Scrolling carries the visitor from the dial into the tourbillon.
(() => {
  const room = document.getElementById('living'), stage = document.getElementById('livingWatch');
  if (!room || !stage) return;
  const net = navigator.connection || {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
  if (calm || net.saveData || /2g/.test(net.effectiveType || '') || !('IntersectionObserver' in window) || !gl2()) return;
  room.classList.add('moves');
  const narrow = matchMedia('(max-width: 767px)'), soft = t => t * t * (3 - 2 * t), mix = (a, b, k) => a + (b - a) * k;
  let depth = 0, want = 0, asked = false;
  const read = () => { asked = false; const r = room.getBoundingClientRect(); want = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); room.style.setProperty('--in', want.toFixed(3)); };
  addEventListener('scroll', () => { if (!asked) { asked = true; requestAnimationFrame(read); } }, { passive: true });
  read();
  // where the watch stands: [turn x, y, z, zoom, look-at, raised by]. The still picture is taken at t = 0, before any scrolling (build-vitrine-media.mjs living).
  const stand = t => {
    depth += (want - depth) * .09; const k = soft(Math.min(1, depth * 1.25)), n = narrow.matches, sway = 1 - .55 * k;
    return [mix(-.3, -.2, k) + .045 * Math.sin(t * .31) * sway, mix(.4, .14, k) + .15 * Math.sin(t * .21) * sway, 0, n ? mix(.86, .29, k) : mix(.64, .25, k), [0, mix(-1, -8.3, k), 0], n ? mix(17, 2.4, k) : 0];
  };
  let ready = 0;
  const wake = async () => {
    const { mount, PIECES } = await import('/sheikh-ammar-horology-gallery/vitrine3d.js');
    const v = mount(stage, { background: 0x0f0f0e }), canvas = stage.querySelector('canvas'); canvas.tabIndex = -1; canvas.removeAttribute('role');
    window.__living = v; v.quiet = true;
    // if the graphics are ever taken away, the still picture is there again
    canvas.addEventListener('webglcontextlost', () => { clearInterval(ready); room.classList.remove('runs'); });
    const side = () => v.aside(narrow.matches ? 0 : document.documentElement.dir === 'rtl' ? .2 : -.2);
    await v.show(PIECES.find(p => p.key === 'royal-oak-tourbillon'), { intro: false }); canvas.removeAttribute('aria-label');
    side(); v.swing(stand); new MutationObserver(side).observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] }); narrow.addEventListener('change', side);
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) room.addEventListener('pointermove', e => v.tilt((e.clientX / innerWidth - .5) * .5, (e.clientY / innerHeight - .5) * .4), { passive: true });
    ready = setInterval(() => { if (v.shaded) { clearInterval(ready); v.quiet = false; requestAnimationFrame(() => requestAnimationFrame(() => room.classList.add('runs'))); } }, 120);
  };
  // under an open folio or comparison the watch is out of sight too: it sleeps, so the page turns smoothly, and wakes when it closes
  new MutationObserver(() => { stage.style.display = document.querySelector('dialog[open]') ? 'none' : ''; }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  // the page first, the watch after it
  const start = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => wake().catch(() => {}), { timeout: 2500 });
  document.readyState === 'complete' ? start() : addEventListener('load', start, { once: true });
})();
