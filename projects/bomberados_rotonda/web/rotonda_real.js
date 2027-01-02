// «¡ARDE UNA CASA… Y LOS BOMBEROS, DANDO VUELTAS A LA ROTONDA!» — ANUNCIO DE BOMBERADOS (Adrián, ficha «VIERNES 1» en Notion, vídeo 2: leer no es recordar), con el molde de los virales: un dron que no para y una rotonda que se ve entera.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="ciudad,camion";' carga solo esos; SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm, mx, kf } from './estado.js';
import { keysCamara, toma } from './camara.js';
import * as SIT from './sitios.js';
import { sombraRapidaGlobal } from './luz_barata.js';
sombraRapidaGlobal(THREE);                                                                           // antes del primer fotograma: donde la sombra es lisa se ahorra casi todas las lecturas (sale igual y cuesta menos)

const V = (x, y, z) => new THREE.Vector3(x, y, z), GR = Math.PI / 180;
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 7000); scene.add(cam); scene.background = new THREE.Color(0.42, 0.56, 0.80);

// EL ORDEN IMPORTA: el camión y la casa antes que las personas (que van dentro o se asoman a ellos); el libro y el móvil, antes que la opositora
const MODULOS = { ciudad: ['./ciudad.js', 'makeCiudad'], casa: ['./casa.js', 'makeCasa'], camion: ['./camion_puesto.js', 'makeCamionPuesto'], agua: ['./agua.js', 'makeAgua'], vecino: ['./vecino.js', 'makeVecino'], dotacion: ['./dotacion.js', 'makeDotacion'], mesa: ['./mesa.js', 'makeMesa'], ella: ['./ella.js', 'makeElla'], gente: ['./gente.js', 'makeGente'], lona: ['./lona.js', 'makeLona'] };
const ORDEN = ['ciudad', 'casa', 'camion', 'agua', 'vecino', 'dotacion', 'mesa', 'ella', 'gente', 'lona'];
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, CONT = null, CAM = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { fondo: true }); E.sol.shadow.bias = -0.0001; await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, V }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + (e.stack || e.message).slice(0, 260)); }
  }
  try { const { makeContacto } = await import('./contacto.js'); CONT = makeContacto(THREE, { M, S, SIT, scene }); } catch (e) { if (!SOLO) throw e; console.log('> sin contacto: ' + e.message); }
}
// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t; null si no está): cada módulo da las suyas con ancla(nombre, t)
function P(n, t) { for (const k of ORDEN) { const a = M[k] && M[k].ancla && M[k].ancla(n, t); if (a) return a.isVector3 ? a.clone() : V(...a); } return null; }

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov, c.giro]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); if (v[7]) cam.rotateZ(v[7] * GR); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); CAM = v;
  // la sombra buena, donde está lo que se mira: S.foco(t) da el centro y el tamaño (metros)
  { const f = window.FOCO || (S.foco ? S.foco(t, cam) : [0, 0, 0, 40]); if (E.sombraTam) E.sombraTam(f[3]); E.seguir(V(f[0], f[1], f[2])); }
  for (const k of ORDEN) if (M[k] && M[k].set) M[k].set(t, cam);
  if (CONT) CONT.set(t);
}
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
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0834); };
// (para el TALLER) vuelve a importar un módulo, la cámara o los rótulos con lo que haya ahora en el disco, sin recargar lo demás
const ctx = () => ({ scene, E, renderer, S, T, cam, M, SIT, KEYS, P, V });
async function recarga(n, v) {
  if (n === 'camara') { KEYS = (await import('./camara.js?v=' + v)).keysCamara(T, S.TB, S, V); return; }
  if (n === 'rotulos') { ROT = (await import('./rotulos.js?v=' + v)).makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, LIN, SIT, M, cam, V3: (x, y, z) => new THREE.Vector3(x, y, z) }); return; }
  const [ruta, hace] = MODULOS[n], m = await import(ruta + '?v=' + v), y = M[n]; if (y && y.G && y.G.parent) y.G.parent.remove(y.G); M[n] = await m[hace](THREE, R, ctx()); if (M[n].G && !M[n].G.parent) scene.add(M[n].G);
}
window.DBG = { recarga, get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, P, M, SIT, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: Math.floor(END * 60) / 60, L: LIN }; S = makeEstado(T); KEYS = keysCamara(T, S.TB, S, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, LIN, SIT, M, cam, V3: (x, y, z) => new THREE.Vector3(x, y, z) }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'rotonda: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
