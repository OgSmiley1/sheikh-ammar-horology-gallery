// The long exposure. While a watch is still, the same picture is taken again and again, each time from another point of
// a real lens, under another point of a real lamp, a fraction of a pixel aside, and the frames are laid over one another on
// one plate. What comes out is what a photographer waits for: shadows that soften as they leave the hand that casts them,
// metal without a single stepped edge, and the far links falling quietly out of focus.
// What moves is never smeared: the parts that turned since the last frame are drawn as a mask, and the plate forgets them there.
import { THREE, MOBILE, min, max, sin, cos, TAU } from './kit.js';

export const FRAMES = MOBILE ? 40 : 72;
const part = x => x - Math.floor(x), halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = Math.floor(i / b)) r += (f /= b) * (i % b); return r; };
// frame i: where it stands within the pixel, on the lens and on the lamp. The first is the plain picture, so nothing jumps.
export function aim(i) { if (!i) return [0, 0, 0, 0, 0, 0]; const spot = (a, b) => { const r = Math.sqrt(a), t = b * TAU; return [r * cos(t), r * sin(t)]; }; return [halton(i % 16, 2) - .5, halton(i % 16, 3) - .5, ...spot(part(.5 + i * .7548776662), part(.5 + i * .5698402910)), ...spot(part(i * .4142135624), part(.3 + i * .7320508076))]; }

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function exposure(renderer, scene, camera) {
  const ok = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), one = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), room = new THREE.Scene().add(quad); quad.frustumCulled = false;
  const pass = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 u;' + frag, uniforms, depthTest: false, depthWrite: false, ...o });
  const lay = pass('uniform sampler2D S,A;uniform float k;void main(){float a=k>0.?k:1./max(1.,texture2D(A,u).r);vec3 c=texture2D(S,u).rgb;gl_FragColor=vec4(c*c,a);}', { S: { value: null }, A: { value: null }, k: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const print = pass('uniform sampler2D S;void main(){gl_FragColor=vec4(sqrt(max(texture2D(S,u).rgb,0.)),1.);}', { S: { value: null } });
  const forget = pass(`uniform sampler2D M,A;uniform vec2 px;uniform float base,most;void main(){float m=0.;for(int i=0;i<17;i++){float t=float(i)*2.39996,r=sqrt(float(i))*1.7;vec2 q=u+vec2(cos(t),sin(t))*r*px;m=max(m,max(texture2D(M,q).r,texture2D(A,q).g));}
    float a=base>=0.?base:texture2D(A,u).r;gl_FragColor=vec4(m>.3?1.:min(a+1.,most),texture2D(M,u).r,0.,1.);}`, { M: { value: null }, A: { value: null }, px: { value: new THREE.Vector2() }, base: { value: 0 }, most: { value: FRAMES } });
  const flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  let shot = null, plate = null, mask = null, age = null, last = null, n = 0, W = 0, H = 0, aged = false, movers = [], was = new Map();
  const free = () => { for (const t of [shot, plate, mask, age, last]) t && t.dispose(); shot = plate = mask = age = last = null; W = H = 0; };
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  function fit(w, h) { if (w === W && h === H) return; free(); W = w; H = h; shot = new THREE.FramebufferTexture(w, h); shot.minFilter = shot.magFilter = THREE.LinearFilter; plate = target(w, h); const a = Math.ceil(w / 4), b = Math.ceil(h / 4); mask = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false }); age = target(a, b); last = target(a, b); n = 0; }
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(room, one); };
  // the parts that have turned by more than the eye can see since they were last looked at
  function moved(fine) { const out = []; for (const o of movers) { const r = o.rotation.z, p = o.position.z, q = was.get(o); if (!q) was.set(o, [r, p]); else if (Math.abs(r - q[0]) > fine || Math.abs(p - q[1]) > .004) { q[0] = r; q[1] = p; out.push(o); } } return out; }
  return {
    ok, get n() { return n; },
    follow(group) { movers = []; was = new Map(); group && group.traverse(o => { if (o.userData.live) movers.push(o); }); n = 0; },
    restart() { n = 0; },
    // `take(i)` draws frame i to the canvas; what comes back on the canvas is the whole exposure so far
    add(take, fine) {
      fit(renderer.domElement.width, renderer.domElement.height); const i = n, turned = moved(fine); if (!i) aged = false; take(i);
      const auto = renderer.autoClear, shade = renderer.shadowMap.autoUpdate, alpha = renderer.getClearAlpha(), color = renderer.getClearColor(new THREE.Color()); renderer.copyFramebufferToTexture(shot); renderer.shadowMap.autoUpdate = false;
      if (i && (turned.length || aged)) {
        renderer.setClearColor(0, 0); renderer.setRenderTarget(mask); renderer.clear();
        if (turned.length) { const bg = scene.background, seen = camera.layers.mask, list = []; for (const o of turned) o.traverse(m => { if (m.isMesh) { m.layers.enable(5); list.push(m); } }); scene.background = null; scene.overrideMaterial = flat; camera.layers.set(5); renderer.render(scene, camera); camera.layers.mask = seen; scene.overrideMaterial = null; scene.background = bg; for (const m of list) m.layers.disable(5); }
        const f = forget.uniforms; f.M.value = mask.texture; f.A.value = last.texture; f.base.value = aged ? -1 : i; f.px.value.set(1 / mask.width, 1 / mask.height); run(forget, age); [age, last] = [last, age]; aged = true; renderer.setClearColor(color, alpha);
      }
      renderer.autoClear = false; lay.uniforms.S.value = shot; lay.uniforms.A.value = last.texture; lay.uniforms.k.value = i && aged ? 0 : 1 / min(i + 1, FRAMES); run(lay, plate);
      print.uniforms.S.value = plate.texture; run(print, null); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = shade; n = min(n + 1, 1e6);
    },
    free, dispose() { free(); movers = []; was.clear(); for (const m of [lay, print, forget, flat]) { for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) u.value = null; m.dispose(); } quad.geometry.dispose(); room.clear(); }
  };
}
