// LA CARA del bombero de la cesta: malla fina con bocas que hablan (heroe_cara.json; la hornea ../heroe_hornear.py con las formas de MakeHuman, CC0), piel con poros, tizne, sudor y barba de tres días,
// dientes, lengua, pestañas y verdugo. Va con el MISMO esqueleto que el cuerpo del kit.   const F = await makeCara(THREE, P);  F.set({ abre, u, ancha, …, mira: [giro, sube] })  ·  F.boca (en el hueso «head»)
//   habla(eventos) → t → { abre, ancha, u, cierra }: la boca con las vocales; eventos de una frase: silabas(palabras de T.L, fuerza)
import { cl, mx, sm } from './estado.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const VOC = { a: [0.86, 0.3, 0], e: [0.52, 0.62, 0], i: [0.3, 0.8, 0], o: [0.62, 0, 0.55], u: [0.36, 0, 0.85] };
// una palabra → sus vocales repartidas en su tiempo; delante de m, p, b (y v) los labios se juntan
export function silabas(W, fuerza = 1, largo = 1) {
  const out = []; for (const { w, start, end } of W) {
    const p = w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '').replace(/qu|gu(?=[ei])/g, 'k').replace(/[iu](?=[aeo])/g, ''), v = [...p.matchAll(/[aeiou]/g)], d = (end - start) * largo;
    v.forEach((m, i) => out.push({ t: start + d * (i + 0.55) / v.length, d: Math.max(0.055, d / v.length * 0.46), v: m[0], f: fuerza, junta: /[mpbv]/.test(p[m.index - 1] || '') ? 1 : 0 }));
  } return out;
}
export const habla = EV => t => { const o = { abre: 0, ancha: 0, u: 0, cierra: 0 }; let s = 0; for (const e of EV) { const x = (t - e.t) / e.d; if (Math.abs(x) < 3) { const w = Math.exp(-x * x * 1.3), q = VOC[e.v]; o.abre += w * q[0] * e.f; o.ancha += w * q[1] * Math.sqrt(e.f); o.u += w * q[2]; s += w; } if (e.junta) o.cierra = Math.max(o.cierra, Math.exp(-(((t - e.t + e.d * 1.25) / (e.d * 0.36)) ** 2))); } const n = Math.max(1, s); for (const k of ['abre', 'ancha', 'u']) o[k] /= n; o.abre *= 1 - 0.85 * o.cierra; return o; };

