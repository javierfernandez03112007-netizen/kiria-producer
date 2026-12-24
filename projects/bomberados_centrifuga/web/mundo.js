// EL MUNDO de «¡Ni una gota!» (módulo A de PLAN_ESCENA.md): atardecer, un río ancho que corre y REFLEJA, la ribera con cañas y
// hierbas, el camión de bomberos con el hueco trasero de la bomba (persiana que sube), la casa ardiendo (chalet_obj.js y
// fuego_casa.js de bomberados_perro, sin su calle, y con el tejado en llamas) y los pinos. Metros; la cámara, sobre el río, mira a −Z.
//   const M = await makeMundo(R, { scene, renderer });
//   M.set(t, cam, { k })     // k(t): 0–1, la fuerza del fuego (función); con la cámara ya puesta
//   M.persiana(u) · M.palanca(u) · M.reflejar(cam)  (el pase del reflejo; true si se ve el río) · M.hT(x, z) altura del suelo
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeChalet } from '../../bomberados_perro/web/chalet_obj.js';
import { makeFuegoCasa } from '../../bomberados_perro/web/fuego_casa.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.07 + 5.1, y * 2.07 + 1.7) * 0.3 + n2(x * 4.13 + 9.2, y * 4.13 + 3.3) * 0.15;
const PH = '../../../bomberados/plantillas/realismo/cache/ph/';

export const YRIO = -0.75;
// la casa: dónde está y a qué escala (la fachada mira al río); el tejado en llamas, aparte y más grande
export const CASA = { O: V(-1.6, 0, -20), S: 1.16 };
// el borde de la ribera (z donde empieza a bajar): recto junto al mangote, sinuoso lejos
export const borde = x => 2.4 + sm(3.2, 8, Math.abs(x)) * (1.9 * fb(x * 0.13 + 4, 2.2) - 0.75);
export function hT(x, z) {
  const d = z - borde(x), pad = 1 - sm(3.4, 6, Math.abs(x)) * 1;
  let y = d <= 0 ? 0 : -0.9 * sm(0, 1.6, d) - 1.5 * sm(1.5, 6.5, d);
  y += (1 - pad) * 0.16 * (fb(x * 0.35, z * 0.35) - 0.45) * sm(-30, -12, z);
  if (z > 22) y = mx(y, 0.5 + 0.5 * fb(x * 0.1, 7), sm(23, 29, z));
  const X = (x - CASA.O.x) / CASA.S, Z = (z - CASA.O.z) / CASA.S;
  if (Math.abs(X) < 9.4 && Z > -19 && Z < 5.6) y -= 0.12;                       // debajo de la parcela del chalet
  return y;
}

// ------------------------------------------------------------------ manguera (de equipo.js de bomberados_diametros, con el suelo de aquí)
export class Manguera {
  constructor(mat, d, o = {}) {
    const NS = o.NS ?? 200, NR = o.NR ?? 12; this.NS = NS; this.NR = NR;
    const r = (d + 9) / 2000 * (o.gordo ?? 1); this.RH = r; this.RA = 1.55 * r; this.RB = 0.24 * r;
    const nv = NS * (NR + 1); this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.uv = new Float32Array(nv * 2);
    const idx = []; for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  set(pts, P) {
    const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), { NS, NR } = this, L = C.getLength(), Q = C.getSpacedPoints(NS - 1), tg = V(), sd = V(), up = V(), pv = V(1, 0, 0);
    for (let i = 0; i < NS; i++) {
      const s = L * i / (NS - 1), p = Q[i];
      tg.copy(Q[Math.min(NS - 1, i + 1)]).sub(Q[Math.max(0, i - 1)]).normalize(); sd.crossVectors(tg, UP); if (sd.lengthSq() < 0.02) sd.copy(pv); sd.normalize(); pv.copy(sd); up.crossVectors(sd, tg).normalize();
      const pp = cl(P(s, L)), a = mx(this.RA, this.RH, pp), b = mx(this.RB, this.RH, pp), cy = Math.max(p.y, hT(p.x, p.z) + b);
      for (let j = 0; j <= NR; j++) {
        const th = j / NR * TAU, co = Math.cos(th), si = Math.sin(th), o = i * (NR + 1) + j;
        this.pos[o * 3] = p.x + sd.x * a * co + up.x * b * si; this.pos[o * 3 + 1] = cy + sd.y * a * co + up.y * b * si; this.pos[o * 3 + 2] = p.z + sd.z * a * co + up.z * b * si;
        let nx = sd.x * co / a + up.x * si / b, ny = sd.y * co / a + up.y * si / b, nz = sd.z * co / a + up.z * si / b; const l = Math.hypot(nx, ny, nz) || 1;
        this.nor[o * 3] = nx / l; this.nor[o * 3 + 1] = ny / l; this.nor[o * 3 + 2] = nz / l; this.uv[o * 2] = s * 3.2; this.uv[o * 2 + 1] = j / NR;
      }
    }
    for (const k of ['position', 'normal', 'uv']) this.mesh.geometry.attributes[k].needsUpdate = true;
  }
}

