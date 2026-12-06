// MANIOBRA DE RAUTEK (Bomberados, three.js r170): un bombero SOLO saca a rastras al conductor inconsciente de un coche.
// Ficha: «método urgente de extracción realizado por un único rescatador (vehículo ardiendo, a punto de caer, parada):
// 1) liberar las piernas, 2) los brazos del auxiliador bajo las axilas del herido, 3) coger uno de sus antebrazos con una
// mano, 4) sujetar fuertemente la mandíbula con la otra y sacarlo del vehículo».
//
//   import { makeRautek } from './rautek_pose.js';
//   const CO = makeCoche(R, { puerta: 1, seed: 11, collarin: false, cinturon: false, cubitos: false });   // en B.cocheSitio
//   const RA = makeRautek(R, CO, { cuerpo: 'hombre' });    // mete al bombero en CO.G (marco del coche)
//   RA.set(m);            // cada fotograma; m continuo de 0 a 6 (función pura de m: sin estado entre fotogramas)
//   RA.bombero, RA.herido // las Persona del kit de realismo
//   RA.puntos()           // tras set(m), en coordenadas del MUNDO (Vector3): mandibula (barbilla del herido), manoMandibula
//                         // (palma izquierda del bombero), antebrazo (donde coge el antebrazo derecho del herido), manoAntebrazo,
//                         // axilas, piernas (rodillas del herido), pecho, cabezaHerido, cabezaBombero, caderaHerido,
//                         // talones (punto medio), talonIzq, talonDer
//   RA.medidas()          // para pruebas: lo más bajo del herido y lo que les falta a las manos para tocar
// Opciones: traje, cuerpo, visera (false: levantada, se le ve la cara), verdugo (false: sin verdugo, la cara entera),
//   alturaCadera (0,11: el herido con las nalgas en el asfalto), zancada (0,27 m).
// FASES (m): 0 sentado e inconsciente, el bombero de pie fuera de la puerta · 0→1 paso 1: de rodillas en la puerta le saca
//   las piernas de los pedales y del salpicadero y las gira hacia la consola (la cadera gira ≈ 25° en el asiento) · 1→2 paso 2:
//   lo gira de espaldas a la puerta (≈ 72°, las piernas por encima de la consola), se agacha detrás y le mete los brazos bajo
//   las axilas · 2→3 paso 3: le cruza el antebrazo derecho sobre el pecho y lo coge con la mano derecha · 3→4 paso 4: la
//   izquierda, fuerte en la mandíbula; la cabeza sube contra él · 4→5 ¡fuera!: tira hacia atrás, el herido pasa el umbral
//   (las nalgas por encima, 4,25–4,5), cae al asfalto (4,6) y los talones salen del coche en 4,8 · 5→6 lo arrastra andando
//   hacia atrás en cuclillas (espalda recta, pasos que no patinan): el herido casi sentado, el tronco echado ≈ 25–30° atrás
//   contra él, la cabeza apoyada en su hombro derecho, nalgas y talones por el asfalto. El par se aleja por −Z (y algo −X):
//   en 5,15 su centro está a ≈ 1,3 m de la puerta abierta y en 6 se para a ≈ 3,5 m del coche.
// Marco del coche (makeCoche): morro hacia +X, la puerta del conductor en −Z, suelo en y = 0.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const RG = { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
const UP = V(0, 1, 0);

// ------------------------------------------------------------------ claves: [[m, valor], …] → valor(m)
// Cúbica de Hermite monótona (Fritsch–Carlson) por componente: pasa por las claves sin pasarse; parada en los extremos y
// donde se repite un valor. Los valores pueden ser números o Vector3.
function curva(keys) {
  const n = keys.length, xs = keys.map(k => k[0]), vec = keys[0][1] instanceof THREE.Vector3;
  const ys = keys.map(k => (vec ? k[1].toArray() : [k[1]])), dim = ys[0].length, M = ys.map(() => new Array(dim).fill(0));
  for (let c = 0; c < dim; c++) for (let i = 1; i < n - 1; i++) {
    const h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i], d0 = (ys[i][c] - ys[i - 1][c]) / h0, d1 = (ys[i + 1][c] - ys[i][c]) / h1;
    if (d0 * d1 > 0) { const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; M[i][c] = (w1 + w2) / (w1 / d0 + w2 / d1); }
  }
  const out = new Array(dim);
  return m => {
    let i = 0; if (m <= xs[0]) i = -1; else if (m >= xs[n - 1]) i = n; else while (m > xs[i + 1]) i++;
    for (let c = 0; c < dim; c++) {
      if (i < 0) out[c] = ys[0][c]; else if (i >= n) out[c] = ys[n - 1][c];
      else { const h = xs[i + 1] - xs[i], t = (m - xs[i]) / h, t2 = t * t, t3 = t2 * t;
        out[c] = (2 * t3 - 3 * t2 + 1) * ys[i][c] + (t3 - 2 * t2 + t) * h * M[i][c] + (-2 * t3 + 3 * t2) * ys[i + 1][c] + (t3 - t2) * h * M[i + 1][c]; }
    }
    return vec ? V(out[0], out[1], out[2]) : out[0];
  };
}

// ------------------------------------------------------------------ piel en la CPU (el herido de makeCoche está horneado)
function prepararPiel(P) {
  const m = P.mesh, g = m.geometry, h = P.horneada, n = g.attributes.position.count;
  const S = { n, rest: P.pelo ? P.pelo.rest : g.attributes.position.array, N0: g.attributes.normal.array,
    si: g.attributes.skinIndex.array, sw: g.attributes.skinWeight.array, pos: h.geometry.attributes.position, nor: h.geometry.attributes.normal,
    E: new Float32Array(m.skeleton.bones.length * 16), M: new THREE.Matrix4(), I: new THREE.Matrix4() };
  // ojos cerrados: los vértices del globo de cada lado (se hinchan hasta el borde de los párpados, como cerrarOjos)
  S.ojos = [1, -1].map(l => { const I = []; for (let i = 0; i < P.C.nv; i++) if (P.C.reg[i] === RG.eye && Math.sign(P.base[i * 3]) === l) I.push(i); return I; });
  h.frustumCulled = false;
  return S;
}
function piel(P, S) {
  const m = P.mesh, sk = m.skeleton; P.G.updateMatrixWorld(true);
  S.I.copy(m.matrixWorld).invert();
  sk.bones.forEach((b, k) => { S.M.multiplyMatrices(S.I, b.matrixWorld).multiply(sk.boneInverses[k]).multiply(m.bindMatrix); S.E.set(S.M.elements, k * 16); });
  const E = S.E, P0 = S.rest, N0 = S.N0, si = S.si, sw = S.sw, pos = S.pos.array, nor = S.nor.array, pe = P.pelo;
  for (let i = 0; i < S.n; i++) {
    let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; const px = P0[i * 3], py = P0[i * 3 + 1], pz = P0[i * 3 + 2], qx = N0[i * 3], qy = N0[i * 3 + 1], qz = N0[i * 3 + 2];
    for (let k = 0; k < 4; k++) {
      const w = sw[i * 4 + k]; if (!w) continue; const o = si[i * 4 + k] * 16;
      x += w * (E[o] * px + E[o + 4] * py + E[o + 8] * pz + E[o + 12]); y += w * (E[o + 1] * px + E[o + 5] * py + E[o + 9] * pz + E[o + 13]); z += w * (E[o + 2] * px + E[o + 6] * py + E[o + 10] * pz + E[o + 14]);
      a += w * (E[o] * qx + E[o + 4] * qy + E[o + 8] * qz); b += w * (E[o + 1] * qx + E[o + 5] * qy + E[o + 9] * qz); c += w * (E[o + 2] * qx + E[o + 6] * qy + E[o + 10] * qz);
    }
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    if (pe && pe.esCab[i]) { const t = pe.grosor[i]; x += a * t; y += b * t; z += c * t; }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor[i * 3] = a; nor[i * 3 + 1] = b; nor[i * 3 + 2] = c;
  }
  // párpados: esfera ajustada por mínimos cuadrados con las normales, hinchada un 17 % (lo mismo que cerrarOjos)
  for (const I of S.ojos) {
    if (I.length < 8) continue;
    let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
    for (const i of I) { px += pos[i * 3]; py += pos[i * 3 + 1]; pz += pos[i * 3 + 2]; nx += nor[i * 3]; ny += nor[i * 3 + 1]; nz += nor[i * 3 + 2]; }
    px /= I.length; py /= I.length; pz /= I.length; nx /= I.length; ny /= I.length; nz /= I.length;
    let sn = 0, sd = 0;
    for (const i of I) { const dx = pos[i * 3] - px, dy = pos[i * 3 + 1] - py, dz = pos[i * 3 + 2] - pz, ex = nor[i * 3] - nx, ey = nor[i * 3 + 1] - ny, ez = nor[i * 3 + 2] - nz; sn += dx * ex + dy * ey + dz * ez; sd += ex * ex + ey * ey + ez * ez; }
    const r = sd > 1e-9 ? sn / sd : 0.012, cx = px - nx * r, cy = py - ny * r, cz = pz - nz * r, k = P.ojoHinchado ?? 1.17;
    for (const i of I) { pos[i * 3] = cx + (pos[i * 3] - cx) * k; pos[i * 3 + 1] = cy + (pos[i * 3 + 1] - cy) * k; pos[i * 3 + 2] = cz + (pos[i * 3 + 2] - cz) * k; }
  }
  S.pos.needsUpdate = true; S.nor.needsUpdate = true;
}

