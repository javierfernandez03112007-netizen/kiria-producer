// MOVIMIENTO de las personas de «¿Qué manguera subes?» — TODO función pura de t (cada máquina empieza en un fotograma distinto).
//  · Ruta: tramos { t0, t1, pts: [[x, z], …], acel: [a0, a1], mira } por una curva suave; la fase del paso sale de la
//    distancia recorrida (los pies no patinan). Entre tramos, quieto (y se gira hacia «mira»).
//  · poses propias (sin tocar realismo.js): correr, arrastrar (inclinado, la manguera al hombro), andar con la lanza,
//    trabajar agachado o de rodillas con las manos en un punto, y «vivo» (respira y cambia el peso) para los que esperan.
//  · mezcla(P, fa, fb, k): dos poses y la intermedia (los huesos, con slerp).
// Si el kit trae ya su propia API (R.recorrido, p.vivo), la escena la puede usar; esto es lo de mientras.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const n3 = (x, y, z) => V(x, y, z).normalize();
const TAU = Math.PI * 2;
const angDif = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
export const angMix = (a, b, k) => a + angDif(a, b) * k;
// trapecio de velocidad normalizado: s(0) = 0, s(1) = 1; a0/a1, fracción del tiempo acelerando / frenando
export function trap(u, a0 = 0.18, a1 = 0.18) {
  u = cl(u); const v = 1 / (1 - (a0 + a1) / 2);
  if (a0 > 0 && u < a0) return v * u * u / (2 * a0);
  if (a1 > 0 && u > 1 - a1) return 1 - v * (1 - u) * (1 - u) / (2 * a1);
  return v * (u - a0 / 2);
}
export function trapV(u, a0 = 0.18, a1 = 0.18) {
  const v = 1 / (1 - (a0 + a1) / 2);
  if (u < 0 || u > 1) return 0;
  if (a0 > 0 && u < a0) return v * u / a0;
  if (a1 > 0 && u > 1 - a1) return v * (1 - u) / a1;
  return v;
}

export class Ruta {
  constructor(tramos, o = {}) {
    this.mira0 = o.mira0 ?? null;
    this.T = tramos.map(tr => {
      const C = new THREE.CatmullRomCurve3(tr.pts.map(p => V(p[0], 0, p[1])), false, 'centripetal', 0.5);
      const N = 240, pts = [], acc = [0];
      for (let i = 0; i <= N; i++) pts.push(C.getPoint(i / N));
      for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
      const a = tr.acel || [0.18, 0.18];
      return { ...tr, pts, acc, L: acc[N], a0: a[0], a1: a[1] };
    });
    let d = 0; this.T.forEach(tr => { tr.D0 = d; d += tr.L; });
  }
  // punto y tangente (yaw) a s m del principio del tramo
  _en(tr, s) {
    const A = tr.acc, n = A.length - 1; s = cl(s, 0, tr.L);
    let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] < s) lo = m; else hi = m; }
    const u = (s - A[lo]) / Math.max(1e-6, A[hi] - A[lo]), p = tr.pts[lo].clone().lerp(tr.pts[hi], u);
    const i0 = Math.max(0, lo - 2), i1 = Math.min(n, hi + 2), dx = tr.pts[i1].x - tr.pts[i0].x, dz = tr.pts[i1].z - tr.pts[i0].z;
    return { x: p.x, z: p.z, yaw: Math.atan2(dx, dz) };
  }
  // «atras»: camina de espaldas (mira al revés de por donde va)
  _yawFin(tr) { if (tr.mira === undefined || tr.mira === null) return this._en(tr, tr.L).yaw + (tr.atras ? Math.PI : 0); if (typeof tr.mira === 'number') return tr.mira; const e = this._en(tr, tr.L); return Math.atan2(tr.mira[0] - e.x, tr.mira[1] - e.z); }
  // el estado a la hora t: { x, z, yaw, vel (m/s), d (m recorridos desde el principio), i (tramo), k (0..1 del tramo), mov }
  en(t) {
    const T = this.T;
    if (t <= T[0].t0) { const e = this._en(T[0], 0), y0 = this.mira0 ?? e.yaw; return { x: e.x, z: e.z, yaw: y0, vel: 0, d: 0, i: -1, k: 0, mov: false }; }
    let i = 0; while (i < T.length - 1 && t >= T[i + 1].t0) i++;
    const tr = T[i];
    if (t >= tr.t1) {      // quieto al final del tramo i; se gira hacia «mira»
      const e = this._en(tr, tr.L), yf = this._yawFin(tr), k = sm(tr.t1 - 0.1, tr.t1 + 0.45, t);
      return { x: e.x, z: e.z, yaw: angMix(e.yaw + (tr.atras ? Math.PI : 0), yf, k), vel: 0, d: tr.D0 + tr.L, i, k: 1, mov: false, atras: !!tr.atras };
    }
    const D = tr.t1 - tr.t0, u = (t - tr.t0) / D, s = tr.L * trap(u, tr.a0, tr.a1), e = this._en(tr, s);
    // al arrancar, del giro de antes al de la curva
    let yaw = e.yaw + (tr.atras ? Math.PI : 0);
    const prev = i > 0 ? this._yawFin(T[i - 1]) : (this.mira0 ?? null);
    if (prev !== null && tr.a0 > 0) yaw = angMix(prev, yaw, sm(tr.t0, tr.t0 + Math.min(0.45, D * 0.3), t));
    return { x: e.x, z: e.z, yaw, vel: tr.L * trapV(u, tr.a0, tr.a1) / D, d: tr.D0 + s, i, k: u, mov: true, atras: !!tr.atras };
  }
  // el camino recorrido entre las distancias d0 y d1 (para tender la manguera por donde ha pasado): puntos [x, z] cada «paso» m
  rastro(d0, d1, paso = 0.35) {
    const out = [];
    for (let d = d0; d < d1 - 1e-4; d += paso) out.push(this.pos(d));
    out.push(this.pos(d1));
    return out;
  }
  pos(d) {
    for (const tr of this.T) if (d <= tr.D0 + tr.L + 1e-6) { const e = this._en(tr, d - tr.D0); return [e.x, e.z]; }
    const tr = this.T[this.T.length - 1], e = this._en(tr, tr.L); return [e.x, e.z];
  }
  get L() { const tr = this.T[this.T.length - 1]; return tr.D0 + tr.L; }
}

