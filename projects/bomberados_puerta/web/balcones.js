// LOS VECINOS DE LOS BALCONES: la vida de la calle. En el primer piso, a la izquierda de la puerta (por debajo del fuego y lejos del humo), ella lo graba con el móvil y él, con los puños, les hace el gesto de TIRAR;
// cuando el vecino sale, los dos miran cómo entrenan y él aplaude. En la columna del bar, otros dos. Personas del kit: a 11 m o más del dron. Solo se mueven (y se pintan) cuando salen en cuadro.
//   const M = await makeBalcones(THREE, R, ctx) → { G, set(t, cam) }      TODO es función pura de t
import { mx, sm } from './vecino_util.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
export async function makeBalcones(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, GR = Math.PI / 180; G.name = 'balcones';
  const yP = n => SIT.FACHADA.bajo + (n - 1) * SIT.FACHADA.alto + 0.012, on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);
  // x, z · planta · yaw (grados) · semilla y ropa · qué hace antes del rescate (a) y después (b)
  const D = [
    { x: -2.02, z: 0.72, n: 1, yaw: 48, seed: 42, op: { cuerpo: 'hombre_ancho', manga: 'corta', abrigo: false, arriba: 0xd8d4cc, abajo: 0x3a3a3c, pelo: 0x5e5b57, movil: false }, a: 'tira', b: 'aplaude' },
    { x: -3.30, z: 0.74, n: 1, yaw: 30, seed: 31, op: { cuerpo: 'mujer', pelo_largo: true, manga: 'corta', abrigo: false, arriba: 0xb5473c, abajo: 0x2b3954 }, a: 'graba', b: 'graba' },
    { x: -9.95, z: 0.72, n: 1, yaw: 34, seed: 64, op: { cuerpo: 'mujer', pelo_largo: true, manga: 'larga', abrigo: false, arriba: 0x2f6a7a, abajo: 0x1e2433, movil: false }, a: 'aplaude', b: 'aplaude' },
    { x: -9.30, z: 0.72, n: 2, yaw: 30, seed: 53, op: { cuerpo: 'hombre', manga: 'corta', abrigo: false, arriba: 0xe0b23c, abajo: 0x39424d }, a: 'graba', b: 'graba' }];
  const C = makeCuerpo(THREE, R);
  for (const d of D) {
    const P = d.P = R.curioso({ seed: d.seed, ...d.op }); G.add(P.G); d.b0 = { x: d.x, z: d.z, yaw: d.yaw * GR }; d.H = makeManos(THREE, C, P); d.c = V(d.x, yP(d.n) + 1.0, d.z); d.k = P.info.H / 1.79;
    d.yC = P._techo(0, 0.6, 0, 0) + P.rest['upperleg01.L'].h.y - P.rest.root.h.y - 0.012; d.pies = { L: C.pie(d.b0, 0.12, 0.03, 0.2), R: C.pie(d.b0, -0.12, -0.03, -0.2) };
  }
  // de pie, con el peso que va y viene; «e» pone el tronco, la cabeza y las manos
  const pon = (d, t, s, e) => { const w = on(t, s, 0.17); d.P.posar('depie'); C.pon(d.P, { ...d.b0, suelo: yP(d.n), y: d.yC - 0.022 + 0.003 * Math.sin(t * TAU * 0.27 + s), pel: [0.02, 0, 0.025 * w], tro: [0.05, 0.05 * on(t, s + 1, 0.2), -0.02 * w], cab: [0.24, 0.10 * on(t, s + 5, 0.13), 0.04 * w], pies: d.pies, rods: [], ...e }, t); };
  const HAZ = {
    // las dos manos cerradas en un tirador que no está: tira de golpe hacia sí y vuelve despacio («¡ti-ra!»)
    tira(d, t, s) { const u = ((t + s) / 0.92 % 1 + 1) % 1, k = sm(0, 0.24, u) * (1 - sm(0.44, 1, u)), m = d.k, H = d.H, mano = g => H.en({ c: V(g * 0.035 * m, (1.25 + g * 0.055) * m, mx(0.50, 0.20, k) * m), dir: V(-g * 0.25, 0.05, 1), pal: V(-g, 0, 0), codo: V(g * 0.9, mx(-0.7, -0.15, k), -0.3), puno: 0.95, tope: 1.2, hombro: [0, mx(0.10, -0.12, k), 0] });
      pon(d, t, s, { tro: [mx(0.12, -0.12, k), 0.04 * on(t, s, 0.3), 0], L: [[1, mano(1)]], R: [[1, mano(-1)]] }); },
    aplaude(d, t, s) { const u = ((t + s) * 2.7 % 1 + 1) % 1, k = Math.pow(0.5 + 0.5 * Math.cos(u * TAU), 0.8), m = d.k, H = d.H, mano = g => H.en({ c: V(g * mx(0.155, 0.012, k), (1.26 + 0.02 * on(t, s, 0.5) + (g < 0 ? 0.02 : 0)) * m, 0.33 * m), dir: V(-g * 0.10, 0.85, 0.55), pal: V(-g, 0, 0.05), codo: V(g * 1.0, -0.75, 0), puno: 0.05, tope: 1.2 }); pon(d, t, s, { L: [[1, mano(1)]], R: [[1, mano(-1)]] }); },
    graba(d, t, s) { const P = d.P; P.posar('movil', { peso: 0.03 * on(t, s, 0.2), cabeza: [0.04 * on(t, s, 0.3), 0.14] }); P.girar('spine05', 0.05, 0.07 * on(t, s + 1, 0.16), 0); P.G.position.set(d.x, yP(d.n), d.z); P.G.rotation.set(0, d.b0.yaw, 0); }
  };
  const vp = new THREE.Vector3(), dentro = (cam, c) => { vp.copy(c).project(cam); return vp.z < 1 && Math.abs(vp.x) < 1.35 && Math.abs(vp.y) < 1.25; };
  function set(t, cam) {
    const c = S.cuento ? S.cuento(t) : t, k = sm(TB.sale + 1.2, TB.sale + 1.7, t) * (1 - sm(TB.cambio - 0.01, TB.cambio, t));
    for (const d of D) {
      const ver = !cam || dentro(cam, d.c); d.P.G.visible = ver; if (!ver) continue; const s = d.seed * 0.137;
      if (d.a === d.b || k <= 0) HAZ[d.a](d, c, s); else if (k >= 1) HAZ[d.b](d, c, s); else d.P.mezclar(k, () => HAZ[d.a](d, c, s), () => HAZ[d.b](d, c, s), { apoyar: false });
    }
  }
  void T;
  return { G, set };
}
