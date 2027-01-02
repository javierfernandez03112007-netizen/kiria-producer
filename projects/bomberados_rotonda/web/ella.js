// LA OPOSITORA, sentada en la terraza con su temario: lee, subraya, pasa la hoja y dice que sí a todo («lo reconoces TODO»)… Cierra el libro: «¿cuánto RECUERDAS?» Y se queda en blanco. Luego aparta el libro, enciende el móvil y se pregunta: falla, se corrige y acierta.
//   const A = await makeElla(THREE, R, ctx) → { G, set(t, cam), ancla('opositora' | 'cabeza', t) }      TODO es función pura de t
import { cl, mx, sm, kf } from './estado.js';
import { makePersona } from './hombre_cuerpo.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { gestos, caras, entre } from './gestos.js';
import { peloElla } from './peinados.js';
import { h1, ELLA, ACERA, MESA } from './sitios.js';
const GR = Math.PI / 180, TAU = Math.PI * 2;
export async function makeElla(THREE, R, ctx) {
  const { S, T, M } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), ME = M.mesa; G.name = 'ella';
  const Q = await makePersona(THREE, R, { cuerpo: 'mujer', manga: 'larga', piel: 0xa87a63, tela: 0xc98a1c, pantalon: 0x2b3a55, bajo: 0.885, holgura: 0.022, cae: 0.05, pelo: peloElla(THREE), entero: true, zapato: [0.82, 0.80, 0.76], suela: [0.9, 0.89, 0.86],
    cara: { json: './dentro_ella_cara.json', clave: 'ella', by: 0.0627, luz: 1.5, sudor: 0, barba: 0, arrugas: 0.14, ceja: [0.014, 0.008, 0.005], cejaG: 0.74, labio: [0.98, 0.50, 0.48], iris: [[0.022, 0.026, 0.012], [0.105, 0.092, 0.042]], pelo: [[0.013, 0.0065, 0.0036], [0.115, 0.056, 0.027]], tela: [0.57, 0.25, 0.012] } });
  const { P, cara: CARA } = Q, C = makeCuerpo(THREE, R), H = makeManos(THREE, C, P), Z = gestos(THREE, H); G.add(P.G); P.G.traverse(o => { o.frustumCulled = false; });
  const aB = p => P.mesh.worldToLocal(p.clone()), deB = p => P.mesh.localToWorld(p.clone()), ojosB = () => P._local('head').add(CARA.ojos.clone().applyQuaternion(P._qCuerpo('head')));
  const mira = (p, tg = 0.46, ts = 0.30) => { const d = aB(p).sub(ojosB()).applyQuaternion(P._qCuerpo('head').invert()); return [cl(Math.atan2(d.x, d.z), -tg, tg), cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -ts - 0.10, ts)]; };
  const b = { x: ELLA.x, z: ELLA.z, yaw: ELLA.yaw * GR }, HC = ELLA.asiento + 0.085, m = (x, y, z) => ME.m(x, y, z), dM = (x, y, z) => V(x, y, z).applyQuaternion(ME.ME.quaternion);      // un punto y una dirección de la mesa (x, su derecha; z, hacia ella), en el mundo
  // una mano en la mesa: dónde está su centro (marco de la mesa), hacia dónde van los dedos, hacia dónde mira la palma
  const enM = (s, p, dir, pal, o = {}) => H.en({ c: () => aB(m(...(typeof p === 'function' ? p() : p))), dir: () => aB(m(0, 0, 0).add(dM(...dir))).sub(aB(m(0, 0, 0))).normalize(), pal: () => aB(m(0, 0, 0).add(dM(...pal))).sub(aB(m(0, 0, 0))).normalize(), codo: V(s === 'L' ? 0.9 : -0.9, -0.75, -0.25), puno: 0.18, tope: 1.25, ...o });
  const XR = [0.033, 0.150], ZR = MESA.d - 0.435 - 0.014;                                               // la raya de «C · GASES»: de x a x, y su z en la mesa (sobre la página derecha)
  // «ni idea»: los hombros arriba y las dos palmas al aire
  const niIdea = c => H.dirs({ ua: [0.52, -0.86, 0.42], la: [0.86, 0.72 + 0.05 * Math.sin(c * 3.1), 0.52], dir: [0.80, 0.42, 0.42], pal: [-0.10, 0.80, 0.60], puno: 0.10, hombro: [0, 0.10, 0.10] });
  const raya = c => { const k = sm(ME.RAY[0], ME.RAY[1], c); return [mx(XR[0], XR[1], k), ZR]; };
  function postura(c, t) {
    const re = Math.sin(c * 1.5), lee = 1 - sm(TB.cierra + 0.16, TB.cierra + 0.60, c), L = ME.libro(t), dedo = entre(c, TB.lee - 0.9, TB.subr - 0.12, 0.3, 0.14), sub = entre(c, TB.subr - 0.20, ME.RAY[1] + 0.06, 0.18, 0.2), pa = entre(c, ME.PASA[0] - 0.24, ME.PASA[1] + 0.05, 0.22, 0.25), ci = entre(c, TB.cierra - 0.24, TB.cierra + 0.36, 0.22, 0.3), bl = entre(c, TB.blanco - 0.05, TB.aparta - 0.25, 0.3, 0.3), ap = entre(c, TB.aparta - 0.24, TB.aparta + 0.46, 0.22, 0.25);
    const toc = (a, d = 0.10) => entre(c, a - 0.34, a + d, 0.30, 0.28), t0 = toc(TB.enciende - 0.02), t1 = toc(TB.mal - 0.10, 0.16), movil = sm(TB.aparta + 0.15, TB.aparta + 0.75, c), sies = entre(c, ME.PASA[1] - 0.05, TB.cierra - 0.25, 0.2, 0.2);
    const q = { ...b, suelo: ACERA, y: HC + 0.004 * re, pel: [-0.06, 0, 0], tro: [mx(0.16, 0.30, lee) + 0.06 * movil + 0.01 * re - 0.12 * bl, 0.05 * re * 0.4, 0.015 * re], cab: [0.13 * sies * Math.sin((c - ME.PASA[1]) * TAU * 1.9) * (c > ME.PASA[1] - 0.05 ? 1 : 0), 0, 0.03 * re + 0.10 * bl * Math.sin((c - TB.blanco) * 3)], rods: [] };
    q.pies = { L: C.pie(b, 0.13, 0.40, 0.10), R: C.pie(b, -0.12, 0.26, -0.12) };
    const pag = m(0.10, 0.02, MESA.d - 0.50), CAMX = dron(t); q.mira = [[-9, pag], [ME.PASA[1] - 0.05, CAMX, 0.35], [TB.cierra - 0.18, m(0, 0.02, MESA.d - 0.43), 0.25], [TB.blanco - 0.14, CAMX, 0.30], [TB.aparta - 0.20, m(0.1, 0.02, MESA.d - 0.43), 0.25], [TB.aparta + 0.30, ME.ancla('movil'), 0.35]];
    // la izquierda: en la hoja; pasa la página; cierra la tapa; y luego, quieta en la mesa
    const IZ = enM('L', [-0.215, 0.030, 0.165], [0.55, 0, -0.85], [0.15, -1, 0], { puno: 0.14 }), desc = enM('L', [-0.235, 0.032, 0.330], [0.85, 0, -0.50], [0.10, -1, 0], { puno: 0.24 });
    const pasaL = enM('R', () => { const a = Math.PI * L.pasa; return [0.19 * Math.cos(a) + 0.01, 0.045 + 0.17 * Math.sin(a), MESA.d - 0.47]; }, [-0.25, 0.25, -1], [-0.6, -0.8, 0], { puno: 0.30 });
    const cierraL = H.en({ c: () => aB(ME.borde().add(V(0, 0.030, 0))), dir: () => aB(m(0, 0, 0).add(dM(0.9, 0.15, -0.5))).sub(aB(m(0, 0, 0))).normalize(), pal: () => aB(m(0, 0, 0).add(dM(mx(0.9, 0.1, L.abre < 0.5 ? 1 : 0), -0.8, 0))).sub(aB(m(0, 0, 0))).normalize(), codo: V(0.9, -0.6, -0.2), puno: 0.22, tope: 1.3 });
    q.L = [[1, desc], [lee, IZ], [ci, cierraL], [bl, niIdea(c)]];
    // la derecha: con el subrayador; aparta el libro; y el índice, en la pantalla
    const [xr, zr] = raya(c), pluma = enM('R', [xr + 0.062, 0.058, zr + 0.060], [-0.62, -0.30, -0.72], [-0.70, -0.60, 0.25], { puno: 0.55, pul: 0.4 }), repR = enM('R', [0.245, 0.034, 0.300], [-0.55, 0, -0.85], [-0.15, -1, 0], { puno: 0.28 });
    const aparta = enM('R', () => [mx(ME.P1.x + 0.12, ME.P2.x + 0.13, L.ap), 0.062, MESA.d - 0.43 + 0.03], [-0.45, 0, -0.9], [0.1, -1, 0], { puno: 0.08 });
    const toque = (W, lejos) => { const W2 = () => aB(W().add(dM(0.020, -0.026, 0))), hacia = () => aB(W()).sub(aB(m(0.10, 0.12, 0.36))).normalize(); return H.en({ c: () => W2().addScaledVector(hacia(), -0.120 - lejos), dir: hacia, pal: () => aB(m(0, 0, 0).add(dM(-0.35, -1, 0))).sub(aB(m(0, 0, 0))).normalize(), codo: V(-0.9, -0.9, -0.1), puno: 0.90, indice: true, tope: 1.25 }); };
    const gl = a => 0.045 * (1 - sm(a - 0.10, a - 0.01, c)) + 0.05 * sm(a + 0.05, a + 0.2, c);
    q.R = [[1, repR], [Math.max(dedo, sub), pluma], [pa, pasaL], [bl, niIdea(c + 0.4)], [ap, aparta], [t0, toque(() => ME.ancla('movil'), gl(TB.enciende - 0.02))], [t1, toque(() => ME.ancla('opcion1'), gl(TB.mal - 0.10))]];
    return { q, lee, sub: Math.max(dedo, sub), bl, movil };
  }
  let camU = null; const dron = () => (camU ? camU.position.clone() : V(-5.2, 1.9, 9.0));
  const LEE = { ceno: 0.10, abre: 0.05 }, SIS = { son: 0.55, cejas: 0.35, ancha: 0.15, sonrie: 0.55 }, BLAN = { abre: 0.34, cejas: 0.95, ojoAbre: 0.85, dolor: 0.15 }, SERIA = { ceno: 0.28, abre: 0.05 }, UY = { dolor: 0.45, abre: 0.25, cejas: 0.5, ancha: 0.3 }, BIEN = { sonrie: 1.0, cejas: 0.6, abre: 0.25, dientes: 0.5, ancha: 0.35 };
  function set(t, cam) {
    const c = S.cuento(t); camU = cam || camU; const D = postura(c, t), q = D.q; if (window.POSO) Object.assign(q, window.POSO({ t, c, P, C, H, V, GR, S, T, q, aB, Z, enM })); C.pon(P, q, c);
    const f = { ...caras(c, [[-9, LEE], [ME.PASA[1] - 0.05, SIS, 0.25], [TB.cierra - 0.1, LEE, 0.2], [TB.blanco - 0.06, BLAN, 0.22], [TB.aparta - 0.1, SERIA, 0.25], [TB.mal, UY, 0.12], [TB.mal + 0.9, SERIA, 0.3], [TB.bien - 0.2, BIEN, 0.25]]) }; delete f.son;
    const pag = m(0.05 + 0.12 * ((c * 0.9) % 1), 0.02, MESA.d - 0.50), W = D.bl > 0.3 && (c - TB.blanco) % 1.6 > 0.75 ? V(...ME.m(0.9, 2.2, -2).toArray()) : c > ME.PASA[1] && c < TB.cierra - 0.15 || D.bl > 0.1 ? dron() : D.movil > 0.4 ? ME.ancla('movil') : pag; f.mira = mira(W); const u = (c + 5) / 2.7, i = Math.floor(u); f.parpado = Math.max(0, 1 - Math.abs((u - i - 0.2 - 0.6 * h1(i + 77)) * 2.7) / 0.08); CARA.set(f); if (Q.tension) Q.tension(0);
    // el subrayador, entre los dedos mientras subraya; antes y después, en la mesa
    if (D.sub > 0.02 && c < TB.repa + 1) { const [xr, zr] = raya(c), k = D.sub, SU = ME.SUB, p0 = SU.position.clone(), q0 = SU.quaternion.clone(), p1 = V(xr + 0.004, ME.H0 + 0.0215 + 0.012 * (1 - sm(ME.RAY[0] - 0.08, ME.RAY[0], c)), zr), q1 = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0.42, 0.72, 0.55).normalize()); SU.position.copy(p0.lerp(p1, k)); SU.quaternion.copy(q0.slerp(q1, k)); SU.updateMatrixWorld(true); }
    void kf; void mx;
  }
  const ancla = n => { if (n === 'opositora') return deB(ojosB()); if (n === 'cabeza' || n === 'cabeza_ella') return deB(P._local('head').add(V(0, 0.22, 0))); return null; };
  return { G, P, C, H, Z, set, ancla };
}
