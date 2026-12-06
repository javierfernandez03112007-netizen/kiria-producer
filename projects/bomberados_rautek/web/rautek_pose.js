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
//   RA.puntos()           // tras set(m), en coordenadas del MUNDO: mandibula, antebrazo (las dos manos del bombero), axilas,
//                         // piernas (rodillas del herido), pecho, cabezaHerido, cabezaBombero, caderaHerido
// FASES (m): 0 sentado e inconsciente, el bombero de pie fuera de la puerta · 0→1 paso 1: agachado en la puerta le saca las
//   piernas de los pedales y del salpicadero y las gira hacia la consola (la cadera gira ≈ 25° en el asiento) · 1→2 paso 2:
//   lo gira de espaldas a la puerta (≈ 70°, las piernas pasan por encima de la consola) y le mete los brazos bajo las axilas ·
//   2→3 paso 3: le cruza el antebrazo derecho sobre el pecho y lo coge con la mano derecha · 3→4 paso 4: la izquierda, fuerte
//   en la mandíbula, la cabeza contra su pecho · 4→5 ¡fuera!: tira hacia atrás, el herido se desliza por el umbral sobre sus
//   muslos y los talones caen al suelo · 5→6 lo arrastra ≈ 3,5 m andando hacia atrás (pasos sin patinar), lejos del morro.
// Marco del coche (makeCoche): morro hacia +X, la puerta del conductor en −Z, suelo en y = 0.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const n3 = (x, y, z) => V(x, y, z).normalize();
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
// la cabeza mira a T (coche): el giro se reparte entre el cuello (40 %) y la cabeza
function mirar(P, T, max = 1.1) {
  const nk = hueso(P, 'neck01'), f = aCuerpo(P, T.clone().sub(nk)).normalize();
  const qs = P._q('neck01');       // giro del pecho
  const fl = f.clone().applyQuaternion(qs.clone().invert());       // en el marco del pecho
  let yaw = Math.atan2(fl.x, fl.z), pit = -Math.asin(cl(fl.y, -1, 1));
  yaw = cl(yaw, -max, max); pit = cl(pit, -0.7, 0.9);
  P.bone.neck01.quaternion.setFromEuler(new THREE.Euler(pit * 0.4, yaw * 0.4, 0, 'YXZ'));
  P.bone.head.quaternion.setFromEuler(new THREE.Euler(pit * 0.6, yaw * 0.6, 0, 'YXZ'));
}
const yawDe = d => Math.atan2(d.x, d.z);       // dirección horizontal → yaw (0 = +Z)
const dirYaw = a => V(Math.sin(a), 0, Math.cos(a));

