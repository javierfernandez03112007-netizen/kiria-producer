// LA PÉRTIGA DE SALVAMENTO, de UN tramo: tubo de fibra de vidrio naranja, dos empuñaduras de goma, GUARDAMANOS por delante de las manos y el gancho grande, abierto, romo y forrado que abraza una CINTURA.
//   const X = makePertiga(THREE, R, B) → { G, pon(), AGARRE: { atras, delante }, guarda, gancho: { centro, radio, linea, r }, marcos(M, o), ejes, OPC }
// Marco propio: +Z, de la culata (z = 0) a la punta del gancho (z = PERTIGA.largo, TODO incluido) · el gancho, en el plano XZ; entra de lado, con la boca hacia −X (y algo hacia la culata: 212°).
//   LAS MANOS: const A = puno(THREE, P, s, X.OPC.mano) una vez (puno: de pertiga_kit.js; es agarre() de epi_electrico.js con los dedos cerrados sobre un TUBO, y se usa igual); en cada fotograma, const m = X.marcos(M, { atras: 'L' }) y capa A.lleva(m[s].p, A.qMano(m[s].n, m[s].l), codo): m[s].p centro del puño, n hacia dónde mira la palma, l hacia dónde apunta el pulgar (el gancho). M: Matrix4 de la pértiga en el mundo
//   CÓMO ENTRA: X.entrada (dirección, marco de la pértiga). Se pasa de largo unos 0,40 m por X.entrada (delante del hombre y más allá) y vuelve en línea recta: la cintura cabe por la boca sin rozar
//   DÓNDE PONERLA: X.coloca(manos, cintura, giro) → Matrix4 con el centro del gancho en «cintura» y el tubo pasando por «manos» (Vector3 del mundo)
import * as K from './pertiga_kit.js';
import { PERTIGA } from './sitios.js';
export const Z = { atras: 0.135, delante: 0.465, guarda: 0.605 };                                  // el centro de cada puño y la cara de delante del guardamanos
export const OPC = { mano: { r: 0.0193, d: 0.104, n: 0.052 }, giro: { atras: 148, delante: 52 } };      // giro: vuelta de la mano alrededor del tubo (grados): 0 = la palma mira arriba · 90 = hacia dentro · 180 = hacia abajo. 148 y 52: la pértiga al costado, a la cadera, el codo de atrás levantado
export function makePertiga(THREE, R, B) {
  const { V, torno, tuboXZ, NARANJA, NEGRO, GOMA } = K, G = new THREE.Group(); G.name = 'pertiga'; const P = new K.Piezas(), M = K.materiales(), r = PERTIGA.r, rg = 0.0125, H = PERTIGA.gancho.hueco / 2, Rm = H + rg, zc = PERTIGA.largo - Rm - rg;
  // ---------------------------------------------------------------- el tubo
  const zT = 1.105; P.add(torno([[r, 0.012], [r, 0.3], [r, 0.65], [r, zT]], 40), 'fibra', { c: NARANJA, s: 0.30 });
  P.add(torno([[0, 0], [0.0125, 0], [0.0175, 0.0018], [0.0200, 0.0055], [0.0206, 0.012], [0.0206, 0.026], [0.0196, 0.030], [0.0163, 0.031]], 32), 'goma', { c: NEGRO, s: 0.8 });                                     // la contera
  // dos empuñaduras y, entre medias, el naranja a la vista
  for (const z of [Z.atras, Z.delante]) P.add(torno(K.punoPerfil(z - 0.099, z + 0.099, 0.0193, r - 0.0002), 32), 'goma', { c: GOMA, s: 0.42 });
  // GUARDAMANOS: plato de goma con el borde gordo, algo cóncavo hacia el gancho, con su cubo y su abrazadera
  { const g = Z.guarda; P.add(torno([[r - 0.0002, g - 0.036], [0.0215, g - 0.036], [0.0232, g - 0.034], [0.0236, g - 0.020], [0.0262, g - 0.013], [0.034, g - 0.0088], [0.052, g - 0.0066], [0.0605, g - 0.0062], [0.0640, g - 0.0050], [0.0655, g - 0.0015], [0.0645, g + 0.0022], [0.0620, g + 0.0034], [0.0590, g + 0.0022], [0.050, g - 0.0005], [0.034, g - 0.0022], [0.0285, g + 0.0010], [0.0262, g + 0.010], [0.0240, g + 0.020], [0.0225, g + 0.022], [r - 0.0002, g + 0.022]], 56), 'goma', { c: 0x1b1c1e, s: 0.55 });
    P.add(torno([[0.0232, g - 0.0315], [0.0244, g - 0.0315], [0.0244, g - 0.0225], [0.0232, g - 0.0225]], 32), 'acero', { c: 0x9a9c9c, s: 0.35 }); const t = new THREE.BoxGeometry(0.012, 0.007, 0.0088); t.translate(0, -0.0275, g - 0.027); P.add(t, 'acero', { c: 0x86888a, s: 0.5 }); }
  // dos anillos negros: hasta aquí
  for (const [a, b] of [[0.660, 0.668], [0.673, 0.676]]) P.add(torno([[r, a], [r + 0.0004, a + 0.0003], [r + 0.0004, b - 0.0003], [r, b]], 32), 'goma', { c: 0x141517, s: 0.2, r: -0.1 });
  // ---------------------------------------------------------------- la unión con el gancho: casquillo de poliamida con dos pasadores
  P.add(torno([[r, zT - 0.062], [0.0196, zT - 0.0615], [0.0208, zT - 0.059], [0.0212, zT - 0.034], [0.0212, zT + 0.004], [0.0204, zT + 0.012], [0.0172, zT + 0.030], [0.0158, zT + 0.043], [0.0150, zT + 0.046], [rg, zT + 0.0465]], 36), 'goma', { c: NEGRO, s: 0.45, r: -0.12 });
  for (const [z, a] of [[zT - 0.044, 0], [zT - 0.018, Math.PI / 2]]) for (const s of [1, -1]) { const g = torno([[0.0052, 0], [0.0052, 0.0016], [0.0044, 0.0024], [0, 0.0026]], 18); g.rotateY(Math.PI / 2 * s); g.translate(0.0206 * s, 0, z); if (a) { g.translate(0, 0, -z); g.rotateZ(a); g.translate(0, 0, z); } P.add(g, 'acero', { c: 0xa9aaa8, s: 0.3 }); }
  // ---------------------------------------------------------------- el GANCHO: varilla forrada; sube recta, dobla y da la vuelta a la cintura; la punta se abre un poco hacia fuera y acaba en una bola de goma
  const f = 0.050, dz = Math.sqrt((Rm + f) ** 2 - f * f), a0 = Math.atan2(-dz, f), TIP = 139 * Math.PI / 180, L = [];
  { const zl = zc - dz, z0 = zT + 0.02; for (let i = 0; i < 6; i++) L.push([0, K.mx(z0, zl, i / 6)]); const b1 = a0 + Math.PI; for (let i = 0; i < 14; i++) { const a = K.mx(Math.PI, b1, i / 14); L.push([f + f * Math.cos(a), zl + f * Math.sin(a)]); }
    const n = 84; for (let i = 0; i < n; i++) { const a = K.mx(a0, TIP, i / n); L.push([Rm * Math.cos(a), zc + Rm * Math.sin(a)]); }
    const fo = 0.055, cx = (Rm + fo) * Math.cos(TIP), cz = zc + (Rm + fo) * Math.sin(TIP); for (let i = 0; i <= 12; i++) { const a = TIP + Math.PI - i / 12 * 0.62; L.push([cx + fo * Math.cos(a), cz + fo * Math.sin(a)]); } }
  P.add(tuboXZ(L, k => rg + 0.00035 * Math.sin(k * 61) * Math.sin(k * 23 + 1), 20), 'goma', { c: 0xc2460d, s: 0.34, r: -0.24 });
  const fin = L[L.length - 1], ant = L[L.length - 7]; P.add(tuboXZ(L.slice(-7), k => 0.0163 - 0.0022 * (1 - k) ** 2 * (k < 0.2 ? 1 : 0.4), 20, { tapas: true }), 'goma', { c: GOMA, s: 0.5 }); void ant;
  const tris = P.monta(G, M);
  // ---------------------------------------------------------------- la etiqueta, en los dos costados del tubo
  const et = K.lienzo(1024, 192, (x, w, h) => { x.fillStyle = '#dcd6c6'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#17181a'; x.lineWidth = 7; K.dobleTri(x, 92, 104, 60); x.textBaseline = 'middle'; x.font = '800 116px Inter'; x.fillText('45 kV', 186, 100); x.fillRect(560, 26, 5, 140); x.font = '700 41px Inter'; x.fillText('PÉRTIGA AISLANTE', 590, 58); x.font = '600 33px Inter'; x.fillText('DE SALVAMENTO · 1,65 m', 590, 102); x.fillText('INTERIOR', 590, 144); K.gasta(x, w, h, 190, 7.3); });
  const eg = [K.parche(r + 0.00035, 0.70, 0.90, 38, 0.0375), K.parche(r + 0.00035, 0.70, 0.90, 142, 0.0375, { inv: false })].map(g => g); const pe = new K.Piezas(); eg.forEach(g => pe.add(g, 'et')); const tE = pe.monta(G, { et: Object.assign(K.matEtiqueta(et), {}) }); G.traverse(o => { if (o.name === 'et') o.castShadow = false; });
  // ================================================================ las manos y el sitio
  const q0 = new THREE.Quaternion(), s0 = V(1, 1, 1);
  // M: la pértiga en el mundo. atras: qué mano va detrás. giro: [grados de la de atrás, grados de la de delante]
  const marcos = (Mw, { atras = 'L', giro = [OPC.giro.atras, OPC.giro.delante], z = [Z.atras, Z.delante] } = {}) => { const o = {}, p = V(0, 0, 0); Mw.decompose(p, q0, s0); const ej = V(0, 0, 1).applyQuaternion(q0), ar = V(0, 1, 0).addScaledVector(ej, -ej.y).normalize(), iz = V(0, 0, 0).crossVectors(ar, ej).normalize();      // iz: la izquierda de quien la lleva
    [atras, atras === 'L' ? 'R' : 'L'].forEach((s, i) => { const g = s === 'L' ? -1 : 1, a = giro[i] * Math.PI / 180; o[s] = { p: V(0, 0, z[i]).applyMatrix4(Mw), n: ar.clone().multiplyScalar(Math.cos(a)).addScaledVector(iz, g * Math.sin(a)), l: ej.clone() }; }); return o; };
  const centro = V(0, 0, zc), coloca = (manos, cintura, lado = 1) => { const ej = cintura.clone().sub(manos).normalize(), ar = V(0, lado, 0).addScaledVector(ej, -ej.y * lado).normalize(), X = V(0, 0, 0).crossVectors(ar, ej), m = new THREE.Matrix4().makeBasis(X, ar, ej); return m.setPosition(cintura.clone().addScaledVector(ej, -zc)); };      // lado 1: la boca, a la derecha de quien la lleva · −1: a su izquierda
  const entrada = V(Math.cos(35 * Math.PI / 180), 0, Math.sin(35 * Math.PI / 180));
  return { G, entrada, pon: () => {}, AGARRE: { atras: V(0, 0, Z.atras), delante: V(0, 0, Z.delante) }, guarda: Z.guarda, gancho: { centro, radio: H, r: rg, linea: L.map(p => V(p[0], 0, p[1])), punta: V(fin[0], 0, fin[1]) }, marcos, coloca, OPC, tris: tris + tE };
}
