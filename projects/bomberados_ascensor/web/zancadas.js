// PASOS SUELTOS: los pies de alguien que se mueve poco (un paso atrás, darse la vuelta, acercarse a la puerta). La base B(t) → { x, z, yaw } dice dónde está el cuerpo; cada paso [pie, despega, pisa] deja la bota donde estará la base al pisar. Función pura de t.
//   const Z = zancadas(C, B, { L: t → pisada, R: t → pisada }, [['R', t0, t1, { ab, ad, gy, h }], …], { ab: 0.12, ad: 0.02, gy: 0.2 });   q.pies = Z(t)
export function zancadas(C, B, ini, lista, o = {}) {
  const { ab = 0.12, ad = 0.02, gy = 0.2, h = 0.06, lead = 0.05 } = o, P = { L: [], R: [] };
  for (const [s, t0, t1, m = {}] of [...lista].sort((a, b) => a[1] - b[1])) { const g = s === 'L' ? 1 : -1, b = B(t1 + (m.lead ?? lead)); P[s].push({ t0, t1, h: m.h ?? h, p: C.pie(b, g * (m.ab ?? ab), m.ad ?? ad * g, g * (m.gy ?? gy)) }); }
  const uno = (s, t) => { const L = P[s]; let a = ini[s](L.length ? Math.min(t, L[0].t0) : t); for (const q of L) { if (t <= q.t0) return a; if (t < q.t1) return C.paso(a, q.p, (t - q.t0) / (q.t1 - q.t0), q.h); a = q.p; } return a; };
  return t => ({ L: uno('L', t), R: uno('R', t) });
}