// ------------------------------------------------------------------ el terreno: malla con la densidad donde se mira
function terreno(R, scene) {
  const ej = (c, d0, n0, k, max) => { const a = [0]; let d = d0; while (a[a.length - 1] < max) { if (a.length > n0) d *= k; a.push(a[a.length - 1] + d); } return a.map(v => c + v); };
  const xs = [...ej(0, 0.34, 34, 1.13, 190).map(v => -v).reverse().slice(0, -1), ...ej(0, 0.34, 34, 1.13, 190)];
  const zs = [...ej(3.4, 0.17, 18, 1.12, 210).map(v => 6.8 - v).reverse().slice(0, -1), ...ej(3.4, 0.17, 18, 1.12, 40)];
  const nx = xs.length, nz = zs.length;
  const mk = (alfa, mat, m, dy) => {
    const p = [], uv = [], c = [], idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = xs[i], z = zs[j], y = hT(x, z); p.push(x, y + dy, z); uv.push(x / m, z / m);
      const [r, g, b, a] = alfa(x, z, y); c.push(r, g, b, a);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; if (alfa.solo && Math.max(c[a * 4 + 3], c[b * 4 + 3], c[d * 4 + 3], c[e * 4 + 3]) < 0.01) continue; if (alfa.tapa && [a, b, d, e].every(q => alfa.tapa(p[q * 3], p[q * 3 + 2], p[q * 3 + 1])[3] > 0.999)) continue; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.receiveShadow = true; scene.add(o); return o;
  };
  const mH = R.pbr('hierba_seca', { color: new THREE.Color(0.92, 0.98, 0.7) }); mH.vertexColors = true;
  const h = (x, z) => { const k = 0.62 + 0.75 * fb(x * 0.09 + 3, z * 0.09), v = fb(x * 0.35 + 9, z * 0.35); return [k * mx(0.8, 1.05, v), k, k * mx(0.75, 0.95, v), 1]; };
  const mT = R.pbr('tierra', { color: new THREE.Color(1.0, 0.92, 0.82) }); mT.vertexColors = true; mT.transparent = true; mT.depthWrite = false; mT.polygonOffset = true; mT.polygonOffsetFactor = -2; mT.polygonOffsetUnits = -2;
  const t = (x, z, y) => {                                      // la explanada de tierra, la rodera y el barro de la orilla
    const n = fb(x * 0.8, z * 0.8), w = 3.5 + 1.6 * fb(z * 0.2, 1.1);
    const pista = sm(w + 1.4, w - 0.6, Math.abs(x - 1.1) + 1.6 * (n - 0.5)) * sm(-15.5, -13.5, z);
    const d = z - borde(x), orilla = sm(0.1, 1.1, d + 0.8 * (n - 0.5));
    const moj = sm(0.42, 0.02, y - YRIO), k = mx(1.0, 0.42, moj) * mx(0.8, 1.15, n);
    const rod = Math.max(...[-0.98, 0.98].map(c => sm(0.24, 0.12, Math.abs(x - c - 0.5 * sm(1.2, -14, z) * 0)))) * sm(2.2, 1.6, z), q = k * mx(1, 0.66, rod * (0.6 + 0.5 * n));
    return [q, q * 0.97, q * 0.92, cl(Math.max(pista, orilla) * (0.95 + 0.6 * n))];
  };
  for (const m of [mH, mT]) { m.roughnessMap = m.aoMap = null; m.roughness = 0.95; for (const q of [m.map, m.normalMap]) if (q) q.anisotropy = 3; }
  h.tapa = t; mk(h, mH, 2.6, 0); t.solo = true; const T2 = mk(t, mT, 1.9, 0.004); T2.renderOrder = -8;
}

