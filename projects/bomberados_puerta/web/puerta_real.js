// «¡HAY FUEGO DENTRO… Y EMPUJAN UNA PUERTA QUE PONE TIRAR!» — ANUNCIO DE BOMBERADOS (Adrián, ficha «JUEVES 31» en Notion, vídeo 2: «El vídeo de cierre: la partida empieza contigo»), con el molde de los virales: un dron que no para, un solo sitio que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="calle,puerta";' carga solo esos; SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm, mx, kf } from './estado.js';
import * as CAMARA from './camara.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 900); scene.add(cam);

const MODULOS = { calle: ['./calle.js', 'makeCalle'], puerta: ['./puerta.js', 'makePuerta'], fuego: ['./fuego.js', 'makeFuegos'], el: ['./el.js', 'makeEl'], ella: ['./ella.js', 'makeElla'], vecino: ['./vecino.js', 'makeVecino'], totems: ['./totems.js', 'makeTotems'], cola: ['./cola.js', 'makeCola'], manguera: ['./manguera.js', 'makeManguera'], lona: ['./lona.js', 'makeLona'], balcones: ['./balcones.js', 'makeBalcones'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const FUEGO = { ventana: SIT.VENTANA, ventana2: SIT.VENTANA2, contenedor: { x: 0.2, y: 0.14, z: -3.1, w: 1.4, h: 0.6, f: 1.0, giro: 0 }, viento: { x: SIT.VIENTO.x, y: 0, z: 0 }, alero: SIT.FACHADA.bajo + SIT.FACHADA.alto * (SIT.FACHADA.plantas - 1) + 1, muro: true, portal: SIT.FUEGO_PORTAL };
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, CONT = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { sombraTam: 12, fondo: true }); await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, ...(n === 'fuego' ? FUEGO : {}) }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (window.SOLO === undefined || window.SOLO === 'todo') try { const { makeContacto } = await import('./contacto.js'); CONT = makeContacto(THREE, { M, S, SIT, scene }); } catch (e) { console.log('> contacto: ' + e.message); }
}

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t)
function P(n, t) { for (const k of Object.keys(MODULOS)) { const a = M[k] && M[k].ancla && M[k].ancla(n, t); if (a) return V(...a); } return null; }

// ------------------------------------------------------------------ un fotograma
let CA = CAMARA; const camVec = t => { const c = CA.toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  { const q = (window.SOMBRA_OVR && window.SOMBRA_OVR(t)) || sombraDe(t); E.sombraTam(q[3]); E.seguir(V(q[0], q[1], q[2])); }
  for (const k of Object.keys(MODULOS)) if (M[k] && M[k].set && k !== 'fuego') M[k].set(t, cam);
  if (M.fuego) { M.fuego.contenedor.visible = false; const k = S.fuego(t), v2 = S.vapor(t); M.fuego.set(t, cam, { kV: S.ventanas(t), kC: 0, kP: k, vapV: v2, vapC: 0, quemado: S.quemado(t), mojado: S.quemado(t) * (1 - k), reloj: t }); }
  if (CONT) CONT.set(t);
}
// el mapa de sombras, donde se mira: [x, y, z, tamaño]
const sombraDe = t => { const TB = S.TB, D = [0.2, 0, 1.6, 9.5], K = [[0, D], [TB.sube2, D], [T.miles + 0.5, [0.2, 0, 6, 24]], [T.meta, [0.2, 0, 10, 36]], [T.siempre, [0.2, 0, 10, 36]], [TB.para, [0.4, 0, 3, 15]], [TB.lee + 0.1, [0.6, 0, 1.7, 9.5]], [TB.otra, [0.6, 0, 1.7, 10.5]], [TB.corre + 0.1, [0.2, 0, 3, 14]], [T.solo, [-0.6, 0, 6, 20]], [T.otro, [-0.8, 0, 8.5, 20]], [T.cinco, [-1.5, 0, 13, 26]], [T.directo, [-1.5, 0, 13, 26]], [TB.prueba + 0.5, [2.0, 0, 11.5, 13]], [TB.dia, [2.0, 0, 11.5, 13]], [TB.empuja7 - 0.2, [6.2, 0, 1.6, 8.5]], [TB.comenta + 0.3, [6.2, 0, 1.6, 8.5]], [T.marca + 0.9, [3.4, 6, 2, 26]], [TB.casa + 0.2, [3.4, 6, 2, 26]], [T.end - 0.6, D]]; return kf(t, K); };
async function render3D(t) { update(t); for (const k of Object.keys(MODULOS)) if (M[k] && M[k].listo) await M[k].listo(t); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}
window.renderAt = async t => { await render3D(t); await overlay(t); };
// recarga un módulo (o la cámara, o los rótulos) con lo que haya ahora en el disco: lo usa bomberados/plantillas/pregunta/taller.mjs
async function recarga(n, v) {
  if (n === 'camara') { CA = await import('./camara.js?v=' + v); KEYS.length = 0; KEYS.push(...CA.keysCamara(T, S.TB, S, V)); return; }
  if (n === 'rotulos') { const { makeRotulos } = await import('./rotulos.js?v=' + v); ROT = makeRotulos(RH ||= { g, txt, rr, proj, V3: V, W2, H2, T, S, P, LIN, SIT, M, cam }); return; }
  const [ruta, hace] = MODULOS[n], m = await import(ruta + '?v=' + v), a = M[n]; if (a) { if (a.G) { a.G.parent && a.G.parent.remove(a.G); a.G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } for (const o of a.sueltos || []) o.parent && o.parent.remove(o); delete M[n]; }
  M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, ...(n === 'fuego' ? FUEGO : {}) }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); await R.listo();
}
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0834); };
window.DBG = { recarga, get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, P, M, SIT, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: Math.floor((LIN[LIN.length - 1].end + (Q.cola ?? 1.2)) * 60) / 60, L: LIN }; window.END = T.end;           // el final, con la «cola» de video.json (scene.js pone siempre 1,2 s; render.sh y compose.py usan la cola): si no, el bucle no enlaza
    S = makeEstado(T); KEYS.push(...CA.keysCamara(T, S.TB, S, V));
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, V3: V, W2, H2, T, S, P, LIN, SIT, M, cam }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    console.log('> carga por módulo (ms): ' + JSON.stringify(coste) + ' · triángulos: ' + renderer.info.render.triangles);
    window.READY3D = true;
  } catch (e) { window.failed = 'puerta: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
