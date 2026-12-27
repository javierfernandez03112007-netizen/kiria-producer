// LA MANGUERA de los forestales, su lanza y el chorro. makeManguera(THREE, { R, hT, radio }) → { G, set(puntos, L), chorro(t, tv, [abre, cierra], cam, linea, fin) }
//   puntos: por dónde va (Vector3 del mundo, del camión a la lanza) · L: { D (hacia dónde apunta), m2, boq } de gente.js · linea(t): la misma L en otro instante (cada trozo de agua salió con
//   la lanza como estaba entonces: al mover la lanza, el chorro se curva) · tv: reloj de los dibujos del agua (t, o t − T.end al final)
import { cl, mx, sm } from './estado.js';
const TAU = Math.PI * 2, VEL = 13.4, GR = 9.81, TV = 1.42, WI = [0.35, 0, -0.15];
export function makeManguera(THREE, { hT, radio = 0.024 }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), G = new THREE.Group(); G.name = 'manguera'; const UP = V(0, 1, 0);
  // ---------------------------------------------------------------- la manga: tubo que se rehace en cada fotograma (barato)
  const N = 260, M = 10, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * M * 3), nor = new Float32Array(N * M * 3), uv = new Float32Array(N * M * 2), I = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; I.push(a, b, a + M, b, b + M, a + M); } geo.setIndex(I); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vM; float hm(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float nm(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hm(i), hm(i + vec2(1, 0)), f.x), mix(hm(i + vec2(0, 1)), hm(i + 1.0), f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ float a = vM.x, l = vM.y; vec3 c = vec3(0.36, 0.030, 0.018) * (0.82 + 0.3 * nm(vec2(l * 3.0, a * 3.0)));
  float su = smoothstep(0.35, 0.85, nm(vec2(l * 1.7, a * 2.0)) * 0.6 + nm(vec2(l * 9.0, a * 6.0)) * 0.45), ab = smoothstep(0.45, 0.8, a); c = mix(c, vec3(0.30, 0.22, 0.14), 0.62 * max(su, 0.7 * ab)); diffuseColor.rgb = c; }`); };
  const manga = new THREE.Mesh(geo, mat); manga.castShadow = manga.receiveShadow = true; manga.frustumCulled = false; G.add(manga);
  // ---------------------------------------------------------------- racores (en el camión, a mitad) y la lanza
  const met = new THREE.MeshStandardMaterial({ color: 0xb4b8bc, metalness: 0.9, roughness: 0.36 }), neg = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.6 }), roj = new THREE.MeshStandardMaterial({ color: 0xa81a10, roughness: 0.45 });
  const cil = (a, b, h, m, y) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(b, a, h, 24), m); q.position.y = y; q.castShadow = q.receiveShadow = true; return q; };
  const racor = () => { const g = new THREE.Group(); g.add(cil(0.031, 0.031, 0.06, met, 0), cil(0.040, 0.040, 0.022, met, -0.016), cil(0.040, 0.040, 0.022, met, 0.018)); G.add(g); return g; }, RC = [racor(), racor()];
  const LA = new THREE.Group(); G.add(LA); LA.add(cil(0.034, 0.034, 0.05, met, -0.13), cil(0.026, 0.03, 0.13, neg, -0.05), cil(0.036, 0.036, 0.07, roj, 0.05), cil(0.03, 0.026, 0.14, met, 0.15), cil(0.034, 0.042, 0.085, neg, 0.255), cil(0.044, 0.046, 0.05, roj, 0.315), cil(0.034, 0.034, 0.008, neg, 0.343));
  { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.0155, 0.085, 5, 14), neg); p.position.set(0, 0.0, 0.075); p.rotation.x = 1.25; p.castShadow = true; LA.add(p); const m = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0075, 8, 20, Math.PI), roj); m.position.set(0, 0.06, -0.02); m.rotation.set(-0.9, 0, 0); m.castShadow = true; LA.add(m); }
  const pone = (g, p, d) => { g.position.copy(p); g.quaternion.setFromUnitVectors(UP, d); };
  const LARGO = 0.36;
  function set(pts, L) {
    const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), P = [], n = pts.length; let l = 0; for (let i = 0; i < N; i++) { const c = C.getPoint(i / (N - 1)); if (i > N * 0.12 && i < N * 0.78) { const y = hT(c.x, c.z) + radio * 0.96; if (c.y < y) c.y = y; } P.push(c); }
    for (let i = 0; i < N; i++) { const d = P[Math.min(N - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), x = V().crossVectors(UP, d).normalize(), y = V().crossVectors(d, x); if (i) l += P[i].distanceTo(P[i - 1]); for (let j = 0; j < M; j++) { const a = j / M, ca = Math.cos(a * TAU), sa = Math.sin(a * TAU), o = (i * M + j) * 3, nx = x.x * ca + y.x * sa, ny = x.y * ca + y.y * sa, nzz = x.z * ca + y.z * sa; pos[o] = P[i].x + nx * radio; pos[o + 1] = P[i].y + ny * radio; pos[o + 2] = P[i].z + nzz * radio; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nzz; const u = (i * M + j) * 2; uv[u] = Math.abs(a - 0.25 > 0.5 ? a - 1 : a - 0.25) < 1 ? a : a; uv[u + 1] = l; } }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.uv.needsUpdate = true;
    const en = u => { const p = C.getPoint(u), d = C.getTangent(u); return [p, d]; }; pone(RC[0], ...en(0.012)); { const [p, d] = en(0.40); p.y = Math.max(p.y, hT(p.x, p.z) + 0.036); pone(RC[1], p, d); }
    const e = L.boq.clone().addScaledVector(L.D, -LARGO), y = L.D.clone(), z = V(0, -1, 0).addScaledVector(y, y.y).normalize(), x = V().crossVectors(y, z); LA.position.copy(e); LA.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); void n;
  }
  // ---------------------------------------------------------------- el chorro: cinta que mira a la cámara (núcleo que se deshilacha) + gotas estiradas
  const NS = 72, cinta = new THREE.BufferGeometry(), cp = new Float32Array((NS + 1) * 2 * 3), cu = new Float32Array((NS + 1) * 2 * 3); { const J = []; for (let i = 0; i < NS; i++) { const a = i * 2; J.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } cinta.setIndex(J); cinta.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cinta.setAttribute('aS', new THREE.BufferAttribute(cu, 3)); }
  const U = { uT: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uN: { value: V(0, 0, 0) }, uD: { value: V(0, 0, 1) }, uPx: { value: 0.001 } };
  const RU = 'float hc(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float nc(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hc(i), hc(i + vec2(1, 0)), f.x), mix(hc(i + vec2(0, 1)), hc(i + 1.0), f.x), f.y); }';
  const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const mC = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aS; varying vec3 vS; void main() { vS = aS; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vS; uniform float uT, uA, uB; ${RU}
void main() { float s = vS.x, x = vS.y, e = uT + 40.0 - s; if (vS.z < 0.0) discard;                 // s: segundos desde que salió · x: −1…1 de lado a lado · e: cuándo salió
  float k = smoothstep(0.05, 1.0, s / ${TV.toFixed(2)}), an = mix(1.0, 3.2, k);
  float f1 = nc(vec2(e * 26.0, x * an * 2.2 + 7.0)), f2 = nc(vec2(e * 61.0 + 3.0, x * an * 5.0)), f3 = nc(vec2(e * 9.0, x * 1.4 + 20.0)), f4 = nc(vec2(e * 140.0, x * an * 9.0 + 3.0));
  float n = f1 * 0.38 + f2 * 0.30 + f3 * 0.18 + f4 * 0.14, bor = 1.0 - abs(x), nu = smoothstep(0.0, mix(0.35, 0.75, k), bor);
  float a = nu * smoothstep(mix(-0.2, 0.42, k), mix(0.15, 0.60, k), n + 0.28 * nu * (1.0 - 0.6 * k)) * mix(0.98, 0.80, k); a *= 1.0 - smoothstep(0.80, 1.0, s / ${TV.toFixed(2)});
  float luz = mix(0.62, 1.0, f2 * 0.55 + f1 * 0.45) + 0.18 * nu; vec3 c = mix(vec3(0.50, 0.62, 0.74), vec3(1.25, 1.30, 1.34), clamp(luz * 1.35 - 0.35, 0.0, 1.0));
  if (a < 0.01) discard; gl_FragColor = vec4(c, a);${FIN}` });
  const cha = new THREE.Mesh(cinta, mC); cha.frustumCulled = false; cha.renderOrder = 21; G.add(cha);
  const NG = 1500, gg = new THREE.InstancedBufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gg.setIndex([0, 1, 2, 0, 2, 3]); gg.instanceCount = NG; gg.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: NG }, (_, i) => i), 1));
  const mG = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute float aI; uniform float uT, uA, uB, uPx; uniform vec3 uN, uD; varying vec2 vQ; varying float vA;