// ------------------------------------------------------------------ el río: corre hacia +X, refleja la escena y se ve el fondo en la orilla
function rio(renderer, scene) {
  const S = 256, H = new Float32Array(S * S), c = lienzo(S, S), x = c.getContext('2d'), im = x.createImageData(S, S);
  for (let i = 0; i < 46; i++) { const kx = Math.round((rnd(i) - 0.5) * 26), ky = Math.round((rnd(i + 50) - 0.5) * 34), k = Math.hypot(kx, ky); if (k < 2) continue; const a = 1 / Math.pow(k, 1.25), f = rnd(i + 99) * TAU;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) H[v * S + u] += a * Math.sin(TAU * (kx * u + ky * v) / S + f); }
  for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const o = (v * S + u) * 4, hx = H[v * S + (u + 1) % S] - H[v * S + (u + S - 1) % S], hy = H[((v + 1) % S) * S + u] - H[((v + S - 1) % S) * S + u];
    im.data[o] = 127.5 + cl(hx * 3.2, -1, 1) * 127; im.data[o + 1] = 127.5 + cl(hy * 3.2, -1, 1) * 127; im.data[o + 2] = 127.5 + cl(H[v * S + u] * 0.9, -1, 1) * 127; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const tN = new THREE.CanvasTexture(c); tN.wrapS = tN.wrapT = THREE.RepeatWrapping; tN.anisotropy = 8;
  const pr = window.PR || 1, rt = new THREE.WebGLRenderTarget(Math.round(480 * pr), Math.round(853 * pr), { type: THREE.HalfFloatType });
  const U = { tR: { value: rt.texture }, tN: { value: tN }, uM: { value: new THREE.Matrix4() }, uT: { value: 0 }, uCam: { value: V(0, 0, 0) }, uHondo: { value: new THREE.Color(0.012, 0.03, 0.03) }, uClaro: { value: new THREE.Color(0.05, 0.075, 0.06) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true,
    vertexShader: `attribute float aP; varying vec3 vW; varying vec4 vR; varying float vP; uniform mat4 uM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uM*w; vP=aP; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tR,tN; uniform float uT; uniform vec3 uCam,uHondo,uClaro; varying vec3 vW; varying vec4 vR; varying float vP;
void main(){
  vec2 p=vW.xz, f=vec2(0.62,0.05)*uT; float d=length(uCam-vW);
  vec3 a=texture2D(tN,(p-f)*vec2(0.085,0.15)).xyz*2.-1., b=texture2D(tN,(p*mat2(.93,.37,-.37,.93)-f*1.35)*vec2(0.21,0.33)+.37).xyz*2.-1., c=texture2D(tN,(p*mat2(.96,-.28,.28,.96)-f*.7)*0.031+.71).xyz*2.-1.;
  vec2 s=a.xy*.5+b.xy*.42*smoothstep(46.,8.,d)+c.xy*.5;
  vec3 N=normalize(vec3(s.x*.2,1.,s.y*.2)), W=normalize(uCam-vW); float co=max(dot(N,W),.02);
  float F=.12+.88*pow(1.-co,2.6);
  vec2 uv=vR.xy/vR.w+vec2(s.x*.014,s.y*.034)*clamp(9./d,.35,1.3);
  vec3 re=vec3(0.); float pe=0.; float ab=mix(.034,.016,smoothstep(8.,40.,d));
  for(int i=0;i<14;i++){ float q=(float(i)+.5)/14., an=float(i)*2.39996+a.z*1.5; vec2 o=vec2(cos(an)*.62,sin(an)*1.7+.35)*ab*sqrt(q); vec3 r=min(texture2D(tR,clamp(uv+o,vec2(.002),vec2(.998))).rgb,vec3(1.05)); float l=dot(r,vec3(.3,.59,.11)); r=mix(vec3(l),r,r.b>r.r*1.35?.25:.8); re+=r; pe+=1.; }
  re/=pe;
  vec3 fu=vec3(0.); for(int i=0;i<8;i++){ float q=float(i); vec3 r=min(texture2D(tR,clamp(uv+vec2(s.x*.05*(1.+.25*q),.018+.03*q+s.y*.05),vec2(.002),vec2(.998))).rgb,vec3(2.4)); fu+=max(r-vec3(.62,.42,.34),0.)*step(r.b*1.3,r.r)*exp(-.2*q); }
  float br=smoothstep(-.05,.75,a.z*.55+b.z*.75+c.z*.2);
  float cresta=smoothstep(.35,1.,a.z*.6+b.z*.5);
  vec3 hondo=mix(uClaro,uHondo,smoothstep(0.,1.2,vP))*(1.+.5*cresta);
  vec3 col=mix(hondo,re,clamp(F,0.,1.))+fu*vec3(.62,.36,.16)*(br*.85+.06);
  float orilla=smoothstep(.09,.0,vP+.035*sin(p.x*3.+uT*1.7)*(a.z))*.35;
  col+=orilla*vec3(.30,.31,.31)*(.55+.45*b.z);
  float al=mix(smoothstep(-.01,.55,vP)*.62+.32,1.,F);
  gl_FragColor=vec4(col,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const xs = [], zs = []; for (let v = -150; v <= 150; v += Math.abs(v) < 14 ? 0.4 : 3) xs.push(v); for (let v = 1.6; v <= 30; v += v < 7 ? 0.16 : 1) zs.push(v);
  const p = [], q = [], idx = []; for (const z of zs) for (const xx of xs) { p.push(xx, YRIO, z); q.push(YRIO - hT(xx, z)); }
  const nx = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1; if (Math.max(q[a], q[b], q[d], q[e]) < -0.02) continue; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(idx); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 3; mesh.name = 'rio'; scene.add(mesh);
  const vc = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = new THREE.Vector4(), qq = new THREE.Vector4(), fw = V(0, 0, 0), uu = V(0, 0, 0), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), bb = new THREE.Box3(V(-60, YRIO - 0.02, 3.4), V(60, YRIO + 0.02, 26));
  // un pase con la cámara reflejada en el agua (sin el río ni lo menudo), a menos resolución
  function reflejar(cam, ocultos) {
    _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!_f.intersectsBox(bb) || cam.position.y < YRIO + 0.05) return false;
    const P = cam.position; cam.getWorldDirection(fw); uu.set(0, 1, 0).applyQuaternion(cam.quaternion);
    vc.position.set(P.x, 2 * YRIO - P.y, P.z); vc.up.set(uu.x, -uu.y, uu.z).negate().multiplyScalar(-1); vc.lookAt(P.x + fw.x, 2 * YRIO - P.y - fw.y, P.z + fw.z); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
    U.uM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(UP, V(0, YRIO, 0)).applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const e = vc.projectionMatrix.elements; qq.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - 0.003; e[14] = cp.w;
    const vis = ocultos.map(o => o.visible); mesh.visible = false; ocultos.forEach(o => { o.visible = false; });
    const ant = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(ant);
    mesh.visible = true; ocultos.forEach((o, i) => { o.visible = vis[i]; }); return true;
  }
  return { mesh, U, reflejar };
}

// ------------------------------------------------------------------ el camión: R.autobomba con el hueco trasero de la bomba y su persiana
function camion(R, scene) {
  const AB = R.autobomba({ luces: true }); AB.rotation.y = Math.PI / 2; AB.position.set(0, 0, -4.25); scene.add(AB);
  let rojo = null, negro = null, alu = null;
  for (const o of [...AB.children]) {
    const p = o.position, bb = o.isMesh ? (o.geometry.computeBoundingBox(), o.geometry.boundingBox.getSize(V(0, 0, 0))) : null;
    if (bb && bb.x > 6 && bb.x < 6.5 && bb.y > 2.3) { rojo = o.material; AB.remove(o); continue; }                 // carrozado macizo
    if (bb && bb.x > 7.9 && bb.y < 0.4) { negro = o.material; AB.remove(o); continue; }                             // bastidor
    if (Math.abs(p.x + 3.62) < 0.05 && Math.abs(p.z) > 0.9) { AB.remove(o); continue; }                             // eje de atrás (va el hueco)
    if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(p.x + 3.55) < 0.05) { AB.remove(o); continue; } // persiana lateral de atrás
    if (o.isMesh && p.y > 3.1 && p.y < 3.2 && !alu) alu = o.material;
    if (o.isMesh && p.y > 3.1 && p.y < 3.2) { if (bb.x > 5) { o.scale.x = 4.3 / 5.6; p.x = -0.65; } else if (p.x < -2.8) AB.remove(o); }   // la escalera del techo, solo delante del hueco
  }
  const G = new THREE.Group(); G.name = 'trasera'; scene.add(G);
  const caja = (w, h, d, m, x, y, z, r = 0.02) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; G.add(b); return b; };
  caja(2.5, 2.4, 4.9, rojo, 0, 1.85, -3.75, 0.05); caja(2.25, 0.35, 6.8, negro, 0, 0.72, -4.75, 0.03);
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.75, metalness: 0.2 }), dentro = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.6, metalness: 0.35 });
  for (const s of [-1, 1]) caja(0.1, 2.44, 1.32, rojo, s * 1.2, 1.83, -0.66, 0.03);
  caja(2.3, 2.4, 0.03, dentro, 0, 1.8, -1.285, 0.005);
  for (const s of [-1, 1]) caja(0.02, 2.36, 1.28, dentro, s * 1.142, 1.82, -0.65, 0.005);
  caja(2.4, 0.09, 1.34, oscuro, 0, 0.575, -0.66, 0.02);                               // suelo del hueco
  // el techo, con la ranura por la que sale el tubo (se desliza con la carcasa)
  caja(2.5, 0.1, 0.32, rojo, 0, 3.04, -0.16, 0.02); caja(2.5, 0.1, 0.62, rojo, 0, 3.04, -1.0, 0.02);
  caja(0.72, 0.1, 0.4, rojo, -0.89, 3.04, -0.5, 0.02); caja(0.5, 0.1, 0.4, rojo, 1.0, 3.04, -0.5, 0.02);
  // el cajón del rollo de la persiana, con BOMBEROS
  const bt = (() => { const c = lienzo(1024, 128), x = c.getContext('2d'); x.fillStyle = '#8f100d'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#f6f3ea'; x.font = '400 118px Bebas'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BOMBEROS', 512, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const caj = caja(2.3, 0.24, 0.16, rojo, 0, 2.9, 0.02, 0.03);
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.2125), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.4 })); l.position.set(0, 2.9, 0.1015); G.add(l); }
  // franjas reflectantes en los montantes, pilotos y parachoques con estribo
  const ft = (() => { const c = lienzo(64, 256), x = c.getContext('2d'); x.fillStyle = '#e8d21a'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#c3130f'; for (let i = -2; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(64, i * 64 + 48); x.lineTo(64, i * 64 + 80); x.lineTo(0, i * 64 + 32); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const pil = new THREE.MeshStandardMaterial({ color: 0xb00d0a, emissive: 0x9c0806, emissiveIntensity: 1.2, roughness: 0.3 }), azul = new THREE.MeshStandardMaterial({ color: 0x1d4fff, emissive: 0x2a5cff, emissiveIntensity: 2, roughness: 0.2 });
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.75), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.45 })); f.position.set(s * 1.2, 1.95, 0.004); G.add(f);
    caja(0.09, 0.2, 0.03, pil, s * 1.2, 0.92, 0.012, 0.012); caja(0.2, 0.16, 0.2, azul, s * 1.12, 3.17, -0.12, 0.05);
  }
  caja(2.5, 0.14, 0.3, oscuro, 0, 0.5, 0.12, 0.03);
  // persiana: lamas que se recogen en el cajón; una ranura deja pasar el mangote (nada lo atraviesa)
  const lam = (() => { const c = lienzo(64, 512), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, i * 64, 0, i * 64 + 64); g.addColorStop(0, '#6f747a'); g.addColorStop(0.1, '#d6d9dc'); g.addColorStop(0.55, '#b7bbc0'); g.addColorStop(0.9, '#8d9298'); g.addColorStop(1, '#3f4348'); x.fillStyle = g; x.fillRect(0, i * 64, 64, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const mP = new THREE.MeshStandardMaterial({ map: lam, metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide }), YT = 2.8, YB = 0.62, YS = 2.03, HP = YT - YB;
  const hoja = (x0, x1) => { const g = new THREE.PlaneGeometry(x1 - x0, 1), m = new THREE.Mesh(g, mP); m.position.set((x0 + x1) / 2, 0, -0.012); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const HJ = [[hoja(-1.15, 1.15), YS, YT], [hoja(-1.15, -0.36), YB, YS], [hoja(-0.08, 1.15), YB, YS]];
  const canto = caja(0.79, 0.05, 0.04, oscuro, -0.755, YB, -0.012, 0.01), canto2 = caja(1.23, 0.05, 0.04, oscuro, 0.535, YB, -0.012, 0.01);
  function persiana(u) {
    const d = u * (HP + 0.06);
    for (const [m, y0, y1] of HJ) { const a = Math.min(YT, y0 + d), b = Math.min(YT, y1 + d); m.visible = b - a > 0.004; if (!m.visible) continue; m.scale.y = b - a; m.position.y = (a + b) / 2; const uv = m.geometry.attributes.uv; uv.setY(0, (b - d - YB) / 0.72); uv.setY(1, (b - d - YB) / 0.72); uv.setY(2, (a - d - YB) / 0.72); uv.setY(3, (a - d - YB) / 0.72); uv.needsUpdate = true; }
    for (const c of [canto, canto2]) { c.position.y = YB + d; c.visible = c.position.y < YT; }
  }
  // el mando de la bomba de cebado: una palanca en el costado izquierdo de la trasera
  const cromo = new THREE.MeshStandardMaterial({ color: 0xd8dadc, metalness: 1, roughness: 0.2 }), PAL = V(-1.32, 1.12, 0.02);
  caja(0.1, 0.34, 0.24, oscuro, -1.3, 1.1, -0.02, 0.02); const br = new THREE.Group(); br.position.copy(PAL).add(V(-0.05, 0, 0.02)); G.add(br);
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 14).translate(0, 0.17, 0), cromo), b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 14).translate(0, 0.36, 0), pil); a.castShadow = b.castShadow = true; br.add(a, b); }
  const palanca = u => { br.rotation.x = mx(-0.25, 1.25, u); br.updateMatrixWorld(true); };
  const pomo = () => br.localToWorld(V(0, 0.36, 0));
  const AZ = [azul]; AB.traverse(o => { if (o.isMesh && o.material.emissive && o.material.emissive.b > 0.5 && !AZ.includes(o.material)) AZ.push(o.material); });
  persiana(0); palanca(0);
  return { AB, G, persiana, palanca, pomo, AZ };
}

// ------------------------------------------------------------------ la casa: el chalet sin su calle, trasladado y en llamas
async function casa(R, scene, renderer) {
  const CH = await makeChalet(R, { vecinos: false, arboles: true }), { O, S } = CASA, G = CH.G;
  for (const p of CH.pinos) G.remove(...p);
  const filtra = m => {
    const g = m.geometry, p = g.attributes.position, n = p.count, sirve = []; let q = 0;
    for (let i = 0; i < n; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const ok = Math.abs(x) < 9.2 && z > -18.6 && z < 5.25 && !(x > -4.6 && x < -2.6 && z > 1.7 && z < 3.7 && y > 0.012); if (ok) q++; sirve.push(ok);
    }
    if (!q) return false; if (q === n / 3) return true;
    const h = new THREE.BufferGeometry();
    for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, b = new a.array.constructor(q * 3 * s); let o = 0; for (let i = 0; i < n; i += 3) if (sirve[i / 3]) { b.set(a.array.subarray(i * s, (i + 3) * s), o); o += 3 * s; } h.setAttribute(k, new THREE.BufferAttribute(b, s, a.normalized)); }
    m.geometry = h; g.dispose(); return true;
  };
  for (const o of [...G.children]) {
    if (o.isMesh && !o.isInstancedMesh && o.geometry.index === null) { if (!filtra(o)) G.remove(o); }
    else if (o.isMesh) G.remove(o);
    else if (o.position.z > 4.9 || Math.abs(o.position.x) > 8.6) G.remove(o);
  }
  const vistos = new Set(); G.traverse(o => { const m = o.material; if (!o.isMesh || vistos.has(m) || !m.customProgramCacheKey) return; vistos.add(m); const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey; if (!/chHol|vChP/.test(String(f0))) return;
    m.onBeforeCompile = (s, r) => { f0.call(m, s, r); s.vertexShader = s.vertexShader.replace(/vChP = \(modelMatrix \* (w|vec4\(transformed, 1\.0\))\)\.xyz;/, (a, b) => `vChP = ((modelMatrix * ${b}).xyz - vec3(${O.x.toFixed(3)}, ${O.y.toFixed(3)}, ${O.z.toFixed(3)})) / ${S.toFixed(3)};`); };
    m.customProgramCacheKey = () => k0.call(m) + '_cen'; });
  G.position.copy(O); G.scale.setScalar(S); scene.add(G); G.updateMatrixWorld(true);
  // el fuego: todas las ventanas de la fachada y la puerta en llamas; el tejado, abierto y ardiendo (otra instancia, más grande)
  const hu = CH.huecos.map(h => ({ ...h, tipo: h.nombre === 'puerta' ? 'puerta' : 'llamas' }));
  const F1 = makeFuegoCasa(R, { scene, renderer, huecos: hu, viento: V(1.0, 0, -0.5), seed: 3, humo: 0.75, lucesDentro: false, luzFuego: 3 });
  const O2 = V(O.x - 0.15, O.y + 6.75 * S, O.z - 3.1 * S), S2 = 3.5;
  const F2 = makeFuegoCasa(R, { scene, huecos: [[-0.98, -0.12, 0.12, 1.15], [0.0, 0.1, -0.2, 1.2], [0.98, -0.12, 0.12, 1.05]].map(([x, y, z, w], i) => ({ nombre: 'tejado' + i, centro: V(x, y, z), normal: V(0, 0, 1), w, h: 0.9, tipo: 'llamas', cuarto: null })),
    viento: V(0.5, 0, -0.2), seed: 8, humo: 1.25, hollin: false, lucesDentro: false, luzFuego: 3, tejado: { alero: 0.7, cumbrera: 0.8, vuelo: 0.0 }, planta: { x0: 900, x1: 901, z0: 900, z1: 901 } });
  F1.G.position.copy(O); F1.G.scale.setScalar(S); F2.G.position.copy(O2); F2.G.scale.setScalar(S2);
  // el humo, más blando (sin bordes de disco) y teñido por el fuego en su parte baja
  F2.lenguas.forEach(l => { if (l.tipo === 'dentro') l.h = 0; else { l.h *= 1.5; l.w *= 1.25; } });        // el tejado: lenguas más altas (las de dentro no se ven)
  const NA = [[F1, 3.0, 8.0, 0.32], [F2, 0.0, 3.4, 0.6]];
  for (const [f, y0, y1, k] of NA) { f.HUM = []; f.G.traverse(o => { if (/^humo_(detras|delante)$/.test(o.name)) f.HUM.push(o); }); const m = f.HUM[0].material; f.nar = { value: k };
    m.uniforms.uNar = f.nar; m.vertexShader = m.vertexShader.replace('varying vec2 vQ, vC;', 'varying float vY; varying vec2 vQ, vC;').replace('vQ = position.xy;', 'vY = iPos.y; vQ = position.xy;');
    m.fragmentShader = m.fragmentShader.replace('varying vec2 vQ, vC;', 'uniform float uNar; varying float vY; varying vec2 vQ, vC;').replace('vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC);', 'vec4 tx = texture2D(tPuf, (ql + 0.5) * 0.5 + vC); tx.a = mix(tx.a, texture2D(tPuf, (ql + 0.5) * 0.5 + vC, 4.0).a, 0.9);').replace('if (a < 0.004) discard;', 'a *= smoothstep(0.5, 0.06, length(vQ + (nz.rg - 0.5) * 0.16)); if (a < 0.004) discard;')
      .replace('  #include <tonemapping_fragment>', `  { float na = uNar * (1.0 - smoothstep(${y0.toFixed(2)}, ${y1.toFixed(2)}, vY)) * mix(0.45, 1.25, nz.b); gl_FragColor.rgb += vec3(1.0, 0.36, 0.09) * na * (0.35 + 0.65 * clamp(0.55 - nw.y * 0.75, 0.0, 1.0)); }\n  #include <tonemapping_fragment>`); m.needsUpdate = true; }
  for (const f of [F1, F2]) for (const l of f.luces) f.G.remove(l);                    // las luces de cada hueco solo iluminan el humo: la escena, dos grandes
  const falsa = new THREE.PerspectiveCamera(); const camDe = (cam, o, s) => { falsa.position.copy(cam.position).sub(o).divideScalar(s); falsa.quaternion.copy(cam.quaternion); falsa.scale.set(1, 1, 1); falsa.fov = cam.fov; falsa.aspect = cam.aspect; falsa.near = cam.near / s; falsa.far = cam.far / s; falsa.updateProjectionMatrix(); falsa.updateMatrixWorld(true); return falsa; };
  const L1 = new THREE.PointLight(0xff8a3c, 0, 90, 1.6), L2 = new THREE.PointLight(0xff7426, 0, 90, 1.6); L1.position.set(O.x + 1.8 * S, 5.0, O.z + 4.6); L2.position.set(O.x - 0.6, 10.5, O.z + 1.0); scene.add(L1, L2);
  function set(t, cam, k) {
    F1.set(t, camDe(cam, O, S), { k }); F2.set(t, camDe(cam, O2, S2), { k: x => cl(k(x) * 1.0) });
    for (const [F, kr, ka, y0, y1] of [[F1, 1.75, 0.5, -9, -8], [F2, 1.65, 0.56, 0.3, 2.2]]) for (const o of F.HUM) { const A = o.geometry.attributes, p = A.iPos.array, l = A.iLuz.array, n = o.geometry.instanceCount; for (let i = 0; i < n; i++) { p[i * 4 + 3] *= kr; l[i * 4 + 3] *= ka * sm(y0, y1, p[i * 4 + 1]); } }
    F1.nar.value = 0.32 * k(t); F2.nar.value = 0.6 * k(t);
    const kk = k(t), fl = 1 + 0.09 * Math.sin(TAU * 1.9 * t) + 0.07 * Math.sin(TAU * 4.3 * t + 1) + 0.05 * Math.sin(TAU * 7.7 * t + 2), f2 = 1 + 0.1 * Math.sin(TAU * 1.4 * t + 2.2) + 0.08 * Math.sin(TAU * 5.1 * t + 0.4);
    L1.intensity = 62 * kk * fl; L2.intensity = 165 * kk * f2;
  }
  return { CH, G, F1, F2, set, L1, L2 };
}

// ------------------------------------------------------------------ vegetación: hierbas y cañas de la ribera (tarjetas) y pinos
async function plantas(R, scene, CH) {
  const img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = PH + 'extra/' + n + '.jpg'; });
  const [gd, ga] = await Promise.all([img('grass_medium_01_dry_diff_2k'), img('grass_medium_01_Alpha_2k')]);
  const A = lienzo(1024, 512), y = A.getContext('2d', { willReadFrequently: true });
  [[402, 1540, 618, 259], [1201, 1550, 499, 210], [61, 1784, 351, 246], [1181, 1772, 436, 260]].forEach(([x0, y0, w, h], k) => {
    const c = lienzo(w, h), a = c.getContext('2d', { willReadFrequently: true }), c2 = lienzo(w, h), b = c2.getContext('2d', { willReadFrequently: true }); a.drawImage(gd, x0, y0, w, h, 0, 0, w, h); b.drawImage(ga, x0, y0, w, h, 0, 0, w, h);
    const D = a.getImageData(0, 0, w, h), B = b.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) D.data[i * 4 + 3] = B[i * 4]; a.putImageData(D, 0, 0);
    const s = Math.min(500 / w, 250 / h); y.drawImage(c, (k % 2) * 512 + 256 - w * s / 2, Math.floor(k / 2) * 256 + 254 - h * s, w * s, h * s);
  });
  { const D = y.getImageData(0, 0, 1024, 512), d = D.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 150; d[i + 1] = 125; d[i + 2] = 85; } y.putImageData(D, 0, 0); }
  const tx = new THREE.CanvasTexture(A); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const mat = (col) => new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95, color: col, vertexColors: true });
  const matas = (lista, col) => {                               // [x, z, ancho, alto, celda, tono]
    const p = [], n = [], u = [], c = [], idx = [];
    lista.forEach(([x, z, w, h, ce, to], i) => { const y0 = hT(x, z) - 0.04; for (let q = 0; q < 2; q++) { const a = rnd(i * 3.1) * TAU + q * 1.45, dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2, k = p.length / 3, u0 = (ce % 2) / 2, v0 = 1 - Math.floor(ce / 2) / 2 - 0.5, le = (rnd(i * 7.7 + q) - 0.5) * 0.3 * h;
      p.push(x - dx, y0, z - dz, x + dx, y0, z + dz, x + dx + le, y0 + h, z + dz + le, x - dx + le, y0 + h, z - dz + le); for (let j = 0; j < 4; j++) { n.push(0, 0.9, 0.45); const o = (j < 2 ? 0.45 : 1) * to; c.push(o, o, o); }
      u.push(u0 + 0.004, v0 + 0.004, u0 + 0.496, v0 + 0.004, u0 + 0.496, v0 + 0.496, u0 + 0.004, v0 + 0.496); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat(col)); m.receiveShadow = true; scene.add(m); return m;
  };
  const orilla = [], campo = [];
  for (let i = 0; i < 1500; i++) {                              // cañas y hierbas altas en la orilla (dejan libre el paso del mangote y del operador)
    const s = rnd(i) < 0.5 ? -1 : 1, x = 0.9 + s * (2.9 + Math.pow(rnd(i + 0.31), 1.6) * 44), d = mx(-0.7, 1.55, rnd(i + 0.62)), z = borde(x) + d; if (fb(x * 0.4, 3.3) < 0.36 && Math.abs(x) < 16) continue;
    const al = mx(0.35, 1.05, rnd(i + 0.9)) * (Math.abs(x - 0.9) > 5 ? mx(1, 1.75, rnd(i + 0.45)) : 0.85); orilla.push([x, z, al * mx(0.75, 1.1, rnd(i + 0.7)), al, Math.floor(rnd(i + 0.2) * 4), mx(0.55, 1.05, rnd(i + 0.8))]); }
  for (let i = 0; i < 1700; i++) {                              // matas del campo, fuera de la explanada
    const x = (rnd(i + 500) - 0.5) * 70, z = 2.2 - Math.pow(rnd(i + 500.4), 1.2) * 44; if (Math.abs(x - 1.1) < 5.6 + 1.2 * rnd(i) && z > -15) continue; const X = (x - CASA.O.x) / CASA.S, Z = (z - CASA.O.z) / CASA.S; if (Math.abs(X) < 9.3 && Z > -18.6 && Z < 5.5) continue;
    const al = mx(0.22, 0.6, rnd(i + 501)); campo.push([x, z, al * 1.7, al, Math.floor(rnd(i + 502) * 4), mx(0.55, 1, rnd(i + 503))]); }
  { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.75 + 0.5 * h2(Math.round(p.getX(i) * 40), Math.round(p.getY(i) * 40 + p.getZ(i) * 91)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.6, p.getZ(i) * k * 0.85); } g.computeVertexNormals();
    const N = 900, im = new THREE.InstancedMesh(g, R.pbr('grava', { color: 0xd8ccba, rep: [0.4, 0.4] }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); im.receiveShadow = true;
    for (let i = 0; i < N; i++) { const or = i < 520; let x = or ? (rnd(i + 900) - 0.5) * 26 : 1 + (rnd(i + 900) - 0.5) * 11; if (or && Math.abs(x - 0.1) < 1.0) x += 2.3; const z = or ? borde(x) + mx(0.2, 2.0, rnd(i + 901)) : mx(-13, 2.2, rnd(i + 901)), r = Math.pow(rnd(i + 902), 3) * (or ? 0.16 : 0.055) + 0.014;
      q.setFromEuler(new THREE.Euler(rnd(i) * 0.5, rnd(i + 7) * TAU, rnd(i + 5) * 0.5)); M.compose(V(x, hT(x, z) + r * 0.12, z), q, V(r, r, r)); im.setMatrixAt(i, M); im.setColorAt(i, c.setScalar(mx(0.45, 1.0, rnd(i + 903)))); } scene.add(im); }
  const m1 = matas(orilla, new THREE.Color(0.78, 0.95, 0.55)), m2 = matas(campo, new THREE.Color(0.95, 0.95, 0.68));
  // los pinos del chalet, en otros sitios: detrás de la casa, a los lados y en la otra orilla lejana
  const SIT = [[-13.5, -13, 1.05], [13.2, -17, 1.15], [-17, -25, 1.25], [18, -9, 0.95], [21.5, -24, 1.2], [-11, -44, 1.35], [6, -47, 1.3], [-24, -9, 1.05], [28, -15, 1.1], [-31, -20, 1.3], [35, -30, 1.4], [-39, -8, 1.2], [44, -12, 1.2], [15, -40, 1.3], [-26, -41, 1.4], [30, -46, 1.45], [-48, -30, 1.5], [54, -36, 1.5], [-62, -14, 1.4], [66, -20, 1.4], [-8, -62, 1.5], [22, -66, 1.6], [-40, -62, 1.6], [48, -64, 1.6], [-16, -86, 1.7], [4, -92, 1.8], [30, -90, 1.7], [-34, -92, 1.8], [-54, -84, 1.7], [56, -92, 1.8], [-74, -70, 1.7], [76, -72, 1.7], [14, -78, 1.6], [-4, -100, 1.8], [44, -104, 1.8], [-24, -108, 1.9], [-84, -40, 1.6], [90, -44, 1.6]];
  const q = new THREE.Quaternion(), M = new THREE.Matrix4(), PIN = [];
  CH.pinos.forEach((par, v) => { const L = SIT.filter((_, i) => i % 2 === v); for (const im of par) { const o = new THREE.InstancedMesh(im.geometry, im.material, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    L.forEach(([x, z, s], i) => { q.setFromAxisAngle(UP, rnd(x + z * 7) * TAU); M.compose(V(x, hT(x, z), z), q, V(s, s * mx(0.85, 1.1, rnd(x)), s)); o.setMatrixAt(i, M); }); scene.add(o); PIN.push(o); } });
  return { m1, m2, PIN };
}

// ------------------------------------------------------------------ montes y arboleda lejanos: tapan el horizonte liso a los lados de la casa
function montes(scene) {
  for (const [ra, h0, h1, c0, c1, se, copas] of [[330, 14, 40, 0x4a4a60, 0x3c3e52, 5.1, 0], [135, 4.2, 8.5, 0x2c3029, 0x171c18, 17.3, 1]]) {
    const p = [], c = [], ix = [], n = copas ? 900 : 300, a0 = new THREE.Color(c0), a1 = new THREE.Color(c1);
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = (u - 0.5) * Math.PI * 1.3, k = cl(fb(u * 9 + se, 1.3)), b = copas ? 1.6 * fb(u * 120 + se, 4.7) + 0.9 * Math.abs(Math.sin(u * 330 + 3 * fb(u * 60, 8.1))) : 0;
      const x = Math.sin(a) * ra, z = -12 - Math.cos(a) * ra; p.push(x, -4, z, x, h0 + (h1 - h0) * k + b, z);
      c.push(a0.r, a0.g, a0.b, a1.r, a1.g, a1.b); if (i < n) { const j = i * 2; ix.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; scene.add(m);
  }
}

// ------------------------------------------------------------------ todo junto
export async function makeMundo(R, { scene, renderer }) {
  // el sol se pone a la espalda de la cámara (a la derecha): ilumina la trasera del camión; detrás de la casa, el cielo violeta
  const E = await R.entorno(renderer, scene, { hdri: 'belfast_sunset_puresky', intensidad: 0.42, sombraTam: 26, sombraRes: 2048 });
  const az = Math.atan2(E.dir.z, E.dir.x), quiero = Math.atan2(0.86, 0.5), rot = az - quiero; scene.environmentRotation.y = rot; scene.backgroundRotation.y = rot;
  const el = 0.3; E.dir.set(Math.cos(quiero) * Math.cos(el), Math.sin(el), Math.sin(quiero) * Math.cos(el));
  E.sol.color.setRGB(1.0, 0.72, 0.5); E.sol.intensity = 1.7; E.sol.shadow.bias = -0.0004; E.sol.shadow.normalBias = 0.03; E.seguir(V(1.2, 0, -4));
  terreno(R, scene); montes(scene);
  const RIO = rio(renderer, scene), CAM = camion(R, scene), CA = await casa(R, scene, renderer), PL = await plantas(R, scene, CA.CH);
  const ocultos = [PL.m1, PL.m2];
  function set(t, cam, o) {
    CA.set(t, cam, o.k); RIO.U.uT.value = t; RIO.U.uCam.value.copy(cam.position);
    const des = f => Math.max(0, Math.sin(TAU * (t * 1.55 + f))) ** 6 + 0.7 * Math.max(0, Math.sin(TAU * (t * 1.55 + f + 0.14))) ** 8;
    CAM.AZ.forEach((m, i) => { m.emissiveIntensity = 0.5 + 4.2 * des(i * 0.5); });
  }
  return { E, set, hT, persiana: CAM.persiana, palanca: CAM.palanca, pomo: CAM.pomo, reflejar: cam => RIO.reflejar(cam, ocultos), CAM, CA, RIO, PL };
}
