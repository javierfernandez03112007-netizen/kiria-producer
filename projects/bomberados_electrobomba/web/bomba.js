// La ELECTROBOMBA SUMERGIBLE de «¿Se para sola?» (genérica, sin marcas) y la BOMBA DE SUPERFICIE de la rampa.
// Marco de la electrobomba: origen en el suelo bajo su eje, Y hacia arriba (metros). De abajo arriba:
//  · tres patas de goma y el plato de la base;
//  · la REJILLA de entrada: 8 barrotes con ranuras ANCHAS (≈ 9 × 15 cm: la cámara sale por la del ángulo `ranura`);
//  · el RODETE axial: 4 palas torcidas sobre un cubo con ojiva, en su anillo; el agua entra por abajo, a lo largo del eje;
//  · el cuerpo de acero (la camisa): dentro, el MOTOR ELÉCTRICO (estátor con el bobinado de cobre, rotor y eje) y, entre el
//    motor y la camisa, el hueco por donde sube el agua; arriba, la tapa cónica y la SALIDA AXIAL (el racor lo pone la escena);
//  · el asa, el prensaestopas del cable, el manómetro de la salida y el anclaje de la BOYA (interruptor flotador).
// «Rayos X» (setRX): la camisa y la tapa se vuelven transparentes y se ven el motor, el rodete y las flechas del agua.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mx = (a, b, k) => a + (b - a) * k;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export const B = {
  RS: 0.145, Y0: 0.042, YS: 0.205,            // rejilla: radio, del plato (arriba) a su aro de arriba
  NB: 8, BAR: 0.024,                          // barrotes (ancho)
  RI: 0.112, RH: 0.034, YI: 0.24,             // rodete: radio de las puntas, del cubo, altura de su centro
  RC: 0.13, YM0: 0.205, YM1: 0.50,            // camisa (cuerpo)
  RM: 0.088,                                  // el motor (el agua sube entre RM y RC)
  YT: 0.56, YO: 0.625, RO: 0.036,             // tapa cónica, la boca de salida (arriba) y su radio
  YA: 0.46, RA: 0.142,                        // anclaje de la boya (altura y radio)
  LB: 0.165,                                  // del anclaje al centro de la boya
};

