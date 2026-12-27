// LA COMPAÑERA: la que LO VE y corre a avisarle. TODO es función pura de t.
//   const A = await makeCompanera(THREE, R, { S, T, SIT, KEYS, … }) → { G, set(t, cam), ancla('amiga' | 'amigaCara', t) → [x, y, z] }
// Bombera de 1,68 m: casco amarillo, coleta castaña, botella amarilla y la máscara colgada del pecho. Cuerpo: compa_cuerpo.js + compa_traje.js · cara: compa_cara.js (compa_cara.json). Va en la ESCENA: en el vacío flota.
// Su reloj es cc(t) = S.edad(t) − E0: −0,2 en el fogonazo, 0 en el fotograma 0; hacia atrás al rebobinar y lento a cámara lenta. ACTO 1 (sale de cc): lo ve, le mira, señala, corre, le toca, ¡BUM!
// EL VACÍO (S.flota) y LA PREGUNTA (T, TB) van aparte. Encima, un hilo de vida con t para que nunca esté congelada.
import { cl, mx, sm, pr, kf, E0 } from './estado.js';
import { toma } from './camara.js';
import { makeCuerpo, on, gir } from './compa_cuerpo.js';
import { makeCara } from './compa_cara.js';

export async function makeCompanera(THREE, R, ctx) {
  const { S, T, SIT, KEYS } = ctx, TB = S.TB, { COMPA, HEROE, TUBO } = SIT, GR = Math.PI / 180, PI = Math.PI, TAU = 2 * PI;
  await R.cargarCuerpos(['mujer']);
  const C = makeCuerpo(THREE, R), { V, UP, n3 } = C, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
  const G = new THREE.Group(); G.name = 'companera'; const K = new THREE.Group(); K.name = 'compa_flota'; K.matrixAutoUpdate = false; G.add(K);
  const P = C.bombero({ parque: 2, cuerpo: 'mujer', era: true, semilla: 6, suciedad: 0.38, piel: 0xa8714f, cejas: 0x2a1a10, guantes: 0x8d7347, casco: 0xf6c012 }); K.add(P.G);
  const CARA = await makeCara(THREE, P, { tizne: 0.05, sudor: 0.35 });
  // el guante: dorso de tela, palma y yemas de cuero negro, puño de punto con su banda
  { const m = P.prendas.guantes, f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : '', w = P.rest['wrist.R'].h, d = P.rest['wrist.R'].t.clone().sub(w).normalize(), ax = V().crossVectors(d, UP).normalize(), n = V().crossVectors(ax, d).normalize(), v = q => `vec3(${Math.abs(q.x).toFixed(4)}, ${q.y.toFixed(4)}, ${q.z.toFixed(4)})`;
    m.onBeforeCompile = (s, r) => { f0.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = vec3(abs(position.x), position.yz); vGn = vec3(normal.x * sign(position.x), normal.yz);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn; float kCue = 0.0, kBan = 0.0;').replace('#include <roughnessmap_fragment>', `{ float c = dot(vGp - ${v(w)}, ${v(d)}), h = dot(normalize(vGn), ${v(n)}); kCue = smoothstep(0.42, 0.50, h) * smoothstep(0.016, 0.018, c); kBan = smoothstep(0.004, 0.005, c) * (1.0 - smoothstep(0.014, 0.015, c)); float cos1 = exp(-pow((h - 0.40) / 0.05, 2.0)) * smoothstep(0.016, 0.018, c);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.083, 0.082), kCue); diffuseColor.rgb *= 1.0 - 0.45 * cos1; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.05, 0.062), 1.0 - smoothstep(0.003, 0.004, c)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.52, 0.54), kBan); }\n#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, kCue); roughnessFactor = mix(roughnessFactor, 0.34, kBan);`); }; m.customProgramCacheKey = () => k0 + '|compa_guante'; m.needsUpdate = true; }
  P.G.traverse(o => { if (o.name === 'casco2') { o.rotation.x = -0.12; o.position.y += 0.008; } });

  // ---------------------------------------------------------------- LA COLETA: mechones que salen de debajo del casco, por la nuca, y cuelgan; se dobla en el sombreador (uSw: hacia dónde la lleva la inercia)
  const U = { uSw: { value: V(0, 0, 0) } }; {
    const p = [], n = [], c = [], h = [], ix = [], NS = 46, NV = 12, NU = 5, cen = v => V(-0.105 * sm(0.05, 0.75, v) - 0.012 * v, -0.004 + 0.014 * Math.sin(v * 5) * (1 - v) - 0.175 * v * v - 0.060 * v, -0.012 - 0.052 * Math.sin(Math.min(1, v * 1.6) * PI * 0.5) + 0.012 * v * v);
    for (let s = 0; s < NS; s++) { const a = s * 2.399, r = Math.sqrt((s + 0.5) / NS), h1 = SIT.h1(s + 3), h2 = SIT.h1(s + 77), L = 0.80 + 0.22 * h1, b0 = p.length / 3, tono = 0.62 + 0.75 * h2;
      for (let j = 0; j <= NV; j++) { const v = j / NV * L, an = 0.024 * (0.36 + 0.95 * sm(0, 0.28, v) * (1 - 0.72 * sm(0.45, 1.02, v))), o = cen(v), o2 = cen(v + 0.02), t = o2.sub(o).normalize(), x = V(1, 0, 0).addScaledVector(t, -t.x).normalize(), y = V().crossVectors(t, x), rr = 0.0047 * (1 - 0.8 * (j / NV) ** 3) * (0.8 + 0.4 * h1);
        o.addScaledVector(x, an * r * Math.cos(a + 0.5 * v) + 0.004 * Math.sin(v * 9 + s)).addScaledVector(y, an * 0.85 * r * Math.sin(a + 0.5 * v) + 0.003 * Math.sin(v * 7 + 2 * s));
        for (let i = 0; i < NU; i++) { const w = i / NU * TAU, q = x.clone().multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)), g = q.clone().lerp(x.clone().multiplyScalar(Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r), 0.55).normalize(); p.push(o.x + q.x * rr, o.y + q.y * rr, o.z + q.z * rr); n.push(g.x, g.y, g.z); const k = tono * (0.55 + 0.45 * r) * (0.8 + 0.5 * v); c.push(0.070 * k, 0.043 * k, 0.027 * k); h.push(v, s); } }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = b0 + j * NU + i, w = b0 + j * NU + (i + 1) % NU; ix.push(q, q + NU, w, w, q + NU, w + NU); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(h, 2)); g.setIndex(ix);
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(0.10, 0.07, 0.045), side: THREE.DoubleSide }), dob = s => { s.uniforms.uSw = U.uSw; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = uv.x * uv.x + 0.25 * uv.x; vec3 d = uSw * w * (0.85 + 0.3 * fract(uv.y * 0.37)); transformed.x += d.x; transformed.z += d.z; transformed.y += d.y; }'); };
    m.onBeforeCompile = dob; m.customProgramCacheKey = () => 'compa_coleta'; const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = dob; dm.customProgramCacheKey = () => 'compa_coleta_d';
    const q = new THREE.Mesh(g, m); q.customDepthMaterial = dm; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.name = 'coleta'; const hh = P.rest.head.h; P.pegar(q, 'head', V(0, P.info.top - 0.172 - hh.y, P.info.cz - 0.148 - hh.z));
    const gom = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0045, 8, 16), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.8 })); gom.position.set(0, 0.0, -0.022); gom.rotation.x = 0.35; q.add(gom); }

  // ---------------------------------------------------------------- medidas y sitios
  const kH = P.info.H / 1.79, yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.016, sg = s => (s === 'L' ? 1 : -1);
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), dB = d => d.applyAxisAngle(UP, -P.G.rotation.y);                    // mundo ↔ cuerpo (dB: una dirección; solo con K quieto)
  const pega = (t, t0, d, sube = 0.06) => (t < t0 ? 0 : Math.exp(-(t - t0) / d) * Math.sin(Math.min(1, (t - t0) / sube) * PI / 2));
  const tr = (t, a, b, da = 0.2, db = 0.3) => sm(a, a + da, t) * (1 - sm(b, b + db, t));
  const EXP = V(2040, 70, 0), HIM = V(HEROE.x - 0.02, 1.62, HEROE.z), HOMBRO = V(0.010, 1.492, -0.325), CAMPO = V(700, -20, 60), camP = t => V(...toma(KEYS, t).p);
  const Y0 = COMPA.yaw * GR, Y1 = 226 * GR, YR = 270 * GR, Y2 = 216 * GR;                                                                                      // mirando a la llanura · vuelta hacia él (por su izquierda) · corriendo hacia −X · a su lado, por encima de la tubería
  const LL = COMPA.llega, base = (x, z, yaw) => ({ x, z, yaw }), B0 = base(COMPA.x, COMPA.z, Y0), dos = (b, la, za, ga, lb, zb, gb) => ({ L: C.pie(b, la, za, ga), R: C.pie(b, lb, zb, gb) });
  const F0 = dos(B0, 0.15, 0.10, 0.30, -0.13, -0.04, -0.22), FA = { L: F0.L, R: C.pie(B0, -0.17, -0.26, -0.50) };                                                 // de pie, el peso en la derecha · medio paso atrás
  const B1 = base(4.86, 0.43, Y1), F1a = dos(base(4.86, 0.45, Y0 + 70 * GR), 0.13, 0.06, 0.2, -0.15, -0.02, -0.2), F1 = dos(B1, 0.14, 0.10, 0.22, -0.16, -0.06, -0.30);
  // la carrera
  const cR = 3.45, cF = 5.38, KM = C.camino([[cR, 4.80, 0.50], [cR + 0.26, 4.42, 0.52], [cR + 1.46, 0.98, 0.51], [cF, LL.x, LL.z]], P.info.H, { paso: 0.98, rumbo0: -PI / 2 }), M0 = C.marcha(P, KM, cR), M9 = C.marcha(P, KM, cF);
  const BL = base(LL.x, LL.z, Y2), FL = dos(BL, 0.17, 0.02, 0.30, -0.15, 0.06, -0.12), ZB = 0.74, YB = 256 * GR, FB = dos(base(LL.x + 0.10, ZB, YB), 0.21, 0.02, 0.38, -0.20, -0.06, -0.35), FC = dos(base(LL.x + 0.08, ZB - 0.06, 165 * GR), 0.19, 0.04, 0.25, -0.18, -0.06, -0.35);
  const sigue = (t, s, f0, L, h = 0.07) => { let a = f0[s]; for (const [t0, d, f, q] of L) { if (q !== s) continue; const k = pr(t, t0, d); if (k <= 0) break; if (k < 1) return C.paso(a, f[s], k, h, 0); a = f[s]; } return a; };
  const PASOS1 = [[0.10, 0.24, FA, 'R'], [0.90, 0.22, F1a, 'R'], [0.98, 0.24, F1a, 'L'], [1.18, 0.22, F1, 'R'], [1.30, 0.24, F1, 'L'], [3.14, 0.18, M0.pies, 'L'], [3.27, 0.18, M0.pies, 'R']];
  const YAW1 = [[0.88, Y0], [1.55, Y1], [3.10, Y1], [3.45, YR]];

  // ---------------------------------------------------------------- brazos
  const correr = (F, fr = 0) => (P, S0) => { const g = sg(S0), sw = g * Math.cos(TAU * F), al = 1.02 * sw * (1 - 0.6 * fr) - 0.12, be = al + 1.42 + 0.35 * Math.max(0, sw), d = n3(-0.16 * g + 0.10 * g * Math.max(0, -sw), -Math.cos(be), Math.sin(be)); P.girar(`clavicle.${S0}`, 0, -0.10 * sw * g, 0.05 * g); P.apuntar(C.UA(S0), n3(0.36 * g, -Math.cos(al), Math.sin(al))); P.apuntar(C.LA(S0), d); P._mano(S0, d, V(-g, -0.1, 0.1)); P.puño(S0, 0.62); };
  const suelto = (t, e = 1) => (P, s) => { C.cuelga(0.06 + 0.05 * on(t, 5 + sg(s), 0.23) * e, 0.22, 0.34)(P, s); };
  // la palma encima de la tubería, los dedos cruzándola (px: a qué x del mundo)
  const enTubo = (px, t, cierra = 0.34) => (P, s) => { const g = sg(s), q = aB(V(px, 1.158 + 0.004 * S.vibra(t), 0.062)); P.ik(s, q, V(0.55 * g, -1, -0.45)); P._mano(s, dB(V(0.10, -0.12, -1)), dB(V(0, -1, 0.10))); P.puño(s, cierra); };
  // las manos al casco: palmas a los lados, codos fuera
  const alCasco = (t, sube = 0, ab = 1) => (P, s) => {
    const e = sg(s), q = P._qCuerpo('head'), h = P._local('head'), v = 0.006 * on(S.reloj(t), 3 + e, 0.9); P.girar(`clavicle.${s}`, 0, 0.03 * e, 0.30 * e);
    P.ik(s, h.clone().add(V((0.150 + v) * e, 0.078 + sube, 0.045).applyQuaternion(q)), V(0.85 * e, -0.30, 0.75 * ab)); P._mano(s, V(-0.58 * e, 0.76, -0.16).applyQuaternion(q), V(-0.80 * e, -0.58, -0.05).applyQuaternion(q)); P.puño(s, 0.20);
  };
  const tapa = (P, s) => { const e = sg(s), q = P._qCuerpo('head'), h = P._local('head'); P.girar(`clavicle.${s}`, 0, -0.10 * e, 0.42 * e); P.ik(s, h.clone().add(V(0.105 * e, 0.165, 0.085).applyQuaternion(q)), V(0.8 * e, -0.15, 1)); P._mano(s, V(-0.70 * e, 0.42, -0.60).applyQuaternion(q), V(-0.35 * e, -0.95, -0.2).applyQuaternion(q)); P.puño(s, 0.32); };     // se tapa la cabeza
  const senala = (dir, t, k = 1) => (P, s) => { const g = sg(s), d = dB(dir.clone()).normalize(); P.girar(`clavicle.${s}`, 0, -0.10 * g, 0.16 * g); P.apuntar(C.UA(s), d.clone().add(V(0, -0.10 - 0.25 * (1 - k), 0)).normalize()); P.apuntar(C.LA(s), d.clone().add(V(0, 0.10 + 0.5 * (1 - k), 0.10 * (1 - k))).normalize()); P._mano(s, d, V(0, -1, 0.2)); P.puño(s, 0.92, true); };
  // «¡pero míralo!»: la palma abierta hacia él
  const ofrece = (p, t) => (P, s) => { const g = sg(s), d = aB(p).sub(P._local(`upperarm01.${s}`)).normalize(); P.apuntar(C.UA(s), d.clone().add(V(0.30 * g, -0.95, 0)).normalize()); P.apuntar(C.LA(s), d.clone().add(V(0.10 * g, 0.12, 0)).normalize()); P._mano(s, d.clone().add(V(0.25 * g, 0.1, 0)), V(0.15 * g, 1, 0.25)); P.puño(s, 0.12); };
  // el pulgar por encima del hombro: «¡ahí detrás!»
  const atras = k => (P, s) => { const g = sg(s), q = P._qCuerpo('spine01'); P.girar(`clavicle.${s}`, 0, 0.12 * g, 0.22 * g); P.ik(s, P._local(`upperarm01.${s}`).add(V((0.17 + 0.03 * k) * g, 0.13 + 0.02 * k, 0.02 - 0.09 * k).applyQuaternion(q)), V(0.9 * g, -0.7, 0.5)); P._mano(s, V(0.35 * g, 0.55, -0.75).applyQuaternion(q), V(-0.8 * g, 0.2, -0.3).applyQuaternion(q)); P.puño(s, 0.9, true); };
  // le toca el hombro (a: 0 al lado … 1 la mano encima)
  const alHombro = a => (P, s) => { const g = sg(s), W = V(HOMBRO.x + 0.10, HOMBRO.y + 0.065 + 0.075 * (1 - a), HOMBRO.z + 0.105 + 0.045 * (1 - a)); P.girar(`clavicle.${s}`, 0, -0.34 * g, 0.10 * g); P.ik(s, aB(W), V(1.0 * g, -0.55, -0.2)); P._mano(s, dB(V(-0.62, -0.25 - 0.10 * a, -0.95)), dB(V(-0.05, -1, 0.25))); P.puño(s, 0.22); };
  const equilibra = (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.16 * e); P.apuntar(C.UA(s), n3(0.80 * e, -0.62, 0.34)); P.apuntar(C.LA(s), n3(0.62 * e, -0.10, 0.80)); P._mano(s, V(0.55 * e, 0.06, 0.8), V(-0.1 * e, -1, 0.1)); P.puño(s, 0.16); };
  const cadera = (P, s) => { const e = sg(s), q = P._qCuerpo('spine05'), c = P._local('spine05'); P.ik(s, c.add(V(0.225 * e, 0.075, -0.02).applyQuaternion(q)), V(1 * e, 0.1, -0.6)); P._mano(s, V(-0.25 * e, -0.75, 0.55).applyQuaternion(q), V(-1 * e, -0.1, -0.1).applyQuaternion(q)); P.puño(s, 0.45); };
  // se coloca la coleta: la mano por detrás de la nuca
  const coletaM = (t, u) => (P, s) => { const e = sg(s), q = P._qCuerpo('head'), h = P._local('head'); P.girar(`clavicle.${s}`, 0, 0.10 * e, 0.36 * e); P.ik(s, h.clone().add(V((0.085 + 0.012 * Math.sin(u * 14)) * e, -0.01 - 0.06 * sm(0.45, 0.85, u) + 0.006 * Math.sin(u * 17), -0.150).applyQuaternion(q)), V(1 * e, 0.35, 0.05)); P._mano(s, V(-0.85 * e, 0.10 - 0.5 * sm(0.4, 0.85, u), -0.25).applyQuaternion(q), V(-0.2 * e, -0.2, 1).applyQuaternion(q)); P.puño(s, 0.35 + 0.35 * tr(u, 0.2, 0.75, 0.1, 0.15)); };
  // cuenta con los dedos: la izquierda, a la altura del pecho, va sacando dedos; el índice de la derecha los toca
  const cuentaN = t => (t < 0 ? 0 : t);
  const cuenta = n => (P, s) => { const e = sg(s), q = P._qCuerpo('spine01'), c = P._local('spine01').add(V(0.10, 0.165, 0.325).applyQuaternion(q));
    if (s === 'L') { P.ik('L', c.clone().add(V(0.06, -0.09, -0.02).applyQuaternion(q)), V(0.8, -1, -0.2)); P._mano('L', V(-0.15, 1, 0.30).applyQuaternion(q), V(-0.35, 0.15, -1).applyQuaternion(q)); P.puño('L', 0.95); [2, 3, 4].forEach((f, i) => { const k = 1 - sm(i, i + 0.5, n); for (let j = 1; j <= 3; j++) P.bone[`finger${f}-${j}.L`].quaternion.slerp(C.ID, 1 - k); }); }
    else { const f = n % 1, toc = Math.exp(-(((f - 0.28) / 0.16) ** 2)); P.ik('R', c.clone().add(V(-0.155 + 0.035 * toc, 0.055, 0.03).applyQuaternion(q)), V(-0.9, -0.9, -0.1)); P._mano('R', V(0.95, 0.25, 0.05).applyQuaternion(q), V(0, -1, -0.3).applyQuaternion(q)); P.puño('R', 0.85, true); } };
  const encoge = k => (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.42 * k * e); P.apuntar(C.UA(s), n3(0.34 * e, -1, 0.20)); P.apuntar(C.LA(s), n3(0.62 * e, 0.16 + 0.25 * k, 0.70)); P._mano(s, V(0.85 * e, 0.10, 0.5), V(0.1 * e, 1, 0.15)); P.puño(s, 0.12); };
  const flotar = w => (P, s) => { const e = sg(s), a = Math.sin(w * 2.1 + (e > 0 ? 0.5 : 2.2)), b = Math.sin(w * 1.5 + (e > 0 ? 2.1 : 0.3)), k = Math.exp(-w / 0.5) * Math.sin(w * 16 + e); P.girar(`clavicle.${s}`, 0, 0, 0.15 * e); P.apuntar(C.UA(s), n3(0.95 * e, -0.25 + 0.35 * a + 0.4 * k, 0.35 + 0.2 * b)); P.apuntar(C.LA(s), n3(0.70 * e, 0.15 + 0.35 * a + 0.4 * k, 0.75 + 0.2 * b)); P._mano(s, V(0.6 * e, 0.2 + 0.3 * b, 0.7), V(-0.1 * e, -1, 0.25)); P.puño(s, 0.2 + 0.1 * a); };
  const bocina = g => (P, s) => { const e = sg(s), q = P._qCuerpo('head'), h = P._local('head').add(CARA.boca.clone().applyQuaternion(q)); P.girar(`clavicle.${s}`, 0, -0.10 * e, 0.10 * e); P.ik(s, h.clone().add(V((e > 0 ? 0.168 : 0.146) * e, e > 0 ? -0.150 : -0.112, -0.005 + 0.012 * g).applyQuaternion(q)), V(0.80 * e, -1, 0.10)); P._mano(s, V(-0.14 * e, 0.66, 0.74).applyQuaternion(q), V(-0.95 * e, -0.05, -0.15).applyQuaternion(q)); P.puño(s, 0.24); };
  const conMascara = b => (P, s) => { const q = P._qCuerpo('head'), h = P._local('head'); P.ik(s, h.clone().add(V(-0.080, -0.055 - 0.27 * b, 0.200 + 0.05 * b).applyQuaternion(q)), V(-1, -0.7, 0.1)); P._mano(s, V(0.55, 0.62, 0.25).applyQuaternion(q), V(0.5, 0.1, -1).applyQuaternion(q)); P.puño(s, 0.42); };

  // ================================================================ ACTO 1: la postura en el segundo c del cuento (c = −0,2: tranquila, aún no ha pasado nada). r: el reloj de la vida
  const EMO = {};                                                                                                                                              // lo que siente la cara: lo rellena cada acto
  const BUM = TB.bum, TOCA = TB.bum - 0.55;
  function acto1(c, t, r) {
    const calma = 1 - sm(-0.17, -0.04, c), u = c - BUM, en = u < 0 ? 0 : 1, vida = 0.35 + 0.65 * calma, resp = Math.sin(r * TAU * (0.27 + 0)) * 1, jad = tr(c, 3.4, 8, 0.4, 1) * Math.sin(t * TAU * 1.1);
    // los tiempos del susto de ver: a encoge (−0,14…), b se yergue y retrocede
    const enc = kf(c, [[-0.17, 0], [-0.05, 1], [0.10, 0.75], [0.45, 0]]), pasmo = tr(c, 0.05, 0.95, 0.3, 0.35), niega = tr(c, 0.55, 0.92, 0.12, 0.1) * Math.sin((c - 0.55) * 15);
    const gira = sm(0.88, 1.5, c), sen = tr(c, 1.78, 3.10, 0.24, 0.24), insis = Math.exp(-(((c - 2.30) / 0.09) ** 2)) + Math.exp(-(((c - 2.60) / 0.09) ** 2)) + Math.exp(-(((c - 2.90) / 0.09) ** 2)), alli = tr(c, 1.72, 2.12, 0.16, 0.22), rec = tr(c, 3.12, 3.46, 0.16, 0.2);
    // ---- la carrera sale de C.marcha
    if (c >= cR && c < cF) { const q = C.marcha(P, KM, c), e = q.est, fr = tr(c, cF - 0.42, cF - 0.15, 0.17, 0.15), ar = sm(TOCA - 0.24, TOCA - 0.06, c), v = e.kr, ini = 1 - sm(cR + 0.02, cR + 0.42, c), kb = Math.max(ini, v);
      for (const s of ['L', 'R']) { const p = q.pies[s]; if (p.alza > 0.01) { p.alza *= 1 + 0.35 * v; p.holg = (p.holg || 0) + 0.05 * v; } }
      q.pel = [q.pel[0] + 0.10 * v + 0.20 * ini - 0.14 * fr, q.pel[1], q.pel[2]]; q.tro = [q.tro[0] + 0.12 * v + 0.26 * ini - 0.18 * fr, q.tro[1] * (1 - ar), q.tro[2]]; q.cab = [-0.06 * v - 0.10 * ini, 0, 0]; q.y -= 0.075 * fr + 0.085 * ini; q.x += 0.02 * fr;
      q.mira = [[-9, HIM, 0.1]]; q.yaw = gir(q.yaw, mx(YR, Y2, 0.45), sm(cF - 0.30, cF, c)); 
      q.R = [...q.R, [kb, correr(e.F, fr)], [ar, alHombro(-1.6 * (1 - sm(TOCA - 0.16, TOCA, c)))]]; q.L = [...q.L, [kb, correr(e.F, fr)], [sm(cF - 0.25, cF + 0.05, c), atras(0)]]; return q; }
    // ---- a su lado: le toca el hombro; ¡BUM!; se agacha; se agarra; mira atrás
    if (c >= cF) { const kY = sm(cF, cF + 0.25, c), toq = Math.max(Math.exp(-(((c - TOCA - 0.03) / 0.055) ** 2)), Math.exp(-(((c - TOCA - 0.30) / 0.06) ** 2)), 0.55 * sm(TOCA + 0.25, TOCA + 0.42, c)), se = Math.exp(-(((c - TOCA - 0.16) / 0.08) ** 2)) + Math.exp(-(((c - TOCA - 0.42) / 0.08) ** 2));
      const ag = en * kf(u, [[0, 0], [0.055, 0.09], [0.15, 0.26], [0.25, 0.31], [0.55, 0.22], [1.0, 0.12], [2.2, 0.05]]), hom = en * kf(u, [[0, 0], [0.05, 1], [0.6, 0.7], [1.6, 0.2]]), cub = en * sm(0.02, 0.13, u) * (1 - sm(0.42, 0.62, u)), cubL = en * sm(0.02, 0.13, u) * (1 - sm(0.70, 0.95, u)), aso = en * sm(0.50, 0.85, u), tem = en * Math.exp(-u / 0.25) * Math.sin(u * 60) * 0.02;
      const alc = 1 - sm(0, 0.05, en * u), inc = sm(cF - 0.01, cF + 0.19, c) * alc, yaw = u < 0 ? mx(mx(YR, Y2, 0.45), Y2, kY) : kf(u, [[0.03, Y2], [0.20, YB], [0.5, YB], [1.0, 172 * GR]]);
      const pi = {}; for (const s of ['L', 'R']) pi[s] = sigue(c, s, M9.pies, [[cF - 0.01, 0.17, FL, 'R'], [cF + 0.10, 0.18, FL, 'L'], [BUM + 0.04, 0.13, FB, 'R'], [BUM + 0.07, 0.15, FB, 'L'], [BUM + 0.55, 0.22, FC, 'R'], [BUM + 0.72, 0.22, FC, 'L']], 0.05);
      const bk1 = en * sm(0.01, 0.17, u), bx = mx(LL.x, LL.x + 0.10, bk1), bz = mx(LL.z, ZB - 0.05 * sm(0.55, 1, u), bk1) - 0.055 * inc, pasm = en * sm(0.9, 1.5, u);
      const q = { x: bx, z: bz, yaw, y: yCad - 0.012 - 0.03 * inc - ag - 0.004 * (0.5 + 0.5 * jad), pel: [0.17 * inc + 0.75 * ag, 0, 0.03 * inc], tro: [0.30 * inc + 1.55 * ag + tem + 0.02 * jad - 0.10 * pasm, 0.34 * inc - 0.35 * aso, -0.05 * inc], cab: [en * kf(u, [[0, 0], [0.05, -0.12], [0.14, 0.42], [0.42, 0.40], [0.85, 0]]) - 0.10 * pasm, 0.05 * se * alc, 0.06 * inc], pies: pi,
        mira: [[-9, HIM, 0.1], [TOCA + 0.12, V(HIM.x, HIM.y - 0.02, HIM.z), 0.2], [BUM + 0.03, V(LL.x - 0.5, 0.35, LL.z - 0.45), 0.10], [BUM + 0.52, EXP, 0.32]] };
      const cae = 1 - sm(BUM + 1.5, BUM + 2.2, c); q.R = [[1, suelto(r)], [1 - sm(0.03, 0.10, en * u), alHombro(toq)], [cub, tapa], [en * sm(0.42, 0.62, u) , enTubo(LL.x + 0.16, t, 0.62)]]; q.L = [[1, suelto(r)], [1 - sm(0.03, 0.12, en * u), atras(se)], [cubL, tapa], [en * sm(1.15, 1.6, u) * (0.4 + 0.6 * cae), alCasco(t, 0.02)]];
      EMO.hom = hom; return q; }
    // ---- en el borde
    const lat = 0.030 * calma + 0.008 * on(r, 9, 0.11) * vida, yaw = kf(c, YAW1.map(q => q)), ca = Math.cos(yaw), sa = Math.sin(yaw), kb = sm(0.12, 0.42, c), kc = sm(0.95, 1.5, c), kr = sm(3.16, cR, c);
    let x = mx(mx(mx(COMPA.x, COMPA.x - 0.10, kb), B1.x, kc), 4.80, kr), z = mx(mx(mx(COMPA.z - 0.02 * sm(-0.2, 0, c), COMPA.z, kb), B1.z, kc), 0.50, kr); x -= ca * lat; z += sa * lat;
    const pi = {}; for (const s of ['L', 'R']) { pi[s] = sigue(c, s, F0, PASOS1, 0.035); if (c > 0.88 && c < 1.6) pi[s] = { ...pi[s], th: pi[s].th * 0.45 }; } if (calma > 0) pi.L = { ...pi.L, ab: 0.06 * calma };
    const kk = sm(0.0, 0.3, c), mar = kr, m0 = M0;
    const q = { x, z, yaw, y: mx(yCad - 0.012 - 0.020 * enc - 0.020 * kk - 0.03 * rec + 0.003 * resp, m0.y - 0.085, mar), pel: [0.02 - 0.05 * pasmo + 0.16 * rec * (1 - kr) + 0.20 * kr, 0.04 * calma, 0.060 * calma + 0.012 * on(r, 2, 0.13) * vida], tro: [0.03 + 0.012 * resp + 0.20 * enc - 0.13 * pasmo * (1 - gira) + 0.10 * sen + 0.05 * insis * sen + 0.22 * rec * (1 - kr) + 0.26 * kr, -0.05 * calma + 0.42 * tr(c, 0.90, 1.35, 0.25, 0.4) + 0.13 * pasmo * (1 - gira) - 0.40 * alli - 0.12 * sen + 0.02 * on(r, 5, 0.17) * vida, -0.075 * calma + 0.05 * sen + 0.02 * on(r, 6, 0.2) * vida],
      cab: [0.02 + 0.10 * enc - 0.10 * pasmo * (1 - gira) - 0.02 * resp - 0.05 * insis * sen, 0.10 * niega + 0.03 * on(r, 7, 0.19) * vida, 0.05 * calma + 0.03 * on(r, 4, 0.33) + 0.07 * tr(c, 2.35, 2.9, 0.15, 0.2)], pies: pi,
      mira: [[-9, CAMPO, 0.1], [-0.16, EXP, 0.16], [0.90, HIM, 0.42], [1.80, V(34, 5, -34), 0.28], [2.16, HIM, 0.28]] };
    const casco = sm(-0.19, 0.09, c), bajaL = sm(1.22, 1.62, c), bajaR = sm(1.45, 1.80, c), dir = V(0.46, 0.36 + 0.06 * insis, -0.88), un = t => 0.8 * on(t, 8, 0.4);
    q.L = [[1, suelto(r)], [1 - sm(-0.16, -0.06, c), enTubo(COMPA.x + 0.06, t)], [casco * (1 - bajaL), alCasco(t)], [tr(c, 2.05, 3.10, 0.26, 0.24), ofrece(HIM, t)], [kr, correr(0)]];
    q.R = [[1, suelto(r)], [calma, cadera], [casco * (1 - bajaR), alCasco(t, 0.012)], [sen, senala(dir, t, 1 - 0.45 * insis)], [kr, correr(0)]];
    // tranquila, al final del vídeo: se coloca la coleta
    const kcol = t > TB.casa - 1 ? pr(t, T.mandaselo + 1.05, 1.25) : 0; if (kcol > 0 && kcol < 1 && calma > 0.5) q.R.push([tr(kcol, 0.02, 0.80, 0.24, 0.20), coletaM(t, kcol)]);
    return q;
  }

  // ================================================================ LA PREGUNTA (de TB.golpe a las letras): a su lado, la tubería entre los dos
  const g0 = TB.golpe, b5 = TB.bum5, ZP = 0.60, YP = 236 * GR, YH = 128 * GR, YD = 250 * GR, tM = b5 + 0.30, tV = T.distancia - 0.10, tC = T.a8 - 0.62, dC = 0.46, tE = T.c8 + 0.02;
  const PP = base(LL.x, ZP, YP), GC = dos(PP, 0.20, 0.06, 0.32, -0.20, -0.04, -0.34), GP = dos(PP, 0.15, 0.10, 0.26, -0.14, -0.02, -0.26), GM = dos(base(LL.x + 0.02, ZP + 0.05, 180 * GR), 0.15, 0.05, 0.2, -0.15, 0.0, -0.2), GH = dos(base(LL.x + 0.02, ZP + 0.06, YH), 0.15, 0.08, 0.24, -0.14, -0.04, -0.28), GD = dos(base(LL.x, ZP + 0.02, YD), 0.16, 0.02, 0.30, -0.14, 0.09, -0.22);
  const PASOS5 = [[g0 + 0.36, 0.18, GP, 'L'], [g0 + 0.50, 0.18, GP, 'R'], [tM, 0.20, GM, 'R'], [tM + 0.12, 0.20, GM, 'L'], [tM + 0.30, 0.20, GH, 'R'], [tM + 0.42, 0.20, GH, 'L'], [tV, 0.22, GM, 'L'], [tV + 0.14, 0.22, GM, 'R'], [tV + 0.34, 0.22, GD, 'L'], [tV + 0.48, 0.22, GD, 'R']];
  function acto5(t, r) {
    const ug = t - g0, u = t - b5, en = u < 0 ? 0 : 1, resp = Math.sin(r * TAU * 0.33), ag = kf(ug, [[0, 0.03], [0.09, 0.22], [0.32, 0.08], [0.62, 0]]) + en * kf(u, [[0, 0], [0.06, 0.06], [0.16, 0.12], [0.5, 0.02], [0.9, 0]]), su = en * kf(u, [[0, 0], [0.05, 1], [0.4, 0.7], [1.0, 0]]);
    const yaw = t < tV ? kf(t, [[tM, YP], [tM + 0.62, YH]]) : kf(t, [[tV, YH], [tV + 0.72, YD]]), hongo = tr(t, tM, tV, 0.4, 0.35), n = (t - tC) / dC, ct = tr(t, tC - 0.30, tE - 0.22, 0.30, 0.26), nod = Math.max(0, Math.sin(cl(n, 0, 3) * TAU - 0.6)) * ct, enc = tr(t, tE, T.marca + 0.1, 0.22, 0.4), enc2 = enc * (0.80 + 0.20 * Math.sin((t - tE) * 5)), dron = tr(t, T.comenta - 0.05, T.marca + 0.4, 0.2, 0.3);
    const pi = {}; for (const s of ['L', 'R']) pi[s] = sigue(t, s, GC, PASOS5, 0.055);
    const con = tr(t, tV + 0.9, 99, 0.4) , lat = 0.028 * con * Math.cos(t * 1.1);
    const q = { x: LL.x + 0.02 * hongo - Math.cos(yaw) * lat, z: ZP + 0.05 * hongo + Math.sin(yaw) * lat, yaw, y: yCad - 0.014 - ag + 0.003 * resp, pel: [0.02 + 0.85 * ag, 0, 0.05 * con * Math.cos(t * 1.1)], tro: [0.03 + 1.2 * ag + 0.10 * su + 0.015 * resp - 0.10 * hongo - 0.04 * ct + 0.03 * enc, -0.15 * hongo + 0.02 * on(r, 5, 0.3), -0.05 * con * Math.cos(t * 1.1) + 0.05 * enc],
      cab: [0.03 + 0.25 * su - 0.08 * hongo + 0.07 * nod - 0.04 * ct, 0.06 * on(t, 7, 0.4), 0.05 * con * Math.sin(t * 1.3) - 0.14 * enc * (1 - 0.5 * dron) + 0.05 * hongo], pies: pi,
      mira: [[0, camP(t), 0.1], [g0 + 0.10, V(LL.x - 0.6, 0.2, ZP), 0.1], [g0 + 0.42, HIM, 0.25], [b5 + 0.26, EXP, 0.35], [T.segundos8 + 0.10, HIM, 0.30], [T.segundos8 + 0.55, EXP, 0.28], [tV + 0.05, HIM, 0.45], [tC - 0.10, camP(t), 0.32], [tC + 1.95 * dC, HIM, 0.28], [tE - 0.02, HIM, 0.30], [T.comenta - 0.12, camP(t), 0.30]] };
    const eq = 1 - sm(0.28, 0.62, ug), mc = en * tr(u, 0.02, tV - b5, 0.14, 0.4), L = [[1, suelto(t)], [eq, equilibra]], R = [[1, suelto(t)], [1 - sm(0.34, 0.74, ug), enTubo(0.40, t)]];
    L.push([en * tr(u, 0.02, 0.42, 0.10, 0.3), equilibra], [en * sm(0.50, 0.85, u) * (1 - sm(tV - 0.05, tV + 0.35, t)), alCasco(t, 0.01)], [ct, cuenta(n)], [enc, encoge(enc2)]);
    R.push([en * tr(u, 0.02, 0.42, 0.10, 0.3), enTubo(0.40, t)], [en * sm(0.85, 1.2, u) * (1 - sm(tV + 0.1, tV + 0.45, t)), cadera], [ct, cuenta(n)], [enc, encoge(enc2)]);
    q.L = L; q.R = R; Object.assign(EMO, { su, hongo, ct, enc, dron, nod }); return q;
  }

  // ================================================================ la postura del instante t
  const cuentoDe = t => { if (t > TB.golpe && t < T.end - E0) return -E0; const e = S.edad(t); return e < 0 ? -E0 : Math.max(-E0, e - E0); };
  const enVacio = t => t > TB.cae && t < TB.golpe, preg = t => t >= TB.golpe && t < T.marca + 2.2;
  const Mc = new M4().compose(V(COMPA.x, 0, COMPA.z), new Q4().setFromAxisAngle(UP, Y0), V(1, 1, 1)), Mci = Mc.clone().invert(), e1 = new THREE.Euler();
  const EST = { casco: V(), cara: V(), ojos: V(), t: 0 }; let ultimo = null;
  function pose(t) {
    if (ultimo === t) return EST; ultimo = t; for (const k in EMO) delete EMO[k]; const r = S.reloj(t), c = cuentoDe(t); let q, masc = 0; EMO.c = c; K.matrix.identity();
    if (preg(t)) q = acto5(t, r); else q = acto1(c, t, r);
    if (enVacio(t)) { const w = t - TB.cae, f = sm(0.02, 0.45, w), vu = TB.vuelve, fin = sm(vu - 0.10, TB.golpe - 0.05, t), dur = vu - TB.cae, a = Math.sin(w * 3.4), b = Math.sin(w * 3.4 + 2.2);
      // flotando: el cuerpo entero (K) deriva y da vueltas lentas; la postura se escribe como si siguiera en el borde
      const deriva = V(mx(COMPA.x, 3.6, sm(0, dur, w)), 0.50 * sm(0, 0.9, w) + 0.05 * Math.sin(w * 1.6), kf(w, [[0, COMPA.z], [0.75, 1.24], [2.2, 0.98]])), qa = new Q4().setFromEuler(e1.set(0.30 * Math.sin(w * 1.25 + 0.2) * f, Y0 + mx(0, 180 * GR, sm(0.05, 1.55, w)) + 0.16 * Math.sin(w * 1.1) * f, f * (0.42 * Math.sin(w * 1.05 - 0.35)), 'YXZ'));
      const des = V(LL.x, 0, ZP), qf = new Q4().setFromAxisAngle(UP, YP); deriva.lerp(des, fin); qa.slerp(qf, fin); const cen = V(0, 0.98, 0);
      K.matrix.compose(deriva.add(cen), qa, V(1, 1, 1)).multiply(new M4().makeTranslation(0, -0.98, 0)).multiply(Mci); K.matrixWorldNeedsUpdate = true; G.updateMatrixWorld(true);
      const boc = tr(t, T.no7 - 0.55, vu - 0.12, 0.28, 0.25), gri = Math.max(tr(t, T.no7 - 0.22, T.no7 + 0.28, 0.09, 0.12), tr(t, T.transmite - 0.02, T.transmite + 0.38, 0.09, 0.12), tr(t, T.transmite + 0.56, vu - 0.12, 0.09, 0.12)), pat = tr(t, T.no7 - 0.1, vu, 0.3, 0.2), fr = 1 + 1.2 * pat;
      masc = sm(0.12, 0.42, w) * (1 - sm(vu + 0.10, TB.golpe - 0.04, t)); EMO.gri = gri; EMO.boc = boc; EMO.w = w; EMO.f = f * (1 - fin);
      const X0 = q, p2 = Math.sin(w * 3.1 * fr), mezP = (p, d, k) => ({ ...p, x: mx(p.x, d.x, k), z: mx(p.z, d.z, k), y: mx(p.y ?? 0, d.y ?? 0, k), yaw: gir(p.yaw, d.yaw, k), th: mx(p.th, d.th, k), alza: mx(p.alza || 0, 0, k), ab: mx(p.ab || 0, d.ab || 0, k), holg: 0 }), fd = f * (1 - fin);
      const pL = { ...C.pie(B0, 0.17, 0.10 + 0.26 * p2 * (0.35 + 0.65 * pat), 0.25), y: 0.20 + 0.10 * Math.max(0, p2), th: -0.55, ab: 0.12 }, pR = { ...C.pie(B0, -0.17, -0.16 - 0.26 * p2 * (0.35 + 0.65 * pat), -0.25), y: 0.26 + 0.12 * Math.max(0, -p2), th: -0.80, ab: 0.12 };
      const GCl = dos(B0, 0.20, 0.06, 0.32, -0.20, -0.04, -0.34), q2 = { L: mezP(mezP(q.pies.L, pL, f), GCl.L, fin), R: mezP(mezP(q.pies.R, pR, f), GCl.R, fin) };
      q = { x: mx(X0.x, COMPA.x, f), z: mx(X0.z, COMPA.z, f), yaw: Y0, y: mx(X0.y, yCad - 0.03, f), pel: X0.pel.map((v, i) => mx(v, [0.10, 0.10 * a, 0][i], fd)), tro: X0.tro.map((v, i) => mx(v, [0.14 + 0.12 * gri + 0.05 * b, 0.14 * Math.sin(w * 1.3) * (1 - boc), 0.10 * Math.sin(w * 1.7) * (1 - 0.6 * boc)][i], fd)), cab: X0.cab.map((v, i) => mx(v, [-0.16 - 0.08 * gri, 0.25 * Math.sin(w * 1.5) * (1 - boc), 0.10 * Math.sin(w * 1.2)][i], fd)), mira: [[-9, EXP, 0.1]], pies: q2,
        L: [...X0.L, [f, flotar(w)], [boc, bocina(gri)], [fin, equilibra]], R: [...X0.R, [f, flotar(w)], [tr(w, 0.04, 0.46, 0.10, 0.2), conMascara(1 - masc)], [boc, bocina(gri)], [fin, equilibra]] };
      if (f > 0.5) { q.mira = null; const h = V(COMPA.x, 1.5, COMPA.z); q.mira = [[-9, K.localToWorld(h.clone().add(V(Math.sin(Y0) * 5, 0.2, 0))), 0.1], [TB.cae + 1.0, V(-2.2, 2.15, 0.25), 0.5]]; q.mira = q.mira.map(m => [m[0], m[1], m[2]]); } }
    if (!enVacio(t)) { K.matrixWorldNeedsUpdate = true; G.updateMatrixWorld(true); }
    C.pon(P, q, enVacio(t) || preg(t) ? t : c); P.mascara(masc);
    const Qh = P._qCuerpo('head'), hd = P._local('head'); EST.casco.copy(deB(hd.clone().add(V(0, 0.27, 0.0).applyQuaternion(Qh)))); EST.cara.copy(deB(hd.clone().add(CARA.boca.clone().applyQuaternion(Qh)))); EST.ojos.copy(deB(hd.clone().add(CARA.ojos.clone().applyQuaternion(Qh)))); EST.t = t;
    const gv = V(0, -1, 0).applyQuaternion(P.mesh.getWorldQuaternion(new Q4()).multiply(Qh).invert()), kg = enVacio(t) ? 1 - sm(0.02, 0.35, t - TB.cae) : 1; coleta(t, c); { const o = U.uSw.value; o.y += 0.9 * (o.x * o.x + o.z * o.z) / 0.2; o.addScaledVector(gv.sub(V(0, -1, 0)), 0.20 * kg); o.z = Math.min(o.z, 0.02 + 0.10 * Math.max(0, o.y)); } return EST;
  }
  // la coleta: hacia dónde la lleva la inercia (en el hueso de la cabeza: x a su izquierda, z hacia delante)
  function coleta(t, c) {
    const r = S.reloj(t), o = U.uSw.value.set(0.010 * on(r, 2, 0.45), 0, -0.004 + 0.010 * on(r, 6, 0.6)); if (preg(t)) { o.z += 0.05 * pega(t, b5, 0.2) - 0.03 * pega(t, g0, 0.2); o.x += 0.05 * pega(t, tM + 0.1, 0.3) - 0.05 * pega(t, tV + 0.1, 0.35); return; }
    if (enVacio(t)) { const w = t - TB.cae, f = sm(0.05, 0.6, w); o.set(0.07 * Math.sin(w * 1.7) * f, 0.13 * f + 0.02 * Math.sin(w * 2.3), -0.07 * f - 0.03 * Math.sin(w * 1.2) * f); return; }
    o.z += -0.05 * pega(c, -0.14, 0.12) + 0.04 * pega(c, 0.12, 0.2) - 0.03 * pega(c, BUM + 0.02, 0.15); o.y += 0.03 * pega(c, -0.14, 0.12) + 0.08 * pega(c, BUM + 0.05, 0.12); o.x += -0.03 * tr(c, 0.95, 1.35, 0.2, 0.35) + 0.05 * pega(c, 1.75, 0.2);
    if (c > cR && c < cF + 0.3) { const e = KM.en(c), k = e.kr; o.x += 0.075 * k * Math.cos(TAU * e.F + 0.9); o.z += -0.045 * k; o.y += k * (0.045 + 0.050 * Math.sin(2 * TAU * e.F + 0.6)); }
  }

  // ================================================================ la cara
  const fijo = (r, k) => { const u = r / k, i = Math.floor(u), h = Math.sin(i * 91.7) * 43758.5; return [i, u - i, h - Math.floor(h)]; };
  function cara(t, cam) {
    const { c } = EMO, f = {}, r = S.reloj(t), [, f1, h1] = fijo(r + 40, 2.1); let par = Math.max(0, 1 - Math.abs(f1 - 0.2 - 0.6 * h1) * 2.1 / 0.085), obj = null; const pa = (q, ts) => ts.forEach(x => { par = Math.max(par, 1 - Math.abs(q - x) / 0.075); });
    if (enVacio(t)) { const w = EMO.w, g = EMO.gri, su = Math.exp(-w / 0.5); par *= 1 - g; f.abre = 0.55 * su + g * (0.95 + 0.06 * Math.sin(t * 41)) + 0.12; f.eleva = 0.7 * g; f.ancha = 0.35 * g; f.cuello = g; f.cejas = 0.8 * su + 0.45; f.dolor = 0.5; f.ceno = 0.45 * g; f.ojoAbre = 0.85 * (1 - 0.5 * g); f.entorna = 0.25 * g; obj = w > 0.9 ? HIM.clone().add(V(0, 0.55, 0)) : null; }
    else if (preg(t)) { const { su, hongo, ct, enc, dron, nod } = EMO; pa(t, [b5 + 0.02, b5 + 0.7, tV + 0.1, tC - 0.2, T.comenta + 0.1]); f.abre = 0.6 * su + 0.28 * hongo + ct * (0.10 + 0.34 * nod) + 0.10 * enc; f.ancha = 0.35 * su + 0.2 * ct * (1 - nod); f.u = 0.5 * enc * (1 - dron) + 0.25 * ct * nod; f.cejas = 0.95 * su + 0.7 * hongo + 0.95 * enc + 0.3 * ct; f.ceno = 0.45 * ct; f.dolor = 0.5 * su + 0.45 * enc + 0.35 * hongo; f.ojoAbre = 0.95 * su + 0.7 * hongo + 0.55 * enc; f.cierra = 0.4 * enc * (1 - dron); obj = t < g0 + 0.3 ? null : t < b5 + 0.2 ? HIM : t < T.segundos8 ? EXP : t < T.segundos8 + 0.45 ? HIM : t < tV ? EXP : t < tC - 0.3 ? HIM : t < tC ? HIM : t < tC + 1.9 * dC ? camP(t) : t < T.comenta - 0.2 ? HIM : camP(t); }
    else { const calma = 1 - sm(-0.17, -0.06, c), ve = sm(-0.15, 0.0, c) * (1 - sm(3.2, 3.6, c)), mudo = tr(c, 0.95, 1.75, 0.2, 0.2), cor = tr(c, 3.2, BUM - 0.55, 0.3, 0.2), hab = tr(c, TOCA - 0.35, BUM - 0.02, 0.15, 0.03), u = c - BUM, su = u < 0 ? 0 : kf(u, [[0, 0], [0.05, 1], [1.1, 0.75], [2.5, 0.5]]), silb = Math.max(0, Math.sin(c * TAU * 3.1)), pero = tr(c, 2.14, 3.05, 0.12, 0.12) * Math.max(0, Math.sin((c - 2.12) * TAU * 2.6));
      par *= 1 - 0.9 * Math.min(1, su); pa(c, [0.88, 1.70, 2.15, 3.15, BUM + 0.45]);
      f.abre = 0.05 * calma + ve * (0.55 + 0.12 * mudo * Math.sin(c * 13)) + 0.35 * pero + cor * (0.32 + 0.12 * Math.sin(t * TAU * 1.6)) + hab * (0.22 + 0.62 * silb) + 0.65 * su * (1 - 0.5 * sm(0.7, 1.6, u)); f.ancha = 0.15 * calma + 0.10 * ve + 0.30 * pero + 0.30 * cor + 0.4 * hab * silb + 0.4 * su * (1 - sm(0.3, 0.7, u)); f.u = 0.22 * mudo; f.eleva = 0.25 * hab + 0.3 * su * (1 - sm(0.2, 0.5, u)); f.cuello = 0.5 * su + 0.3 * hab + 0.3 * cor;
      f.cejas = 0.9 * ve + 0.45 * cor + 0.55 * hab + 0.9 * su; f.dolor = 0.45 * ve + 0.6 * cor + 0.5 * hab + 0.6 * su; f.ceno = 0.25 * pero + 0.25 * cor; f.ojoAbre = 1.0 * ve + 0.6 * cor + 0.85 * hab + 1.0 * su * sm(0.42, 0.55, u) + 0.25 * calma; if (u > 0) par = Math.max(par, tr(u, 0.01, 0.34, 0.03, 0.10)); f.entorna = tr(u, 0.01, 0.34, 0.03, 0.10);
      obj = c < -0.18 ? CAMPO : c < 0.84 ? EXP : c < 1.80 ? HIM : c < 2.10 ? V(34, 5, -34) : c < BUM + 0.45 ? HIM : EXP; }
    for (const k in f) f[k] = cl(f[k], 0, 1.1); f.parpado = cl(par);
    const [i2, f2] = fijo(S.reloj(t) + 9, 0.61), sac = (Math.sin(i2 * 12.9) * (1 - sm(0.92, 1, f2)) + Math.sin((i2 + 1) * 12.9) * sm(0.92, 1, f2)) * 0.05; let gi = 0, su = 0;
    if (obj) { const Qh = P._qCuerpo('head'), d = P.mesh.worldToLocal(obj.clone()).sub(P._local('head').add(CARA.ojos.clone().applyQuaternion(Qh))).applyQuaternion(Qh.clone().invert()); gi = cl(Math.atan2(d.x, d.z), -0.52, 0.52); su = cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.36, 0.36); }
    f.mira = [gi + sac, su + sac * 0.5]; return f;
  }

  if (P.ajustaCorreas) { P.ajustaCorreas([() => pose(0.35), () => pose(TOCA + 0.05), () => pose(TB.bum + 0.25), () => pose(T.no7 + 0.1)]); ultimo = null; }

  const _f = new THREE.Frustum(), _m = new M4(), _e = new THREE.Sphere(); let tVe = null;
  function set(t, cam) {
    tVe = t; if (!cam) { pose(t); CARA.set(cara(t, null)); return; }
    const e = pose(t); _e.center.copy(e.cara); _e.center.y -= 0.6; _e.radius = 1.6; _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m); G.visible = _f.intersectsSphere(_e) && !(t > T.marca + 0.6 && t < TB.casa - 0.05); if (!G.visible) return;
    const px = 960 / (Math.max(0.5, cam.position.distanceTo(e.cara)) * Math.tan(cam.fov * GR / 2)), fr = V(0, 0, 1).applyQuaternion(P.mesh.getWorldQuaternion(new Q4()).multiply(P._qCuerpo('head'))).dot(cam.position.clone().sub(e.cara).normalize()), si = window.COMPA_FINO ?? (px > 240 && fr > -0.25); P.trajeFino(px > 130); CARA.fino(si); G.traverse(o => { if (o.name === 'coleta') o.visible = px > 40; });
    CARA.set(cara(t, cam));
  }
  // preguntar dónde estaba en OTRO instante no puede dejarla en esa postura: se apunta la respuesta y vuelve a la del fotograma
  const DICHO = new Map();
  function ancla(n, t) {
    let r = DICHO.get(t);
    if (!r) { const e = pose(t), w = v => [v.x, v.y, v.z]; r = { amiga: w(e.casco), amigaCara: w(e.cara) }; if (DICHO.size > 4000) DICHO.clear(); DICHO.set(t, r); if (tVe !== null && tVe !== t) pose(tVe); }
    return r[n] || null;
  }
  return { G, set, ancla, dbg: { P, C, CARA, K, pose, KM } };
}
