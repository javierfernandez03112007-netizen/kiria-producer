// EL NOVATO: el chico que quita el neutro el primero. TODO es función pura de t.   const N = await makeNovato(THREE, R, ctx) → { G, set(t, cam), agarre('N', t), ancla('cabeza' | 'pieza', t) }
// Casa A (q = S.cuentoA(t), segundos de historia a través del bucle): la mano derecha en el asa · tira · se la lleva al pecho y la coge por detrás con la izquierda · revienta la primera guirnalda: suelta el asa y se cubre con la derecha
// mientras sale de espaldas a trompicones · q = 0, la portada: encogido, el brazo por encima del casco, la cara al cielo y el neutro en la izquierda, con la N hacia nosotros · se encoge con cada traca · asoma, mira la pieza, mira la casa.
// Casa B (la pregunta): detrás del arcón, con las manos vacías; mira las cuatro piezas el MISMO rato cada una, a su compañera, se rasca el casco, se encoge de hombros. Nada señala una pieza.
import { cl, mx, sm, pr, kf, hz } from './estado.js';
import { makeBombero, parpadeo, saltitos } from './persona.js';
import { manoReposo, DEDOS } from './epi_electrico.js';
const TAU = Math.PI * 2, GR = Math.PI / 180;
const pega = (t, t0, d, sube = 0.07) => (t < t0 ? 0 : Math.exp(-(t - t0) / d) * Math.sin(Math.min(1, (t - t0) / sube) * Math.PI / 2)), tramo = (t, a, b, da = 0.2, db = 0.3) => sm(a, a + da, t) * (1 - sm(b, b + db, t));
const on = (t, s, f) => 0.6 * Math.sin(t * f * TAU + s * 7.3) + 0.4 * Math.sin(t * f * 1.73 * TAU + s * 3.1);

// una mano cerrada alrededor de una pieza (cajas en los ejes de la pieza), con la mano puesta como se quiera: palma y pulgar en los ejes de la PIEZA; el punto «toca» de la pieza queda a [dedos, palma, pulgar] de la muñeca.
// Se calcula UNA vez, en reposo. → { capa(p, q, codo, { suelta, hombro }) } para C.pon: lleva la mano a donde la pieza está en p, q (mundo)
function garra(THREE, P, s, { palma, pulgar, toca, en, cajas, dedos = [1.15, 1.1, 0.8], yema = null, gordo = 0.0112 }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Q4 = THREE.Quaternion, M4 = THREE.Matrix4, M = manoReposo(THREE, P, s), k = M.k, r = P.rest, izq = s === 'L', cr = (a, b) => V(0, 0, 0).crossVectors(a, b);
  const nP = V(...palma).normalize(), lP = V(...pulgar); lP.addScaledVector(nP, -lP.dot(nP)).normalize(); const nR = M.n.clone(), lR = M.l.clone().addScaledVector(nR, -M.l.dot(nR)).normalize(), lado = Math.sign(cr(lR, nR).dot(M.d)), dP = cr(lP, nP).multiplyScalar(lado), dR = cr(lR, nR).multiplyScalar(lado);
  const Qr = new Q4().setFromRotationMatrix(new M4().makeBasis(nR, lR, dR).multiply(new M4().makeBasis(nP, lP, dP).transpose())), Qi = Qr.clone().invert();      // la pieza vista desde la mano en reposo
  const c = V(0, 0, 0).addScaledVector(dR, en[0] * k).addScaledVector(nR, en[1] * k).addScaledVector(lR, en[2] * k).sub(V(...toca).applyQuaternion(Qr)), cen = M.h.clone().add(c);
  const sdf = p => { const q = p.clone().sub(cen).applyQuaternion(Qi); let m = 9; for (const [x, y, z, a, b, e] of cajas) { const X = Math.abs(q.x - x) - a, Y = Math.abs(q.y - y) - b, Z = Math.abs(q.z - z) - e; m = Math.min(m, Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0)); } return m; };
  const HU = DEDOS(s), ang = {}; for (const h of HU) ang[h] = new Q4();
  const cadena = f => { const o = [], q = new Q4(); let p = r[`finger${f}-1.${s}`].h.clone(); for (let j = 1; j <= 3; j++) { const b = r[`finger${f}-${j}.${s}`]; q.multiply(ang[`finger${f}-${j}.${s}`]); o.push(p.clone()); const sig = j < 3 ? r[`finger${f}-${j + 1}.${s}`].h : b.t; p = p.clone().add(sig.clone().sub(b.h).applyQuaternion(q)); } o.push(p); return o; };
  const roza = (f, j0) => { const C = cadena(f); let m = 9; for (let j = j0; j < 3; j++) for (let i = 1; i <= 6; i++) m = Math.min(m, sdf(C[j].clone().lerp(C[j + 1], i / 6)) - (gordo - 0.0012 * j) * k); return m; };
  for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = r[`finger${f}-${j}.${s}`], eje = cr(b.t.clone().sub(b.h).normalize(), M.n).normalize(), nm = `finger${f}-${j}.${s}`; let a = -0.3; ang[nm].setFromAxisAngle(eje, a); if (roza(f, j - 1) < 0) continue; while (a < dedos[j - 1]) { a += 0.02; ang[nm].setFromAxisAngle(eje, a); if (roza(f, j - 1) < 0) { ang[nm].setFromAxisAngle(eje, a - 0.02); break; } } }
  if (yema) { const meta = cen.clone().add(V(...yema).applyQuaternion(Qr)), TP = [1.1, 0.75, 0.7]; for (let v = 0; v < 40; v++) for (let j = 3; j >= 1; j--) { const nm = `finger1-${j}.${s}`, C = cadena(1), o = C[j - 1], a = C[3].clone().sub(o).normalize(), b = meta.clone().sub(o).normalize(), an = Math.min(0.2, a.angleTo(b)); if (an < 1e-3) continue; const ej = cr(a, b).normalize(), qp = new Q4(); for (let i = 1; i < j; i++) qp.multiply(ang[`finger1-${i}.${s}`]); ang[nm].multiply(new Q4().setFromAxisAngle(ej.applyQuaternion(qp.multiply(ang[nm]).invert()), an)); const w = 2 * Math.acos(cl(Math.abs(ang[nm].w))); if (w > TP[j - 1]) ang[nm].slerp(new Q4(), 1 - TP[j - 1] / w); } }
  const ab = {}; for (const h of HU) ab[h] = new Q4().slerp(ang[h], +h[6] === 1 ? 0.35 : 0.30);
  const reparte = P => { const nW = `wrist.${s}`, q = P.bone[nW].quaternion, u = M.fa, w = 2 * Math.atan2(q.x * u.x + q.y * u.y + q.z * u.z, q.w), tw = Math.atan2(Math.sin(w), Math.cos(w)), Q = P._qCuerpo(nW); P.bone[`lowerarm02.${s}`].quaternion.multiply(new Q4().setFromAxisAngle(u, tw * 0.62)); P._fijarQ(nW, Q); };
  const o = { err: 0, doblez: 0, capa: (p, q, codo, { suelta = 0, hombro = [0, 0, 0] } = {}) => P => {
    const g = izq ? 1 : -1; P.girar(`clavicle.${s}`, hombro[0], hombro[1] * g, hombro[2] * g); P.mesh.updateMatrixWorld(true); const pb = P.mesh.worldToLocal(p.clone()), Qp = P.mesh.getWorldQuaternion(new Q4()).invert().multiply(q).multiply(Qi), W = pb.sub(c.clone().applyQuaternion(Qp));
    P.ik(s, W, V(codo[0] * g, codo[1], codo[2])); P._fijarQ(`wrist.${s}`, Qp); reparte(P); for (const h of HU) P.bone[h].quaternion.copy(ang[h]).slerp(ab[h], suelta); o.err = P._local(`wrist.${s}`).distanceTo(W); o.doblez = 2 * Math.acos(cl(Math.abs(P.bone[`wrist.${s}`].quaternion.w))) / GR;
  } };
  return o;
}

