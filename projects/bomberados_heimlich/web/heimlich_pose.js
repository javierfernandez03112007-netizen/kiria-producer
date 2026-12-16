// MANIOBRA DE HEIMLICH (Bomberados, three.js r170): la persona que se atraganta (curioso del kit, mujer de 1,65 m) y el
// bombero (1,79 m) que se pone DETRÁS, le RODEA LA CINTURA, pone el PUÑO justo encima del OMBLIGO, lo AGARRA con la otra mano
// y empuja HACIA DENTRO y HACIA ARRIBA (la «J»). Ficha de Adrián (Notion «MARTES 15 DICIEMBRE»). Todo es función del estado
// que se le pasa (sin memoria entre fotogramas).
//
//   import { makeHeimlich } from './heimlich_pose.js';
//   const H = makeHeimlich(R, grupo);          // las dos Persona cuelgan de «grupo» (marco = mundo si el grupo está en el origen)
//   H.set(estado);                              // cada fotograma (ver ESTADO más abajo)
//   H.puntos()                                  // tras set(): puntos del MUNDO (ombligo, puño, boca, cuello, cintura…)
//   H.choques()                                 // para pruebas: lo que se meten unos cuerpos en otros (m)
//
// La víctima mira hacia +Z con la cadera en x = 0, z ≈ 0. Su izquierda es +X. El bombero, detrás (−Z), un poco a su derecha
// (−X) para asomar la cabeza (con el casco) por encima de su hombro derecho.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const RG = { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
const UP = V(0, 1, 0);
const CASCO_DY = 0.022;      // el casco del kit lleva el borde a la altura de los ojos: se sube un poco

// ------------------------------------------------------------------ herramientas de pose (de rautek_pose.js)
// Cada persona cuelga del grupo «padre»: su P.G es el marco de la pelvis (posición y giro) dentro de él.
const _q = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const aCuerpo = (P, d) => d.clone().applyQuaternion(_q.copy(P.G.quaternion).invert());
const ptCuerpo = (P, p) => aCuerpo(P, p.clone().sub(P.G.position));
const ptPadre = (P, p) => p.clone().applyQuaternion(P.G.quaternion).add(P.G.position);
function hueso(P, n) {      // posición del hueso en el marco del padre
  P.G.updateMatrix(); P.mesh.updateMatrixWorld(true);
  const b = P.bone[n]; _m1.copy(P.mesh.matrixWorld).invert(); const v = V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_m1);
  return v.applyMatrix4(P.G.matrix);
}
function puntoHueso(P, n, pRest) {     // un punto de reposo (marco del cuerpo) llevado por el hueso n, en el marco del padre
  P.G.updateMatrix(); P.mesh.updateMatrixWorld(true);
  const k = P.mesh.skeleton.bones.indexOf(P.bone[n]);
  _m1.copy(P.mesh.matrixWorld).invert().multiply(P.bone[n].matrixWorld).multiply(P.mesh.skeleton.boneInverses[k]).multiply(P.mesh.bindMatrix);
  return pRest.clone().applyMatrix4(_m1).applyMatrix4(P.G.matrix);
}
const giroHueso = (P, n) => P._q(n).multiply(P.bone[n].quaternion);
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
function orientar(P, names, d, h) {
  const d1 = d.clone().normalize(), h1 = h.clone().addScaledVector(d1, -h.dot(d1)).normalize();
  _m2.makeBasis(d1, h1, d1.clone().cross(h1));
  for (const n of names) {
    const r = P.rest[n], dr = r.t.clone().sub(r.h).normalize(), h0 = P._ejes[n];
    _m1.makeBasis(dr, h0, dr.clone().cross(h0)).transpose().premultiply(_m2);
    P.bone[n].quaternion.copy(P._q(n).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(_m1)));
  }
}
// IK de dos tramos con la bisagra coherente (brazo: muñeca a W; pierna: tobillo a W). Devuelve la articulación del medio.
function dosTramos(P, s, W, haciaMedio, brazo) {
  const L = LIMB(s), a1 = brazo ? L.ua : L.ul, a2 = brazo ? L.la : L.ll, r = P.rest;
  const j0 = brazo ? `upperarm01.${s}` : `upperleg01.${s}`;
  const l1 = a1.reduce((t, n) => t + r[n].t.distanceTo(r[n].h), 0), l2 = a2.reduce((t, n) => t + r[n].t.distanceTo(r[n].h), 0);
  const Sb = ptCuerpo(P, hueso(P, j0)), Wb = ptCuerpo(P, W), hb = aCuerpo(P, haciaMedio).normalize();
  const D = Wb.clone().sub(Sb), dist = cl(D.length(), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995), dir = D.normalize();
  const a = Math.acos(cl((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1));
  let perp = hb.clone().addScaledVector(dir, -hb.dot(dir)); if (perp.lengthSq() < 1e-8) perp = V(0, 0, 1).cross(dir); perp.normalize();
  const E = Sb.clone().addScaledVector(dir, Math.cos(a) * l1).addScaledVector(perp, Math.sin(a) * l1);
  const bis = perp.clone().cross(dir).normalize();
  orientar(P, a1, E.clone().sub(Sb), bis);
  orientar(P, a2, Sb.clone().addScaledVector(dir, dist).sub(E), bis);
  P._alcance = P._alcance || {}; P._alcance[s + (brazo ? 'b' : 'p')] = D.length ? Wb.clone().sub(Sb).length() / (l1 + l2) : 0;
  return ptPadre(P, E);
}
// mano: los dedos hacia dir y la palma hacia «palma» (marco del padre); cierre = dedos doblados (0 abierta … 1 puño)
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
// la muñeca para que el centro de la palma toque C con los dedos hacia dir y la palma mirando a «palma»
function munecaPara(C, dir, palma, largo = 0.068, grosor = 0.02) {
  const d = dir.clone().normalize(), p = palma.clone().addScaledVector(d, -palma.dot(d)).normalize();
  return C.clone().addScaledVector(d, -largo).addScaledVector(p, -grosor);
}
// marco de la pelvis: giro en Y (yaw), cabeceo (+: hacia delante) y alabeo; la cadera (centro de las dos) en H
function marco(P, H, yaw, cabeceo = 0, alabeo = 0) {
  P.G.quaternion.setFromEuler(new THREE.Euler(cabeceo, yaw, alabeo, 'YXZ'));
  P.G.position.copy(H).sub(P._cadera.clone().applyQuaternion(P.G.quaternion));
}
// la cabeza mira a T (marco del padre): el giro se reparte entre el cuello (40 %) y la cabeza; ladeo: + hacia su derecha
function mirar(P, T, max = 1.1, ladeo = 0, extraPitch = 0) {
  const nk = hueso(P, 'neck01'), f = aCuerpo(P, T.clone().sub(nk)).normalize();
  const qs = P._q('neck01');
  const fl = f.clone().applyQuaternion(qs.clone().invert());
  let yaw = Math.atan2(fl.x, fl.z), pit = -Math.asin(cl(fl.y, -1, 1));
  yaw = cl(yaw, -max, max); pit = cl(pit + extraPitch, -0.7, 0.9);
  P.bone.neck01.quaternion.setFromEuler(new THREE.Euler(pit * 0.4, yaw * 0.4, ladeo * 0.5, 'YXZ'));
  P.bone.head.quaternion.setFromEuler(new THREE.Euler(pit * 0.6, yaw * 0.6, ladeo * 0.5, 'YXZ'));
}
// altura del tobillo sobre la suela
const tobillo = X => { const g = X.mesh.geometry.attributes.position.array; let y = 9; for (let i = 0; i < X.C.nv; i++) if (X.C.reg[i] === RG.foot) y = Math.min(y, g[i * 3 + 1]); return X.rest['foot.L'].h.y - y; };
// el vértice (de la malla vestida, en reposo) más cercano a p de una región
function vertice(X, p, regs) {
  const g = X.mesh.geometry.attributes.position.array; let best = -1, bd = 1e9;
  for (let i = 0; i < X.C.nv; i++) {
    if (regs && !regs.includes(X.C.reg[i])) continue;
    const d = (g[i * 3] - p.x) ** 2 + (g[i * 3 + 1] - p.y) ** 2 + (g[i * 3 + 2] - p.z) ** 2; if (d < bd) { bd = d; best = i; }
  }
  return best;
}
// perfil de la malla vestida en reposo: lo más adelantado (z) de una región cerca de (x, y) y la media anchura a la altura y
function frente(X, reg, x, y, r = 0.012) { const g = X.mesh.geometry.attributes.position.array; let z = -9; for (let i = 0; i < X.C.nv; i++) if (X.C.reg[i] === reg && Math.abs(g[i * 3] - x) < r && Math.abs(g[i * 3 + 1] - y) < r) z = Math.max(z, g[i * 3 + 2]); return z; }
function seccion(X, reg, y, r = 0.008) {
  const g = X.mesh.geometry.attributes.position.array; let xm = 0, zmin = 9, zmax = -9;
  for (let i = 0; i < X.C.nv; i++) if (X.C.reg[i] === reg && Math.abs(g[i * 3 + 1] - y) < r) { xm = Math.max(xm, Math.abs(g[i * 3])); zmin = Math.min(zmin, g[i * 3 + 2]); zmax = Math.max(zmax, g[i * 3 + 2]); }
  return { a: xm, z0: zmin, z1: zmax, cz: (zmin + zmax) / 2, b: (zmax - zmin) / 2 };
}

// ------------------------------------------------------------------ la barriga se hunde donde aprieta el puño (en la GPU)
// Uniforms en el espacio local de la malla (después del skinning): C (punto de contacto antes de apretar), N (hacia dentro),
// R (radio) y D (cuánto se hunde).
function hundir(mat, U) {
  const old = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (s, r) => {
    if (old) old(s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uDentC, uDentN; uniform float uDentR, uDentD;')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        if (uDentD > 0.0001) {
          vec3 dv = transformed - uDentC; float al = dot(dv, uDentN); float la = length(dv - uDentN * al);
          if (la < uDentR && al > -0.06 && al < 0.05) { float q = 1.0 - la / uDentR; q = q * q * (3.0 - 2.0 * q);
            transformed += uDentN * uDentD * q * (1.0 - smoothstep(0.02, 0.05, al)); }
        }`);
  };
  mat.customProgramCacheKey = () => key + 'dent';
}

// ------------------------------------------------------------------ la boca se abre (la mandíbula baja; dentro, oscuro)
function bocaAbierta(mat, U) {
  const old = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (s, r) => {
    if (old) old(s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aJaw; uniform float uJaw; uniform vec3 uJawP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (aJaw > 0.0 && uJaw > 0.0) { float an = uJaw * aJaw; vec3 d = transformed - uJawP; float c = cos(an), s2 = sin(an);
          transformed = uJawP + vec3(d.x, d.y * c - d.z * s2, d.y * s2 + d.z * c); }`);
  };
  mat.customProgramCacheKey = () => key + 'jaw';
}

