// LAS TRES FORMAS, en las manos de la veterana: cuelga → U (SENO) → las manos se cruzan y se cierra en un bucle (GAZA) → el chicote gira y el cuello del bucle se RETUERCE dos vueltas (COCA). La cuerda entre las dos manos mide SIEMPRE lo mismo (LM).
//   const F = makeFormas(THREE, S, SIT) → { manos(c) → { R: { p, y, k }, L: { p, y, k } } (centro del puño en el mundo y hacia dónde sube la cuerda), entre(c) → puntos de la mano derecha (la del chicote) a la izquierda, HC, ex, ey, ez }
// Marco del «escaparate»: ex, a la derecha en la imagen (hacia dentro de la presa) · ey, arriba · ez, hacia el dron. La mano derecha de ella (la del chicote) queda a la IZQUIERDA de la imagen. Función pura de c (segundos del cuento, S.cuento)
import { cl, mx, sm, kf } from './estado.js';
import { iguala, largo } from './tubo.js';
export const LM = 0.88, PU = 0.045, CH = 0.110, LP = 0.30;                                                     // cuerda entre las dos manos · medio puño · del chicote al centro del puño derecho
export function makeFormas(THREE, S, SIT) {
  const TB = S.TB, V = (x, y, z) => new THREE.Vector3(x, y, z), F = SIT.FORMAS, a = F.yaw * Math.PI / 180, ez = V(Math.sin(a), 0, Math.cos(a)), ex = V(Math.cos(a), 0, -Math.sin(a)), ey = V(0, 1, 0), HC = V(...F.p), RC = SIT.RC, r1 = RC * 1.03;
  const mund = (x, y, z) => HC.clone().addScaledVector(ex, x).addScaledVector(ey, y).addScaledVector(ez, z);
  // ---------------------------------------------------------------- la catenaria entre dos puntos (cuerda de largo L): n + 1 puntos a pasos iguales
  function catena(A, B, L, n = 60) {
    const d = V(B.x - A.x, 0, B.z - A.z), h = Math.max(1e-4, d.length()), v = B.y - A.y, D = Math.hypot(h, v), o = []; if (L <= D * 1.0005) { for (let i = 0; i <= n; i++) o.push(A.clone().lerp(B, i / n)); return o; }
    const m = Math.sqrt(L * L - v * v) / h; let lo = 1e-4, hi = 60; for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2; if (Math.sinh(k) / k < m) lo = k; else hi = k; } const k = (lo + hi) / 2, q = h / (2 * k), xm = h / 2 - q * Math.atanh(cl(v / L, -0.99999, 0.99999)), y0 = Math.cosh(-xm / q) * q, s0 = Math.sinh(-xm / q) * q; d.normalize();
    for (let i = 0; i <= n; i++) { const s = s0 + L * i / n, x = xm + q * Math.asinh(s / q), y = q * Math.cosh((x - xm) / q) - y0; o.push(V(A.x + d.x * x, A.y + y, A.z + d.z * x)); } return o;
  }
  // ---------------------------------------------------------------- los tiempos de cada gesto
  const uU = c => sm(TB.u0, TB.u1, c), cru = c => sm(TB.g0, TB.g1, c), junta = c => sm(TB.c0 - 0.06, TB.c0 + 0.34, c), tor = c => { const k = cl((c - TB.c0 - 0.05) / (TB.c1 - TB.c0 - 0.05)); return 2 * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); };      // tor: vueltas de más (0 … 2)
  // medio palmo entre las manos, el giro alrededor del eje (al cruzarse pasan una por delante de la otra) y su altura
  const media = c => mx(mx(mx(0.140, 0.080, cru(c)), 0.060, junta(c)), 0.120, aprieta(c)), gira = c => Math.PI * (cru(c) + sm(TB.c1 + 0.03, TB.ocho + 0.02, c)), // (al atar el ocho las manos dan la otra media vuelta: acaban sin cruzarse, la izquierda en el lado del mosquetón)
    sub = c => 0.010 * Math.sin(c * 1.9) + 0.012 * tor(c);
  // la cuerda que cuelga LIBRE de su mano derecha (la misma que pinta cuerda.js) y su punto a s metros
  const LI = V(1.055, RC, -SIT.ARCO.canto), libreL = A => A.distanceTo(LI) * 1.10 + 0.10 * sm(0.05, 0.6, A.y), libre = (A, s) => { const L = libreL(A), g = catena(A, LI, L, 80), i = Math.min(79.99, s / L * 80), k = Math.floor(i); return g[k].clone().lerp(g[k + 1], i - k); };
  const uso = c => c >= TB.levanta && c < TB.ocho, aprieta = c => sm(TB.c1 + 0.03, TB.ocho, c), baja = c => sm(TB.ocho - 0.04, TB.clac - 0.05, c), largoM = c => mx(mx(LP - PU, LM, sm(TB.u0, TB.u0 + 0.8 * (TB.u1 - TB.u0), c)), 0.200, aprieta(c));      // LP: a cuánto de la derecha coge la izquierda la cuerda que cuelga; al subirla, la cuerda le corre por la mano hasta los 88 cm
  // el NUDO EN OCHO: dónde está y hacia dónde sale la cuerda (y), del escaparate al mosquetón
  const SE = SIT.SEGURO, dF = V(SIT.CAE.x + 0.02 - SE.x, 0, SIT.CAE.z - 0.05 - SE.z).normalize(), NF = V(SE.x, 0.030, SE.z).addScaledVector(dF, SIT.MOSQ.largo + SIT.MOSQ.gaza);
  function nudo(c) { const k = baja(c), p = mund(0, 0.01, 0.02).lerp(NF, k); p.y += 0.10 * Math.sin(Math.PI * k); p.addScaledVector(ez, 0.06 * Math.sin(Math.PI * k)); const y = ex.clone().multiplyScalar(-1).lerp(dF, k).addScaledVector(ey, 0.25 * Math.sin(Math.PI * k)).normalize(), z = ez.clone().lerp(ey, k); z.addScaledVector(y, -z.dot(y)).normalize(); return { p, y, z, k }; }
  function manos(c) {
    const w = media(c), f = gira(c), k = uU(c), su = sub(c), lado = 0.006 * Math.sin(c * 1.3 + 1), J = junta(c);
    // la DERECHA (chicote): sube la punta del suelo, la enseña arriba y baja a su sitio de la U
    const R0 = V(SIT.PT[0], 0.05, SIT.PT[2]), RA = mund(-0.110, 0.130, 0.05), RU = mund(-w * Math.cos(f) + lado, su, w * Math.sin(f) * 0.95), tL = sm(TB.levanta, TB.arriba, c), R = R0.clone().lerp(RA, tL).lerp(RU, k); R.y += 0.10 * Math.sin(Math.PI * tL); R.addScaledVector(ex, -0.11 * Math.sin(Math.PI * tL)).addScaledVector(ez, 0.05 * Math.sin(Math.PI * tL));      // por fuera: que el guante no le pase por delante de la cara
    // la IZQUIERDA: coge la cuerda que cuelga, a LP de la derecha y con el pulgar hacia abajo; al subirla gira la muñeca y sale la U
    const L1 = libre(RA.clone().addScaledVector(ey, -PU), LP), LU = mund(w * Math.cos(f) + lado, su, -w * Math.sin(f) * 0.95), kL = k, L = L1.clone().lerp(LU, kL); L.addScaledVector(ex, 0.05 * Math.sin(Math.PI * kL)); const fi = Math.PI * sm(TB.u0 + 0.02, TB.u0 + 0.85 * (TB.u1 - TB.u0), c);
    // hacia dónde sube la cuerda dentro de cada puño: recta en la U; con el cruce, abierta hacia fuera
    const inc = mx(0, 0.62, cru(c)) * (1 - 0.35 * J), s = Math.cos(f), yR = ey.clone().addScaledVector(ex, -0.10 * (1 - cru(c)) * k - inc * s).addScaledVector(ez, inc * Math.sin(f)).normalize(), yL = ey.clone().addScaledVector(ex, 0.10 * (1 - cru(c)) * k + inc * s).addScaledVector(ez, -inc * Math.sin(f)).normalize();
    const y0 = V(0, 0, -1).lerp(ey, sm(0.0, 0.75, tL)).normalize(); yR.lerp(y0, 1 - k).normalize(); if (fi < Math.PI) { const yb = ey.clone().multiplyScalar(-Math.cos(fi)).addScaledVector(ex, -Math.sin(fi)); yL.lerp(yb, 1 - sm(0.7 * Math.PI, Math.PI, fi)).normalize(); }
    const pulso = tor(c), gR = 0.75 * Math.sin(pulso * Math.PI * 2) * sm(0, 0.1, pulso) * sm(2, 1.9, pulso);      // la muñeca derecha rueda el chicote: la torsión
    if (c > TB.c1) { const h = aprieta(c), b = baja(c), N = nudo(c), pL = N.p.clone().addScaledVector(N.y, -mx(0.120, 0.105, b)).addScaledVector(N.z, 0.012 * b), pR = N.p.clone().addScaledVector(N.y, mx(0.120, 0.135, b)), e = sm(TB.ocho - 0.06, TB.ocho + 0.06, c); R.lerp(pR, e); L.lerp(pL, e); yL.lerp(N.y.clone().multiplyScalar(-1).addScaledVector(ey, 0.9 * (1 - b)), h).normalize(); yR.lerp(N.y.clone().addScaledVector(ey, 0.9 * (1 - b)), h).normalize(); }
    // hacia dónde queda la muñeca: detrás del puño (lejos del dron); al coger la cuerda, hacia su hombro; al agacharse, por arriba
    const zz = ez.clone().multiplyScalar(-1).addScaledVector(ey, -0.35), hb = sm(0.05, 0.6, baja(c)), zR = zz.clone().lerp(ey, hb), zL = ex.clone().multiplyScalar(0.92).addScaledVector(ez, -0.25).addScaledVector(ey, 0.30).lerp(zz, sm(0.25 * Math.PI, 0.9 * Math.PI, fi)).lerp(ey, hb);
    return { R: { p: R, y: yR, giro: gR, z: zR }, L: { p: L, y: yL, giro: 0, z: zL }, k, cr: cru(c), to: tor(c), tL, ap: aprieta(c), baja: baja(c), ag: c >= TB.coge };
  }
  // ---------------------------------------------------------------- la cuerda ENTRE las manos: de la salida (abajo) del puño derecho a la del izquierdo
  const N = 150;
  function entre(c) {
    const m = manos(c), A = m.R.p.clone().addScaledVector(m.R.y, -PU), B = m.L.p.clone().addScaledVector(m.L.y, -PU), k = m.cr, LM = largoM(c), U = catena(A, B, LM, N); if (k <= 0) return U;
    // en el marco que gira: W (media separación) e y de cada hebra, según el largo recorrido
    const C0 = A.clone().lerp(B, 0.5), W0 = A.distanceTo(B) / 2, f0 = gira(c), v = m.to, cue = mx(0.030, 0.052 * (0.5 + v), sm(0, 0.4, v)) * mx(1, 0.28, m.ap), ap = mx(0.115, 0.075, junta(c)) * mx(1, 0.35, m.ap);      // cue: largo del cuello (a 5,2 cm por vuelta) · ap: lo que tardan las dos hebras en juntarse
    const NH = N / 2, wU = [], yU = []; for (let i = 0; i <= NH; i++) { const p = U[i].clone().sub(C0); wU.push(Math.hypot(p.x, p.z)); yU.push(p.y); }
    const hace = Bu => { // una hebra, de la mano al fondo del bucle, con el bucle de alto Bu
      const o = [], n1 = 40, n2 = 60, n3 = 70; for (let i = 0; i <= n1; i++) { const u = i / n1; o.push([mx(W0, r1, u * u * (3 - 2 * u) * 0.75 + 0.25 * u), -ap * u, 0]); } for (let i = 1; i <= n2; i++) o.push([r1, -ap - cue * i / n2, i / n2]); for (let i = 1; i <= n3; i++) { const q = Math.PI * i / n3, w = 0.475 * Bu * Math.sin(q) * Math.pow(Math.sin(q / 2), 0.9) * 1.18; o.push([i === n3 ? 0 : Math.hypot(w, r1 * (1 - i / n3)), -ap - cue - Bu * (1 - Math.cos(q)) / 2, 1]); } return o; };
    const TW = f0 + 2 * Math.PI * v, monta = Bu => { const H = hace(Bu), P3 = H.map(([w, y, g]) => { const e = g * g * (3 - 2 * g) * 0.25 + g * 0.75; return { w, y, g: e }; }); let l = [0]; for (let i = 1; i < P3.length; i++) { const a = P3[i - 1], b = P3[i], dw = (a.w + b.w) / 2 * (b.g - a.g) * TW; l.push(l[i - 1] + Math.hypot(b.w - a.w, b.y - a.y, dw)); } const LT = l[l.length - 1], o = []; let j = 0; for (let i = 0; i <= NH; i++) { const s = LT * i / NH; while (j < l.length - 2 && l[j + 1] < s) j++; const h = (s - l[j]) / (l[j + 1] - l[j] || 1), a = P3[j], b = P3[j + 1]; o.push([mx(a.w, b.w, h), mx(a.y, b.y, h), mx(a.g, b.g, h)]); } return [o, LT]; };
    let lo = 0.004, hi = 0.5; for (let i = 0; i < 24; i++) { const b = (lo + hi) / 2; if (monta(b)[1] < LM / 2) lo = b; else hi = b; } const G = monta((lo + hi) / 2)[0], kk = sm(0, 1, k);
    const vuelta = 2 * Math.PI * v, tI = -vuelta, pt = (i, s) => { const w = mx(wU[i], G[i][0], kk), y = mx(yU[i], G[i][1], kk), g = mx(i / NH, G[i][2], kk), an = f0 * (1 - g) + tI * g; return C0.clone().addScaledVector(ex, -s * w * Math.cos(an)).addScaledVector(ez, s * w * Math.sin(an)).addScaledVector(ey, y); };
    let o = []; for (let i = 0; i <= NH; i++) o.push(pt(i, 1)); for (let i = NH - 1; i >= 0; i--) o.push(pt(i, -1)); o[0].copy(A); o[o.length - 1].copy(B);
    for (let v = 0; v < 4; v++) { const q = o.map(p => p.clone()); for (let i = 1; i < o.length - 1; i++) o[i].copy(q[i]).multiplyScalar(2).add(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25); }      // sin esquinas
    for (let v = 0; v < 4; v++) { const f = LM / largo(o); o = o.map((p, i) => { const h = Math.min(i, o.length - 1 - i) / NH, y = p.y - C0.y; return p.clone().setY(C0.y + y * mx(1, 1 + 1.25 * (f - 1), sm(0, 0.35, h))); }); }      // y mide lo mismo que siempre
    return iguala(o, N);
  }
  return { manos, entre, catena, libreL, LI, uso, nudo, NF, dF, aprieta, baja, HC, ex, ey, ez, mund, cru, tor };
}
