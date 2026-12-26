// «FALTAN TRES PIEZAS» — REDUCCIÓN, ADAPTADOR Y BIFURCACIÓN (Adrián, ficha «MARTES 29» en Notion, vídeo 1), con el molde de los dos virales: planos
// abiertos de dron, fuego y agua grandes, una sola escena que se transforma, sin cortes. Contrato de los módulos en PLAN_ESCENA.md:
//   sitios.js (el mapa) · estado.js (qué pasa en cada instante) · gestos.js (racores, piezas y manos) · luz.js · camara.js (la toma) ·
//   calle.js (bloque, acera, calle) · camion.js · mupi.js · linea.js (mangueras y piezas) · acopla.js (los tres que acoplan) · dotacion.js (los otros cinco bomberos) · vecinos.js (curiosos y vecinos) · cuerpo.js (el esqueleto) ·
//   agua.js (chorros, goteo, charcos) · fuego.js · rotulos.js (textos). Tarde de sol. Cámara a ≥ 2,5 m de las personas y ≥ 1,2 m de las cosas.
// Sin desenfoque, estelas ni brillos. TODO es función pura de t.
// Pruebas de un módulo: INI='window.SOLO="linea,acopla";' carga solo esos (lo demás, un decorado sencillo); SOLO="todo" carga lo que haya.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm } from './estado.js';
import { makeGestos } from './gestos.js';
import { keysCamara, toma } from './camara.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 900); scene.add(cam);

// ------------------------------------------------------------------ montaje. Cada módulo: await makeX(THREE, R, { scene, E, renderer, S, T, G, cam, M, SIT }) → { G?, set(t, cam), … }
const MODULOS = { calle: ['./calle.js', 'makeCalle'], camion: ['./camion.js', 'makeCamion'], mupi: ['./mupi.js', 'makeMupi'], linea: ['./linea.js', 'makeLinea'], acopla: ['./acopla.js', 'makeAcopla'], dotacion: ['./dotacion.js', 'makeDotacion'], vecinos: ['./vecinos.js', 'makeVecinos'], agua: ['./agua.js', 'makeAgua'], fuego: ['./fuego.js', 'makeFuegos'] };
const ORDEN = ['calle', 'camion', 'mupi', 'acopla', 'linea', 'dotacion', 'vecinos', 'agua', 'fuego'];   // acopla antes que linea: la pieza que se lleva andando va pegada al bombero
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, G = null, KEYS = [], LIN = null, ROT = null, RH;
const FUEGO = { ventana: SIT.VENTANA, ventana2: SIT.VENTANA2, contenedor: SIT.CONTENEDOR, viento: { x: SIT.VIENTO.x, y: 0, z: 0 }, alero: SIT.FACHADA.bajo + SIT.FACHADA.alto * (SIT.FACHADA.plantas - 1) + 1, muro: true };
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { sombraTam: 52 }); E.seguir(V(0, 0, 13));
  await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, G, cam, M, SIT, ...(n === 'fuego' ? FUEGO : {}) }); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (!SOLO || window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
}
// lo que falte en una prueba: suelo, acera, una fachada lisa con su hueco y la caja del camión (solo para juzgar encuadre y contraste)
function decorado() {
  if (!M.calle) {
    const s = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(70, 60).rotateX(-Math.PI / 2), 3.5), R.pbr('asfalto')); s.position.set(0, 0, 25); s.receiveShadow = true; scene.add(s);
    const A = SIT.ACERA, a = new THREE.Mesh(new THREE.BoxGeometry(70, A.y, A.z1 - A.z0), new THREE.MeshStandardMaterial({ color: 0xa9a39a, roughness: 0.9 })); a.position.set(0, A.y / 2, (A.z0 + A.z1) / 2); a.receiveShadow = true; scene.add(a);
    const F = SIT.FACHADA, h = F.bajo + F.alto * (F.plantas - 1) + 1, f = new THREE.Shape([[F.x0, 0], [F.x1, 0], [F.x1, h], [F.x0, h]].map(p => new THREE.Vector2(...p)));
    for (const W of [SIT.VENTANA, SIT.VENTANA2]) { const [x0, x1, y0, y1] = [W.x - W.w / 2, W.x + W.w / 2, W.y - W.h / 2, W.y + W.h / 2]; f.holes.push(new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(p => new THREE.Vector2(...p)))); } const m = new THREE.Mesh(R.uvMundo(new THREE.ShapeGeometry(f), 3), R.pbr('fachada')); m.receiveShadow = true; scene.add(m);
    const B = SIT.BALCON, b = new THREE.Mesh(new THREE.BoxGeometry(B.x1 - B.x0, 0.16, B.z1), new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.9 })); b.position.set((B.x0 + B.x1) / 2, B.y - 0.08, B.z1 / 2); b.castShadow = b.receiveShadow = true; scene.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, B.x1 - B.x0, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x33363a, roughness: 0.6 })); c.position.set((B.x0 + B.x1) / 2, B.yBar, B.zBar); scene.add(c);
  }
  if (!M.camion) { const [x0, x1, y0, y1, z0, z1] = SIT.CAMION.caja, b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - 0.5, z1 - z0), new THREE.MeshStandardMaterial({ color: 0xa8140c, roughness: 0.4 })); b.position.set((x0 + x1) / 2, 0.5 + (y1 - 0.5) / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; scene.add(b); }
}

