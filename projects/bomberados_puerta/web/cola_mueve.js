// CÓMO SE DESHACE LA COLA: cada uno corre a su sitio (los tótems, o a mirar) sin chocar con nadie. Una simulación corta y determinista (sin azar) que se hace UNA vez al cargar; después todo es función pura de t.
//   const Z = mueve({ S, SIT, n, inicio: i → { x, z, yaw } }) → { en(i, t) → { x, z, yaw, v, s }, papel: [{ q: 'solo' | 'duelo' | 'batalla' | 'mira' | 'lejos', … }] }        s: metros recorridos · v: m/s
import { cl, mx, sm } from './estado.js';
import { h1 } from './sitios.js';
export function mueve({ S, SIT, n, inicio }) {
  const TB = S.TB, t0 = TB.corre, DT = 1 / 60, dur = 7.5, N = Math.round(dur / DT), cada = 2;
  // ---------------------------------------------------------------- los sitios de llegada
  const D = []; for (const q of SIT.TOTEMS) if (q.n !== 'ella') D.push({ ...SIT.jugador(q), q: q.n, v: 3.4 });
  const mira = (x, z, hx, hz, q = 'mira', v = 2.8) => D.push({ x, z, yaw: Math.atan2(hx - x, hz - z), q, v });
  // alrededor del uno contra uno, sin tapar al dron (que lo mira desde +X +Z)
  for (const [a, r] of [[-62, 2.5], [-40, 2.1], [-18, 2.5], [2, 2.2], [98, 2.5], [120, 2.2], [-50, 3.2], [-26, 3.3], [108, 3.3]]) { const g = a * Math.PI / 180; mira(-2.2 + r * Math.sin(g), 7.45 + r * Math.cos(g), -2.2, 7.45, 'mira1'); }
  // el público de la batalla: tres filas detrás de los jugadores, a la izquierda (a la derecha va el dron)
  for (let f = 0; f < 3; f++) for (let j = 0; j < 9; j++) { const x = -6.9 + j * 0.80 + 0.40 * (f % 2) + 0.16 * (h1(f * 31 + j) - 0.5), z = 15.55 + f * 0.95 + 0.22 * (h1(f * 17 + j + 5) - 0.5) + 0.05 * Math.abs(x + 3); if (x < 0.15) mira(x, z, -1.8 + 0.5 * (x + 1.8), 12.2, 'publico'); }
  // los de la puerta: se quedan con el vecino y miran cómo se apaga
  for (const [x, z] of [[-5.72, 2.95], [-5.60, 1.85], [-3.72, 1.95], [-4.62, 1.50]]) mira(x, z, -4.70, 2.55, 'puerta', 2.6);
  // los demás, a la izquierda de la plaza (fuera de cuadro)
  let k = 0; while (D.length < n) { mira(-10.5 - 0.95 * (k % 4), 5.5 + 0.95 * Math.floor(k / 4), -3, 9, 'lejos'); k++; }
  // ---------------------------------------------------------------- quién va a cada sitio: el más cercano primero (los tótems mandan) y cambios mientras acorten
  const A = Array.from({ length: n }, (_, i) => inicio(i)), de = new Array(n).fill(-1), libre = new Set(A.keys()), d2 = (i, j) => (A[i].x - D[j].x) ** 2 + (A[i].z - D[j].z) ** 2;
  for (let j = 0; j < n; j++) { let b = -1, m = 1e9; for (const i of libre) { const d = d2(i, j); if (d < m) { m = d; b = i; } } de[b] = j; libre.delete(b); }
  for (let v = 0, mejora = true; mejora && v < 60; v++) { mejora = false; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const ja = de[a], jb = de[b], pa = D[ja].q.length < 8 && /solo|duelo|batalla/.test(D[ja].q) ? 6 : 1, pb = /solo|duelo|batalla/.test(D[jb].q) ? 6 : 1; if (d2(b, ja) * pa + d2(a, jb) * pb < d2(a, ja) * pa + d2(b, jb) * pb - 1e-6) { de[a] = jb; de[b] = ja; mejora = true; } } }
  // ---------------------------------------------------------------- correr: cada uno hacia su sitio, esquivando a los demás ANTES de tocarse, a los tótems y a ELLA (que no se aparta)
  const X = A.map(q => q.x), Z = A.map(q => q.z), VX = new Float64Array(n), VZ = new Float64Array(n), R = 0.30, FX = Array.from({ length: n }, () => []), FZ = Array.from({ length: n }, () => []), sale = A.map((_, i) => 0.05 + 0.40 * h1(i * 3 + 1)), E = t => S.ellaEn(t);
  const OB = SIT.TOTEMS.map(q => [q.x, q.z, 0.52]); OB.push([1.23, 0.5, 0.9], [-0.4, 1.6, 1.0], [-1.34, 2.5, 0.62]);
  for (let f = 0; f <= N; f++) {
    const t = t0 + f * DT; if (f % cada === 0) for (let i = 0; i < n; i++) { FX[i].push(X[i]); FZ[i].push(Z[i]); } const e0 = E(t), e1 = E(t + 0.05), ev = [(e1[0] - e0[0]) / 0.05, (e1[1] - e0[1]) / 0.05], w0 = S.vecinoEn(t), w1 = S.vecinoEn(t + 0.05), wv = [(w1[0] - w0[0]) / 0.05, (w1[1] - w0[1]) / 0.05], ax = new Float64Array(n), az = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const d = D[de[i]], dx = d.x - X[i], dz = d.z - Z[i], l = Math.hypot(dx, dz) || 1e-6, go = sm(sale[i], sale[i] + 0.45, f * DT), v = Math.min(d.v, l * 2.4) * go * (1 - sm(4.6, 6.0, f * DT)); ax[i] += (dx / l * v - VX[i]) / 0.28; az[i] += (dz / l * v - VZ[i]) / 0.28; const lle = sm(0.1, 0.9, l);
      const esquiva = (px, pz, vx, vz, r, m) => {                    // fuerza por tiempo hasta el choque (τ), como en las multitudes de verdad
        const wx = px - X[i], wz = pz - Z[i], ux = VX[i] - vx, uz = VZ[i] - vz, dd = Math.hypot(wx, wz) || 1e-6, a = ux * ux + uz * uz, b = wx * ux + wz * uz, c = wx * wx + wz * wz - r * r; if (c < 0) { ax[i] -= wx / dd * 26 * m * (r - dd + 0.05); az[i] -= wz / dd * 26 * m * (r - dd + 0.05); return; }
        if (dd < r + 0.22) { const q = (r + 0.22 - dd) / 0.22 * 5 * m; ax[i] -= wx / dd * q; az[i] -= wz / dd * q; } const di = b * b - a * c; if (di <= 0 || a < 1e-4) return; const ta = (b - Math.sqrt(di)) / a; if (ta <= 0 || ta > 3) return; const k2 = 1.6 * m * Math.exp(-ta / 1.6) / (ta * ta + 0.06) * (2 / (ta + 0.25) + 1 / 1.6) * 0.5, sq = Math.sqrt(di), gx = (ux - (b * ux - a * wx) / sq) / a, gz = (uz - (b * uz - a * wz) / sq) / a; const fx = -k2 * gx, fz = -k2 * gz, fl = Math.hypot(fx, fz), lim = Math.min(1, 14 / (fl || 1)); ax[i] += -fx * lim * -1; az[i] += -fz * lim * -1;
      };
      for (let j = 0; j < n; j++) if (j !== i) { const x = X[j] - X[i], z = Z[j] - Z[i]; if (x * x + z * z < 16) esquiva(X[j], Z[j], VX[j], VZ[j], 2 * R, 0.25 + 0.75 * lle); }
      for (const [x, z, r] of OB) if ((x - X[i]) ** 2 + (z - Z[i]) ** 2 < 16 && Math.hypot(d.x - x, d.z - z) > 0.95) esquiva(x, z, 0, 0, r + R * 0.7, 1); esquiva(e0[0], e0[1], ev[0], ev[1], 0.95, 1.6); esquiva(w0[0], w0[1], wv[0], wv[1], 0.85, 1.4);
    }
    const cal = 1 - 0.94 * sm(4.8, 6.0, f * DT); for (let i = 0; i < n; i++) { const al = Math.hypot(ax[i], az[i]), q = Math.min(1, 16 / (al || 1)); VX[i] *= 1 - (1 - cal) * 0.15; VZ[i] *= 1 - (1 - cal) * 0.15; VX[i] += ax[i] * q * DT; VZ[i] += az[i] * q * DT; const v = Math.hypot(VX[i], VZ[i]), m = Math.min(1, 3.9 / (v || 1)); VX[i] *= m; VZ[i] *= m; X[i] += VX[i] * DT; Z[i] += VZ[i] * DT; }
    // que nadie atraviese a nadie, pase lo que pase
    for (let w = 0; w < 3; w++) for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) { const x = X[j] - X[i], z = Z[j] - Z[i], d = Math.hypot(x, z) || 1e-6, h = 0.56 - d; if (h > 0) { X[i] -= x / d * h / 2; Z[i] -= z / d * h / 2; X[j] += x / d * h / 2; Z[j] += z / d * h / 2; } } for (const o of [e0, w0]) { const x = X[i] - o[0], z = Z[i] - o[1], d = Math.hypot(x, z) || 1e-6; if (d < 0.66) { X[i] += x / d * (0.66 - d); Z[i] += z / d * (0.66 - d); } } }
  }
  // ---------------------------------------------------------------- suavizado, distancia recorrida y rumbo
  const M = FX[0].length, h = DT * cada, sua = a => { const o = a.slice(); for (let v = 0; v < 3; v++) { const p = o.slice(); for (let i = 1; i < M - 1; i++) o[i] = 0.25 * p[i - 1] + 0.5 * p[i] + 0.25 * p[i + 1]; } return o; };
  const C = A.map((a, i) => { const x = sua(FX[i]), z = sua(FZ[i]), s = [0], v = new Array(M).fill(0), y = new Array(M), q = D[de[i]]; for (let j = 1; j < M; j++) { const l = Math.hypot(x[j] - x[j - 1], z[j] - z[j - 1]); s.push(s[j - 1] + l); v[j] = l / h; } v[0] = v[1]; const v2 = sua(sua(v)); let r = a.yaw; for (let j = 0; j < M; j++) { const k = Math.min(M - 1, j + 1), dx = x[k] - x[Math.max(0, j - 1)], dz = z[k] - z[Math.max(0, j - 1)], w = sm(0.35, 1.0, v2[j]), m = w > 0 ? Math.atan2(dx, dz) : r, fin = sm(0.55, 0.15, v2[j]) * (j * h > 0.9 ? 1 : 0), g = (b, k2) => { const e = ((b - r + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; r += e * k2; }; g(m, w * 0.22); g(q.yaw, fin * 0.16); y[j] = r; } return { x, z, s, v: v2, y }; });
  const en = (i, t) => { const q = C[i], u = cl((t - t0) / h, 0, M - 1.001), j = Math.floor(u), f = u - j, l = a => mx(a[j], a[j + 1], f); return { x: l(q.x), z: l(q.z), yaw: l(q.y), v: t <= t0 || t >= t0 + (M - 1) * h ? 0 : l(q.v), s: l(q.s) }; };
  return { en, papel: de.map(j => D[j]), C, D, de, t1: t0 + dur };
}
