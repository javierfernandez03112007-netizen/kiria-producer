// EL BOMBERO QUE SILBA: la cara de «¡Ya ha explotado!». TODO es función pura de t.
//   const H = await makeHeroe(THREE, R, { S, T, SIT, … }) → { G, set(t, cam), ancla('cabeza' | 'boca' | 'mano' | 'cuerpo' | 'hombro' (el izquierdo, donde le tocan), t) → [x, y, z] del mundo }
// Cuerpo: esqueleto por parámetros (heroe_cuerpo.js) con el traje de volumen (heroe_traje.js; la ERA va puesta siempre: P.mascara(k) sube la máscara del pecho a la cara). Cara: heroe_cara.js (malla fina de MakeHuman con sus formas, heroe_cara.json).
// La mano izquierda que apoya en la tubería: heroe_mano.js (guante modelado, solo mientras está apoyada). Va en la ESCENA, no en MUNDO: cuando el mundo se cae, él se queda.
// Marco del cuerpo: +X su izquierda, +Y arriba, +Z hacia delante; en la postura base mira a −X (yaw −90): su izquierda es +Z del mundo.
import { cl, mx, sm, pr, kf } from './estado.js';
import { makeCuerpo, on } from './heroe_cuerpo.js';
import { makeCara } from './heroe_cara.js';
import { makeMovil, agarre } from './movil.js';

