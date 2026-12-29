// LOS CINCO QUE ESTUDIAN DESDE LA ORILLA (y luego, los cinco rivales): sentados en el borde del pantalán con los pies colgando, cada uno con su temario; levantan la vista uno detrás de otro; se tiran cuando toca, nadan por su calle y acaban flotando alrededor del hombre, saludando.
//   makeNadadores(THREE, R, ctx) → { G, set(t, cam), espuma(t), ancla('rival_0'…'rival_4', t) }      Cuerpos del kit con neopreno y gorro de color, aligerados (≈ 7.000 triángulos cada uno). TODO es función pura de t
import { cl, mx, sm, h1, GR } from './sitios.js';
import { toma } from './camara.js';
import { makeCuerpo } from './cuerpo.js';
import { makeManos } from './manos.js';
import { makeNado, faseNado } from './nado.js';
import { cuerpoNeopreno, gorro } from './neopreno.js';
import { caraLigera } from './companeros_cara.js';
import { makeLibro, LIBRO } from './libro.js';
const TAU = Math.PI * 2, frac = x => x - Math.floor(x), ga = (a, b, w) => Math.exp(-(((a - b) / w) ** 2)), l3 = (a, b, k) => a.map((v, i) => mx(v, b[i], k));
export const GORRO = [0x0f9aa2, 0xe8660c, 0xc92f74, 0x6338c8, 0x86b51a];
const GENTE = [
  { q: 'vet', esc: 1.00, libro: ['#1d6f5c', '#0f4a3d'], cara: { piel: 0x9a6c56, ceja: 0x4a2c16, gruesa: 0.85, iris: 0x3f6a4a, labio: 0xa04e4a, luz: 0.22, rasgos: (x, y, z, f) => [-0.045 * x * f * sm(-0.04, -0.10, y), 0.07 * Math.min(0, y + 0.03) * f, f * 0.004 * ga(x, 0, 0.009) * ga(y, -0.040, 0.012)] } },
  { q: 'nov', esc: 1.02, libro: ['#c23a22', '#8a2416'], cara: { piel: 0xa9775c, ceja: 0x5a3416, barba: 0.75, bigote: 0.70, gruesa: 1.05, iris: 0x35506a, labio: 0x96524a, luz: 0.26, rasgos: (x, y, z, f) => [-0.05 * x * f * sm(-0.02, -0.09, y), 0.10 * Math.min(0, y + 0.03) * f, f * (0.004 * ga(x, 0, 0.022) * ga(y, -0.112, 0.016) + 0.005 * ga(x, 0, 0.010) * ga(y, -0.030, 0.016))] } },
  { q: 'vet', esc: 1.03, libro: ['#e0a020', '#a86c10'], cara: { piel: 0x8a5a40, ceja: 0x1a0f0a, gruesa: 0.95, iris: 0x3a2012, labio: 0x8c3c3a, luz: 0.26, rasgos: (x, y, z, f) => [0.05 * x * f * ga(y, -0.045, 0.03), 0.03 * Math.min(0, y + 0.03) * f, 0] } },
  { q: 'nov', esc: 0.98, libro: ['#3a3f8c', '#23275e'], cara: { piel: 0x5c3524, ceja: 0x0c0807, barba: 0.18, bigote: 0.55, gruesa: 1.15, iris: 0x24130b, labio: 0x7a4038, luz: 0.42, rasgos: (x, y, z, f) => [x * f * (0.085 * sm(-0.005, -0.07, y) + 0.22 * ga(Math.abs(x), 0.013, 0.010) * ga(y, -0.046, 0.013)), -0.05 * Math.min(0, y + 0.05) * f, f * 0.003 * ga(Math.abs(x), 0.010, 0.022) * ga(y, -0.074, 0.014)] } },
  { q: 'nov', esc: 1.05, libro: ['#1f2937', '#0f1720'], cara: { piel: 0xa87a62, ceja: 0x2a1a10, barba: 0.35, gruesa: 0.9, iris: 0x2c2014, labio: 0x9a5a50, luz: 0.28, rasgos: (x, y, z, f) => [0.03 * x * f, -0.03 * Math.min(0, y + 0.05) * f, 0] } },
];
export async function makeNadadores(THREE, R, ctx) {
  const { S, SIT, KEYS } = ctx, TB = S.TB, T = S.T, { BANCO } = SIT, G = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), C = makeCuerpo(THREE, R); G.name = 'nadadores'; await R.cargarCuerpos(['hombre', 'mujer']);
  const dron = t => V(...toma(KEYS, t).p);
  const tapa = ([a, b]) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 1024, 640); x.fillStyle = '#f7f4ea'; x.textAlign = 'center'; for (const [s, X] of [['BOMBERO', 246], ['TEMARIO', 778]]) { x.font = '190px Bebas'; const w = x.measureText(s).width; x.save(); x.translate(X, 330); x.scale(400 / w, 1.15); x.fillText(s, 0, 0); x.restore(); x.fillRect(X - 200, 372, 400, 14); x.font = '84px Bebas'; x.fillText('OPOSICIÓN', X, 480); } x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(478, 0, 68, 640); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const Q = []; let HOJAS = null;
  for (let i = 0; i < 5; i++) {
    const d = GENTE[i], grp = new THREE.Group(); grp.name = 'rival_' + i; G.add(grp); const P = R.bombero({ visera: false, era: false, bandas: false, cuerpo: d.q === 'nov' ? 'hombre' : 'mujer', piel: d.cara.piel }); grp.add(P.G);
    const N0 = cuerpoNeopreno(THREE, P, { color: 0x15181d, panel: GORRO[i], piel: d.cara.piel, tris: 4200, capucha: true, hombros: true, manga: 0.17 }), CARA = await caraLigera(THREE, P, d.q, d.cara); P.G.traverse(q => { if (q.name === 'casco2') q.visible = false; if (q.name === 'ojo') q.castShadow = false; }); N0.U.uGo.value.set(...gorro(THREE, P, CARA, GORRO[i]).userData.borde);      // la capucha se corta por debajo del gorro: así no asoma
    const H = makeManos(THREE, C, P), N = makeNado(THREE, C, H, P), L = makeLibro(THREE, { tapa: tapa(d.libro), hojas: HOJAS || undefined }); HOJAS = HOJAS || L.mats.mH.map; L.G.scale.setScalar(0.86); L.G.traverse(q => { if (q.isMesh) q.castShadow = false; }); grp.scale.setScalar(d.esc); grp.add(L.G); P.G.traverse(q => { if (q.isMesh) q.frustumCulled = false; }); grp.updateMatrixWorld(true);
    Q.push({ i, d, grp, P, N0, CARA, H, N, L, e: d.esc, kH: P.info.H / 1.79, z: BANCO.r[i], yaw: (BANCO.yaw + [6, -4, 3, 8, -6][i]) * GR });
  }
  const ORD = [2, 1, 0, 3, 4], ALZA = i => mx(T.llevas + 0.10, TB.orilla - 0.30, ORD.indexOf(i) / 4);          // cuándo levanta la vista cada uno: del más cercano al más lejano
  const enLibro = (b, x, y, z) => { const Y = b.y.clone().normalize(), Z = b.z.clone().addScaledVector(Y, -b.z.dot(Y)).normalize(), X = V(0, 0, 0).crossVectors(Y, Z); return b.c.clone().addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z); };
  // hacia dónde hay que girar la cabeza (respecto al tronco) para mirar a un punto del mundo
  const haciaCab = (Qb, cab, w, tro) => { const v = w.clone().sub(cab).applyQuaternion(Qb.clone().invert()).normalize(); return [cl(-Math.atan2(v.y, Math.hypot(v.x, v.z)) - tro[0], -0.75, 0.6), cl(Math.atan2(v.x, v.z) - tro[1], -1.25, 1.25), 0]; };

  // ================================================================ SENTADO: lee, mueve los pies, levanta la vista
  function sentado(q, t) {
    const { i, e, kH, H } = q, fl = Math.sin(TAU * S.ciclo(t, 2.6 + 0.4 * i) + i * 2), br = S.brisa(t, i * 2.1), al = t < TB.cambio ? sm(ALZA(i), ALZA(i) + 0.30, t) : 0, v = t < TB.cambio ? sm(TB.libro, TB.libro + 0.35, t) : 0, s = S.salta(i), sue = t < TB.cambio ? sm(s - 0.62, s - 0.30, t) : 0, imp = t < TB.cambio ? sm(s - 0.26, s, t) : 0;
    const Qb = q.N.base(q.yaw, 1.44 - 0.16 * imp), p = V(BANCO.x + 0.03 - 0.05 * imp, SIT.PAN.y + 0.088 * e, q.z), tro = [0.26 + 0.02 * br - 0.10 * al + 0.16 * imp, 0.04 * br, 0], hd = p.clone().add(V(0, 0.70 * kH * e, 0)), le = [0.34 + 0.05 * br - tro[0] * 0.4, 0.14 * Math.sin(TAU * S.ciclo(t, 3.4) + i), 0.03 * br];
    const m = al > 0 ? haciaCab(Qb, hd, dron(t), tro) : le, m2 = v > 0 ? haciaCab(Qb, hd, V(-1.3, 0.2, -1.3), tro) : m, cab = l3(l3(le, m, al), m2, v), b = { c: V(0, mx(1.185, 1.10, al) * kH, 0.395), y: V(0.02, mx(0.80, 0.62, al), mx(0.60, 0.78, al)), z: V(0, mx(-0.60, -0.78, al), mx(0.80, 0.62, al)) };
    const mano = g => (PP, ss) => H.en({ c: () => enLibro(b, g * 0.150, -0.045, 0.016), dir: () => b.y.clone().multiplyScalar(0.55).add(V(-g * 0.80, 0, 0)), pal: () => b.z.clone().negate(), codo: V(0.75 * g, -1, -0.15), puno: 0.16, tope: 1.1, pul: 0.10 })(PP, ss), apoya = H.dirs({ ua: [0.34, -0.92, -0.10], la: [0.10, -0.98, 0.20], dir: [0.05, -0.55, 0.85], pal: [0, -0.85, -0.5], puno: 0.10 });
    return { q: { p, Q: Qb, pel: [0.05, 0, 0], tro, cab, pier: { L: { ul: [0.10, -0.03 - 0.22 * imp, 1], ll: [0.03, -1, 0.36 + 0.15 * fl - 0.46 * imp], pie: [0.10, -0.42, 0.9] }, R: { ul: [0.12, -0.04 - 0.22 * imp, 1], ll: [0.04, -1, 0.36 - 0.15 * fl - 0.46 * imp], pie: [0.12, -0.42, 0.9] } }, L: [[1, mano(1)], [sue, apoya]], R: [[1, mano(-1)], [sue, apoya]] }, b, sue, al };
  }
  // el libro que se queda en las tablas al saltar
  const enTabla = q => ({ p: V(BANCO.x + 0.52, SIT.PAN.y + 0.022, q.z + 0.06), Q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.9 + 0.5 * h1(q.i + 2), 'YXZ')) });
  // ================================================================ SALTA de cabeza desde el borde y se mete; sale nadando
  const estira = q => q.H.dirs({ ua: [0.16, 0.98, 0.12], la: [-0.06, 0.99, 0.10], dir: [-0.04, 0.99, 0.10], pal: [0, -0.1, 1], puno: 0.08, hombro: [0, 0, 0.34] });
  function salta(q, t) {
    const { i } = q, s = S.salta(i), c = S.cae(i), k = cl((t - s) / (c - s)), a = sentado(q, s).q, r = S.rival(i, c), y0 = a.p.y, dx = r.x - a.p.x, dz = r.z - a.p.z, ru = Math.atan2(dx, dz), es = sm(0.05, 0.62, k), e2 = u => (Array.isArray(u) ? u : [u]); void e2;
    const p = V(mx(a.p.x, r.x + 0.10, k), mx(y0, 0.02, k) + 4.905 * (c - s) ** 2 * k * (1 - k) * 1.25, mx(a.p.z, r.z, k)), pi = (o, u) => ({ ul: l3(o.ul, u.ul, es), ll: l3(o.ll, u.ll, es), pie: l3(o.pie, u.pie, es) }), re = g => ({ ul: [0.06, -1, 0.04 * g], ll: [0.03, -1, -0.06], pie: [0.08, -0.95, 0.28] });
    return { p, Q: q.N.base(mx(q.yaw, ru, es), mx(1.28, -0.50, sm(0.05, 1, k)), 0), pel: [0.05 * (1 - es), 0, 0], tro: l3(a.tro, [0.10, 0, 0], es), cab: l3(a.cab, [0.10, 0, 0], es), pier: { L: pi(a.pier.L, re(1)), R: pi(a.pier.R, re(-1)) }, L: [...a.L, [sm(0, 0.45, k), estira(q)]], R: [...a.R, [sm(0, 0.45, k), estira(q)]] };
  }
  function nada(q, t) {
    const { i } = q, c = S.cae(i), r = S.rival(i, t), k = cl((t - c) / 0.72), hu = Math.sin(Math.PI * Math.pow(k, 0.8)) * (k < 1 ? 1 : 0), f = u => S.rival(i, u), a = f(t - 0.10), b = f(t + 0.10), ru0 = Math.atan2(b.x - a.x, b.z - a.z), v = Math.hypot(b.x - a.x, b.z - a.z) / 0.20, fr = sm(r.llega - 0.4, r.llega + 0.2, t), ru = ru0 > 0.4 ? ru0 - TAU : ru0;
    const o = q.N.crol({ x: r.x, z: r.z, rumbo: v < 0.05 ? Math.PI : ru, f: faseNado(S, i, t), y: S.ola(r.x, r.z, t) - 0.070 - 0.46 * hu, amp: (1 - 0.6 * fr) * sm(0.45, 1, k), respira: 1 - 0.3 * fr, cabeceo: mx(mx(-0.50, 0.28, sm(0, 0.6, k)), 0.05, sm(0.6, 1, k)) + 0.18 * fr, lado: i % 2 ? 1 : -1 }), es = 1 - sm(0.70, 1.0, k); if (es > 0) for (const s of ['L', 'R']) o[s] = [...o[s], [es, estira(q)]]; return o;
  }
  // ================================================================ A FLOTE en el corro: bate las piernas, rema con las manos, mira al hombre, nos mira y saluda
  const F = SIT.HOMBRE.fin, NOS = [0.30, -0.10, 0.42, 0.16, -0.34];
  function flota(q, t) {
    const { i, e } = q, r = S.rival(i, t), w = S.ola(r.x, r.z, t), nos = sm(TB.op[1] - 0.15 + 0.11 * i, TB.op[1] + 0.35 + 0.11 * i, t), sl = sm(TB.saludan + 0.07 * i, TB.saludan + 0.34 + 0.07 * i, t) * (1 - sm(TB.marca + 0.4, TB.marca + 0.9, t)), am = Math.atan2(F.x - r.x, F.z - r.z), re = Math.sin(t * TAU * (0.80 + 0.05 * i) + i), bt = Math.sin(t * TAU * 1.1 + i * 2), yaw = am + Math.atan2(Math.sin(NOS[i] - am), Math.cos(NOS[i] - am)) * nos, Qb = q.N.base(yaw, 1.50), p = V(r.x, w - 0.425 * e * q.kH + 0.016 * Math.sin(t * TAU * 0.55 + i * 1.7), r.z), tro = [0.06, 0.06 * re, 0], hd = p.clone().add(V(0, 0.70 * e * q.kH, 0)), cab = l3(haciaCab(Qb, hd, V(F.x, 0.25, F.z), tro), haciaCab(Qb, hd, dron(t), tro), nos), oy = 0.40 * Math.sin((t - TB.saludan) * TAU * (1.35 + 0.08 * i) + i), dr = i % 2 === 0;
    const rema = q.H.dirs({ ua: [0.74, -0.52, 0.42], la: [0.48 + 0.34 * re, -0.10, 0.85], dir: [0.48 + 0.38 * re, -0.02, 0.85], pal: [0, -1, 0], puno: 0.12 }), hola = q.H.dirs({ ua: [0.50, 0.66, 0.40], la: [0.10 + 0.9 * oy, 1, 0.16], dir: [0.06 + 1.2 * oy, 1, 0.10], pal: [0, -0.05, 1], puno: -0.20, pul: -0.35, hombro: [0, 0, 0.30] });
    return { p, Q: Qb, pel: [0.04, 0, 0.03 * re], tro, cab, pier: { L: { ul: [0.30, -0.90, 0.38 + 0.12 * bt], ll: [0.05, -1, -0.35 - 0.20 * bt], pie: [0.2, -0.8, 0.5] }, R: { ul: [0.30, -0.90, 0.38 - 0.12 * bt], ll: [0.05, -1, -0.35 + 0.20 * bt], pie: [0.2, -0.8, 0.5] } }, L: [[1, rema], ...(dr ? [] : [[sl, hola]])], R: [[1, rema], ...(dr ? [[sl, hola]] : [])] };
  }
  const LEE = { ceno: 0.10, cejas: 0.12, entorna: 0.12 }, NOSM = [{ cejas: 0.62, ojoAbre: 0.35, abre: 0.10 }, { cejas: 0.50, ancha: 0.30, ojoAbre: 0.2, dolor: 0.25 }, { cejas: 0.72, ojoAbre: 0.45, abre: 0.06, dolor: 0.2 }, { cejas: 0.45, ancha: 0.35, ojoAbre: 0.25 }, { cejas: 0.60, ojoAbre: 0.35, u: 0.25 }], UY = { abre: 0.42, cejas: 0.8, ojoAbre: 0.6 }, ESF = { ceno: 0.55, entorna: 0.4, abre: 0.18, u: 0.2 }, FEL = { ancha: 0.55, abre: 0.22, cejas: 0.4, entorna: 0.25, sonrie: 0.9 }, fm = (a, b, w) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) o[n] = mx(a[n] || 0, b[n] || 0, w); return o; };
  const parpa = (t, s) => { const u = (t + s * 0.71) / 2.9, k = Math.floor(u); return Math.max(0, 1 - Math.abs((u - k - 0.2 - 0.6 * h1(k + s * 7)) * 2.9) / 0.085); };
  function pon(q, o) { o.p = o.p.clone().multiplyScalar(1 / q.e); C.libre(q.P, o); }
  const visto = t => !(t > TB.marca + 0.9 && t < TB.cambio);
  function set(t, cam) {
    G.visible = visto(t); if (!G.visible) return; const m4 = new THREE.Matrix4();
    for (const q of Q) {
      const { i, P } = q, s = S.salta(i), c = S.cae(i), sec = t < s || t >= TB.cambio, ll = S.rival(i, t).llega; q.N0.U.uMoja.value = sec ? 0 : 1; let car;
      if (sec) { const o = sentado(q, t); pon(q, o.q); const X = V(0, 0, 0).crossVectors(o.b.y.clone().normalize(), o.b.z.clone().normalize()), Lp = P.mesh.localToWorld(o.b.c.clone()), Lq = P.G.quaternion.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(X, o.b.y.clone().normalize(), o.b.z.clone().normalize()))), D = enTabla(q), k = o.sue; const pw = Lp.lerp(D.p, k); pw.y += 0.10 * Math.sin(Math.PI * k); q.L.G.position.copy(pw).multiplyScalar(1 / q.e); q.L.G.quaternion.copy(Lq.slerp(D.Q, k)); q.L.set({ abre: 1 - 0.12 * (1 - k), pasa: 0, t }); const v = t < TB.cambio ? sm(TB.agua - 0.5, TB.agua - 0.1, t) * (1 - sm(TB.agua + 0.9, TB.agua + 1.3, t)) : 0; car = { ...fm(fm(LEE, NOSM[i], o.al), UY, v), mira: [0, mx(-0.20, 0.02, o.al)] }; }
      else { const D = enTabla(q); q.L.G.position.copy(D.p).multiplyScalar(1 / q.e); q.L.G.quaternion.copy(D.Q); q.L.set({ abre: 1 });
        if (t < c) pon(q, salta(q, t)); else if (t < c + 0.12) { pon(q, salta(q, c)); const A = C.foto(P); pon(q, nada(q, t)); const B = C.foto(P); C.mezcla(P, A, B, sm(c, c + 0.12, t)); } else if (t < ll + 0.05) pon(q, nada(q, t)); else if (t < ll + 0.80) { pon(q, nada(q, t)); const A = C.foto(P); pon(q, flota(q, t)); const B = C.foto(P); C.mezcla(P, A, B, sm(ll + 0.05, ll + 0.80, t)); } else pon(q, flota(q, t));
        car = { ...fm(ESF, FEL, sm(ll + 0.2, ll + 0.9, t) * (0.55 + 0.45 * sm(TB.saludan - 0.3, TB.saludan, t))), mira: [0, 0] }; }
      car.parpado = Math.max(car.parpado || 0, parpa(t, i + 1)); q.CARA.set(car); void cam;
    }
  }
  // ================================================================ la espuma y las ondas de los que ya están en el agua
  function espuma(t) {
    const o = []; if (!visto(t) || t >= TB.cambio) return o;
    for (const q of Q) { const { i } = q, c = S.cae(i); if (t < c - 0.02) continue; const f = u => S.rival(i, u), r = f(t), k = t - c, e = f(c);
      if (k < 3.2) o.push({ x: e.x - 0.1, z: e.z, rx: 0.30 + 0.85 * sm(0, 0.5, k) + 0.2 * k, rz: 0.26 + 0.75 * sm(0, 0.5, k) + 0.2 * k, rot: 0.2 * i, tipo: 0, k: 1.05 * Math.exp(-k / 1.1), f: k * 0.6 + i }, { x: e.x - 0.1, z: e.z, rx: 0.4 + 1.4 * k, rz: 0.4 + 1.4 * k, rot: 0, tipo: 2, k: 1.1 * Math.exp(-k / 1.1), f: k, n: 3 });
      if (k < 0.5) continue; const a = f(t - 0.1), b = f(t + 0.1), v = Math.hypot(b.x - a.x, b.z - a.z), nd = (1 - sm(r.llega + 0.1, r.llega + 0.7, t)) * sm(0.5, 0.8, k);
      if (nd > 0 && v > 0.02) { const n = (b.x - a.x) / v, m = (b.z - a.z) / v, ro = Math.atan2(n, m); o.push({ x: r.x - n * 1.02, z: r.z - m * 1.02, rx: 0.25, rz: 0.40, rot: ro, tipo: 0, k: 0.92 * nd, f: t * 2.1 + i }, { x: r.x + n * 0.33, z: r.z + m * 0.33, rx: 0.40, rz: 0.58, rot: ro, tipo: 1, k: 0.48 * nd, f: t + i }); for (let j = 1; j <= 5; j++) { const u = t - j * 0.26; if (u < c + 0.6) break; const p = f(u); o.push({ x: p.x - n * 1.05 + 0.10 * Math.sin(j * 9 + i), z: p.z - m * 1.05, rx: 0.23 + 0.07 * j, rz: 0.29 + 0.04 * j, rot: ro, tipo: 0, k: 0.58 * nd * Math.exp(-j / 2.4), f: j * 0.7 + i }); } }
      if (t > r.llega + 0.3) { const kk = sm(r.llega + 0.3, r.llega + 0.9, t), g = t * 0.52 + i * 0.37; o.push({ x: r.x, z: r.z, rx: 0.34, rz: 0.28, rot: 0, tipo: 1, k: 0.5 * kk, f: g }, { x: r.x, z: r.z, rx: 0.45 + 0.6 * frac(g), rz: 0.45 + 0.6 * frac(g), rot: 0, tipo: 2, k: 0.55 * kk * (1 - frac(g)), f: 0, n: 2 }); } }
    return o;
  }
  const ancla = n => { const q = Q[+n[6]]; return q ? q.P.mesh.localToWorld(q.P._local('head').add(V(0, 0.19, 0.0).applyQuaternion(q.P._qCuerpo('head')))).toArray() : null; };
  void LIBRO; return { G, set, espuma, ancla, Q, C };
}