// ruido de valor en una textura 3D que se repite: el mismo dibujo que con 8 hash por punto, mucho más barato
let _n3 = null; export const N3 = THREE => { if (_n3) return _n3; const n = 32, d = new Uint8Array(n * n * n); let s = 1234567; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = (s >>> 16) & 255; } _n3 = new THREE.Data3DTexture(d, n, n, n); _n3.format = THREE.RedFormat; _n3.type = THREE.UnsignedByteType; _n3.minFilter = _n3.magFilter = THREE.LinearFilter; _n3.wrapS = _n3.wrapT = _n3.wrapR = THREE.RepeatWrapping; _n3.unpackAlignment = 1; _n3.needsUpdate = true; return _n3; };
export async function makeCara(THREE, P, o = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), D = await (await fetch('./heroe_cara.json')).json(), nv = D.nv, pos = dec(D.pos, Float32Array), idx = dec(D.idx, Uint16Array), g = new THREE.BufferGeometry(), nom = Object.keys(D.formas);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(dec(D.uv, Float32Array), 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(dec(D.si, Uint8Array)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(dec(D.sw, Uint16Array), v => v / 65535), 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const normales = X => { const N = new Float32Array(nv * 3); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } } for (let i = 0; i < nv; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; } return N; };
  const N0 = normales(pos); g.setAttribute('normal', new THREE.BufferAttribute(N0, 3)); g.morphTargetsRelative = true; g.morphAttributes.position = []; g.morphAttributes.normal = [];
  for (const n of nom) { const I = dec(D.formas[n].i, Uint16Array), d = dec(D.formas[n].d, Int16Array), A = new Float32Array(nv * 3), X = pos.slice(); for (let i = 0; i < I.length; i++) for (let c = 0; c < 3; c++) { const v = d[i * 3 + c] * D.paso; A[I[i] * 3 + c] = v; X[I[i] * 3 + c] += v; } const N = normales(X); for (let i = 0; i < N.length; i++) N[i] -= N0[i]; g.morphAttributes.position.push(new THREE.BufferAttribute(A, 3)); g.morphAttributes.normal.push(new THREE.BufferAttribute(N, 3)); }

  // ---------------------------------------------------------------- la piel: todo en el espacio de reposo (no resbala al hablar)
  const [oL, oR] = D.ojos, ey = D.ey; let nz = 0, zb = 0; const gp = D.grupos.find(q => q[0] === 'piel'); for (let i = gp[1]; i < gp[1] + gp[2]; i++) { const j = idx[i] * 3, x = Math.abs(pos[j]), y = pos[j + 1] - ey, z = pos[j + 2]; if (x < 0.006 && y < -0.015 && y > -0.055) nz = Math.max(nz, z); if (x < 0.006 && Math.abs(y + 0.078) < 0.006) zb = Math.max(zb, z); }
  const by = ey - 0.0733, U = { uOL: { value: V(...oL) }, uOR: { value: V(...oR) }, uC: { value: new THREE.Vector4(ey, by, nz, zb) }, uRo: { value: D.r }, uAb: { value: 0 }, uN3: { value: N3(THREE) } };
  const RUI = `float h3c(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    uniform highp sampler3D uN3; float n3c(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uN3, (i + f + 0.5) / 32.0).r; }
    float fb3(vec3 p){ return 0.55 * n3c(p) + 0.3 * n3c(p * 2.1 + 7.0) + 0.15 * n3c(p * 4.3 + 3.0); }`;
  const VS = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp; varying float vDe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp = position; vDe = uv.x;'); };
  const piel = new THREE.MeshPhysicalMaterial({ color: o.piel ?? 0xd29c7a, roughness: 0.5, clearcoat: 0.0, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.5, 0.16, 0.08) });
  piel.onBeforeCompile = s => { Object.assign(s.uniforms, U); VS(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBp; varying float vDe; uniform vec3 uOL, uOR; uniform vec4 uC; uniform float uRo, uAb; ${RUI}
      float gG(vec3 d, float r) { return exp(-dot(d, d) / (r * r)); } float kLab = 0.0, kSud = 0.0, kTiz = 0.0, kDen = 0.0, kGota = 0.0;
      float alto(vec3 q) { return 0.55 * n3c(q * 1500.0) + 0.45 * n3c(q * 720.0) + 0.9 * smoothstep(0.62, 0.9, n3c(q * vec3(420.0, 900.0, 420.0))); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vBp, o = q.x > 0.0 ? uOL : uOR; float ey = uC.x, ax = abs(q.x), dy = q.y - ey; if (vDe < 0.1 && pow(q.x / 0.066, 2.0) + pow((dy + 0.03) / 0.078, 2.0) > 1.10) discard;
        // zonas de color: frente amarillenta, centro de la cara rojizo, mandíbula con la sombra de la barba
        float man = fb3(q * 90.0), rub = gG(q - o - vec3(sign(q.x) * 0.012, -0.036, -0.004), 0.024) + 0.9 * gG(q - vec3(0.0, uC.x - 0.044, uC.z - 0.008), 0.017) + 0.35 * gG(q - vec3(0.0, ey - 0.108, uC.w), 0.02);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 0.80, 0.76), clamp(rub, 0.0, 1.0) * 0.62) * (0.86 + 0.28 * man) * mix(vec3(1.02, 0.98, 0.94), vec3(0.98, 1.0, 1.02), n3c(q * 260.0));
        // ojeras, párpados y pestañas
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.78, 0.68, 0.68), clamp(gG((q - o - vec3(0.0, -0.013, 0.006)) * vec3(0.7, 1.5, 1.0), 0.015), 0.0, 1.0) * 0.6);
        float dO = length(q - o) - uRo; diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0008, 0.0030, dO)) * (q.y > o.y - 0.002 ? 0.7 : 0.35) * step(o.z - 0.004, q.z);
        // labios agrietados
        float ly = q.y - uC.y, lx = q.x / 0.0245, lu = ly > 0.0 ? ly / 0.0084 : ly / 0.0112, zl = uC.w - 9.0 * q.x * q.x; kLab = (1.0 - smoothstep(0.62, 1.0, lx * lx + lu * lu)) * smoothstep(zl - 0.03, zl - 0.012, q.z);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.93, 0.62, 0.60) * (0.82 + 0.3 * n3c(q * vec3(1300.0, 260.0, 260.0))), kLab * 0.85);
        // por dentro de la boca: encía oscura, y negro hacia la garganta
        kDen = smoothstep(0.35, 0.8, vDe); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.045, 0.04) * mix(1.0, 0.12, smoothstep(0.012, 0.04, zl - q.z)), kDen);
        // cejas: pelos inclinados hacia fuera
        float uu = ax - abs(o.x), ua = (uu - 0.004) / 0.026, yb = 0.0200 + 0.0045 * (1.0 - ua * ua), hb = 0.0052 - 0.0030 * clamp((uu + 0.02) / 0.05, 0.0, 1.0), kb = (1.0 - smoothstep(hb * 0.35, hb, abs(dy - yb) + 0.0016 * (n3c(vec3(uu * 900.0, dy * 200.0, 1.0)) - 0.5))) * smoothstep(-0.0215, -0.015, uu) * (1.0 - smoothstep(0.021, 0.031, uu)) * smoothstep(o.z - 0.012, o.z, q.z);
        kb *= 0.60 + 0.34 * n3c(vec3(uu * 2600.0 - dy * 1500.0, dy * 700.0 + uu * 300.0, 4.0)) + 0.24 * n3c(q * 900.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.017, 0.010), clamp(kb, 0.0, 1.0) * 0.93);
        // barba de tres días: sombra y puntos
        float bz = max((1.0 - smoothstep(-0.066, -0.052, dy + 0.35 * max(0.0, ax - 0.022) - 0.010 * smoothstep(0.045, 0.06, ax))), (1.0 - smoothstep(0.018, 0.03, ax)) * smoothstep(-0.074, -0.064, dy) * (1.0 - smoothstep(-0.058, -0.052, dy))) * (1.0 - kLab) * (1.0 - kDen), pun = smoothstep(0.55, 0.8, n3c(q * vec3(1500.0, 1100.0, 1500.0)));
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.61, 0.64) * mix(1.0, 0.55, pun), bz * 0.72);
        // tizne del humo (frente, sienes, pómulos, junto a la nariz) con regueros de sudor que lo limpian
        float tz = fb3(q * vec3(46.0, 38.0, 46.0) + 11.0), re = smoothstep(0.52, 0.66, n3c(vec3(q.x * 190.0 + 2.0 * n3c(q * 60.0), dy * 14.0, 2.0)));
        kTiz = smoothstep(0.50, 0.86, tz + 0.16 * smoothstep(0.02, 0.05, dy) + 0.22 * smoothstep(0.034, 0.058, ax) + 0.14 * gG(q - vec3(0.0, uC.y + 0.016, uC.w), 0.014)) * (1.0 - 0.55 * re) * (1.0 - kDen); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.026, 0.024), kTiz * 0.60);
        kSud = clamp(0.35 + 0.7 * smoothstep(0.015, 0.05, dy) + 0.5 * gG(q - vec3(0.0, ey - 0.03, uC.z), 0.03) + 0.4 * gG(q - o - vec3(sign(q.x) * 0.012, -0.03, 0.0), 0.022), 0.0, 1.0) * smoothstep(0.3, 0.62, n3c(q * vec3(150.0, 70.0, 150.0) + 5.0));
        { vec3 c = q * vec3(230.0, 190.0, 230.0), ic = floor(c), fc = fract(c) - 0.5; float hh = h3c(ic + 3.0); if (hh > 0.80) { vec3 dc = fc - 0.22 * (vec3(h3c(ic + 9.0), h3c(ic + 17.0), h3c(ic + 23.0)) - 0.5); kGota = (1.0 - smoothstep(0.10, 0.24, length(dc))) * smoothstep(0.2, 0.6, kSud) * (1.0 - kb) * (1.0 - kDen); } } }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.62, 0.30, kSud), 0.34, kLab); roughnessFactor = mix(roughnessFactor, 0.75, kTiz * 0.5); roughnessFactor = mix(roughnessFactor, 0.10, kGota); roughnessFactor = mix(roughnessFactor, 0.35, kDen);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.27, 0.23, 0.20) * (0.55 + 0.45 * smoothstep(0.0, 0.12, uC.x + 0.03 - vBp.y)) * (1.0 - 0.8 * kDen);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hP = alto(vBp) * 0.00006 + kGota * 0.00045; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(hP) * r1 + dFdy(hP) * r2); normal = normalize(abs(dt) * normal - gr); }`); };
  piel.customProgramCacheKey = () => 'heroe_piel';
  const mat = (c, x = {}) => new THREE.MeshPhysicalMaterial({ color: c, ...x });
  // dientes y lengua: cuanto más adentro, más oscuro (la boca es una cueva)
  const boca = (m, k) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); VS(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBp; uniform vec4 uC; uniform float uAb; ${RUI}`).replace('#include <color_fragment>', `#include <color_fragment>\n{ float p = uC.w - 9.0 * vBp.x * vBp.x - vBp.z; diffuseColor.rgb *= mix(1.0, 0.10, smoothstep(0.010, 0.036, p)) * mix(0.55, 1.0, uAb) * (0.85 + 0.3 * n3c(vBp * 700.0)); ${k} }`); }; m.customProgramCacheKey = () => 'heroe_boca' + k.length; return m; };
  const dientes = boca(mat(0xf0dcb4, { emissive: 0x2e2416, envMapIntensity: 0.04, roughness: 0.42, side: THREE.DoubleSide }), 'float dv = abs(fract(vBp.x / 0.0078 + 0.5) - 0.5); diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.10, dv));'), lengua = boca(mat(0xa8504a, { envMapIntensity: 0.03, roughness: 0.55 }), ''); dientes.userData.sinFuego = lengua.userData.sinFuego = true;      // ni el cielo ni las llamas alumbran dentro de la boca
  const pest = mat(0x120b08, { roughness: 0.8, side: THREE.DoubleSide, alphaTest: 0.4 }); pest.onBeforeCompile = s => { VS(s); s.uniforms.uOL = U.uOL; s.uniforms.uOR = U.uOR; s.uniforms.uRo = U.uRo; s.uniforms.uN3 = U.uN3; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBp; uniform vec3 uOL, uOR; uniform float uRo; ${RUI} float q0(float y) { return smoothstep(-0.003, 0.002, y); }`).replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 o = vBp.x > 0.0 ? uOL : uOR; float r = length(vBp - o) - uRo, a = atan(vBp.x - o.x, vBp.z - o.z); float ab = q0(vBp.y - o.y), l = mix(0.0016, 0.0036, ab) * (0.55 + 0.75 * n3c(vec3(a * 38.0, 1.0, 3.0))) * mix(0.75, 1.25, smoothstep(0.1, 0.6, a * sign(vBp.x))); diffuseColor.a = step(r, l); }'); }; pest.customProgramCacheKey = () => 'heroe_pest';
  // el verdugo: punto fino negro, con tizne gris y sudado; se corta por el óvalo de la cara, donde va el dobladillo
  const tela = (corta) => { const m = mat(0x26272a, { roughness: 0.95, sheen: 0.5, sheenRoughness: 0.8, sheenColor: new THREE.Color(0.10, 0.10, 0.11), side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); VS(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBp; uniform vec4 uC; ${RUI}`).replace('#include <color_fragment>', `#include <color_fragment>\n{ float e = pow(vBp.x / 0.066, 2.0) + pow((vBp.y - uC.x + 0.03) / 0.078, 2.0); ${corta ? 'if (e < 1.0 && vBp.z > 0.09) discard;' : ''} diffuseColor.rgb *= (0.7 + 0.6 * fb3(vBp * 60.0)) * (0.8 + 0.4 * sin(vBp.x * 3600.0 + 0.6 * sin(vBp.y * 2600.0))) ; }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float hP = 0.0009 * fb3(vBp * vec3(70.0, 130.0, 70.0)) + 0.00005 * sin(vBp.x * 3600.0) * sin(vBp.y * 2600.0); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(hP) * r1 + dFdy(hP) * r2)); }'); }; m.customProgramCacheKey = () => 'heroe_verdugo' + corta; return m; };
  const MA = { piel, dientes, lengua, pest, verdugo: tela(true), cordon: tela(false) }; D.grupos.forEach(([n, a, c], i) => g.addGroup(a, c, i)); g.computeBoundingSphere();
  const m = new THREE.SkinnedMesh(g, D.grupos.map(q => MA[q[0]])); m.name = 'cara'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.G.add(m); m.position.copy(P.mesh.position); m.quaternion.copy(P.mesh.quaternion); m.scale.copy(P.mesh.scale); m.updateMatrixWorld(true); m.bind(P.mesh.skeleton, P.mesh.bindMatrix); m.morphTargetInfluences = nom.map(() => 0);
  if (P.ojos) { const mo = P.ojos[0].material; mo.emissive = new THREE.Color(0xffffff); mo.emissiveMap = mo.map; mo.emissiveIntensity = 0.16; }      // bajo el casco, el blanco del ojo no se queda gris
  // la cara y el verdugo del kit no se ven
  P.prendas.piel.visible = false; P.prendas.verdugo.visible = false;
  const hh = P.rest.head.h, q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
  function set(f) {
    nom.forEach((n, i) => { m.morphTargetInfluences[i] = f[n] || 0; }); U.uAb.value = cl(f.abre || 0);
    const [gi, su] = f.mira || [0, 0]; if (P.ojos) P.ojos.forEach((o, i) => { e1.set(-su, gi + (i ? 0.015 : -0.015), 0); o.quaternion.setFromEuler(e1); });
  }
  return { set, mesh: m, mats: MA, nom, boca: V(0, by, zb).sub(hh), ojos: V(0, ey, (oL[2] + oR[2]) / 2).sub(hh) };
}
