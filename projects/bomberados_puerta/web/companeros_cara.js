// LAS CARAS DE LOS OTROS CUATRO (companeros.js), a 4,6–6 m (la cara ocupa ≈ 80 px): las mismas mallas que hablan del novato y de la veterana (nov_cara.json / vet_cara.json), con los RASGOS de cada uno (óvalo, mandíbula, nariz, cejas, barba, piel) y aligeradas
// de 50.000 a ≈ 3.500 triángulos, en UNA llamada de dibujo. Los gestos se mezclan aquí, en la CPU (solo hay ≈ 2.000 vértices), y la piel se pinta con un sombreador corto.
//   const F = await caraLigera(THREE, P, 'nov' | 'vet', { piel, ceja, barba, bigote, labio, iris, rasgos: (x, dy, z, fr) => [dx, dy, dz], pecas, luz })  → { set({ abre, ancha, …, mira: [giro, sube] }), mesh, ojos, tri }      mismos gestos que nov_cara.js
import { cl, sm } from './base.js';
import { aligera } from './aligera.js';
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }, JS = {};
const lee = q => JS[q] ||= fetch(`./${q}_cara.json`).then(r => r.json()).then(D => ({ ...D, pos: dec(D.pos, Float32Array), uv: dec(D.uv, Float32Array), si: dec(D.si, Uint8Array), sw: dec(D.sw, Uint16Array), idx: dec(D.idx, Uint16Array), formas: Object.fromEntries(Object.entries(D.formas).map(([n, f]) => [n, { i: dec(f.i, Uint16Array), d: dec(f.d, Int16Array) }])) }));
export async function caraLigera(THREE, P, quien, o = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), D = await lee(quien), { ey, cz, nv, idx } = D, X = D.pos.slice(), [oL, oR] = D.ojos, nov = quien === 'nov', by = ey - (nov ? 0.0733 : 0.0640), nom = Object.keys(D.formas);
  let zb = 0, nz = 0; for (let i = 0; i < nv; i++) { const x = Math.abs(X[i * 3]), y = X[i * 3 + 1] - ey, z = X[i * 3 + 2]; if (x < 0.006 && D.uv[i * 2] < 0.05 && z > cz) { if (Math.abs(y + 0.074) < 0.008) zb = Math.max(zb, z); if (y < -0.015 && y > -0.055) nz = Math.max(nz, z); } }
  // los rasgos: se mueve todo (piel, dientes, verdugo) menos el hueco de los ojos
  if (o.rasgos) for (let i = 0; i < nv; i++) { const j = i * 3, x = X[j], y = X[j + 1] - ey, z = X[j + 2], c = x > 0 ? oL : oR, ojo = 1 - Math.exp(-(((x - c[0]) / 0.021) ** 2) - ((y / 0.017) ** 2)), d = o.rasgos(x, y, z, sm(cz - 0.03, cz + 0.03, z)); for (let e = 0; e < 3; e++) X[j + e] += d[e] * ojo; }
  // se sueldan los vértices del mismo sitio (y con el mismo gesto: los labios cerrados no se pegan) y se aligera grupo a grupo
  const FO = nom.map(n => { const m = new Map(), f = D.formas[n]; for (let i = 0; i < f.i.length; i++) m.set(f.i[i], i); return [m, f.d]; }), fi = i => FO.slice(0, 2).map(([m, d]) => { const k = m.get(i); return k === undefined ? '' : Math.round(d[k * 3 + 1] / 90); }).join('_');
  const pos = [], ori = [], gm = [], I = [], TOPE = { piel: o.nPiel ?? 1900, dientes: 260, verdugo: 1100, cordon: 300 }, CL = { piel: 0, dientes: 1, verdugo: 2, cordon: 2 };
  for (const [n, a, c] of D.grupos) {
    if (!(n in TOPE)) continue; const ids = new Map(), p = [], T = [], M = [], W = [], de = [];
    const fuera = i => { const x = D.pos[i * 3], y = D.pos[i * 3 + 1] - ey; return (x / 0.068) ** 2 + ((y + 0.03) / 0.078) ** 2; };
    for (let t = a; t < a + c; t += 3) { const v = [idx[t], idx[t + 1], idx[t + 2]]; if (n === 'piel' && v.every(i => D.uv[i * 2] < 0.1 && (fuera(i) > 1.16 || D.pos[i * 3 + 2] < cz - 0.01))) continue; if (n === 'verdugo' && v.every(i => fuera(i) < 0.84 && D.pos[i * 3 + 2] > 0.09)) continue;
      for (const i of v) { const key = [0, 1, 2].map(e => Math.round(X[i * 3 + e] * 2e4)).join() + '|' + fi(i); let id = ids.get(key); if (id === undefined) { id = de.length; ids.set(key, id); de.push(i); p.push(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]); const x = Math.abs(D.pos[i * 3]), y = D.pos[i * 3 + 1] - ey; W.push(n === 'piel' ? 1 + 9 * Math.exp(-(((x - 0.030) / 0.017) ** 2) - ((y / 0.012) ** 2)) + 6 * Math.exp(-((x / 0.028) ** 2) - (((D.pos[i * 3 + 1] - by) / 0.012) ** 2)) : 1); } T.push(id); } M.push(0); }
    const r = aligera(p, T, M, W, TOPE[n]), nu = new Map(); for (const v of r.T) { if (!nu.has(v)) { nu.set(v, ori.length); ori.push(de[v]); gm.push(CL[n]); pos.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); } I.push(nu.get(v)); }
  }
  const N = ori.length, P0 = Float32Array.from(pos), A = P0.slice(), NO = new Float32Array(N * 3), g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k));
  const DEL = FO.map(([m, d]) => { const L = [], Q = []; ori.forEach((i, j) => { const k = m.get(i); if (k !== undefined) { L.push(j); Q.push(d[k * 3] * D.paso, d[k * 3 + 1] * D.paso, d[k * 3 + 2] * D.paso); } }); return [L, Q]; });
  // «sonrie» (no está en MakeHuman): las comisuras suben y se abren, y las mejillas se abultan
  { const L = [], W = []; for (let j = 0; j < N; j++) { if (gm[j]) continue; const i = ori[j] * 3, x = D.pos[i], ax = Math.abs(x), y = D.pos[i + 1] - ey, fr = sm(cz, cz + 0.03, D.pos[i + 2]), g2 = (a, b, w) => Math.exp(-(((a - b) / w) ** 2)), c = fr * g2(ax, 0.026, 0.011) * g2(y, by - ey, 0.012), m = fr * g2(ax, 0.037, 0.013) * g2(y, -0.040, 0.013); if (c + m > 0.02) { L.push(j); W.push(Math.sign(x) * (0.0050 * c + 0.0012 * m), 0.0095 * c + 0.0030 * m, -0.0020 * c + 0.0042 * m); } } DEL.push([L, W]); nom.push('sonrie'); }
  at('position', A, 3); at('normal', NO, 3); at('aR', Float32Array.from(ori.flatMap((i, j) => [D.pos[i * 3], D.pos[i * 3 + 1] - ey, D.pos[i * 3 + 2], gm[j] === 0 ? Math.min(0.9, D.uv[i * 2]) : gm[j] + 1])), 4);
  at('skinIndex', Uint16Array.from(ori.flatMap(i => [0, 1, 2, 3].map(e => D.si[i * 4 + e]))), 4); at('skinWeight', Float32Array.from(ori.flatMap(i => [0, 1, 2, 3].map(e => D.sw[i * 4 + e] / 65535))), 4); g.setIndex(I);
  const forma = f => { A.set(P0); DEL.forEach(([L, Q], n) => { const w = f[nom[n]] || 0; if (w) for (let i = 0; i < L.length; i++) { const j = L[i] * 3; A[j] += w * Q[i * 3]; A[j + 1] += w * Q[i * 3 + 1]; A[j + 2] += w * Q[i * 3 + 2]; } }); NO.fill(0);
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[c] - A[a], vy = A[c + 1] - A[a + 1], vz = A[c + 2] - A[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; NO[a] += x; NO[a + 1] += y; NO[a + 2] += z; NO[b] += x; NO[b + 1] += y; NO[b + 2] += z; NO[c] += x; NO[c + 1] += y; NO[c + 2] += z; }
    for (let i = 0; i < N; i++) { const l = Math.hypot(NO[i * 3], NO[i * 3 + 1], NO[i * 3 + 2]) || 1; NO[i * 3] /= l; NO[i * 3 + 1] /= l; NO[i * 3 + 2] /= l; } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  forma({}); g.boundingSphere = new THREE.Sphere(V(0, ey, 0), 2);

  // la piel, en el sitio de reposo: rubor, cejas, pestañas, labios, sombra de barba y boca por dentro; clase 1: dientes · 2: verdugo
  const col = c => new THREE.Color(c), U = { uP: { value: new THREE.Vector4(Math.abs(oL[0]), by - ey, zb, D.r) }, uZ: { value: new THREE.Vector4(oL[2], nz, o.barba ?? 0, o.bigote ?? 0) }, uCe: { value: col(o.ceja ?? 0x1c120b) }, uLa: { value: col(o.labio ?? 0xb0645a) }, uG: { value: new THREE.Vector4(o.gruesa ?? 1, o.pecas ?? 0, o.luz ?? 0.34, nov ? 0 : 1) }, uAb: { value: 0 }, uRe: { value: o.rebote ?? 0.30 } };      // uRe: el rebote del suelo en la parte de la cara a la sombra del casco (igual que en novato.js)
  const m = new THREE.MeshStandardMaterial({ color: o.piel ?? 0xc08a68, roughness: 0.56, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR; varying vec4 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vR; uniform vec4 uP, uZ, uG; uniform vec3 uCe, uLa; uniform float uAb, uRe; float kEm = 0.0, kRo = 0.0;
float hC(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.0); } float nC(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hC(i), hC(i + vec2(1.0, 0.0)), f.x), mix(hC(i + vec2(0.0, 1.0)), hC(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vR.xyz; float ax = abs(q.x), y = q.y, kE2 = pow(q.x / 0.068, 2.0) + pow((y + 0.03) / 0.078, 2.0);
  if (vR.w > 2.5) { if (vR.w < 3.5 && kE2 < 0.92 && q.z > uZ.x - 0.062) discard; diffuseColor.rgb = vec3(0.022, 0.023, 0.027) * (0.75 + 0.5 * nC(q.xy * 60.0)); kRo = 0.95; }
  else if (vR.w > 1.5) { float p = uP.z - 9.0 * q.x * q.x - q.z; diffuseColor.rgb = vec3(0.72, 0.64, 0.52) * mix(1.0, 0.12, smoothstep(0.010, 0.034, p)) * (q.y > uP.y - 0.002 ? 1.0 : 0.35) * mix(0.5, 1.0, uAb); kRo = 0.4; kEm = 0.5; }
  else {
    float e2 = kE2; if (vR.w < 0.1 && e2 > 1.10) discard;
    float den = smoothstep(0.35, 0.8, vR.w), n1 = nC(q.xy * 75.0 + 9.0), n2 = nC(q.xy * 260.0); vec2 me = vec2(ax - uP.x - 0.012, y + 0.036); float zo = uP.z - 9.0 * q.x * q.x;
    float rub = exp(-dot(me, me) / 0.00055) + 0.9 * exp(-(q.x * q.x + (y + 0.044) * (y + 0.044)) / 0.00026) + 0.3 * smoothstep(-0.09, -0.11, y);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.10, 0.76, 0.70), clamp(rub, 0.0, 1.0) * 0.85) * (0.86 + 0.22 * n1) * (0.95 + 0.10 * n2);
    diffuseColor.rgb *= 1.0 - uG.y * 0.36 * smoothstep(0.66, 0.86, nC(q.xy * 640.0)) * smoothstep(0.058, 0.030, ax) * smoothstep(-0.062, -0.050, y) * smoothstep(-0.008, -0.020, y);                    // pecas
    // cuenca, bolsa y surco de la nariz a la boca; aletas de la nariz
    vec2 d = vec2(ax - uP.x, y); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.70, 0.58, 0.56), 0.75 * exp(-dot((d + vec2(0.0, 0.011)) * vec2(0.7, 1.4), (d + vec2(0.0, 0.011)) * vec2(0.7, 1.4)) / 0.00022));
    { vec2 a = vec2(0.0185, -0.043), b = vec2(0.031, -0.066), pa = vec2(ax, y) - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); diffuseColor.rgb *= 1.0 - 0.26 * exp(-dot(pa - ba * h, pa - ba * h) / 0.0000055); }
    diffuseColor.rgb *= 1.0 - 0.6 * exp(-(pow((ax - 0.0065) / 0.0040, 2.0) + pow((y + 0.0505) / 0.0026, 2.0)));
    // pestañas: el borde de los párpados
    float dO = length(vec3(ax - uP.x, y, q.z - uZ.x)) - uP.w; diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0006, 0.0030, dO)) * (y > -0.002 ? 0.86 : 0.42 + 0.2 * uG.w) * step(uZ.x - 0.004, q.z);
    // labios
    float ly = y - uP.y, lx = q.x / 0.0250, lu = ly > 0.0 ? ly / 0.0086 : ly / 0.0112, la = (1.0 - smoothstep(0.60, 1.0, lx * lx + lu * lu)) * smoothstep(zo - 0.03, zo - 0.012, q.z) * (1.0 - den); diffuseColor.rgb = mix(diffuseColor.rgb, uLa * (0.85 + 0.25 * n2), la * (0.50 + 0.25 * uG.w));
    // cejas
    float uu = ax - uP.x, ua = (uu - 0.004) / 0.026, yb = 0.0205 + 0.0042 * (1.0 - ua * ua), k1 = clamp((uu + 0.02) / 0.05, 0.0, 1.0), hb = (0.0072 - 0.0034 * k1) * uG.x, da = abs(y - yb) / hb; float kb = smoothstep(-0.0225, -0.0125, uu) * (1.0 - smoothstep(0.018, 0.030, uu)) * (1.0 - smoothstep(0.35, 1.05, da)) * smoothstep(uZ.x - 0.012, uZ.x, q.z); diffuseColor.rgb = mix(diffuseColor.rgb, uCe, kb * (0.70 + 0.25 * n2));
    // barba (mandíbula y mentón) y bigote
    float lin = y + 0.006 * (n1 - 0.5) + 0.26 * max(0.0, ax - 0.020) - 0.018 * smoothstep(0.044, 0.062, ax), ba = 1.0 - smoothstep(-0.066, -0.052, lin), bi = (1.0 - smoothstep(0.022, 0.031, ax)) * smoothstep(uP.y + 0.0045, uP.y + 0.0080, y) * (1.0 - smoothstep(-0.0590, -0.0545, y)); ba *= 1.0 - 0.55 * exp(-(q.x * q.x / 0.00012 + pow((ly + 0.0155) / 0.004, 2.0)));
    float kB = clamp(max(ba * uZ.z, bi * max(uZ.w, uZ.z * 0.9)), 0.0, 1.0) * (1.0 - la) * (1.0 - den); diffuseColor.rgb = mix(diffuseColor.rgb, uCe * (0.8 + 0.7 * n2), kB * (0.55 + 0.45 * nC(q.xy * vec2(900.0, 420.0))));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.022, 0.019) * mix(1.0, 0.10, smoothstep(0.010, 0.036, zo - q.z)), den);
    kRo = mix(mix(0.56 + 0.12 * n1, 0.38, la), 0.88, max(kb, kB)); kEm = 1.0 - 0.85 * den;
    { float bo = max(smoothstep(0.0, 1.0, (e2 - 0.92) / max(fwidth(e2), 0.012)), 1.0 - smoothstep(uZ.x - 0.0465, uZ.x - 0.0450, q.z)) * step(vR.w, 0.3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.023, 0.027), bo); kRo = mix(kRo, 0.95, bo); kEm *= 1.0 - bo; }                    // el borde del verdugo: lo pinta el óvalo, limpio (la malla, aligerada, lo dejaba a dientes de sierra)
  } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = kRo;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.27, 0.23, 0.20) * uG.z * kEm;').replace('#include <opaque_fragment>', '{ float al = dot(diffuseColor.rgb, vec3(0.333)), so = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(al, 0.01), w = 0.40 + 0.60 * max(0.0, dot(normal, normalize(vec3(0.10, -0.18, 0.95)))); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.88, 0.76) * uRe * w * kEm * (1.0 - smoothstep(0.05, 0.60, so)); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'compa_cara_ligera';
  const q = new THREE.SkinnedMesh(g, m); q.name = 'cara'; q.castShadow = false; q.receiveShadow = true; q.frustumCulled = false; P.G.add(q); q.position.copy(P.mesh.position); q.quaternion.copy(P.mesh.quaternion); q.scale.copy(P.mesh.scale); q.updateMatrixWorld(true); q.bind(P.mesh.skeleton, P.mesh.bindMatrix);
  // los ojos: blanco apagado con la sombra del párpado, iris oscuro de borde nítido y un brillo
  const mo = new THREE.MeshStandardMaterial({ color: o.iris ?? 0x4a2c16, roughness: 0.70, envMapIntensity: 0.25 }); mo.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEl = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEl;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 e = normalize(vEl); float ra = length(e.xy), k = 1.0 - smoothstep(0.385, 0.425, ra); vec3 ir = diffuse * mix(0.55, 0.12, smoothstep(0.24, 0.40, ra)); ir = mix(vec3(0.004), ir, smoothstep(0.15, 0.20, ra)); diffuseColor.rgb = mix(vec3(0.36, 0.32, 0.28) * ${(o.blanco ?? 1).toFixed(3)}, ir, k) * mix(1.0, 0.35, smoothstep(0.10, 0.45, e.y)); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.10; { vec2 pb = normalize(vEl).xy - vec2(-0.13, 0.13); totalEmissiveRadiance += vec3(0.6, 0.57, 0.53) * (1.0 - smoothstep(0.04, 0.09, length(pb))); }'); }; mo.customProgramCacheKey = () => 'compa_ojo_ligero' + (o.blanco ?? 1);
  P.ojos.forEach(e => { e.material = mo; e.castShadow = false; }); P.prendas.piel.visible = false; P.prendas.verdugo.visible = false;
  const hh = P.rest.head.h, e1 = new THREE.Euler(0, 0, 0, 'YXZ');
  function set(f) { forma(f); U.uAb.value = cl((f.abre || 0) * 1.6); const [gi, su] = f.mira || [0, 0]; P.ojos.forEach((e, i) => { e1.set(-su, gi + (i ? 0.015 : -0.015), 0); e.quaternion.setFromEuler(e1); }); }
  return { set, mesh: q, tri: I.length / 3, ojos: V(0, ey, (oL[2] + oR[2]) / 2).sub(hh), r: D.r, sep: Math.abs(oL[0]) };
}
