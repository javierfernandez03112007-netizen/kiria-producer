// MANIOBRA DE RAUTEK (Bomberados, three.js r170): un bombero SOLO saca a rastras al conductor inconsciente.
// (borrador: infraestructura)
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const n3 = (x, y, z) => V(x, y, z).normalize();
const RG = { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };

// ------------------------------------------------------------------ piel en la CPU (el herido está horneado)
function prepararPiel(P) {
  const m = P.mesh, g = m.geometry, h = P.horneada, n = g.attributes.position.count;
  const S = { n, rest: P.pelo ? P.pelo.rest : g.attributes.position.array, N0: g.attributes.normal.array,
    si: g.attributes.skinIndex.array, sw: g.attributes.skinWeight.array, pos: h.geometry.attributes.position, nor: h.geometry.attributes.normal,
    E: new Float32Array(m.skeleton.bones.length * 16), M: new THREE.Matrix4(), I: new THREE.Matrix4() };
  // ojos cerrados: los vértices del globo de cada lado (se hinchan hasta el borde de los párpados, como cerrarOjos)
  const reg = new Uint8Array(n); for (let i = 0; i < n; i++) reg[i] = i < P.C.nv ? P.C.reg[i] : 255;
  S.ojos = [1, -1].map(l => { const I = []; for (let i = 0; i < P.C.nv; i++) if (reg[i] === RG.eye && Math.sign(P.base[i * 3]) === l) I.push(i); return I; });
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

export function makeRautek(R, CO, o = {}) {
  const P = CO.conductor;
  const S = prepararPiel(P);
  const Q0 = {}; for (const k in P.bone) Q0[k] = P.bone[k].quaternion.clone();
  const G0 = { p: P.G.position.clone(), q: P.G.quaternion.clone() };
  const F = R.bombero({ traje: o.traje ?? 'marino', cuerpo: o.cuerpo ?? 'hombre' });
  CO.G.add(F.G);
  function set(m) {
    for (const k in Q0) P.bone[k].quaternion.copy(Q0[k]);
    P.G.position.copy(G0.p); P.G.quaternion.copy(G0.q);
    piel(P, S);
    F.posar('depie');
    F.G.position.set(0.2, 0, -1.6); F.G.rotation.set(0, 0, 0);
    CO.G.updateMatrixWorld(true);
  }
  function puntos() { return {}; }
  return { bombero: F, herido: P, set, puntos };
}