export async function makeNovato(THREE, R, ctx) {
  const { S, T, SIT } = ctx, TB = S.TB, B = await makeBombero(THREE, R, 'novato', { guantes: 0xf0700f, cara: { luz: 0.95 } }), { P, C, CARA, V, yCad, kH, G } = B, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, n3 = (x, y, z) => V(x, y, z).normalize(), sg = s => (s === 'L' ? 1 : -1);
  const sitio = s => ({ x: s.x, z: s.z, yaw: s.yaw * GR }), b0 = sitio(SIT.NOVATO.caja), b2 = sitio(SIT.NOVATO.susto), bB = sitio(SIT.NOVATO_B), H = V(...SIT.hueco(SIT.CAJA_A, 'N')), ASA = SIT.ASA, PZ = SIT.PIEZA;
  const eul = (x, y, z) => new Q4().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), enM = (b, v) => { const [x, z] = C.del(b, v[0] * kH, v[2] * kH); return V(x, v[1] * kH, z); };     // del marco de sus pies (izquierda, arriba, delante) al mundo

  // ---------------------------------------------------------------- las dos manos y la pieza
  const barra = [ASA[0], ASA[1], ASA[2], 0.014, 0.055, 0.014], cuerpoP = [0, 0, 0, PZ.ancho / 2, PZ.alto / 2, PZ.fondo / 2];
  const GD = garra(THREE, P, 'R', { palma: [-0.62, 0, -0.78], pulgar: [0, 1, 0.1], toca: ASA, en: [0.098, 0.034, 0.0], cajas: [barra], dedos: [1.35, 1.45, 0.9], yema: [0.012, 0.058, 0.118] });                 // el puño en el asa
  const GI = garra(THREE, P, 'L', { palma: [0, 0, 1], pulgar: [-Math.sin(0.42), Math.cos(0.42), 0], toca: [0, -0.035, -PZ.fondo / 2], en: [0.094, 0.022, 0.004], cajas: [cuerpoP], dedos: [0.9, 1.2, 0.9], yema: [-PZ.ancho / 2 - 0.012, 0.030, 0.008] });     // por detrás, como quien enseña un móvil: la cara de la N queda limpia

  // ================================================================ CASA A
  const E1 = S.tracas.map(q => q[2]).filter(q => q < TB.revienta - 0.3).sort((a, b) => a - b), Q0 = E1[0], RV = TB.revienta, HAN = Math.max(RV + 0.75, T.han - 0.10), PI0 = TB.pieza, NEU = Math.max(T.neutro, PI0 + 0.12), MI = Math.max(HAN + 0.50, PI0 - 0.62);      // Q0: revienta la primera (−0,58)
  const bi = { x: mx(b0.x, b2.x, 0.36), z: mx(b0.z, b2.z, 0.36), yaw: mx(b0.yaw, b2.yaw, 0.20) }, bm = { x: mx(b0.x, b2.x, 0.72), z: mx(b0.z, b2.z, 0.72), yaw: mx(b0.yaw, b2.yaw, 0.62) };
  const F0 = B.pies(b0, 0.13, 0.12, 0.20, -0.16, -0.10, -0.30), FI = B.pies(bi, 0.14, 0.10, 0.10, -0.17, -0.10, -0.45), FM = B.pies(bm, 0.17, 0.02, 0.20, -0.17, -0.02, -0.30), F2 = B.pies(b2, 0.21, 0.13, 0.34, -0.20, -0.13, -0.42), FR = B.pies(b2, 0.21, 0.13, 0.34, -0.215, -0.195, -0.44), F3 = B.pies(b2, 0.17, 0.09, 0.26, -0.20, -0.13, -0.42);
  const PASOS = [[-0.80, 0.22, FI, 'R'], [Q0 + 0.02, 0.19, FM, 'L'], [Q0 + 0.19, 0.19, F2, 'R'], [Q0 + 0.36, 0.21, F2, 'L'], [HAN + 0.25, 0.30, F3, 'L']];
  PASOS.splice(4, 0, [S.traca(0, 3)[2] + 0.27, 0.20, FR, 'R']);                                                              // la traca del otro lado le hace echar el pie atrás
  const pisa = (q, s) => { let a = F0[s]; for (const [t0, d, f, z] of PASOS) { if (z !== s) continue; const k = pr(q, t0, d); if (k <= 0) break; if (k < 1) return C.paso(a, f[s], k, d < 0.25 ? 0.045 : 0.035, 0); a = f[s]; } return a; };
  const CAM = [[-0.86, [b0.x, b0.z, b0.yaw]], [-0.66, [mx(b0.x, bi.x, 0.55), mx(b0.z, bi.z, 0.55), mx(b0.yaw, bi.yaw, 0.7)]], [Q0 + 0.12, [mx(bi.x, bm.x, 0.35), mx(bi.z, bm.z, 0.35), mx(bi.yaw, bm.yaw, 0.35)]], [Q0 + 0.33, [mx(bm.x, b2.x, 0.45), mx(bm.z, b2.z, 0.45), mx(bm.yaw, b2.yaw, 0.6)]], [Q0 + 0.52, [b2.x, b2.z, b2.yaw]], [Q0 + 0.80, [b2.x, b2.z, b2.yaw]]];
  // los estremecimientos: cada bombilla de las que caen cerca, un tironcito suave (subida de 60 ms)
  const cerca = S.estallidos.map((e, i) => [e.t, (0.45 + 0.55 * Math.abs(Math.sin(i * 7.7))) * (e.f <= 2 ? 1 : 0.7)]), temblor = q => { let v = 0; for (const [t0, k] of cerca) if (q > t0 && q < t0 + 0.7) v += k * pega(q, t0, 0.10, 0.06); return 1 - Math.exp(-0.55 * v); };
  const CIELO = V(b2.x + 0.55, 5.6, b2.z + 2.6), CASA_A = V(b2.x + 6.5, 6.6, b2.z + 0.6);                                     // lo que mira cuando le llueve encima · la casa, por encima de su hombro
  const ASOMA = V(b2.x + 0.40, 3.7, b2.z + 3.6);                                                                            // agachado, lo que alcanza a mirar por debajo de la mano (más arriba, el cuello se daría la vuelta)
  // EL ARRANQUE (0 … RV): no puede quedarse quieto, es lo primero que se ve. Respingo · «¿he sido yo?»: suelta el casco y mira la pieza que tiene en la mano · la traca del otro lado le hace encogerse · al cielo
  const TR3 = S.traca(0, 3)[2], DU0 = Math.max(0.34, T.cortan - 0.02), DU1 = TR3 + 0.22, RESP = [[0.02, 0.55], [0.24, 0.8], [DU1, 1.25], [DU1 + 0.30, 0.7], [Math.max(DU1 + 0.55, T.arriba + 0.02), 0.55]];
  const respingo = q => { let v = 0; for (const [t0, k] of RESP) v += k * pega(q, t0, 0.15, 0.075); return v * (1 - sm(RV - 0.06, RV + 0.06, q)); }, ladea = q => hzP(q);
  const hzP = q => kf(q, [[-0.10, 0], [0.26, -1], [DU0 + 0.22, -0.35], [DU1 - 0.02, -0.15], [DU1 + 0.24, 1], [RV - 0.12, 0.35], [RV + 0.18, 0]]);
  const duda = q => tramo(q, DU0, DU1 - 0.05, 0.26, 0.23);                                              // el rato en que se mira la mano
  const AR1 = V(b2.x + 1.75, 5.2, b2.z + 2.7), AR2 = V(b2.x - 0.10, 4.7, b2.z + 3.0);
  // brazos sueltos
  const queHago = (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.24 * e); P.apuntar(C.UA(s), n3(0.92 * e, -0.42, 0.30)); P.apuntar(C.LA(s), n3(0.42 * e, 0.86, 0.52)); P._mano(s, V(0.30 * e, 0.92, 0.28), V(-0.30 * e, 0.10, 0.95)); P.puño(s, 0.12); };      // la mano abierta, arriba y a un lado: «¿pero qué…?»
  const tapa = (fue, tiem = 0) => (P, s) => { const e = sg(s), q = P._qCuerpo('head').slerp(P._qCuerpo('spine01'), 0.45), h = P._local('head'); P.girar(`clavicle.${s}`, 0, -0.10 * e, 0.36 * e); P.ik(s, h.clone().add(V(0.158 * e, 0.205 + 0.010 * tiem, 0.110).multiplyScalar(kH).applyQuaternion(q)), V(1.0 * e, 0.05, 0.62 - 0.45 * fue)); P._mano(s, V(-0.94 * e, 0.16, -0.24).applyQuaternion(q), V(-0.10 * e, -1, -0.05).applyQuaternion(q)); P.puño(s, 0.24); };
  const fuera = (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0.10 * e, 0.30 * e); P.apuntar(C.UA(s), n3(1.0 * e, 0.10, -0.22)); P.apuntar(C.LA(s), n3(0.22 * e, 1, 0.02)); P._mano(s, V(-0.05 * e, 1, 0.12), V(-0.75 * e, 0, 0.65)); P.puño(s, 0.18); };      // de camino al casco: por fuera del hombro y ya por encima de la cabeza
  const aUnLado = (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0.12 * e, 0.10 * e); P.apuntar(C.UA(s), n3(0.80 * e, -0.62, -0.20)); P.apuntar(C.LA(s), n3(0.80 * e, 0.10, 0.42)); P._mano(s, V(0.72 * e, 0.35, 0.40), V(-0.30 * e, -0.55, 0.70)); P.puño(s, 0.18); };      // antes: suelta el asa y abre el brazo, por debajo de la barbilla
  const suelto = (ab = 0.30, fl = 0.42) => (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.03 * e); P.apuntar(C.UA(s), n3(ab * e, -1, 0.04)); P.apuntar(C.LA(s), n3(0.16 * e, -1, fl)); P._mano(s, V(0.02 * e, -1, fl * 0.7), V(-0.9 * e, 0, -0.35)); P.puño(s, 0.36); };
  const palmaArriba = (k, ab = 1) => (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0, 0.32 * k * e); P.apuntar(C.UA(s), n3(0.40 * ab * e, -1, 0.16)); P.apuntar(C.LA(s), n3(0.62 * ab * e, -0.30 + 0.30 * k, 0.80)); P._mano(s, V(0.62 * e, 0.02 + 0.1 * k, 0.75), V(-0.12 * e, 1, 0.25)); P.puño(s, 0.20); };
  const delante = (P, s) => { const e = sg(s); P.apuntar(C.UA(s), n3(0.30 * e, -1, 0.34)); P.apuntar(C.LA(s), n3(0.16 * e, 0.30, 0.95)); P._mano(s, V(0.05 * e, 0.35, 0.95), V(-0.35 * e, -0.92, 0.2)); P.puño(s, 0.22); };                                       // al bajar el brazo, por delante
  const espera = (P, s) => { const e = sg(s); P.apuntar(C.UA(s), n3(0.30 * e, -1, 0.30)); P.apuntar(C.LA(s), n3(-0.10 * e, 0.05, 1)); P._mano(s, V(0.15 * e, 0.45, 0.9), V(-0.75 * e, 0.5, 0.3)); P.puño(s, 0.25); };                       // la izquierda, delante del pecho, lista para coger la pieza

  // la pieza en el mundo mientras la lleva (q ≥ −0,95) y todos los pesos de la actuación
  function guion(q) {
    const g = { q, tira: sm(-0.95, -0.80, q), pecho: sm(-0.83, -0.62, q), coge: sm(-0.68, -0.60, q), sale: sm(Q0 + 0.03, Q0 + 0.33, q), susto: sm(Q0 - 0.01, Q0 + 0.16, q), alto: sm(Q0 + 0.30, -0.02, q), tem: q > Q0 - 0.1 ? temblor(q) : 0 };
    g.cubre = sm(RV + 0.01, RV + 0.36, q) * (1 - sm(HAN, HAN + 0.62, q)); g.espia = tramo(q, RV + 0.72, HAN + 0.3, 0.30, 0.3) * g.cubre;                                                  // el gordo: agachado y tapado · a mitad, asoma los ojos
    g.resp = respingo(q); g.lad = ladea(q) * (1 - g.cubre); g.duda = duda(q - 0.03); g.dudaI = duda(q); g.dudaD = duda(q - 0.075);      // primero los ojos, luego la pieza, luego la otra mano
    g.calma = sm(HAN, HAN + 0.75, q); g.mira = sm(MI, MI + 0.40, q) * (1 - sm(NEU - 0.02, NEU + 0.26, q)); g.casa = sm(NEU, NEU + 0.44, q); g.ensena = sm(HAN + 0.25, MI + 0.35, q); return g;
  }
  const raiz = q => { const [x, z, yaw] = hz(q, CAM); return { x, z, yaw }; };
  function pieza(q, g) {                                            // { p, q }: por dónde va el neutro. Del hueco, recta hacia fuera; al pecho; y con él
    const b = raiz(q), gq = eul(0, b.yaw, 0), sal = 0.165 * (1 - Math.pow(1 - pr(q, -0.95, 0.20), 2.2)), p0 = H.clone().add(V(0, 0.006 * Math.sin(Math.PI * pr(q, -0.95, 0.12)), sal));
    const kc = g.cubre, ke = g.ensena, vi = 0.006 * on(q, 2, 1.1) * (1 - g.calma) + 0.0025 * on(q, 4, 0.45);
    let v = [mx(0.05, 0.262, g.alto), mx(1.255, 1.275, g.alto) - 0.030 * g.tem, mx(0.36, 0.530, g.alto) - 0.03 * g.tem]; const a = (u, k) => { v = v.map((x, i) => mx(x, u[i], k)); };
    a([0.285, 1.115, 0.500], g.dudaI); v[1] -= 0.045 * respingo(q - 0.045); v[0] += 0.03 * g.lad;
    a([0.285, 0.875, 0.45], kc); a([0.050, 1.265, 0.420], ke); a([0.085, 1.245, 0.375], g.casa); v[1] += vi; v[0] += 0.7 * vi;
    const rot = [mx(mx(-0.04, -0.10, g.alto), -0.16, ke), mx(mx(0, -0.12, g.alto), -0.08, ke), mx(mx(mx(0.05, 0.36, g.alto), 0.20, ke), 0.55, kc) + 0.05 * g.tem], qb = gq.clone().multiply(eul(...rot));
    const p = p0.lerp(enM(b, v), g.pecho), giro = new Q4().slerp(qb, sm(-0.72, Q0 + 0.42, q)); return { p, q: giro };
  }
  function cuentoA(q) {
    const g = guion(q), b = raiz(q), Z = pieza(q, g), re = Math.sin(q * TAU * mx(0.72, 0.36, g.calma)), sus = g.susto * (1 - g.calma), hop = q > Q0 && q < Q0 + 0.24 ? Math.sin(Math.PI * (q - Q0) / 0.24) : 0, antes = 1 - sm(-0.86, -0.62, q), tir = pega(q, -0.93, 0.10, 0.09), ant = tramo(q, -1.12, -0.97, 0.12, 0.05);
    const med = q < Q0 + 0.6 ? Math.sin(Math.PI * pr(q, -0.80, Q0 + 0.6 + 0.80)) : 0, golpe = pega(q, RV, 0.18, 0.09), baja = 0.018 + 0.075 * med + 0.155 * g.alto * (1 - g.calma) + 0.035 * g.tem * (1 - g.calma) + 0.030 * golpe + 0.185 * g.cubre - 0.02 * g.espia + 0.095 * g.resp - 0.035 * g.duda, w = 0.012 * on(q, 9, 0.17);
    const lee = g.mira, casa = g.casa;
    const est = { x: b.x + w * Math.cos(b.yaw) - 0.015 * g.alto * (1 - g.calma) + 0.085 * g.lad, z: b.z - 0.05 * g.cubre - 0.03 * g.resp, yaw: b.yaw, y: yCad - baja + 0.030 * hop * (1 - g.alto) + 0.003 * re,
      pel: [0.02 + 0.05 * sus + 0.17 * g.cubre - 0.04 * tir, 0.05 * antes + 0.10 * casa, 0.035 * antes - 0.05 * g.alto * (1 - g.calma) + 0.03 * g.calma + 0.035 * g.lad],
      tro: [0.17 * g.resp - 0.05 * g.duda + 0.15 * antes - 0.05 * ant + 0.10 * ant - 0.13 * tir + 0.16 * sus + 0.10 * g.tem * (1 - g.calma) + 0.33 * g.cubre + 0.07 * g.calma * (1 - casa) - 0.05 * casa + 0.012 * re, 0.16 * antes - 0.10 * g.alto * (1 - g.calma) + 0.05 * lee + 0.30 * casa + 0.13 * g.lad + 0.08 * g.duda, -0.03 * antes - 0.10 * g.alto * (1 - g.calma) - 0.04 * g.calma + 0.05 * g.cubre - 0.11 * g.lad],
      cab: [0, 0, 0], pies: { L: pisa(q, 'L'), R: pisa(q, 'R') }, rods: [] };
    // la cabeza: a la pieza → arriba (respingo) → al cielo por encima de nosotros → a la pieza de su mano → a la casa, por encima del hombro
    const Po = Z.p.clone(), arriba = CIELO, cam0 = V(b2.x + 0.3, 2.2, b2.z + 3);
    est.mira = [[-9, H.clone().add(V(0, 0.05, 0))], [-0.86, Po, 0.2], [Q0 + 0.01, V(b0.x + 1.6, 6.5, b0.z + 1.8), 0.14], [Q0 + 0.24, arriba, 0.22], [0.05, AR1, 0.24], [DU0 + 0.02, Po, 0.24], [DU1 - 0.02, AR2, 0.20], [DU1 + 0.44, arriba, 0.26], [RV + 0.02, V(b2.x + 0.25, 0.75, b2.z + 1.2), 0.24], [RV + 0.72, ASOMA, 0.34], [HAN + 0.18, cam0, 0.4], [MI, Po, 0.36], [NEU - 0.10, CASA_A, 0.40]];
    est.cab = [0.10 * g.resp - 0.22 * g.duda - 0.10 * g.alto * (1 - g.calma) * (1 - g.cubre) + 0.09 * g.tem * (1 - g.calma) * (1 - g.cubre) + 0.10 * g.cubre * (1 - g.espia) - 0.38 * lee - 0.24 * casa, 0.10 * lee, (0.12 * g.alto * (1 - g.calma) - 0.07 * g.cubre + 0.05 * lee - 0.08 * casa)];
    // brazos
    const enc = 0.30 * sus * (1 - g.calma) + 0.20 * g.resp + 0.05 * g.duda, Ld = [[1, espera], [sm(-0.76, -0.64, q), GI.capa(Z.p, Z.q, [0.55, -1, -0.10], { suelta: 1 - g.coge, hombro: [0, 0, enc] })]], Rd = [[1, GD.capa(Z.p, Z.q, [0.55, -1, 0.05], { suelta: sm(Q0 - 0.02, Q0 + 0.05, q), hombro: [0, 0.10 * antes, 0] })]];
    const kl = sm(Q0 - 0.02, Q0 + 0.17, q), kf0 = sm(Q0 + 0.10, Q0 + 0.27, q), kt = sm(Q0 + 0.19, Q0 + 0.41, q); if (kl > 0 && kf0 < 1) Rd.push([kl, aUnLado]); if (kf0 > 0 && kt < 1) Rd.push([kf0, fuera]); if (kt > 0) Rd.push([kt, tapa(sm(DU1, DU1 + 0.3, q) * (1 - sm(RV, RV + 0.3, q)), g.tem)]); if (g.dudaD > 0) Rd.push([0.92 * g.dudaD, queHago]); const km = sm(HAN + 0.08, HAN + 0.46, q), kb = sm(HAN + 0.36, HAN + 0.95, q); if (km > 0) Rd.push([km, delante]); if (kb > 0) Rd.push([kb, suelto(0.30, 0.36)]); if (casa > 0) Rd.push([0.85 * casa, palmaArriba(1)]);
    est.L = Ld; est.R = Rd; est.g = g; est.Z = Z; return est;
  }
  function caraA(q, e) {
    const g = e.g, f = {}, apr = g.cubre * (1 - g.espia), mie = g.susto * (1 - g.calma), v = mie * (1 - apr), post = g.calma;
    f.abre = 0.02 + 0.50 * v * (1 + 0.25 * g.resp) * (1 - 0.62 * g.duda) + 0.12 * apr + 0.16 * post + 0.34 * g.casa; f.ancha = 0.12 * v - 0.25 * apr - 0.25 * post + 0.10 * (1 - g.susto); f.eleva = 0.12 * v + 0.20 * apr; f.cuello = 0.35 * v + 0.7 * apr; f.u = 0.18 * post;
    f.cejas = 0.95 * v + 0.60 * post * (1 - 0.2 * g.mira) + 0.55 * g.casa; f.dolor = 0.55 * v + 0.75 * post + 0.10 * g.casa + 0.55 * apr; f.ceno = 0.26 * (1 - g.susto) + 0.75 * apr; f.ojoAbre = 0.15 + 0.90 * v + 0.35 * post * (1 - 1.2 * g.mira) + 0.45 * g.casa; f.entorna = 0.12 * (1 - g.susto) + 0.8 * apr; f.cierra = 0.10 * (1 - g.susto);
    f.parpado = Math.max(parpadeo(q + 40, 3, [Q0 - 0.02, Q0 + 0.10, 0.25, DU0 + 0.06, DU1 + 0.02, RV, HAN + 0.55, MI + 0.10, NEU + 0.02], 0) * (1 - 0.3 * v), 0.95 * apr, 0.20 * g.mira);
    const foco = q < -0.86 ? H : q < Q0 + 0.03 ? e.Z.p : g.duda > 0.45 ? e.Z.p : apr > 0.5 ? V(b2.x, 0.6, b2.z + 1) : g.casa > 0.05 ? CASA_A : q > MI - 0.09 ? e.Z.p : q > HAN + 0.05 ? V(b2.x + 0.4, 2.0, b2.z + 3) : CIELO; return [f, foco, 0.02 + 0.03 * mie];
  }

  // ================================================================ LA PREGUNTA (casa B): t0 … t1, con las manos vacías
  const P0 = T.y8 - 0.8, P1 = TB.casa - 0.5, FB = B.pies(bB, 0.13, 0.05, 0.28, -0.14, -0.03, -0.30), PZS = SIT.ORDEN.map(n => V(SIT.ARCON.x + SIT.EN_ARCON[n], SIT.ARCON.alto + PZ.alto * 0.6, SIT.ARCON.z));
  const LE = T.luz8 - 0.14, FL = T.pones + 0.08, dL = (FL - LE) / 4, ELLA = V(SIT.VETERANA.pregunta.x + 0.05, 1.56, SIT.VETERANA.pregunta.z + 0.05), COM = TB.comenta, RA = Math.min(FL + 0.10, COM - 0.72), VU = TB.vuelve;           // las cuatro piezas, el MISMO rato cada una
  const rascar = t => (P, s) => { const e = sg(s), q = P._qCuerpo('head'), h = P._local('head'), w = Math.sin((t - RA) * TAU * 3.0) * tramo(t, RA + 0.28, COM - 0.36, 0.08, 0.1); P.girar(`clavicle.${s}`, 0, 0, 0.30 * e); P.ik(s, h.clone().add(V(0.176 * e, 0.150 + 0.012 * w, -0.020 + 0.016 * w).multiplyScalar(kH).applyQuaternion(q)), V(1.0 * e, -0.05, 0.20)); P._mano(s, V(-0.50 * e, 0.80, -0.22).applyQuaternion(q), V(-0.85 * e, -0.50, 0).applyQuaternion(q)); P.puño(s, 0.40 + 0.12 * w); };
  const alLado = (P, s) => { const e = sg(s); P.girar(`clavicle.${s}`, 0, 0.06 * e, 0.20 * e); P.apuntar(C.UA(s), n3(1.0 * e, -0.30, -0.18)); P.apuntar(C.LA(s), n3(0.42 * e, 0.95, -0.02)); P._mano(s, V(0.05 * e, 1, 0.05), V(-0.95 * e, 0.05, 0.25)); P.puño(s, 0.36); };      // de la cadera al casco y vuelta, por fuera: nunca por delante de la cara
  const cadera = (P, s) => { const e = sg(s), c = P._local('spine05'), q = P._qCuerpo('spine05'); P.girar(`clavicle.${s}`, 0, -0.06 * e, 0.05 * e); P.ik(s, c.add(V(0.215 * e, 0.030, 0.075).multiplyScalar(kH).applyQuaternion(q)), V(1.0 * e, -0.15, -0.55)); P._mano(s, V(-0.55 * e, -0.55, 0.62).applyQuaternion(q), V(-0.75 * e, 0.05, -0.62).applyQuaternion(q)); P.puño(s, 0.42); };
  function preguntaB(t) {
    const re = Math.sin(t * TAU * 0.27), enc = tramo(t, COM - 0.12, VU + 0.12, 0.30, 0.30), ras = tramo(t, RA, COM - 0.42, 0.30, 0.28), lad = tramo(t, RA - 0.16, COM - 0.30, 0.38, 0.36), peso = kf(t, [[LE + 1.2 * dL, -1], [LE + 2.8 * dL, 1], [COM - 0.1, 0.6], [VU + 0.2, 0]]), ali = sm(VU + 0.10, VU + 0.55, t), lee = tramo(t, LE - 0.1, FL - 0.02, 0.2, 0.28), lat = 0.038 * peso + 0.006 * on(t, 3, 0.2);
    const q = { x: bB.x + Math.cos(bB.yaw) * lat, z: bB.z - Math.sin(bB.yaw) * lat, yaw: bB.yaw, y: yCad - 0.016 - 0.012 * enc + 0.012 * ali + 0.003 * re, pel: [0.01, 0.04 * peso, -0.045 * peso], tro: [0.09 * lee + 0.05 - 0.07 * ali + 0.012 * re, 0.05 * peso, 0.055 * peso + 0.03 * enc], pies: { L: FB.L, R: FB.R }, rods: [] };
    q.mira = [[-9, V(ELLA.x, 1.3, ELLA.z + 0.6)], ...PZS.map((p, i) => [LE + i * dL, p, Math.min(0.26, dL * 0.85)]), [FL, V(ELLA.x + 0.25, 1.72, ELLA.z + 1.15), 0.26], [FL + 0.34, V(bB.x - 0.25, 2.55, bB.z + 4.4), 0.32], [COM - 0.16, V(11.4, 1.66, 8.4), 0.30], [VU + 0.03, V(bB.x - 0.9, 5.2, bB.z + 2.4), 0.36]];
    q.cab = [-0.56 * lee - 0.05 * enc, 0, 0.05 * peso - 0.10 * ras + 0.13 * enc - 0.05 * ali];
    q.R = [[1, suelto(0.30, 0.42)], [enc, palmaArriba(1)]]; q.L = [[1, suelto(0.28, 0.34)], [1 - Math.max(enc, sm(VU, VU + 0.3, t)), cadera], [lad, alLado], [ras, rascar(t)], [enc, palmaArriba(1, 0.70)]];
    q.gB = { enc, ras, ali, lee }; return q;
  }
  function caraB(t, e) {
    const g = e.gB, f = {}; f.abre = 0.03 + 0.09 * g.enc + 0.16 * g.ali; f.ancha = 0.05 + 0.28 * g.enc + 0.62 * g.ali; f.u = 0.22 * g.lee; f.cierra = 0.30 * g.lee + 0.25 * g.ras; f.cejas = 0.12 + 0.70 * g.enc + 0.55 * g.ali + 0.30 * g.ras; f.dolor = 0.30 * g.ras + 0.45 * g.enc * (1 - g.ali) + 0.15 * g.lee; f.ceno = 0.45 * g.lee + 0.20 * g.ras; f.eleva = 0.15 * g.ali; f.cuello = 0.22 * g.enc; f.ojoAbre = 0.12 + 0.15 * g.enc + 0.35 * g.ali; f.entorna = 0.12 * g.lee;
    f.parpado = parpadeo(t, 5, [LE - 0.03, FL + 0.02, COM - 0.14, VU + 0.05], 0); let foco = V(ELLA.x, 1.3, ELLA.z + 0.6); for (const [t0, p] of e.mira) if (t >= t0 - 0.07) foco = p; if (t >= FL - 0.07 && t < FL + 0.27) foco = ELLA; return [f, foco, 0.022];
  }

  // ================================================================ montaje
  CARA.mesh.castShadow = false;                                       // la cara va dentro del casco: su sombra no se ve y son 54.000 triángulos con formas (la cara fina se queda: con la malla ligera la boca abierta desaparece). El traje, fino solo de cerca
  const EST = { e: null }; let ultimo = null; const Mz = new M4(), uno = V(1, 1, 1);
  const visto = t => { const q = S.cuentoA(t); return q !== null ? q : t >= P0 && t <= P1 ? 'B' : null; };
  function pose(t) { if (ultimo === t) return EST.e; ultimo = t; const v = visto(t); EST.v = v; if (v === null) { EST.e = null; return null; } EST.e = v === 'B' ? preguntaB(t) : cuentoA(v); C.pon(P, EST.e, v === 'B' ? t : v); return EST.e; }
  let actual = null; const enOtro = (t, f) => { const a = actual; pose(t); const r = f(EST.e); if (a !== null && a !== t) pose(a); return r; };                                                 // otro módulo pregunta por otro instante: después se vuelve a la postura del fotograma
  const cen = new THREE.Vector3(), fru = new THREE.Frustum(), esf = new THREE.Sphere();
  function set(t, cam) {
    actual = t; const v = visto(t); if (v === null) { G.visible = false; return; } const s = v === 'B' ? bB : raiz(v);
    if (cam) { fru.setFromProjectionMatrix(pro2.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); esf.set(cen.set(s.x, 0.95, s.z), 1.25); G.visible = fru.intersectsSphere(esf); if (!G.visible) return; } else G.visible = true;
    const e = pose(t), [f, foco, k] = v === 'B' ? caraB(t, e) : caraA(v, e), m = B.mira(foco), kn = v === 'B' ? 1 : sm(NEU - 0.10, NEU + 0.10, v), [x, y] = saltitos(v === 'B' ? t : v + 40, 5, k); f.mira = [cl(m[0] + x, -0.34, 0.34), cl(m[1] + y, -0.38, v === 'B' ? 0.13 : 0.17 - 0.15 * tramo(v, NEU - 0.25, NEU + 0.30, 0.10, 0.25))]; if (kn > 0 && kn < 1) { const a = B.mira(e.Z.p), b = B.mira(CASA_A); f.mira = [mx(cl(a[0], -0.2, 0.2), cl(b[0], -0.2, 0.2), kn) + x, mx(cl(a[1], -0.3, 0), cl(b[1], -0.3, 0.02), kn) + y]; } else if (v !== 'B' && kn >= 1) f.mira[0] = cl(f.mira[0], -0.34, mx(0.2, 0.34, sm(NEU + 0.10, NEU + 0.4, v)));      // de la pieza a la casa, los ojos van CON la cabeza: nunca en blanco
    CARA.set(f); if (cam) { EST.px = B.detalle(cam); P.trajeFino(EST.px > 600); }
  }
  const pro2 = new M4();
  return { G, set, B,
    agarre: (n, t) => { const q = S.cuentoA(t); if (n !== 'N' || q === null || q < -0.95) return null; const Z = pieza(q, guion(q)); return Mz.clone().compose(Z.p, Z.q, uno); },
    ancla: (n, t) => { const v = visto(t); if (v === null || (n === 'pieza' && v === 'B')) return null; if (n === 'pieza') { if (v < -0.95) return H.toArray(); return pieza(v, guion(v)).p.toArray(); } return enOtro(t, () => B.deB(P._local('head').add(V(0, 0.33 * kH, 0).applyQuaternion(P._qCuerpo('head').slerp(new Q4(), 0.5)))).toArray()); },
    dbg: { EST, pose, guion, pieza, raiz, GD, GI, cuentoA, F0, F2 } };
}