function texLaminas() {      // el hierro del estátor: chapas finas
  const c = lienzo(16, 256), x = c.getContext('2d');
  for (let i = 0; i < 256; i += 4) { x.fillStyle = i % 8 ? '#5d6268' : '#43474c'; x.fillRect(0, i, 16, 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function texBurbuja() {
  const c = lienzo(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.72, 'rgba(255,255,255,0.18)'); g.addColorStop(0.88, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.beginPath(); x.arc(24, 22, 6, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function texMota() {    // partícula de suciedad en suspensión
  const c = lienzo(32, 32), x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// la esfera del manómetro (0–10 bar), la aguja la pone la escena
function texManometro() {
  const c = lienzo(256, 256), x = c.getContext('2d');
  x.fillStyle = '#f4f3ee'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#2a2c30'; x.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  x.lineWidth = 14; x.strokeStyle = '#2fae5a'; x.beginPath(); x.arc(128, 128, 98, a0, mx(a0, a1, 0.3)); x.stroke();
  x.strokeStyle = '#e0a21a'; x.beginPath(); x.arc(128, 128, 98, mx(a0, a1, 0.3), mx(a0, a1, 0.7)); x.stroke();
  x.strokeStyle = '#d23b2e'; x.beginPath(); x.arc(128, 128, 98, mx(a0, a1, 0.7), a1); x.stroke();
  x.strokeStyle = '#1b1c1f'; x.fillStyle = '#1b1c1f'; x.textAlign = 'center'; x.font = 'bold 30px Inter, Arial';
  for (let i = 0; i <= 10; i++) {
    const a = mx(a0, a1, i / 10), c1 = Math.cos(a), s1 = Math.sin(a);
    x.lineWidth = i % 5 ? 3 : 6; x.beginPath(); x.moveTo(128 + c1 * 84, 128 + s1 * 84); x.lineTo(128 + c1 * 108, 128 + s1 * 108); x.stroke();
    if (i % 2 === 0) x.fillText(String(i), 128 + c1 * 62, 128 + s1 * 62 + 11);
  }
  x.font = 'bold 26px Inter, Arial'; x.fillText('bar', 128, 190);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const MANO_A0 = Math.PI * 0.75, MANO_A1 = Math.PI * 2.25;   // ángulos (en la esfera) de 0 y 10 bar

// una placa con grosor a partir de su superficie media f(u, v) y su grosor e(u, v): caras de arriba y abajo y los cuatro cantos
function placaGruesa(f, e, NU, NV) {
  const P = [], N = [], idx = [];
  const mid = (u, v) => f(u, v), nrm = (u, v) => { const d = 1e-3, a = mid(Math.min(1, u + d), v).sub(mid(Math.max(0, u - d), v)), b = mid(u, Math.min(1, v + d)).sub(mid(u, Math.max(0, v - d))); return a.cross(b).normalize(); };
  const cara = sg => { const base = P.length / 3;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU, v = j / NV, n = nrm(u, v), p = mid(u, v).addScaledVector(n, sg * e(u, v) / 2); P.push(p.x, p.y, p.z); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = base + i * (NV + 1) + j, b = a + NV + 1; if (sg > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); } };
  cara(1); cara(-1);
  const canto = (pts) => {   // tira entre la cara de arriba y la de abajo a lo largo de una lista de (u, v)
    const base = P.length / 3;
    for (const [u, v] of pts) { const n = nrm(u, v), m0 = mid(u, v), t = e(u, v) / 2, a = m0.clone().addScaledVector(n, t), b = m0.clone().addScaledVector(n, -t); P.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    for (let k = 0; k < pts.length - 1; k++) { const a = base + 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  };
  const L = n => Array.from({ length: n + 1 }, (_, i) => i / n);
  canto(L(NV).map(v => [0, v])); canto(L(NV).map(v => [1, v]).reverse()); canto(L(NU).map(u => [u, 0]).reverse()); canto(L(NU).map(u => [u, 1]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
  void N; return g;
}

// el rodete axial: cubo con ojiva hacia abajo y 4 palas torcidas (más empinadas junto al cubo); gira sobre Y
function rodete(mat, matCubo) {
  const G = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(B.RH, B.RH, 0.064, 40), matCubo); G.add(hub);
  const oj = new THREE.Mesh(new THREE.SphereGeometry(B.RH, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2), matCubo); oj.scale.y = 1.25; oj.position.y = -0.032; G.add(oj);
  const tu = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.012, 6), matCubo); tu.position.y = -0.032 - B.RH * 1.25 + 0.002; G.add(tu);   // la tuerca de la punta
  const DPH = 1.0;   // ancho angular de cada pala (rad)
  for (let k = 0; k < 4; k++) {
    const f = (u, v) => {
      const r = mx(B.RH - 0.003, B.RI, u), h = mx(0.05, 0.026, Math.pow(u, 0.8));
      const ph = k * TAU / 4 + (v - 0.5) * DPH * mx(1.0, 0.9, u), y = (0.5 - v) * h + 0.004 * Math.sin(Math.PI * v) * (1 - 0.5 * u);
      return V(r * Math.cos(ph), y, -r * Math.sin(ph));
    };
    const e = (u, v) => mx(0.0055, 0.0022, u) * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * v), 0.5));
    const m = new THREE.Mesh(placaGruesa(f, e, 10, 14), mat); G.add(m);
  }
  G.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return G;
}

// ------------------------------------------------------------------ la electrobomba
// o: ángulos (rad, en su marco, medidos desde +X hacia −Z como el giro de three.js) de la ranura de salida de la cámara, la
//    boya, el manómetro, el prensaestopas del cable y el asa.
export function makeElectrobomba(o = {}) {
  const aRan = o.ranura ?? 0, aBoya = o.boya ?? 1.6, aMan = o.manometro ?? -0.8, aPre = o.prensa ?? 2.4, aAsa = o.asa ?? 0.0;
  const dir = a => V(Math.cos(a), 0, -Math.sin(a));
  const G = new THREE.Group();
  const mats = {
    acero: new THREE.MeshStandardMaterial({ color: 0xc3c7cc, metalness: 0.92, roughness: 0.3, transparent: true, opacity: 1 }),
    azul: new THREE.MeshStandardMaterial({ color: 0x1e3f73, metalness: 0.35, roughness: 0.42, transparent: true, opacity: 1 }),
    negro: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.75 }),
    goma: new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.9 }),
    rejilla: new THREE.MeshStandardMaterial({ color: 0x2b3036, metalness: 0.55, roughness: 0.45 }),
    bronce: new THREE.MeshStandardMaterial({ color: 0xd9a066, metalness: 1.0, roughness: 0.24 }),
    broncO: new THREE.MeshStandardMaterial({ color: 0xa77443, metalness: 1.0, roughness: 0.3 }),
    cobre: new THREE.MeshStandardMaterial({ color: 0xd2763a, metalness: 1.0, roughness: 0.32, emissive: 0xff7a20, emissiveIntensity: 0 }),
    hierro: new THREE.MeshStandardMaterial({ color: 0xffffff, map: texLaminas(), metalness: 0.75, roughness: 0.45 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: 0.85, roughness: 0.35 }),
    eje: new THREE.MeshStandardMaterial({ color: 0xdfe2e6, metalness: 1.0, roughness: 0.18 }),
    interior: new THREE.MeshStandardMaterial({ color: 0x8e949b, metalness: 0.85, roughness: 0.4, side: THREE.BackSide }),
    boya: new THREE.MeshPhysicalMaterial({ color: 0xf0a11c, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  };
  const add = (geo, m, x = 0, y = 0, z = 0, par = G) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; par.add(k); return k; };
  // patas y plato
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; add(new THREE.CylinderGeometry(0.022, 0.026, 0.03, 16), mats.goma, 0.105 * Math.cos(a), 0.015, -0.105 * Math.sin(a)); }
  add(new THREE.CylinderGeometry(B.RS + 0.006, B.RS + 0.006, 0.012, 48), mats.rejilla, 0, 0.036);
  add(new THREE.CylinderGeometry(0.03, 0.04, 0.012, 24), mats.rejilla, 0, 0.048);           // el resalte del centro
  // la rejilla: aro de abajo, aro de arriba, barrotes (las ranuras quedan centradas en aRan + k·45°)
  const aro = (y, h) => { const g = new THREE.CylinderGeometry(B.RS + 0.006, B.RS + 0.006, h, 48, 1, true); const m = add(g, mats.rejilla, 0, y); m.material = mats.rejilla.clone(); m.material.side = THREE.DoubleSide; return m; };
  aro(B.Y0 + 0.006, 0.012); aro(B.YS - 0.006, 0.012);
  for (let k = 0; k < B.NB; k++) {
    const a = aRan + (k + 0.5) * TAU / B.NB, d = dir(a);
    const b = add(new THREE.BoxGeometry(0.012, B.YS - B.Y0, B.BAR), mats.rejilla, d.x * B.RS, (B.Y0 + B.YS) / 2, d.z * B.RS); b.rotation.y = a;
  }
  // el anillo del rodete (por dentro, claro: la luz de la cámara lo hace brillar) y la placa de encima con el hueco anular
  const ANI = add(new THREE.CylinderGeometry(B.RC, B.RC, 0.075, 48, 1, true), mats.acero, 0, B.YS + 0.0375);
  { const m = add(new THREE.CylinderGeometry(0.122, 0.122, 0.075, 48, 1, true), mats.interior, 0, B.YS + 0.0375); m.castShadow = false; }
  { const r = add(new THREE.RingGeometry(0.122, B.RS + 0.006, 48).rotateX(Math.PI / 2), mats.rejilla, 0, B.YS + 0.001); r.material = mats.rejilla.clone(); r.material.side = THREE.DoubleSide; }
  add(new THREE.CylinderGeometry(B.RM, B.RM, 0.012, 40), mats.rotor, 0, B.YS + 0.075 + 0.006);    // fondo del motor (cerrado)
  { const r = add(new THREE.RingGeometry(B.RM, 0.122, 48).rotateX(-Math.PI / 2), mats.interior, 0, B.YS + 0.076); r.material = mats.interior.clone(); r.material.side = THREE.DoubleSide; r.material.color.setHex(0x3a3f45); }
  const IMP = rodete(mats.bronce, mats.broncO); IMP.position.y = B.YI; G.add(IMP);
  // la camisa (cuerpo de acero) con dos aros de refuerzo, y la tapa cónica azul con la boca de salida
  const CASCO = [ANI];
  { const m = add(new THREE.CylinderGeometry(B.RC, B.RC, B.YM1 - B.YM0 - 0.075, 56, 1, true), mats.acero, 0, (B.YM0 + 0.075 + B.YM1) / 2); CASCO.push(m); }
  for (const y of [B.YM0 + 0.08, B.YM1 - 0.012]) { const m = add(new THREE.TorusGeometry(B.RC + 0.002, 0.006, 8, 56).rotateX(Math.PI / 2), mats.azul, 0, y); CASCO.push(m); }
  { const m = add(new THREE.CylinderGeometry(0.052, B.RC + 0.004, B.YT - B.YM1, 56), mats.azul, 0, (B.YM1 + B.YT) / 2); CASCO.push(m); }
  { const m = add(new THREE.CylinderGeometry(B.RO, B.RO, B.YO - B.YT, 32), mats.azul, 0, (B.YT + B.YO) / 2); CASCO.push(m); }
  // el asa: un arco por detrás de la boca, de lado a lado, con su puño de goma
  { const A = new THREE.Group(), d = dir(aAsa + Math.PI / 2), s = 0.075;
    A.position.set(d.x * s, 0.522, d.z * s); A.rotation.y = aAsa; G.add(A);
    add(new THREE.TorusGeometry(0.094, 0.011, 10, 32, Math.PI), mats.azul, 0, 0, 0, A);
    const p = add(new THREE.CylinderGeometry(0.015, 0.015, 0.09, 16).rotateZ(Math.PI / 2), mats.goma, 0, 0.094, 0, A); void p;
    A.children.forEach(c => CASCO.push(c)); }
  // el prensaestopas del cable (en la tapa) y el manómetro de la salida (en una «T» del tubo)
  const dP = dir(aPre), P_PRENSA = V(dP.x * 0.098, 0.53, dP.z * 0.098);
  { const m = add(new THREE.CylinderGeometry(0.014, 0.016, 0.03, 16), mats.negro, P_PRENSA.x, P_PRENSA.y, P_PRENSA.z); m.lookAt(V(dP.x * 2, 1.53, dP.z * 2)); m.rotateX(Math.PI / 2); }
  const dM = dir(aMan), MAN = new THREE.Group();
  { const yM = 0.595; add(new THREE.CylinderGeometry(0.008, 0.008, 0.078, 12).rotateZ(Math.PI / 2), mats.acero, 0.039, 0, 0, MAN);
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 32).rotateZ(Math.PI / 2), mats.acero, 0.085, 0, 0, MAN);
    const esf = new THREE.Mesh(new THREE.CircleGeometry(0.035, 40).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map: texManometro(), roughness: 0.35 })); esf.position.set(0.0955, 0, 0); MAN.add(esf);
    const vid = new THREE.Mesh(new THREE.CircleGeometry(0.036, 40).rotateY(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.02, depthWrite: false })); vid.position.set(0.0985, 0, 0); vid.renderOrder = 6; MAN.add(vid);
    const ag = new THREE.Group(); ag.position.set(0.0966, 0, 0); MAN.add(ag);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.0045, 0.028), new THREE.MeshStandardMaterial({ color: 0xc0201a, roughness: 0.4 })); a.position.z = 0.012; ag.add(a);
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 12).rotateZ(Math.PI / 2), mats.negro, 0.0972, 0, 0, MAN);
    MAN.userData.aguja = ag;
    MAN.position.set(0, yM, 0); MAN.rotation.y = aMan; G.add(MAN); }
  // el anclaje de la boya: una pinza en la camisa
  const dB = dir(aBoya), P_ANCLA = V(dB.x * B.RA, B.YA, dB.z * B.RA);
  { const m = add(new THREE.BoxGeometry(0.03, 0.03, 0.025), mats.negro, dB.x * (B.RC + 0.008), B.YA, dB.z * (B.RC + 0.008)); m.rotation.y = aBoya; CASCO.push(m); }
  // la boya: pera de plástico con el cable saliendo por la punta (su eje: +X local, del cable hacia la panza)
  const BOYA = new THREE.Group(); BOYA.position.copy(P_ANCLA); G.add(BOYA);
  const PIV = new THREE.Group(); BOYA.add(PIV);       // gira (inclinación) alrededor del eje horizontal perpendicular a dB
  { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, r = u < 0.68 ? 0.036 * Math.sin(Math.PI / 2 * Math.pow(u / 0.68, 0.8)) : 0.036 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.68) / 0.32, 2))); pts.push(new THREE.Vector2(Math.max(u < 0.5 ? 0.0085 : 0.0004, r), u * 0.125)); }
    const g = new THREE.LatheGeometry(pts, 32).rotateZ(-Math.PI / 2); const m = add(g, mats.boya, B.LB - 0.0625, 0, 0, PIV); m.castShadow = true;
    const cab = add(new THREE.CylinderGeometry(0.0075, 0.0075, B.LB - 0.0625, 12).rotateZ(Math.PI / 2), mats.negro, (B.LB - 0.0625) / 2, 0, 0, PIV); void cab; }
  BOYA.rotation.y = aBoya;
  // ---- RAYOS X: el motor (estátor de chapas con el bobinado de cobre arriba y abajo, rotor, eje), visible solo con rayos X
  const RX = new THREE.Group(); G.add(RX);
  add(new THREE.CylinderGeometry(0.082, 0.082, 0.11, 40), mats.hierro, 0, 0.395, 0, RX);
  const bob = [];
  for (const y of [0.33, 0.46]) {
    const t = add(new THREE.TorusGeometry(0.06, 0.016, 12, 40).rotateX(Math.PI / 2), mats.cobre, 0, y, 0, RX); bob.push(t);
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12, l = add(new THREE.TorusGeometry(0.016, 0.007, 8, 16), mats.cobre, 0.064 * Math.cos(a), y + (y < 0.4 ? -0.006 : 0.006), -0.064 * Math.sin(a), RX); l.rotation.y = a; bob.push(l); }
  }
  const ROT = new THREE.Group(); ROT.position.y = 0; RX.add(ROT);
  add(new THREE.CylinderGeometry(0.048, 0.048, 0.1, 32), mats.rotor, 0, 0.395, 0, ROT);
  for (let k = 0; k < 10; k++) { const a = k * TAU / 10, b = add(new THREE.BoxGeometry(0.006, 0.1, 0.008), mats.broncO, 0.049 * Math.cos(a), 0.395, -0.049 * Math.sin(a), ROT); b.rotation.y = a; b.rotation.z = 0.18; }
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.3, 16), mats.eje, 0, 0.36, 0, ROT);
  for (const y of [0.29, 0.49]) add(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 24), mats.eje, 0, y, 0, RX);
  // los cables del motor: del prensaestopas al bobinado de arriba
  { const c = new THREE.CatmullRomCurve3([P_PRENSA.clone().add(V(0, -0.01, 0)), V(dP.x * 0.07, 0.5, dP.z * 0.07), V(dP.x * 0.05, 0.47, dP.z * 0.05)]);
    for (const [col, off] of [[0x6b3d1e, 0], [0x2a62c9, 0.006], [0xd8c21f, -0.006]]) { const k = add(new THREE.TubeGeometry(c, 12, 0.0032, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }), off, 0, off * 0.5, RX); void k; } }
  RX.visible = false;
  // ---- las FLECHAS del agua (rayos X): entra por abajo (por el centro, hacia el rodete), sube por el hueco y sale por arriba
  const fl = mergeGeometries([new THREE.ConeGeometry(0.014, 0.03, 16).translate(0, 0.015, 0), new THREE.CylinderGeometry(0.005, 0.005, 0.035, 10).translate(0, -0.0175, 0)]);
  const FL = new THREE.InstancedMesh(fl, new THREE.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: 0.95, depthWrite: false, fog: false, toneMapped: false }), 40);
  FL.count = 0; FL.frustumCulled = false; FL.renderOrder = 30; G.add(FL);
  G.traverse(k => { if (k.isMesh && k.material === mats.acero) k.castShadow = true; });
  return { G, IMP, ROT, RX, CASCO, FL, BOYA, PIV, MAN, BOB: bob, mats, P: { prensa: P_PRENSA, ancla: P_ANCLA, salida: V(0, B.YO, 0), manometro: V(dM.x * 0.097, 0.595, dM.z * 0.097) }, dir };
}

