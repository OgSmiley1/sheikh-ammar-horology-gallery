// Run against a locally served museum: node scripts/verify-3d-lifecycle.mjs
// Use CHROMIUM_PATH for an externally installed Chromium; CYCLES=21 for a longer visit.
// Forced-GC JS and backing storage are diagnostic measurements, not promises about physical GPUs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const origin = (process.env.MUSEUM_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const session = await page.context().newCDPSession(page);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin + '/healthz');
  await page.evaluate(async url => {
    document.body.innerHTML = '<div id="stage" style="width:240px;height:240px"></div>';
    window.engine = await import(url + '/vitrine3d.js');
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw new Error('WebGL2 unavailable; this test requires a real WebGL renderer');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }, origin);
  async function sample(cycle) {
    await session.send('HeapProfiler.collectGarbage');
    const { usedSize, backingStorageSize } = await session.send('Runtime.getHeapUsage');
    console.log(JSON.stringify({ cycle, jsMiB: +(usedSize / 1048576).toFixed(2), backingMiB: +(backingStorageSize / 1048576).toFixed(2), ...(await session.send('Memory.getDOMCounters')) }));
  }
  await sample(0);
  const cycles = Number(process.env.CYCLES || 7);
  for (let i = 0; i < cycles; i++) {
    const result = await page.evaluate(async i => {
      const stage = document.querySelector('#stage'), { mount, PIECES } = window.engine;
      const viewer = mount(stage, { reduced: true });
      const model = PIECES[i % PIECES.length];
      await viewer.show(model, { intro: false });
      const gl = viewer.renderer.getContext(), calls = viewer.renderer.info.render.calls;
      let disposedGeometry = false;
      viewer.model?.group.traverse(o => o.geometry?.addEventListener('dispose', () => { disposedGeometry = true; }));
      viewer.dispose(); viewer.dispose();
      return { model: model.key, calls, disposedGeometry, environmentCleared: viewer.scene.environment === null, modelCleared: viewer.model === null, canvases: stage.querySelectorAll('canvas').length, contextLost: gl.isContextLost() };
    }, i);
    console.log(JSON.stringify(result));
    assert.ok(result.calls > 0, 'must render an actual watch');
    assert.ok(result.disposedGeometry && result.environmentCleared && result.modelCleared);
    assert.equal(result.canvases, 0);
    assert.equal(result.contextLost, true);
    await sample(i + 1);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
