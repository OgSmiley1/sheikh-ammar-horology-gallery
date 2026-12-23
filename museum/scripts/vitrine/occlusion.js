// Contact shade. Every layer of a watch is lit from 48 directions of the sky, once, when it is made; each corner
// of the metal then remembers how much of that sky it can see. Links, screws and wheels sit in their own shade.
// The work is handed out in small steps, `next(n)` directions at a time, so the page never stands still for it.
import { THREE, sin, cos, PI, max } from './kit.js';

const DIRS = Array.from({ length: 48 }, (_, i) => { const z = 1 - (2 * i + 1) / 48, r = Math.sqrt(1 - z * z), a = i * PI * (3 - Math.sqrt(5)); return new THREE.Vector3(cos(a) * r, sin(a) * r, z); });
export function occlude(renderer, layers) {
  const done = { next: () => true, dispose() {} }; if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return done;
  const S = 512, depth = new THREE.WebGLRenderTarget(S, S, { depthTexture: new THREE.DepthTexture(S, S, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), jobs = [];
  for (const layer of layers) { // where everything stands now: the watch may turn and open while the shade is worked out
    const scene = new THREE.Scene(), probe = new THREE.Scene(), cam = new THREE.OrthographicCamera(), VP = new THREE.Matrix4();
    layer.updateMatrixWorld(true); const list = [], solid = []; layer.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.material.transparent) return; solid.push(o); if (o.geometry.attributes.color && !o.material.userData.even) list.push(o); });
    if (!list.length) continue; const box = new THREE.Box3(); for (const o of solid) box.expandByObject(o); const ball = box.getBoundingSphere(new THREE.Sphere()), R = ball.radius;
    const total = list.reduce((s, o) => s + o.geometry.attributes.position.count, 0), W = 512, H = Math.ceil(total / W), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), out = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
    const count = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { D: { value: depth.depthTexture }, VP: { value: VP }, L: { value: new THREE.Vector3() }, first: { value: 0 }, size: { value: new THREE.Vector2(W, H) }, off: { value: R * .006 } },
      vertexShader: 'uniform sampler2D D;uniform mat4 VP;uniform vec3 L;uniform int first;uniform vec2 size;uniform float off;out vec2 v;void main(){vec3 n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);vec4 q=VP*vec4(p.xyz+n*off+L*off,1.);vec3 s=q.xyz*.5+.5;float k=max(dot(n,L),0.);float seen=step(s.z-.0012,texture(D,s.xy).r);v=vec2(k*seen,k);int i=first+gl_VertexID;gl_Position=vec4((float(i%int(size.x))+.5)/size.x*2.-1.,(float(i/int(size.x))+.5)/size.y*2.-1.,0.,1.);gl_PointSize=1.;}',
      fragmentShader: 'precision highp float;in vec2 v;out vec4 c;void main(){c=vec4(v,0.,1.);}' });
    let first = 0; for (const o of list) { const p = new THREE.Points(o.geometry, count.clone()); p.material.uniforms = { ...count.uniforms, first: { value: first } }; p.frustumCulled = false; p.matrixAutoUpdate = false; p.matrixWorldAutoUpdate = false; p.matrixWorld.copy(o.matrixWorld); const g = new THREE.BufferGeometry(); g.setAttribute('position', o.geometry.attributes.position); g.setAttribute('normal', o.geometry.attributes.normal); p.geometry = g; probe.add(p); first += o.geometry.attributes.position.count; }
    for (const o of solid) { const m = new THREE.Mesh(o.geometry, flat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(o.matrixWorld); scene.add(m); }
    const air = layer.children.reduce((v, c) => c.userData.air || v, layer.userData.air || .85); Object.assign(cam, { left: -R, right: R, top: R, bottom: -R, near: 0, far: R * 2.2 }); cam.updateProjectionMatrix();
    const see = d => { cam.position.copy(ball.center).addScaledVector(d, R * 1.1); cam.up.set(0, Math.abs(d.y) > .9 ? 0 : 1, Math.abs(d.y) > .9 ? 1 : 0); cam.lookAt(ball.center); cam.updateMatrixWorld(true); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); count.uniforms.L.value.copy(d); renderer.setRenderTarget(depth); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(sum); renderer.render(probe, cam); };
    const finish = () => {
    const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { T: { value: sum.texture } }, vertexShader: 'void main(){gl_Position=vec4(position,1.);}', fragmentShader: 'precision highp float;uniform sampler2D T;out vec4 c;void main(){vec4 t=texelFetch(T,ivec2(gl_FragCoord.xy),0);c=vec4(vec3(t.g>0.?t.r/t.g:1.),1.);}' })); tri.frustumCulled = false;
    const end = new THREE.Scene().add(tri), px = new Uint8Array(W * H * 4); renderer.setRenderTarget(out); renderer.clear(); renderer.render(end, cam); renderer.readRenderTargetPixels(out, 0, 0, W, H, px);
    let i = 0; for (const o of list) { const c = o.geometry.attributes.color; for (let k = 0; k < c.count; k++, i++) { const a = max(.16, Math.min(1, (px[i * 4] / 255) * 1.06)) ** air; c.setXYZ(k, c.getX(k) * a, c.getY(k) * a, c.getZ(k) * a); } c.needsUpdate = true; }
    tri.geometry.dispose(); tri.material.dispose(); free(); };
    const free = () => { for (const p of probe.children) p.material.dispose(); probe.clear(); scene.clear(); sum.dispose(); out.dispose(); count.dispose(); };
    jobs.push({ see, finish, free, start() { renderer.setRenderTarget(sum); renderer.clear(); }, at: 0 });
  }
  const free = () => { depth.depthTexture.dispose(); depth.dispose(); flat.dispose(); };
  return {
    next(n) { // true when the whole watch has its shade
      if (!jobs.length) return true;
      const was = renderer.getRenderTarget(), auto = renderer.autoClear, shadows = renderer.shadowMap.enabled, color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.autoClear = false; renderer.shadowMap.enabled = false; renderer.setClearColor(0, 0);
      while (n > 0 && jobs.length) { const j = jobs[0]; if (!j.at) j.start(); for (; n > 0 && j.at < DIRS.length; n--) j.see(DIRS[j.at++]); if (j.at === DIRS.length) { j.finish(); jobs.shift(); } }
      renderer.autoClear = auto; renderer.shadowMap.enabled = shadows; renderer.setClearColor(color, alpha); renderer.setRenderTarget(was);
      if (!jobs.length) free(); return !jobs.length;
    },
    dispose() { if (!jobs.length) return; for (const j of jobs) j.free(); jobs.length = 0; free(); }
  };
}