// la inclinación de la boya (rad, + hacia arriba) según la altura del agua sobre el suelo h: flota en la superficie si llega
export function inclinacionBoya(h) {
  const s = (h - B.YA) / B.LB;
  return cl(Math.asin(cl(s, -1, 1)), -1.1, 1.36);
}

// ------------------------------------------------------------------ la bomba de SUPERFICIE (eléctrica): motor horizontal
// con aletas y su tapa del ventilador, el cuerpo de la bomba delante con la boca de aspiración (al frente, +X) y la de impulsión
// (arriba), sobre su bastidor. Origen en el suelo, debajo del centro.
export function makeBombaSuperficie() {
  const G = new THREE.Group();
  const azul = new THREE.MeshStandardMaterial({ color: 0x2a5fa8, metalness: 0.35, roughness: 0.4 });
  const fund = new THREE.MeshStandardMaterial({ color: 0x2c2e31, metalness: 0.6, roughness: 0.5 });
  const neg = new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.7 });
  const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; G.add(k); return k; };
  for (const z of [-0.12, 0.12]) add(new THREE.BoxGeometry(0.56, 0.035, 0.04), neg, 0, 0.0175, z);
  for (const x of [-0.2, 0.2]) add(new THREE.BoxGeometry(0.04, 0.035, 0.28), neg, x, 0.0175, 0);
  const yE = 0.15;
  add(new THREE.CylinderGeometry(0.085, 0.085, 0.27, 32).rotateZ(Math.PI / 2), azul, -0.07, yE, 0);
  for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(0.087, 0.006, 6, 32).rotateY(Math.PI / 2), azul, -0.18 + i * 0.027, yE, 0);
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 32).rotateZ(Math.PI / 2), neg, -0.235, yE, 0);
  add(new THREE.BoxGeometry(0.08, 0.05, 0.09), azul, -0.06, yE + 0.105, 0);
  for (const z of [-0.06, 0.06]) add(new THREE.BoxGeometry(0.1, 0.05, 0.03), azul, -0.07, 0.06, z);
  add(new THREE.CylinderGeometry(0.105, 0.105, 0.09, 36).rotateZ(Math.PI / 2), fund, 0.11, yE, 0);
  add(new THREE.CylinderGeometry(0.032, 0.036, 0.09, 24).rotateZ(Math.PI / 2), fund, 0.2, yE, 0);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24).rotateZ(Math.PI / 2), fund, 0.245, yE, 0);
  add(new THREE.CylinderGeometry(0.026, 0.028, 0.08, 20), fund, 0.11, yE + 0.14, 0);
  add(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 20), fund, 0.11, yE + 0.185, 0);
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), fund, 0.11, 0.06, 0);
  return { G, aspiracion: V(0.255, yE, 0) };
}

