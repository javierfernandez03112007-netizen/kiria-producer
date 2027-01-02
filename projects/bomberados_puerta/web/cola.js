// LA COLA: 68 opositores con el MISMO traje, cada uno empujando la espalda del de delante. Cuando ELLA para, paran (una ola hacia atrás, un paso); al abrirse la puerta se quedan de piedra y lo celebran; y con «otra forma», cada uno corre a su tótem o a mirar.
//   const Q = await makeCola(THREE, R, ctx) → { G, set(t, cam), ancla('cola' | 'cola_0'… , t), Z (la simulación: cola_mueve.js) }      TODO es función pura de t
import { cl, mx, sm } from './estado.js';
import { makeMultitud } from './multitud.js';
import { mueve } from './cola_mueve.js';
import { h1 } from './sitios.js';
export async function makeCola(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, n = SIT.COLA.n, X = await makeMultitud(THREE, R, { cerca: 6, lejos: n + 2 }), hT = SIT.hT, ATRAS = 1.60, CL = X.CL, DA = 1.12;      // DA: lo que tarda cada uno en dar los dos pasos atrás
  const Z = mueve({ S, SIT, n, inicio: i => SIT.enCola(i * SIT.COLA.sep + ATRAS) }), sem = Array.from({ length: n }, (_, i) => h1(i * 7 + 3));
  const SUYO = Z.papel.map(p => (/solo|duelo|batalla/.test(p.q) ? SIT.TOTEMS.map((q, j) => [q.n === p.q ? Math.hypot(q.x - p.x, q.z - p.z) : 99, j]).sort((a, b) => a[0] - b[0])[0][1] : -1));      // a qué tótem juega cada uno
  const LODC = (q, cam) => { const dx = q.x - cam.position.x, dz = q.z - cam.position.z, dy = 1 - cam.position.y; return dx * dx + dz * dz + dy * dy < 36; };
  // lo que hace cada uno cuando ya ha llegado: [ciclo, fase]
  function quieto(i, t, p) {
    const u = (c, d = 0) => [c, t / CL[c].T + sem[i] + d]; if (SUYO[i] >= 0) { const q = S.SUBE[SUYO[i]], ya = q[0] + q[1]; return { a: u('esta'), b: u('toca'), k: sm(ya - 0.16, ya + 0.22, t) }; }      // los que juegan: esperan a que suba su tótem, y a tocar
    const gri = p.q === 'publico' || p.q === 'mira1' ? sm(TB.directo - 0.35 + 0.25 * sem[i], TB.directo + 0.05 + 0.25 * sem[i], t) * (1 - sm(TB.prueba + 0.3 + 0.5 * sem[i], TB.prueba + 0.9 + 0.5 * sem[i], t)) : 0, cel = i % 3 ? 'celebra' : 'aplaude'; return { a: u('esta'), b: u(cel), k: gri };
  }
  function uno(i, t) {
    const c = S.cuento(t), ola = 0.045 * i, emp = ['empuja', c * 0.675 - 0.03 * i], s0 = i * SIT.COLA.sep, tp = TB.para + 0.10 + ola, esta = ['esta', t / CL.esta.T + sem[i]];
    if (c < tp || t > TB.cambio) return { ...SIT.enCola(s0), a: emp };
    if (t < TB.corre || Z.en(i, t).v < 0.02 && t < TB.corre + 0.6) {
      const k = sm(tp, tp + DA, t), q = SIT.enCola(s0 + ATRAS * k), an = ['anda', -ATRAS * k / CL.anda.d * 1.25 + 0.25 * (i % 2)]; if (t < tp + 0.26) return { ...q, a: emp, b: an, k: sm(tp, tp + 0.26, t) }; if (t < tp + DA) return { ...q, a: an, b: esta, k: sm(tp + DA - 0.34, tp + DA - 0.02, t) };
      // se abre la puerta: «¿cómo?»… y lo celebran
      const t1 = TB.tira + 0.15 + 0.30 * sem[i] + 0.012 * i, dud = i % 2 ? sm(t1, t1 + 0.3, t) * (1 - sm(TB.abierta + 0.35, TB.abierta + 0.65, t)) : 0, fi = TB.abierta + 0.50 + 0.35 * sem[i] + 0.01 * i, ce = sm(fi, fi + 0.25, t) * (1 - sm(TB.corre - 0.25, TB.corre - 0.02, t)) * (i % 4 === 3 ? 0 : 1), cel = i % 3 ? 'celebra' : 'aplaude';
      return dud > ce ? { ...q, a: esta, b: ['duda', t / CL.duda.T + sem[i]], k: dud } : { ...q, a: esta, b: [cel, t / CL[cel].T + sem[i]], k: ce };
    }
    const q = Z.en(i, t), v = q.v, fc = ['corre', q.s / CL.corre.d + sem[i]], fa = ['anda', q.s / CL.anda.d + sem[i]], e = quieto(i, t, Z.papel[i]), o = { x: q.x, z: q.z, yaw: q.yaw };
    if (v > 1.5) return { ...o, a: fa, b: fc, k: sm(1.5, 2.1, v) }; if (v > 0.12) return { ...o, a: e.a, b: fa, k: sm(0.12, 0.70, v) }; return { ...o, ...e };
  }
  function set(t, cam) { X.empieza(); for (let i = 0; i < n; i++) { const q = uno(i, t); X.pon({ ...q, y: hT(q.x, q.z), cerca: LODC(q, cam), esc: 0.985 + 0.03 * sem[i] }); } for (const q of ctx.M.manguera ? ctx.M.manguera.gente(t) : []) X.pon({ ...q, cerca: LODC(q, cam) }); X.fin(); }
  const ancla = (k, t) => { if (k === 'cola') { const q = uno(22, t); return [q.x, 1.0, q.z]; } const m = /^cola_(\d+)$/.exec(k); if (m) { const q = uno(+m[1], t); return [q.x, 1.6, q.z]; } return null; };
  return { G: X.G, set, ancla, X, Z, uno };
}