export async function makeHeroe(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, { HEROE, MANO, TUBO } = SIT, GR = Math.PI / 180, PI = Math.PI;
  await R.cargarCuerpos(['hombre']);
  const C = makeCuerpo(THREE, R), { V, UP } = C, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
  const G = new THREE.Group(); G.name = 'heroe'; const K = new THREE.Group(); K.name = 'heroe_flota'; K.matrixAutoUpdate = false; G.add(K);
  const P = C.bombero({ parque: 2, cuerpo: 'hombre', era: true, semilla: 3, suciedad: 0.5, piel: 0xb27a5e, cejas: 0x2a1a10, barba: 0.7, guantes: 0xa3875a, casco: 0xa81a12, color: 0x6b5735 }); K.add(P.G);
  const CARA = await makeCara(THREE, P, { tizne: 0.14, sudor: 0.10, piel: 0xb9825f, luz: 0.42 });
  const hoyo = new THREE.Mesh(new THREE.CircleGeometry(0.0060, 20), new THREE.MeshBasicMaterial({ color: 0x140805 })); P.pegar(hoyo, 'head', CARA.boca.clone().add(new THREE.Vector3(0, 0.0004, -0.0015)));                      // el fondo negro del agujerito al silbar
  let MA = null, MC = null; try { MA = await (await import('./heroe_mano.js')).makeMano(THREE, { E: ctx.E }); G.add(MA.G); MA.G.matrixAutoUpdate = false; MC = await (await import('./heroe_mano.js')).makeMano(THREE, { E: ctx.E, pose: 'cinto' }); } catch (e) { if (!/heroe_mano/.test(String(e))) throw e; console.log('> heroe: sin heroe_mano.js'); }

  // el guante del kit, como el bueno: dorso de tela, palma y yemas de cuero negro, puño de punto con su banda (todo en reposo, por la normal y la distancia a la muñeca)
  { const m = P.prendas.guantes, f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : '', w = P.rest['wrist.R'].h, d = P.rest['wrist.R'].t.clone().sub(w).normalize(), ax = V().crossVectors(d, UP).normalize(), n = V().crossVectors(ax, d).normalize().multiplyScalar(1), v = q => `vec3(${Math.abs(q.x).toFixed(4)}, ${q.y.toFixed(4)}, ${q.z.toFixed(4)})`;
    m.onBeforeCompile = (s, r) => { f0.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = vec3(abs(position.x), position.yz); vGn = vec3(normal.x * sign(position.x), normal.yz);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn; float kCue = 0.0, kBan = 0.0;').replace('#include <roughnessmap_fragment>', `{ float c = dot(vGp - ${v(w)}, ${v(d)}), h = dot(normalize(vGn), ${v(n)}); kCue = smoothstep(0.42, 0.50, h) * smoothstep(0.016, 0.018, c); kBan = smoothstep(0.004, 0.005, c) * (1.0 - smoothstep(0.014, 0.015, c)); float cos1 = exp(-pow((h - 0.40) / 0.05, 2.0)) * smoothstep(0.016, 0.018, c);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.083, 0.082), kCue); diffuseColor.rgb *= 1.0 - 0.45 * cos1; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.05, 0.062), 1.0 - smoothstep(0.003, 0.004, c)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.52, 0.54), kBan); }\n#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.55, kCue); roughnessFactor = mix(roughnessFactor, 0.34, kBan);`); }; m.customProgramCacheKey = () => k0 + '|guante2'; m.needsUpdate = true; }
  for (const e of [1, -1]) P.bone[`upperarm01.${e > 0 ? 'L' : 'R'}`].position.x -= 0.010 * e;                                          // hombros un punto más estrechos: la manga nace de la chaqueta
  // el casco, un poco hacia atrás: se le ven las cejas
  P.G.traverse(o => { if (o.name === 'casco2') { o.rotation.x = -0.13; o.position.y += 0.010; } });

  // ---------------------------------------------------------------- medidas
  const yaw0 = HEROE.yaw * GR, b0 = { x: HEROE.x, z: HEROE.z, yaw: yaw0 }, yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y, kH = P.info.H / 1.79;
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone());                                                    // mundo ↔ cuerpo
  const pega = (t, t0, d, sube = 0.06) => (t < t0 ? 0 : Math.exp(-(t - t0) / d) * Math.sin(Math.min(1, (t - t0) / sube) * PI / 2));                 // un golpe que se apaga
  const tramo = (t, a, b, da = 0.2, db = 0.3) => sm(a, a + da, t) * (1 - sm(b, b + db, t)), campana = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));

  // ---------------------------------------------------------------- los pies: posturas [L, R] y cuándo da cada paso
  const pies = (yaw, la = 0.195, lb = -0.120, za = 0.205, zb = -0.045, ga = 0.52, gb = -0.24) => { const b = { x: b0.x, z: b0.z, yaw }; return { L: C.pie(b, la, za, ga), R: C.pie(b, lb, zb, gb) }; };
  const F0 = pies(yaw0), FC = pies(yaw0, 0.215, -0.215, 0.10, -0.06, 0.42, -0.42);                                                                     // base (peso en la derecha) · caída, con los pies más abiertos
  const FG = [pies(yaw0 - 0.75, 0.19, -0.19, 0.08, -0.05), pies(yaw0 - 1.75, 0.19, -0.19, 0.08, -0.05), pies(yaw0 - 2.85, 0.20, -0.20, 0.10, -0.06)];                        // se gira por su derecha (lejos de la tubería) hasta mirar a +X
  const FQ = pies(yaw0 + 0.04, 0.19, -0.18, 0.06, -0.05, 0.36, -0.36);
  // sigue(t, s, lista): lista de [t0, dura, postura]; entre una y otra, un paso
  const sigue = (t, s, f0, L, h = 0.07) => { let a = f0[s]; for (const [t0, d, f] of L) { const k = pr(t, t0, d); if (k <= 0) break; if (k < 1) return C.paso(a, f[s], k, h, 1); a = f[s]; } return a; };
  const B1 = TB.bum, B5 = TB.bum5, V1 = T.distancia + 0.18;                                                                                          // los dos golpes y cuándo se vuelve hacia el dron
  const VUELO = [0.075, 0.375], VU5 = [0.07, 0.25];
  const salto = (u, [a, b], h) => (u > a && u < b ? 4 * h * (u - a) * (b - u) / ((b - a) ** 2) : 0);
  const giro1 = [[B1 + 0.43, 0.17, FG[1], 'R'], [B1 + 0.53, 0.17, FG[1], 'L'], [B1 + 0.70, 0.17, FG[2], 'R'], [B1 + 0.82, 0.18, FG[2], 'L']];
  const giro5 = [[B5 + 0.42, 0.20, FG[0], 'R'], [B5 + 0.55, 0.20, FG[0], 'L'], [B5 + 0.72, 0.20, FG[1], 'R'], [B5 + 0.86, 0.20, FG[1], 'L'], [B5 + 1.02, 0.20, FG[2], 'R'], [B5 + 1.16, 0.20, FG[2], 'L']];
  const vuelve5 = [[V1, 0.22, FG[1], 'L'], [V1 + 0.14, 0.22, FG[1], 'R'], [V1 + 0.32, 0.22, FG[0], 'L'], [V1 + 0.46, 0.22, FG[0], 'R'], [V1 + 0.62, 0.22, FQ, 'L'], [V1 + 0.76, 0.22, FQ, 'R']];
  const solo = (L, s) => L.filter(q => q[3] === s);
  function pasos(t) {
    if (t >= B1 && t < TB.fin1 - 0.08) { const u = t - B1, o = {}, kr = pr(t, TB.reb1, TB.fin1 - 0.1 - TB.reb1), h = salto(u, VUELO, 0.12), kv = sm(VUELO[0], VUELO[1], u), F1 = pies(yaw0 - 0.55, 0.21, -0.21, 0.10, -0.06, 0.30, -0.30);
      for (const s of ['L', 'R']) { const a = u < VUELO[1] ? C.paso(F0[s], F1[s], kv, 0, 1) : sigue(t, s, F1, solo(giro1, s)); o[s] = u < VUELO[1] ? { ...a, alza: h + 0.05 * (h / 0.12) * (s === 'L' ? 1 : 0.6), th: -0.55 * Math.sqrt(h / 0.12) * (1 - 0.55 * kv), holg: 0 } : kr > 0 ? C.paso(a, F0[s], kr, 0.05, 1) : a; } return o; }
    if (t >= TB.golpe && t < TB.marca + 0.4) { const u = t - B5, o = {}; for (const s of ['L', 'R']) { if (t < B5) { o[s] = C.paso(FC[s], F0[s], pr(t, TB.golpe + (s === 'L' ? 0.36 : 0.52), 0.2), 0.05); continue; } const h = salto(u, VU5, 0.045); o[s] = sigue(t, s, F0, [...solo(giro5, s), ...solo(vuelve5, s)], 0.06); if (h > 0) o[s] = { ...o[s], alza: h, th: -0.3 * Math.sqrt(h / 0.045) }; } return o; }
    return { ...F0 };
  }
  const yawDe = t => { if (t < B1) return yaw0; if (t < TB.fin1 - 0.08) return kf(t, [[B1 + 0.06, yaw0], [B1 + VUELO[1], yaw0 - 0.55], [B1 + 0.45, yaw0 - 0.62], [B1 + 1.05, yaw0 - 2.9], [TB.reb1, yaw0 - 2.9], [TB.fin1 - 0.1, yaw0]]); if (t < B5 || t > TB.marca + 0.4) return yaw0; return t < V1 ? kf(t, [[B5 + 0.35, yaw0], [B5 + 1.40, yaw0 - 2.8]]) : kf(t, [[V1, yaw0 - 2.8], [V1 + 1.05, yaw0 + 0.04]]); };

  // ---------------------------------------------------------------- el guion: pesos de cada cosa en t
  const T0 = TB.noto1;
  function guion(t) {
    const v = S.vacio(t), r = S.reloj(t), vida = 1 - sm(TB.cae, TB.cae + 0.35, t) * (1 - sm(TB.golpe, TB.golpe + 0.4, t));                                  // lo que se mueve con el reloj se para en el vacío (allí el reloj salta)
    // cuándo silba (la postura, no cada nota) y el compás: una negra, 0,42 s
    const reb = TB.fin1 - 0.04, silbando = t < B1 ? 1 : t > TB.casa ? sm(TB.casa + 0.28, TB.casa + 0.42, t) : tramo(t, TB.fin1 - 0.2, TB.noto2 + 0.02, 0.15, 0.10), fase = t > B1 && t < TB.cae ? (t - reb) / (0.42 * 0.98) : r / 0.42, paso = 0.5 - 0.5 * Math.cos(fase * 2 * PI);
    // el susto: cuatro tiempos (se encoge, salta, cae y se queda agachado); s1 el grande, s5 el corto
    const u = t - B1, u5 = t - B5, en1 = u >= 0 && t < TB.fin1 ? 1 - sm(TB.reb1, TB.fin1 - 0.06, t) : 0, en5 = u5 >= 0 && t < TB.marca + 0.3 ? 1 : 0, ex1 = en1 * sm(0, 0.10, u), ex5 = en5 * sm(0, 0.10, u5);       // ex: lo mismo, sin dar un tirón en el primer fotograma
    const y1 = en1 ? salto(u, VUELO, 0.12) : 0, y5 = en5 ? salto(u5, VU5, 0.045) : 0;
    const agacha = en1 * (0.075 * sm(0, 0.045, u) * (1 - sm(0.045, 0.09, u)) + kf(u, [[0.36, 0], [0.47, 0.215], [0.62, 0.15], [1.1, 0.10], [2.4, 0.05]])) + en5 * (0.045 * sm(0, 0.04, u5) * (1 - sm(0.04, 0.08, u5)) + kf(u5, [[0.24, 0], [0.34, 0.10], [0.6, 0.03], [0.9, 0]]));
    const ug = t - TB.golpe, cae = ug < 0 ? 0 : t < B1 + 30 ? kf(ug, [[0, 0.02], [0.10, 0.23], [0.34, 0.07], [0.62, 0]]) : 0;
    const hombros = en1 * kf(u, [[0, 0], [0.05, 1], [0.9, 0.8], [2, 0.4]]) + en5 * kf(u5, [[0, 0], [0.05, 0.9], [0.30, 0.8], [0.8, 0]]);
    const manosC = en1 * sm(0.03, 0.23, u);                                                                                                        // las dos manos al casco
    // la tubería avisa: 1.ª (el secreto), 2.ª (deja de silbar), 3.ª y 4.ª (tiemblan los pulsos)
    const mira1 = tramo(t, T0 + 0.03, T0 + 0.50, 0.15, 0.22), enc1 = tramo(t, T0 + 0.48, T0 + 0.72, 0.16, 0.26), N = TB.noto2;
    const mira2 = tramo(t, N + 0.10, N + 1.12, 0.17, 0.35), extr = tramo(t, N + 0.02, TB.reb2 + 0.2, 0.12, 0.4), levanta = tramo(t, N + 0.52, N + 0.78, 0.15, 0.20);
    const m3 = tramo(t, TB.llega3 + 0.02, TB.llega3 + 0.42, 0.14, 0.3), m4 = tramo(t, TB.llega4 + 0.02, TB.llega4 + 0.45, 0.14, 0.25), miraT = Math.max(tramo(t, T.acero + 0.1, T.ahi + 0.35, 0.3, 0.35), tramo(t, TB.vidrio + 0.05, T.vidrio + 0.65, 0.25, 0.35));         // mira la tubería hacia la planta · al dron
    // la compañera le toca el hombro izquierdo justo antes del ¡bum! y él empieza a volverse, aún silbando · en la pregunta se miran
    const TQ = B1 - 0.55, avisa = t > TQ - 0.1 && t < B1 + 0.4 ? sm(TQ + 0.10, B1 - 0.08, t) * (1 - sm(0.05, 0.22, u)) : 0, toque = campana(t, TQ + 0.05, 0.05) + 0.8 * campana(t, TQ + 0.24, 0.05);
    const ellaD = tramo(t, B5 + 1.45, B5 + 1.95, 0.22, 0.28), ellaI = Math.max(tramo(t, V1 + 0.92, V1 + 1.22, 0.20, 0.22), tramo(t, T.c8 + 0.22, T.comenta - 0.20, 0.18, 0.22));
    // el vacío
    const cayendo = tramo(t, TB.cae + 0.03, TB.cae + 0.42, 0.10, 0.25), fl = sm(TB.cae + 0.05, TB.cae + 0.55, t) * (t < TB.golpe ? 1 : 1 - sm(0, 0.45, ug)), flv = t < TB.golpe ? fl : 0;
    const masc = sm(TB.cae + 0.16, TB.cae + 0.46, t) * (1 - sm(TB.golpe - 0.02, TB.golpe + 0.20, t)), llevaM = tramo(t, TB.cae + 0.05, TB.cae + 0.52, 0.12, 0.22);
    const boc = tramo(t, T.no7 - 0.32, TB.vuelve - 0.22, 0.28, 0.25), grito = Math.max(tramo(t, T.no7 - 0.03, T.no7 + 0.52, 0.09, 0.12), tramo(t, T.transmite + 0.02, TB.vuelve - 0.28, 0.09, 0.14));
    // la pregunta
    const rasca = tramo(t, B5 + 1.15, V1 + 0.15, 0.3, 0.3), senal = tramo(t, T.comenta - 0.05, TB.marca + 0.1, 0.22, 0.3), abre = tramo(t, V1 + 0.75, TB.marca - 0.35, 0.35, 0.4) * (t > V1 ? 1 : 0), tubo = t < B1 ? 1 : t < TB.cae + 1 ? (1 - (u >= 0 && t < TB.fin1 ? en1 * sm(0.17, 0.27, u) : 0)) * (1 - sm(TB.cae + 0.02, TB.cae + 0.42, t)) : t < TB.casa ? 0 : vuelve(t);
    const toca = t > TB.golpe && t < B5 + 0.3 ? sm(0.18, 0.5, ug) * (1 - sm(0, 0.06, u5)) : 0;                                                        // tras el golpe, la mano vuelve a la tubería hasta el siguiente susto
    return { t, r, v, vida, silbando, fase, paso, u, u5, en1, en5, ex1, ex5, y: y1 + y5, agacha: agacha + cae, cae, hombros, manosC, mira1, enc1, mira2, extr, levanta, m3, m4, miraT, cayendo, fl, flv, masc, llevaM, boc, grito, rasca, abre, senal, avisa, toque, ellaD, ellaI, tubo: Math.max(tubo, toca) };
  }

  // ---------------------------------------------------------------- brazos (marco del cuerpo)
  // la izquierda, encima de la tubería: la muñeca del lado de acá, los dedos cruzándola hacia +Z y cayendo por el otro lado. El pulgar mira al dron
  const MU = MA ? MA.muneca : [0, 0.046, -0.082], sitioMano = (t, g) => V(MANO.x, MANO.y + 0.0062 * S.vibra(t) + 0.016 * g.levanta, MANO.z + 0.002 * S.vibra(t + 0.013));
  const qMano = g => new Q4().setFromEuler(new THREE.Euler(-0.10 * g.levanta, 0.10 + 0.05 * g.mira2, 0));
  const enTubo = (t, g) => (P, s) => {
    P.girar('clavicle.L', 0, 0, 0.03 + 0.30 * g.enc1 + 0.10 * g.extr * (1 - g.mira2)); const q = qMano(g), W = aB(V(...MU).applyQuaternion(q).add(sitioMano(t, g))), d = l => l.applyQuaternion(q).applyAxisAngle(UP, -P.G.rotation.y);
    P.ik('L', W, V(0.22, -1, -0.30)); P._mano('L', d(V(0, -0.10, 1)), d(V(0, -1, -0.10))); P.puño('L', 0.40 - 0.18 * g.levanta);
  };
  // la derecha, con el pulgar metido por dentro del cinturón y los dedos por fuera: el guante modelado va clavado a la cinta y la muñeca lo sigue
  const CI = P.cinto, QC = new Q4().setFromRotationMatrix(new M4().makeBasis(CI.x, CI.y, CI.z)), pC = CI.p.clone().sub(P.rest.spine05.h); if (MC) { P.pegar(MC.G, 'spine05', pC); MC.G.quaternion.copy(QC); }
  const wC = V(...(MC ? MC.muneca : [-0.05, 0.05, 0.026])).applyQuaternion(QC).add(pC), dC = V(0.72, -0.69, 0).applyQuaternion(QC), nC = V(0, 0, -1).applyQuaternion(QC);
  const enCinto = (t, g) => (P, s) => {
    P.girar('clavicle.R', 0, 0, -0.02 - 0.30 * g.enc1 - 0.012 * Math.sin(g.r * 1.9)); const c = P._local('spine05'), q = P._qCuerpo('spine05');
    P.ik('R', c.add(wC.clone().applyQuaternion(q)), V(-1, 0.05, -0.75)); P._mano('R', dC.clone().applyQuaternion(q), nC.clone().applyQuaternion(q)); P.puño('R', 0.40);
  };
  // las manos al casco: palmas a los lados, dedos hacia arriba y hacia atrás
  const alCasco = (g, sube = 0) => (P, s) => {
    const e = s === 'L' ? 1 : -1, q = P._qCuerpo('head'), h = P._local('head'); P.girar(`clavicle.${s}`, 0, 0.04 * e, 0.34 * e);
    P.ik(s, h.clone().add(V((e > 0 ? 0.166 : 0.148) * e, 0.100 + sube, 0.050).applyQuaternion(q)), V(1.0 * e, -0.10, 0.55)); P._mano(s, V(-0.50 * e, 0.82, -0.26).applyQuaternion(q), V(-0.85 * e, -0.45, -0.10).applyQuaternion(q)); P.puño(s, 0.22);
  };
  const rascar = (t, g) => (P, s) => {
    const e = s === 'L' ? 1 : -1, q = P._qCuerpo('head'), h = P._local('head'), w = Math.sin((t - B5) * 2 * PI * 3.1); P.girar(`clavicle.${s}`, 0, 0, 0.30 * e);
    P.ik(s, h.clone().add(V((0.150 + 0.010 * w) * e, 0.155 + 0.012 * w, -0.03).applyQuaternion(q)), V(1.0 * e, 0.05, 0.35)); P._mano(s, V(-0.62 * e, 0.62, -0.35).applyQuaternion(q), V(-0.6 * e, -0.75, 0).applyQuaternion(q)); P.puño(s, 0.40 + 0.10 * w);
  };
  // flotando: brazos abiertos y blandos, cada uno a su aire (con el tiempo del vacío, no con el reloj)
  const flotar = (t, g) => (P, s) => {
    const e = s === 'L' ? 1 : -1, w = t - TB.cae, a = Math.sin(w * 1.9 + (e > 0 ? 0 : 1.4)), b = Math.sin(w * 1.35 + (e > 0 ? 2.1 : 0.3)), k = 1 + 0.9 * g.cayendo * Math.sin(w * 17 + e), ap = e > 0 ? tramo(t, 16.72, 17.92, 0.26, 0.34) : 0;                         // ap: el codo izquierdo doblado hacia el dron, para no taparle el casco a la compañera
    P.girar(`clavicle.${s}`, 0, 0, (0.14 + 0.25 * g.cayendo) * e); P.apuntar(C.UA(s), C.n3(0.95 * e, -0.36 + 0.16 * a + 0.55 * g.cayendo * k, 0.30 + 0.12 * b)); P.apuntar(C.LA(s), C.n3((0.80 - 0.95 * ap) * e, 0.10 + 0.22 * a + 0.5 * g.cayendo * k * (1 - ap) + 0.62 * ap, 0.62 + 0.15 * b + 0.10 * ap)); P._mano(s, V((0.70 - 0.70 * ap) * e, 0.16 + 0.30 * b + 0.55 * ap, 0.62), V(-0.15 * e, -1 + 0.8 * ap, 0.25 + 0.7 * ap)); P.puño(s, 0.20 + 0.10 * a);
  };
  // la derecha sube la máscara del pecho a la cara
  const conMascara = g => (P, s) => { const q = P._qCuerpo('head'), h = P._local('head'), b = 1 - g.masc; P.ik(s, h.clone().add(V(-0.085, -0.055 - 0.30 * b, 0.205 + 0.05 * b).applyQuaternion(q)), V(-1, -0.7, 0.1)); P._mano(s, V(0.55, 0.62, 0.25).applyQuaternion(q), V(0.5, 0.1, -1).applyQuaternion(q)); P.puño(s, 0.42); };
  // bocina con las manos, a los lados de la máscara
  const bocina = g => (P, s) => {
    const e = s === 'L' ? 1 : -1, q = P._qCuerpo('head'), h = P._local('head').add(CARA.boca.clone().applyQuaternion(q)); P.girar(`clavicle.${s}`, 0, -0.10 * e, 0.10 * e);
    P.ik(s, h.clone().add(V(0.158 * e, -0.130, -0.030 + 0.012 * g.grito).applyQuaternion(q)), V(0.75 * e, -1, 0.10)); P._mano(s, V(-0.05 * e, 0.62, 0.74).applyQuaternion(q), V(-0.95 * e, -0.05, -0.15).applyQuaternion(q)); P.puño(s, 0.24);
  };
  const suelto = g => (P, s) => { const e = s === 'L' ? 1 : -1; C.cuelga(0.05 + 0.05 * on(g.r, 5 + e, 0.23), 0.24, 0.30)(P, s); };
  const equilibra = g => (P, s) => { const e = s === 'L' ? 1 : -1; P.girar(`clavicle.${s}`, 0, 0, 0.16 * e); P.apuntar(C.UA(s), C.n3(0.80 * e, -0.62, 0.34)); P.apuntar(C.LA(s), C.n3(0.62 * e, -0.10, 0.80)); P._mano(s, V(0.55 * e, 0.06, 0.8), V(-0.1 * e, -1, 0.1)); P.puño(s, 0.16); };
  // «¿cuánto?»: las manos abiertas, y con A, B y C sopesa una, la otra y se encoge de hombros; con «comenta» señala al dron
  const opc = t => { const A = tramo(t, T.a8 - 0.10, T.a8 + 0.28, 0.16, 0.22), B = tramo(t, T.b8 - 0.10, T.b8 + 0.34, 0.16, 0.24), D = tramo(t, T.c8 - 0.10, T.c8 + 0.36, 0.16, 0.24); return { R: A, L: B, D, lad: B - A }; };
  const cuanto = (t, g) => (P, s) => { const e = s === 'L' ? 1 : -1, o = opc(t), k = Math.min(1.25, 0.25 + 0.10 * Math.sin((t - V1) * 3.1 + e) + 0.95 * o[s] - 0.35 * o[s === 'L' ? 'R' : 'L'] + 0.85 * o.D); P.girar(`clavicle.${s}`, 0, 0, (0.08 + 0.12 * k + 0.20 * o.D) * e); P.apuntar(C.UA(s), C.n3((0.40 + 0.08 * k) * e, -1, 0.20 + 0.10 * k)); P.apuntar(C.LA(s), C.n3((0.72 + 0.12 * o.D) * e, -0.22 + 0.52 * k, 0.80)); P._mano(s, V(0.75 * e, -0.04 + 0.34 * k, 0.68), V(0.1 * e, 1, 0.20)); P.puño(s, 0.20 - 0.08 * k); };
  const alDron = t => (P, s) => { const u = 0.02 * Math.sin((t - T.comenta) * 15) * Math.exp(-(t - T.comenta) * 3); C.senala(V(-12, 7.6 + 8 * u, 0.4))(P, s); };

  // ================================================================ LA VENTA (S.movil): de pie, de cara al dron, con el móvil a dos manos, encorvado sobre la pantalla: el más enganchado de los tres
  // TB.movil → TB.casa: estudia · TB.casa + 0,32: la izquierda baja a la tubería, la derecha se lleva el móvil al cinturón y lo guarda bajo la chaqueta
  const VU = 0.32, conMovil = t => t >= TB.movil && t < TB.casa + VU, vuelve = t => sm(TB.casa, TB.casa + VU, t);
  const TEL = makeMovil(THREE, { funda: 0x2b3f63, buena: 3 }), K9 = agarre(THREE, C, TEL, { alto: -0.135, lejos: 0.365, recto: 0.42 }); TEL.visible = false; TEL.traverse(o => { o.frustumCulled = false; });
  const F9 = pies(yaw0, 0.185, -0.130, 0.110, -0.030, 0.40, -0.20), REL = new M4();                                                          // REL: el móvil visto desde la muñeca derecha
  const CLIC = [[0.62, 'R'], [1.02, 'L'], [1.42, 'R'], [2.28, 'R'], [2.62, 'L'], [3.02, 'R'], [3.36, 'L']].map(([x, s]) => [TB.movil + x, s]);                    // cuándo toca la pantalla y con qué pulgar
  const pulso = (t, c, a = 0.07, b = 0.12) => (t < c ? sm(c - a, c, t) : 1 - sm(c, c + b, t)), envia = t => sm(TB.envia - 0.05, TB.envia + 0.09, t) * (1 - sm(TB.envia + 0.20, TB.envia + 0.44, t));
  const tapDe = (t, s) => { let v = 0; for (const [c, x] of CLIC) if (x === s) v = Math.max(v, pulso(t, c)); return s === 'R' ? Math.max(v, 1.35 * pulso(t, TB.envia, 0.08, 0.2)) : v; };
  const yema = s => { const r = P.rest[`finger1-3.${s}`]; return P._local(`finger1-3.${s}`).add(r.t.clone().sub(r.h).applyQuaternion(P._qCuerpo(`finger1-3.${s}`))); };
  // el pulgar va a su sitio de la pantalla: cada falange gira hasta que la yema apunta allí (dos vueltas, con tope)
  const pulgar = (s, T) => { for (let v = 0; v < 2; v++) for (const [i, tope] of [[2, 0.45], [1, 0.75]]) { const n = `finger1-${i}.${s}`, o = P._local(n), d = yema(s).sub(o).normalize(), h = T.clone().sub(o).normalize(), an = Math.min(tope, d.angleTo(h)), ej = V(0, 0, 0).crossVectors(d, h); if (an < 1e-3) continue; ej.normalize().applyQuaternion(P._qCuerpo(n).invert()); P.bone[n].quaternion.multiply(new Q4().setFromAxisAngle(ej, an)); } };
  let tM = 0; const COGE = { w: [0.122, -0.088, -0.016], d: [-0.80, 0.52, -0.22], n: [-0.50, 0.05, 0.85], c: [0.95, -1, -0.10], p: 0.42 }, BRA = s => ['upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist'].map(n => `${n}.${s}`).concat([1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(j => `finger${f}-${j}.${s}`)));
  // K9.dos deja el sitio del móvil; las manos, más abajo y más por fuera que las suyas: con guantes gordos taparían el aparato entero. Así asoma la mitad de arriba
  const DOS = (P, s) => { K9.dos(P, s); for (const b of BRA(s)) P.bone[b].quaternion.identity(); const e = s === 'L' ? 1 : -1, en = a => V(-e * a[0], a[1], a[2]).applyQuaternion(K9.q); P.ik(s, en(COGE.w).multiplyScalar(kH).add(K9.p), V(COGE.c[0] * e, COGE.c[1], COGE.c[2])); P._mano(s, en(COGE.d), en(COGE.n)); P.puño(s, COGE.p); const k = tapDe(tM, s); pulgar(s, en([0.016 - 0.006 * k, -0.034 + 0.006 * k, 0.034 - 0.020 * k]).multiplyScalar(kH).add(K9.p)); };
  function qMovil(t) {
    const r = S.reloj(t), re = Math.sin(r * 2 * PI * 0.27), w = on(r, 7, 0.13), ru = S.retumba(t), va = ru * Math.sin((t - TB.precio) * 2 * PI * 2.6), so = sonrie(t), ev = envia(t), lee = on(r, 12, 0.23);
    tM = t; K9.f.alto = -0.135 + 0.042 * ev + 0.006 * va; K9.f.lejos = 0.365 + 0.045 * ev; K9.f.ladea = 0.03 * on(r, 3, 0.21) + 0.03 * va;
    const lat = -0.050 + 0.008 * w + 0.022 * va, ade = -0.015 + 0.012 * va;
    return { x: b0.x + Math.cos(yaw0) * lat + Math.sin(yaw0) * ade, z: b0.z - Math.sin(yaw0) * lat + Math.cos(yaw0) * ade, yaw: yaw0, y: yCad - 0.030 - 0.048 * ru, rods: [], pies: F9,
      pel: [0.01 + 0.10 * ru, 0.07, -0.085 + 0.012 * w + 0.03 * va], tro: [0.15 + 0.012 * re + 0.05 * ru - 0.03 * so - 0.02 * ev, -0.05 + 0.02 * w, 0.115 - 0.02 * w - 0.07 * va], cab: [0.09 + 0.02 * lee - 0.05 * so + 0.10 * campana(t, TB.envia + 0.06, 0.07) - 0.13 * ru, 0.02 * lee, 0.05 + 0.03 * Math.sin(r * 1.5) + 0.05 * so] };
  }
  const sonrie = t => tramo(t, T.adiccion - 0.02, T.adiccion + 0.95, 0.20, 0.45);
  const enMuneca = () => mt.copy(P.mesh.matrixWorld).invert().multiply(P.bone['wrist.R'].matrixWorld);
  function ponTel(t) {
    TEL.visible = false; if (!conMovil(t)) return; if (t <= TB.casa) { K9.pon(P); return; }
    const k = vuelve(t); if (k > 0.97) return; if (TEL.parent !== P.mesh) P.mesh.add(TEL); enMuneca().multiply(REL).multiply(new M4().makeTranslation(0, -0.055 * sm(0.15, 0.75, k), 0)).decompose(TEL.position, TEL.quaternion, TEL.scale); TEL.scale.set(1, 1, 1); TEL.position.addScaledVector(V(-0.02, -0.02, -0.07), sm(0.80, 0.97, k)); TEL.visible = true; TEL.updateMatrixWorld(true);
  }

  // ---------------------------------------------------------------- la postura entera
  const EST = { g: null, hombro: V(), cabeza: V(), boca: V(), mano: V(), cuerpo: V(), ojos: V() }; let ultimo = null; const mt = new M4(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
  function pose(t) {
    if (ultimo === t) return EST; ultimo = t; const g = guion(t), { r, vida, silbando: si, fase, paso, u, u5, fl, flv } = g, w = t - TB.cae;
    // flotando: sube medio metro y gira despacio alrededor de la cintura (de cara al dron cuando grita)
    const f = S.flota(t), kg = f * f * (3 - 2 * f), cen = V(b0.x, 1.05, b0.z); K.position.set(0, 0, 0);
    if (f > 0) { const q = new Q4().setFromEuler(e1.set(0, 0, 0, 'YXZ').set(kg * (0.17 * Math.sin(w * 0.95 + 0.4) - 0.02), kg * (-0.34 * Math.cos(w * 0.85) + 0.16 * sm(0.6, 2.2, w)), kg * 0, 'YXZ')), eje = V(-1, 0, 0), q2 = new Q4().setFromAxisAngle(eje, kg * (0.40 * Math.sin(w * 0.98 - 0.60) + 0.03)); q.premultiply(q2); K.matrix.compose(cen.clone().add(V(0, 0.52 * f + 0.03 * kg * Math.sin(w * 1.7), 0)), q, V(1, 1, 1)).multiply(mt.makeTranslation(-cen.x, -cen.y, -cen.z)); } else K.matrix.identity();
    K.matrixWorldNeedsUpdate = true; G.updateMatrixWorld(true);
    const resp = Math.sin(r * 2 * PI * 0.27) * vida, yaw = yawDe(t), quieto = vida * (1 - Math.min(1, g.ex1 + g.ex5 * (1 - sm(1.2, 1.8, u5)))), bal = (0.012 * on(r, 9, 0.11) + 0.009 * Math.sin(fase * PI) * si) * quieto, mece = Math.sin(fase * PI) * si * quieto;
    const tem = pega(t, B1, 0.16) + 0.6 * pega(t, B5, 0.13), miro = Math.max(g.mira1 * 0.85, g.mira2, g.m3 * 0.8, g.m4 * 0.8), pasmo = tramo(t, B1 + 0.95, TB.reb1, 0.3, 0.3);
    // cadera y tronco: [inclina, gira, ladea]. En la base, contrapposto: cadera hacia su derecha, hombros al revés
    const contra = 1 - Math.min(1, fl + g.ex1 + g.cae * 6 + g.ex5 * sm(0, 0.1, u5) * (t < V1 + 1 ? 1 : 0.4));
    const op = opc(t), aga = g.agacha, comp = (paso - 0.5) * si * quieto;
    const pel = [0.02 + 1.05 * aga - 0.10 * fl, 0.09 * contra + 0.02 * on(r, 1, 0.13) * quieto, -0.095 * contra + 0.010 * comp + 0.012 * mece];
    const tro = [0.03 + 0.012 * resp + 1.35 * aga * (1 - 0.6 * fl) + 0.05 * g.mira2 + 0.09 * miro + 0.10 * fl * (1 - g.grito) + 0.10 * g.grito * flv - 0.10 * pasmo + 0.05 * tem, -0.03 * contra + 0.24 * miro + 0.17 * g.avisa + 0.05 * g.toque - 0.12 * g.ellaD + 0.16 * g.ellaI + 0.015 * on(r, 5, 0.17) * quieto, 0.140 * contra - 0.012 * comp - 0.030 * mece + 0.045 * miro - 0.022 * g.toque - 0.07 * op.lad * g.abre];
    // la cabeza: [baja, gira a su izquierda, ladea]. Lleva el compás; mira al dron, al cielo, a un lado
    const pas = quieto * si, vag = pas * (1 - miro), cielo = vag * tramo(((r % 34.4) + 34.4) % 34.4, 2.1, 3.3, 0.35, 0.4), lado = vag * tramo(((r % 34.4) + 34.4) % 34.4, 4.2, 5.1, 0.3, 0.35);
    const alza = (t > TB.sube ? 1 : 0) * tramo(t, T.la5 + 0.2, TB.cae - 0.1, 0.5, 0.3) * 0.22 + tramo(t, V1 + 0.7, TB.marca, 0.4, 0.4) * (t > V1 ? 0.40 : 0) + tramo(t, TB.golpe + 0.3, B5, 0.3, 0.1) * 0.28;                                                  // el dron está más alto: levanta la cara hacia él
    const cab = [0.02 - 0.055 * comp - 0.22 * cielo - alza * (1 - 0.7 * miro) * (1 - g.miraT) + 0.13 * miro - 0.012 * resp + 0.30 * aga * g.en1 * sm(0.35, 0.5, u) - 0.25 * tem - 0.10 * g.boc * flv - 0.06 * g.grito * flv + 0.34 * g.cayendo - 0.20 * pasmo - 0.14 * g.rasca,
      0.09 + 0.03 * on(r, 7, 0.21) * quieto + 0.52 * miro + 0.72 * g.avisa - 0.72 * g.ellaD + 0.86 * g.ellaI - 0.30 * lado + 0.16 * cielo + 0.55 * g.miraT + 0.30 * fl * Math.sin(w * 1.1 + 0.5) * (1 - g.boc) + g.abre * (0.05 * Math.sin((t - V1) * 1.7) + 0.16 * op.lad), 0.075 * Math.sin(fase * PI) * pas - 0.05 + 0.10 * g.mira2 - 0.10 * lado + 0.10 * g.rasca + g.abre * (0.05 * Math.sin((t - V1) * 1.7 + 0.6) - 0.15 * op.lad) + 0.10 * g.enc1];
    const pi = pasos(t), tap = si * quieto; if (tap > 0.01) pi.L = { ...pi.L, th: pi.L.th + 0.24 * paso * tap };                                                         // el pie izquierdo (el libre) lleva el compás con la punta
    // las piernas en el vacío: rodillas dobladas, los pies atrás, cada uno a su aire
    if (fl > 0.001 && t < TB.golpe) { const b = { ...b0, yaw: yaw0 }, a = Math.sin(w * 1.5), c = Math.sin(w * 1.2 + 1.3), L = { ...C.pie(b, 0.20, -0.06 + 0.10 * a, 0.30), y: 0.20 + 0.05 * c, th: -0.62, alza: 0 }, D = { ...C.pie(b, -0.19, -0.30 - 0.08 * a, -0.25), y: 0.34 + 0.05 * a, th: -0.85, alza: 0 };
      const m = (p, q) => { const k = fl * f; return { x: mx(p.x, q.x, k), z: mx(p.z, q.z, k), y: (q.y) * k, yaw: mx(p.yaw, q.yaw, k), th: mx(p.th, q.th, k), alza: 0, ab: 0.10 * k }; }; pi.L = m(FC.L, L); pi.R = m(FC.R, D); if (w < 0.5) { const k = sm(0, 0.35, w); pi.L.x = mx(F0.L.x, pi.L.x, k); pi.L.z = mx(F0.L.z, pi.L.z, k); pi.R.x = mx(F0.R.x, pi.R.x, k); pi.R.z = mx(F0.R.z, pi.R.z, k); } }
    // el cuerpo se carga sobre la pierna derecha (hacia −Z); en el susto se aparta de la explosión
    const cr = Math.cos(yaw), sr = Math.sin(yaw), lat = -0.058 * contra + bal + 0.03 * op.lad * g.abre, ade = -0.02 * contra + 0.02 * aga;
    const q = { x: b0.x + cr * lat + sr * ade, z: b0.z - sr * lat + cr * ade, yaw, y: yCad - 0.016 - 0.020 * contra - aga + g.y + 0.003 * resp - 0.006 * comp, pel, tro, cab, pies: pi };
    const base = [[1, conMovil(t) ? DOS : suelto(g)]], cinto = Math.max(t < B1 ? 1 : t > TB.casa ? vuelve(t) : 0, t < TB.cae + 1 ? (1 - g.en1 * sm(0.17, 0.27, u)) * (1 - sm(TB.cae + 0.02, TB.cae + 0.30, t)) : 0);
    q.L = [...base, [g.tubo, enTubo(t, g)], [g.manosC, alCasco(g)], [flv, flotar(t, g)], [t < TB.golpe ? flv * sm(TB.vuelve, TB.golpe - 0.03, t) : t < TB.golpe + 0.7 ? 1 - sm(0.28, 0.62, t - TB.golpe) : 0, equilibra(g)], [flv * g.boc, bocina(g)], [g.en5 * tramo(u5, 0.02, 0.34, 0.08, 0.3), equilibra(g)], [g.abre, cuanto(t, g)]];
    q.R = [...base, [cinto, enCinto(t, g)], [g.manosC, alCasco(g)], [flv, flotar(t, g)], [t < TB.golpe ? flv * sm(TB.vuelve, TB.golpe - 0.03, t) : t < TB.golpe + 0.7 ? 1 - sm(0.28, 0.62, t - TB.golpe) : 0, equilibra(g)], [flv * g.llevaM, conMascara(g)], [flv * g.boc, bocina(g)], [g.en5 * tramo(u5, 0.02, 0.34, 0.08, 0.3), equilibra(g)], [g.rasca, rascar(t, g)], [g.abre, cuanto(t, g)], [g.senal, alDron(t)]];
    if (conMovil(t)) { const m = qMovil(t), k = sm(0, 0.32, t - TB.casa), b = k > 0 ? C.mez(m, q, k) : m; b.L = q.L; b.R = q.R; if (k > 0) b.pies = { L: C.paso(m.pies.L, pi.L, pr(t, TB.casa + 0.02, 0.15), 0.035), R: C.paso(m.pies.R, pi.R, pr(t, TB.casa + 0.16, 0.15), 0.035) }; C.pon(P, b, t); } else C.pon(P, q, t);
    ponTel(t);
    if (MA) { MA.G.visible = g.tubo > 0.999 && g.manosC < 0.001; if (MA.G.visible) { MA.G.matrix.compose(sitioMano(t, g), qMano(g), V(1, 1, 1)); MA.G.matrixWorldNeedsUpdate = true; } guanteL(!MA.G.visible); } if (MC) { MC.G.visible = cinto > 0.999 && g.manosC < 0.001; guanteR(!MC.G.visible); }
    const Qh = P._qCuerpo('head'), hd = P._local('head'); EST.g = g; EST.cabeza.copy(deB(hd.clone().add(V(0, 0.27, 0.01).applyQuaternion(Qh)))); EST.boca.copy(deB(hd.clone().add(CARA.boca.clone().applyQuaternion(Qh)))); EST.ojos.copy(deB(hd.clone().add(CARA.ojos.clone().applyQuaternion(Qh))));
    EST.mano.copy(deB(P._puñoC('L'))); EST.cuerpo.copy(deB(P._local('spine02'))); EST.hombro.copy(deB(P._local('upperarm01.L').add(V(0.005, 0.072, -0.02)))); P.mascara(g.masc);
    return EST;
  }
  // la mano izquierda del kit desaparece cuando está la buena: sus vértices se encogen dentro del puño de la manga
  const quita = sg => {
    const gg = P.mesh.geometry, L = sg > 0 ? 'L' : 'R', kG = P.mesh.material.indexOf(P.prendas.guantes), pos = gg.attributes.position, wr = P.rest['wrist.' + L].h, el = P.rest['lowerarm02.' + L].h, c = wr.clone().lerp(el, 0.35), I = new Set();
    for (const a of gg.groups) if (a.materialIndex === kG) for (let i = a.start; i < a.start + a.count; i++) { const j = gg.index ? gg.index.getX(i) : i; if (pos.getX(j) * sg > 0) I.add(j); }
    const J = [...I], sI = gg.attributes.skinIndex, sW = gg.attributes.skinWeight, hu = P.C.huesos.findIndex(b => b.n === 'lowerarm02.' + L), de = (a, j) => [a.getX(j), a.getY(j), a.getZ(j), a.itemSize > 3 ? a.getW(j) : 0], X = J.map(j => [de(pos, j), de(sI, j), de(sW, j)]); let hay = true;
    return si => { if (si === hay) return; hay = si; J.forEach((j, i) => { if (si) { pos.setXYZ(j, X[i][0][0], X[i][0][1], X[i][0][2]); sI.setXYZW(j, ...X[i][1]); sW.setXYZW(j, ...X[i][2]); } else { pos.setXYZ(j, c.x, c.y, c.z); sI.setXYZW(j, hu, 0, 0, 0); sW.setXYZW(j, 1, 0, 0, 0); } }); pos.needsUpdate = sI.needsUpdate = sW.needsUpdate = true; };
  };
  let guanteL = () => {}, guanteR = () => {}; if (MA) guanteL = quita(1); if (MC) guanteR = quita(-1);

  // ---------------------------------------------------------------- la cara
  const fijo = (r, k) => { const u = r / k, i = Math.floor(u), h = Math.sin(i * 91.7) * 43758.5; return [i, u - i, h - Math.floor(h)]; };
  function cara(t, g, cam) {
    const { r, u, u5, vida } = g, cose = sm(T.end - 0.16, T.end, t), tono = x => { const n = S.nota(x); return n ? (n - 86) / 12 : 0.4; }, si = mx(S.silba(t), S.silba(0), cose), nk = mx(tono(t), tono(0), cose), [, f1, h1] = fijo(r + 40, 2.3), libre = 1 - Math.min(1, g.en1 + g.grito);
    let par = Math.max(0, 1 - Math.abs(f1 - 0.2 - 0.6 * h1) * 2.3 / 0.085) * libre * vida; for (const q of [T0 + 0.05, T0 + 0.55, TB.noto2 + 0.45, TB.golpe + 0.02, TB.golpe + 0.3, TB.cae + 0.5, B5 + 1.9, V1 + 0.6]) par = Math.max(par, 1 - Math.abs(t - q) / 0.075);      // y parpadea al cambiar de idea
    const susto = g.en1 * sm(0, 0.05, u) + g.en5 * sm(0, 0.05, u5) * (1 - 0.65 * sm(0.5, 1.4, u5)) + 0.8 * g.cayendo, pito = g.silbando * vida * (1 - Math.min(1, susto)), duda = g.extr * (1 - pito), pregunta = g.abre;
    const f = {};
    f.silbo = pito * (0.88 + 0.14 * si); f.u = 0.18 * duda + 0.25 * pregunta; f.abre = pito * (0.012 + 0.030 * si + 0.012 * nk) + 0.10 * duda + 0.62 * Math.min(1, susto) + g.grito * (0.98 + 0.05 * Math.sin(t * 43)) + 0.10 * pregunta * (0.5 + 0.5 * Math.sin((t - V1) * 5));
    f.ancha = 0.30 * g.grito + 0.12 * Math.min(1, susto) + 0.15 * (1 - pito) * (1 - duda) * vida * (1 - Math.min(1, g.en1 + g.en5)); f.cierra = 0.35 * g.mira2 * g.levanta; f.eleva = 0.85 * g.grito + 0.12 * susto; f.cuello = 1.0 * g.grito + 0.35 * Math.min(1, susto); f.hunde = pito * (1.05 * si - 0.55 * (1 - si));
    f.cejas = 0.5 * g.abre * opc(t).D + pito * (0.85 + 0.50 * nk * si + 0.25 * g.enc1) + 0.95 * Math.min(1, susto) + 0.75 * pregunta + 0.35 * duda; f.ceno = 0.55 * g.grito + 0.45 * duda * g.mira2; f.dolor = 0.55 * pito + 0.30 * g.grito + 0.35 * pregunta + 0.45 * duda + 0.4 * Math.min(1, susto);
    f.ojoAbre = 0.95 * Math.min(1, susto) + 0.25 * duda + (0.60 - 0.10 * pito) * vida * (1 - Math.min(1, susto)) * (1 - duda); f.entorna = 0.55 * g.grito * (0.6 + 0.4 * Math.sin(t * 9)); f.parpado = cl(par);
    // la mirada: al dron, a la mano (a su izquierda y abajo), al cielo, a un lado, a la planta; con saltitos
    const [i2, f2] = fijo(r + 9, 0.83), sac = (Math.sin(i2 * 12.9) * (1 - sm(0.93, 1, f2)) + Math.sin((i2 + 1) * 12.9) * sm(0.93, 1, f2)) * 0.035 * vida, m = ((r % 34.4) + 34.4) % 34.4, vag = pitoDe(g), cielo = vag * tramo(m, 2.0, 3.3, 0.08, 0.10), lado = vag * tramo(m, 4.1, 5.1, 0.08, 0.10);
    let gi = 0, su = 0; if (cam) { const c = P._qCuerpo('head').invert(), d = P.mesh.worldToLocal(cam.position.clone()).sub(P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')))).applyQuaternion(c); gi = cl(Math.atan2(d.x, d.z), -0.42, 0.42); su = cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.32, 0.36); }
    const a = (k, x, y) => { gi = mx(gi, x, k); su = mx(su, y, k); }; a(cielo, 0.20, 0.13); a(lado, -0.44, 0.04); a(Math.max(g.mira1, g.mira2, g.m3, g.m4), 0.46, -0.40); a(g.miraT, 0.46, 0.0); a(g.avisa, 0.50, 0.02); a(g.ellaD, -0.48, 0.02); a(g.ellaI, 0.50, 0.02); a(Math.min(1, g.en1), 0, 0.02); a(g.cayendo, 0.05, -0.36); a(g.boc, 0.0, 0.0);
    const mm = Math.max(g.mira1, g.mira2, g.m3, g.m4), top = 0.40 - 0.15 * mm; f.mira = [cl(gi + sac, -top, top), cl(su + sac * 0.5, -0.30 + 0.12 * mm, 0.15)];
    if (conMovil(t)) { const m = caraMovil(t), k = sm(0.02, 0.26, t - TB.casa); for (const n of new Set([...Object.keys(f), ...Object.keys(m)])) if (n !== 'mira') f[n] = mx(m[n] || 0, f[n] || 0, k); f.mira = [mx(m.mira[0], f.mira[0], k), mx(m.mira[1], f.mira[1], k)]; }
    return f;
  }
  // absorto en la pantalla: medio sonríe, parpadea, los ojos van de renglón en renglón; con «adicción» se le escapa la sonrisa entera
  function caraMovil(t) {
    const r = S.reloj(t), so = sonrie(t), ru = S.retumba(t), ev = envia(t), u = (t - TB.movil) / 0.62, i = Math.floor(u), f = u - i; let par = 0; for (const c of [0.72, 2.95, 3.55].map(x => TB.movil + x)) par = Math.max(par, 1 - Math.abs(t - c) / 0.075);
    return { silbo: 0, hunde: 0, u: 0, abre: 0.02 + 0.17 * so + 0.06 * ev, ancha: 0.38 + 0.85 * so + 0.30 * ev, eleva: 0, cejas: 0.22 + 0.85 * so + 0.35 * ev + 0.2 * ru, ceno: 0.10 * (1 - so), dolor: 0, ojoAbre: 0.06, entorna: 0.06 + 0.16 * so, cierra: 0, cuello: 0, parpado: cl(par), mira: [0.035 * (sm(0, 0.8, f) * 2 - 1) * (1 - sm(0.88, 1, f)) - 0.035 * sm(0.88, 1, f), -0.34 - 0.012 * (i % 3)] };
  }
  const pitoDe = g => g.silbando * g.vida * (1 - Math.max(g.mira1, g.mira2, g.en1));

  { pose(TB.casa); REL.copy(enMuneca()).invert().multiply(new M4().compose(K9.p, K9.q, V(1, 1, 1))); ultimo = null; }                                                    // cómo lleva el móvil la mano derecha cuando empieza la vuelta
  if (P.ajustaCorreas) { P.ajustaCorreas([() => pose(0.35), () => pose(TB.cae + 1.2), () => pose(T.no7 + 0.3), () => pose(TB.cae + 0.4)]); ultimo = null; }

  const _f = new THREE.Frustum(), _m = new M4(), _e = new THREE.Sphere(); let tVe = null;                                                              // tVe: el instante que se está viendo
  function set(t, cam) {
    tVe = t;
    if (cam) { _e.center.set(b0.x, 0.95 + 0.5 * S.flota(t), b0.z); _e.radius = 2.2; _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m); G.visible = _f.intersectsSphere(_e); if (!G.visible) return;
      const px = 960 / (Math.max(0.5, cam.position.distanceTo(_e.center)) * Math.tan(cam.fov * GR / 2)), si = window.HEROE_FINO ?? px > 330; P.trajeFino(si); CARA.fino(si); }                                                          // de lejos, las mallas ligeras
    const e = pose(t); const fc = cara(t, e.g, cam); CARA.set(fc); hoyo.visible = fc.silbo > 0.55;
  }
  // preguntar dónde estaba en OTRO instante no puede dejarlo en esa postura: se apunta la respuesta y vuelve a la del fotograma
  const DICHO = new Map();
  function ancla(n, t) {
    let r = DICHO.get(t);
    if (!r) { const e = pose(t), w = v => [v.x, v.y, v.z]; r = { cabeza: w(e.cabeza), boca: w(e.boca), mano: w(e.mano), cuerpo: w(e.cuerpo), hombro: w(e.hombro), movil: TEL.visible ? w(P.mesh.localToWorld(TEL.position.clone())) : null }; if (DICHO.size > 4000) DICHO.clear(); DICHO.set(t, r); if (tVe !== null && tVe !== t) pose(tVe); }
    return r[n] || null;
  }
  return { G, set, ancla, dbg: { cara, CARA, P, K, pose, C, guion, MA, MC, TEL, K9, COGE, yema } };
}