// ------------------------------------------------------------------ el pelo de la mujer del kit, fuera de la cara
// En la malla 'mujer' la regla del kit (pelo si z < cz + 3,5 cm) pinta de pelo las sienes, el rabillo del ojo y los pómulos
// (manchas oscuras en la cara en los primeros planos). Aquí, sin tocar el kit: línea del pelo de una melena corta
// (frente a 6 cm de la coronilla, sienes en arco, patilla delante de la oreja) y lo que queda por debajo vuelve a ser piel,
// pegado a la cabeza (se le quita el grosor del pelo).
function peloFueraDeLaCara(P, colPelo, colPiel) {
  const C = P.C, I = P.info, nv = C.nv, geo = P.mesh.geometry, s = I.H / 1.65, top = I.top;
  const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, n = geo.attributes.position.count;
  const ms = P.mesh.material, kH = ms.findIndex(m => m.color && m.color.getHex() === colPelo), kS = ms.findIndex(m => m.color && m.color.getHex() === colPiel);
  if (kH < 0 || kS < 0) return 0;
  const bajo = z => (z >= 0.12 * s ? 0.062 : z >= 0.07 * s ? 0.062 + (0.12 * s - z) / (0.05 * s) * 0.038 : z >= 0.055 * s ? 0.1 + (0.07 * s - z) / (0.015 * s) * 0.06 : 0.16) * s;
  const esPelo = i => pos[i * 3 + 1] > top - bajo(pos[i * 3 + 2]);
  // triángulos por material (los grupos son tramos seguidos del índice)
  const idx = geo.index.array, L = ms.map(() => []);
  for (const g of geo.groups) for (let t = g.start; t < g.start + g.count; t++) L[g.materialIndex].push(idx[t]);
  const yMin = top - 0.22 * s, enCabeza = i => pos[i * 3 + 1] > yMin;
  // vértices de la cabeza que tocan pelo: el grosor de cada uno (los de corte, ≥ nv, el de sus dos vecinos más cercanos)
  const usa = new Set(); for (let t = 0; t < L[kH].length; t++) if (enCabeza(L[kH][t])) usa.add(L[kH][t]);
  const orig = [...usa].filter(i => i < nv), grosor = new Map();
  for (const i of orig) grosor.set(i, (pos[i * 3] - C.pos[i * 3]) * nor[i * 3] + (pos[i * 3 + 1] - C.pos[i * 3 + 1]) * nor[i * 3 + 1] + (pos[i * 3 + 2] - C.pos[i * 3 + 2]) * nor[i * 3 + 2]);
  for (const i of usa) if (i >= nv) {
    let a = [9, -1], b = [9, -1];
    for (const j of orig) { const dx = pos[i * 3] - pos[j * 3], dy = pos[i * 3 + 1] - pos[j * 3 + 1], dz = pos[i * 3 + 2] - pos[j * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < a[0]) { b = a; a = [d, j]; } else if (d < b[0]) b = [d, j]; }
    grosor.set(i, a[1] < 0 ? 0 : 0.5 * (grosor.get(a[1]) + (b[1] < 0 ? grosor.get(a[1]) : grosor.get(b[1]))));
  }
  // piel: los vértices por debajo de la línea del pelo bajan a la cabeza; los triángulos con los tres en la piel cambian de material
  const piel = new Set(); for (const i of usa) if (!esPelo(i)) piel.add(i);
  for (const i of piel) { const d = Math.max(0, grosor.get(i) || 0); for (let c = 0; c < 3; c++) pos[i * 3 + c] -= nor[i * 3 + c] * d; }
  const quedan = []; let movidos = 0;
  for (let t = 0; t < L[kH].length; t += 3) {
    const a = L[kH][t], b = L[kH][t + 1], c = L[kH][t + 2];
    if (piel.has(a) && piel.has(b) && piel.has(c)) { L[kS].push(a, b, c); movidos++; } else quedan.push(a, b, c);
  }
  L[kH] = quedan;
  const nuevo = []; geo.clearGroups(); let o = 0;
  L.forEach((T, m) => { for (const x of T) nuevo.push(x); geo.addGroup(o, T.length, m); o += T.length; });
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(nuevo), 1));
  geo.attributes.position.needsUpdate = true;
  return movidos;
}