// ------------------------------------------------------------------ poses propias (espacio del cuerpo: x su izquierda, y arriba, z adelante)
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
const rotX = (v, a) => V(v.x, v.y * Math.cos(a) - v.z * Math.sin(a), v.y * Math.sin(a) + v.z * Math.cos(a)).normalize();
function piernaDir(P, lim, foot, a, k, sg, sep = 0.035) {
  P.apuntar(lim.ul, n3(sg * sep, -Math.cos(a), Math.sin(a)));
  P.apuntar(lim.ll, n3(sg * sep * 0.5, -Math.cos(a - k), Math.sin(a - k)));
  P.apuntar([foot], n3(sg * 0.06, -Math.sin(a - k) * 0.3 - 0.22, 1));
}
// CORRER: muslo adelante en el balanceo, rodilla muy doblada al pasar; brazos a 90° y contrarios; el tronco adelante; vuelo
export function correr(P, fase, o = {}) {
  P.reset(); P.pose = 'correr';
  const L = LIMB('L'), Rr = LIMB('R'), w = TAU, amp = o.amp ?? 1;
  for (const [lim, foot, ph, sg] of [[L, 'foot.L', fase, 1], [Rr, 'foot.R', fase + 0.5, -1]]) {
    const s = Math.sin(w * ph);
    const a = (0.22 + 0.62 * s) * amp;
    const k = (0.3 + 1.35 * Math.pow(Math.max(0, Math.sin(w * ph + 1.2)), 1.2)) * (0.7 + 0.3 * amp);
    piernaDir(P, lim, foot, a, k, sg);
  }
  const s = Math.sin(w * fase);
  const brazos = o.brazos ?? 'L R';
  if (brazos.includes('L')) { const u = n3(0.16, -1, -0.8 * s * amp); P.apuntar(L.ua, u); P.apuntar(L.la, rotX(u, -1.45).add(V(-0.12, 0, 0)).normalize()); P.apuntar(['wrist.L'], rotX(u, -1.3)); P.puño('L', 0.75); }
  if (brazos.includes('R')) { const u = n3(-0.16, -1, 0.8 * s * amp); P.apuntar(Rr.ua, u); P.apuntar(Rr.la, rotX(u, -1.45).add(V(0.12, 0, 0)).normalize()); P.apuntar(['wrist.R'], rotX(u, -1.3)); P.puño('R', 0.75); }
  P.girar('spine05', (o.inclina ?? 0.16), 0.13 * s * amp, 0); P.girar('spine03', 0.04, 0.05 * s, 0);
  P.girar('neck01', -0.12, -0.08 * s, 0); P.girar('head', -0.05 + (o.cabeza?.[1] ?? 0), -0.05 * s + (o.cabeza?.[0] ?? 0), 0);
  P.apoyar(o.suelo ?? 0);
  P.bone.root.position.y += 0.035 * Math.max(0, Math.sin(2 * w * fase + 0.9)) * amp;
  return P;
}
// ANDAR con variantes: inclinado (arrastrando), agachado (avanzando con la lanza), cansado. Las piernas como 'andando' del kit
export function andar(P, fase, o = {}) {
  const pasoK = o.paso ?? 1, rod = o.rodilla ?? 0;
  P.reset(); P.pose = 'andar';
  const L = LIMB('L'), Rr = LIMB('R'), w = TAU;
  const s = Math.sin(fase * w), c = Math.cos(fase * w);
  piernaDir(P, L, 'foot.L', 0.38 * s * pasoK + rod * 0.5, Math.max(0, -c) * 0.7 + 0.08 + rod, 1, 0.03);
  piernaDir(P, Rr, 'foot.R', -0.38 * s * pasoK + rod * 0.5, Math.max(0, c) * 0.7 + 0.08 + rod, -1, 0.03);
  const ab = o.braceo ?? 1;
  P.apuntar(L.ua, n3(0.12, -1, -0.45 * s * ab)); P.apuntar(Rr.ua, n3(-0.12, -1, 0.45 * s * ab));
  P.apuntar(L.la, n3(0.06, -1, -0.45 * s * ab + 0.35)); P.apuntar(Rr.la, n3(-0.06, -1, 0.45 * s * ab + 0.35));
  P.apuntar(['wrist.L'], n3(0.03, -1, -0.4 * s * ab + 0.35)); P.apuntar(['wrist.R'], n3(-0.03, -1, 0.4 * s * ab + 0.35));
  P.puño('L', 0.45); P.puño('R', 0.45);
  P.girar('spine05', 0.04 + (o.inclina ?? 0), 0.08 * s, 0);
  if (o.inclina) P.girar('neck01', -o.inclina * 0.55, 0, 0);
  if (o.cabeza) { P.girar('neck01', o.cabeza[1] * 0.4, o.cabeza[0] * 0.4, 0); P.girar('head', o.cabeza[1] * 0.6, o.cabeza[0] * 0.6, 0); }
  P.apoyar(o.suelo ?? 0);
  P.bone.root.position.y += Math.abs(c) * 0.022 * pasoK - 0.012;
  return P;
}
// las manos en puntos del cuerpo (IK), con el puño cerrado
export function manos(P, R, L, k = 0.8) {
  if (R) { P.ik('R', R); P.puño('R', k); }
  if (L) { P.ik('L', L); P.puño('L', k); }
}
// de pie vivo: respira, cambia el peso de pierna, mueve la cabeza (sem: para que cada uno lleve su ritmo)
export function vivo(P, t, o = {}) {
  const sem = o.sem ?? 1, pose = o.pose ?? 'depie';
  const r = Math.sin(t * TAU / (3.6 + sem * 0.37) + sem), pe = Math.sin(t * TAU / (7.5 + sem * 1.3) + sem * 2.1);
  const cab = o.cabeza || [0, 0];
  const yaw = cab[0] + 0.12 * Math.sin(t * 0.41 + sem * 1.7) + 0.05 * Math.sin(t * 1.13 + sem);
  const pitch = cab[1] + 0.04 * Math.sin(t * 0.33 + sem * 0.7);
  P.posar(pose, { ...(o.opc || {}), cabeza: [yaw, pitch], peso: 0.035 * pe });
  P.girar('spine05', 0.012 * r, 0, 0); P.girar('spine03', 0.008 * r, 0.015 * pe, 0);
  P.G.position.x += 0.015 * pe * Math.cos(P.G.rotation.y); P.G.position.z -= 0.015 * pe * Math.sin(P.G.rotation.y);
  return P;
}
// mezcla de dos poses: fa() y fb() ponen cada una (con posar o las de aquí); k = 0 → A, 1 → B
const _qa = [];
export function mezcla(P, fa, fb, k) {
  if (k <= 0.001) { fa(); return P; }
  if (k >= 0.999) { fb(); return P; }
  const B = Object.values(P.bone);
  fa(); B.forEach((b, i) => { (_qa[i] || (_qa[i] = new THREE.Quaternion())).copy(b.quaternion); }); const ra = P.bone.root.position.clone();
  fb(); const rb = P.bone.root.position.clone();
  B.forEach((b, i) => { const qb = b.quaternion.clone(); b.quaternion.copy(_qa[i]).slerp(qb, k); });
  P.bone.root.position.copy(ra).lerp(rb, k);
  P.mesh.updateMatrixWorld(true);
  return P;
}
// punto del mundo → espacio del cuerpo (para IK)
export function local(P, w) { P.G.updateMatrixWorld(true); return P.mesh.worldToLocal(w.clone()); }
