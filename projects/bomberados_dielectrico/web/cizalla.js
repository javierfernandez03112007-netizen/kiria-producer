// LA CIZALLA CORTACABLES AISLANTE: 0,72 m, cabeza de acero con dos cuchillas curvas que se cruzan (una por encima de la otra), mangos naranjas de fibra con guarda y puño negro. Marca «≈ 25 kV».
//   const X = makeCizalla(THREE, R, B) → { G, pon({ abre: 0–1 }), AGARRE: { L, R } (a abre 0), mango(s, abre) → Matrix4, marcos(M, abre), BOCA, toca(radio), OPC }
// Marco: origen en el eje, cuchillas a +Z, mangos a −Z, todo en el plano XZ; el cable cruza según +Y por BOCA. abre 1 = 55° entre los mangos. toca(radio): el «abre» con el que los filos rozan un cable de ese radio.
//   LAS MANOS: const A = puno(THREE, P, s, X.OPC.mano) (de pertiga_kit.js: agarre() con los dedos cerrados sobre un tubo; se usa igual); m = X.marcos(M, abre); A.lleva(m[s].p, A.qMano(m[s].n, m[s].l), codo)
//   DÓNDE PONERLA: X.coloca(p, eje, desde) → Matrix4 con el cable (centro p, eje) en BOCA y los mangos hacia «desde» (Vector3 del mundo)
import * as K from './pertiga_kit.js';
export const ABRE = 55 * Math.PI / 180, XM = 0.068, ZP = -0.500;                                   // abertura · medio hueco entre mangos cerrados · centro del puño
export const OPC = { mano: { r: 0.0186, d: 0.104, n: 0.051 }, giro: 91 };
const filo = z => -0.0016 - 0.0165 * ((z - 0.0480) / 0.044) ** 2;                                   // el borde que corta, cerrada (la cuchilla de +X): cóncavo, y las puntas se cruzan
export function makeCizalla(THREE, R, B) {
  const { V, torno, tuboXZ, chapa, catm, NARANJA, NEGRO, GOMA } = K, G = new THREE.Group(); G.name = 'cizalla'; const M = K.materiales(), ME = [], e = 0.0072, zf = [0.0215, 0.0915]; let tris = 0;
  const et = K.lienzo(1024, 256, (x, w, h) => { x.fillStyle = '#dcd6c6'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#17181a'; x.lineWidth = 8; x.textBaseline = 'middle'; K.dobleTri(x, 108, 138, 78); x.font = '800 168px Inter'; x.fillText('≈ 25 kV', 214, 134); K.gasta(x, w, h, 170, 3.1); }), mE = K.matEtiqueta(et);
  for (const s of [1, -1]) {                                                                         // s: el lado de su CUCHILLA; su mango va al otro
    const D = new THREE.Group(), P = new K.Piezas(), X = L => { const q = L.map(p => [p[0] * s, p[1]]); return s > 0 ? q : q.reverse(); }, y0 = s > 0 ? 0.0002 : -e - 0.0002, y1 = y0 + e, fo = 0.0075; G.add(D); ME.push([s, D]);
    // la cuchilla y su brazo, de una pieza forjada
    const nor = z => { const d = 1e-4, k = (filo(z + d) - filo(z - d)) / (2 * d), l = Math.hypot(1, k); return [1 / l, -k / l]; }, F = Array.from({ length: 19 }, (_, i) => { const z = K.mx(...zf, i / 18), n = nor(z); const w = fo * (0.12 + 0.88 * Math.min(1, (18 - i) / 5)) ; return { a: [filo(z), z], b: [filo(z) + n[0] * w, z + n[1] * w] }; });
    const lomo = catm([F[18].b, [-0.0125, 0.0955], [-0.0030, 0.0972], [0.0075, 0.0938], [0.0175, 0.0840], [0.0262, 0.0640], [0.0305, 0.0410], [0.0300, 0.0180], [0.0250, -0.0020], [0.0150, -0.0190], [0.0030, -0.0340], [-0.0130, -0.0590], [-0.0310, -0.0920], [-0.0420, -0.1190]], 60), vuelta = catm([[-0.0620, -0.1110], [-0.0510, -0.0830], [-0.0385, -0.0540], [-0.0290, -0.0260], [-0.0262, -0.0060], [-0.0250, 0.0060], [-0.0170, 0.0165], F[0].b], 40);
    const con = [...F.map(q => q.b), ...lomo.slice(1), ...vuelta.slice(0, -1)]; P.add(chapa(X(con), null, y0, y1, 0.0011), 'acero', { c: 0x55585a, s: 0.62, r: 0.10 });
    // el bisel del filo, recién pasado por la muela: cuña de y = plano de corte a la cara de fuera
    { const yp = s > 0 ? y0 : y1, yo = s > 0 ? y1 : y0, pos = [], idx = []; const tri = (a, b, c) => { const i = pos.length / 3; pos.push(...a, ...b, ...c); idx.push(i, i + 1, i + 2); }, p3 = (q, y) => [q[0] * s, y, q[1]], u = s > 0 ? 0.0011 : -0.0011, yc = yp + (s > 0 ? 0.0004 : -0.0004);
      const quad = (a, b, c, d, fuera) => { const n = V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))); if (n.dot(fuera) < 0) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } };
      for (let i = 0; i < 18; i++) { const A = F[i], C = F[i + 1], ab = [A.b[0] + 0.0010 * s * s, A.b[1]], cb = [C.b[0] + 0.0010, C.b[1]]; quad(p3(A.a, yc), p3(C.a, yc), p3(ab, yo - u * 0.1), p3(cb, yo - u * 0.1), V(-s, s * 1.0, 0)); quad(p3(A.a, yp), p3(C.a, yp), p3(ab, yp), p3(cb, yp), V(0, -s, 0)); quad(p3(A.a, yp), p3(C.a, yp), p3(A.a, yc), p3(C.a, yc), V(-s, 0, 0)); }
      for (const [q, w] of [[F[0], -1], [F[18], 1]]) { const a = p3(q.a, yp), b = p3(q.b, yp), c = p3(q.a, yc), d = p3(q.b, yo - u * 0.1); quad(a, b, c, d, V(0, 0, w)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); P.add(g, 'acero', { c: 0xb9bbba, s: 0.16, r: -0.10 }); }
    // el eje: tornillo de cabeza hexagonal arriba, tuerca con arandela abajo (cada mitad lleva la suya)
    { const arr = (g, y) => { if (s > 0) g.rotateX(-Math.PI / 2); else g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; }, yo = s > 0 ? y1 : y0; P.add(arr(torno([[0, 0], [0.0165, 0], [0.0168, 0.0016], [0.0160, 0.0022], [0, 0.0022]], 32), yo), 'acero', { c: 0x9d9f9e, s: 0.3 });
      P.add(arr(torno([[0.0118, 0.0020], [0.0118, 0.0072], [0.0105, 0.0088], [0, 0.0090]], 6, 20), yo), 'acero', { c: 0x8c8e8e, s: 0.45 }); if (s < 0) P.add(arr(torno([[0.0062, 0.008], [0.0062, 0.0125], [0.0052, 0.0135], [0, 0.0135]], 18), yo), 'acero', { c: 0x9d9f9e, s: 0.4 }); }
    // el mango: casquillo negro, tubo naranja de fibra que se abre y sigue recto, guarda y puño
    const x = -XM * s, S0 = [-0.0385 * s, -0.0830], Q = catm([S0, [-0.0530 * s, -0.1170], [-0.0635 * s, -0.1500], [x, -0.1900], [x, -0.2400], [x, -0.3200]], 44), i1 = Q.findIndex(q => q[1] < -0.158); Q.push([x, -0.45], [x, -0.606]);
    P.add(tuboXZ(Q, () => 0.0150, 28), 'fibra', { c: NARANJA, s: 0.34 }); P.add(tuboXZ(Q.slice(0, i1), k => 0.0182 + 0.0012 * Math.min(1, k * 8) * (k > 0.92 ? 0 : 1), 28, { tapas: true }), 'goma', { c: NEGRO, s: 0.22, r: -0.04 });
    for (const k of [0.30, 0.72]) { const q = Q[Math.round(i1 * k)]; for (const v of [1, -1]) { const g = torno([[0.0054, 0], [0.0054, 0.0020], [0.0046, 0.0028], [0, 0.0030]], 16); g.rotateX(-Math.PI / 2 * v); g.translate(q[0], v * 0.0188, q[1]); P.add(g, 'acero', { c: 0xa3a5a4, s: 0.35 }); } }
    const pon = g => { g.translate(x, 0, 0); return g; }, zg = -0.392; P.add(pon(torno([[0.0150, zg - 0.016], [0.0210, zg - 0.016], [0.0224, zg - 0.010], [0.0250, zg - 0.0052], [0.0330, zg - 0.0036], [0.0372, zg - 0.0030], [0.0384, zg], [0.0372, zg + 0.0030], [0.0330, zg + 0.0030], [0.0250, zg + 0.0042], [0.0205, zg + 0.013], [0.0185, zg + 0.026], [0.0149, zg + 0.027]], 44)), 'goma', { c: 0x1b1c1e, s: 0.5 });
    P.add(pon(torno(K.punoPerfil(-0.6125, zg - 0.014, 0.0186, 0.0148), 30)), 'goma', { c: GOMA, s: 0.40 }); P.add(pon(torno([[0, -0.6225], [0.0120, -0.6225], [0.0175, -0.6200], [0.0200, -0.6150], [0.0204, -0.6090], [0.0150, -0.6080]], 28)), 'goma', { c: NEGRO, s: 0.7 });
    for (const [a, inv] of [[34, true], [146, false]]) P.add(K.parche(0.01535, -0.345, -0.225, a, 0.0290, { x0: x, inv }), 'et');      // dos en cada mango: se lee del derecho por los dos costados
    tris += P.monta(D, { ...M, et: mE }); D.traverse(o => { if (o.name === 'et') o.castShadow = false; });
  }
  const ang = a => K.cl(a) * ABRE / 2; let EST = 0; const pon = ({ abre = 0 } = {}) => { EST = abre; for (const [s, D] of ME) D.rotation.y = s * ang(abre); };
  // el mango que lleva la mano L está en +X (la izquierda de quien la usa, con las cuchillas por delante): es el de la cuchilla de −X
  const mango = (m, abre = EST) => { const s = m === 'L' ? -1 : 1, rot = new THREE.Matrix4().makeRotationY(s * ang(abre)); return rot.multiply(new THREE.Matrix4().makeTranslation(-XM * s, 0, ZP)); };
  const marcos = (Mw, abre = EST, { giro = OPC.giro } = {}) => { const o = {}; for (const m of ['L', 'R']) { const g = m === 'L' ? -1 : 1, a = giro * Math.PI / 180, W = Mw.clone().multiply(mango(m, abre)); o[m] = { p: V(0, 0, 0).applyMatrix4(W), n: V(g * Math.sin(a), Math.cos(a), 0).transformDirection(W), l: V(0, 0, 1).transformDirection(W) }; } return o; };
  const BOCA = V(0, 0, 0.048), coloca = (p, eje, desde, boca = 0.048) => { const Y = eje.clone().normalize(), Zz = p.clone().sub(desde); Zz.addScaledVector(Y, -Zz.dot(Y)).normalize(); const X = V(0, 0, 0).crossVectors(Y, Zz); return new THREE.Matrix4().makeBasis(X, Y, Zz).setPosition(p.clone().addScaledVector(Zz, -boca)); };
  // el filo de +X girado un ángulo a: distancia mínima al centro del cable (0, boca)
  const hueco = (abre, boca = 0.048) => { const a = ang(abre), c = Math.cos(a), n = Math.sin(a); let d = 9; for (let i = 0; i <= 60; i++) { const z = K.mx(...zf, i / 60), x = filo(z), X = x * c + z * n, Zz = -x * n + z * c; d = Math.min(d, Math.hypot(X, Zz - boca)); } return d; }, toca = (radio, boca = 0.048) => { let a = 0.02, b = 1; if (hueco(1, boca) < radio) return null; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; hueco(m, boca) < radio ? a = m : b = m; } return b; };
  const AG = m => V(0, 0, 0).applyMatrix4(mango(m, 0)); pon({ abre: 0 });
  return { G, pon, AGARRE: { L: AG('L'), R: AG('R') }, mango, marcos, coloca, BOCA, toca, hueco, OPC, tris };
}
