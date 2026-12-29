// «¡UN HOMBRE PEGADO A LA CORRIENTE… Y EL BOMBERO SE SUBE A UNA BANQUETA!» — MATERIAL DIELÉCTRICO (Adrián, ficha «DOMINGO 3» en Notion, vídeo 1), con el molde de los virales: un dron que no para, un solo sitio que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="caseta,cuadro,novato";' carga solo esos (lo demás, cajas); SOLO="" → todo cajas; SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm, mx, kf } from './estado.js';
import { keysCamara, toma } from './camara.js';
import * as SIT from './sitios.js';
import { sombraRapidaGlobal } from './caseta_kit.js';
sombraRapidaGlobal(THREE);                                                                           // antes del primer fotograma: donde la sombra es lisa se ahorra casi todas las lecturas (sale igual y cuesta menos)

const V = (x, y, z) => new THREE.Vector3(x, y, z), GR = Math.PI / 180;
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 900); scene.add(cam); scene.background = new THREE.Color(0.42, 0.56, 0.80);

// EL ORDEN IMPORTA: primero el hombre (su cintura manda en el gancho), luego el tercero (su hombro manda en la mano del joven), el joven, la veterana (lleva los fusibles), el cuadro (los pinta donde ella los lleva) y, al final, la corriente (va por dentro de todos)
const MODULOS = { placita: ['./placita.js', 'makePlacita'], casa: ['./casa.js', 'makeCasa'], caseta: ['./caseta.js', 'makeCaseta'], cuadro: ['./cuadro.js', 'makeCuadro'], victima: ['./victima.js', 'makeVictima'], companero: ['./companero.js', 'makeCompanero'], novato: ['./novato.js', 'makeNovato'], veterana: ['./veterana.js', 'makeVeterana'], corriente: ['./corriente.js', 'makeCorriente'], bloques: ['./bloques.js', 'makeBloques'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, CONT = null, CAM = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { fondo: false }); E.sol.shadow.bias = -0.0001; await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, V }); coloca(n); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
  try { const { makeContacto } = await import('./contacto.js'); CONT = makeContacto(THREE, { M, S, SIT, scene }); } catch (e) { if (!SOLO) throw e; }
}
// lo que no es solo «set(t)»: quién cuelga de quién y qué se le pasa a las piezas que se mueven con pon()
function coloca(n) {
  const X = M[n], G = X.G;
  if (n === 'cuadro') { (M.caseta ? M.caseta.dentro : scene).add(G); scene.add(X.maneta.G); X.maneta.G.matrixAutoUpdate = false; X.maneta.G.visible = false; X.set = t => X.pon({ fus: M.veterana && M.veterana.fus ? M.veterana.fus(t) : [0, 1, 2].map(i => ({ saca: S.saca(i, t) / SIT.SACA, M: null })), corte: S.corte(t), abre: M.veterana && M.veterana.garras ? M.veterana.garras() : 1, vivo: S.vivo(t) }); return; }
  if (G && !G.parent) scene.add(G);
  if (n === 'caseta') X.set = t => X.pon({ abre: S.puertas(t), tubo: S.vivo(t), luces: S.luces(t) });
  if (n === 'bloques') X.set = t => X.pon(S.bloques(t));
  if (n === 'placita') { const s = X.set; X.set = (t, c) => { X.pon({ farolas: [0, 1, 2].map(i => S.farola(i, t)) }); if (s) s(t, c); }; }
  if (n === 'casa') { const s = X.set; X.set = (t, c) => { const q = S.casa(t); X.pon({ t, k: q.k, mira: c ? c.position.toArray() : null }); if (s) s(t, c); }; }
  if (n === 'corriente') X.set = t => X.pon(caminos(t));
}
// ------------------------------------------------------------------ LA CORRIENTE: por dónde va en cada instante (los caminos salen de quien los lleva dentro)
const ult = p => p[p.length - 1], v3 = p => (p.isVector3 ? [p.x, p.y, p.z] : p);
const uMano = Q => (Q.sPelado ? (Q.sPelado[0] + Q.sPelado[1]) / 2 : 0.31);                              // dónde del cable está la mano (el centro del tramo pelado)
function cableHastaMano() {                                                                       // del fusible 0 a la mano, por el eje del cable
  if (cableHastaMano.p) return cableHastaMano.p; const Q = M.cuadro, p = []; if (Q && Q.curva) { const u1 = uMano(Q); for (let i = 0; i <= 26; i++) p.push(v3(Q.curva.getPointAt(u1 * i / 26))); } else p.push(...SIT.CABLE.pts.slice(0, 6)); return cableHastaMano.p = p;
}
function cableResto() { if (cableResto.p) return cableResto.p; const Q = M.cuadro, p = []; if (Q && Q.curva) { const u1 = uMano(Q); for (let i = 0; i <= 26; i++) p.push(v3(Q.curva.getPointAt(u1 + (1 - u1) * i / 26))); } else p.push(...SIT.CABLE.pts.slice(5)); return cableResto.p = p; }
const maniqui = (q, alto = 0) => ({ brazo: [[q.x - 0.62, alto + 1.36, q.z], [q.x - 0.3, alto + 1.36, q.z], [q.x, alto + 1.36, q.z]], tronco: [[q.x, alto + 1.36, q.z], [q.x, alto + 0.92, q.z]], L: [[q.x, alto + 0.92, q.z], [q.x + 0.12, alto + 0.5, q.z + 0.05], [q.x + 0.12, alto, q.z + 0.05]], R: [[q.x, alto + 0.92, q.z], [q.x - 0.12, alto + 0.5, q.z - 0.05], [q.x - 0.12, alto, q.z - 0.05]] });
function caminos(t) {
  const C = S.corriente(t), TB0 = S.TB, E1 = SIT.ELECTRICISTA, c = { t, solidas: [], discontinuas: [], suelo: [], chispas: [] }; if (C.cable > 0.001 && (t < TB0.golpe || t > TB0.vuelveE)) c.solidas.push({ id: 'cable', pts: cableHastaMano(), hasta: 1, k: C.cable, dentro: 0.03 });
  const ho = (M.victima && M.victima.camino && M.victima.camino(t)) || (() => { const m = maniqui(E1), P0 = SIT.PELADO.p; m.brazo = [P0, [-0.62, 1.30, 0.02], [E1.x, 1.36, E1.z]]; return m; })();
  if (C.cuerpo > 0.001) { c.solidas.push({ id: 'cuerpo_L', pts: [...ho.brazo, ...ho.tronco.slice(1), ...ho.L.slice(1)], hasta: 1, k: C.cuerpo }, { id: 'cuerpo_R', pts: [ult(ho.tronco), ...ho.R.slice(1)], hasta: 1, k: C.cuerpo }); for (const l of [ho.L, ho.R]) { const p = ult(l); c.suelo.push({ x: p[0], z: p[2], k: C.cuerpo }); } c.chispas.push({ p: SIT.PELADO.p, k: 0.55 * C.cuerpo, sem: 1 }); }
  if (C.chispa > 0.01) c.chispas.push({ p: SIT.PELADO.p, k: 1.0 + 1.5 * C.chispa, sem: 2 });
  if (C.compa.k > 0.001) { const q = (M.companero && M.companero.camino && M.companero.camino(t)) || maniqui(SIT.COMPA.toca), h = (M.victima && M.victima.ancla('hombroL', t)) || [-0.08, 1.42, 0.16], pts = [h, ...q.brazo, ...q.tronco.slice(1, -1), ...q.L.slice(1)]; c.discontinuas.push({ id: 'compa', pts, desde: 0, hasta: C.compa.hasta, k: C.compa.k, muere: 0, dentro: 0.24 }, { id: 'compa_R', pts: [q.tronco[q.tronco.length - 2], ...q.R.slice(1)], desde: 0, hasta: cl((C.compa.hasta - 0.62) / 0.38), k: C.compa.k, muere: 0, dentro: 0.24 }); if (C.compa.hasta > 0.97) for (const l of [q.L, q.R]) { const p = ult(l); c.suelo.push({ x: p[0], z: p[2], k: 0.55 * C.compa.k * cl((C.compa.hasta - 0.97) / 0.03) }); } }
  if (C.joven.k > 0.001) { const q = (M.novato && M.novato.camino && M.novato.camino(t)) || maniqui(SIT.BANQUETA, SIT.BANQUETA.alto), J = C.joven; for (const l of ['L', 'R']) c.discontinuas.push({ id: 'joven_' + l, pts: [...q.brazo, ...q.tronco.slice(1), ...q[l].slice(1)], desde: 0, hasta: J.hasta, k: J.k, muere: J.muere, dentro: 0.24 }); J.patas.forEach((k, i) => { if (k < 0.01 || !M.novato || !M.novato.KB || !M.corriente) return; const su = ult(q[SIT.PATA_DE ? SIT.PATA_DE[i] : i === 0 || i === 3 ? 'R' : 'L']), p = M.corriente.banqueta(M.novato.KB, i, su[0], su[2]); c.discontinuas.push({ id: 'pata_' + i, pts: p, desde: 0, hasta: 0.62 * k, k, muere: 0, guion: 0.07 }); }); }
  return c;
}
// ------------------------------------------------------------------ lo que falte en una prueba, con cajas
const DEC = [];
function decorado() {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }), caja = (x0, x1, y0, y1, z0, z1, m, d = scene) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.castShadow = q.receiveShadow = true; d.add(q); return q; };
  const palo = (a, b, r, m, d = scene) => { const A = V(...a), D = V(...b).sub(A), q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), m); q.scale.y = D.length(); q.position.copy(A).addScaledVector(D, 0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), D.normalize()); q.castShadow = true; d.add(q); return q; }, mueve = (q, a, b) => { const A = V(...a), D = V(...b).sub(A); q.scale.y = Math.max(1e-3, D.length()); q.position.copy(A).addScaledVector(D, 0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), D.normalize()); };
  const { CASETA: C, CUADRO: Q, FUSIBLE: F, CABLE, BANQUETA: BQ, ALFOMBRA: AL, FAROLAS, FAROLA, CASA, BLOQUES: BL, PELADO } = SIT, TB = S.TB;
  if (!M.placita) { caja(-60, 60, -0.3, 0, -60, 30, mat(0xa9a49a)); for (let i = -20; i < 20; i++) caja(i * 0.6 - 0.008, i * 0.6 + 0.008, 0, 0.002, -4, 6, mat(0x6d6a64)); caja(-30, 3, 0, 5, -20, -14, mat(0xc9b79a)); FAROLAS.forEach((f, i) => { palo([f.x, 0, f.z], [f.x, FAROLA.alto, f.z], 0.05, mat(0x2a2c30)); const l = caja(f.x - 0.2, f.x + 0.2, FAROLA.alto - 0.15, FAROLA.alto + 0.1, f.z - 0.2, f.z + 0.2, new THREE.MeshBasicMaterial({ color: 0xffd98a })); DEC.push(t => l.material.color.setHex(S.farola(i, t) > 0.5 ? 0xffe2a0 : 0x3a3a3c)); }); }
  if (!M.caseta) {
    const p = mat(0xc0a98c); caja(C.x0, C.puerta.x0, 0, C.alto, -0.2, 0, p); caja(C.puerta.x1, C.x1, 0, C.alto, -0.2, 0, p); caja(C.puerta.x0, C.puerta.x1, C.puerta.y1, C.alto, -0.2, 0, p); caja(C.x0, C.x1, 0, C.alto, -C.fondo, -C.fondo + 0.1, mat(0x2a2622)); caja(C.x0 - 0.1, C.x1 + 0.1, C.alto, C.alto + 0.15, -C.fondo, 0.1, mat(0x6d5a4a)); caja(C.puerta.x0, C.puerta.x1, 0, 0.05, -C.fondo, -0.02, mat(0x3a3632));
    const cv2 = document.createElement('canvas'); cv2.width = 1040; cv2.height = 908; const x = cv2.getContext('2d'); x.fillStyle = '#15171b'; x.fillRect(0, 0, 1040, 908); x.textAlign = 'center'; for (const [s, px, y, c] of [['BOMBERADOS', 230, 230, '#ff8a1e'], ['LA APP PARA OPOSITAR A BOMBERO', 84, 340, '#fff'], ['11,90 €', 330, 660, '#ffc83d'], ['AL MES', 130, 810, '#fff']]) { x.font = `${px}px Bebas`; x.fillStyle = c; x.fillText(s, 520, y); } const tx = new THREE.CanvasTexture(cv2); tx.colorSpace = THREE.SRGBColorSpace;
    [-1, 1].forEach((s, i) => { const g = new THREE.Group(); g.position.set(s * 1.30, 0, 0); scene.add(g); const u = tx.clone(); u.repeat.set(0.5, 1); u.offset.set(i ? 0.5 : 0, 0); u.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.30, C.puerta.y1 - C.puerta.y0), new THREE.MeshBasicMaterial({ map: u, side: THREE.DoubleSide })); m.position.set(-s * 0.65, (C.puerta.y0 + C.puerta.y1) / 2, 0); g.add(m); DEC.push(t => { g.rotation.y = -s * -C.abiertas * GR * S.puertas(t) * -1; g.rotation.y = s * C.abiertas * GR * S.puertas(t); }); });
  }
  if (!M.cuadro) { caja(Q.x - Q.ancho / 2, Q.x + Q.ancho / 2, Q.y0, Q.y1, Q.z - Q.fondo, Q.z, mat(0x8a8d90)); F.x.forEach((x, i) => { const f = caja(x - F.ancho / 2, x + F.ancho / 2, F.y - F.alto / 2, F.y + F.alto / 2, F.z - F.fondo / 2, F.z + F.fondo / 2, mat(0xe8e2d2)), z = f.position.z, y = f.position.y; DEC.push(t => { f.position.z = z + S.saca(i, t); const c = pr2(t, TB.sale[i] + 0.35, 0.3); f.position.y = t > TB.dentro ? y : mx(y, 0.04, c * c); }); }); const cu = mat(0x22252a), pel = mat(0x8a4422); CABLE.pts.slice(1).forEach((b, i) => palo(CABLE.pts[i], b, CABLE.r, cu)); palo([PELADO.p[0] + 0.024, PELADO.p[1] - 0.074, PELADO.p[2] - 0.02], [PELADO.p[0] - 0.024, PELADO.p[1] + 0.074, PELADO.p[2] + 0.02], 0.016, pel); }
  // muñecos: cápsula, casco, nariz, dos piernas y dos brazos de palo que se colocan cada fotograma (manos en coordenadas del MUNDO)
  const muneco = (col, casco) => { const g = new THREE.Group(), m = mat(col), cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 4, 12), m), ca = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), mat(casco)), na = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xe0a080)); cu.position.y = 1.20; ca.position.y = 1.66; na.position.set(0, 1.60, 0.15); for (const q of [cu, ca, na]) { q.castShadow = true; g.add(q); } scene.add(g); const br = [0, 1].map(() => palo([0, 1, 0], [0, 0.4, 0], 0.05, m)), pi = [0, 1].map(() => palo([0, 1, 0], [0, 0.4, 0], 0.075, m)); return { g, pon(x, y, z, yaw, mL, mR, pL, pR, inc = 0) { g.visible = true; for (const q of [...br, ...pi]) q.visible = true; const c = Math.cos(yaw * GR), s = Math.sin(yaw * GR), en = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c]; g.position.set(x, y, z); g.rotation.set(0, yaw * GR, 0); g.rotateX(inc); mueve(br[0], en(0.24, 1.42, 0), mL || en(0.28, 0.80, 0.08)); mueve(br[1], en(-0.24, 1.42, 0), mR || en(-0.28, 0.80, 0.08)); mueve(pi[0], en(0.10, 0.95, 0), pL || en(0.12, 0, 0.02)); mueve(pi[1], en(-0.10, 0.95, 0), pR || en(-0.12, 0, 0.02)); }, no() { g.visible = false; for (const q of [...br, ...pi]) q.visible = false; } }; };
  if (!M.victima) { const E1 = muneco(0x2c4a78, 0x3a2a1c); DEC.push(t => { const q = S.victima(t), k = q.pose === 'suelto' ? q.k : 0; if (q.pose === 'sentado') E1.pon(q.x, -0.80, q.z, q.yaw, q.k > 0.5 ? [q.x + 0.35, 0.95, q.z + 0.35] : null, null, [q.x + 0.3, 0.05, q.z + 0.6], [q.x - 0.3, 0.05, q.z + 0.6]); else E1.pon(q.x + 0.05 * (q.tira || 0) + 0.40 * k, -0.10 * k, q.z, q.yaw + 25 * k, k > 0.2 ? [0.45, 1.3, 0.35] : null, k > 0.1 ? null : SIT.PELADO.p, null, null, -0.15 * k); }); }
  if (!M.novato) {
    const N = muneco(0x6b5735, 0xf2c81a), am = mat(0xd9480f), b = new THREE.Group(); scene.add(b); caja(-BQ.lado / 2, BQ.lado / 2, BQ.alto - 0.05, BQ.alto, -BQ.lado / 2, BQ.lado / 2, am, b); for (const a of [-1, 1]) for (const c of [-1, 1]) caja(a * 0.21 - 0.02, a * 0.21 + 0.02, 0, BQ.alto - 0.05, c * 0.21 - 0.02, c * 0.21 + 0.02, am, b); const pe = palo([0, 0, 0], [0, 1, 0], 0.018, am), ga = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 8, 24, Math.PI * 1.4), am); scene.add(ga); const cz = palo([0, 0, 0], [0, 1, 0], 0.02, am);
    DEC.push(t => { const q = S.nov(t), a = q.alto, c = S.cuento(t); let x = q.x, z = q.z, y = 0, pL = null, pR = null; const B1 = S.banqueta(t); b.visible = B1.visible; if (!q.visible) { N.no(); pe.visible = ga.visible = cz.visible = false; return; } b.position.set(B1.suelta ? BQ.x : q.x + (q.modo === 'saluda' ? 0.45 : -0.42), B1.suelta ? 0 : mx(0.45, 0, sm(TB.pon - 0.25, TB.pon, t)), B1.suelta ? BQ.z : q.z - (q.modo === 'saluda' ? 0 : 0.10));
      if (q.modo === 'sube' || q.modo === 'pie') { const k = q.modo === 'pie' ? sm(TB.pie, T.end, t) : 1; x = BQ.x + mx(0.36, 0, a); z = BQ.z + 0.06; y = mx(0.06, BQ.alto, a); pR = [BQ.x, mx(0, BQ.alto, k), BQ.z - 0.1]; pL = [BQ.x + mx(0.48, 0, a), mx(0, BQ.alto, a), BQ.z + 0.12]; } else if (a > 0.9) y = BQ.alto;
      const ci = [-0.36 + (S.victima(t).pose === 'suelto' ? 0.45 * S.victima(t).k : 0), 1.02, 0.2]; let mL = null, mR = null; pe.visible = ga.visible = !['cizalla', 'columna', 'puerta'].includes(q.modo); cz.visible = q.modo === 'cizalla' || q.modo === 'columna';
      if (q.modo === 'pertiga' || q.modo === 'tiron') { const s = 0.4 * (1 - sm(TB.gancho[0], TB.gancho[1], t)), d = sm(TB.tira, TB.suelta + 0.4, t) * 0.0, u = V(BQ.x - ci[0], 1.42 - ci[1], BQ.z - ci[2]).normalize(), G0 = V(...ci).addScaledVector(u, s + d); ga.position.copy(G0); ga.lookAt(G0.clone().add(V(0, 1, 0))); const e0 = G0.clone().addScaledVector(u, 0.24), e1 = G0.clone().addScaledVector(u, 1.65); mueve(pe, e0.toArray(), e1.toArray()); mL = e0.clone().lerp(e1, 0.62).toArray(); mR = e0.clone().lerp(e1, 0.9).toArray(); }
      else if (pe.visible) { mR = [x - 0.25, y + 1.15, z - 0.25]; mueve(pe, [x - 0.25, y, z - 0.25], [x - 0.25, y + 1.6, z - 0.25]); ga.position.set(x - 0.25, y + 1.8, z - 0.25); ga.rotation.set(0, 0.5, 0); if (q.modo === 'sujeta') mL = [SIT.COMPA.toca.x + 0.1, 1.48, SIT.COMPA.toca.z + 0.2]; if (q.modo === 'saluda') mL = [x - 0.05, 1.45, z + 0.6]; }
      if (cz.visible) { if (q.modo === 'cizalla') { mL = mR = [x + 0.10, 1.05, z - 0.45]; mueve(cz, mL, [-0.95, 1.05, -0.12]); } else { mR = [x - 0.25, 0.95, z + 0.15]; mueve(cz, [x - 0.25, 0, z + 0.15], mR); } }
      N.pon(x, y, z, q.yaw, mL, mR, pL, pR); });
  }
  if (!M.veterana) { const W = muneco(0x6b5735, 0xa81a12), r = palo([0, 0, 0], [0, 1, 0], 0.09, mat(0xb0481c)), a = caja(AL.x - AL.ancho / 2, AL.x + AL.ancho / 2, 0, AL.grosor, AL.z - AL.fondo / 2, AL.z + AL.fondo / 2, mat(0xb0481c)), ma = caja(-0.05, 0.05, -0.1, 0.1, -0.05, 0.05, mat(0xc24a10)); DEC.push(t => { const q = S.vet(t), al = S.alfombra(t); a.visible = al.visible && !al.enMano && al.rollo < 0.5; r.visible = al.visible && al.rollo > 0.5; if (al.enMano) mueve(r, [q.x + 0.3, 1.0, q.z - 0.3], [q.x - 0.4, 1.0, q.z + 0.3]); else mueve(r, [AL.x - AL.ancho / 2, 0.09, AL.z - 0.42], [AL.x - AL.ancho / 2, 0.09, AL.z + 0.42]); ma.visible = q.visible && q.modo !== 'puerta'; if (!q.visible) return W.no(); let m = [q.x, 1.2, q.z + 0.4]; if (q.modo === 'corre') m = [q.x + 0.35, 1.15, q.z - 0.25]; if (q.modo === 'busca') m = t < TB.busca[1] ? [-0.72, 0.95, 0.42] : t < TB.rinde ? [-0.75, 1.62, 0.45] : [q.x + 0.35, 1.05, q.z - 0.2]; if (q.modo === 'pinza') m = [-0.86, 1.0, -0.12]; if (q.modo === 'fusibles') { const i = t < TB.sale[2] + 0.2 ? 2 : t < TB.sale[1] + 0.2 ? 1 : 0; m = [F.x[i], F.y, F.z + 0.12 + S.saca(i, t)]; } if (q.modo === 'extractor') m = [q.x - 0.32, 1.62, q.z + 0.3]; ma.position.set(...m); W.pon(q.x, 0, q.z, q.yaw, q.modo === 'puerta' ? [q.x + 0.3, 1.2, q.z - 0.2] : null, m); }); }
  if (!M.companero) { const K = muneco(0x1f2b45, 0x2a1c12); DEC.push(t => { const q = S.compa(t); if (!q.visible) return K.no(); if (q.modo === 'cuida') return K.pon(q.x, -0.45, q.z, q.yaw, null, [2.95, 0.75, 1.45], null, null); const s = q.modo === 'alarga' ? sm(TB.toca - 0.05, TB.toca, t) : 0; K.pon(q.x, 0, q.z, q.yaw, q.modo === 'palmas' ? [q.x - 0.3, 1.45, q.z + 0.3] : q.modo === 'recibe' ? [0.2, 1.15, 0.45] : null, q.modo === 'alarga' ? [0.18, 1.42, 0.22] : q.modo === 'palmas' ? [q.x - 0.3, 1.45, q.z - 0.15] : q.modo === 'recibe' ? [0.2, 1.15, 0.0] : null); }); }
  if (!M.corriente) { const li = new THREE.MeshBasicMaterial({ color: 0xffe680, depthTest: false }), ld = new THREE.MeshBasicMaterial({ color: 0xffc83d, depthTest: false }), po = Array.from({ length: 160 }, () => { const q = palo([0, 0, 0], [0, 1, 0], 0.012, li); q.renderOrder = 9; q.castShadow = false; return q; }); DEC.push(t => { const C2 = caminos(t); let n = 0; for (const [L, m] of [[C2.solidas, li], [C2.discontinuas, ld]]) for (const l of L) { const N = Math.floor((l.pts.length - 1) * l.hasta * (1 - (l.muere || 0))); for (let i = 0; i < N && n < po.length; i++) { const q = po[n++]; q.visible = true; q.material = m; mueve(q, l.pts[i], l.pts[i + 1]); } } for (; n < po.length; n++) po[n].visible = false; }); }
  if (!M.bloques) { const m = mat(0xe0651a), bl = Array.from({ length: 26 }, () => caja(-BL.lado / 2, BL.lado / 2, 0.004, BL.lado - 0.004, -BL.lado / 2, BL.lado / 2, m)); DEC.push(t => { const q = S.bloques(t); bl.forEach((b, i) => { if (i < 25) { b.visible = q.n > i; b.position.set(BL.columna.x, i * BL.lado + BL.lado / 2, BL.columna.z); } else { b.visible = q.uno > 0; b.position.set(BL.uno.x, BL.lado / 2 + 0.5 * (1 - q.caeUno), BL.uno.z); } }); }); }
  if (!M.casa) { const p = mat(0xe0d2bc), W = CASA.ventana, z = CASA.z; caja(CASA.x0, W.x0, 0, CASA.alto, z - 0.25, z, p); caja(W.x1, CASA.x1, 0, CASA.alto, z - 0.25, z, p); caja(W.x0, W.x1, 0, W.y0, z - 0.25, z, p); caja(W.x0, W.x1, W.y1, CASA.alto, z - 0.25, z, p); caja(CASA.x0, CASA.x1, 0, CASA.alto, z - 2.7, z - 2.6, mat(0x9fb3b8)); caja(3.62, 4.22, 0.12, 0.97, z - 1.2, z - 0.6, mat(0xf0f0f0)); const el = muneco(0x7a3a3a, 0x2a1a10), ella = muneco(0x3a7a6a, 0x4a2a16); DEC.push(t => { el.pon(4.05, 0.05, z - 0.95, -35, null, [3.95, 0.98, z - 0.65]); const k = S.casa(t).k, x = mx(4.95, 4.62, sm(0, 0.35, k)); ella.pon(x, 0.02, z - 0.9, mx(-90, -35, sm(0.5, 0.8, k)), [x - 0.32, 1.25, z - 0.75], [x - 0.32, 1.25, z - 1.0]); }); }
}
const pr2 = (t, a, d) => cl((t - a) / d);

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t; null si no está)
//  mano (el cobre) · hombre (pecho) · hombreCara · cintura — banqueta (centro del tablero) — novatoCara · guantes · gancho — vetCara · vetMano · maneta · pinza — compaCara · compaMano — alfombra — fusible_0…2 · farola_0…2 — columna (la cima) · bloque — ventana · ella · el · casaMano
function P(n, t) {
  const { PELADO, FUSIBLE: F, BANQUETA: BQ, ALFOMBRA: AL, FAROLAS, FAROLA, BLOQUES: BL, CASA, COMPA } = SIT, pide = (m, k) => { const a = M[m] && M[m].ancla && M[m].ancla(k, t); return a ? V(...a) : null; }, q = S.victima(t);
  if (n === 'mano') return V(...PELADO.p);
  if (n === 'hombre') return pide('victima', 'pecho') || V(q.x + 0.4 * (q.pose === 'suelto' ? q.k : 0), q.pose === 'sentado' ? 0.55 : 1.30, q.z + 0.1);
  if (n === 'hombreCara') return pide('victima', 'cara') || V(q.x + 0.5 * (q.pose === 'suelto' ? q.k : 0), q.pose === 'sentado' ? 0.90 : 1.62, q.z + 0.12);
  if (n === 'cintura') return pide('victima', 'cintura') || V(-0.36, 1.0, 0.2);
  if (n === 'banqueta') return V(BQ.x, BQ.alto, BQ.z);
  if (n === 'novatoCara') { const j = S.nov(t); return j.visible ? pide('novato', 'cara') || V(j.x, 1.62 + BQ.alto * j.alto, j.z) : null; }
  if (n === 'guantes') { const j = S.nov(t); return pide('novato', 'guantes') || V(j.x - 0.35, 1.05 + BQ.alto * j.alto, j.z - 0.10); }
  if (n === 'gancho') return pide('novato', 'gancho') || V(-0.36, 1.05, 0.2);
  if (n === 'vetCara' || n === 'vetMano' || n === 'maneta' || n === 'pinza') { const w = S.vet(t); if (!w.visible) return null; return pide('veterana', { vetCara: 'cara', vetMano: 'mano', maneta: 'maneta', pinza: 'pinza' }[n]) || (n === 'vetCara' ? V(w.x, 1.62, w.z) : n === 'pinza' ? V(-0.86, 0.95, -0.12) : V(w.x - 0.3, 1.2, w.z)); }
  if (n === 'compaCara' || n === 'compaMano') { const c = S.compa(t); return c.visible ? pide('companero', n === 'compaCara' ? 'cara' : 'mano') || (n === 'compaCara' ? V(c.x, c.modo === 'cuida' ? 1.15 : 1.66, c.z) : V(0.18, 1.42, 0.22)) : null; }
  if (n === 'alfombra') return V(AL.x, 0.01, AL.z);
  if (/^fusible_[0-2]$/.test(n)) return V(F.x[+n[8]], F.y, F.z);
  if (/^farola_[0-2]$/.test(n)) return pide('placita', n) || V(FAROLAS[+n[7]].x, FAROLA.alto, FAROLAS[+n[7]].z);
  if (n === 'columna') return pide('bloques', 'cima') || V(BL.columna.x, BL.lado * Math.max(1, S.bloques(t).n), BL.columna.z);
  if (n === 'bloque') return pide('bloques', 'uno') || V(BL.uno.x, BL.lado, BL.uno.z);
  if (n === 'ventana') return V((CASA.ventana.x0 + CASA.ventana.x1) / 2, CASA.ventana.y1, CASA.z);
  if (n === 'casaMano') return pide('casa', 'mano') || V(3.775, 1.31, -0.91);                      // la mano del vecino, pegada a la lavadora
  if (n === 'ella' || n === 'el') return pide('casa', n) || V(n === 'el' ? 4.05 : 4.62, 1.65, CASA.z - 0.9);
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); CAM = v;
  // la sombra buena, donde mira el dron: estrecha y nítida en los planos cerrados
  { const d = V(v[3] - v[0], v[4] - v[1], v[5] - v[2]).normalize(), k = d.z < -0.05 ? (0.3 - cam.position.z) / d.z : 4, cx = cl(cam.position.x + d.x * k, -1.6, 4.3); if (E.sombraTam) E.sombraTam(mx(8.5, 13, sm(3.5, 6, cam.position.z))); E.seguir(V(cx, 1.0, 0.2)); }
  for (const f of DEC) f(t);
  for (const k of ORDEN) if (M[k] && M[k].set) M[k].set(t, cam);
  if (CONT) CONT.set(t);
}
const ORDEN = ['placita', 'casa', 'caseta', 'victima', 'companero', 'novato', 'veterana', 'cuadro', 'bloques', 'corriente'];
async function render3D(t) { update(t); for (const k of ORDEN) if (M[k] && M[k].listo) await M[k].listo(t); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  if (window.MARCAS) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '700 34px Inter'; g.textAlign = 'left'; const l = LIN.find(q => t >= q.start - 0.05 && t <= q.end + 0.1); g.fillText(t.toFixed(2) + (l ? '  ' + l.words.filter(w => t >= w.start - 0.05 && t < w.end + 0.9).map(w => w.w).join(' ') : ''), 30, 60); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}
window.renderAt = async t => { await render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.6); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, P, M, SIT, coste, caminos, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: Math.floor(END * 60) / 60, L: LIN }; S = makeEstado(T); KEYS = keysCamara(T, S.TB, S, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, LIN, SIT, M, cam }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'dielectrico: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