float h(float i) { return fract(sin(i * 127.1 + 311.7) * 43758.5453); }
void main() { vQ = position.xy; float v = ${(TV * 1.12).toFixed(3)}, f = uT / v + h(aI), n = floor(f), s = fract(f) * v, e = uT - s, j = aI + 17.3 * mod(n + 64.0, 23.0);
  vec3 r = vec3(h(j + 0.1), h(j + 0.2), h(j + 0.3)) - 0.5; r *= h(j + 0.9) < 0.72 ? 0.34 : 0.9; vec3 v0 = uD * ${VEL.toFixed(2)} * (0.93 + 0.1 * h(j + 0.5)) + r * vec3(1.9, 1.7, 1.9), g = vec3(${WI[0]}, ${(-GR).toFixed(2)}, ${WI[2]});
  vec3 p = uN + v0 * s + 0.5 * g * s * s, d = v0 + g * s; vec4 q = viewMatrix * vec4(p, 1.0); vec2 di = (viewMatrix * vec4(d, 0.0)).xy; float l = length(di); di = l > 0.01 ? di / l : vec2(0.0, 1.0);
  float t0 = max(0.006 + 0.014 * h(j + 0.7) * h(j + 0.8), 0.62 * uPx * -q.z), la = t0 + l * 0.0065; q.xy += di * position.y * la + vec2(di.y, -di.x) * position.x * t0;
  vA = (e > uA && e < uB ? 1.0 : 0.0) * smoothstep(0.08, 0.4, s) * (1.0 - smoothstep(0.85, 1.0, s / v)) * min(1.0, 0.012 / t0); if (vA < 0.01) q.z = 10.0; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec2 vQ; varying float vA; void main() { float a = 1.0 - dot(vQ, vQ); if (a < 0.0) discard; gl_FragColor = vec4(vec3(1.1, 1.14, 1.18), 0.9 * sqrt(a) * vA);${FIN}` });
  const gotas = new THREE.Mesh(gg, mG); gotas.frustumCulled = false; gotas.renderOrder = 22; G.add(gotas);
  function chorro(t, tv, [a, b], cam, linea, fin = 0) {
    const vivo = t > a && t < b + TV; cha.visible = gotas.visible = vivo; if (!vivo) return; const c = cam.position;
    U.uT.value = tv; U.uA.value = a - fin; U.uB.value = b - fin; U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / (1920 * 0.75); { const L = linea(t); U.uN.value.copy(L.boq); U.uD.value.copy(L.D); }
    const Q = []; for (let i = 0; i <= NS; i++) { const s = Math.pow(i / NS, 1.15) * TV, L = linea(t - s), p = L.boq.clone().addScaledVector(L.D, VEL * s); p.y -= 0.5 * GR * s * s; p.x += 0.5 * WI[0] * s * s; p.z += 0.5 * WI[2] * s * s; Q.push([p, s, t - s > a && t - s < b ? 1 : -1]); }
    for (let i = 0; i <= NS; i++) { const [p, s, on] = Q[i], d = Q[Math.min(NS, i + 1)][0].clone().sub(Q[Math.max(0, i - 1)][0]).normalize(), l = V().crossVectors(d, c.clone().sub(p)).normalize(), w = 0.021 + 0.085 * s + 0.15 * s * s + 0.016 * s * Math.sin((tv - s) * 21) + 0.012 * s * Math.sin((tv - s) * 47 + 1); for (const j of [0, 1]) { const o = (i * 2 + j) * 3, g = j ? 1 : -1; cp[o] = p.x + l.x * w * g; cp[o + 1] = p.y + l.y * w * g; cp[o + 2] = p.z + l.z * w * g; cu[o] = s; cu[o + 1] = g; cu[o + 2] = on; } }
    cinta.attributes.position.needsUpdate = cinta.attributes.aS.needsUpdate = true;
  }
  void mx; void cl; void sm; const TODO = [manga, RC[0], RC[1], LA]; return { G, set, chorro, manga: v => { for (const o of TODO) o.visible = v; return v; } };
}