// ------------------------------------------------------------------ el grupo electrógeno portátil (genérico)
export function makeGenerador() {
  const G = new THREE.Group();
  const marco = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, metalness: 0.5, roughness: 0.45 });
  const rojo = new THREE.MeshStandardMaterial({ color: 0xb21d17, metalness: 0.25, roughness: 0.4 });
  const gris = new THREE.MeshStandardMaterial({ color: 0x5c6066, metalness: 0.6, roughness: 0.45 });
  const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; G.add(k); return k; };
  const W = 0.62, D = 0.46, H = 0.48;
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) add(new THREE.CylinderGeometry(0.014, 0.014, H, 10), marco, x, H / 2, z);
  for (const y of [0.02, H]) for (const z of [-D / 2, D / 2]) add(new THREE.CylinderGeometry(0.014, 0.014, W, 10).rotateZ(Math.PI / 2), marco, 0, y, z);
  add(new THREE.BoxGeometry(0.46, 0.13, 0.34), rojo, 0, H - 0.08, 0);
  add(new THREE.BoxGeometry(0.3, 0.22, 0.3), gris, -0.08, 0.16, 0);
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 24).rotateZ(Math.PI / 2), gris, 0.17, 0.17, 0);
  const pan = add(new THREE.BoxGeometry(0.2, 0.15, 0.02), new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.6 }), 0.12, 0.22, D / 2 - 0.01); void pan;
  for (const x of [0.07, 0.17]) add(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe0c12a, roughness: 0.5 }), x, 0.2, D / 2 + 0.002);
  return { G, enchufe: V(0.07, 0.2, D / 2 + 0.02) };
}
