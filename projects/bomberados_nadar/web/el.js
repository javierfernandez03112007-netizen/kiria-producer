// ÉL, EL BOMBERO QUE LEE «CÓMO SE NADA»: neopreno, chaleco rojo con BOMBEROS, casco de rescate acuático, gafas en la frente, manguitos… y el libro. Actúa de verdad: da brazadas perfectas en seco leyendo, pasa la página, se la sabe de memoria (ojos cerrados),
// baja la punta del pie hasta el agua y la quita con un escalofrío, se agacha y le enseña la página al que se ahoga, nos mira, tira el libro por encima del hombro, coge el aro al vuelo, dos zancadas y ¡al agua!; nada de verdad, llega, y a flote saluda.
//   makeEl(THREE, R, ctx) → { G, set(t, cam), espuma(t), ancla('elCabeza'|'elPie'|'elLibro', t), mano(s) }      TODO es función pura de t
import { cl, mx, sm, h1, GR } from './sitios.js';
import { kf } from './estado.js';
import { toma } from './camara.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos, makeSonrisa } from './manos.js';
import { makeCara } from './nov_cara.js';
import { cuerpoNeopreno, chaleco, enChaleco, casco, manguitos, manguitoGeo, manguitoMat } from './neopreno.js';
import { makeNado, faseNado } from './nado.js';
import { makeLibro, LIBRO } from './libro.js';
import { camino, ARO } from './aro.js';
const TAU = Math.PI * 2, PISO = 0.5, frac = x => x - Math.floor(x), on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1), pico = (t, a, d) => { const k = (t - a) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
export async function makeEl(THREE, R, ctx) {
  const { S, SIT, KEYS } = ctx, TB = S.TB, E = SIT.EL, G = new THREE.Group(); G.name = 'el';
  await R.cargarCuerpos(['hombre']); const C = makeCuerpo(THREE, R), { V } = C, P = R.bombero({ visera: false, era: false, bandas: false, cuerpo: 'hombre', piel: 0xb98068 }); G.add(P.G);
  const TRAJE = cuerpoNeopreno(THREE, P, { color: 0x1b1e24, panel: 0xa81c14, piel: 0xbb8263, capucha: true, torso: false, manga: 0, fino: 1, tapado: (x, y, z, r) => r === 2 && enChaleco(x, y, z) > 0.040 });
  const CARA = await makeCara(THREE, P, { tizne: 0, sudor: 0.10, piel: 0xc08a68, luz: 0.34, barba: 0.32, arrugas: 0.35 }), sonrie = makeSonrisa(THREE, P, CARA); CARA.mats.verdugo.color.set(0x15181c); CARA.mats.cordon.visible = false;
  { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x100504, side: THREE.BackSide })); b.scale.set(0.0275, 0.041, 0.030); b.position.copy(CARA.boca).add(V(0, -0.012, -0.040)); b.name = 'boca_por_dentro'; P.bone.head.add(b); }      // la boca por dentro: sin esto se ve el lago a través
  const CHA = chaleco(THREE, P, {}), CAS = casco(THREE, P, CARA, {}), MAN = manguitos(THREE, P); void CAS;
  const H = makeManos(THREE, C, P), N = makeNado(THREE, C, H, P), L = makeLibro(THREE), donde = camino(S, SIT, KEYS); G.add(L.G);
  const yCad = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.014, aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  const mira = (p, tg = 0.34, ts = 0.24) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts - 0.08, ts)]; };
  const dron = t => { const q = toma(KEYS, t).p; return V(...q); }, sit = o => ({ x: o.x, z: o.z, yaw: o.yaw * GR }), bP = sit(E.punta), bB = sit(E.borde), bA = sit(E.agacha), bC = sit(E.coge), bS = sit(E.salta);

  // ================================================================ EL LIBRO en su mano izquierda: la palma, en el canto de abajo del lomo; los dedos, por detrás de las tapas; el pulgar, por delante de las hojas
  // la mano, por debajo: el canto apoyado en la palma, los cuatro dedos por detrás de las tapas (doblados: las yemas aprietan el lomo) y el pulgar, por delante, en el pliegue de las hojas
  const AY = -LIBRO.h / 2 - 0.022, AZ = 0.017, IN = 30 * GR, cI = Math.cos(IN), sI = Math.sin(IN), LA2 = 0.20;
  const ejesL = b => { const y = b.y.clone().normalize(), z = b.z.clone().addScaledVector(y, -b.z.dot(y)).normalize(); return [V(0, 0, 0).crossVectors(y, z), y, z]; };
  // de { c: centro del libro, y: hacia arriba, z: hacia fuera (las tapas) } (cuerpo) a lo que pide la mano
  const coge = f => (PP, s) => { const b = f(PP), [x, y, z] = ejesL(b), dir = y.clone().multiplyScalar(cI).addScaledVector(z, sI).addScaledVector(x, -LA2).normalize(), pal = z.clone().multiplyScalar(-cI).addScaledVector(y, sI); H.en({ c: b.c.clone().addScaledVector(y, AY).addScaledVector(z, AZ), dir, pal, codo: b.codo || V(0.55, -1, -0.35), puno: 0.33, tope: b.tope ?? 1.0, pul: 0, hombro: b.hombro || [0, -0.12, 0] })(PP, s); H.pulgar(PP, s, b.c.clone().addScaledVector(y, -LIBRO.h / 2 + 0.055).addScaledVector(z, -0.026).addScaledVector(x, 0.012), 1, 4); };
  const qMl = (() => { const x = V(1, 0, 0), y = V(0, 1, 0), z = V(0, 0, 1), dir = y.clone().multiplyScalar(cI).addScaledVector(z, sI).addScaledVector(x, -LA2).normalize(), pal = z.clone().multiplyScalar(-cI).addScaledVector(y, sI); return H.qMano('L', dir, pal).invert(); })();      // de la muñeca al libro
  // el libro de verdad (con la muñeca ya puesta), en el cuerpo: un punto suyo y sus ejes. Sirve para la otra mano
  const libroK = () => { const q = P._qCuerpo('wrist.L').multiply(qMl); return { q, c: H.centro('L').addScaledVector(V(0, 1, 0).applyQuaternion(q), -AY).addScaledVector(V(0, 0, 1).applyQuaternion(q), -AZ) }; }, enK = (x, y, z) => { const k = libroK(); return k.c.add(V(x, y, z).applyQuaternion(k.q)); }, ejeK = (x, y, z) => V(x, y, z).applyQuaternion(libroK().q);
  const libroDe = () => { const q = P._qCuerpo('wrist.L').multiply(qMl), c = H.centro('L').addScaledVector(V(0, 1, 0).applyQuaternion(q), -AY).addScaledVector(V(0, 0, 1).applyQuaternion(q), -AZ); return { p: deB(c), Q: P.G.quaternion.clone().multiply(q) }; };
  // un punto del libro (en sus medidas: x hacia la izquierda del lector, y arriba, z hacia fuera) en el cuerpo, sabiendo dónde está el libro
  const enLibro = (b, x, y, z) => { const Y = b.y.clone().normalize(), Z = b.z.clone().addScaledVector(Y, -b.z.dot(Y)).normalize(), X = V(0, 0, 0).crossVectors(Y, Z); return b.c.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z); };

  // ================================================================ 1 · LEE Y DA BRAZADAS (el cuento empieza antes de t = 0: el final del vídeo enlaza)
  const SECO = 0.62, PL0 = { ...C.pie(bP, 0.098, 0.115, 0.22), ab: -0.09 }, PR0 = { ...C.pie(bP, -0.088, -0.055, -0.16), ab: -0.11 };                  // el peso, en la derecha; la izquierda, un poco delante y floja
  const PER = 1.62, F0 = 0.055, fase = q => F0 + q / PER;                                             // vueltas de brazo
  const leeB = q => { const re = sm(TB.recita - 0.10, TB.recita + 0.55, q), v = 0.008 * Math.sin(q * 1.9); return { c: V(mx(0.470, 0.385, re), mx(1.550, 1.235, re) + v, mx(0.330, 0.36, re)), y: V(0.05, 1, mx(-0.16, -0.55, re)), z: V(0.16, 0.10, 1) }; };       // el libro: casi de pie, con las tapas hacia nosotros
  function lee(q) {
    const f = fase(q), c = Math.cos(TAU * (f - 0.05)), re = sm(TB.recita - 0.05, TB.recita + 0.6, q), B = leeB(q);
    const pp = sm(TB.pasa - 0.42, TB.pasa - 0.06, q) * (1 - sm(TB.pasa + 0.30, TB.pasa + 0.62, q)), kp = cl((q - TB.pasa) / 0.46);
    const pasa = [pp, H.en({ c: () => enLibro(B, mx(-0.205, 0.10, sm(0, 0.8, kp)), mx(-0.02, 0.03, kp), -0.045 - 0.16 * Math.sin(Math.PI * cl(kp * 1.05))), dir: (PP, s) => V(0.62, 0.42, 0.62), pal: (PP, s) => V(0.20, -0.45, 0.86), codo: V(-0.9, -0.7, -0.15), puno: 0.26, tope: 0.9, pul: 0.7, hombro: [0, -0.22, 0.02] })];
    return { x: bP.x - 0.030 + 0.012 * c, z: bP.z, yaw: bP.yaw, suelo: PISO, y: yCad + 0.004 - 0.006 * (1 - c), pel: [0.07 - 0.03 * re, 0.05 * c, -0.045 + 0.015 * c], tro: [0.24 - 0.12 * re, 0.20 * c * (1 - pp), 0.060 - 0.045 * c], cab: [mx(-0.02, -0.26, re), mx(0.46, 0.10 + 0.05 * c, re) - 0.16 * c * (1 - pp) , 0.05 * re * Math.sin(q * 3.2) - 0.05 * (1 - re)],
      pies: { L: PL0, R: PR0 }, rods: [], L: [[1, coge(() => B)]], R: [[1, N.brazo(f, { seco: SECO })], pasa] };
  }
  // ================================================================ 2 · AL FILO: la punta del pie baja, toca… y la quita con un escalofrío
  const agua = t => S.ola(E.borde.x - 0.14, 0.30, t), pieA = { x: bB.x - 0.150, z: 0.150, yaw: bB.yaw - 0.05 };
  const plano = { L: C.pie(bB, 0.055, 0.005, 0.20), R0: C.pie(bB, -0.155, -0.16, -0.22) };
  function tantea(q) {
    const pas = cl((q - TB.borde) / 0.40), ba = sm(TB.baja - 0.02, TB.toca - 0.12, q), toca = sm(TB.toca - 0.16, TB.toca, q), qu = sm(TB.toca + 0.035, TB.toca + 0.20, q), vu = sm(TB.toca + 0.20, TB.toca + 0.46, q), ti = sm(TB.toca + 0.04, TB.toca + 0.12, q) * (1 - sm(TB.toca + 0.42, TB.toca + 0.62, q)), es = ti * 0.030 * Math.sin(q * TAU * 13);
    const yA = mx(mx(PISO + 0.10, 0.115, ba), agua(q) - 0.022, toca), d = ba * (1 - qu), L0 = PL0, R0 = PR0, Lp = C.paso(L0, plano.L, pas, 0.05);
    // el pie que tantea: por el aire, por delante del filo, con la punta estirada; y al quitarlo, rodilla arriba y atrás
    const vue = { x: mx(pieA.x, plano.R0.x, vu), z: mx(pieA.z + 0.01 * Math.sin(q * 5), plano.R0.z, vu), yaw: mx(pieA.yaw, plano.R0.yaw, vu), th: mx(mx(-0.55, -1.12, ba), 0, vu), alza: mx(yA - PISO, mx(0.26, 0, vu), qu), ab: 0.06 * d };
    const kR = cl((q - TB.borde - 0.16) / 0.42), eR = sm(0, 1, kR), Rp = qu > 0 ? { ...vue, th: mx(-1.12, mx(-0.6, 0, vu), qu), z: mx(pieA.z, mx(-0.12, plano.R0.z, vu), qu) } : { x: mx(R0.x, vue.x, eR), z: mx(R0.z, vue.z, eR), yaw: mx(R0.yaw, vue.yaw, eR), th: mx(0, vue.th, sm(0, 0.5, kR)), alza: mx(0, vue.alza, eR) + 0.10 * Math.sin(Math.PI * kR) * (1 - ba) };
    const eq = d * 0.05 * on(q, 3, 0.8), x = mx(bP.x, bB.x + 0.045, sm(0, 1, pas)), z = mx(bP.z, mx(-0.20, -0.31, d), sm(0, 1, pas)), Bk = { c: V(mx(0.405, 0.47, pas), mx(1.245, 1.18 - 0.10 * d, pas) + 0.05 * ti, mx(0.42, 0.24, pas)), y: V(0.30 * pas, 1, -0.62), z: V(0.45 * pas + 0.12, 0.10, 1) };
    return { x: x + eq * 0.3 + es * 0.25, z: z - 0.05 * ti, yaw: mx(bP.yaw, bB.yaw, pas) + es * 0.5, suelo: PISO, y: yCad - 0.02 - 0.30 * d + 0.02 * ti, pel: [mx(0.06, 0.20, d) - 0.10 * ti, es, -0.07 * d + eq * 0.5], tro: [mx(0.14, 0.42, d) - 0.18 * ti, 0.06 * d + es, 0.10 * d - eq], cab: [mx(-0.05, 0.10, d) + 0.20 * ti, mx(0.08, -0.10, pas) + es * 1.6, -0.06 * d], pies: { L: { ...Lp, th: 0 }, R: Rp }, rods: [],
      L: [[1, coge(() => Bk)]], R: [[1, N.brazo(fase(q), { seco: SECO })], [sm(TB.borde - 0.05, TB.borde + 0.35, q), H.dirs({ ua: [0.72 + 0.10 * eq, mx(-0.55, -0.10, d) + 0.35 * ti, mx(0.10, -0.12, d) + 0.35 * ti], la: [0.72 - 0.9 * ti, mx(-0.30, 0.18, d) + 0.7 * ti, 0.30], dir: [0.80 - 0.9 * ti, 0.10 + 0.7 * ti, 0.30], pal: [0, -1, 0.1], puno: mx(0.12, 0.62, ti), hombro: [0, 0, 0.22 * ti + 0.05] })]] };
  }
  // ================================================================ 3 · AGACHADO al filo: le enseña la página y se la señala. 4 · Nos mira
  const cara0 = t => { const h = S.hombre(t); return V(h.x, 0.16 + S.ola(h.x, h.z, t), h.z); };
  function ensena(q) {
    const k = cl((q - TB.agacha) / 0.44), en = sm(TB.ensena - 0.14, TB.ensena + 0.24, q), se = sm(TB.senala - 0.24, TB.senala + 0.02, q), nos = sm(TB.mira - 0.05, TB.mira + 0.30, q), rA = C.arrodilla(P, 'R', bA, -0.105, 0.045, -0.12), pL = C.pie(bA, 0.150, 0.285, 0.20), to = 0.016 * Math.abs(Math.sin((q - TB.senala) * 9.5)) * se * (1 - nos);
    const a = (x, y, z) => V(x, y, z), B = { c: a(mx(0.40, 0.060, en), mx(1.02, 0.870, en), mx(0.34, 0.430, en)), y: a(0.03, 1, mx(-0.3, -0.04, en)), z: V(Math.cos(mx(1.27, -1.876, en)), 0.08, Math.sin(mx(1.27, -1.876, en))), codo: V(0.9, -0.75, -0.25), tope: mx(1.0, 1.32, en) };
    return { x: bA.x, z: bA.z, yaw: bA.yaw, suelo: PISO, y: 0.50, pel: [0.10, 0, 0.02], tro: [mx(0.16, 0.24, en) - 0.06 * nos, 0.06 * se, 0.02], cab: [0.02, 0, 0.05 * se], mx: [{ mira: [[0, cara0(q).add(V(0, 0.55, 0))]] }, { mira: [[0, dron(q)]] }, nos], pies: { L: pL, R: rA.pie }, rods: [rA.rod],
      L: [[1, coge(() => B)]], R: [[1, H.en({ c: () => V(-0.16, 0.66, 0.30), dir: V(0.2, -0.25, 1), pal: V(0.1, -1, -0.1), codo: V(-0.9, -0.3, -0.3), puno: 0.2 })], [se, H.en({ c: () => enK(0.050, 0.180, -0.050 - to), dir: () => ejeK(0.22, -0.97, 0.02), pal: () => ejeK(0, 0, 1), codo: V(-0.9, 0.30, -0.1), puno: 0.88, indice: true, tope: 1.35, hombro: [0, -0.26, 0.10] })]] };
  }
  // ================================================================ 5 · DE PIE: el reto. Tira el libro por encima del hombro, coge el aro, lo mira, nos mira…
  const aroB = (t, a, r = ARO.r) => { const d = donde(t), n = V(...d.n), u = V(...d.u).addScaledVector(n, -V(...d.u).dot(n)).normalize(), x = V(0, 0, 0).crossVectors(u, n); return aB(V(...d.p).addScaledVector(x, Math.cos(a) * r).addScaledVector(u, Math.sin(a) * r)); }, dirB = v => v.clone().applyQuaternion(P.G.quaternion.clone().invert());
  // las dos manos en el aro, una a cada lado (o arriba, al tirarse): la palma por fuera del tubo, los dedos hacia delante
  const enAro = (t, an, ab = 0.62) => (PP, s) => { const g = s === 'L' ? 1 : -1, a = Math.PI / 2 - g * (Math.PI / 2 - an), d = donde(t), n = V(...d.n), u = V(...d.u).addScaledVector(n, -V(...d.u).dot(n)).normalize(), x = V(0, 0, 0).crossVectors(u, n), rad = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a)), tan = n.clone(), o = aroB(t, a, ARO.r + ARO.g * 0.86); H.en({ c: o.addScaledVector(dirB(n), -0.012), dir: dirB(tan.clone().multiplyScalar(0.85).addScaledVector(rad, 0.22)), pal: dirB(rad.clone().negate()), codo: V(0.9 * g, -0.75, -0.2), puno: 0.52, tope: 1.0, pul: 0.35, hombro: [0, -0.16 * ab, 0.05] })(PP, s); };
  function reto(q) {
    const ti = TB.libro, an = sm(ti - 0.16, ti + 0.02, q), la = sm(ti + 0.02, ti + 0.12, q), ba = sm(ti + 0.12, TB.coge - 0.02, q), res = pico(q, TB.coge, 0.30), nos = sm(TB.lanza - 0.5, TB.lanza - 0.2, q), al = Math.min(1, ba);
    const Bk = { c: V(0.33, 1.20, 0.36).lerp(V(0.36, 1.62, 0.10), an).lerp(V(0.30, 1.98, -0.06), la), y: V(0.1, 1, mx(-0.45, -0.9, an)), z: V(0.15, 0.1, 1) };
    return { x: bC.x, z: bC.z - 0.045 * res, yaw: bC.yaw, suelo: PISO, y: yCad - 0.045 - 0.035 * res, pel: [0.04 - 0.05 * res, 0, 0], tro: [0.10 - 0.10 * la * (1 - ba) - 0.10 * res, 0.16 * an * (1 - ba), 0], cab: [0, 0, 0], mx: [{ mira: [[0, V(bC.x - 0.4, 1.4, bC.z + 1.2)]] }, { mira: q < TB.coge ? [[0, dron(q)]] : [[0, dron(q)], [TB.coge - 0.02, V(...donde(q).p), 0.16], [TB.coge + 0.13, dron(q), 0.16]] }, nos],
      pies: { L: C.pie(bC, 0.140, 0.12, 0.22), R: C.pie(bC, -0.150, -0.10, -0.24) }, rods: [], L: [[1, coge(() => Bk)], [al, enAro(Math.max(q, TB.coge), 0.05)]], R: [[1, C.cuelga(0.05, 0.22, 0.5)], [sm(TB.lanza + 0.12, TB.coge - 0.05, q), enAro(Math.max(q, TB.coge), 0.05)]] };
  }
  // dos zancadas y ¡al agua!
  const CAM = C.camino([[TB.corre - 0.10, bC.x, bC.z], [TB.corre + 0.16, mx(bC.x, bS.x, 0.22), mx(bC.z, bS.z, 0.30)], [TB.despega - 0.12, mx(bC.x, bS.x, 0.70), mx(bC.z, bS.z, 0.78)], [TB.despega + 0.06, bS.x - 0.04, bS.z]], P.info.H, { paso: 0.80, rumbo0: bC.yaw });
  function corre(q) {
    const m = C.marcha(P, CAM, q), k = sm(TB.corre - 0.08, TB.corre + 0.10, q), sa = sm(TB.despega - 0.16, TB.despega, q); return { ...m, suelo: PISO, y: m.y - 0.02 - 0.07 * sa, pel: [m.pel[0] + 0.10 * sa, m.pel[1], m.pel[2]], tro: [m.tro[0] * 0.6 + 0.10 + 0.22 * sa, m.tro[1] * 0.2, m.tro[2]], cab: [-0.10 - 0.10 * sa, 0, 0], L: [[1, enAro(q, 0.10)]], R: [[1, enAro(q, 0.10)]], k };
  }
  // ================================================================ el SALTO y el agua
  const FI = [TB.despega, TB.agua, TB.agua + 0.16, TB.agua + 0.40, TB.asoma], HIP = [[bS.x - 0.02, 1.30, bS.z], [-0.42, 0.70, -1.21], [-1.20, 0.02, -1.32], [-1.78, -0.52, -1.72], [E.sale.x, -0.12, E.sale.z + 0.85]], CAB = [1.05, -0.42, -0.50, 0.0, 0.16], RUM = [-96, -96, -98, -140, -180];
  const lin = (T, X, t) => { if (t <= T[0]) return X[0]; const n = T.length; if (t >= T[n - 1]) return X[n - 1]; let i = 0; while (t > T[i + 1]) i++; const u = (t - T[i]) / (T[i + 1] - T[i]), Y = X.map(v => (Array.isArray(v) ? v : [v])), h = T[i + 1] - T[i], m = (j, c) => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (Y[b][c] - Y[a][c]) / (T[b] - T[a]); }, u2 = u * u, u3 = u2 * u, o = Y[0].map((_, c) => Y[i][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * m(i, c) + Y[i + 1][c] * (3 * u2 - 2 * u3) + h * (u3 - u2) * m(i + 1, c)); return Array.isArray(X[0]) ? o : o[0]; };
  function vuela(q) {
    const k = cl((q - TB.despega) / (TB.agua - TB.despega)), p = lin(FI, HIP, q); if (q < TB.agua) p[1] = mx(HIP[0][1], HIP[1][1], k) + 4.905 * (TB.agua - TB.despega) ** 2 * k * (1 - k); const cb = lin(FI, CAB, q), ru = lin(FI, RUM, q) * GR, es = sm(0, 0.5, k), so = sm(TB.agua + 0.30, TB.asoma, q), pt = N.patada((q - TB.agua) * 2.4, sm(TB.agua, TB.agua + 0.3, q));
    const Lg = (g, dob) => ({ ul: C.sg('L') && [0.06, -1, mx(g, 0.02, es)], ll: [0.03, -1, mx(-dob, -0.05, es)], pie: [0.08, -0.94, 0.30] }), ag = q > TB.agua + 0.1, suelta = sm(TB.agua + 0.10, TB.agua + 0.34, q);
    const brz = [H.dirs({ ua: [0.16, 0.98, 0.10], la: [-0.06, 0.99, 0.10], dir: [-0.04, 0.99, 0.10], pal: [0, -0.1, 1], puno: 0.08, hombro: [0, 0, 0.34] })];
    return { p: V(...p), Q: N.base(ru, cb, 0), pel: [0.02, 0, 0], tro: [mx(0.10, -0.06, es), 0, 0], cab: [mx(-0.25, 0.12, es) - 0.25 * so, 0, 0], pier: ag ? pt : { L: Lg(0.75, 0.9), R: Lg(-0.25, 0.35) }, L: [[1, enAro(q, 0.55, 1)], [suelta, brz[0]]], R: [[1, enAro(q, 0.55, 1)], [suelta, brz[0]]] };
  }
  // ================================================================ NADA (y, al llegar, a flote)
  const FN = q => faseNado(S, -1, q), KS = SIT.HOMBRE.fin;
  const flotaY = t => { const s = S.tu(t); return S.ola(s.x, s.z, t); };
  function nada(q) { const s = S.tu(q), ru = S.rumbo(S.tu, q) ?? Math.PI, fr = sm(TB.llega - 0.35, TB.llega + 0.25, q); return N.crol({ x: s.x, z: s.z, rumbo: ru < 0 ? ru + TAU : ru, f: FN(q), y: S.ola(s.x, s.z, q) - 0.055, amp: 1 - 0.6 * fr, respira: 1 - 0.3 * fr, cabeceo: 0.05 + 0.20 * fr }); }
  // a flote: de cara a nosotros, el agua por el pecho; una mano rema y la otra saluda
  const HUNDE = 1.265;
  // la mano izquierda se queda con el aro: lo coge por el lado que tiene más cerca
  const agarra = q => (PP, s) => { const d = donde(q), n = V(...d.n), c = V(...d.p), v = V(S.tu(q).x, c.y + 0.12, S.tu(q).z).sub(c), rad = v.addScaledVector(n, -v.dot(n)).normalize(), o = c.addScaledVector(rad, ARO.r + ARO.g * 0.25).addScaledVector(n, ARO.g * 0.95); H.en({ c: aB(o), dir: dirB(rad.clone().multiplyScalar(-0.9).addScaledVector(n, -0.25)), pal: dirB(n.clone().negate()), codo: V(0.9, -0.6, -0.1), puno: 0.42, tope: 1.0, pul: 0.2, hombro: [0, -0.14, 0.06] })(PP, s); };
  function flota(q) {
    const s = S.tu(q), w = flotaY(q), v = 0.018 * Math.sin(q * TAU * 0.55), nos = sm(TB.op[1], TB.comenta, q), sl = sm(TB.saludan - 0.05, TB.saludan + 0.30, q) * (1 - sm(TB.marca + 0.4, TB.marca + 0.9, q)), hm = V(KS.x, 0.18, KS.z), yaw = mx(0.95, 0.30, nos), re = Math.sin(q * TAU * 0.85), oy = 5.2 * Math.sin((q - TB.saludan) * TAU * 1.55) * 0.075;
    return { x: s.x, z: s.z, yaw, suelo: w - HUNDE + v - 0.0, y: yCad - 0.05, pel: [0.05, 0, 0.03 * re], tro: [mx(0.10, -0.16, nos), 0.06 * re, 0], cab: [-0.06, 0, 0.04 * Math.sin(q * 2.1)], mx: [{ mira: [[0, hm]] }, { mira: [[0, dron(q)]] }, nos], pies: { L: { ...C.pie({ x: s.x, z: s.z, yaw }, 0.17, 0.12 * re - 0.05, 0.2), th: -0.7, alza: 0.12 }, R: { ...C.pie({ x: s.x, z: s.z, yaw }, -0.17, -0.12 * re - 0.05, -0.2), th: -0.7, alza: 0.12 } }, rods: [],
      L: [[1, H.dirs({ ua: [0.72, -0.55, 0.42], la: [0.45 + 0.35 * re, -0.12, 0.85], dir: [0.45 + 0.40 * re, -0.05, 0.85], pal: [0, -1, 0], puno: 0.12 })], [sm(TB.llega + 0.5, TB.llega + 0.95, q), agarra(q)]], R: [[1, H.dirs({ ua: [0.72, -0.55, 0.42], la: [0.45 - 0.35 * re, -0.12, 0.85], dir: [0.45 - 0.40 * re, -0.05, 0.85], pal: [0, -1, 0], puno: 0.12 })], [sl, H.dirs({ ua: [0.52, 0.62, 0.42], la: [0.10 + oy, 1, 0.16], dir: [0.06 + 1.5 * oy, 1, 0.10], pal: [0, -0.05, 1], puno: -0.20, pul: -0.35, hombro: [0, 0, 0.30] })]] };
  }

  // ================================================================ qué hace en cada instante
  const pon = q => C.pon(P, q, 0), lib = q => C.libre(P, q), foto = f => { f(); return C.foto(P); };
  function mezcla(t, a, b, fa, fb) { const k = sm(a, b, t); if (k <= 0) return fa(); if (k >= 1) return fb(); const A = foto(fa), B = foto(fb); C.mezcla(P, A, B, k); }
  function actua(t) {
    const q = S.cuento(t);
    if (q !== null) {
      if (q < TB.borde) return pon(lee(q));
      if (q < TB.agacha) { return pon(tantea(q)); }
      if (q < TB.levanta + 0.1) { const k = cl((q - TB.agacha) / 0.44); if (k >= 1) return pon(ensena(q)); const a = tantea(Math.min(q, TB.agacha + 0.02)), b = ensena(q), e = sm(0, 1, k), m = C.mez(a, b, e); m.pies = { L: C.paso(a.pies.L, b.pies.L, cl(k * 1.7), 0.05), R: C.paso(a.pies.R, b.pies.R, cl(k * 1.7 - 0.6), 0.06) }; return pon(m); }
      if (q < TB.lanza - 0.5) { const k = cl((q - TB.levanta - 0.1) / 0.9), a = ensena(TB.levanta + 0.1), b = reto(q); if (k >= 1) return pon(b); const m = C.mez(a, b, sm(0, 1, k)); m.pies = { L: C.paso(a.pies.L, b.pies.L, cl(k * 1.6 - 0.6), 0.06), R: C.paso(a.pies.R, b.pies.R, cl(k * 1.6), 0.06) }; return pon(m); }
      if (q < TB.corre - 0.10) return pon(reto(q));
      if (q < TB.despega) { const a = reto(Math.min(q, TB.corre)), b = corre(q), k = sm(TB.corre - 0.10, TB.corre + 0.10, q); if (k >= 1) return pon(b); const m = C.mez(a, b, k); m.pies = { L: C.paso(a.pies.L, b.pies.L, k, 0.03), R: C.paso(a.pies.R, b.pies.R, k, 0.03) }; return pon(m); }
      return mezcla(q, TB.despega - 0.001, TB.despega + 0.14, () => pon(corre(TB.despega)), () => lib(vuela(q)));
    }
    if (t < TB.asoma + 0.30) return mezcla(t, TB.asoma - 0.06, TB.asoma + 0.30, () => lib(vuela(t)), () => lib(nada(t)));
    if (t < TB.llega + 0.90) return mezcla(t, TB.llega + 0.10, TB.llega + 0.90, () => lib(nada(t)), () => pon(flota(t)));
    return pon(flota(t));
  }
  // ================================================================ la cara
  const fm = (a, b, w) => { const o = { ...a }; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) if (n !== 'mira') o[n] = mx(a[n] || 0, b[n] || 0, w); return o; };
  const parpa = (t, sem) => { const u = (t + sem) / 2.7, i = Math.floor(u), x = (u - i - 0.2 - 0.6 * h1(i + sem)) * 2.7; return Math.max(0, 1 - Math.abs(x) / 0.085); };
  const LEE = { ancha: 0.22, cejas: 0.32, entorna: 0.10, eleva: 0.06 }, MEM = { ancha: 0.42, cejas: 0.55, parpado: 1, eleva: 0.05 }, MIEDO = { u: 0.42, abre: 0.10, cejas: 0.75, dolor: 0.45, entorna: 0.12 }, SUSTO = { abre: 0.55, cejas: 0.95, dolor: 0.65, ojoAbre: 1.0, cuello: 0.45, ancha: 0.25 }, FRIO = { ancha: 0.95, abre: 0.12, cejas: 0.5, dolor: 0.6, cuello: 0.55, entorna: 0.55 }, EXPL = { abre: 0.24, ancha: 0.62, cejas: 0.80, ojoAbre: 0.25 }, TU = { ancha: 0.10, cejas: 0.85, ojoAbre: 0.35, eleva: 0.10 }, VEN = { ceno: 0.42, ancha: 0.46, abre: 0.10, cejas: 0.10 }, ESF = { ceno: 0.72, ancha: 0.30, cierra: 0.2, entorna: 0.35 }, RISA = { ancha: 0.80, abre: 0.26, cejas: 0.45, entorna: 0.12, ojoAbre: 0.25, eleva: 0.18 };
  function gesto(t) {
    const q = S.cuento(t), d = dron(t); let f, m;
    if (q !== null) {
      const KQ = [[TB.recita - 0.06, LEE], [TB.recita + 0.30, MEM], [TB.borde - 0.10, MEM], [TB.borde + 0.22, MIEDO], [TB.toca + 0.02, MIEDO], [TB.toca + 0.14, SUSTO], [TB.toca + 0.30, FRIO], [TB.agacha + 0.12, FRIO], [TB.ensena, EXPL], [TB.mira - 0.02, EXPL], [TB.mira + 0.26, TU], [TB.lanza - 0.1, TU], [TB.lanza + 0.16, SUSTO], [TB.coge + 0.02, SUSTO], [TB.coge + 0.20, VEN], [TB.corre + 0.1, ESF]];
      let i = 0; while (i < KQ.length - 1 && q > KQ[i + 1][0]) i++; f = i >= KQ.length - 1 ? ESF : q < KQ[0][0] ? LEE : fm(KQ[i][1], KQ[i + 1][1], sm(KQ[i][0], KQ[i + 1][0], q));
      const mu = sm(TB.recita + 0.2, TB.recita + 0.5, q) * (1 - sm(TB.borde - 0.35, TB.borde - 0.1, q)), ex = sm(TB.ensena, TB.ensena + 0.2, q) * (1 - sm(TB.mira - 0.2, TB.mira, q)); f = { ...f, abre: (f.abre || 0) + mu * (0.10 + 0.10 * Math.sin(q * 21)) + ex * 0.13 * Math.sin(q * 23), u: (f.u || 0) + mu * 0.18 * (0.5 + 0.5 * Math.sin(q * 13)), cierra: mu * Math.max(0, Math.sin(q * 16 + 1)) * 0.4 };
      const pg = L.G.localToWorld(V(mx(-0.10, 0.10, frac(q * 0.55)), 0.05 - 0.05 * Math.sin(q * 1.4), -0.03));
      m = q < TB.borde ? mira(pg) : q < TB.agacha + 0.2 ? mira(V(pieA.x, agua(q), 0.32)) : q < TB.mira - 0.08 ? mira(cara0(q).lerp(pg, 0.30 * Math.max(0, Math.sin((q - TB.ensena) * 6)))) : q > TB.coge - 0.12 && q < TB.coge + 0.10 ? mira(V(...donde(q).p)) : q > TB.corre ? mira(V(-3, 0.5, -1.4)) : mira(d);
    } else { const nd = 1 - sm(TB.llega + 0.2, TB.llega + 0.7, t), so = sm(TB.op[0], TB.saludan, t); f = fm(fm(VEN, RISA, 0.35 + 0.65 * so), { u: 0.30, abre: 0.30, entorna: 0.30 }, nd); m = nd > 0.5 ? [0, 0.1] : mira(t < TB.op[1] ? V(KS.x, 0.2, KS.z) : d); }
    f.parpado = Math.max(f.parpado || 0, parpa(q ?? t, 3)); f.mira = m; CARA.set(f); sonrie(q !== null ? 0.25 * (q < TB.borde ? 1 : 0) + 0.45 * sm(TB.coge + 0.1, TB.coge + 0.25, q) * (1 - sm(TB.corre, TB.corre + 0.2, q)) : 0.85 * sm(TB.llega + 0.4, TB.saludan, t));
  }
  // ================================================================ el libro: en la mano… por los aires… y en las tablas
  const CAE = { x: bC.x + 0.34, y: PISO + 0.020, z: bC.z - 1.55 }, tL = TB.libro + 0.10, tC = tL + 0.72; let suelta0 = null;
  function libro(t) {
    const q = S.cuento(t); let abre = 1, pasa = 0, aire = 0;
    if (q !== null && q < tL) { const b = libroDe(); L.G.position.copy(b.p); L.G.quaternion.copy(b.Q); pasa = q > TB.pasa && q < TB.pasa + 0.46 ? sm(0, 1, (q - TB.pasa) / 0.46) : 0; abre = 1 - 0.10 * sm(TB.recita, TB.recita + 0.5, q); }
    else { if (!suelta0) { const v = foto(() => pon(reto(tL))); void v; suelta0 = libroDe(); actua(t); } const k = cl((t - tL) / (tC - tL)), p = suelta0.p.clone().lerp(V(CAE.x, CAE.y, CAE.z), k); p.y += 4.905 * (tC - tL) ** 2 * k * (1 - k); const Qf = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.55, 'YXZ')); Qf.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.4)); const Q = suelta0.Q.clone().slerp(Qf, sm(0.1, 1, k)); Q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -TAU * (1 - k) * k * 1.6)); L.G.position.copy(p); L.G.quaternion.copy(k >= 1 ? Qf : Q); aire = k < 1 ? Math.sin(Math.PI * k) : 0; abre = k < 1 ? 0.75 + 0.25 * Math.sin(t * 17) : 1; }
    L.set({ abre, pasa, aire, t }); L.G.visible = true;
  }
  // los manguitos se le salen al zambullirse: se quedan flotando donde ha entrado
  const FL = [0, 1].map(i => { const m = new THREE.Mesh(manguitoGeo(THREE), manguitoMat(THREE)); m.castShadow = true; m.name = 'manguito_suelto_' + i; G.add(m); return m; });
  function sueltos(t) { FL.forEach((m, i) => { const t0 = TB.agua + 0.62 + 0.16 * i, v = t > TB.agua + 0.3 && t < TB.cambio; m.visible = v; if (!v) return; const k = t - t0, x = [-1.15, -1.72][i] - 0.05 * Math.max(0, k), z = [-0.78, -0.92][i] + 0.045 * Math.max(0, k), y = S.ola(x, z, t) + (k < 0 ? -0.35 * cl(-k / 0.3) : 0.10 * Math.exp(-k / 0.30) * Math.sin(k * 15)) + 0.012; m.position.set(x, y, z); m.rotation.set(Math.PI / 2 + 0.10 * Math.sin(t * 2 + i), 0, [0.7, -0.5][i] + 0.10 * Math.sin(t * 1.3 + i * 2)); }); }

  function set(t, cam) {
    const q = S.cuento(t), dentro = q === null; for (const m of MAN) m.visible = !dentro || t < TB.agua + 0.12; TRAJE.U.uMoja.value = CHA.U.uMoja.value = dentro ? 1 : 0;
    actua(t); libro(t); gesto(t); sueltos(t);
    const px = 960 / (Math.max(0.5, cam.position.distanceTo(deB(ojosB()))) * Math.tan(cam.fov * GR / 2)); CARA.fino(px > 230);
  }
  // ================================================================ la espuma y las ondas que deja en el agua
  function espuma(t) {
    const o = []; if (t > TB.toca - 0.02 && t < TB.toca + 2.6) { const k = t - TB.toca; o.push({ x: pieA.x, z: 0.345, rx: 0.06 + 0.62 * k, rz: 0.06 + 0.62 * k, rot: 0, tipo: 2, k: 1.0 * Math.exp(-k / 0.9), f: 0.2, n: 3 }); }
    if (t >= TB.agua - 0.02 && t < TB.agua + 3.5) { const k = t - TB.agua, x = -1.45, z = -1.32; o.push({ x, z, rx: 0.35 + 1.15 * sm(0, 0.5, k) + 0.25 * k, rz: 0.30 + 0.95 * sm(0, 0.5, k) + 0.25 * k, rot: 0.1, tipo: 0, k: 1.15 * Math.exp(-k / 1.3), f: k * 0.6 }, { x, z, rx: 0.3 + 2.3 * sm(0, 1.4, k), rz: 0.3 + 2.1 * sm(0, 1.4, k), rot: 0, tipo: 1, k: 0.9 * Math.exp(-k / 0.9), f: k }, { x, z, rx: 0.4 + 1.5 * k, rz: 0.4 + 1.5 * k, rot: 0, tipo: 2, k: 1.3 * Math.exp(-k / 1.4), f: k, n: 3 }); }
    if (S.cuento(t) === null) { const s = S.tu(t), r = S.rumbo(S.tu, t), nd = r === null ? 0 : 1 - sm(TB.llega + 0.1, TB.llega + 0.8, t); if (t > TB.asoma - 0.1 && nd > 0) { const c = Math.cos(r), n = Math.sin(r); o.push({ x: s.x - n * 1.05, z: s.z - c * 1.05, rx: 0.26, rz: 0.42, rot: r, tipo: 0, k: 0.95 * nd, f: t * 2.3 }, { x: s.x + n * 0.35, z: s.z + c * 0.35, rx: 0.42, rz: 0.60, rot: r, tipo: 1, k: 0.5 * nd, f: t }); for (let j = 1; j <= 7; j++) { const u = t - j * 0.22, p = S.tu(u); if (u > TB.asoma) o.push({ x: p.x - n * 1.1 + 0.10 * Math.sin(j * 9), z: p.z - c * 1.1, rx: 0.24 + 0.07 * j, rz: 0.30 + 0.04 * j, rot: r, tipo: 0, k: 0.62 * nd * Math.exp(-j / 3.2), f: j * 0.7 }); } }
      if (t > TB.llega + 0.3) { const k = sm(TB.llega + 0.3, TB.llega + 0.9, t), f = t * 0.55; o.push({ x: s.x, z: s.z, rx: 0.36, rz: 0.30, rot: 0, tipo: 1, k: 0.55 * k, f }, { x: s.x, z: s.z, rx: 0.5 + 0.6 * frac(f), rz: 0.5 + 0.6 * frac(f), rot: 0, tipo: 2, k: 0.6 * k * (1 - frac(f)), f: 0, n: 2 }); } }
    return o;
  }
  const ancla = (n) => { if (n === 'elCabeza') return deB(P._local('head').add(V(0, 0.19, 0.0).applyQuaternion(P._qCuerpo('head')))).toArray(); if (n === 'elLibro') return L.G.position.toArray(); if (n === 'elPie') { const f = P._local('foot.R').add(V(0, -0.035, 0.20).applyQuaternion(P._qCuerpo('foot.R'))); return deB(f).toArray(); } return null; };
  return { G, set, espuma, ancla, P, C, H, L, CARA, KQ: null, mide: () => ({ mano: [H.err.L, H.err.R].map(v => +(v * 1000).toFixed(1)) }) };
}