// ------------------------------------------------------------------ herramientas de pose (marco del cuerpo = P.G)
// Cada persona cuelga directamente de CO.G: su P.G es el marco de la pelvis (posición y giro) dentro del coche.
const _q = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const aCuerpo = (P, d) => d.clone().applyQuaternion(_q.copy(P.G.quaternion).invert());
const ptCuerpo = (P, p) => aCuerpo(P, p.clone().sub(P.G.position));
const ptCoche = (P, p) => p.clone().applyQuaternion(P.G.quaternion).add(P.G.position);
function hueso(P, n) {      // posición del hueso en el marco del coche
  P.G.updateMatrix(); P.mesh.updateMatrixWorld(true);
  const b = P.bone[n]; _m1.copy(P.mesh.matrixWorld).invert(); const v = V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_m1);
  return v.applyMatrix4(P.G.matrix);
}
// un punto de la malla en reposo (marco del cuerpo de reposo) llevado por el hueso n, en el marco del coche
function puntoHueso(P, n, pRest) {
  P.G.updateMatrix(); P.mesh.updateMatrixWorld(true);
  const k = P.mesh.skeleton.bones.indexOf(P.bone[n]);
  _m1.copy(P.mesh.matrixWorld).invert().multiply(P.bone[n].matrixWorld).multiply(P.mesh.skeleton.boneInverses[k]).multiply(P.mesh.bindMatrix);
  return pRest.clone().applyMatrix4(_m1).applyMatrix4(P.G.matrix);
}
// giro acumulado (marco del cuerpo) de un hueso: el de su padre por el suyo
const giroHueso = (P, n) => P._q(n).multiply(P.bone[n].quaternion);
// eje lateral de reposo de cada tramo (bisagra): piernas, el eje x del cuerpo; brazos, el del codo de reposo (brazo × antebrazo)
function ejesReposo(P) {
  const E = {};
  const perp = (a, d) => a.clone().addScaledVector(d, -a.dot(d)).normalize();
  for (const s of ['L', 'R']) {
    const L = LIMB(s), r = P.rest;
    for (const n of [...L.ul, ...L.ll, `foot.${s}`]) { const d = r[n].t.clone().sub(r[n].h).normalize(); E[n] = perp(V(1, 0, 0), d); }
    const ua = r[`lowerarm01.${s}`].h.clone().sub(r[`upperarm01.${s}`].h), fa = r[`wrist.${s}`].h.clone().sub(r[`lowerarm01.${s}`].h);
    const h = ua.clone().cross(fa).normalize();
    for (const n of [...L.ua, ...L.la]) { const d = r[n].t.clone().sub(r[n].h).normalize(); E[n] = perp(h, d); }
  }
  return E;
}
// orienta los huesos «names» a lo largo de d (cuerpo) con su eje lateral de reposo hacia h (la bisagra): sin giros raros
function orientar(P, names, d, h) {
  const d1 = d.clone().normalize(), h1 = h.clone().addScaledVector(d1, -h.dot(d1)).normalize();
  _m2.makeBasis(d1, h1, d1.clone().cross(h1));
  for (const n of names) {
    const r = P.rest[n], dr = r.t.clone().sub(r.h).normalize(), h0 = P._ejes[n];
    _m1.makeBasis(dr, h0, dr.clone().cross(h0)).transpose().premultiply(_m2);
    P.bone[n].quaternion.copy(P._q(n).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(_m1)));
  }
}
// IK de dos tramos con la bisagra coherente. Brazo: muñeca a W (coche), el codo hacia «codo» (dirección, coche).
// Pierna: tobillo a W, la rodilla hacia «rodilla». Devuelve la posición de la articulación del medio (coche).
function dosTramos(P, s, W, haciaMedio, brazo) {
  const L = LIMB(s), a1 = brazo ? L.ua : L.ul, a2 = brazo ? L.la : L.ll, r = P.rest;
  const j0 = brazo ? `upperarm01.${s}` : `upperleg01.${s}`, j1 = brazo ? `lowerarm01.${s}` : `lowerleg01.${s}`, j2 = brazo ? `wrist.${s}` : `foot.${s}`;
  const l1 = a1.reduce((t, n) => t + r[n].t.distanceTo(r[n].h), 0), l2 = a2.reduce((t, n) => t + r[n].t.distanceTo(r[n].h), 0);
  const Sb = ptCuerpo(P, hueso(P, j0)), Wb = ptCuerpo(P, W), hb = aCuerpo(P, haciaMedio).normalize();
  const D = Wb.clone().sub(Sb), dist = cl(D.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995), dir = D.normalize();
  const a = Math.acos(cl((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1));
  let perp = hb.clone().addScaledVector(dir, -hb.dot(dir)); if (perp.lengthSq() < 1e-8) perp = V(0, 0, 1).cross(dir); perp.normalize();
  const E = Sb.clone().addScaledVector(dir, Math.cos(a) * l1).addScaledVector(perp, Math.sin(a) * l1);
  const bis = perp.clone().cross(dir).normalize();
  orientar(P, a1, E.clone().sub(Sb), bis);
  orientar(P, a2, Sb.clone().addScaledVector(dir, dist).sub(E), bis);
  return ptCoche(P, E);
}
// mano: los dedos hacia dir y la palma hacia palma (coche); cierre = dedos doblados (como manoA de carretera_obj.js)
function mano(P, s, dir, palma, cierre = 0.3) {
  const sg = s === 'L' ? 1 : -1, r = P.rest, w = r[`wrist.${s}`], d0 = w.t.clone().sub(w.h).normalize();
  const p0 = new THREE.Vector3().crossVectors(r[`finger5-1.${s}`].h.clone().sub(r[`finger2-1.${s}`].h), d0).multiplyScalar(sg).normalize();
  const b0 = new THREE.Matrix4().makeBasis(d0, p0, d0.clone().cross(p0));
  const d1 = aCuerpo(P, dir).normalize(), pb = aCuerpo(P, palma), p1 = pb.addScaledVector(d1, -pb.dot(d1)).normalize();
  const b1 = new THREE.Matrix4().makeBasis(d1, p1, d1.clone().cross(p1));
  const q = new THREE.Quaternion().setFromRotationMatrix(b1.multiply(b0.clone().transpose()));
  P.bone[`wrist.${s}`].quaternion.copy(P._q(`wrist.${s}`).invert().multiply(q));
  P.puño(s, cierre);
}
// la muñeca para que la palma (centro) toque el punto C con los dedos hacia dir y la palma mirando a «palma»
function munecaPara(C, dir, palma, largo = 0.068, grosor = 0.02) {
  const d = dir.clone().normalize(), p = palma.clone().addScaledVector(d, -palma.dot(d)).normalize();
  return C.clone().addScaledVector(d, -largo).addScaledVector(p, -grosor);
}
// marco de la pelvis: giro en Y (yaw: hacia dónde mira, ángulo desde +Z hacia +X) y la pelvis echada atrás/adelante
function marco(P, H, yaw, cabeceo = 0, alabeo = 0) {
  P.G.quaternion.setFromEuler(new THREE.Euler(cabeceo, yaw, alabeo, 'YXZ'));
  P.G.position.copy(H).sub(P._cadera.clone().applyQuaternion(P.G.quaternion));
}
// la cabeza mira a T (coche): el giro se reparte entre el cuello (40 %) y la cabeza; ladeo: + hacia su derecha
function mirar(P, T, max = 1.1, ladeo = 0) {
  const nk = hueso(P, 'neck01'), f = aCuerpo(P, T.clone().sub(nk)).normalize();
  const qs = P._q('neck01');       // giro del pecho
  const fl = f.clone().applyQuaternion(qs.clone().invert());       // en el marco del pecho
  let yaw = Math.atan2(fl.x, fl.z), pit = -Math.asin(cl(fl.y, -1, 1));
  yaw = cl(yaw, -max, max); pit = cl(pit, -0.7, 0.9);
  P.bone.neck01.quaternion.setFromEuler(new THREE.Euler(pit * 0.4, yaw * 0.4, ladeo * 0.5, 'YXZ'));
  P.bone.head.quaternion.setFromEuler(new THREE.Euler(pit * 0.6, yaw * 0.6, ladeo * 0.5, 'YXZ'));
}
const dirYaw = a => V(Math.sin(a), 0, Math.cos(a));
// el punto más adelantado (z) de la malla de reposo de una región cerca de (x, y)
function frenteDe(a, C, reg, x, y, r = 0.025) {
  let z = -9; for (let i = 0; i < C.nv; i++) if (C.reg[i] === reg && Math.abs(a[i * 3] - x) < r && Math.abs(a[i * 3 + 1] - y) < r) z = Math.max(z, a[i * 3 + 2]);
  return z;
}

// ================================================================== makeRautek
export function makeRautek(R, CO, o = {}) {
  const P = CO.conductor || CO.paciente;
  if (!P || !P.horneada) throw new Error('makeRautek: el coche necesita su conductor (makeCoche con conductor)');
  // visera levantada por defecto: en el arrastre se le tiene que ver la cara (o.visera: true la baja)
  const F = R.bombero({ traje: o.traje ?? 'marino', cuerpo: o.cuerpo ?? 'hombre', visera: o.visera ?? false });
  F.G.name = 'bombero_rautek'; CO.G.add(F.G);
  F.mesh.frustumCulled = false;
  // sin verdugo por defecto (en tráfico no se lleva siempre): la cara entera a la vista (o.verdugo: true lo deja)
  if (!o.verdugo && Array.isArray(F.mesh.material)) {
    const ms = F.mesh.material, piel = ms.find(x => x.color && x.color.getHex() === 0xb98068);
    if (piel) F.mesh.material = ms.map(x => (x.color && x.color.getHex() === 0x2b2c30 ? piel : x));
  }
  const S = prepararPiel(P);
  for (const X of [P, F]) X._ejes = ejesReposo(X);

  // ---- el herido tal como lo deja sentar(): cuaterniones, raíz y marco (la pose de m = 0)
  const Q0 = {}; for (const k in P.bone) Q0[k] = P.bone[k].quaternion.clone();
  const root0 = P.bone.root.position.clone(), G0 = { p: P.G.position.clone(), q: P.G.quaternion.clone() };
  const fijarRaiz = X => { X.reset(); if (X === P) X.bone.root.position.copy(root0); };
  for (const X of [P, F]) {     // centro de las caderas en el marco del cuerpo (con los huesos en reposo)
    fijarRaiz(X); X.G.updateMatrixWorld(true);
    const a = ptCuerpo(X, hueso(X, 'upperleg01.L')), b = ptCuerpo(X, hueso(X, 'upperleg01.R'));
    X._cadera = a.add(b).multiplyScalar(0.5);
  }
  // altura del tobillo sobre la suela (bota del bombero, zapato del herido)
  const tobillo = X => { const g = X.mesh.geometry.attributes.position.array; let y = 9; for (let i = 0; i < X.C.nv; i++) if (X.C.reg[i] === RG.foot) y = Math.min(y, g[i * 3 + 1]); return X.rest['foot.L'].h.y - y; };
  const hTobF = tobillo(F), hTobP = tobillo(P);

  // ---- puntos de la malla de reposo (marco del cuerpo), medidos en cada cuerpo
  const PR = {}, PF = {};
  {
    const a = S.rest, C = P.C; let zN = -9;
    for (let i = 0; i < C.nv; i++) if (C.reg[i] === RG.head && Math.abs(a[i * 3]) < 0.03) zN = Math.max(zN, a[i * 3 + 2]);
    let yB = 9, zB = 0;       // la barbilla: lo más bajo de la cara (cerca del plano medio y por delante)
    for (let i = 0; i < C.nv; i++) if (C.reg[i] === RG.head && Math.abs(a[i * 3]) < 0.012 && a[i * 3 + 2] > zN - 0.05 && a[i * 3 + 1] < yB) { yB = a[i * 3 + 1]; zB = a[i * 3 + 2]; }
    PR.barbilla = V(0, yB + 0.004, zB - 0.024);          // bajo la barbilla, donde apoya la palma
    const hd = P.rest.head.h, ua = P.rest['upperarm01.L'].h, ft = P.rest['foot.L'].h;
    PR.cabeza = V(0, hd.y + 0.1, hd.z + 0.02);
    PR.axilaL = V(ua.x - 0.03, ua.y - 0.075, ua.z - 0.005); PR.axilaR = V(-PR.axilaL.x, PR.axilaL.y, PR.axilaL.z);
    const yP = ua.y - 0.12; PR.pecho = V(0, yP, frenteDe(a, C, RG.torso, 0, yP));
    PR.cruz = V(0.085, yP + 0.005, frenteDe(a, C, RG.torso, 0.085, yP + 0.005) + 0.045);       // la muñeca derecha cruzada
    PR.talonL = V(ft.x, ft.y - hTobP + 0.012, ft.z - 0.045); PR.talonR = V(-ft.x, PR.talonL.y, PR.talonL.z);
    const r = F.rest;
    for (const s of ['L', 'R']) PF['palma' + s] = r[`wrist.${s}`].h.clone().lerp(r[`finger3-1.${s}`].h, 0.55);
    PF.cabeza = V(0, r.head.h.y + 0.1, r.head.h.z + 0.02);
  }

  // ---- el coche (medidas de carretera_obj.js)
  const zUmbral = -0.909, HC = V(0.04, 0.53, -0.37);
  // el airbag vacío cuelga del aro: cuando se mueven los muslos, la tela que caía sobre ellos baja y queda colgando
  let airbag = null; CO.G.traverse(m => { if (m.name === 'airbag') airbag = m; });
  const AB = airbag ? (() => {
    const pa = airbag.geometry.attributes.position, p0 = pa.array.slice(), NU = 25, NV = pa.count / NU;
    let ja = 0; for (let j = 0; j < NV; j++) { let x = 0; for (let i = 0; i < NU; i++) x += p0[(j * NU + i) * 3]; x /= NU; if (x > 0.42) ja = j; }
    const piv = V(0, 0, 0); for (let i = 0; i < NU; i++) { piv.x += p0[(ja * NU + i) * 3]; piv.y += p0[(ja * NU + i) * 3 + 1]; } piv.divideScalar(NU);
    return { pa, p0, NU, NV, ja, piv };
  })() : null;
  function airbagSet(k) {
    if (!AB) return;
    const { pa, p0, NU, NV, ja, piv } = AB, a = pa.array;
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const q = (j * NU + i) * 3; let x = p0[q], y = p0[q + 1]; const z = p0[q + 2];
      const w = j <= ja ? 0 : sm(0, 3, j - ja), ang = k * 1.25 * w;
      if (ang > 0) { const dx = x - piv.x, dy = y - piv.y, c = Math.cos(ang), s = Math.sin(ang); x = piv.x + dx * c - dy * s; y = piv.y + dx * s + dy * c; }
      a[q] = x; a[q + 1] = y; a[q + 2] = z;
    }
    pa.needsUpdate = true; airbag.geometry.computeVertexNormals();
  }

  // ================================================================ EL HERIDO
  // ψ: hacia dónde mira (0 = al morro, +X; π/2 = al copiloto, +Z). yaw del kit = π/2 − ψ.
  // Arrastre (m ≥ 4,8): sentado en el asfalto con las piernas estiradas hacia el coche, el tronco echado ≈ 30° atrás contra
  // el bombero; el par se aleja por −Z (y algo −X) a ≈ 2,6 m por unidad de m y se para en m = 6 a ≈ 3,5 m del coche.
  const YC = o.alturaCadera ?? 0.11;          // altura de la cadera del herido sentado en el suelo (las nalgas rozan el asfalto)
  const K = {
    psi: curva([[0, 0], [0.45, 0], [1, 0.38], [1.25, 0.55], [2, 1.26], [4, 1.26], [4.6, 1.28], [6, 1.28]]),
    H: curva([[0, HC.clone()], [0.45, HC.clone()], [1, V(0.07, 0.53, -0.40)], [2, V(0.2, 0.535, -0.53)], [4, V(0.2, 0.535, -0.54)],
      [4.1, V(0.19, 0.555, -0.6)], [4.25, V(0.14, 0.53, -0.82)], [4.38, V(0.08, 0.45, -1.03)], [4.5, V(0.02, 0.3, -1.24)],
      [4.62, V(-0.04, 0.19, -1.45)], [4.8, V(-0.14, YC, -1.8)], [5, V(-0.32, YC, -2.36)], [5.15, V(-0.45, YC, -2.76)],
      [5.5, V(-0.7, YC, -3.62)], [5.8, V(-0.88, YC, -4.2)], [6, V(-0.94, YC, -4.42)]]),
    tilt: curva([[0, 0], [4, 0], [4.1, 0.08], [4.3, 0.26], [4.5, 0.38], [4.65, 0.43], [6, 0.43]]),       // tronco echado atrás (rad)
    // hombros encogidos: los levantan los brazos del bombero metidos bajo las axilas
    enc: curva([[0, 0], [1.6, 0], [2, 0.12], [4, 0.15], [4.4, 0.3], [6, 0.3]]),
    s5: curva([[0, -0.34], [0.45, -0.34], [1, -0.28], [2, 0.08], [4, 0.0], [4.5, 0.05], [6, 0.05]]),
    s3: curva([[0, 0.1], [2, 0.14], [4, 0.06], [4.5, 0.03], [6, 0.03]]),
    s1: curva([[0, 0.05], [2, 0.1], [4, 0.02], [6, 0.02]]),
    // cabeza caída hasta que la sujeta la mano en la mandíbula (3,3 → 4); en el arrastre, casi vertical (el tronco va echado
    // atrás) y un poco ladeada hacia su derecha, apoyada en el pecho del bombero
    nk: curva([[0, V(0.3, 0.1, 0.05)], [0.45, V(0.3, 0.1, 0.05)], [1, V(0.32, 0.06, 0.04)], [2, V(0.36, -0.05, -0.04)], [3.3, V(0.36, -0.05, -0.04)], [4, V(0.06, 0, 0)], [4.6, V(0.2, 0.04, 0.17)], [6, V(0.2, 0.04, 0.17)]]),
    hd: curva([[0, V(0.26, 0.18, 0.12)], [0.45, V(0.26, 0.18, 0.12)], [1, V(0.3, 0.12, 0.1)], [2, V(0.32, -0.08, -0.06)], [3.3, V(0.32, -0.08, -0.06)], [4, V(-0.02, 0, 0)], [4.6, V(0.12, 0.1, 0.15)], [6, V(0.12, 0.1, 0.15)]]),
    // tobillos (coche) mientras saca las piernas (0 → 2); de 2 en adelante los pone pieArrastre
    tL: null, tR: null,
  };
  // pies con las piernas casi estiradas por delante de la cadera (sobre la consola, el cojín, el umbral o el asfalto)
  function pieArrastre(H, f, l, sg, y) {
    const hip = H.clone().addScaledVector(l, sg * 0.1), d = f.clone().addScaledVector(l, sg * 0.13).normalize();
    let p = hip.clone().addScaledVector(d, 0.84); p.y = y;
    const dd = p.distanceTo(hip); if (dd > 0.86) p = hip.clone().add(p.sub(hip).multiplyScalar(0.86 / dd));
    return p;
  }
  // altura de los tobillos al salir: por encima de la consola y del cojín, el umbral (4,7) y caen al asfalto (4,9)
  const yPie = curva([[4, 0.52], [4.3, 0.53], [4.55, 0.52], [4.7, 0.47], [4.78, 0.42], [4.9, hTobP + 0.05], [5, hTobP - 0.005], [6, hTobP - 0.005]]);
  const fDe = psi => V(Math.cos(psi), 0, Math.sin(psi)), lDe = psi => V(Math.sin(psi), 0, -Math.cos(psi));
  {
    const H2 = K.H(2), p2 = K.psi(2);
    K.tL = curva([[0, V(0.872, 0.372, -0.542)], [0.45, V(0.872, 0.372, -0.542)], [0.72, V(0.86, 0.45, -0.42)], [1, V(0.82, 0.38, -0.21)], [1.5, V(0.74, 0.56, -0.02)], [2, pieArrastre(H2, fDe(p2), lDe(p2), 1, 0.52)]]);
    K.tR = curva([[0, V(0.872, 0.372, -0.198)], [0.45, V(0.872, 0.372, -0.198)], [0.72, V(0.84, 0.45, -0.1)], [1, V(0.74, 0.38, 0.01)], [1.5, V(0.5, 0.6, 0.15)], [2, pieArrastre(H2, fDe(p2), lDe(p2), -1, 0.52)]]);
  }
  const estadoH = {};
  function poseHerido(m) {
    fijarRaiz(P);
    const psi = K.psi(m), H = K.H(m), tilt = K.tilt(m), yaw = Math.PI / 2 - psi;
    marco(P, H, yaw, -tilt);
    P.girar('spine05', K.s5(m), 0, 0); P.girar('spine03', K.s3(m), 0, 0); P.girar('spine01', K.s1(m), 0, 0);
    const nk = K.nk(m), hd = K.hd(m), enc = K.enc(m);
    P.girar('neck01', nk.x, nk.y, nk.z); P.girar('head', hd.x, hd.y, hd.z);
    P.girar('clavicle.L', 0, 0, enc); P.girar('clavicle.R', 0, 0, -enc);
    const f = fDe(psi), l = lDe(psi);
    // ejes del tronco (marco de la pelvis): bx a su izquierda, by hacia la cabeza, bz al frente
    const q = P.G.quaternion, bx = V(1, 0, 0).applyQuaternion(q), by = V(0, 1, 0).applyQuaternion(q), bz = V(0, 0, 1).applyQuaternion(q);
    // piernas
    let tL, tR;
    if (m < 2) { tL = K.tL(m); tR = K.tR(m); }
    else { const y = m < 4 ? 0.52 : yPie(m); tL = pieArrastre(H, f, l, 1, y); tR = pieArrastre(H, f, l, -1, y); }
    const kn = UP.clone().addScaledVector(f, m < 4 ? 0.3 : 0.2);
    estadoH.rodL = dosTramos(P, 'L', tL, kn.clone().addScaledVector(l, 0.15), false);
    estadoH.rodR = dosTramos(P, 'R', tR, kn.clone().addScaledVector(l, -0.15), false);
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      // pies flojos: la punta hacia arriba y hacia fuera (al arrastrar, apoyan en el talón)
      const sh = hueso(P, `foot.${s}`).sub(sg > 0 ? estadoH.rodL : estadoH.rodR).normalize();
      const ant = f.clone().addScaledVector(UP, 0.4).addScaledVector(sh, -f.clone().addScaledVector(UP, 0.4).dot(sh)).normalize();
      const fuera = m < 4 ? 0.15 : mix(0.15, 0.4, sm(4.6, 5, m));
      const fd = ant.clone().multiplyScalar(Math.cos(0.45)).addScaledVector(sh, Math.sin(0.45)).addScaledVector(l, sg * fuera);
      orientar(P, [`foot.${s}`], aCuerpo(P, fd), aCuerpo(P, ant.clone().cross(sh)));
    }
    // brazos: hasta el paso 2 las manos sobre los muslos; el derecho se cruza sobre el pecho en el paso 3
    const muslo = (s, k) => { const a = hueso(P, `upperleg02.${s}`), b = hueso(P, `lowerleg01.${s}`); return a.lerp(b, k); };
    // mano izquierda: sobre el muslo izquierdo (un poco levantada mientras el antebrazo del bombero pasa bajo la axila)
    {
      const arr = sm(4, 4.6, m);
      const W = muslo('L', 0.55).add(V(0, 0.075, 0)).addScaledVector(l, -0.02);
      if (m > 1.2 && m < 4.2) { const lev = sm(1.2, 2, m) * (1 - sm(3.8, 4.2, m)); W.add(V(0, 0.04 * lev, 0)).addScaledVector(l, 0.05 * lev); }
      if (arr > 0) W.lerp(hueso(P, 'upperarm01.L').addScaledVector(f, 0.14).addScaledVector(l, 0.3).add(V(0, -0.33, 0)), arr);
      dosTramos(P, 'L', W, bx.clone().multiplyScalar(0.9).addScaledVector(by, mix(-0.3, 0.5, arr)).addScaledVector(bz, mix(-0.4, 0.1, arr)), true);
      mano(P, 'L', f.clone().addScaledVector(l, -0.3).add(V(0, -0.3, 0)).lerp(V(0, -1, 0).addScaledVector(f, 0.25), arr), V(0, -1, 0).addScaledVector(l, -0.2).lerp(l.clone().multiplyScalar(-1), arr), 0.35);
    }
    // mano derecha: muslo → cruzada sobre el pecho (paso 3, la lleva el bombero)
    {
      const enMuslo = muslo('R', 0.55).add(V(0, 0.075, 0)).addScaledVector(l, 0.02);
      const cruz = puntoHueso(P, 'spine01', PR.cruz);
      const k = sm(2.15, 2.95, m);
      const W = enMuslo.clone().lerp(cruz, k);
      if (k > 0 && k < 1) W.addScaledVector(bz, 0.1 * Math.sin(Math.PI * k)).add(V(0, 0.05 * Math.sin(Math.PI * k), 0));
      const codo = bx.clone().multiplyScalar(-1).addScaledVector(by, mix(-0.5, -0.15, k)).addScaledVector(bz, mix(-0.3, 0.45, k));
      dosTramos(P, 'R', W, codo, true);
      const dM = f.clone().addScaledVector(l, -0.3).add(V(0, -0.3, 0)).lerp(bx.clone().addScaledVector(bz, 0.1), k);
      const pM = V(0, -1, 0).addScaledVector(l, 0.2).lerp(bz.clone().multiplyScalar(-1), k);
      mano(P, 'R', dM, pM, 0.4);
    }
    P.G.updateMatrixWorld(true);
    Object.assign(estadoH, { psi, H, f, l, tilt, bx, by, bz });
  }
  // mezcla con la pose horneada al principio (sin saltos: hasta m = 0,3 es exactamente la de sentar)
  function mezclaHorneada(w) {
    if (w >= 1) return;
    for (const k in Q0) P.bone[k].quaternion.slerp(Q0[k], 1 - w);   // (quaternion actual = procedural)
    P.bone.root.position.copy(root0);
    P.G.position.lerp(G0.p, 1 - w); P.G.quaternion.slerp(G0.q, 1 - w);
    P.G.updateMatrixWorld(true);
  }

  // ================================================================ EL BOMBERO
  const KB = {
    // de pie fuera de la puerta → de rodillas (la derecha en el suelo) en la puerta, junto a las piernas
    yaw: curva([[0, -0.12], [0.1, -0.12], [0.4, 0.5], [1, 0.6], [1.35, 0.5]]),
    p: curva([[0, V(0.1, 0.94, -1.68)], [0.1, V(0.1, 0.94, -1.68)], [0.4, V(0.36, 0.5, -1.36)], [1, V(0.38, 0.5, -1.33)], [1.3, V(0.25, 0.56, -1.3)]]),
    cab: curva([[0, 0.05], [0.1, 0.05], [0.4, 0.42], [1, 0.42], [1.35, 0.3]]),        // la pelvis inclinada hacia delante
    // la espalda: doblada al agacharse en la puerta; RECTA al sacarlo y arrastrarlo (la inclinación la da la cadera)
    s5: curva([[0, 0.12], [0.1, 0.12], [0.4, 0.42], [1, 0.4], [1.4, 0.15], [2, 0.12], [4, 0.12], [4.5, 0.03], [6, 0.03]]),
    s3: curva([[0, 0.05], [0.4, 0.2], [1, 0.2], [1.4, 0.1], [2, 0.1], [4, 0.1], [4.5, 0.02], [6, 0.02]]),
    s1: curva([[0, 0.0], [0.4, 0.1], [1, 0.1], [2, 0.05], [4, 0.05], [4.5, -0.03], [6, -0.03]]),
    // sujeto al herido (de 1,5 en adelante): sus hombros respecto a los del herido, en el marco horizontal del herido
    // (x: hacia la izquierda del herido, y: arriba, z: hacia donde mira el herido)
    ofs: curva([[1.5, V(0.02, 0.14, -0.42)], [2, V(0.02, 0.07, -0.27)], [4, V(0.03, 0.06, -0.27)], [4.15, V(0.04, 0.1, -0.25)], [4.5, V(0.09, 0.11, -0.18)], [4.75, V(0.12, 0.08, -0.14)], [6, V(0.12, 0.08, -0.14)]]),
    cabS: curva([[1.5, 0.3], [2, 0.32], [4, 0.32], [4.3, 0.42], [4.75, 0.62], [6, 0.62]]),       // inclinación de la pelvis sujeto
  };
  // pies de rodillas (m 0,4–1): la rodilla derecha en el suelo, el pie izquierdo plantado delante
  const PIES0 = { L: V(0.02, hTobF, -1.66), R: V(0.2, hTobF, -1.72) };
  const RODILLA = { kR: V(0.28, 0.06, -1.42), aL: V(0.62, hTobF, -1.12) };
  const estadoB = {};

  // la pelvis del bombero sujeto al herido: con el tronco ya puesto, desplaza el marco para que los hombros caigan en su sitio
  function troncoSujeto(m) {
    const o2 = KB.ofs(m), f = estadoH.f, l = estadoH.l;
    const hc = hueso(P, 'upperarm01.L').add(hueso(P, 'upperarm01.R')).multiplyScalar(0.5);
    const objetivo = hc.addScaledVector(l, o2.x).add(V(0, o2.y, 0)).addScaledVector(f, o2.z);
    F.G.position.set(0, 0, 0); F.G.updateMatrixWorld(true);
    const hb = hueso(F, 'upperarm01.L').add(hueso(F, 'upperarm01.R')).multiplyScalar(0.5);
    F.G.position.copy(objetivo.sub(hb));
  }
  function poseBombero(m) {
    fijarRaiz(F);
    const suj = sm(1.25, 1.9, m);           // 0: libre (pasos 0–1) … 1: sujeto al herido (detrás de él)
    const yawSuj = Math.PI / 2 - estadoH.psi;
    const yaw = m < 1.25 ? KB.yaw(m) : mix(KB.yaw(m), yawSuj, suj);
    const cab = m < 1.25 ? KB.cab(m) : mix(KB.cab(m), KB.cabS(m), suj);
    F.G.quaternion.setFromEuler(new THREE.Euler(cab, yaw, 0, 'YXZ'));
    F.girar('spine05', KB.s5(m), 0, 0); F.girar('spine03', KB.s3(m), 0, 0); F.girar('spine01', KB.s1(m), 0, 0);
    // hombros adelantados (escápulas abiertas) para abrazarlo desde atrás
    const prot = suj * mix(0.2, 0.32, sm(4.2, 4.7, m));
    F.girar('clavicle.L', 0, -prot, -0.1 * prot); F.girar('clavicle.R', 0, prot, 0.1 * prot);
    F.G.position.copy(KB.p(m)).sub(F._cadera.clone().applyQuaternion(F.G.quaternion));
    if (suj > 0) { const a = F.G.position.clone(); troncoSujeto(m); F.G.position.lerp(a, 1 - suj); }
    F.G.updateMatrixWorld(true);
    const fB = dirYaw(yaw), lB = V(fB.z, 0, -fB.x);
    // ---------------- piernas
    // de rodillas en la puerta (paso 1) y agachado detrás del herido (pasos 2–4); entre 1,1 y 1,45 se levanta con un paso
    const tP = sm(1.1, 1.45, m);
    let pk = null, pc = null;
    if (tP < 1) {
      const k = sm(0.1, 0.4, m);
      const aL = PIES0.L.clone().lerp(RODILLA.aL, sm(0.1, 0.32, m)); aL.y += 0.12 * Math.sin(Math.PI * sm(0.1, 0.32, m));
      const aRk = RODILLA.kR.clone().addScaledVector(fB, -0.42).add(V(0, 0.06, 0));
      const aR = PIES0.R.clone().lerp(aRk, sm(0.18, 0.4, m)); aR.y += 0.08 * Math.sin(Math.PI * sm(0.18, 0.4, m));
      pk = { aL, aR, hL: fB.clone().add(V(0, 0.3, 0)).addScaledVector(lB, 0.25), hR: fB.clone().add(V(0, -0.2 * k, 0)).addScaledVector(lB, -0.1),
        fL: fB.clone().multiplyScalar(0.89).add(V(0, -0.45, 0)).addScaledVector(lB, 0.05), fR: fB.clone().multiplyScalar(mix(0.89, -0.4, k)).add(V(0, mix(-0.45, -0.9, k), 0)) };
    }
    if (tP > 0) {
      // agachado: el pie izquierdo adelantado, el derecho atrás; desde m = 4, los pasos hacia atrás
      const g = F._marcha ? F._marcha(m) : null;
      const base = F.G.position.clone().add(F._cadera.clone().applyQuaternion(F.G.quaternion)); base.y = 0;
      const abre = sm(4, 4.7, m);      // en cuclillas, las rodillas se abren a los lados del herido
      pc = { aL: g ? g.L : base.clone().addScaledVector(lB, 0.17).addScaledVector(fB, 0.02).setY(hTobF),
        aR: g ? g.R : base.clone().addScaledVector(lB, -0.15).addScaledVector(fB, -0.28).setY(hTobF),
        hL: fB.clone().add(V(0, 0.2, 0)).addScaledVector(lB, mix(0.3, 0.75, abre)), hR: fB.clone().add(V(0, 0.2, 0)).addScaledVector(lB, -mix(0.3, 0.75, abre)),
        fL: fB.clone().multiplyScalar(0.89).add(V(0, -0.45, 0)).addScaledVector(lB, mix(0.08, 0.3, abre)), fR: fB.clone().multiplyScalar(0.89).add(V(0, -0.45, 0)).addScaledVector(lB, -mix(0.08, 0.3, abre)) };
    }
    const sel = c => (!pk ? pc[c] : !pc ? pk[c] : pk[c].clone().lerp(pc[c], tP));
    const aL = sel('aL'), aR = sel('aR');
    if (pk && pc) { aL.y += 0.05 * Math.sin(Math.PI * tP); aR.y += 0.1 * Math.sin(Math.PI * tP); }
    estadoB.pieL = aL; estadoB.pieR = aR;
    dosTramos(F, 'L', aL, sel('hL'), false); dosTramos(F, 'R', aR, sel('hR'), false);
    orientar(F, ['foot.L'], aCuerpo(F, sel('fL')), aCuerpo(F, lB)); orientar(F, ['foot.R'], aCuerpo(F, sel('fR')), aCuerpo(F, lB));
    // ---------------- brazos y manos
    const f = estadoH.f, l = estadoH.l;
    if (m < 1.6) {
      // paso 1: la derecha bajo la rodilla izquierda; la izquierda en la espinilla, cerca del tobillo
      const rod = estadoH.rodL, tob = hueso(P, 'foot.L');
      const bajoRod = rod.clone().add(V(0, -0.07, 0)).addScaledVector(f, -0.05);
      const espin = rod.clone().lerp(tob, 0.62).addScaledVector(l, 0.045);
      const k = sm(0.2, 0.45, m), suelta = sm(1.15, 1.45, m), pie = sm(0.1, 0.3, m);
      const axR = hueso(P, 'upperarm01.R').add(V(0, -0.12, 0)).addScaledVector(f, 0.12), axL = hueso(P, 'upperarm01.L').add(V(0, -0.12, 0)).addScaledVector(f, 0.12);
      // de pie (m < 0,1): los brazos colgando; luego delante de los muslos, a las piernas del herido y a sus axilas
      const cuelga = s => { const sg = s === 'L' ? 1 : -1; return hueso(F, `upperarm01.${s}`).addScaledVector(lB, sg * 0.07).add(V(0, -0.5, 0)).addScaledVector(fB, 0.1); };
      const dR1 = f.clone().addScaledVector(l, -0.5).add(V(0, 0.4, 0)), dL1 = f.clone().add(V(0, -0.3, 0)), nL1 = l.clone().multiplyScalar(-1);
      let wR = munecaPara(bajoRod, dR1, UP, 0.06, 0.02), wL = munecaPara(espin, dL1, nL1, 0.06, 0.02);
      const rR = hueso(F, 'upperarm01.R').addScaledVector(fB, 0.25).add(V(0, -0.46, 0)), rL = hueso(F, 'upperarm01.L').addScaledVector(fB, 0.25).add(V(0, -0.46, 0));
      wR = cuelga('R').lerp(rR, pie).lerp(wR, k); wL = cuelga('L').lerp(rL, pie).lerp(wL, k);
      if (suelta > 0) { wR.lerp(munecaPara(axR, dR1, UP, 0.06, 0.02), suelta); wL.lerp(munecaPara(axL, dL1, nL1, 0.06, 0.02), suelta); }
      const cR = munecaPara(wR, dR1.clone().negate(), UP.clone().negate(), 0.06, 0.02), cL = munecaPara(wL, dL1.clone().negate(), nL1.clone().negate(), 0.06, 0.02);
      const hk = sm(0.1, 0.3, m);
      dosTramos(F, 'R', wR, lB.clone().multiplyScalar(-0.3).addScaledVector(fB, -1).lerp(lB.clone().multiplyScalar(-0.8).add(V(0, -0.4, 0)), hk), true);
      dosTramos(F, 'L', wL, lB.clone().multiplyScalar(0.3).addScaledVector(fB, -1).lerp(lB.clone().multiplyScalar(0.8).add(V(0, -0.4, 0)), hk), true);
      const dCu = V(0, -1, 0).addScaledVector(fB, 0.15);
      mano(F, 'R', dCu.clone().lerp(f.clone().addScaledVector(l, -0.6).add(V(0, 0.5, 0)), hk), lB.clone().lerp(UP, hk), mix(0.35, 0.75, k * (1 - suelta)) - 0.05 * suelta);
      mano(F, 'L', dCu.clone().lerp(dL1.clone().add(V(0, -0.1, 0)), hk), lB.clone().negate().lerp(nL1, hk), mix(0.35, 0.8, k * (1 - suelta)) - 0.05 * suelta);
      mirar(F, m < 0.15 ? hueso(P, 'head') : m < 1.1 ? hueso(P, 'head').lerp(rod.clone().lerp(tob, 0.4), sm(0.15, 0.4, m)) : rod.clone().lerp(tob, 0.4).lerp(hueso(P, 'spine01'), sm(1.1, 1.5, m)));
      Object.assign(estadoB, { manoR: cR, manoL: cL, agarre: null });
      return;
    }
    // pasos 2–6: los brazos bajo las axilas; la derecha al antebrazo derecho (cruzado), la izquierda a la mandíbula
    const { bx, by, bz } = estadoH;
    const pechoP = rp => puntoHueso(P, 'spine01', rp);
    const frenteR = pechoP(V(-0.07, PR.pecho.y - 0.03, PR.pecho.z + 0.03)), frenteL = pechoP(V(0.08, PR.pecho.y + 0.01, PR.pecho.z + 0.03));
    // antebrazo derecho del herido: el agarre (a mitad, un poco hacia la muñeca), por encima y delante
    const codoH = hueso(P, 'lowerarm01.R'), munH = hueso(P, 'wrist.R'), eje = munH.clone().sub(codoH).normalize();
    const agarre = codoH.clone().lerp(munH, 0.5), arriba = bz.clone().addScaledVector(eje, -bz.dot(eje)).normalize();
    const delante = eje.clone().cross(arriba); if (delante.dot(by) < 0) delante.negate();
    const cAnte = agarre.clone().addScaledVector(delante, -0.038).addScaledVector(arriba, 0.012);
    const kA = sm(2.0, 2.3, m);
    const cR = frenteR.clone().lerp(cAnte, kA);
    const dirR = arriba.clone().addScaledVector(delante, 0.35).lerp(bz.clone().addScaledVector(bx, 0.3).addScaledVector(by, -0.1), 1 - kA);
    const palR = delante.clone().lerp(bz.clone().multiplyScalar(-1).addScaledVector(by, 0.3), 1 - kA);
    // mandíbula: la palma bajo la barbilla, los dedos por la mandíbula hacia su lado derecho
    const qH = giroHueso(P, 'head'), aC = d => d.clone().applyQuaternion(qH).applyQuaternion(P.G.quaternion);
    const barb = puntoHueso(P, 'head', PR.barbilla);
    const dirJ = aC(V(-0.8, 0.12, -0.55)), palJ = aC(V(0.15, 0.65, -0.75));
    const kJ = sm(3.0, 3.55, m);
    const cL = frenteL.clone().lerp(barb, kJ);
    const dirL = bz.clone().addScaledVector(bx, -0.3).addScaledVector(by, -0.05).lerp(dirJ, kJ), palL = bz.clone().multiplyScalar(-1).addScaledVector(by, 0.2).lerp(palJ, kJ);
    const entra = sm(1.6, 2.0, m);
    const axR = hueso(P, 'upperarm01.R').add(V(0, -0.12, 0)).addScaledVector(f, 0.12), axL = hueso(P, 'upperarm01.L').add(V(0, -0.12, 0)).addScaledVector(f, 0.12);
    const cRf = axR.lerp(cR, entra), cLf = axL.lerp(cL, entra);
    if (entra < 1) {       // la orientación de las manos sigue la del paso 1 al empezar
      dirR.lerpVectors(f.clone().addScaledVector(l, -0.5).add(V(0, 0.4, 0)).normalize(), dirR.clone().normalize(), entra); palR.lerpVectors(UP, palR.clone().normalize(), entra);
      dirL.lerpVectors(f.clone().add(V(0, -0.3, 0)).normalize(), dirL.clone().normalize(), entra); palL.lerpVectors(l.clone().negate(), palL.clone().normalize(), entra);
    }
    const wR = munecaPara(cRf, dirR, palR, mix(0.06, 0.065, entra), 0.02), wL = munecaPara(cLf, dirL, palL, mix(0.06, 0.065, entra), 0.02);
    // codos: atrás, abajo y hacia fuera (el antebrazo entra por debajo de la axila)
    const arr = sm(4.2, 4.7, m), cz = mix(-0.5, 0.2, arr), cy = mix(-0.55, -0.7, arr);
    const c1R = lB.clone().multiplyScalar(-0.8).add(V(0, -0.4, 0)), c1L = lB.clone().multiplyScalar(0.8).add(V(0, -0.4, 0));
    dosTramos(F, 'R', wR, c1R.lerp(bx.clone().multiplyScalar(-0.9).addScaledVector(by, cy).addScaledVector(bz, cz), entra), true);
    dosTramos(F, 'L', wL, c1L.lerp(bx.clone().multiplyScalar(0.9).addScaledVector(by, cy).addScaledVector(bz, cz).lerp(UP.clone().multiplyScalar(-0.9).addScaledVector(l, 0.35).addScaledVector(f, 0.25), arr), entra), true);
    mano(F, 'R', dirR, palR, mix(0.3, 0.82, kA));
    mano(F, 'L', dirL, palL, mix(0.3, 0.6, kJ));
    // la cabeza: mira al herido; al arrastrarlo, por encima de su cabeza (ladeada a su izquierda para no chocar)
    const mira = hueso(P, 'spine01').lerp(hueso(P, 'head').add(V(0, -0.15, 0)), entra).lerp(hueso(F, 'head').addScaledVector(f, 3).add(V(0, 0.05, 0)), arr);
    mirar(F, mira, 1.1, -0.42 * arr);
    Object.assign(estadoB, { manoR: cRf, manoL: cLf, agarre });
  }

  // ================================================================ MARCHA HACIA ATRÁS (4 → 6): pasos que no patinan
  // La pelvis del bombero sigue al herido; se mide su recorrido (tabla de longitud de arco) y cada pie se planta en el
  // camino: un pie quieto mientras el otro vuela, alternando. Sale de la postura agachada de m = 4. Solo depende de m.
  const M0 = 4.0, M1 = 6.0, NT = 200, tabla = [];
  let pies0 = null;
  F._marcha = null;
  for (let i = 0; i <= NT; i++) {
    const m = M0 + (M1 - M0) * i / NT;
    poseHerido(m); poseBombero(m);
    const c = F.G.position.clone().add(F._cadera.clone().applyQuaternion(F.G.quaternion)); c.y = 0;
    tabla.push({ m, c, yaw: Math.PI / 2 - estadoH.psi, s: 0 });
    if (i === 0) pies0 = { L: estadoB.pieL.clone(), R: estadoB.pieR.clone() };
  }
  for (let i = 1; i <= NT; i++) tabla[i].s = tabla[i - 1].s + tabla[i].c.distanceTo(tabla[i - 1].c);
  const sMax = tabla[NT].s;
  const enTabla = m => { const f = cl((m - M0) / (M1 - M0)) * NT, i = Math.min(NT - 1, Math.floor(f)), t = f - i; return mix(tabla[i].s, tabla[i + 1].s, t); };
  const porS = s => { let i = 0; while (i < NT - 1 && tabla[i + 1].s < s) i++; const a = tabla[i], b = tabla[i + 1], t = cl((s - a.s) / Math.max(1e-6, b.s - a.s)); return { c: a.c.clone().lerp(b.c, t), yaw: mix(a.yaw, b.yaw, t) }; };
  const ZAN = o.zancada ?? 0.27, SEP = 0.2;
  const huella = (sg, s) => { const q = porS(cl(s, 0, sMax)), fb = dirYaw(q.yaw), lb = V(fb.z, 0, -fb.x); return q.c.clone().addScaledVector(lb, sg * SEP).addScaledVector(fb, sg > 0 ? 0.04 : -0.06).setY(hTobF); };
  const PASOS = {};
  for (const [s, sg, fase] of [['L', 1, 0], ['R', -1, ZAN]]) {
    const L = []; let desde = pies0[s];
    for (let j = 0; ; j++) {
      const a = 2 * ZAN * j + fase + 0.1 * ZAN; if (a > sMax - 0.05) break;
      const b = Math.min(2 * ZAN * j + fase + 0.9 * ZAN, sMax - 0.01);
      if (b - a < 0.3 * ZAN) break;
      const hasta = huella(sg, b + 0.55 * ZAN);
      L.push({ a, b, desde, hasta }); desde = hasta;
    }
    PASOS[s] = L;
  }
  F._marcha = m => {
    if (m < M0) return null;
    const s = enTabla(m), out = {};
    for (const k of ['L', 'R']) {
      let p = pies0[k].clone();
      for (const st of PASOS[k]) {
        if (s >= st.b) { p = st.hasta.clone(); continue; }
        if (s > st.a) { const t = (s - st.a) / (st.b - st.a), tt = t * t * (3 - 2 * t); p = st.desde.clone().lerp(st.hasta, tt); p.y += 0.08 * Math.sin(Math.PI * t); }
        break;
      }
      out[k] = p;
    }
    return out;
  };

  // ================================================================ set(m)
  function set(m) {
    m = cl(m, 0, 6);
    CO.G.updateWorldMatrix(true, false);
    poseHerido(m);
    mezclaHorneada(sm(0.3, 0.5, m));
    poseBombero(m);
    F.G.updateMatrixWorld(true);
    piel(P, S);
    airbagSet(sm(0.5, 1.05, m));
  }
  // puntos (MUNDO) tras set(m)
  function puntos() {
    const W = p => CO.G.localToWorld(p.clone());
    const ph = (X, n, r) => W(puntoHueso(X, n, r));
    const tL = ph(P, 'foot.L', PR.talonL), tR = ph(P, 'foot.R', PR.talonR);
    return {
      mandibula: ph(P, 'head', PR.barbilla),                     // la barbilla del herido (donde va la mano)
      manoMandibula: ph(F, 'wrist.L', PF.palmaL),                // la palma del bombero en su mandíbula
      antebrazo: W(estadoB.agarre || hueso(P, 'wrist.R')),        // el antebrazo derecho del herido, donde lo coge
      manoAntebrazo: ph(F, 'wrist.R', PF.palmaR),
      axilas: W(puntoHueso(P, 'spine01', PR.axilaL).add(puntoHueso(P, 'spine01', PR.axilaR)).multiplyScalar(0.5)),
      piernas: W(hueso(P, 'lowerleg01.L').add(hueso(P, 'lowerleg01.R')).multiplyScalar(0.5)),
      pecho: ph(P, 'spine01', PR.pecho),
      cabezaHerido: ph(P, 'head', PR.cabeza), cabezaBombero: ph(F, 'head', PF.cabeza),
      caderaHerido: W(hueso(P, 'upperleg01.L').add(hueso(P, 'upperleg01.R')).multiplyScalar(0.5)),
      talones: tL.clone().add(tR).multiplyScalar(0.5), talonIzq: tL, talonDer: tR,
    };
  }
  // medidas para el banco de pruebas: lo más bajo del herido (marco del coche) y lo que les falta a las manos
  function medidas() {
    const a = S.pos.array, M = P.G.matrix; let ymin = 9; const v = V();
    for (let i = 0; i < S.n; i++) { v.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]).applyMatrix4(M); if (v.y < ymin) ymin = v.y; }
    const pt = puntos();
    return { ymin, dMandibula: pt.mandibula.distanceTo(pt.manoMandibula), dAntebrazo: pt.antebrazo.distanceTo(pt.manoAntebrazo),
      caderaB: hueso(F, 'upperleg01.L').add(hueso(F, 'upperleg01.R')).multiplyScalar(0.5).y, hombrosH: hueso(P, 'upperarm01.L').y };
  }
  set(0);
  return { bombero: F, herido: P, set, puntos, medidas };
}
