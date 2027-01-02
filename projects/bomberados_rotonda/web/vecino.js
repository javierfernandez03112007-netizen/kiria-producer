// EL DE LA AZOTEA: el vecino que pide ayuda con una sábana blanca mientras el camión da vueltas abajo. Nos mira a nosotros y señala el camión: «¡que es AQUÍ!». Luego, cuando por fin llega el agua, lo celebra dando saltos.
//   const M = await makeVecino(THREE, R, ctx) → { G, set(t, cam), ancla('vecino' | 'cabeza' | 'sabana', t) }      TODO es función pura de t
import { cl, mx, sm, kf } from './estado.js';
import { makePersona } from './hombre_cuerpo.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { gestos, caras } from './gestos.js';
import { peloEl } from './peinados.js';
import { h1, AZO, CASA } from './sitios.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeVecino(THREE, R, ctx) {
  const { S, T } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z); G.name = 'vecino';
  const Q = await makePersona(THREE, R, { cuerpo: 'hombre', manga: 'corta', piel: 0x94705a, vello: 0.16, tela: 0x1f4a78, pantalon: 0xa79a80, bajo: 0.885, holgura: 0.016, cae: 0.04, pelo: peloEl, entero: true, zapato: [0.55, 0.53, 0.50], suela: [0.80, 0.79, 0.75],
    cara: { json: './dentro_el_cara.json', clave: 'el', by: 0.0739, luz: 1.5, sudor: 0.30, barba: 0.55, arrugas: 0.40, ceja: [0.006, 0.004, 0.003], cejaG: 1.0, labio: [0.93, 0.62, 0.60], iris: [[0.030, 0.014, 0.007], [0.115, 0.052, 0.022]], pelo: [[0.0050, 0.0033, 0.0025], [0.030, 0.018, 0.011]], tela: [0.0137, 0.0685, 0.188] } });
  const { P, cara: CARA } = Q, C = makeCuerpo(THREE, R), H = makeManos(THREE, C, P), Z = gestos(THREE, H); G.add(P.G); P.G.traverse(o => { o.frustumCulled = false; });
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  const mira = (p, tg = 0.46, ts = 0.28) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts - 0.08, ts)]; };
  const yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.012, SU = CASA.alto + 0.02, CAMI = c => V(...S.enCamion(c, [0.6, 2.2, 0]));
  // ================================================================ LA SÁBANA: cuelga de la mano derecha y va detrás de ella: cada tramo está donde estaba la mano un poco antes (por eso ondea sola), y cae
  const NU = 26, NV = 14, AN = 1.05, AL = 0.72, geo = new THREE.BufferGeometry(), pos = new Float32Array((NU + 1) * (NV + 1) * 3), idx = []; geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); } geo.setIndex(idx);
  const sab = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.9, side: THREE.DoubleSide })); sab.castShadow = sab.receiveShadow = true; sab.frustumCulled = false; sab.name = 'sabana'; G.add(sab);
  // ================================================================ LAS DOS ACTUACIONES
  const Y0 = (AZO.yaw + 46) * GR, b0 = { x: AZO.x, z: AZO.z, yaw: Y0 }, w1 = 2.15;                                 // w1: vaivenes de la sábana por segundo
  // dónde está la mano de la sábana (en el cuerpo): en alto, de un lado a otro
  const ola = c => { const f = TAU * w1 * 0.5 * c; return V(-0.56 - 0.15 * Math.sin(f), 2.02 + 0.07 * Math.cos(2 * f), 0.05 + 0.12 * Math.sin(f + 0.5)); };      // siempre por encima de la frente: no le tapa la cara
  const alta = c => H.en({ c: () => ola(c), dir: V(-0.30 - 0.35 * Math.sin(TAU * w1 * 0.5 * c), 1, 0.10), pal: V(0.35, 0.1, 1), codo: V(-1, -0.15, 0.05), puno: 0.88, tope: 1.2, hombro: [0, 0.05, 0.32] });
  function pide(c) {                                                                                      // de lado, con la barandilla a la espalda: la cara hacia nosotros, el brazo hacia el camión
    const bo = Math.sin(TAU * w1 * c), re = Math.sin(TAU * w1 * 0.5 * c), harto = sm(T.vueltas - 0.05, T.vueltas + 0.25, c), q = { ...b0, suelo: SU, y: yCad - 0.045 - 0.022 * bo, pel: [0.02, 0.06 * re, 0.035 * re], tro: [-0.02 + 0.03 * bo, -0.30, -0.05 * re], cab: [-0.10, 0, 0.05 * re], rods: [] };
    q.pies = { L: C.pie(b0, 0.17, 0.10, 0.30), R: C.pie(b0, -0.17, -0.06, -0.35) };
    const CM = V(0.3, 13.6, -28.9); q.mira = [[-9, CM], [T.bomberos1 - 0.12, CAMI(c), 0.30], [T.vueltas - 0.02, CM, 0.28]];
    const bote = 0.05 * Math.max(0, Math.sin(TAU * 2.6 * c)); q.L = [[1, Z.apunta('L', () => CAMI(c), { largo: 0.49, bote })], [harto, H.dirs({ ua: [0.62, -0.50, 0.25], la: [0.85, 0.30, 0.50], dir: [0.90, 0.10, 0.40], pal: [0.05, 1, 0.20], puno: 0.10, hombro: [0, 0, 0.26] })]]; q.R = [[1, alta(c)]]; return q;
  }
  const bF = { x: AZO.x + 0.05, z: AZO.z + 0.22, yaw: -6 * GR };
  function salta(c) {                                                                                     // de cara a la calle: los brazos en alto; cuando se apaga el fuego, saltos de alegría
    const ok = sm(TB.da + 0.15, TB.da + 0.55, c), w = TAU * 1.9 * c, s = Math.max(0, Math.sin(w)) * ok, ag = Math.max(0, -Math.sin(w)) * ok, q = { ...bF, suelo: SU + 0.13 * s * s, y: yCad - 0.035 - 0.07 * ag, pel: [0.03, 0, 0.02 * Math.sin(w / 2)], tro: [0.02 - 0.08 * s, 0, 0.03 * Math.sin(w / 2)], cab: [-0.05 - 0.15 * ok, 0, 0], rods: [] };
    const pi = (lx, lz, gy) => ({ ...C.pie(bF, lx, lz, gy), th: -0.5 * s }); q.pies = { L: pi(0.15, 0.03, 0.2), R: pi(-0.15, -0.02, -0.2) };
    q.mira = [[-9, V(1.3, 2.5, -19.5)], [TB.da + 0.4, V(-9, 10, -12), 0.4]]; const arr = H.dirs({ ua: [0.55, 0.75 + 0.35 * s, 0.25], la: [0.20, 1, 0.15 + 0.2 * Math.sin(w)], dir: [0.10, 1, 0.1], pal: [-0.3, 0, 1], puno: 0.9, hombro: [0, 0, 0.35] }); q.L = [[1, arr]]; q.R = [[1, alta(c)]]; return q;
  }
  const GRITA = { abre: 0.95, ojoAbre: 0.85, cejas: 0.85, dolor: 0.50, cuello: 0.5, ancha: 0.15 }, MIRA = { abre: 0.55, ojoAbre: 0.55, cejas: 0.5, ceno: 0.5, dolor: 0.2 }, PERO = { abre: 0.60, ojoAbre: 0.70, cejas: 0.95, dolor: 0.45, ancha: 0.30 }, FELIZ = { abre: 0.55, sonrie: 1.0, ancha: 0.5, dientes: 0.6, cejas: 0.6 };
  let hist = [];
  function set(t, cam) {
    const c = S.cuento(t), A = c < TB.monta + 1.2 || t >= TB.cambio; G.visible = A || c > TB.cierra; if (!G.visible) return; const cc = t >= TB.cambio ? c : c;
    // la sábana: la postura se pone en varios instantes de atrás (solo la mano) — barato: la mano sale de una fórmula en el cuerpo, y el cuerpo apenas se mueve
    const q = A ? pide(cc) : salta(cc); if (window.POSV) Object.assign(q, window.POSV({ t, c, P, C, H, V, GR, S, T, q, aB, Z })); C.pon(P, q, c);
    const mano = H.centro('R'), dif = mano.clone().sub(ola(cc)), W0 = [], vi = V(0.55, 0, 0.9).normalize(); for (let i = 0; i <= NU; i++) { const s = i / NU, d = 0.26 * s, m = deB(ola(cc - d).add(dif)); W0.push(m); }
    for (let i = 0; i <= NU; i++) { const s = i / NU, M = W0[i], k = s * AN, on = Math.sin(TAU * (1.25 * s - w1 * 0.9 * cc)) * 0.10 * s; for (let j = 0; j <= NV; j++) { const v = j / NV, o = (i * (NV + 1) + j) * 3, ab = v * AL * (0.35 + 0.65 * sm(0, 0.45, s)), li = Math.sin(TAU * (0.9 * s + 0.7 * v - w1 * 0.9 * cc) + 1) * 0.055 * (0.3 + s); pos[o] = M.x + vi.x * k * 0.80 + on * vi.z + li * 0.6; pos[o + 1] = M.y + 0.05 - 0.34 * k * k - ab * 0.92 + on * 0.8 + 0.06 * Math.sin(TAU * s * 1.3 + 3 * v) * v; pos[o + 2] = M.z + vi.z * k * 0.45 - on * vi.x - li; } } void hist;
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    const f = { ...(A ? caras(cc, [[-9, GRITA], [T.bomberos1 - 0.10, MIRA, 0.2], [T.vueltas - 0.05, PERO, 0.2]]) : caras(cc, [[-9, GRITA], [TB.da + 0.25, FELIZ, 0.3]])) }; f.abre = (f.abre || 0) * (0.62 + 0.38 * Math.abs(Math.sin(cc * 8.3)));
    const CM = cam ? cam.position : V(0.3, 13.6, -28.9); f.mira = A ? (cc > T.bomberos1 - 0.1 && cc < T.vueltas ? mira(CAMI(cc)) : mira(CM)) : mira(cc > TB.da + 0.4 ? CM : V(1.3, 2.5, -19.5)); const u = (cc + 3) / 2.3, i = Math.floor(u); f.parpado = Math.max(0, 1 - Math.abs((u - i - 0.25 - 0.5 * h1(i + 31)) * 2.3) / 0.08); CARA.set(f); if (Q.tension) Q.tension(0.2); void mx; void kf;
  }
  const ancla = n => { if (!G.visible) return null; if (n === 'vecino') return deB(ojosB()); if (n === 'cabeza') return deB(P._local('head').add(V(0, 0.24, 0))); if (n === 'sabana') return V(pos[(Math.round(NU * 0.6) * (NV + 1)) * 3], pos[(Math.round(NU * 0.6) * (NV + 1)) * 3 + 1], pos[(Math.round(NU * 0.6) * (NV + 1)) * 3 + 2]); return null; };
  return { G, P, C, H, Z, set, ancla };
}
