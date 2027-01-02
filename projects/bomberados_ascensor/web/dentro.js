// LOS DOS DE DENTRO de la cabina: ella, de granate; él, de camisa clara. Golpean el cristal mientras baja («¡que hay alguien!»); con «quieren LUZ» miran al techo (sigue encendida) y él da el visto bueno; y al final, a un palmo de la 3.ª, piden que les abran.
// Van colgados de la cabina: suben y bajan con ella.      const D = await makeDentro(THREE, R, ctx) → { set(t, cam), ancla('dentro' | 'dentro2', t) }      Función pura de t
import { cl, sm } from './estado.js';
import { makePersona } from './hombre_cuerpo.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { gestos, caras, entre } from './gestos.js';
import { peloEl, peloElla } from './peinados.js';
import { h1 } from './sitios.js';
const GR = Math.PI / 180;
export async function makeDentro(THREE, R, ctx) {
  const { S, T, SIT, M } = ctx, TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), { x0 } = SIT.CAB, caja = M.cabina ? M.cabina.C : new THREE.Group();
  const QA = await makePersona(THREE, R, { cuerpo: 'mujer', manga: 'larga', piel: 0xa87a63, tela: 0x8e1f22, pantalon: 0x26324a, bajo: 0.885, holgura: 0.020, cae: 0.05, pelo: peloElla(THREE), entero: true, zapato: [0.70, 0.68, 0.64], suela: [0.85, 0.84, 0.80],
    cara: { json: './dentro_ella_cara.json', clave: 'ella', by: 0.0627, luz: 2.6, sudor: 0, barba: 0, arrugas: 0.14, ceja: [0.014, 0.008, 0.005], cejaG: 0.74, labio: [0.98, 0.50, 0.48], iris: [[0.022, 0.026, 0.012], [0.105, 0.092, 0.042]], pelo: [[0.013, 0.0065, 0.0036], [0.115, 0.056, 0.027]], tela: [0.27, 0.02, 0.02] } });
  const QE = await makePersona(THREE, R, { cuerpo: 'hombre', manga: 'larga', piel: 0x94705a, vello: 0.14, tela: 0xb9c9d6, tela2: 0x6f8fae, rayas: 0.060, pantalon: 0x3a3d42, bajo: 0.885, holgura: 0.012, cae: 0.03, pelo: peloEl, entero: true, zapato: [0.05, 0.045, 0.04], suela: [0.03, 0.03, 0.03],
    cara: { json: './dentro_el_cara.json', clave: 'el', by: 0.0739, luz: 2.6, sudor: 0.06, barba: 0.55, arrugas: 0.40, ceja: [0.006, 0.004, 0.003], cejaG: 1.0, labio: [0.93, 0.62, 0.60], iris: [[0.030, 0.014, 0.007], [0.115, 0.052, 0.022]], pelo: [[0.0050, 0.0033, 0.0025], [0.030, 0.018, 0.011]], tela: [0.48, 0.58, 0.67] } });
  const gente = [{ Q: QA, x: x0 + 0.42, z: 0.67, yaw: -80, f: 0, an: 0.15 }, { Q: QE, x: x0 + 0.60, z: 1.21, yaw: -100, f: 1.7, an: 0.18 }];
  for (const g of gente) { g.P = g.Q.P; g.C = makeCuerpo(THREE, R); g.H = makeManos(THREE, g.C, g.P); g.Z = gestos(THREE, g.H); g.b = { x: g.x, z: g.z, yaw: g.yaw * GR }; g.yC = g.P._techo(0, 0.6, 0, 0) + g.P.rest['upperleg01.L'].h.y - g.P.rest.root.h.y - 0.014; caja.add(g.P.G); g.P.G.traverse(o => { o.frustumCulled = false; }); }
  const MIEDO = { abre: 0.55, ojoAbre: 0.85, cejas: 0.75, dolor: 0.60, ancha: 0.15 }, UF = { abre: 0.10, cejas: 0.55, dolor: 0.40 }, ALIV = { sonrie: 0.60, cejas: 0.45, abre: 0.08 }, EH = { abre: 0.28, cejas: 0.60, ojoAbre: 0.35, ancha: 0.2 };
  function set(t, cam) {
    const c = S.cuento(t); caja.updateMatrixWorld(true); const miedo = c < T.no2 ? 1 : 1 - sm(T.no2, T.no2 + 0.5, c), luz = entre(c, T.los3 - 0.1, TB.candado + 0.6, 0.3, 0.4), pide = sm(TB.palmo, TB.palmo + 0.4, c) * (c < TB.cae9 + 2 ? 1 : 0), y = S.cab(t), CM = cam ? cam.position.clone() : V(24, y + 1, 0);
    for (const g of gente) {
      const { P, H, Z, b, C, Q } = g, w = Math.sin(c * 1.7 + g.f), go = f => { const u = ((c * 2.1 + f + g.f) % 1 + 1) % 1; return 0.14 * sm(0.25, 0.60, u) * (1 - sm(0.78, 0.94, u)); }, gp = Math.min(1, miedo + pide * 0.9);
      const palma = (s, f) => { const k = s === 'L' ? 1 : -1, d = go(f) * gp; return H.en({ c: () => P.mesh.worldToLocal(caja.localToWorld(V(x0 + 0.048 + d, 1.26 + (s === 'L' ? 0.07 : -0.02) + 0.3 * d, g.z - k * g.an))), dir: V(k * 0.10, 1, 0.20), pal: V(0, 0.05, 1), codo: V(k * 0.6, -1, 0), puno: 0.06, tope: 1.3 }); };
      const mi = [[-9, V(25, SIT.N[3] + 1.4, -0.6)], [T.los3, caja.localToWorld(V(x0 + 0.5, 2.15, 0.9)), 0.4], [TB.luz + 0.5, V(24, y + 1.5, -0.2), 0.4], [TB.cae, V(25, y - 3, -2), 0.4], [TB.palmo, V(24, y + 1.3, -3), 0.4]];
      C.pon(P, { x: b.x, z: b.z, yaw: b.yaw + 0.05 * w, suelo: 0, y: g.yC - 0.03 - 0.02 * miedo, pel: [0.03, 0, 0.02 * w], tro: [0.05 + 0.05 * miedo, 0.06 * w * miedo, 0.02 * w], cab: [0, 0, 0.04 * w], rods: [], pies: { L: C.pie(b, 0.11, 0.05, 0.15), R: C.pie(b, -0.11, -0.04, -0.15) }, mira: mi, L: [[1, Z.rel], [gp, palma('L', 0)], [luz * (g.f ? 0 : 1), Z.apunta('L', () => caja.localToWorld(V(x0 + 0.52, 2.3, 0.9)), { largo: 0.44 })]], R: [[1, Z.rel], [gp, palma('R', 0.5)], [luz * (g.f ? 1 : 0), Z.ok]] }, t);
      const f = caras(c, [[-9, MIEDO], [T.no2 + 0.1, UF, 0.4], [T.los3, ALIV, 0.3], [TB.cae, UF, 0.4], [TB.palmo, EH, 0.3]]), o = { ...f }; if (gp > 0.5) o.abre = (o.abre || 0) * (0.55 + 0.45 * Math.abs(Math.sin(c * 7 + g.f))); const hq = P._qCuerpo('head'), e = P.mesh.worldToLocal((miedo > 0.5 || pide > 0.5 ? CM : V(25, y + 1.2, -0.5)).clone()).sub(P._local('head').add(Q.cara.ojos.clone().applyQuaternion(hq))).applyQuaternion(hq.clone().invert());
      o.mira = [cl(Math.atan2(e.x, e.z), -0.42, 0.42), cl(Math.atan2(e.y, Math.hypot(e.x, e.z)), -0.30, 0.24)]; const u = (c + g.f * 1.3 + 2) / 2.6, i = Math.floor(u); o.parpado = Math.max(0, 1 - Math.abs((u - i - 0.2 - 0.6 * h1(i + 11 + g.f)) * 2.6) / 0.08); Q.cara.set(o); if (Q.tension) Q.tension(0);
    }
  }
  const ancla = n => { const g = n === 'dentro' ? gente[0] : n === 'dentro2' ? gente[1] : null; return g ? g.P.mesh.localToWorld(g.P._local('head').add(g.Q.cara.ojos.clone().applyQuaternion(g.P._qCuerpo('head')))) : null; }; return { set, ancla, gente };
}
