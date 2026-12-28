// EL TRAJE del bombero que silba: chaquetón con canesú, tapeta y cremallera, manga unida al tronco sin escalón, y la ERA puesta desde el principio. P.mascara(k): 0 colgada en el pecho … 1 en la cara
// TRAJE DE INTERVENCIÓN con volumen para los bomberos del kit (realismo.js): el cuerpo deja de marcarse bajo la tela.
//   import { vestir } from '…/realismo/traje.js';
//   const P = R.bombero({ era: false, visera: false, traje: 'arena', … }); vestir(P, { era: true, casco: 0xf2c21a });
// Prendas = superficies propias alrededor del cuerpo en reposo (chaquetón con faldón, cuello, mangas con puño, perneras que caen
// sobre la bota) con pliegues en la geometría, y con el MISMO esqueleto: todas las poses del kit valen igual. Encima, en las
// coordenadas de cada prenda (bordes limpios siempre): bandas amarillo-plata-amarillo, bolsillos, cierre, rodilleras, atalajes.
// Opciones: color (tela), casco (color), era (espaldera, botella, atalajes, máscara y latiguillo), suciedad (0–1), semilla.
import * as THREE from 'three';
import { pbr } from '../../../bomberados/plantillas/realismo/realismo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mx(mx(h2(i, j), h2(i + 1, j), u), mx(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.07 + 5.1, y * 2.07 + 1.7) * 0.3 + n2(x * 4.13 + 9.2, y * 4.13 + 3.3) * 0.15;
// tabla [y, …valores] con curva cúbica: la tangente es continua y la tela no enseña facetas
const tab = (T, y) => { const N = T.length; y = cl(y, T[0][0], T[N - 1][0]); let i = 0; while (i < N - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = b[0] - a[0], u = (y - a[0]) / h, p = T[Math.max(0, i - 1)], q = T[Math.min(N - 1, i + 2)], u2 = u * u, u3 = u2 * u;
  return a.slice(1).map((v, k) => { const w = b[k + 1], m0 = (w - p[k + 1]) / (b[0] - p[0]), m1 = (q[k + 1] - v) / (q[0] - a[0]); return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * w + (u3 - u2) * h * m1; }); };

// ------------------------------------------------------------------ materiales (compartidos)
let MAT = null; const U_ERA = { value: 1 };                                    // cuánto han subido los atalajes, del cinturón al hombro (0–1)
let _na = null; const NA = () => { if (_na) return _na; const n = 64, d = new Uint8Array(n * n); let s = 24681357; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = (s >>> 16) & 255; } _na = new THREE.DataTexture(d, n, n, THREE.RedFormat); _na.minFilter = _na.magFilter = THREE.LinearFilter; _na.wrapS = _na.wrapT = THREE.RepeatWrapping; _na.unpackAlignment = 1; _na.needsUpdate = true; return _na; };      // el ruido de las arrugas finas, en textura
function materiales() {
  if (MAT) return MAT;
  const tr = pbr('tela_traje').normalMap.clone(); tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.repeat.set(1, 1); tr.needsUpdate = true;
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  // costuras (atributo cs: distancia al canto y recorrido, en metros), trama antidesgarro de la tela y un pelo de ventaja en profundidad (m) para lo que va cosido encima: nunca asoma la tela de debajo
  const cose = (m, { hilo = [0.40, 0.33, 0.20], bias = 0, trama = 0, cola = false } = {}) => {
    m.onBeforeCompile = s => { if (trama) { s.uniforms.uNa = { value: NA() }; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float hP = 0.0042 * (kArr - 0.4); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hP) * r1 + dFdy(hP) * r2)); }`); } if (cola) s.uniforms.uEra = U_ERA; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cs; varying vec2 vCs; varying vec2 vTe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCs = cs; vTe = uv;');
      if (bias) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 pb = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ${bias.toFixed(4)}${cola ? ' * (1.0 - smoothstep(10.9, 11.7, uv.y))' : ''}, 1.0); gl_Position.z = pb.z / pb.w * gl_Position.w; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCs; varying vec2 vTe; float kPt = 0.0, kArr = 0.0;' + (trama ? '\nuniform sampler2D uNa; float nA(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return texture2D(uNa, (i + f + 0.5) / 64.0).r; }' : '') + (cola ? ' uniform float uEra;' : '')).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (cola ? '\nif (vTe.y > 14.0 * uEra) discard;' : '')).replace('#include <color_fragment>', `#include <color_fragment>
      { ${trama ? `vec2 qa = vTe * vec2(0.85, 0.62) + 0.9 * nA(vTe * 0.55 + 4.0), qb = vec2(vTe.x * 0.9 + vTe.y * 1.3, vTe.y * 1.1 - vTe.x * 1.2) + 1.1 * nA(vTe * 0.8 + 9.0); float a1 = (nA(qa) - 0.5) / 0.20, a2 = (nA(qb * 1.2) - 0.5) / 0.17; a1 = exp(-a1 * a1); a2 = exp(-a2 * a2); float ma = smoothstep(0.25, 0.75, nA(vTe * 0.42 + 21.0)); kArr = 0.65 * a1 * (0.35 + ma) + 0.42 * a2 * (1.2 - ma); diffuseColor.rgb *= 0.92 + 0.12 * kArr; vec2 g = vTe * 11.0, w = fwidth(g), q = abs(fract(g) - 0.5); float ve = 1.0 - smoothstep(0.15, 0.5, max(w.x, w.y)), l = max(smoothstep(0.44, 0.47, q.x), smoothstep(0.44, 0.47, q.y)); vec2 h = vTe * 66.0, wh = fwidth(h); float vh = 1.0 - smoothstep(0.25, 0.7, max(wh.x, wh.y)); diffuseColor.rgb *= 1.0 - ${trama.toFixed(2)} * l * ve + 0.10 * vh * sin(h.x * 6.2832) * sin(h.y * 6.2832);` : ''}
        float d = vCs.x, fw = max(fwidth(d), 1e-5), v2 = 1.0 - smoothstep(0.0006, 0.0022, fw), a = 1.0 - smoothstep(0.0003, 0.0003 + fw, min(abs(d - 0.0050), abs(d - 0.0105))), p = smoothstep(0.30, 0.38, abs(fract(vCs.y / 0.0044) - 0.5) + 0.0) ; float sur = 1.0 - smoothstep(0.0004, 0.0022, min(abs(d - 0.0050), abs(d - 0.0105)));
        diffuseColor.rgb *= 1.0 - 0.35 * sur * v2; kPt = a * (1.0 - p) * v2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${hilo.map(x => x.toFixed(3)).join(', ')}), kPt * 0.65); if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.050, 0.047, 0.044); kPt = 0.0; } }`); };      // por dentro, forro liso y oscuro: ni letras ni bandas
    m.customProgramCacheKey = () => 'cose' + hilo + bias + trama + cola; return m; };
  MAT = {
    tela: cose(std({ roughness: 0.96, normalMap: tr, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide }), { trama: 0.045 }),
    parche: cose(std({ roughness: 0.96, normalMap: tr, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide }), { trama: 0.045, bias: 0.010 }),
    ama: cose(std({ roughness: 0.62, emissive: 0x5a6a00, emissiveIntensity: 0.08 }), { bias: 0.024, hilo: [0.35, 0.42, 0.05] }),
    plata: cose(std({ roughness: 0.36, metalness: 0.5, emissive: 0x9aa0a8, emissiveIntensity: 0.03 }), { bias: 0.027 }),
    correa: cose(std({ roughness: 0.86, normalMap: tr, normalScale: new THREE.Vector2(0.5, 0.5) }), { bias: 0.022, cola: true, hilo: [0.055, 0.055, 0.058] }),
    nuca: cose(std({ roughness: 0.95, normalMap: tr, normalScale: new THREE.Vector2(0.6, 0.6), side: THREE.DoubleSide }), { hilo: [0.09, 0.09, 0.09] }),
    negro: std({ roughness: 0.82, normalMap: tr, normalScale: new THREE.Vector2(0.4, 0.4) }),
    goma: new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.55 }),
    placa: new THREE.MeshPhysicalMaterial({ color: 0x0e0f11, roughness: 0.82, specularIntensity: 0.35, envMapIntensity: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.28 }),
    botella: new THREE.MeshPhysicalMaterial({ color: 0x24272b, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    lente: new THREE.MeshPhysicalMaterial({ color: 0x0c1116, roughness: 0.05, metalness: 0, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.10, depthWrite: false }),
    oro: new THREE.MeshPhysicalMaterial({ color: 0x6b4a16, metalness: 0.85, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 }),
    cuello: new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.92, side: THREE.DoubleSide }),
    forro: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.95, side: THREE.DoubleSide }),
  };
  for (const n of ['correa', 'nuca', 'placa', 'negro', 'goma', 'cuello', 'forro']) MAT[n].userData.brilloFuego = 0.22;      // lo negro recibe un reflejo cálido leve, no se pone naranja
  return MAT;
}

// ------------------------------------------------------------------ pesos del esqueleto: los del cuerpo más cercano en reposo
function pesador(P, k) {
  const C = P.C, hb = {}; C.huesos.forEach((b, i) => { hb[b.n] = i; });
  const L = {}; for (const [n, rs] of Object.entries({ torso: [1, 2, 3], tronco: [1, 2], brazo: [3, 4, 2], pierna: [6, 7] })) { const a = []; for (let i = 0; i < C.nv; i += n === 'torso' ? 2 : 1) if (rs.includes(C.reg[i])) a.push(i); L[n] = Int32Array.from(a); }
  const top4 = m => { const e = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const s = e.reduce((a, b) => a + b[1], 0) || 1; return e.map(([i, w]) => [i, w / s]); };
  const cerca = (p, zona, lado) => {
    const I = L[zona], X = C.pos, b = [[9, 0], [9, 0], [9, 0], [9, 0]];
    for (let q = 0; q < I.length; q++) { const i = I[q], dx = X[i * 3] - p.x; if (lado && X[i * 3] * lado < -0.01) continue; const dy = X[i * 3 + 1] - p.y, dz = X[i * 3 + 2] - p.z, d = dx * dx + dy * dy + dz * dz; if (d < b[3][0]) { b[3] = [d, i]; for (let j = 3; j > 0 && b[j][0] < b[j - 1][0]; j--) [b[j], b[j - 1]] = [b[j - 1], b[j]]; } }
    const m = new Map(); for (const [d, i] of b) { const w = 1 / (d + 4e-4); for (let c = 0; c < 4; c++) m.set(C.si[i * 4 + c], (m.get(C.si[i * 4 + c]) || 0) + w * C.sw[i * 4 + c]); }
    let s = 0; for (const v of m.values()) s += v; for (const [a, v] of m) m.set(a, v / s); return m;
  };
  const suma = (m, i, w) => { if (w > 0) m.set(i, (m.get(i) || 0) + w); };
  return {
    // el faldón cuelga de la cadera y acompaña a los dos muslos, sin meterse entre las piernas
    torso: p => { const u = sm(1.03 * k, 0.9 * k, p.y); const alto = sm(1.37 * k, 1.45 * k, p.y); if (u <= 0) { if (alto >= 1) return top4(cerca(p, 'torso')); const m = new Map(); for (const [a, v] of cerca(p, 'tronco')) if (!/arm/.test(C.huesos[a].n)) suma(m, a, v * (1 - alto)); if (alto > 0) for (const [a, v] of cerca(p, 'torso')) suma(m, a, v * alto); return top4(m); } const m = new Map(), de = sm(-0.06 * k, 0.07 * k, p.z), q = mx(mx(1, 0.26, sm(0.95 * k, 0.72 * k, p.y)), mx(1, 0.02, sm(1.00 * k, 0.86 * k, p.y)), de), l = sm(-0.13, 0.13, p.x);      // por delante y por los lados el faldón va CON los muslos (al agacharse se apoya en ellos); por detrás cuelga
      if (u < 1) for (const [a, v] of cerca(p, 'tronco')) suma(m, a, v * (1 - u)); suma(m, hb['spine05'], u * q); suma(m, hb['upperleg02.L'], u * (1 - q) * l); suma(m, hb['upperleg02.R'], u * (1 - q) * (1 - l)); return top4(m); },
    brazo: (p, s) => top4(cerca(p, 'brazo', s)), pierna: (p, s) => top4(cerca(p, 'pierna', s)),
    reparte: (a, b, w) => { const m = new Map(); suma(m, hb[a], 1 - w); suma(m, hb[b], w); return top4(m); },
    tubo: (a, b) => (p, s, u) => { const m = new Map(); suma(m, hb[a], 1 - sm(0.12, 0.7, u)); suma(m, hb[b], sm(0.12, 0.7, u)); return top4(m); }, hb,
  };
}

// EL HOMBRO: entre la clavícula y el brazo, dos huesos más (solo para el traje) que giran 1/3 y 2/3 de lo que gira el brazo. Sin ellos la tela pasa de golpe de no girar a girar 90–130° y se estruja en una bola.
// Se ponen solos: su giro se lee del brazo cada vez que three calcula las matrices, así que valen para cualquier postura
function mediosHombros(P) {
  if (P.esqTraje) return P.esqTraje; const S = P.mesh.skeleton, bones = S.bones.slice(), inv = S.boneInverses.slice(), H = P.C.huesos.slice(); P.medio = {};
  for (const s of ['L', 'R']) { const b = P.bone[`upperarm01.${s}`], i = S.bones.indexOf(b); P.medio[s] = [1 / 3, 2 / 3].map((f, j) => { const m = new THREE.Bone(), u0 = m.updateMatrix; m.name = `hombro${j + 1}.${s}`; m.updateMatrix = function () { this.position.copy(b.position); this.quaternion.identity().slerp(b.quaternion, f); u0.call(this); }; b.parent.add(m); bones.push(m); inv.push(inv[i].clone()); H.push({ ...H[i], n: m.name }); return bones.length - 1; }); }
  P.C = Object.create(P.C, { huesos: { value: H, writable: true } }); return P.esqTraje = new THREE.Skeleton(bones, inv);
}
// reparte el giro: de los pesos [hueso, peso] de un punto, la parte del brazo (0–1) pasa por los dos huesos intermedios
function repartidor(P) { mediosHombros(P); const H = P.C.huesos, br = {}, cla = {}; H.forEach((b, i) => { const m = /^(upperarm0[12]|lowerarm0[12]|wrist|shoulder01|clavicle)\.([LR])$/.exec(b.n); if (!m) return; if (/arm|wrist/.test(m[1])) br[i] = m[2]; else if (m[1] === 'shoulder01') cla[i] = H.findIndex(q => q.n === `clavicle.${m[2]}`); });
  return w => { let a = 0, s = null, r = new Map(), B = new Map(); for (const [h, x] of w) { if (x <= 0) continue; if (br[h]) { a += x; s = br[h]; B.set(h, (B.get(h) || 0) + x); } else { const q = cla[h] ?? h; r.set(q, (r.get(q) || 0) + x); } } const [m1, m2] = s ? P.medio[s] : [], t = 1 - a, m = new Map(), pon = (h, x) => { if (x > 0) m.set(h, (m.get(h) || 0) + x); }, resto = x => { for (const [h, y] of r) pon(h, y / t * x); }, brazo = x => { for (const [h, y] of B) pon(h, y / a * x); };
    if (!s) resto(1); else if (a > 0.999) brazo(1); else if (a < 1 / 3) { resto(1 - 3 * a); pon(m1, 3 * a); } else if (a < 2 / 3) { pon(m1, 2 - 3 * a); pon(m2, 3 * a - 1); } else { pon(m2, 3 - 3 * a); brazo(3 * a - 2); }
    const e = [...m.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const T = e.reduce((x, y) => x + y[1], 0) || 1; return e.map(([h, x]) => [h, x / T]); }; }

// ------------------------------------------------------------------ acumulador de geometría por material
class Pieza {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.si = []; this.sw = []; this.i = []; this.j = []; this.s = []; }
  // malla (nu × nv) de f(u, v) en [u0, u1] × [v0, v1]; off(a, b) la separa por la normal; peso(p, a, b), color(p, a, b)
  poner(f, [u0, u1], [v0, v1], nu, nv, { off = 0, peso, color, uv = [1, 1], girar = false, cs = null, lod = true, quita = null }) {
    const b0 = this.p.length / 3, e = 1e-3, du = (u1 - u0), dv = (v1 - v0), Q = quita ? [] : null, mete = (I, a, b, c, d) => { if (Q && Q[a - b0] && Q[b - b0] && Q[c - b0] && Q[d - b0]) return; girar ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); };      // quita(p): lo que queda enterrado (la manga dentro del tronco y al revés) no se dibuja
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, u = u0 + du * a, v = v0 + dv * b, p = f(u, v), tu = f(u + e, v).sub(f(u - e, v)), tv = f(u, v + e).sub(f(u, v - e));
      const n = tu.cross(tv); if (n.lengthSq() < 1e-26) n.set(0, 1, 0); n.normalize(); if (girar) n.negate();
      const o = typeof off === 'function' ? off(a, b) : off, w = peso(p, a, b, u, v), c = color(p, a, b); if (Q) Q.push(quita(p)); p.addScaledVector(n, o);
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u * uv[0], v * uv[1]); this.c.push(c[0], c[1], c[2]); for (const [q, x] of w) { this.si.push(q); this.sw.push(x); } if (cs) { const z = cs(a, b); this.s.push(z[0], z[1]); } else this.s.push(1, 0);
    }
    const W = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b0 + j * W + i, b = a + 1, c = a + W, d = c + 1; mete(this.i, a, b, c, d); }
    // la malla de lejos: los mismos vértices, uno sí y uno no
    const pu = lod && nu > 7 && nu % 2 === 0 ? 2 : 1, pv = lod && nv > 7 && nv % 2 === 0 ? 2 : 1; for (let j = 0; j < nv; j += pv) for (let i = 0; i < nu; i += pu) { const a = b0 + j * W + i, b = a + pu, c = a + W * pv, d = c + pu; mete(this.j, a, b, c, d); }
    return this;
  }
  malla(P, mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setAttribute('cs', new THREE.Float32BufferAttribute(this.s, 2)); g.setIndex(this.i);
    const m = new THREE.SkinnedMesh(g, mat), g2 = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) g2.setAttribute(n, g.attributes[n]); g2.setIndex(this.j); m.userData.geo = [g, g2]; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.G.add(m); m.position.copy(P.mesh.position); m.quaternion.copy(P.mesh.quaternion); m.scale.copy(P.mesh.scale); m.updateMatrixWorld(true); m.bind(mediosHombros(P), P.mesh.bindMatrix); m.name = 'traje'; return m;
  }
}

export function vestir(P, o = {}) {
  const M = materiales(), k = P.info.H / 1.79, S = o.semilla ?? 1, W = pesador(P, k), RH = repartidor(P), col = new THREE.Color(o.color ?? 0x8f7c55), suc = o.suciedad ?? 0.6, era = !!o.era;
  const pr = P.prendas; if (pr) { pr.chaq.visible = false; pr.pant.visible = false; }
  const viejo = P.extra.find(e => e.name === 'casco'); if (viejo) viejo.removeFromParent();
  const T = new Pieza(), A = new Pieza(), PL = new Pieza(), N = new Pieza(), PA = new Pieza(), CO = new Pieza(), NU = new Pieza(), NE = new Pieza(), NP = new Pieza();

  // -------------------------------------------------------------- superficies en reposo (u: 0–1 alrededor, u = 0,25 delante)
  // torso y faldón: [y, medio ancho, delante, detrás]
  const TT = [[0.69, 0.262, 0.190, -0.140], [0.78, 0.252, 0.185, -0.143], [0.88, 0.233, 0.177, -0.142], [0.98, 0.209, 0.163, -0.133], [1.03, 0.196, 0.154, -0.124], [1.1, 0.203, 0.166, -0.124], [1.2, 0.206, 0.172, -0.122], [1.3, 0.208, 0.172, -0.124], [1.37, 0.206, 0.160, -0.122], [1.42, 0.196, 0.142, -0.112], [1.46, 0.176, 0.126, -0.097], [1.5, 0.145, 0.113, -0.079], [1.54, 0.104, 0.102, -0.054], [1.57, 0.078, 0.086, -0.036]];
  const y0 = 0.69, y1 = 1.57, sup = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
  // la manga y el tronco se funden: cada uno sabe a qué distancia está el otro y los dos se hinchan hacia el mismo sitio en la costura
  const EJ = [[0.112, 1.446, 0.022, 0.050], [0.187, 1.424, 0.022, 0.076], [0.262, 1.338, 0.019, 0.075], [0.358, 1.234, 0.020, 0.072]], KU = 0.062;
  const dBra = p => { const X = Math.abs(p.x), D = []; let m = 9; for (let i = 0; i < 3; i++) { const a = EJ[i], b = EJ[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], h = cl(((X - a[0]) * ux + (p.y - a[1]) * uy + (p.z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz)), dx = X - a[0] - h * ux, dy = p.y - a[1] - h * uy, dz = p.z - a[2] - h * uz, l = Math.hypot(dx, dy, dz) || 1e-6, d = l - mx(a[3], b[3], h); m = Math.min(m, d); D.push([d, dx / l, dy / l, dz / l]); }
    let x = 0, y = 0, z = 0; for (const q of D) { const w = Math.exp(-(q[0] - m) / 0.010); x += w * q[1]; y += w * q[2]; z += w * q[3]; } const l = Math.hypot(x, y, z) || 1; return [m, [x / l * Math.sign(p.x), y / l, z / l]]; };      // la dirección, mezclada entre tramos: a saltos, la tela se doblaba sobre sí misma (una rajita negra en el canesú)
  const dTor = p => { const y = cl(p.y, y0, y1), [w, f, b] = tab(TT, y), n = mx(2.45, 2.1, sm(1.4, 1.55, y)), zc = (f + b) / 2, d = (f - b) / 2, ax = Math.abs(p.x) / w, az = Math.abs(p.z - zc) / d, ro = Math.pow(Math.pow(ax, n) + Math.pow(az, n), 1 / n), al = sm(1.36, 1.5, y); let nx = Math.sign(p.x) * Math.pow(ax, n - 1) / w, nz = Math.sign(p.z - zc) * Math.pow(az, n - 1) / d; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const q = V(nx, 0.9 * al, nz).normalize(); return [(ro - 1) * Math.min(w, d) * mx(1, 0.75, al), [q.x, q.y, q.z]]; };
  const funde = (p, na, [d, nb]) => { const h = cl(1 - Math.abs(d) / KU); if (h <= 0 || !nb) return p; const o = h * h * KU * 0.30, w = 0.5 * h; let x = mx(na[0], nb[0], w), y = mx(na[1], nb[1], w), z = mx(na[2], nb[2], w); const l = Math.hypot(x, y, z) || 1; p.x += x / l * o; p.y += y / l * o; p.z += z / l * o; return p; };
  const cresta = x => { const q = 0.5 + 0.5 * Math.sin(x); return q * q * (1.6 - 0.6 * q) - 0.42; };                                    // pliegue de tela: lomo redondo y valle ancho
  const pliegues = (a, y, X, del) => {
    const an = 0.6 + 0.8 * n2(Math.cos(a) * 2.2 + 7 + S, Math.sin(a) * 2.2 + y * 3), ab = sm(1.0, 0.78, y); let r = 0;
    for (const g of [1, -1]) { const dx = (X - g * 0.185) * g, dy = y - 1.33, ds = Math.hypot(dx, dy), th = Math.atan2(dy, -dx); if (dx < 0.05 && ds < 0.30) r += 0.0135 * (g > 0 ? 1 : 0.85) * cresta(th * 6.2 + g * 0.9 + (del ? 0 : 2) + 9 * ds + 1.2 * Math.sin(ds * 26 + g)) * Math.exp(-(((ds - 0.085) / 0.075) ** 2)) * an; }      // salen de la axila hacia el pecho
    r += 0.0105 * cresta((y + 0.16 * X * (del ? 1 : -1) + 0.012 * Math.sin(a * 3 + S) + 0.007 * Math.sin(a * 7)) * TAU / 0.062) * Math.exp(-(((y - 1.115) / 0.055) ** 2)) * an;                             // la tela se amontona encima del cinturón
    r += 0.0075 * cresta(a * 15 + 2.2 * Math.sin(a * 3 + S)) * Math.exp(-Math.abs(y - 1.026) / 0.05) * (0.4 + 0.8 * an) * (Math.abs(y - 1.026) > 0.022 ? 1 : 0.35);                                              // y se frunce en él
    r += 0.0080 * cresta((X * 0.62 + y) * TAU / 0.155 + 1.1 * Math.sin(X * 11) + S) * sm(1.02, 1.12, y) * (1 - sm(1.30, 1.42, y)) * (0.3 + an * 0.7);                                                          // una diagonal larga, del peso en una pierna
    r += ab * (0.021 * cresta(a * 5 + 1.3 * Math.sin(a * 2 + S) + 1.8 * (y - 0.7)) + 0.0085 * cresta(a * 11 + 2.1 * Math.sin(a * 3 + 2 * S)) * n2(a * 1.7 + 3, 5));                                               // el faldón cae en cañones desiguales
    return r;
  };
  let LISO = false; const liso = f => (u, v) => { LISO = true; const p = f(u, v); LISO = false; return p; };                                  // liso(torso): sin arrugas, para lo que va ceñido (cinturón, correas)
  const torso = (u, v) => {
    const y = mx(y0, y1, v), [w, f, b] = tab(TT, y), a = u * TAU, n = mx(2.45, 2.1, sm(1.4, 1.55, y)), zc = (f + b) / 2, d = (f - b) / 2;
    const cae = sm(1.0, 0.72, y), lom = sm(1.46, 1.34, y), c = sup(Math.cos(a), n), s = sup(Math.sin(a), n), X = w * c;
    let r = pliegues(a, y, X, s > 0) * sm(1.50, 1.40, y) + lom * 0.020 * (fb(Math.cos(a) * 1.9 + S, Math.sin(a) * 1.9 + y * 7) - 0.5) + lom * 0.013 * (fb(Math.cos(a) * 4 + 3 * S, Math.sin(a) * 4 + y * 17) - 0.5);
    r *= 1.3; if (LISO) r = 0.002; r *= 1 - 0.88 * Math.exp(-(((y - 1.026) / 0.026) ** 2));
    r += 0.010 * Math.exp(-(((y - 1.088) / 0.035) ** 2)) - 0.012 * Math.exp(-(((y - 1.025) / 0.022) ** 2)) + 0.006 * Math.exp(-(((y - 0.965) / 0.03) ** 2));      // el cinturón aprieta y la tela abulta encima y debajo
    r *= 1 - 0.62 * Math.exp(-(((Math.abs(X) - 0.120) / 0.040) ** 2)) * sm(1.03, 1.14, y);                                              // debajo del atalaje la tela va aplastada
    const yo = cae * (0.010 * Math.sin(a * 2 + 0.7) + 0.007 * Math.sin(a * 5 + S)), p = V((w + r) * c, y + yo * (1 - sm(0, 0.3, v)), zc + (d + r) * s);
    if (y > 1.16 && Math.abs(p.x) > 0.07) { const q = dTor(p); funde(p, q[1], dBra(p)); }
    return p.multiplyScalar(k);
  };
  // tubo a lo largo de una línea de puntos con radio [s, rx, rz] y pliegues; u = 0,25 mira a «frente»
  const tubo = (pts, R, frente, arr) => {
    const C = new THREE.CatmullRomCurve3(pts.map(p => p.clone().multiplyScalar(k)), false, 'centripetal', 0.5), TB = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60, t = C.getTangentAt(s), z = frente.clone().addScaledVector(t, -frente.dot(t)).normalize(); TB.push([C.getPointAt(s), z, new THREE.Vector3().crossVectors(t, z).normalize()]); }
    return (u, v) => { const q = cl(v) * 60, i = Math.min(59, Math.floor(q)), f = q - i, a = u * TAU, [rx, rz] = tab(R, cl(v)), r = arr(u, cl(v), a); const g = j => TB[i][j].clone().lerp(TB[i + 1][j], f);
      return g(0).addScaledVector(g(2), (rx + r) * k * Math.cos(a)).addScaledVector(g(1), (rz + r) * k * Math.sin(a)); };
  };
  const brazoT = sg => tubo([V(sg * 0.100, 1.446, 0.022), V(sg * 0.187, 1.424, 0.022), V(sg * 0.262, 1.338, 0.019), V(sg * 0.358, 1.234, 0.02), V(sg * 0.432, 1.172, 0.116), V(sg * 0.494, 1.113, 0.204)],
    [[0, 0.044, 0.048], [0.2, 0.073, 0.079], [0.4, 0.071, 0.075], [0.62, 0.066, 0.068], [0.74, 0.055, 0.055], [0.84, 0.048, 0.048], [0.97, 0.041, 0.041], [1, 0.040, 0.040]], V(0, 0, 1),
    (u, v, a) => { const li = 1 - 0.75 * Math.max(sm(0.335, 0.37, v) * (1 - sm(0.45, 0.485, v)), sm(0.76, 0.795, v) * (1 - sm(0.875, 0.91, v))), co = Math.exp(-(((v - 0.61) / 0.12) ** 2)), pu = Math.exp(-(((v - 0.90) / 0.06) ** 2)), an = 0.45 + 0.9 * n2(Math.cos(a) * 1.4 + S * 5 + sg, Math.sin(a) * 1.4 + v * 7);
      return li * sm(0.06, 0.2, v) * ((0.0145 * co + 0.0045) * cresta(v * 74 + 2.1 * Math.sin(a + S + sg) + 0.9 * Math.sin(2 * a)) * an + 0.0070 * pu * cresta(v * 120 + 1.5 * Math.sin(a * 2 + sg)) * an + 0.0065 * cresta(v * 27 + 2.6 * Math.sin(a - 0.6 * sg) + S) * (1 - sm(0.42, 0.6, v))) + 0.014 * sm(0.05, 0.24, v) * (fb(Math.cos(a) * 1.5 + sg * 3 + S, Math.sin(a) * 1.5 + v * 10) - 0.5) + 0.006 * (fb(Math.cos(a) * 3 + S, Math.sin(a) * 3 + v * 24) - 0.5); });
  const brazo = sg => { const f = brazoT(sg); return (u, v) => { const p = f(u, v); if (v > 0.5) return p; p.multiplyScalar(1 / k); return funde(p, dBra(p)[1], dTor(p)).multiplyScalar(k); }; };
  const pierna = sg => tubo([V(sg * 0.104, 0.95, 0.012), V(sg * 0.114, 0.8, 0.036), V(sg * 0.133, 0.64, 0.036), V(sg * 0.153, 0.52, 0.03), V(sg * 0.178, 0.36, 0.004), V(sg * 0.192, 0.2, 0.006), V(sg * 0.2, 0.085, 0.014)],
    [[0, 0.094, 0.110], [0.2, 0.095, 0.106], [0.38, 0.096, 0.106], [0.52, 0.094, 0.102], [0.7, 0.092, 0.098], [0.88, 0.096, 0.104], [1, 0.104, 0.116]], V(0, 0, 1),
    (u, v, a) => { const ro = Math.exp(-(((v - 0.5) / 0.09) ** 2)), ab = sm(0.72, 0.96, v); const pa = sm(0.3, 0.62, fb(Math.cos(a) * 1.3 + S * 3 + sg, Math.sin(a) * 1.3 + v * 8)); return (0.001 + 0.005 * ro + 0.008 * ab) * pa * Math.sin(v * (38 + 4 * S) + 2.4 * Math.sin(a + 2 * S + sg) + 1.1 * Math.sin(2 * a + S)) + 0.024 * (fb(Math.cos(a) * 1.4 + sg * 2 + S, Math.sin(a) * 1.4 + v * 7) - 0.5) + 0.009 * (fb(Math.cos(a) * 3 + S, Math.sin(a) * 3 + v * 22) - 0.5); });

  // -------------------------------------------------------------- color: variación de la tela, hollín arriba y barro abajo
  const tinte = (base, mul = 1, polvo = 1) => (p) => { const y = p.y / k, nn = fb(p.x * 9 + S * 3 + p.z * 5, y * 9), n3 = fb(p.x * 31 + p.z * 23, y * 31 + S), h = suc * 0.55 * sm(0.45, 0.8, fb(p.x * 4 + S * 7, y * 3.2 + p.z * 4)) * sm(0.7, 1.35, y), b = suc * sm(0.42, 0.1, y + 0.16 * (nn - 0.5));
    let m = mul * (0.8 + 0.34 * nn) * (0.93 + 0.14 * n3); const c = [base.r * m, base.g * m, base.b * m]; const H = [0.018, 0.017, 0.016], B = [0.085, 0.05, 0.03], PO = [0.26, 0.20, 0.125], ax = Math.abs(p.x) / k, po = 0.62 * Math.max(sm(0.40, 0.49, ax) * (y > 1 ? 1 : 0), 0.55 * sm(0.76, 0.69, y) * (y > 0.6 ? 1 : 0), 0.7 * sm(0.50, 0.12, y)) * sm(0.32, 0.72, nn * 0.6 + n3 * 0.4 + 0.10) * polvo; return c.map((x, i) => mx(mx(mx(x, H[i], h), B[i], 0.8 * b), PO[i], po)); };
  const cT = tinte(col), cP = tinte(col, 0.86, 0), cO = tinte(col, 0.7), cY = tinte(new THREE.Color(0x2e2a24), 1.0), plano = (r, g, b) => p => { const s = 1 - 0.4 * suc * sm(0.4, 0.75, fb(p.x * 12 + S, p.y * 12 + p.z * 9)); return [r * s, g * s, b * s]; };
  const cA = plano(0.36, 0.42, 0.020), cS = plano(0.34, 0.35, 0.365), cN = plano(0.018, 0.019, 0.021), cR = plano(0.026, 0.026, 0.028);
  const yv = y => (y - y0) / (y1 - y0), bis = (a, b, h, e = 0.12, d = 0.12) => h * Math.min(1, sm(0, e, a) * sm(0, e, 1 - a) * 1) * Math.min(1, sm(0, d, b) * sm(0, d, 1 - b)) - 0.001;
  // los PESOS DEL TRONCO, en una rejilla y suavizados de cintura para arriba (los del cuerpo más cercano van a saltos y el hombro se rasgaba): wT(p, a, b, u, v) si se sabe el sitio en la prenda; wTp(p), por cercanía
  const NTU = 168, NTV = 108, GT = (() => {
    const F = NTU + 1, B0 = new Map(), n = F * (NTV + 1), pos = new Float32Array(n * 3), cru = []; for (let j = 0; j <= NTV; j++) for (let i = 0; i <= NTU; i++) { const q = torso(i / NTU, j / NTV), w = W.torso(q); pos.set([q.x, q.y, q.z], (j * F + i) * 3); cru.push(w); for (const [h, x] of w) if (x > 0 && !B0.has(h)) B0.set(h, B0.size); }
    const nb = B0.size, hu = [...B0.keys()]; let A0 = new Float32Array(n * nb); cru.forEach((w, i) => { for (const [h, x] of w) if (x > 0) A0[i * nb + B0.get(h)] += x; }); let A1 = A0.slice(); const j0 = Math.floor((1.04 - y0) / (y1 - y0) * NTV);
    for (let it = 0; it < 44; it++) { for (let j = j0; j < NTV; j++) { const m = 0.5 * sm(1.05, 1.18, mx(y0, y1, j / NTV)); for (let i = 0; i <= NTU; i++) { const c = (j * F + i) * nb, l = (j * F + (i ? i - 1 : NTU - 1)) * nb, r = (j * F + (i < NTU ? i + 1 : 1)) * nb, a = c - F * nb, b = c + F * nb; for (let h = 0; h < nb; h++) A1[c + h] = A0[c + h] * (1 - m) + m * 0.25 * (A0[l + h] + A0[r + h] + A0[a + h] + A0[b + h]); } } const x = A0; A0 = A1; A1 = x; }
    const CE = new Map(), cel = (x, y, z) => `${Math.floor(x / 0.04)},${Math.floor(y / 0.04)},${Math.floor(z / 0.04)}`; for (let i = 0; i < n; i++) if (pos[i * 3 + 1] > 1.08 * k) { const c = cel(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); if (!CE.has(c)) CE.set(c, []); CE.get(c).push(i); }
    return { F, nb, hu, A: A0, pos, CE }; })();
  const wT4 = v => { const e = GT.hu.map((h, i) => [h, v[i]]).sort((a, b) => b[1] - a[1]).slice(0, 6), t = e.reduce((a, b) => a + b[1], 0) || 1; return e.map(([h, x]) => [h, x / t]); };      // sin repartir: RH lo hace al final
  const wT = (p, a, b, u, v) => { if (u === undefined) return RH(W.torso(p)); const x = (u - Math.floor(u)) * NTU, y = cl(v) * NTV, i = Math.min(NTU - 1, Math.floor(x)), j = Math.min(NTV - 1, Math.floor(y)), f = x - i, g = y - j, { F, nb, A } = GT, r = new Float32Array(nb); for (const [q, w] of [[j * F + i, (1 - f) * (1 - g)], [j * F + i + 1, f * (1 - g)], [(j + 1) * F + i, (1 - f) * g], [(j + 1) * F + i + 1, f * g]]) for (let h = 0; h < nb; h++) r[h] += w * A[q * nb + h]; return RH(wT4(r)); };
  const wTp = p => { const { nb, A, pos, CE } = GT, c = [p.x, p.y, p.z].map(x => Math.floor(x / 0.04)), r = new Float32Array(nb); let t = 0; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const i of CE.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) || []) { const d = (pos[i * 3] - p.x) ** 2 + (pos[i * 3 + 1] - p.y) ** 2 + (pos[i * 3 + 2] - p.z) ** 2, w = Math.exp(-d / 1.2e-4); if (w < 1e-7) continue; t += w; for (let h = 0; h < nb; h++) r[h] += w * A[i * nb + h]; } return t > 1e-9 ? wT4(r) : W.torso(p); };
  const uvT = [22, 14], hundeT = null, hundeB = p => p.y > 1.36 * k && dTor(p.clone().multiplyScalar(1 / k))[0] < -0.012, hundeB2 = p => p.y > 1.36 * k && dTor(p.clone().multiplyScalar(1 / k))[0] < -0.005;      // la tela, un poco antes que el refuerzo que lleva encima
  T.poner(torso, [0, 1], [0, 1], NTU, NTV, { peso: wT, color: cT, uv: uvT, girar: true, quita: hundeT });
  T.poner((u, v) => { const p = torso(u, Math.max(0, v)); return p; }, [0, 1], [0, 0.03], 96, 2, { off: 0.004, peso: wT, color: cO, uv: uvT, girar: true });      // dobladillo
  // banda completa: amarillo con la plata en medio, alrededor de cualquier superficie
  const banda = (f, v0, v1, nu, peso, girar, u0 = 0, u1 = 1, nv = 4) => { const m = (v0 + v1) / 2, h = (v1 - v0) * 0.19; A.poner(f, [u0, u1], [v0, v1], nu, nv, { off: (a, b) => 0.008 - 0.005 * sm(0.8, 1, Math.abs(b - 0.5) * 2), peso, color: cA, girar, cs: (a, b) => [Math.min(b, 1 - b) * 0.062 + 0.0022, a * 0.5] }); PL.poner(f, [u0, u1], [m - h, m + h], nu, nv >> 1, { off: 0.0105, peso: nv > 4 ? (p, a, b) => peso(p, a, (mx(m - h, m + h, b) - v0) / (v1 - v0)) : peso, color: cS, girar }); };
  banda(torso, yv(1.165), yv(1.235), 96, wT, true); banda(torso, yv(0.735), yv(0.805), 96, wT, true);
  // cierre delantero con solapa, y bolsillos con su tapeta en el faldón
  PA.poner(torso, [0, 1], [yv(1.412), yv(1.5699)], 168, 20, { quita: hundeT, off: (a, b) => 0.0070 * sm(0, 0.05, b), peso: wT, color: cY, uv: uvT, girar: true, cs: (a, b) => [b * 0.148, a * 1.2] });                       // canesú: el refuerzo oscuro de los hombros
  PA.poner(torso, [0.232, 0.284], [0.004, yv(1.50)], 10, 100, { off: (a, b) => bis(a, b, 0.0115, 0.12, 0.004), peso: wT, color: cT, uv: uvT, girar: true, cs: (a, b) => [Math.min(a, 1 - a) * 0.064, b * 0.81] });      // tapeta central
  N.poner(torso, [0.2213, 0.2307], [0.006, yv(1.50)], 3, 100, { off: 0.0032, peso: wT, color: cN, uv: uvT, girar: true }); N.poner(torso, [0.22485, 0.22715], [0.006, yv(1.50)], 1, 100, { off: 0.0050, peso: wT, color: plano(0.085, 0.066, 0.036), uv: uvT, girar: true });      // la cremallera, al lado: cinta oscura y dientes de latón
  // los cierres: una lengüeta negra y su gancho de acero, con volumen. RÍGIDOS: todo el herraje lleva el peso de su centro (la tela se arruga; el acero, no) y se apoya en lo más alto de la tapeta
  const herraje = y => { const u0 = 0.2585, U1 = 0.013, c = V(0, 0, 0), ex = V(0, 0, 0), ey = V(0, 0, 0), L = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const p = torso(u0 + a / 2 * U1, yv(y + b / 2 * 0.013)); L.push(p); c.add(p); ex.addScaledVector(p, a); ey.addScaledVector(p, b); } c.multiplyScalar(1 / 25); ex.normalize(); const n = V(0, 0, 0).crossVectors(ex, ey).normalize(); if (n.z < 0) { n.negate(); ex.negate(); } ey.crossVectors(n, ex).normalize(); let alto = -1; for (const p of L) alto = Math.max(alto, p.clone().sub(c).dot(n)); c.addScaledVector(n, 0.0105 + 0.55 * alto);
    const w = wT(c, 0, 0, u0, yv(y)), peso = () => w, en = (x, y, z) => c.clone().addScaledVector(ex, x).addScaledVector(ey, y).addScaledVector(n, z), se = (a, m) => { const x = Math.cos(a), y = Math.sin(a), r = Math.pow(Math.pow(Math.abs(x), m) + Math.pow(Math.abs(y), m), -1 / m); return [x * r, y * r]; };
    const losa = (D, x0, y0, A, B, z0, h, r, col, nu = 24) => D.poner((u, v) => { const [x, y] = se(u * TAU, 6), q = v < 0.25 ? 0 : v < 0.7 ? (v - 0.25) / 0.45 * Math.PI / 2 : Math.PI / 2, e = r * (1 - Math.cos(q)), s = v < 0.7 ? 1 : mx(1, 0.02, (v - 0.7) / 0.3), z = v < 0.25 ? mx(-0.004, h - r, v / 0.25) : h - r + r * Math.sin(q); return en(x0 + x * (A - e) * s, y0 + y * (B - e) * s, z0 + z); }, [0, 1], [0, 1], nu, 9, { peso, color: col, uv: [1, 0.3], lod: false });
    losa(N, 0, 0, 0.0200, 0.0115, 0, 0.0036, 0.0016, cN); losa(PL, 0.0125, 0, 0.0036, 0.0098, 0.0030, 0.0034, 0.0014, plano(0.15, 0.152, 0.158), 16);
    PL.poner((u, v) => { const [x, y] = se(u * TAU, 3), a = v * TAU, q = 0.0021; return en(-0.0015 + x * (0.0135 + q * Math.cos(a)), y * (0.0068 + q * Math.cos(a)), 0.0052 + q * Math.sin(a)); }, [0, 1], [0, 1], 28, 7, { peso, color: plano(0.19, 0.193, 0.20), lod: false }); };
  for (const y of [1.452, 1.112, 0.925, 0.835]) herraje(y);
  for (const uu of [0.075, 0.345]) {
    T.poner(torso, [uu, uu + 0.08], [yv(0.83), yv(0.965)], 12, 12, { off: (a, b) => bis(a, b, 0.017, 0.14, 0.1), peso: wT, color: cT, uv: uvT, girar: true });
    T.poner(torso, [uu - 0.004, uu + 0.084], [yv(0.925), yv(0.98)], 12, 5, { off: (a, b) => bis(a, b, 0.023, 0.08, 0.14), peso: wT, color: cT, uv: uvT, girar: true });
  }
  // bolsillo de pecho, a su izquierda, con la tapeta y su velcro
  T.poner(torso, [0.128, 0.198], [yv(1.262), yv(1.362)], 14, 12, { off: (a, b) => bis(a, b, 0.012, 0.12, 0.1), peso: wT, color: cT, uv: uvT, girar: true, cs: (a, b) => [Math.min(Math.min(a, 1 - a) * 0.10, Math.min(b, 1 - b) * 0.10), Math.abs(a - 0.5) > Math.abs(b - 0.5) ? b * 0.1 : a * 0.1] });
  PA.poner(torso, [0.124, 0.202], [yv(1.332), yv(1.376)], 14, 6, { off: (a, b) => bis(a, b, 0.017, 0.07, 0.14), peso: wT, color: cO, uv: uvT, girar: true, cs: (a, b) => [Math.min(Math.min(a, 1 - a) * 0.11, Math.min(b, 1 - b) * 0.044), Math.min(b, 1 - b) * 0.044 < Math.min(a, 1 - a) * 0.11 ? a * 0.11 : b * 0.044] });
  // cuello subido, algo abierto por delante
  // dos telas con su canto redondo (8 mm), cierra montando un lado sobre otro y lleva la solapa del velcro
  { const A0 = 1.28, VU = TAU + 0.42, LC = 0.66, gr = 0.0085, wC = (p, a, b) => { const y = p.y / k, w = 0.34 * sm(1.545, 1.63, y); return W.reparte('spine01', 'neck01', w); };
    const eje = (s, y, dr) => { const a = A0 + s * VU, d = Math.sin(a), q = cl((y - 1.505) / 0.085), mon = 0.010 * sm(0.80, 0.96, s) - 0.002, r = mx(0.110, 0.098, q) + mx(0.022, -0.016, sm(0.1, 0.7, d)) * (1 - sm(-0.1, mx(0.4, 0.62, sm(0.1, 0.7, d)), q)) + 0.012 * sm(0.3, 1, d) * sm(0.3, 1, q) + 0.0035 * Math.sin(a * 4 + S + q * 1.6) * sm(0, 0.5, q) + 0.0030 * Math.sin(a * 9 + 2.2 * q + S) * (1 - 0.5 * q) - 0.004 * Math.sin(q * 5.2 + a) * sm(0.1, 0.4, q) + mon + dr - 0.006 * sm(0, 0.4, -d) * (1 - sm(1.52, 1.56, y)); return V(r * 0.99 * Math.cos(a), y, 0.026 + r * 0.92 * Math.sin(a) + 0.013 * sm(0.4, 1, d) * sm(0.1, 0.6, q)); };
    const alto = s => { const a = A0 + s * VU, d = Math.sin(a), e = Math.min(s, 1 - s) * LC, R = 0.022, x = cl(1 - e / R); return 1.592 - 0.026 * sm(0.2, 1, d) + 0.006 * sm(0.1, 0.9, -d) + 0.0025 * Math.sin(a * 3 + 1) - R * (1 - Math.sqrt(1 - x * x)); };
    const f = (s, v) => { const h = alto(s), q = v * 26; let y, dr; if (q <= 14) { y = mx(1.485 + 0.030 * sm(0.3, 0.9, Math.sin(A0 + s * VU)), h - gr / 2, q / 14); dr = gr / 2; } else if (q <= 20) { const w = (q - 14) / 6 * Math.PI; y = h - gr / 2 + gr / 2 * Math.sin(w); dr = gr / 2 * Math.cos(w); } else { y = mx(h - gr / 2, h - 0.06, (q - 20) / 6); dr = -gr / 2; } return eje(s, y, dr).multiplyScalar(k); };
    T.poner(f, [0, 1], [0, 1], 72, 26, { peso: wC, color: cT, uv: [10, 2.6], girar: true, cs: (a, b) => [Math.min(b < 14 / 26 ? (1 - b * 26 / 14) * 0.115 + 0.004 : 0.004, Math.min(a, 1 - a) * LC), Math.min(a, 1 - a) * LC < 0.011 ? b * 0.24 : a * LC] });
    for (const [s0, s1, dr0] of [[0, 0.001, 0], [0.999, 1, 0]]) T.poner((u, v) => { const s = s0 ? 1 : 0, y = mx(1.485, alto(s) - gr / 2, v); return eje(s, y, mx(-gr / 2, gr / 2, s0 ? 1 - u : u)).multiplyScalar(k); }, [0, 1], [0, 1], 2, 8, { peso: wC, color: cO, uv: [0.2, 1.6], girar: true });      // los cantos de los extremos
    PA.poner((u, v) => { const s = mx(0.868, 1.018, u), y = mx(1.518, 1.553, v), e = Math.min(u, 1 - u) * 0.10, x = cl(1 - e / 0.010), c = 0.010 * (1 - Math.sqrt(1 - x * x)), b = Math.min(1, sm(0, 0.10, Math.min(u, 1 - u) * 1.0) * sm(0, 0.16, Math.min(v, 1 - v))); return eje(Math.min(s, 1.0), mx(y, 1.5355, c / 0.03), gr / 2 + 0.0055 * b - 0.001).addScaledVector(V(-1, 0, 0), Math.max(0, s - 1) * 0.62).multiplyScalar(k); }, [0, 1], [0, 1], 20, 10, { peso: wC, color: cO, uv: [1.6, 0.6], girar: true, cs: (a, b) => [Math.min(Math.min(a, 1 - a) * 0.10, Math.min(b, 1 - b) * 0.036), Math.min(b, 1 - b) * 0.036 < Math.min(a, 1 - a) * 0.10 ? a * 0.1 : b * 0.036] }); }

  const suma2 = L => { const m = new Map(); for (const [h, x] of L) m.set(h, (m.get(h) || 0) + x); return m; };
  for (const sg of [1, -1]) { const HUB = W.hb[`upperarm01.${sg > 0 ? 'L' : 'R'}`], NOB = new Set(Object.entries(W.hb).filter(([n]) => !/arm0|wrist|finger/.test(n)).map(([, i]) => i));      // la manga, solo con huesos del brazo: la clavícula y el tronco los pone la costura
    const fB0 = brazo(sg), wB0 = p => W.brazo(p, sg), NT = 90, TW = Array.from({ length: NT + 1 }, (_, j) => { const m = new Map(); for (let q = 0; q < 16; q++) for (const [h, w] of wB0(fB0(q / 16, j / NT))) m.set(h, (m.get(h) || 0) + w / 16); return m; });
    for (let it = 0; it < 14; it++) { const C0 = TW.map(m => new Map(m)); for (let j = 1; j < NT; j++) { const m = new Map(); for (const [q, w] of [[j - 1, 0.25], [j, 0.5], [j + 1, 0.25]]) for (const [h, x] of C0[q]) m.set(h, (m.get(h) || 0) + x * w); TW[j] = m; } }
    const cuatro = m => { const e = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const t = e.reduce((a, b) => a + b[1], 0) || 1; return e.map(([h, w]) => [h, w / t]); };
    const wV = (v0, v1) => (p, a, b) => { const v = cl(mx(v0, v1, b)), x = v * NT, j = Math.min(NT - 1, Math.floor(x)), f = x - j, k0 = sm(0.0, 0.10, v), m = new Map(); const mete = (L, w) => { if (w > 0) for (const [h, y] of L) m.set(h, (m.get(h) || 0) + y * w); }; mete(TW[j], k0 * (1 - f)); mete(TW[j + 1], k0 * f); if (k0 < 1) mete(wB0(p), 1 - k0); return cuatro(m); };
    const wB = (v0, v1) => { const f = wV(v0, v1); return (p, a, b) => { const v = mx(v0, v1, b); if (v > 0.45) return f(p, a, b); const soloB = w => w.map(([h, x]) => [NOB.has(h) ? HUB : h, x]); const s = Math.max(sm(0.14, 0.40, v), sm(-0.004, 0.110, dTor(p.clone().multiplyScalar(1 / k))[0])); if (s >= 1) return cuatro(new Map(suma2(soloB(f(p, a, b))))); const m = new Map(); for (const [h, w] of wTp(p)) m.set(h, (m.get(h) || 0) + w * (1 - s)); for (const [h, w] of soloB(f(p, a, b))) m.set(h, (m.get(h) || 0) + w * s); return RH([...m.entries()]); }; };
    const wP = p => W.pierna(p, sg), fB = fB0, fP = pierna(sg), gB = true, gP = true, uB = [9, 11], uP = [11, 15];
    PA.poner(fB, [0, 1], [0.0, 0.265], 56, 24, { quita: hundeB, off: (a, b) => 0.0058 * sm(1, 0.95, b), peso: wB(0, 0.265), color: cY, uv: uB, girar: gB, cs: (a, b) => [(1 - b) * 0.14, a * 0.48] });
    T.poner(fB, [0, 1], [0, 1], 64, 120, { quita: hundeB2, peso: wB(0, 1), color: cT, uv: uB, girar: gB });
    PA.poner(fB, [0, 1], [0.925, 0.998], 56, 6, { cs: (a, b) => [Math.min(b, 1 - b) * 0.044, a * 0.38], off: (a, b) => bis(0.5, b, 0.007, 0.1, 0.2), peso: wV(0.925, 0.998), color: cO, uv: uB, girar: gB });                 // puño
    PA.poner(fB, [0.52, 0.98], [0.54, 0.7], 26, 18, { cs: (a, b) => [Math.min(b * 0.1, (1 - b) * 0.1, a * 0.22, (1 - a) * 0.22), Math.abs(b - 0.5) > 0.38 ? a * 0.22 : b * 0.1], off: (a, b) => bis(a, b, 0.006), peso: wV(0.54, 0.7), color: cO, uv: uB, girar: gB });                         // codera
    banda(fB, 0.37, 0.45, 64, wB(0.37, 0.45), gB, 0, 1, 6); banda(fB, 0.795, 0.875, 64, wV(0.795, 0.875), gB, 0, 1, 6);
    T.poner(fP, [0, 1], [0, 1], 48, 74, { peso: wP, color: cP, uv: uP, girar: gP });
    T.poner(fP, [0, 1], [0.965, 0.999], 48, 2, { off: 0.004, peso: wP, color: cO, uv: uP, girar: gP });                                                 // bajo
    PA.poner(fP, [0.13, 0.37], [0.42, 0.6], 24, 22, { off: (a, b) => 0.0030 + bis(a, b, 0.010, 0.14, 0.12), peso: wP, color: cR, uv: uP, girar: gP, cs: (a, b) => [Math.min(Math.min(a, 1 - a) * 0.15, Math.min(b, 1 - b) * 0.16), Math.min(a, 1 - a) * 0.15 < Math.min(b, 1 - b) * 0.16 ? b * 0.16 : a * 0.15] });            // rodillera, cosida (va con los parches: ya no la muerde la pernera)
    banda(fP, 0.675, 0.755, 48, wP, gP);
    { const o0 = sg > 0 ? 0.93 : 0.43; T.poner(fP, [o0, o0 + 0.15], [0.33, 0.44], 10, 10, { off: (a, b) => bis(a, b, 0.012), peso: wP, color: cT, uv: uP, girar: gP }); }
  }

  // -------------------------------------------------------------- ERA: atalajes, cinturón, espaldera, botella, máscara y latiguillo
  const zt = (x, y, sgz) => { const [w, f, b] = tab(TT, y), n = mx(2.45, 2.1, sm(1.4, 1.55, y)), zc = (f + b) / 2, d = (f - b) / 2; return zc + sgz * d * Math.pow(Math.max(0, 1 - Math.pow(Math.min(0.999, Math.abs(x) / w), n)), 1 / n); };
  if (era) {
    N.poner(liso(torso), [0, 1], [yv(1.0), yv(1.052)], 132, 5, { off: (a, b) => 0.017 - 0.006 * sm(0.6, 1, Math.abs(b - 0.5) * 2), peso: wT, color: cN, uv: uvT, girar: true });
    N.poner(liso(torso), [0.222, 0.278], [yv(0.996), yv(1.056)], 10, 6, { off: (a, b) => bis(a, b, 0.030, 0.1, 0.14), peso: wT, color: plano(0.035, 0.036, 0.04), uv: uvT, girar: true }); PL.poner(liso(torso), [0.232, 0.268], [yv(1.010), yv(1.042)], 8, 5, { off: (a, b) => bis(a, b, 0.036, 0.12, 0.2), peso: wT, color: plano(0.12, 0.122, 0.13), girar: true });
    N.poner(liso(torso), [0.165, 0.340], [yv(1.386), yv(1.414)], 40, 4, { off: (a, b) => 0.026 - 0.004 * sm(0.6, 1, Math.abs(b - 0.5) * 2) + 0.012 * sm(0.30, 0.5, Math.abs(a - 0.5)), peso: wT, color: cN, uv: uvT, girar: true }); PL.poner(liso(torso), [0.235, 0.268], [yv(1.382), yv(1.418)], 8, 5, { off: (a, b) => bis(a, b, 0.038, 0.12, 0.16), peso: wT, color: plano(0.05, 0.051, 0.055), girar: true });      // la correa del pecho con su cierre
    for (const sg of [1, -1]) {
      // a cada lado: sube por el pecho, pasa por encima del hombro y baja a la espaldera; en cada punto, lo más alto de lo que hay debajo
      const xs = v => mx(0.128, 0.122, sm(0, 0.4, v)) - 0.004 * Math.exp(-(((v - 0.62) / 0.14) ** 2)) - 0.03 * sm(0.72, 1, v), YC = 1.36, ZC = 0.02, NX = 5, NV = 60, TB = [];
      const dentro = (x, y, z) => { if (y > 1.525 && y < 1.6 && Math.hypot(x, (z - 0.026) / 0.92) < 0.108) return true; if (y < 1.56) { const [w] = tab(TT, y); if (Math.abs(x) < w && z < zt(x, y, 1) && z > zt(x, y, -1)) return true; } for (const [a, b, ra] of [[[0.118, 1.452], [0.193, 1.43], 0.086], [[0.193, 1.43], [0.27, 1.342], 0.090]]) { const ux = b[0] - a[0], uy = b[1] - a[1], h = cl(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy)); if (Math.hypot(x - a[0] - h * ux, y - a[1] - h * uy, z - 0.022) < mx(0.066, ra, h)) return true; } return false; };
      for (let j = 0; j <= NV; j++) { const v = j / NV, F = []; for (let i = 0; i <= NX; i++) { const x = xs(v) + (i / NX - 0.5) * 0.047; if (v < 0.42) { const y = mx(1.05, YC, v / 0.42); F.push([y, zt(x, y, 1)]); } else if (v > 0.9) { const y = mx(YC, 1.3, (v - 0.9) / 0.1); F.push([y, zt(x, y, -1)]); } else { const th = (v - 0.42) / 0.48 * Math.PI, c = Math.cos(th), s = Math.sin(th); let R0 = 0.05; for (let q = 0.05; q < 0.3; q += 0.004) if (dentro(x, YC + q * s, ZC + q * c)) R0 = q; F.push([YC + R0 * s, ZC + R0 * c]); } } TB.push(F); }
      for (let it = 0; it < 5; it++) for (let j = 1; j < NV; j++) for (let i = 0; i <= NX; i++) for (const c of [0, 1]) TB[j][i][c] = TB[j][i][c] * 0.5 + 0.25 * (TB[j - 1][i][c] + TB[j + 1][i][c]);
      const AN = 0.066, base = (u, v) => { const vv = cl(v), q = vv * NV, j = Math.min(NV - 1, Math.floor(q)), g = q - j, w = cl(u) * NX, i = Math.min(NX - 1, Math.max(0, Math.floor(w))), h = w - i, b = c => mx(mx(TB[j][i][c], TB[j][i + 1][c], h), mx(TB[j + 1][i][c], TB[j + 1][i + 1][c], h), g); const w8 = sm(0.77, 0.87, vv); return V(sg * (xs(vv) - 0.034 * w8 + (u - 0.5) * AN), b(0), mx(b(1), -0.164, w8)); };
      // correa acolchada: 5,6 cm de ancho y 1,4 de grueso, con los cantos redondos; la normal de cada fila es la misma en todo el ancho (no se arruga)
      const nor = v => { const a = base(0.5, Math.max(0, v - 0.012)), b = base(0.5, Math.min(1, v + 0.012)), t = b.sub(a), n = V(1, 0, 0).cross(t).normalize(); return n; };
      const f = (u, v, h0 = 0, gr0 = 0.014) => { const w = u * 2 - 1, aco = sm(0.22, 0.34, v) * (1 - sm(0.78, 0.86, v)), gr = gr0 + 0.007 * aco - 0.0035 * aco * Math.pow(Math.abs(Math.cos(v * 46)), 14), ca = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(w)), 5)), 0.5), c = base(0.5, v), l = base(cl(u), v), p = V(l.x, mx(c.y, l.y, 0.75), mx(c.z, l.z, 0.75)), n = nor(v); return p.addScaledVector(n, 0.004 + 0.002 * sm(0.3, 0.45, v) * (1 - sm(0.8, 0.95, v)) + gr * ca + h0).multiplyScalar(k); };
      // pesos por filas, suavizados a lo largo: la correa va entera, no cada vértice por su lado
      const FW = Array.from({ length: NV + 1 }, (_, j) => { const m = new Map(); for (const u of [0.1, 0.5, 0.9]) for (const [h, w] of wT(f(u, j / NV))) m.set(h, (m.get(h) || 0) + w / 3); return m; });
      for (let it = 0; it < 10; it++) { const C0 = FW.map(m => new Map(m)); for (let j = 1; j < NV; j++) { const m = new Map(); for (const [q, w] of [[j - 1, 0.25], [j, 0.5], [j + 1, 0.25]]) for (const [h, x] of C0[q]) m.set(h, (m.get(h) || 0) + x * w); FW[j] = m; } }
      const wF = (v0, v1) => (p, a, b) => { const e = [...FW[Math.round(cl(mx(v0, v1, b)) * NV)].entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); while (e.length < 4) e.push([0, 0]); const t = e.reduce((x, y) => x + y[1], 0) || 1; return e.map(([h, w]) => [h, w / t]); }, LG = 0.95;
      const iq = sg > 0 ? 0 : 1; (CO.filas ||= [])[iq] = []; (CO.verts ||= [])[iq] = [];
      const tira = (u0, u1, v0, v1, nu, nv, h0, gr, col, D, cs) => { const b0 = D.p.length / 3; for (let j = 0; j <= nv; j++) { const vv = mx(v0, v1, j / nv), n = nor(vv); if (nv === NV) CO.filas[iq].push([b0 + j * (nu + 1)]); for (let i = 0; i <= nu; i++) CO.verts[iq].push([b0 + j * (nu + 1) + i, vv, n]); } D.poner((u, v) => f(u, v, h0, gr), [u0, u1], [v0, v1], nu, nv, { peso: wF(v0, v1), color: col, uv: [0.9, 15], girar: sg < 0, cs }); };
      tira(0, 1, 0, 0.865, 14, NV, 0, 0.014, cN, CO, (a, b) => [Math.min(a, 1 - a) * AN, b * LG]);
      tira(0.30, 0.70, 0.08, 0.36, 4, 18, 0.0025, 0.014, plano(0.42, 0.43, 0.45), CO, (a, b) => [Math.min(a, 1 - a) * 0.022 + 0.002, b * 0.26]);      // tira reflectante cosida, solo en el pecho
      tira(-0.02, 1.02, 0.045, 0.072, 14, 2, 0.004, 0.014, plano(0.06, 0.06, 0.065), CO, null);                                                          // pasacintas
    }
    const G = new THREE.Group(), s3 = P.rest.spine03.h, pon = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x * k, y * k, z * k).sub(s3); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; G.add(q); return q; };
    const forma = new THREE.Shape(); { const w = 0.135, h = 0.27, c = 0.05; forma.moveTo(-w + c, -h); forma.lineTo(w - c, -h); forma.quadraticCurveTo(w, -h, w, -h + c); forma.quadraticCurveTo(w * 0.78, 0, w * 0.92, h - c); forma.quadraticCurveTo(w * 0.9, h, w * 0.62, h); forma.lineTo(-w * 0.62, h); forma.quadraticCurveTo(-w * 0.9, h, -w * 0.92, h - c); forma.quadraticCurveTo(-w * 0.78, 0, -w, -h + c); forma.quadraticCurveTo(-w, -h, -w + c, -h); }
    pon(new THREE.ExtrudeGeometry(forma, { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }), M.placa, 0, 1.2, -0.168);
    const zb = -0.262; pon(new THREE.CapsuleGeometry(0.079, 0.4, 10, 32), M.botella, 0, 1.24, zb, 0.02);
    pon(new THREE.CylinderGeometry(0.0802, 0.0802, 0.05, 36, 1, true), M.ama2 || (M.ama2 = new THREE.MeshStandardMaterial({ color: 0xc9d410, roughness: 0.55 })), 0, 1.4, zb, 0.02); pon(new THREE.CylinderGeometry(0.0806, 0.0806, 0.018, 36, 1, true), M.metal, 0, 1.4, zb, 0.02);
    pon(new THREE.CylinderGeometry(0.0835, 0.0835, 0.036, 36, 1, true), M.goma, 0, 1.2, zb, 0.02); pon(new THREE.BoxGeometry(0.05, 0.05, 0.05), M.metal, 0.075, 1.2, zb + 0.05);                   // cincha y hebilla
    pon(new THREE.CylinderGeometry(0.02, 0.026, 0.06, 18), M.metal, 0, 0.945, zb); const vol = pon(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 12), M.goma, 0.05, 0.94, zb, 0, 0, Math.PI / 2); vol.name = 'volante'; pon(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 12), M.metal, 0.02, 0.94, zb, 0, 0, Math.PI / 2);
    pon(new THREE.BoxGeometry(0.07, 0.045, 0.04), M.goma, -0.03, 0.95, -0.185);
    P.pegar(G, 'spine03', V(0, 0, 0)); P.eraG = G;
    { const s4 = P.rest.spine04.h, G4 = new THREE.Group(), po4 = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x * k, y * k, z * k).sub(s4); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; G4.add(q); return q; };
      for (const g of [1, -1]) { const z = zt(0.126, 1.125, 1) + 0.050; po4(new THREE.BoxGeometry(0.062, 0.040, 0.010), M.goma, g * 0.126, 1.125, z, -0.05, g * 0.25); po4(new THREE.BoxGeometry(0.050, 0.007, 0.007), M.metal, g * 0.126, 1.134, z + 0.006, -0.05, g * 0.25); po4(new THREE.BoxGeometry(0.050, 0.007, 0.007), M.metal, g * 0.126, 1.117, z + 0.006, -0.05, g * 0.25); }
      const zm = zt(0.128, 1.205, 1) + 0.050, cz = document.createElement('canvas'); cz.width = cz.height = 128; const x = cz.getContext('2d'); x.fillStyle = '#e9e8e0'; x.fillRect(0, 0, 128, 128); x.lineWidth = 13; x.strokeStyle = '#c22a1c'; x.beginPath(); x.arc(64, 64, 45, 2.4, 3.5); x.stroke(); x.strokeStyle = '#2f8f46'; x.beginPath(); x.arc(64, 64, 45, 3.5, 7.0); x.stroke(); x.strokeStyle = '#15171a'; x.lineWidth = 6; x.beginPath(); x.moveTo(56, 72); x.lineTo(90, 38); x.stroke(); x.fillStyle = '#15171a'; x.beginPath(); x.arc(64, 64, 9, 0, 7); x.fill(); x.font = '700 18px Inter'; x.textAlign = 'center'; x.fillText('bar', 64, 100);
      const tx = new THREE.CanvasTexture(cz); tx.colorSpace = THREE.SRGBColorSpace; const pz = new THREE.Group(); pz.position.set(0.128 * k, 1.205 * k, zm * k).sub(s4); pz.rotation.set(-0.12, 0.22, 0.25); G4.add(pz);
      const ca = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.029, 0.024, 28), M.goma), ar = new THREE.Mesh(new THREE.TorusGeometry(0.0265, 0.0035, 8, 28), M.metal), es = new THREE.Mesh(new THREE.CircleGeometry(0.0255, 28), new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 })), cu = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 14), M.metal); ca.rotation.x = Math.PI / 2; ar.position.z = 0.012; es.position.z = 0.0125; cu.position.y = 0.040; for (const q of [ca, ar, es, cu]) { q.castShadow = q.receiveShadow = true; pz.add(q); }
      P.pegar(G4, 'spine04', V(0, 0, 0)); }
  }

  // -------------------------------------------------------------- casco: concha con cresta, ala corta, visera recogida, bandas y cubrenucas
  const K = new THREE.Group(); K.name = 'casco2'; { const hh = P.rest.head.h, C0 = V(0, P.info.top - 0.092 - hh.y, P.info.cz - 0.014 - hh.z), cc = new THREE.Color(o.casco ?? 0xf2c21a), mC = new THREE.MeshPhysicalMaterial({ color: cc, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14, side: THREE.DoubleSide });
    const Hc = 0.138, NC = 2.35, borde = f => { const c = Math.cos(f); return c > 0 ? mx(-0.058, 0.02, sm(0.3, 0.86, c)) : mx(-0.058, -0.09, sm(0, 0.8, -c)); };       // f = 0 delante
    // punto de la concha a la altura y en la dirección f: por encima de 0, cúpula; por debajo, falda que se abre un poco hacia la nuca
    const sh = (f, y, o = 0) => { const c = Math.cos(f), s = Math.sin(f), r = y > 0 ? Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, y / Hc), NC)), 1 / NC) : 1, w = cl(-y / 0.09), x = (0.13 + o + 0.004 * w) * r * s, z = ((c > 0 ? 0.156 : 0.166) + o) * r * c - 0.016 * w * w * sm(0, 0.8, -c), cr = 0.0075 * Math.exp(-((x / 0.03) ** 2)) * sm(-0.02, 0.05, y); return V(x, y + cr + (y > 0 ? o * (y / Hc) : 0), z + cr * 0.5 * c); };
    const conc = (u, v) => { const f = u * TAU, yb = borde(f), q1 = yb >= 0 ? Math.acos(Math.pow(yb / Hc, NC / 2)) / (Math.PI / 2) : 1 - yb / 0.13, q = v * q1; return sh(f, q < 1 ? Hc * Math.pow(Math.max(0, Math.cos(q * Math.PI / 2)), 2 / NC) : -(q - 1) * 0.13); };
    const gm = (f, nu, nv, U, Vv, off, gi = true) => { const q = new Pieza(); q.poner(f, U, Vv, nu, nv, { off, peso: () => [], color: () => [1, 1, 1], girar: gi }); if (f === conc && Vv[0] < 0.01) for (let i = 0; i <= nu; i++) { q.n[i * 3] = 0; q.n[i * 3 + 1] = 1; q.n[i * 3 + 2] = 0; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setIndex(q.i); return g; };
    const mete = (g, m) => { const q = new THREE.Mesh(g, m); q.position.copy(C0); q.castShadow = q.receiveShadow = true; K.add(q); return q; };
    mete(gm(conc, 96, 34, [0, 1], [0.001, 1], 0), mC); { const d = mete(gm(conc, 60, 18, [0, 1], [0.001, 1], 0), M.forro); d.scale.setScalar(0.965); d.castShadow = false; } mete(gm(conc, 96, 2, [0, 1], [0.955, 1.004], 0.003), M.goma);                          // concha y ribete
    mete(gm((u, v) => { const f = (u - 0.5) * 1.75, p = conc(f / TAU + 1, 1), q = Math.pow(Math.max(0, Math.cos(f * 1.79)), 0.5); return p.add(V(Math.sin(f) * 0.016 * v * q, (-0.007 * v * v - 0.001) * q, Math.cos(f) * 0.02 * v * q)); }, 28, 4, [0, 1], [0, 1], 0), mC);          // ala corta
    mete(gm((u, v) => { const f = (u - 0.5) * 2.04, q = 1 - Math.pow(Math.abs(u - 0.5) * 2, 4.5), a = borde(f) + 0.012; return sh(f, mx(a, mx(a + 0.012, 0.094, Math.pow(Math.max(0, q), 0.6)), v), 0.0065); }, 56, 14, [0.004, 0.996], [0, 1], 0, false), M.oro);        // visera recogida
    for (const [a, b] of [[0.2, 0.4], [0.6, 0.8]]) { const bd = (y0b, y1b) => (u, v) => sh(u * TAU, mx(y0b, y1b, v), 0); mete(gm(bd(-0.006, 0.026), 18, 2, [a, b], [0, 1], 0.0024, false), M.ama3 || (M.ama3 = new THREE.MeshStandardMaterial({ color: 0xd8e010, roughness: 0.5, side: THREE.DoubleSide }))); mete(gm(bd(0.004, 0.016), 18, 2, [a, b], [0, 1], 0.0036, false), M.plataC || (M.plataC = new THREE.MeshStandardMaterial({ color: 0xc4c8ce, roughness: 0.35, metalness: 0.4 }))); }
    for (const s of [1, -1]) { const d = mete(new THREE.CylinderGeometry(0.026, 0.03, 0.014, 24), M.goma); d.rotation.z = s * Math.PI / -2; d.position.add(V(s * 0.140, -0.012, 0.012)); const e = mete(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16), M.metal); e.rotation.z = Math.PI / 2; e.position.add(V(s * 0.1435, -0.012, 0.012)); }
    { const Ca = C0.clone().add(hh), wN = (p, a, b) => W.reparte('head', 'spine01', 0.8 * sm(0.1, 1, b));      // cubrenucas: arriba va con el casco y abajo se queda en los hombros
      // tela blanda: cuelga del ribete, hace pliegues y se apoya en los hombros; las esquinas de delante, redondas y cortas (van con el casco)
      const lar = u => 0.034 + 0.120 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 1.15)), 0.95), nu = (u, v) => { const f = mx(0.235, 0.765, u) * TAU, q = conc(f / TAU, 0.97), vv = cl(v, -0.01, 1.01), ld = Math.abs(Math.sin(f)), L = lar(u) * vv, on = 0.010 * sm(0.1, 1, vv) * Math.sin(f * 9 + 0.8 * Math.sin(f * 3) + S), p = V(q.x * (0.965 + 0.13 * vv * ld), q.y - L, q.z * (0.965 - 0.05 * vv)); p.x += Math.sin(f) * on; p.z += Math.cos(f) * on; p.add(Ca); const ys = 1.532 * k - 0.12 * Math.max(0, Math.abs(p.x) - 0.10), hun = ys - p.y; if (hun > -0.02) { const z = hun + 0.02, d = z * z / (z + 0.02); p.y += d; p.x += Math.sign(p.x) * d * 0.7 * ld; } return p; };
      const wM = (p, a, b) => W.reparte('head', 'spine01', 0.62 * sm(0.15, 1, b) * (1 - Math.pow(Math.abs(a * 2 - 1), 3)));
      NU.poner(nu, [0, 1], [0, 1], 56, 14, { peso: wM, color: () => [0.030, 0.031, 0.034], uv: [8, 2.2], girar: true, cs: (a, b) => [(1 - b) * lar(a), a * 0.5] });
      NU.poner(nu, [0, 1], [0.90, 1], 56, 2, { off: 0.0022, peso: (p, a, b) => wM(p, a, 0.90 + 0.1 * b), color: () => [0.036, 0.037, 0.040], uv: [8, 2.2], girar: true, cs: (a, b) => [(1 - b) * 0.1 * lar(a), a * 0.5] }); }
    K.position.set(0, 0, 0); P.pegar(K, 'head', V(0, 0, 0));

    // ------------------------------------------------------------ máscara de la ERA: lente panorámica, marco de goma y pulmoautomático
    if (era) {
      const ey = P.info.top - 0.118 - hh.y, zf = P.info.cz - hh.z, F = new THREE.Group(); F.name = 'mascara';
      const cara = (ps, r) => { const c = Math.cos(ps), s = Math.sin(ps), ax = 0.080 * (s < 0 ? 1 - 0.20 * s * s : 1 - 0.06 * s * s); return V(ax * r * c, ey - 0.036 + (s > 0 ? 0.078 : 0.112) * r * s, zf + 0.056 + 0.082 * Math.sqrt(Math.max(0, 1 - 0.93 * r * r)) - 0.004 * r * r * Math.max(0, -s)); };
      const WK = p => p.multiplyScalar(k);
      const haz = F => { const g1 = gm((u, v) => cara(u * TAU, v), 48, 12, [0, 1], [0.001, 0.86], 0); for (let i = 0; i < 49; i++) g1.attributes.normal.setXYZ(i, 0, 0.02, 1); const l = new THREE.Mesh(g1, M.lente); l.renderOrder = 3; F.add(l);
      const g2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => cara(i / 40 * TAU, 0.9)), true), 90, 0.0095, 10, true), a = new THREE.Mesh(g2, M.goma); a.castShadow = true; F.add(a);
      F.add(new THREE.Mesh(gm((u, v) => cara(u * TAU, v), 48, 3, [0, 1], [0.86, 1.02], 0.001), M.goma));
      const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.028, 0.042, 26), M.goma); pm.position.copy(boca); pm.rotation.x = Math.PI / 2 + 0.75; pm.castShadow = true; F.add(pm);
      const an = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.046, 22), M.rojo || (M.rojo = new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.45 }))); an.position.copy(boca); an.rotation.copy(pm.rotation); F.add(an); return F; };
      const boca = V(0.026, ey - 0.150, zf + 0.098); haz(F);
      {
        P.pegar(F, 'head', V(0, 0, 0)); P.eraF = F;
        // latiguillo: de la boca, por el lado izquierdo, por debajo del brazo a la espaldera (se reparte entre la cabeza y el pecho)
        const b0 = boca.clone().add(hh), q = [b0.clone().add(V(0.03, -0.006, 0)), b0.clone().add(V(0.085, -0.05, -0.012)), V(0.15, 1.44, 0.165), V(0.168, 1.33, zt(0.168, 1.33, 1) + 0.022), V(0.2, 1.2, zt(0.2, 1.2, 1) + 0.02), V(0.243, 1.1, 0.035), V(0.2, 1.04, -0.1), V(0.09, 1.02, -0.165)].map((p, i) => (i < 2 ? p : WK(p)));
        const C = new THREE.CatmullRomCurve3(q, false, 'centripetal', 0.5), t0 = C.computeFrenetFrames(80), f = (u, v) => { const x = cl(v) * 80, i = Math.min(79, Math.floor(x)), g = x - i, c = C.getPointAt(cl(v)), nn = t0.normals[i].clone().lerp(t0.normals[i + 1], g), bb = t0.binormals[i].clone().lerp(t0.binormals[i + 1], g); return c.addScaledVector(nn, 0.0105 * Math.cos(u * TAU)).addScaledVector(bb, 0.0105 * Math.sin(u * TAU)); };
        const wH = W.tubo('head', 'spine02'); NE.poner(f, [0, 1], [0, 1], 10, 70, { peso: (p, a, b) => (b > 0.42 ? W.torso(p) : wH(p, a, b / 0.42)), color: cN, uv: [1, 8] });
      }
      {
        // colgada del pecho por su cinta: la lente mira al frente y un poco abajo; detrás, el interior de goma
        const c0 = V(0, ey - 0.04, zf + 0.05), Pm = WK(V(-0.012, 1.275, zt(0, 1.275, 1) + 0.052)), F = haz(new THREE.Group()), O = new THREE.Group(), GI = new THREE.Euler(0.2, -0.05, 0.1); O.name = 'mascara'; F.position.copy(c0).negate(); O.add(F);
        const den = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), M.goma); den.scale.set(0.066, 0.082, 0.045); den.position.copy(c0).add(V(0, 0, 0.004)); F.add(den); O.scale.setScalar(0.96);
        P.pegar(O, 'spine02', Pm.clone().sub(P.rest.spine02.h), GI); P.eraO = O; F.children[0].material = M.lenteP || (M.lenteP = new THREE.MeshPhysicalMaterial({ color: 0x2a3338, roughness: 0.10, metalness: 0.75, envMapIntensity: 0.9, clearcoat: 1, clearcoatRoughness: 0.03 }));      // colgada, el cristal refleja el cielo
        const aP = v => v.clone().sub(c0).multiplyScalar(0.96).applyEuler(GI).add(Pm), b1 = aP(boca.clone().add(V(0.028, 0, 0.004)));
        const tubo2 = (q, r, n, col) => { const C = new THREE.CatmullRomCurve3(q, false, 'centripetal', 0.5), t0 = C.computeFrenetFrames(n), f = (u, v) => { const x = cl(v) * n, i = Math.min(n - 1, Math.floor(x)), g = x - i, c = C.getPointAt(cl(v)), nn = t0.normals[i].clone().lerp(t0.normals[i + 1], g), bb = t0.binormals[i].clone().lerp(t0.binormals[i + 1], g); return c.addScaledVector(nn, r * Math.cos(u * TAU)).addScaledVector(bb, r * Math.sin(u * TAU)); }; NP.poner(f, [0, 1], [0, 1], 10, n, { peso: p => wT(p), color: col, uv: [1, 8] }); };
        tubo2([b1, b1.clone().add(V(0.05, -0.025, 0.004)), WK(V(0.115, 1.16, zt(0.115, 1.16, 1) + 0.05)), WK(V(0.17, 1.1, zt(0.17, 1.1, 1) + 0.026)), WK(V(0.206, 1.080, 0.08)), WK(V(0.216, 1.070, 0.0)), WK(V(0.185, 1.045, -0.10)), WK(V(0.09, 1.02, -0.165))], 0.0105, 80, cN);
        for (const sg of [1, -1]) tubo2([aP(c0.clone().add(V(sg * 0.066, 0.02, 0.02))), WK(V(sg * 0.088, 1.335, zt(0.088, 1.335, 1) + 0.030)), WK(V(sg * 0.108, 1.352, zt(0.108, 1.352, 1) + 0.026)), WK(V(sg * 0.122, 1.352, zt(0.122, 1.352, 1) + 0.012))], 0.0045, 30, cN);
      }
    }
  }
  // el sitio del cinturón donde mete el pulgar: punto de la cara de fuera y ejes [hacia su izquierda, arriba, hacia fuera], en reposo
  { const u = 0.368, v = yv(1.026), e = 0.02, p = torso(u, v), x = torso(u - e, v).sub(torso(u + e, v)).setY(0).normalize(), z = V(0, 0, 0).crossVectors(x, V(0, 1, 0)).normalize(); P.cinto = { p: p.addScaledVector(z, 0.017), x, y: V(0, 1, 0), z }; }
  const mCO = CO.malla(P, M.correa), mT = T.malla(P, M.tela);
  // la correa se apoya en la tela: en cada postura de referencia se mide, fila a fila, cuánto le falta o le sobra, y se corrige en reposo. Se llama una vez, con las posturas ya puestas
  P.ajustaCorreas = posturas => { if (!CO.filas) return; const v = V(0, 0, 0), sube = CO.filas.map(F => new Float32Array(F.length).fill(-1)), pt = (m, i) => { m.getVertexPosition(i, v); return v.clone(); };
    for (const pon of posturas) { pon(); P.G.updateMatrixWorld(true); mT.skeleton.update(); const n = mT.geometry.attributes.position.count, X = []; for (let i = 0; i < n; i++) { const y = T.p[i * 3 + 1] / k, x = Math.abs(T.p[i * 3]) / k; if (y > 1.0 && y < 1.6 && x > 0.03 && x < 0.32) { const q = pt(mT, i); q.man = i >= 169 * 109; X.push(q); } }
      CO.filas.forEach((F, q) => { const C = F.map(f => pt(mCO, f[0] + 7)), L = F.map(f => pt(mCO, f[0] + 12).sub(pt(mCO, f[0] + 2)).normalize()), sg = q ? -1 : 1; F.forEach((f, j) => { const t = C[Math.min(F.length - 1, j + 1)].clone().sub(C[Math.max(0, j - 1)]).normalize(), nn = t.clone().cross(L[j]).multiplyScalar(-sg).normalize(); let h = -1; for (const x of X) { if (x.man && (j < 0.4 * F.length || j > 0.8 * F.length)) continue; const d = x.clone().sub(C[j]), a = Math.abs(d.dot(L[j])), b = Math.abs(d.dot(t)); if (a < 0.03 && b < 0.013) { const e = d.dot(nn); if (e > -0.07 && e < (x.man ? 0.05 : 0.07)) h = Math.max(h, e); } } if (h > -0.9) sube[q][j] = Math.max(sube[q][j], h + 0.013); }); }); }
    const A = mCO.geometry.attributes.position; CO.filas.forEach((F, q) => { let s = Array.from(sube[q], (x, j) => (x < -0.9 ? 0 : Math.min(x, 0.009)) * (1 - sm(0.84, 0.93, j / F.length))); s = s.map((_, j) => Math.max(...s.slice(Math.max(0, j - 1), j + 2))); for (let it = 0; it < 6; it++) s = s.map((x, j) => 0.5 * x + 0.25 * (s[Math.max(0, j - 1)] + s[Math.min(s.length - 1, j + 1)])); P.dbgCorrea = P.dbgCorrea || []; P.dbgCorrea[q] = s.map(x => +(x * 1000).toFixed(0));
      for (const [i, vv, n] of CO.verts[q]) { const x = vv / 0.865 * (F.length - 1), j = Math.min(F.length - 2, Math.floor(x)), h = mx(s[j], s[j + 1], x - j); A.setXYZ(i, CO.p[i * 3] + n.x * h, CO.p[i * 3 + 1] + n.y * h, CO.p[i * 3 + 2] + n.z * h); } });
    A.needsUpdate = true; };
  const r = [mT, A.malla(P, M.ama), PL.malla(P, M.plata), N.malla(P, M.negro), PA.malla(P, M.parche), mCO, NU.malla(P, M.nuca)];
  const mNE = NE.p.length ? NE.malla(P, M.negroE || (M.negroE = M.negro.clone())) : null; if (mNE) r.push(mNE);
  const mNP = NP.malla(P, M.negroE); r.push(mNP); U_ERA.value = 1;
  r[1].castShadow = r[2].castShadow = r[3].castShadow = r[4].castShadow = false;                                                          // bandas, parches y refuerzos van pegados a la tela: la sombra ya la echa ella
  // la máscara: 0 colgada en el pecho … 1 en la cara; por el camino, la de la cara viaja
  P.mascara = (q = 0) => { if (!era) return; const pe = q < 0.02, b = 1 - q; P.eraO.visible = mNP.visible = pe; P.eraF.visible = !pe; mNE.visible = q > 0.98; if (!pe) { P.eraF.position.set(-0.01 * b, -0.27 * b, 0.10 * Math.sin(Math.PI * Math.min(1, b)) + 0.05 * b); P.eraF.rotation.set(-0.5 * b, 0, 0.3 * b); } }; P.mascara(0);
  P.traje = r; P.trajeFino = si => r.forEach(m => { const g = m.userData.geo[si ? 0 : 1]; if (m.geometry !== g) m.geometry = g; }); return P;
}