// ------------------------------------------------------------------ anclas para los rótulos (Vector3 del mundo en el instante t; null si no hay)
//  hueco1…3 (en el suelo) · pieza1…3 (la pieza, donde esté) · A1 B1 A2 B2 A3 I D (la cara de cada racor) · ventana · contenedor · lanzaB (balcón) lanzaC (calle) · racorV (el racor atascado de la vertical) · mupi
function P(n, t) {
  let m; if ((m = /^hueco([123])$/.exec(n))) return V(...SIT.HUECOS[m[1]].p);
  if ((m = /^pieza([123])$/.exec(n))) return V(...G.obj(+m[1], t).P.p);
  if ((m = /^([AB])([123])$/.exec(n))) return V(...G.obj(+m[2], t)[m[1]].p);
  if (n === 'I' || n === 'D') return V(...G.obj(3, t)[n].p);
  if (n === 'racorV') { const o = G.obj(3, t).I; return V(o.p[0] - o.d[0] * 0.05, o.p[1], o.p[2] - o.d[2] * 0.05); }
  if (n === 'ventana2') return V(SIT.VENTANA2.x, SIT.VENTANA2.y, 0);
  if (n === 'ventana') return V(SIT.VENTANA.x, SIT.VENTANA.y, 0);
  if (n === 'contenedor') return V(SIT.CONTENEDOR.x, 0.9, SIT.CONTENEDOR.z);
  if (n === 'lanzaB') return V(...S.lanza('balcon', t).p);
  if (n === 'lanzaC') return V(...S.lanza('calle', t).p);
  if (n === 'mupi') return V(SIT.MUPI.x, SIT.MUPI.y0 + SIT.MUPI.alto / 2, SIT.MUPI.z);
  return null;
}
const vertical = u => V(SIT.VERTICAL.x, SIT.VERTICAL.y0 + (SIT.VERTICAL.y1 - SIT.VERTICAL.y0) * u, SIT.VERTICAL.z + 0.03);   // la manguera que cuelga: u 0 abajo, 1 en la barandilla

// ------------------------------------------------------------------ la cámara
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
// sombras: grandes en los planos de dron y finas de cerca. Cada cambio cae con el dron en plena carrera, donde no se nota
const TRAMOS = () => { const { T: q } = S; return [[-9, 52, 0, 13], [q.llega - 0.1, 17, 0, 19], [q.tercero - 0.05, 30, 0, 12], [q.entra + 0.1, 17, 0, 11], [q.puestas - 0.2, 52, 0, 13], [q.vertical + 0.1, 26, -0.5, 9], [q.con + 0.1, 52, 0, 13], [q.elite + 0.5, 15, SIT.MUPI.x, SIT.MUPI.z], [q.mandaselo + 0.35, 52, 0, 13]]; };