// ================================================================== makeRautek
export function makeRautek(R, CO, o = {}) {
  const P = CO.conductor || CO.paciente;
  if (!P || !P.horneada) throw new Error('makeRautek: el coche necesita su conductor (makeCoche con conductor)');
  const F = R.bombero({ traje: o.traje ?? 'marino', cuerpo: o.cuerpo ?? 'hombre' });
  F.G.name = 'bombero_rautek'; CO.G.add(F.G);
  F.mesh.frustumCulled = false;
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
  // puntos de reposo del herido: barbilla (para la mano), axilas, pecho
  const C = P.C;
  const PR = { barbilla: V(0, 1.562, 0.142), barbillaFrente: V(0, 1.575, 0.156), cabeza: V(0, 1.70, 0.05) };
  PR.axilaL = V(0.165, 1.325, -0.005); PR.axilaR = V(-0.165, 1.325, -0.005);
  PR.pecho = V(0, 1.25, 0.17); PR.espalda = V(0, 1.3, -0.1);

  // ---- el coche (medidas de carretera_obj.js)
  const yCojin = (P.puntos?.yN ?? 0.43) + 0.02, zUmbral = CO.umbralLocal ? CO.umbralLocal.z : -0.909;
  const YUMBRAL = 0.385, HC = V(0.04, 0.53, -0.37);
  // el airbag vacío cuelga del aro: cuando se mueven los muslos, la tela que caía sobre ellos baja y queda colgando
  let airbag = null; CO.G.traverse(m => { if (m.name === 'airbag') airbag = m; });
  const AB = airbag ? (() => {
    const pa = airbag.geometry.attributes.position, p0 = pa.array.slice(), NU = 25, NV = pa.count / NU;
    let jr = 0, yb = -9; for (let j = 0; j < NV; j++) { let y = 0; for (let i = 0; i < NU; i++) y += p0[(j * NU + i) * 3 + 1]; y /= NU; if (j > 3 && y < yb - 0.06 && jr === 0) jr = j - 1; yb = Math.max(yb, y); }
    // fila del borde de abajo del aro: la más baja antes de llegar a los muslos (donde la tela deja de bajar)
    let jmin = 0, ymin = 9; for (let j = 0; j < NV; j++) { let y = 0, x = 0; for (let i = 0; i < NU; i++) { y += p0[(j * NU + i) * 3 + 1]; x += p0[(j * NU + i) * 3]; } y /= NU; x /= NU; if (x > 0.36 && y < ymin) { ymin = y; jmin = j; } }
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
  const K = {
    psi: curva([[0, 0], [0.45, 0], [1, 0.38], [1.25, 0.55], [2, 1.26], [4, 1.26], [4.5, 1.4], [5, 1.5], [5.5, 1.3], [6, 1.15]]),
    H: curva([[0, HC.clone()], [0.45, HC.clone()], [1, V(0.07, 0.53, -0.40)], [2, V(0.2, 0.535, -0.53)], [4, V(0.2, 0.535, -0.54)],
      [4.25, V(0.17, 0.56, -0.66)], [4.55, V(0.13, 0.5, -0.95)], [5, V(0.06, 0.42, -1.42)], [5.3, V(-0.02, 0.17, -1.8)], [6, V(-1.45, 0.15, -4.55)]]),
    tilt: curva([[0, 0], [4, 0], [4.5, 0.12], [5, 0.38], [5.3, 0.62], [6, 0.66]]),       // la pelvis echada atrás (rad)
    s5: curva([[0, -0.34], [0.45, -0.34], [1, -0.28], [2, 0.08], [4, 0.0], [5, -0.1], [6, -0.1]]),
    s3: curva([[0, 0.1], [2, 0.14], [4, 0.06], [6, 0.06]]),
    s1: curva([[0, 0.05], [2, 0.1], [4, 0.02], [6, 0.02]]),
    // cabeza caída hasta que la sujeta la mano en la mandíbula (3,5 → 4: alineada con el tronco, contra el pecho del bombero)
    nk: curva([[0, V(0.3, 0.1, 0.05)], [0.45, V(0.3, 0.1, 0.05)], [1, V(0.32, 0.06, 0.04)], [2, V(0.36, -0.05, -0.04)], [3.3, V(0.36, -0.05, -0.04)], [4, V(0.06, 0, 0)], [6, V(0.04, 0, 0)]]),
    hd: curva([[0, V(0.26, 0.18, 0.12)], [0.45, V(0.26, 0.18, 0.12)], [1, V(0.3, 0.12, 0.1)], [2, V(0.32, -0.08, -0.06)], [3.3, V(0.32, -0.08, -0.06)], [4, V(-0.02, 0, 0)], [6, V(-0.04, 0, 0)]]),
    // tobillos (coche) en las fases dentro del coche; de 4 en adelante los pone el arrastre
    tL: curva([[0, V(0.872, 0.372, -0.542)], [0.45, V(0.872, 0.372, -0.542)], [0.72, V(0.86, 0.45, -0.42)], [1, V(0.82, 0.38, -0.21)], [1.5, V(0.74, 0.56, -0.02)], [2, V(0.66, 0.5, 0.17)], [4, V(0.66, 0.5, 0.17)]]),
    tR: curva([[0, V(0.872, 0.372, -0.198)], [0.45, V(0.872, 0.372, -0.198)], [0.72, V(0.84, 0.45, -0.1)], [1, V(0.74, 0.38, 0.01)], [1.5, V(0.66, 0.6, 0.12)], [2, V(0.55, 0.45, 0.25)], [4, V(0.55, 0.45, 0.25)]]),
  };
  // apoyo de los pies al salir: el cojín, el umbral y el suelo (coche)
  const apoyo = (x, z) => {
    if (z < zUmbral) return 0.0;
    if (z < -0.735) return YUMBRAL;
    if (z < -0.11 && x < 0.44) return yCojin + 0.02;
    if (Math.abs(z) < 0.1 && x > 0.16 && x < 0.66) return 0.48;
    return 0.28;
  };
  const estadoH = {};
  function poseHerido(m) {
    fijarRaiz(P);
    const psi = K.psi(m), H = K.H(m), tilt = K.tilt(m), yaw = Math.PI / 2 - psi;
    marco(P, H, yaw, -tilt);
    P.girar('spine05', K.s5(m), 0, 0); P.girar('spine03', K.s3(m), 0, 0); P.girar('spine01', K.s1(m), 0, 0);
    const nk = K.nk(m), hd = K.hd(m);
    P.girar('neck01', nk.x, nk.y, nk.z); P.girar('head', hd.x, hd.y, hd.z);
    // piernas
    const f = V(Math.cos(psi), 0, Math.sin(psi)), l = V(Math.sin(psi), 0, -Math.cos(psi));
    let tL, tR, kn;
    if (m <= 4) { tL = K.tL(m); tR = K.tR(m); kn = UP.clone().addScaledVector(f, 0.3); }
    else {
      // fuera del coche: piernas casi estiradas hacia el coche, los talones sobre lo que haya debajo (cojín, umbral, suelo)
      const sal = sm(4, 4.6, m), pie = (sg) => {
        const hip = H.clone().addScaledVector(l, sg * 0.112), dirH = f.clone().addScaledVector(l, sg * 0.1).normalize();
        let p = hip.clone().addScaledVector(dirH, 0.8);
        let y = apoyo(p.x, p.z);
        if (p.z < zUmbral) { const d = zUmbral - p.z; y = mix(YUMBRAL, 0, sm(0.0, 0.35, d)); }
        p.y = y + hTobP - 0.01;
        const dd = p.distanceTo(hip), maxL = 0.88; if (dd > maxL) p = hip.clone().add(p.sub(hip).multiplyScalar(maxL / dd));
        return p;
      };
      const iL = K.tL(4), iR = K.tR(4);
      tL = iL.lerp(pie(1), sal); tR = iR.lerp(pie(-1), sal); kn = UP.clone().addScaledVector(f, 0.2);
    }
    estadoH.rodL = dosTramos(P, 'L', tL, kn.clone().addScaledVector(l, 0.15), false);
    estadoH.rodR = dosTramos(P, 'R', tR, kn.clone().addScaledVector(l, -0.15), false);
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const sh = hueso(P, `foot.${s}`).sub(sg > 0 ? estadoH.rodL : estadoH.rodR).normalize();
      const ant = f.clone().addScaledVector(UP, 0.4).addScaledVector(sh, -f.clone().addScaledVector(UP, 0.4).dot(sh)).normalize();
      const fd = ant.clone().multiplyScalar(Math.cos(0.45)).addScaledVector(sh, Math.sin(0.45)).addScaledVector(l, sg * 0.15);
      orientar(P, [`foot.${s}`], aCuerpo(P, fd), aCuerpo(P, ant.clone().cross(sh)));
    }
    // brazos: hasta el paso 2 las manos sobre los muslos; el derecho se cruza sobre el pecho en el paso 3
    const muslo = (s, k) => { const a = hueso(P, `upperleg02.${s}`), b = hueso(P, `lowerleg01.${s}`); return a.lerp(b, k); };
    const pechoP = rp => puntoHueso(P, 'spine01', rp);
    // mano izquierda: sobre el muslo izquierdo; desde el paso 4 cuelga junto al costado
    {
      const enMuslo = muslo('L', 0.55).add(V(0, 0.075, 0)).addScaledVector(l, -0.02);
      const caida = H.clone().addScaledVector(l, 0.24).addScaledVector(f, 0.12).add(V(0, 0.05, 0));
      let W = enMuslo; if (m > 4) W = enMuslo.lerp(caida, sm(4, 4.8, m));
      if (m > 1.2 && m < 4.2) { const lev = sm(1.2, 2, m) * (1 - sm(3.8, 4.2, m)); W = W.add(V(0, 0.04 * lev, 0)).addScaledVector(l, 0.05 * lev); }
      dosTramos(P, 'L', W, l.clone().multiplyScalar(0.9).add(V(0, -0.3, 0)).addScaledVector(f, -0.4), true);
      mano(P, 'L', f.clone().addScaledVector(l, -0.3).add(V(0, -0.3, 0)), V(0, -1, 0).addScaledVector(l, -0.2), 0.35);
    }
    // mano derecha: muslo → cruzada sobre el pecho (paso 3, la lleva el bombero)
    {
      const enMuslo = muslo('R', 0.55).add(V(0, 0.075, 0)).addScaledVector(l, 0.02);
      const cruz = pechoP(V(0.1, 1.235, 0.215));
      const k = sm(2.15, 2.95, m);
      let W = enMuslo.clone().lerp(cruz, k);
      if (k > 0 && k < 1) W.add(f.clone().multiplyScalar(0.1 * Math.sin(Math.PI * k))).add(V(0, 0.05 * Math.sin(Math.PI * k), 0));
      const codo = l.clone().multiplyScalar(-1).add(V(0, -0.5, 0)).addScaledVector(f, mix(-0.3, 0.2, k));
      dosTramos(P, 'R', W, codo, true);
      const dirM = mix(0, 1, k), dM = f.clone().addScaledVector(l, -0.3).add(V(0, -0.3, 0)).lerp(l.clone().addScaledVector(f, 0.1), dirM);
      const pM = V(0, -1, 0).addScaledVector(l, 0.2).lerp(f.clone().multiplyScalar(-1), dirM);
      mano(P, 'R', dM, pM, 0.4);
    }
    P.G.updateMatrixWorld(true);
    Object.assign(estadoH, { psi, H, f, l, tilt });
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
    s5: curva([[0, 0.12], [0.1, 0.12], [0.4, 0.42], [1, 0.4], [1.4, 0.15], [2, 0.12], [4, 0.12], [5, 0.3], [5.3, 0.45], [6, 0.45]]),
    s3: curva([[0, 0.05], [0.4, 0.2], [1, 0.2], [1.4, 0.1], [2, 0.1], [4, 0.1], [5, 0.2], [6, 0.25]]),
    s1: curva([[0, 0.0], [0.4, 0.1], [1, 0.1], [2, 0.05], [4, 0.05], [5, 0.12], [6, 0.15]]),
    // sujeto al herido (de 1,5 en adelante): hombros detrás de los suyos (en su marco horizontal: lado, arriba, atrás)
    ofs: curva([[1.5, V(0.02, 0.14, -0.42)], [2, V(0.02, 0.07, -0.27)], [4, V(0.03, 0.06, -0.27)], [4.5, V(0.03, 0.12, -0.24)], [5, V(0.03, 0.26, -0.12)], [5.3, V(0.03, 0.32, -0.04)], [6, V(0.03, 0.32, -0.04)]]),
    cabS: curva([[1.5, 0.3], [2, 0.32], [4, 0.32], [4.5, 0.42], [5, 0.62], [5.3, 0.72], [6, 0.72]]),       // inclinación de la pelvis sujeto
  };
  // pies de rodillas (m 0,4–1): la rodilla derecha en el suelo, el pie izquierdo plantado delante
  const PIES0 = { L: V(0.02, hTobF, -1.66), R: V(0.2, hTobF, -1.72) };
  const RODILLA = { kR: V(0.28, 0.06, -1.42), aL: V(0.62, hTobF, -1.12) };

  // posición de la pelvis del bombero sujeto al herido: pone el tronco y desplaza el marco para que los hombros caigan en su sitio
  function troncoSujeto(m, yaw) {
    const o2 = KB.ofs(m), f = estadoH.f, l = estadoH.l;
    const hc = hueso(P, 'upperarm01.L').add(hueso(P, 'upperarm01.R')).multiplyScalar(0.5);
    const objetivo = hc.addScaledVector(l, o2.x).add(V(0, o2.y, 0)).addScaledVector(f, o2.z);
    // hombros del bombero en su marco (con el tronco ya doblado) → la pelvis donde toque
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
    F.girar('spine05', KB.s5(m) - cab * 0.0, 0, 0); F.girar('spine03', KB.s3(m), 0, 0); F.girar('spine01', KB.s1(m), 0, 0);
    // posición de la pelvis
    const pLibre = KB.p(m);
    F.G.position.copy(pLibre).sub(F._cadera.clone().applyQuaternion(F.G.quaternion));
    if (suj > 0) { const a = F.G.position.clone(); troncoSujeto(m, yaw); F.G.position.lerp(a, 1 - suj); }
    F.G.updateMatrixWorld(true);
    const fB = dirYaw(yaw), lB = V(fB.z, 0, -fB.x);
    // ---------------- piernas
    const pieAn = s => { const a = hueso(F, `foot.${s}`); return a; };
    if (m < 1.25) {
      const k = sm(0.1, 0.4, m);
      // de pie: pies bajo las caderas; de rodillas: rodilla derecha en el suelo, el pie izquierdo delante
      const hipL = hueso(F, 'upperleg01.L'), hipR = hueso(F, 'upperleg01.R');
      const pieL0 = PIES0.L, pieR0 = PIES0.R;
      const aL = pieL0.clone().lerp(RODILLA.aL, sm(0.1, 0.32, m)); aL.y += 0.12 * Math.sin(Math.PI * sm(0.1, 0.32, m));
      const kR = RODILLA.kR, aRk = kR.clone().addScaledVector(fB, -0.42).add(V(0, 0.06, 0));
      const aR = pieR0.clone().lerp(aRk, sm(0.18, 0.4, m)); aR.y += 0.08 * Math.sin(Math.PI * sm(0.18, 0.4, m));
      dosTramos(F, 'L', aL, fB.clone().add(V(0, 0.3, 0)).addScaledVector(lB, 0.25), false);
      dosTramos(F, 'R', aR, fB.clone().add(V(0, -0.2 * k, 0)).addScaledVector(lB, -0.1), false);
      orientar(F, ['foot.L'], aCuerpo(F, fB.clone().multiplyScalar(0.89).add(V(0, -0.45, 0)).addScaledVector(lB, 0.05)), aCuerpo(F, lB));
      orientar(F, ['foot.R'], aCuerpo(F, fB.clone().multiplyScalar(mix(0.89, -0.4, k)).add(V(0, mix(-0.45, -0.9, k), 0))), aCuerpo(F, lB));
    } else {
      // agachado detrás del herido: un pie adelantado (el izquierdo), el derecho atrás; luego los pasos hacia atrás
      const g = F._marcha ? F._marcha(m) : null;
      const base = F.G.position.clone().add(F._cadera.clone().applyQuaternion(F.G.quaternion)); base.y = 0;
      const aL = g ? g.L : base.clone().addScaledVector(lB, 0.17).addScaledVector(fB, 0.02).setY(hTobF);
      const aR = g ? g.R : base.clone().addScaledVector(lB, -0.15).addScaledVector(fB, -0.28).setY(hTobF);
      dosTramos(F, 'L', aL, fB.clone().add(V(0, 0.2, 0)).addScaledVector(lB, 0.3), false);
      dosTramos(F, 'R', aR, fB.clone().add(V(0, 0.2, 0)).addScaledVector(lB, -0.3), false);
      for (const [s, sg] of [['L', 1], ['R', -1]]) orientar(F, [`foot.${s}`], aCuerpo(F, fB.clone().multiplyScalar(0.89).add(V(0, -0.45, 0)).addScaledVector(lB, sg * 0.08)), aCuerpo(F, lB));
    }
    // ---------------- brazos y manos
    const f = estadoH.f, l = estadoH.l;
    if (m < 0.25) {
      // de pie: brazos abajo, relajados
      for (const [s, sg] of [['L', 1], ['R', -1]]) {
        const sh = hueso(F, `upperarm01.${s}`);
        dosTramos(F, s, sh.clone().addScaledVector(lB, sg * 0.07).add(V(0, -0.5, 0)).addScaledVector(fB, 0.1), lB.clone().multiplyScalar(sg * 0.3).addScaledVector(fB, -1), true);
        mano(F, s, V(0, -1, 0).addScaledVector(fB, 0.15), lB.clone().multiplyScalar(-sg), 0.35);
      }
      mirar(F, hueso(P, 'head'));
      return;
    }
    const pasos = m < 1.6;
    if (pasos) {
      // paso 1: la derecha bajo la rodilla izquierda; la izquierda en la espinilla, cerca del tobillo
      const rod = estadoH.rodL, tob = hueso(P, 'foot.L');
      const bajoRod = rod.clone().add(V(0, -0.07, 0)).addScaledVector(f, -0.05);
      const espin = rod.clone().lerp(tob, 0.62).addScaledVector(l, 0.045);
      const k = sm(0.2, 0.45, m), suelta = sm(1.15, 1.45, m);
      // reposo (de camino): manos delante de los muslos
      const reposoR = hueso(F, 'upperarm01.R').addScaledVector(fB, 0.25).add(V(0, -0.4, 0));
      const reposoL = hueso(F, 'upperarm01.L').addScaledVector(fB, 0.25).add(V(0, -0.4, 0));
      const axR = hueso(P, 'upperarm01.R').add(V(0, -0.12, 0)).addScaledVector(f, 0.12), axL = hueso(P, 'upperarm01.L').add(V(0, -0.12, 0)).addScaledVector(f, 0.12);
      let cR = reposoR.lerp(bajoRod, k), cL = reposoL.lerp(espin, k);
      if (suelta > 0) { cR = cR.lerp(axR, suelta); cL = cL.lerp(axL, suelta); }
      const wR = munecaPara(cR, f.clone().addScaledVector(l, -0.5).add(V(0, 0.4, 0)), UP, 0.06, 0.02);
      const wL = munecaPara(cL, f.clone().add(V(0, -0.3, 0)), l.clone().multiplyScalar(-1), 0.06, 0.02);
      dosTramos(F, 'R', wR, lB.clone().multiplyScalar(-0.8).add(V(0, -0.4, 0)), true);
      dosTramos(F, 'L', wL, lB.clone().multiplyScalar(0.8).add(V(0, -0.4, 0)), true);
      mano(F, 'R', f.clone().addScaledVector(l, -0.6).add(V(0, 0.5, 0)), UP, mix(0.3, 0.75, k * (1 - suelta)));
      mano(F, 'L', f.clone().add(V(0, -0.4, 0)), l.clone().multiplyScalar(-1), mix(0.3, 0.8, k * (1 - suelta)));
      mirar(F, m < 1.1 ? rod.clone().lerp(tob, 0.4) : hueso(P, 'spine01'));
      Object.assign(estadoB, { manoR: cR, manoL: cL });
      return;
    }
    // pasos 2–6: los brazos bajo las axilas; la derecha al antebrazo derecho (cruzado), la izquierda a la mandíbula
    const pechoP = rp => puntoHueso(P, 'spine01', rp);
    const frenteR = pechoP(V(-0.07, 1.2, 0.2)), frenteL = pechoP(V(0.08, 1.24, 0.2));
    // antebrazo derecho del herido: el punto del agarre (a 2/3 del codo) por encima y delante
    const codoH = hueso(P, 'lowerarm01.R'), munH = hueso(P, 'wrist.R'), eje = munH.clone().sub(codoH).normalize();
    const agarre = codoH.clone().lerp(munH, 0.62), arriba = UP.clone().addScaledVector(eje, -UP.dot(eje)).normalize();
    const delante = eje.clone().cross(arriba); if (delante.dot(f) < 0) delante.negate();
    const cAnte = agarre.clone().addScaledVector(arriba, 0.035).addScaledVector(delante, 0.02);
    const kA = sm(2.0, 2.3, m);
    const cR = frenteR.clone().lerp(cAnte, kA);
    const dirR = delante.clone().addScaledVector(arriba, -0.6).lerp(f.clone().addScaledVector(l, 0.3).add(V(0, -0.1, 0)), 1 - kA);
    const palR = arriba.clone().multiplyScalar(-1).lerp(f.clone().multiplyScalar(-1).add(V(0, 0.3, 0)), 1 - kA);
    // mandíbula: la palma bajo la barbilla, los dedos por la mandíbula hacia su lado derecho
    const qH = giroHueso(P, 'head'), aC = d => d.clone().applyQuaternion(qH).applyQuaternion(P.G.quaternion);
    const barb = puntoHueso(P, 'head', PR.barbilla);
    const dirJ = aC(V(-0.8, 0.12, -0.55)), palJ = aC(V(0.15, 0.65, -0.75));
    const kJ = sm(3.0, 3.55, m);
    const cL = frenteL.clone().lerp(barb, kJ);
    const dirL = f.clone().addScaledVector(l, -0.3).add(V(0, -0.05, 0)).lerp(dirJ, kJ), palL = f.clone().multiplyScalar(-1).add(V(0, 0.2, 0)).lerp(palJ, kJ);
    const entra = sm(1.4, 1.95, m);
    const axR = hueso(P, 'upperarm01.R').add(V(0, -0.12, 0)).addScaledVector(f, 0.12), axL = hueso(P, 'upperarm01.L').add(V(0, -0.12, 0)).addScaledVector(f, 0.12);
    const cRf = axR.lerp(cR, entra), cLf = axL.lerp(cL, entra);
    const wR = munecaPara(cRf, dirR, palR, 0.065, 0.02), wL = munecaPara(cLf, dirL, palL, 0.065, 0.02);
    // codos: atrás, abajo y hacia fuera (el antebrazo entra por debajo de la axila)
    dosTramos(F, 'R', wR, l.clone().multiplyScalar(-1).add(V(0, -0.55, 0)).addScaledVector(f, -0.5), true);
    dosTramos(F, 'L', wL, l.clone().add(V(0, -0.55, 0)).addScaledVector(f, -0.5), true);
    mano(F, 'R', dirR, palR, mix(0.35, 0.82, kA));
    mano(F, 'L', dirL, palL, mix(0.35, 0.55, kJ));
    mirar(F, m < 4.4 ? hueso(P, 'head').add(V(0, -0.15, 0)) : hueso(P, 'head').addScaledVector(f, 0.6).add(V(0, -0.3, 0)));
    Object.assign(estadoB, { manoR: cRf, manoL: cLf });
  }
  const estadoB = {};

  // ================================================================ MARCHA HACIA ATRÁS (4 → 6): pasos que no patinan
  // La pelvis del bombero sigue al herido; se mide su recorrido (tabla de longitud de arco) y los pies se plantan cada
  // «zancada» a lo largo de ese camino: un pie quieto mientras el otro vuela. Solo depende de m.
  const M0 = 4.0, M1 = 6.0, NT = 240, tabla = [];
  {
    for (let i = 0; i <= NT; i++) {
      const m = M0 + (M1 - M0) * i / NT;
      poseHerido(m); poseBombero(m);
      const c = F.G.position.clone().add(F._cadera.clone().applyQuaternion(F.G.quaternion)); c.y = 0;
      tabla.push({ m, c, yaw: Math.PI / 2 - estadoH.psi, s: 0 });
    }
    for (let i = 1; i <= NT; i++) tabla[i].s = tabla[i - 1].s + tabla[i].c.distanceTo(tabla[i - 1].c);
  }
  const enTabla = m => { const f = cl((m - M0) / (M1 - M0)) * NT, i = Math.min(NT - 1, Math.floor(f)), t = f - i, a = tabla[i], b = tabla[i + 1]; return { c: a.c.clone().lerp(b.c, t), s: mix(a.s, b.s, t), yaw: mix(a.yaw, b.yaw, t) }; };
  const porS = s => { let i = 0; while (i < NT - 1 && tabla[i + 1].s < s) i++; const a = tabla[i], b = tabla[i + 1], t = cl((s - a.s) / Math.max(1e-6, b.s - a.s)); return { c: a.c.clone().lerp(b.c, t), yaw: mix(a.yaw, b.yaw, t) }; };
  const ZANCADA = 0.36, VUELO = 0.42;
  F._marcha = m => {
    if (m < M0) return null;
    const e = enTabla(m), out = {};
    for (const [s, sg, off] of [['L', 1, 0.0], ['R', -1, 0.5]]) {
      // posición inicial (m = 4) de este pie, relativa a la pelvis
      const u = e.s / (2 * ZANCADA) + off, k = Math.floor(u), fr = u - k;
      const huella = j => { const sj = (j - off + 0.5) * 2 * ZANCADA - ZANCADA * 0.5, q = porS(Math.max(0, sj)), fb = dirYaw(q.yaw), lb = V(fb.z, 0, -fb.x);
        return q.c.clone().addScaledVector(lb, sg * 0.16).addScaledVector(fb, sg > 0 ? 0.04 : -0.22).setY(hTobF); };
      let p;
      if (fr < 1 - VUELO) p = huella(k);
      else { const t = (fr - (1 - VUELO)) / VUELO, a = huella(k), b = huella(k + 1), tt = t * t * (3 - 2 * t); p = a.lerp(b, tt); p.y += 0.09 * Math.sin(Math.PI * t); }
      out[s] = p;
    }
    // al empezar (m = 4) los pies aún no se han movido: mezcla desde la postura agachada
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
    const hw = (X, n) => W(hueso(X, n));
    return {
      mandibula: W(estadoB.manoL || hueso(F, 'wrist.L')), antebrazo: W(estadoB.manoR || hueso(F, 'wrist.R')),
      axilas: W(puntoHueso(P, 'spine01', PR.axilaL).add(puntoHueso(P, 'spine01', PR.axilaR)).multiplyScalar(0.5)),
      piernas: W(hueso(P, 'lowerleg01.L').add(hueso(P, 'lowerleg01.R')).multiplyScalar(0.5)),
      pecho: W(puntoHueso(P, 'spine01', PR.pecho)),
      cabezaHerido: W(puntoHueso(P, 'head', PR.cabeza)), cabezaBombero: W(puntoHueso(F, 'head', V(0, 1.7, 0.03))),
      caderaHerido: W(hueso(P, 'upperleg01.L').add(hueso(P, 'upperleg01.R')).multiplyScalar(0.5)),
    };
  }
  set(0);
  return { bombero: F, herido: P, set, puntos };
}