// ------------------------------------------------------------------ el escote de la camiseta, sin dientes
// El kit corta la camiseta a una altura que salta 3,5 cm donde z pasa de 0,04 (escote delante, más alto detrás): a los lados
// del cuello quedan escalones blancos que parecen tela rota en los primeros planos. Aquí: (1) cerca de una línea de escote
// suave (baja de atrás a delante; en los hombros, siempre camiseta) la piel y la tela se ponen a la misma altura, y (2) el
// color se decide por píxel con esa línea (pintarEscote), así el borde es limpio aunque los triángulos sean de una u otra.
function escoteSuave(P, colCam, colPiel) {
  const C = P.C, nv = C.nv, geo = P.mesh.geometry, k = P.info.H / 1.79, yA = 1.49 * k;
  const pos = geo.attributes.position.array, nor = geo.attributes.normal.array;
  const ms = P.mesh.material, kC = ms.findIndex(m => m.color && m.color.getHex() === colCam), kS = ms.findIndex(m => m.color && m.color.getHex() === colPiel);
  if (kC < 0 || kS < 0) return null;
  const linea = (x, z) => yA - 0.035 * sm(0.0, 0.075, z) + 0.045 * sm(0.07, 0.11, Math.abs(x));
  const enZona = i => Math.abs(pos[i * 3]) < 0.24 && pos[i * 3 + 1] > yA - 0.08 && pos[i * 3 + 1] < yA + 0.06;
  const idx = geo.index.array, Z = new Set();
  for (const g of geo.groups) if (g.materialIndex === kC || g.materialIndex === kS) for (let t = g.start; t < g.start + g.count; t++) if (enZona(idx[t])) Z.add(idx[t]);
  // la piel desnuda de cada vértice: los del cuerpo, C.pos; los de corte (≥ nv, en una arista i–j del cuerpo), el mismo punto
  // de la arista en la piel desnuda (se busca la arista en la que están)
  const crudo = new Map();
  for (const i of Z) if (i < nv) crudo.set(i, [C.pos[i * 3], C.pos[i * 3 + 1], C.pos[i * 3 + 2]]);
  const cortes = [...Z].filter(i => i >= nv);
  if (cortes.length) {
    const ar = new Set(), ci = C.idx, cerca = j => Math.abs(C.pos[j * 3]) < 0.26 && C.pos[j * 3 + 1] > yA - 0.1 && C.pos[j * 3 + 1] < yA + 0.08;
    for (let t = 0; t < ci.length; t += 3) for (let e = 0; e < 3; e++) { const p = ci[t + e], q = ci[t + (e + 1) % 3]; if (cerca(p) && cerca(q)) ar.add(p < q ? p * 65536 + q : q * 65536 + p); }
    const AR = [...ar].map(k => [Math.floor(k / 65536), k % 65536]);
    for (const c of cortes) {
      let best = null, bd = 1e-6;
      for (const [p, q] of AR) {
        const ex = pos[q * 3] - pos[p * 3], ey = pos[q * 3 + 1] - pos[p * 3 + 1], ez = pos[q * 3 + 2] - pos[p * 3 + 2], L2 = ex * ex + ey * ey + ez * ez; if (L2 < 1e-10) continue;
        const cx = pos[c * 3] - pos[p * 3], cy = pos[c * 3 + 1] - pos[p * 3 + 1], cz = pos[c * 3 + 2] - pos[p * 3 + 2], t = (cx * ex + cy * ey + cz * ez) / L2;
        if (t < -0.01 || t > 1.01) continue;
        const rx = cx - ex * t, ry = cy - ey * t, rz = cz - ez * t, q2 = rx * rx + ry * ry + rz * rz;
        if (q2 < bd) { bd = q2; best = [p, q, t]; }
      }
      if (best) { const [p, q, t] = best; crudo.set(c, [0, 1, 2].map(k => C.pos[p * 3 + k] + (C.pos[q * 3 + k] - C.pos[p * 3 + k]) * t)); }
    }
  }
  let n = 0, sinArista = 0; const rest = new Float32Array(pos);         // ahí (piel desnuda) se mira la línea
  for (const i of Z) {
    let r = crudo.get(i); if (!r) { sinArista++; r = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; }
    const [rx, ry, rz] = r, di = (pos[i * 3] - rx) * nor[i * 3] + (pos[i * 3 + 1] - ry) * nor[i * 3 + 1] + (pos[i * 3 + 2] - rz) * nor[i * 3 + 2];
    rest[i * 3] = rx; rest[i * 3 + 1] = ry; rest[i * 3 + 2] = rz;
    const yl = linea(rx, rz), w = 1 - sm(0.02, 0.04, Math.abs(ry - yl)), meta = mix(ry > yl ? 0 : 0.007, 0.004, w);
    if (Math.abs(meta - di) < 1e-4) continue;
    for (let c = 0; c < 3; c++) pos[i * 3 + c] += nor[i * 3 + c] * (meta - di); n++;
  }
  geo.attributes.position.needsUpdate = true;
  geo.setAttribute('aRestE', new THREE.BufferAttribute(rest, 3));
  return { yA, kC, kS, n, sinArista, cortes: cortes.length, cCam: new THREE.Color(colCam), cPiel: new THREE.Color(colPiel) };
}
function pintarEscote(mat, E, camiseta) {
  const old = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  const U = { uEscCol: { value: camiseta ? E.cPiel : E.cCam }, uEscYA: { value: E.yA } };
  mat.userData.escU = U;
  mat.onBeforeCompile = (s, r) => {
    if (old) old(s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRestE; varying vec3 vRestE;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRestE = aRestE;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRestE; uniform vec3 uEscCol; uniform float uEscYA;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float kpE = 0.0;
        if (abs(vRestE.x) < 0.24 && vRestE.y > uEscYA - 0.08 && vRestE.y < uEscYA + 0.06) {
          float yl = uEscYA - 0.035 * smoothstep(0.0, 0.075, vRestE.z) + 0.045 * smoothstep(0.07, 0.11, abs(vRestE.x));
          float kp = smoothstep(yl - 0.0015, yl + 0.0015, vRestE.y);
          kpE = ${camiseta ? 'kp' : '1.0 - kp'};
          diffuseColor.rgb = mix(diffuseColor.rgb, uEscCol, kpE);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, ${camiseta ? '0.62' : '0.95'}, kpE);`)
      .replace('#include <emissivemap_fragment>', `${camiseta ? 'normal = normalize(mix(normal, nonPerturbedNormal, kpE));' : ''}
        #include <emissivemap_fragment>`);
  };
  mat.customProgramCacheKey = () => key + (camiseta ? 'escC' : 'escP');
}

// ================================================================== makeHeimlich
export function makeHeimlich(R, padre, o = {}) {
  // ---- la persona que se atraganta: camiseta clara de manga corta (que se vean el puño oscuro y la «J»), vaqueros
  const P = R.curioso({ cuerpo: 'mujer', seed: o.seed ?? 4, manga: 'corta', abrigo: false, pelo_largo: false, movil: false,
    arriba: o.camiseta ?? 0xcdd6e0, abajo: o.vaqueros ?? 0x33445c, zapatos: 0xe8e8e4, piel: o.piel ?? 0xc8987a, pelo: o.pelo ?? 0x2a1b12 });
  P._peloMovido = peloFueraDeLaCara(P, o.pelo ?? 0x2a1b12, o.piel ?? 0xc8987a);
  P._escote = escoteSuave(P, o.camiseta ?? 0xcdd6e0, o.piel ?? 0xc8987a);
  // ---- el bombero: traje de intervención, casco con la visera subida y sin verdugo (se le ve la cara)
  const F = R.bombero({ traje: o.traje ?? 'marino', cuerpo: o.cuerpo ?? 'hombre', visera: false });
  { const c = F.G.getObjectByName('casco'); if (c) c.position.y += CASCO_DY; }     // el borde, por encima de las cejas (se le ven los ojos)
  if (Array.isArray(F.mesh.material)) {
    const ms = F.mesh.material, piel = ms.find(x => x.color && x.color.getHex() === 0xb98068);
    if (piel) F.mesh.material = ms.map(x => (x.color && x.color.getHex() === 0x2b2c30 ? piel : x));
  }
  for (const X of [P, F]) { padre.add(X.G); X.mesh.frustumCulled = false; X._ejes = ejesReposo(X); }
  for (const X of [P, F]) {     // centro de las caderas en el marco del cuerpo (huesos en reposo)
    X.reset(); X.G.position.set(0, 0, 0); X.G.quaternion.identity(); X.G.updateMatrixWorld(true);
    X._cadera = ptCuerpo(X, hueso(X, 'upperleg01.L')).add(ptCuerpo(X, hueso(X, 'upperleg01.R'))).multiplyScalar(0.5);
    X._tob = tobillo(X);
  }

  // ---- medidas de la víctima (malla vestida en reposo, marco del cuerpo)
  const M = {};
  {
    const nav = 0.99 * P.info.H / 1.65;                           // el ombligo (perfil de MakeHuman, 1,65 m: y ≈ 0,99)
    M.yOmb = nav; M.zOmb = frente(P, RG.torso, 0, nav);
    M.yPuno = nav + 0.045;                                         // el puño, JUSTO encima del ombligo
    M.cin = seccion(P, RG.torso, M.yPuno);                         // la cintura a la altura del puño (elipse)
    M.zPuno = frente(P, RG.torso, 0, M.yPuno);
    M.yEst = nav + 0.2;                                            // el final del esternón (apéndice xifoides), aprox.
    M.zEst = frente(P, RG.torso, 0, M.yEst);
    M.cuello = seccion(P, RG.neck, 1.432 * P.info.H / 1.65);
    M.yCuello = 1.432 * P.info.H / 1.65;
    // la boca (perfil: barbilla 1,44 · labios 1,475–1,49 · punta de la nariz 1,51 para 1,65 m)
    M.yBoca = 1.478 * P.info.H / 1.65; M.zBoca = frente(P, RG.head, 0, M.yBoca, 0.006);
    M.iOmb = vertice(P, V(0, M.yOmb, M.zOmb), [RG.torso]);
    M.iPuno = vertice(P, V(0, M.yPuno, M.zPuno), [RG.torso]);
    M.iEst = vertice(P, V(0, M.yEst, M.zEst), [RG.torso]);
    M.iBoca = vertice(P, V(0, M.yBoca, M.zBoca), [RG.head]);
    M.iCinL = vertice(P, V(M.cin.a, M.yPuno, M.cin.cz), [RG.torso]); M.iCinR = vertice(P, V(-M.cin.a, M.yPuno, M.cin.cz), [RG.torso]);
    M.iEspalda = vertice(P, V(0, M.yPuno + 0.2, -0.06), [RG.torso]);
    M.yPecho = 1.2 * P.info.H / 1.65; M.zPecho = frente(P, RG.torso, 0.02, M.yPecho + 0.03); M.zPecho0 = frente(P, RG.torso, 0, M.yPecho);
  }
  // ---- la barriga que se hunde (camiseta) y la boca que se abre (piel de la cara)
  const UD = { uDentC: { value: V() }, uDentN: { value: V(0, 0, -1) }, uDentR: { value: 0.075 }, uDentD: { value: 0 } };
  const UJ = { uJaw: { value: 0 }, uJawP: { value: V(0, 1.515 * P.info.H / 1.65, 0.035) } };
  {
    const ms = Array.isArray(P.mesh.material) ? P.mesh.material : [P.mesh.material];
    const geo = P.mesh.geometry, grupos = geo.groups;
    const matDe = i => { for (const g of grupos) if (i >= g.start && i < g.start + g.count) return g.materialIndex; return 0; };
    // la camiseta: el material del vértice del ombligo
    const idx = geo.index.array; let kT = -1, kP = -1;
    for (let t = 0; t < idx.length; t += 3) { if (kT < 0 && (idx[t] === M.iOmb || idx[t + 1] === M.iOmb || idx[t + 2] === M.iOmb)) kT = matDe(t); if (kP < 0 && (idx[t] === M.iBoca || idx[t + 1] === M.iBoca || idx[t + 2] === M.iBoca)) kP = matDe(t); }
    if (kT >= 0) { ms[kT] = ms[kT].clone(); hundir(ms[kT], UD); }
    // la mandíbula: lo que está por debajo de la línea de los labios, por delante de la oreja (peso suave en el borde)
    const pos = geo.attributes.position.array, n = geo.attributes.position.count, aJaw = new Float32Array(n);
    const yL = M.yBoca - 0.002, zO = 0.01;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      if (y > yL + 0.004 || y < yL - 0.09 || z < zO || Math.abs(x) > 0.075) continue;
      const reg = i < P.C.nv ? P.C.reg[i] : -1; if (reg !== RG.head && reg !== -1) continue;
      aJaw[i] = sm(yL + 0.004, yL - 0.004, y) * sm(zO, zO + 0.05, z) * (1 - sm(0.05, 0.075, Math.abs(x)));
    }
    geo.setAttribute('aJaw', new THREE.BufferAttribute(aJaw, 1));
    if (kP >= 0) { ms[kP] = ms[kP].clone(); bocaAbierta(ms[kP], UJ); }
    if (P._escote) { const E = P._escote; if (E.kC !== kT) ms[E.kC] = ms[E.kC].clone(); if (E.kS !== kP) ms[E.kS] = ms[E.kS].clone(); pintarEscote(ms[E.kC], E, true); pintarEscote(ms[E.kS], E, false); }
    P.mesh.material = ms;
    // dentro de la boca: oscuro (que no se vea el cielo por el hueco)
    const boca = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 12), new THREE.MeshStandardMaterial({ color: 0x3a1414, roughness: 0.7 }));
    boca.scale.set(1.05, 0.62, 0.9); boca.position.set(0, M.yBoca - 0.008, M.zBoca - 0.034);
    P.pegar(boca, 'head', boca.position.clone().sub(P.rest.head.h));
  }

  // ================================================================ LA VÍCTIMA
  // estado.v = { x, y, z (desplazamiento de la cadera), lean (rad, hacia delante), ahogo (0..1 manos al cuello), lucha (fase),
  //   alivio (0..1: se endereza y se lleva una mano al pecho), cab: [cabeceo, giro, ladeo], boca (0..1) }
  const HV = V(0, P._cadera.y - 0.012, 0.0);
  const PIE_V = { L: V(0.105, P._tob, 0.035), R: V(-0.1, P._tob, -0.015) };
  const estV = {};
  function poseVictima(v) {
    P.reset();
    const lean = v.lean ?? 0.12;
    const H = HV.clone().add(V(v.x ?? 0, v.y ?? 0, v.z ?? 0));
    marco(P, H, 0, lean * 0.35);
    P.girar('spine05', lean * 0.25, 0, 0); P.girar('spine03', lean * 0.25 + (v.encoge ?? 0) * 0.05, 0, 0); P.girar('spine01', lean * 0.2, 0, 0);
    // hombros: un poco encogidos al ahogarse
    const enc = 0.12 * (v.ahogo ?? 0) * (1 + 0.25 * Math.sin((v.lucha ?? 0) * 2 * Math.PI));
    P.girar('clavicle.L', 0, 0, enc); P.girar('clavicle.R', 0, 0, -enc);
    // piernas: los pies plantados, las rodillas un poco dobladas
    const kn = UP.clone().add(V(0, 0, 0.35));
    estV.rodL = dosTramos(P, 'L', PIE_V.L, kn.clone().add(V(0.15, 0, 0)), false);
    estV.rodR = dosTramos(P, 'R', PIE_V.R, kn.clone().add(V(-0.15, 0, 0)), false);
    for (const [s, sg] of [['L', 1], ['R', -1]]) orientar(P, [`foot.${s}`], aCuerpo(P, V(sg * 0.12, -0.42, 0.9)), aCuerpo(P, V(1, 0, 0)));
    // cabeza
    const cab = v.cab || [0.2, 0, 0];
    P.girar('neck01', cab[0] * 0.4, cab[1] * 0.4, cab[2] * 0.4); P.girar('head', cab[0] * 0.6, cab[1] * 0.6, cab[2] * 0.6);
    P.G.updateMatrixWorld(true);
    // brazos: las manos al cuello (ahogo), y con el alivio, la derecha baja y la izquierda al pecho
    const q = P.G.quaternion, bx = V(1, 0, 0).applyQuaternion(q), by = V(0, 1, 0).applyQuaternion(q), bz = V(0, 0, 1).applyQuaternion(q);
    const ah = v.ahogo ?? 1, al = v.alivio ?? 0, lu = (v.lucha ?? 0) * 2 * Math.PI;
    const cu = M.cuello;
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      // en el cuello: la palma en el lado (≈ 65° desde delante), los dedos hacia atrás y arriba, el pulgar delante
      const ang = 1.1, cR = V(sg * Math.sin(ang) * (cu.a + 0.006), M.yCuello - 0.012, cu.cz + Math.cos(ang) * (cu.b + 0.006));
      const nR = V(sg * Math.sin(ang) / cu.a, 0, Math.cos(ang) / cu.b).normalize();                 // hacia fuera
      const tR = V(sg * Math.cos(ang) * cu.a, 0, -Math.sin(ang) * cu.b).normalize();             // tangente hacia atrás
      const C = puntoHueso(P, 'neck02', cR.clone().addScaledVector(nR, 0.012));
      const qn = giroHueso(P, 'neck02').premultiply(q);
      const dirC = tR.clone().add(V(0, 0.55, 0)).normalize().applyQuaternion(qn), palC = nR.clone().negate().applyQuaternion(qn);
      // temblor de la lucha (las manos aprietan y aflojan)
      C.addScaledVector(by, 0.006 * Math.sin(lu + (sg > 0 ? 0 : 1.3)) * ah);
      const Wc = munecaPara(C, dirC, palC, 0.066, 0.018);
      // relajado: colgando delante del muslo; alivio: la izquierda en el pecho, la derecha baja
      const cuelga = hueso(P, `upperarm01.${s}`).addScaledVector(bx, sg * 0.05).addScaledVector(by, -0.5).addScaledVector(bz, 0.1);
      const pecho = puntoHueso(P, 'spine01', V(sg * 0.02, M.yPecho + 0.03, M.zPecho + 0.03));
      const dirP = bx.clone().multiplyScalar(-sg).addScaledVector(by, 0.25), palP = bz.clone().negate();
      const Wp = munecaPara(pecho, dirP, palP, 0.066, 0.02);
      const wAl = s === 'L' ? Wp : cuelga;
      let W = Wc.clone().lerp(wAl, al);
      // codos: hacia delante, abajo y algo fuera
      const codo = bx.clone().multiplyScalar(sg * 0.55).addScaledVector(by, -0.75).addScaledVector(bz, 0.45);
      estV['codo' + s] = dosTramos(P, s, W, codo, true);
      const dirF = s === 'L' ? dirC.clone().lerp(dirP, al) : dirC.clone().lerp(by.clone().negate().addScaledVector(bz, 0.2), al);
      const palF = s === 'L' ? palC.clone().lerp(palP, al) : palC.clone().lerp(bx.clone().multiplyScalar(sg), al);
      mano(P, s, dirF, palF, mix(0.55, 0.3, al) + 0.08 * Math.sin(lu * 1.0 + sg) * ah);
    }
    P.G.updateMatrixWorld(true);
    UJ.uJaw.value = (v.boca ?? 0) * 0.26;
    Object.assign(estV, { q, bx, by, bz });
  }

  // ================================================================ EL BOMBERO
  // estado.b = { cadera: V (mundo), yaw, cab (cabeceo), s5, s3, s1, pieL, pieR (tobillos, mundo), ladeo,
  //   listo (0..1 el puño derecho enseñado), abrazo (0..1 rodea la cintura), puno (0..1 puño al ombligo), agarra (0..1 la otra
  //   mano lo agarra), j (0..1 recorrido de la «J»), amp (tamaño de la J), suelta (0..1), mira: V (mundo) o null }
  const estB = {};
  // la cintura de la víctima (marco de la camiseta) → posición de una mano en la elipse (ángulo φ desde delante, margen)
  function enCintura(s, phi, margen, dy = 0) {
    const sg = s === 'L' ? 1 : -1, c = M.cin;
    const p = V(sg * Math.sin(phi) * (c.a + margen), M.yPuno + dy, c.cz + Math.cos(phi) * (c.b + margen));
    const n = V(sg * Math.sin(phi) / (c.a + margen), 0, Math.cos(phi) / (c.b + margen)).normalize();
    const tg = V(-sg * Math.cos(phi) * (c.a + margen), 0, Math.sin(phi) * (c.b + margen)).normalize();   // hacia delante (φ baja)
    return { p, n, tg };
  }
  // del marco de reposo de la víctima (a la altura del puño, llevado por spine03) al mundo
  const enV = p => puntoHueso(P, 'spine03', p);
  const dirV = d => d.clone().applyQuaternion(giroHueso(P, 'spine03').premultiply(P.G.quaternion));
  const vtxP = i => { P.mesh.updateMatrixWorld(true); const p = P.mesh.getVertexPosition(i, V()); return P.mesh.localToWorld(p); };
  function poseBombero(b) {
    F.reset();
    marco(F, b.cadera, b.yaw ?? 0, b.cab ?? 0.1, b.alabeo ?? 0);
    F.girar('spine05', b.s5 ?? 0.1, 0, 0); F.girar('spine03', b.s3 ?? 0.06, 0, 0); F.girar('spine01', b.s1 ?? 0.04, 0, 0);
    // hombros adelantados al abrazar (escápulas abiertas)
    const prot = 0.28 * (b.abrazo ?? 0) * (1 - (b.suelta ?? 0));
    F.girar('clavicle.L', 0, -prot, -0.08 * prot); F.girar('clavicle.R', 0, prot, 0.08 * prot);
    F.G.updateMatrixWorld(true);
    const q = F.G.quaternion, fx = V(1, 0, 0).applyQuaternion(q), fy = V(0, 1, 0).applyQuaternion(q), fz = V(0, 0, 1).applyQuaternion(q);
    // piernas
    estB.rodL = dosTramos(F, 'L', b.pieL, UP.clone().addScaledVector(fz, 0.45).addScaledVector(fx, 0.18), false);
    estB.rodR = dosTramos(F, 'R', b.pieR, UP.clone().addScaledVector(fz, 0.45).addScaledVector(fx, -0.18), false);
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const yawP = (b['yawPie' + s] ?? 0) + (b.yaw ?? 0), fd = V(Math.sin(yawP) + sg * 0.1, -0.42, Math.cos(yawP)).normalize();
      orientar(F, [`foot.${s}`], aCuerpo(F, fd), aCuerpo(F, V(Math.cos(yawP), 0, -Math.sin(yawP))));
    }
    // ---------------- brazos y manos
    const ab = b.abrazo ?? 0, pu = b.puno ?? 0, ag = b.agarra ?? 0, su = b.suelta ?? 0, li = b.listo ?? 0;
    // la J: hacia dentro (−z de la víctima) y luego hacia arriba
    const j = b.j ?? 0, amp = b.amp ?? 1;
    const jIn = 0.032 * amp * sm(0, 0.45, j), jUp = 0.055 * amp * sm(0.3, 1, j);
    estB.jIn = jIn; estB.jUp = jUp;
    const T = {};
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      // 1) colgando / listo (el puño derecho delante del pecho, enseñándolo)
      const hom = hueso(F, `upperarm01.${s}`);
      const cuelga = hom.clone().addScaledVector(fx, sg * 0.07).addScaledVector(fy, -0.52).addScaledVector(fz, 0.08);
      let W = cuelga, dir = fy.clone().negate().addScaledVector(fz, 0.15), pal = fx.clone().multiplyScalar(-sg), cierre = 0.35;
      if (s === 'R' && li > 0) {
        const puñoArriba = hom.clone().addScaledVector(fx, 0.1).addScaledVector(fy, -0.25).addScaledVector(fz, 0.34);
        W = W.clone().lerp(puñoArriba, li); dir = dir.clone().lerp(fz.clone().addScaledVector(fy, 0.6).addScaledVector(fx, 0.25), li);
        pal = pal.clone().lerp(fx.clone().addScaledVector(fz, -0.3), li); cierre = mix(cierre, 1, li);
      }
      // 2) el abrazo: de detrás de su costado (φ 2,5, lejos) a delante (φ 0,95, pegado a la camiseta), a la altura del ombligo
      if (ab > 0) {
        const ph = mix(2.45, 0.95, sm(0, 1, ab)), mg = mix(0.2, 0.028, sm(0.15, 1, ab));
        const E = enCintura(s, ph, mg, -0.015);
        const C = enV(E.p), nIn = dirV(E.n).negate(), tg = dirV(E.tg);
        const Wa = munecaPara(C, tg, nIn, 0.066, 0.022);
        const k = sm(0, 0.35, ab);
        W = W.clone().lerp(Wa, k); dir = dir.clone().lerp(tg, k); pal = pal.clone().lerp(nIn, k);
        cierre = mix(cierre, s === 'R' ? cierre : 0.3, k);
      }
      T[s] = { W, dir, pal, cierre };
    }
    // 3) el puño (derecha) va al centro, justo encima del ombligo, con el lado del pulgar contra la barriga.
    //    El sitio final se mide en el propio ombligo (vértice) para que no se despegue cuando ella se inclina.
    const omb = padre.worldToLocal(vtxP(M.iOmb)), fwdV = dirV(V(0, 0, 1)), upV = dirV(V(0, 1, 0)), izV = dirV(V(1, 0, 0));
    const Cf = omb.clone().addScaledVector(fwdV, b.mgP ?? 0.045).addScaledVector(upV, b.dyP ?? 0.045).addScaledVector(izV, b.dxP ?? 0);
    estB.Cf = Cf;
    if (pu > 0) {
      const ph = mix(0.95, 0.15, sm(0.25, 1, pu));
      const E = enCintura('R', ph, mix(0.028, b.mgP ?? 0.045, sm(0.25, 1, pu)), mix(-0.015, 0, pu));
      const nIn = dirV(E.n).negate(), tg = dirV(E.tg);
      const C = enV(E.p).lerp(Cf, sm(0.45, 1, pu));
      // al final: dedos (cerrados) hacia su izquierda, puño cerrado (convención de la palma de esta mano: ver CFG.palP)
      const dF = dirV(b.dirP ? V(...b.dirP) : V(1, -0.05, 0.3)), pF = dirV(b.palP ? V(...b.palP) : V(0, 1, 0.05));
      const kO = sm(0.5, 1, pu);
      const dirF = tg.clone().lerp(dF, kO).normalize(), palF = nIn.clone().lerp(pF, kO).normalize();
      const Wp = munecaPara(C, dirF, palF, 0.064, 0);
      const k3 = sm(0, 0.3, pu);
      T.R.W = T.R.W.clone().lerp(Wp, k3); T.R.dir = T.R.dir.clone().lerp(dirF, k3); T.R.pal = T.R.pal.clone().lerp(palF, k3);
      T.R.cierre = mix(T.R.cierre, 1, sm(0, 0.45, pu));
    }
    // 4) la otra mano lo agarra (la palma por delante del puño, los dedos hacia su derecha)
    if (ag > 0) {
      const ph = mix(0.95, 0.2, sm(0, 1, ag));
      const E = enCintura('L', ph, mix(0.028, 0.09, sm(0, 1, ag)), mix(-0.015, 0, ag));
      const tg = dirV(E.tg), nIn = dirV(E.n).negate();
      const CA = Cf.clone().addScaledVector(fwdV, b.mgA ?? 0.045).addScaledVector(upV, b.dyA ?? 0).addScaledVector(izV, b.dxA ?? 0.02);
      const C = enV(E.p).lerp(CA, sm(0.35, 1, ag));
      const dG = dirV(b.dirA ? V(...b.dirA) : V(-1, -0.35, 0.05)), pG = dirV(b.palA ? V(...b.palA) : V(0, -0.15, -1));
      const k = sm(0, 1, ag), dirG = tg.clone().lerp(dG, k).normalize(), palG = nIn.clone().lerp(pG, k).normalize();
      const Wg = munecaPara(C, dirG, palG, 0.064, 0);
      const k4 = sm(0, 0.4, ag);
      T.L.W = T.L.W.clone().lerp(Wg, k4); T.L.dir = T.L.dir.clone().lerp(dirG, k4); T.L.pal = T.L.pal.clone().lerp(palG, k4);
      T.L.cierre = mix(T.L.cierre, 0.72, k);
    }
    // 5) la J (las dos manos juntas) y 6) suelta: vuelve a colgar
    const dJ = dirV(V(0, 0, -1)).multiplyScalar(jIn).add(dirV(V(0, 1, 0)).multiplyScalar(jUp));
    for (const s of ['L', 'R']) {
      const t = T[s]; t.W.add(dJ);
      if (su > 0) {
        const sg = s === 'L' ? 1 : -1, hom = hueso(F, `upperarm01.${s}`);
        // al final, las manos a los lados de su cintura, por fuera (la sujeta por si se cae): colgando atravesarían su cadera,
        // porque él sigue pegado detrás de ella
        const cuelga = enV(enCintura(s, 1.85, 0.15, -0.06).p);
        const k1 = sm(0, 0.5, su), k2 = sm(0.5, 1, su);
        // se aparta de la barriga y rodea la cintura por fuera (no la atraviesa) antes de bajar el brazo
        const fuera = enV(enCintura(s, mix(0.15, 1.7, k1), mix(0.09, 0.14, k1), -0.03).p);
        t.W = t.W.clone().lerp(fuera, sm(0, 0.15, su)).lerp(cuelga, k2);
        t.dir = t.dir.clone().lerp(fy.clone().negate().addScaledVector(fz, 0.15), k2); t.pal = t.pal.clone().lerp(fx.clone().multiplyScalar(-sg), k2);
        t.cierre = mix(t.cierre, 0.35, k2);
      }
    }
    // codos: hacia fuera, un poco atrás y abajo
    const cL = b.codoL || [0.85, -0.35, -0.35], cR = b.codoR || [-0.85, -0.35, -0.35];
    const codoL = fx.clone().multiplyScalar(cL[0]).addScaledVector(fy, cL[1]).addScaledVector(fz, cL[2]);
    const codoR = fx.clone().multiplyScalar(cR[0]).addScaledVector(fy, cR[1]).addScaledVector(fz, cR[2]);
    estB.codoL = dosTramos(F, 'L', T.L.W, codoL, true); estB.codoR = dosTramos(F, 'R', T.R.W, codoR, true);
    mano(F, 'L', T.L.dir, T.L.pal, T.L.cierre); mano(F, 'R', T.R.dir, T.R.pal, T.R.cierre);
    // la cabeza: mira al puño (o a donde se le diga), asomada por encima del hombro derecho de ella
    const mira = b.mira || enV(V(0, M.yPuno, M.zPuno + 0.04));
    mirar(F, mira, 1.1, b.ladeo ?? 0, b.extraPitch ?? 0);
    F.G.updateMatrixWorld(true);
    estB.T = T;
  }

  // ================================================================ set(estado)
  function set(e) {
    padre.updateWorldMatrix(true, false);
    poseVictima(e.v || {});
    poseBombero(e.b);
    // la barriga: cuánto se mete el puño (en el marco de la malla de la víctima)
    const pen = Math.max(0, estB.jIn - 0.004) + (e.b.aprieta ?? 0) * 0.004;
    if (pen > 0.0005) {
      P.mesh.updateMatrixWorld(true);
      const cW = enV(V(0, M.yPuno + estB.jUp * 0.6, M.zPuno)), nW = dirV(V(0, 0.25, -1)).normalize();
      UD.uDentC.value.copy(P.mesh.worldToLocal(padre.localToWorld(cW.clone())));
      const m3 = new THREE.Matrix3().setFromMatrix4(P.mesh.matrixWorld).invert();
      UD.uDentN.value.copy(padre.localToWorld(nW.clone()).sub(padre.localToWorld(V()))).applyMatrix3(m3).normalize();
      UD.uDentD.value = pen;
    } else UD.uDentD.value = 0;
  }
  // ---- puntos del MUNDO (tras set)
  const kV = P.info.H / 1.65;
  const dJ = () => dirV(V(0, 0, -1)).multiplyScalar(estB.jIn || 0).add(dirV(V(0, 1, 0)).multiplyScalar(estB.jUp || 0));
  const dirH = (n, d) => padre.localToWorld(d.clone().applyQuaternion(giroHueso(P, n).premultiply(P.G.quaternion))).sub(padre.localToWorld(V())).normalize();
  const vtx = (X, i) => { X.mesh.updateMatrixWorld(true); const p = X.mesh.getVertexPosition(i, V()); return X.mesh.localToWorld(p); };
  function puntos() {
    const W = p => padre.localToWorld(p.clone());
    const palma = s => { const r = F.rest; return W(puntoHueso(F, `wrist.${s}`, r[`wrist.${s}`].h.clone().lerp(r[`finger3-1.${s}`].h, 0.55))); };
    const pR = palma('R'), pL = palma('L');
    return {
      ombligo: vtx(P, M.iOmb), sobreOmbligo: vtx(P, M.iPuno), esternon: vtx(P, M.iEst), boca: vtx(P, M.iBoca),
      cinturaL: vtx(P, M.iCinL), cinturaR: vtx(P, M.iCinR), espalda: vtx(P, M.iEspalda),
      puno: pR, manoL: pL, munecaR: W(hueso(F, 'wrist.R')), munecaL: W(hueso(F, 'wrist.L')),
      cuello: W(puntoHueso(P, 'neck02', V(0, M.yCuello, M.cuello.z1))), cabezaV: W(hueso(P, 'head')), cabezaB: W(hueso(F, 'head')),
      pechoV: W(puntoHueso(P, 'spine01', V(0, M.yPecho, M.zPecho0))),
      caderaV: W(hueso(P, 'upperleg01.L').add(hueso(P, 'upperleg01.R')).multiplyScalar(0.5)),
      hombroB: W(hueso(F, 'upperarm01.R').add(hueso(F, 'upperarm01.L')).multiplyScalar(0.5)),
      adelante: dirV(V(0, 0, 1)), arriba: dirV(V(0, 1, 0)), izquierda: dirV(V(1, 0, 0)),
      // el puño sin el recorrido de la J (para dibujar la «J» desde donde empieza)
      punoBase: pR.clone().sub(padre.localToWorld(dJ()).sub(padre.localToWorld(V()))),
      // el esquema por dentro (pulmones, tráquea, boca), en el marco del pecho
      pulmon: W(puntoHueso(P, 'spine01', V(0, 1.245 * kV, 0.03))), traq0: W(puntoHueso(P, 'spine01', V(0, 1.345 * kV, 0.035))),
      traq1: W(puntoHueso(P, 'neck02', V(0, 1.43 * kV, 0.03))), bocaIn: W(puntoHueso(P, 'head', V(0, M.yBoca, M.zBoca - 0.012))),
      arribaP: dirH('spine01', V(0, 1, 0)), izquierdaP: dirH('spine01', V(1, 0, 0)), adelanteC: dirH('head', V(0, 0, 1)),
      cascoC: W(puntoHueso(F, 'head', V(0, F.info.top - 0.095 + CASCO_DY, F.info.cz - 0.012))),
      cara: W(puntoHueso(P, 'head', V(0, M.yBoca + 0.055, M.zBoca - 0.03))),
    };
  }
  // la elipse de la cintura (a la altura del puño + dy, con margen) en el mundo: para dibujar «RODEA LA CINTURA»
  function anillo(dy = 0, margen = 0.04, n = 48) {
    const L = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = M.cin;
      L.push(padre.localToWorld(enV(V(Math.sin(a) * (c.a + margen), M.yPuno + dy, c.cz + Math.cos(a) * (c.b + margen))))); }
    return L;
  }
  // ---- pruebas: piel en la CPU de las dos mallas y lo que se mete una en otra
  function skinAll(X) {
    X.mesh.updateMatrixWorld(true); const n = X.C.nv, out = new Float32Array(n * 3), p = V();
    for (let i = 0; i < n; i++) { X.mesh.getVertexPosition(i, p); X.mesh.localToWorld(p); out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z; }
    return out;
  }
  function choques() {
    const a = skinAll(P), b = skinAll(F), RGp = P.C.reg, RGf = F.C.reg;
    // eje del tronco de la víctima (para la normal aproximada): de la cadera al cuello
    const c0 = padre.localToWorld(hueso(P, 'spine04')), c1 = padre.localToWorld(hueso(P, 'neck01'));
    const eje = c1.clone().sub(c0), L2 = eje.lengthSq();
    const sobreEje = p => { const k = cl(p.clone().sub(c0).dot(eje) / L2); return c0.clone().addScaledVector(eje, k); };
    const res = { brazosEnTronco: 0, brL: 0, brR: 0, manosR: -1, manos: 0, pechoEnEspalda: 0, manosV_cuello: 0, casco: 0, dondeBrazos: null };
    const g0 = F.mesh.geometry.attributes.position.array;
    const tor = []; for (let i = 0; i < P.C.nv; i += 2) if (RGp[i] === RG.torso) tor.push(i);
    const pa = V(), pb = V();
    const test = (lista, key) => {
      for (const i of lista) {
        pb.set(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]);
        let best = -1, bd = 0.05 * 0.05;
        for (const k of tor) { const dx = a[k * 3] - pb.x, dy = a[k * 3 + 1] - pb.y, dz = a[k * 3 + 2] - pb.z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = k; } }
        if (best < 0) continue;
        pa.set(a[best * 3], a[best * 3 + 1], a[best * 3 + 2]);
        const n = pa.clone().sub(sobreEje(pa)).normalize(), pen = -pb.clone().sub(pa).dot(n);
        if (key === 'manos' && g0[i * 3] < 0 && pen > res.manosR) res.manosR = pen;
        if (key === 'brazosEnTronco') { const k2 = g0[i * 3] > 0 ? 'brL' : 'brR'; if (pen > res[k2]) res[k2] = pen; }
        if (pen > res[key]) { res[key] = pen; if (key === 'brazosEnTronco') res.dondeBrazos = [F.C.reg[i], pb.x.toFixed(3), pb.y.toFixed(3), pb.z.toFixed(3)]; }
      }
    };
    const brazos = [], pecho = [], manos = [];
    for (let i = 0; i < F.C.nv; i += 2) { const r = RGf[i]; if (r === RG.uarm || r === RG.farm) brazos.push(i); else if (r === RG.hand) manos.push(i); else if (r === RG.torso) pecho.push(i); }
    test(brazos, 'brazosEnTronco'); test(pecho, 'pechoEnEspalda'); test(manos, 'manos');
    // los brazos de ella frente a los de él (distancia mínima entre las dos ropas; < 0 no se puede medir así: ≈ 0 es que se tocan)
    { const bv = []; for (let i = 0; i < P.C.nv; i += 3) { const r = RGp[i]; if (r === RG.uarm || r === RG.farm || r === RG.hand) bv.push(i); }
      let dmin = 9, donde = null;
      for (const i of [...brazos, ...manos]) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2];
        for (const k of bv) { const d = (a[k * 3] - x) ** 2 + (a[k * 3 + 1] - y) ** 2 + (a[k * 3 + 2] - z) ** 2; if (d < dmin) { dmin = d; donde = [RGf[i], RGp[k], x.toFixed(3), y.toFixed(3), z.toFixed(3)]; } } }
      res.brazosEntre = Math.sqrt(dmin); res.dondeEntre = donde; }
    // la cara de él frente a la cabeza de ella
    { let dmin = 9; for (let i = 0; i < F.C.nv; i += 3) if (RGf[i] === RG.head) for (let k = 0; k < P.C.nv; k += 3) if (RGp[k] === RG.head) { const d = (a[k * 3] - b[i * 3]) ** 2 + (a[k * 3 + 1] - b[i * 3 + 1]) ** 2 + (a[k * 3 + 2] - b[i * 3 + 2]) ** 2; if (d < dmin) dmin = d; }
      res.cabezas = Math.sqrt(dmin); }
    // manos de la víctima en su cuello
    const cue = []; for (let i = 0; i < P.C.nv; i++) if (RGp[i] === RG.neck) cue.push(i);
    const cx = padre.localToWorld(hueso(P, 'neck02'));
    for (let i = 0; i < P.C.nv; i += 2) {
      if (RGp[i] !== RG.hand) continue; pb.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
      let best = -1, bd = 0.04 * 0.04;
      for (const k of cue) { const dx = a[k * 3] - pb.x, dy = a[k * 3 + 1] - pb.y, dz = a[k * 3 + 2] - pb.z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = k; } }
      if (best < 0) continue; pa.set(a[best * 3], a[best * 3 + 1], a[best * 3 + 2]);
      const n = pa.clone().sub(cx).setY(0).normalize(), pen = -pb.clone().sub(pa).dot(n); if (pen > res.manosV_cuello) res.manosV_cuello = pen;
    }
    // el casco (esfera ≈ 0,16 m) frente a la cabeza de ella
    const casco = padre.localToWorld(puntoHueso(F, 'head', V(0, F.info.top - 0.095 + CASCO_DY, F.info.cz - 0.012)));
    let dmin = 9; for (let i = 0; i < P.C.nv; i += 3) if (RGp[i] === RG.head) { pa.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); dmin = Math.min(dmin, pa.distanceTo(casco)); }
    res.casco = 0.165 - dmin;
    res.alcance = F._alcance;
    return res;
  }
  set({ v: {}, b: { cadera: V(0.3, F._cadera.y, -0.6), pieL: V(0.42, F._tob, -0.55), pieR: V(0.2, F._tob, -0.65) } });
  return { victima: P, bombero: F, set, puntos, anillo, choques, M, estB, estV, UJ, UD };
}
