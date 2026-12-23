// Baguette diamonds that behave like diamonds: each ray that enters a stone is bent, thrown between the
// facets of its pavilion until it can leave, and comes back with a different piece of the studio in every step.
import { THREE, min } from './kit.js';

const W = 1.49, L = 1.07, s = (a, b) => { const l = Math.hypot(a, b); return [a / l, b / l]; };
// planes n·p ≤ d of one step cut, 2.98 × 2.14 mm: table, crown, girdle, and a pavilion in two steps
const PLANES = (() => { const p = [[0, 0, 1, .46]], add = (x, y, z, px, py, pz) => p.push([x, y, z, x * px + y * py + z * pz]); for (const q of [-1, 1]) { const [a, b] = s(.36, .4); add(q * a, 0, b, q * W, 0, .1); add(0, q * a, b, 0, q * L, .1); p.push([q, 0, 0, W], [0, q, 0, L]); const [c, d] = s(.82, .57), [e, f] = s(.64, .77), [g, h] = s(.78, .62); add(0, q * c, -d, 0, q * L, -.1); add(0, q * e, -f, 0, q * .62, -.75); add(q * g, 0, -h, q * W, 0, -.1); } return p; })();
function stone() { // what can be seen of it from above: girdle, crown, table
  const lv = [[W, L, -.55], [W, L, .1], [W - .4, L - .4, .46]], pos = [], box = ([x, y, z]) => [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let k = 0; k < 2; k++) { const a = box(lv[k]), b = box(lv[k + 1]); for (let i = 0; i < 4; i++) quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]); } quad(...box(lv[2]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function diamonds(places) { // places: Matrix4 list
  const m = new THREE.MeshStandardMaterial({ roughness: .05, metalness: 0, envMapIntensity: 1 }), o = new THREE.InstancedMesh(stone(), m, places.length);
  places.forEach((p, i) => o.setMatrixAt(i, p)); o.userData.keep = true;
  m.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vO;varying mat3 vM;flat varying vec3 vN2;flat varying float vI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nmat4 S=modelMatrix*instanceMatrix;vP=position;vO=(inverse(S)*vec4(cameraPosition,1.)).xyz;vM=mat3(S);vN2=normal;vI=float(gl_InstanceID);');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP,vO;varying mat3 vM;flat varying vec3 vN2;flat varying float vI;
const vec4 PL[${PLANES.length}]=vec4[](${PLANES.map(p => `vec4(${p.map(v => v.toFixed(5)).join(',')})`).join(',')});`).replace('#include <opaque_fragment>', `
{ vec3 sk=vec3(sin(vI*12.9898),sin(vI*78.233),0.)*.035,D=normalize(vP-vO),N=normalize(vN2+sk),p=vP-N*.002,d=refract(D,N,1./2.417);vec3 col=vec3(0.),thr=vec3(1.);
  float F=.172+.828*pow(1.-max(dot(-D,N),0.),5.);
  #define SKY(v) (pow(textureCubeUV(envMap,envMapRotation*normalize(vM*(v)),.02).rgb,vec3(1.35))*envMapIntensity)
  bool open=false;
  for(int b=0;b<7;b++){ float t=1e3;vec3 n=vec3(0.,0.,1.);for(int i=0;i<${PLANES.length};i++){float c=dot(PL[i].xyz,d);if(c>1e-4){float u=(PL[i].w-dot(PL[i].xyz,p))/c;if(u<t){t=max(u,0.);n=PL[i].xyz;}}}
    p+=d*t;vec3 r=refract(d,-n,2.407);
    if(dot(r,r)>.01&&n.z>.1){vec3 a=refract(d,-n,2.38),c=refract(d,-n,2.45);a=dot(a,a)>.01?a:r;c=dot(c,c)>.01?c:r;col=vec3(SKY(a).r,SKY(r).g,SKY(c).b);open=true;break;}
    d=reflect(d,n);thr*=.965; }
  if(!open)col=vec3(.03);
  outgoingLight=mix(col*thr*1.25,SKY(reflect(D,N)),F); }
#include <opaque_fragment>`);
  };
  return o;
}