// ------------------------------------------------------------------ un fotograma
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  { let c = null; for (const k of TRAMOS()) if (t >= k[0]) c = k; E.sombraTam(c[1]); E.seguir(V(c[2], 0, c[3])); }
  for (const n of ORDEN) if (M[n] && n !== 'fuego') M[n].set(t, cam);
  if (M.fuego) { const kV = S.fuegoV(t), kC = S.fuegoC(t), v2 = S.vapor(t); M.fuego.set(t, cam, { kV, kC, vapV: v2, vapC: v2 * 0.7, quemado: Math.max(0.6, S.quemado(t)), mojado: S.quemado(t) * (1 - kV), reloj: S.reloj(t) }); }
}
// las tres lupas de la pregunta: la pieza DE VERDAD, en su sitio, pintada con otra cámara antes del fotograma. LUPA[n] = lienzo cuadrado (o null)
const LUPA = {}, camL = new THREE.PerspectiveCamera(24, 1, 0.05, 60), LADO = 340;
function lupas(t) {
  const si = !window.SIN_TEXTOS && t > T.cual - 0.12 && t < T.elite + 0.3 && M.linea; for (const n of [1, 2, 3]) if (!si) LUPA[n] = null; if (!si) return;
  const fx = [M.fuego && M.fuego.G].filter(Boolean), ve = fx.map(o => o.visible); fx.forEach(o => { o.visible = false; });
  for (const n of [1, 2, 3]) {
    const c = SIT.LUPAS[n], q = Math.round(LADO * PRX * SS); if (!LUPA[n]) { LUPA[n] = document.createElement('canvas'); LUPA[n].width = LUPA[n].height = q; }
    camL.position.set(...c.p); camL.fov = c.fov; camL.lookAt(...c.m); camL.updateProjectionMatrix(); camL.updateMatrixWorld(true);
    renderer.setViewport(0, 0, LADO, LADO); renderer.setScissor(0, 0, LADO, LADO); renderer.setScissorTest(true); renderer.render(scene, camL);
    LUPA[n].getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - q, q, q, 0, 0, q, q);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W2, H2); fx.forEach((o, i) => { o.visible = ve[i]; });
}
function render3D(t) { update(t); lupas(t); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones de la toma (sin pintar)
function comprueba(paso = 1 / 30) {
  const out = { gente: [99, 0, ''], suelo: [99, 0], camion: [99, 0], mupi: [99, 0], contenedor: [99, 0], pieza: [99, 0], vmin: [99, 0], vmax: [0, 0], giro: [0, 0] }; let a = null, da = null;
  const min = (k, d, t, x) => { if (d < out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2), ...(x === undefined ? [] : [x])]; }, caja = (c, x0, x1, y0, y1, z0, z1) => Math.hypot(Math.max(0, x0 - c.x, c.x - x1), Math.max(0, y0 - c.y, c.y - y1), Math.max(0, z0 - c.z, c.z - z1));
  const Q = SIT.MUPI, K = SIT.CONTENEDOR;
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), d = V(v[3], v[4], v[5]).sub(c).normalize(), gente = [...(M.acopla ? M.acopla.donde(t) : []), ...(M.dotacion ? M.dotacion.donde(t) : []), ...(M.vecinos ? M.vecinos.donde(t) : [])];
    for (const [n, x, z, y = 0] of gente) min('gente', Math.hypot(c.x - x, c.y - cl(c.y, y, y + 1.85), c.z - z), t, n);
    min('suelo', c.y - SIT.hT(c.x, c.z), t); min('camion', caja(c, ...SIT.CAMION.caja), t); min('mupi', caja(c, Q.x - Q.ancho / 2, Q.x + Q.ancho / 2, 0, Q.total, Q.z - 0.12, Q.z + 0.12), t); min('contenedor', caja(c, K.x - 0.75, K.x + 0.75, 0, 1.3, K.z - 0.6, K.z + 0.6), t);
    for (const n of [1, 2, 3]) min('pieza', c.distanceTo(V(...G.obj(n, t).P.p)), t, n);
    if (a) { const s = c.distanceTo(a) / paso, w = Math.acos(cl(d.dot(da), -1, 1)) / paso * 180 / Math.PI; min('vmin', s, t); if (s > out.vmax[0]) out.vmax = [+s.toFixed(2), +t.toFixed(2)]; if (w > out.giro[0]) out.giro = [+w.toFixed(1), +t.toFixed(2)]; }
    a = c; da = d;
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, comprueba, P, vertical, M, SIT, LUPA, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, get G() { return G; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: END }; S = makeEstado(T); G = makeGestos(S); KEYS = keysCamara(T, S.TB, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, G, P, vertical, LUPA, LIN, SIT, M }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'piezas: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
