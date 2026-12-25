// «¿UN PAVO REAL?» — EL FORMADOR DE CORTINA (Adrián, ficha «LUNES 28» en Notion, vídeo 1), con el molde de los dos virales: planos abiertos de
// dron, fuego y agua grandes, una sola escena que se transforma, sin cortes. Contrato de los módulos en PLAN_ESCENA.md:
//   sitios.js (el mapa) · estado.js (qué pasa en cada instante) · luz.js · camara.js (la toma) · paisaje.js (pinar, carretera, matorral, cielo) ·
//   gasolinera.js · equipo.js (el aparato, la manguera y el camión) · abanico.js (la cola de agua) · fuego.js · gente.js · rotulos.js (textos).
// Mañana de verano. Cámara a ≥ 2,5 m de las personas. Sin desenfoque, estelas ni brillos. TODO es función pura de t.
// Pruebas de un módulo: INI='window.SOLO="agua,equipo";' carga solo esos (lo demás, un decorado sencillo); SOLO="todo" carga lo que haya.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm } from './estado.js';
import { keysCamara } from './camara.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 900); scene.add(cam);

// ------------------------------------------------------------------ montaje
const MODULOS = { paisaje: ['./paisaje.js', 'makePaisaje'], gasolinera: ['./gasolinera.js', 'makeGasolinera'], equipo: ['./equipo.js', 'makeEquipo'], agua: ['./abanico.js', 'makeAbanico'], fuego: ['./fuego.js', 'makeFuegos'], gente: ['./gente.js', 'makeGente'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { fondo: SOLO && !SOLO.includes('paisaje'), sombraTam: 64 }); E.seguir(V(0, 0, 9));
  await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M }); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (!SOLO || window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
}
// lo que falte en una prueba: suelo, un pinar ardiendo pintado y la caja de la marquesina (solo para juzgar encuadre y contraste)
function decorado() {
  if (!M.gasolinera) {
    const X = SIT.EXPLANADA, s = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(X.x1 - X.x0, X.z1 - X.z0).rotateX(-Math.PI / 2), 3.5), R.pbr('asfalto')); s.position.set((X.x0 + X.x1) / 2, 0, (X.z0 + X.z1) / 2); s.receiveShadow = true; scene.add(s);
    const q = SIT.MARQUESINA, b = new THREE.Mesh(new THREE.BoxGeometry(q.a, q.y1 - q.y0, q.f), new THREE.MeshStandardMaterial({ color: 0xe9e9e9, roughness: 0.5 })); b.position.set(q.x, (q.y0 + q.y1) / 2, q.z); b.castShadow = b.receiveShadow = true; scene.add(b);
  }
  if (!M.paisaje) { const c = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), 4), R.pbr('hierba_seca')); c.position.y = -0.03; c.receiveShadow = true; scene.add(c); }
  if (!M.fuego && !M.paisaje) {
    const k = document.createElement('canvas'); k.width = 1024; k.height = 512; const c = k.getContext('2d'), r = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    c.fillStyle = '#12160d'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 90; i++) { c.fillStyle = `rgb(${20 + r(i) * 18},${28 + r(i + 7) * 22},${14 + r(i + 3) * 10})`; c.beginPath(); c.ellipse(r(i) * 1024, 90 + r(i + 1) * 150, 50 + r(i + 2) * 50, 24 + r(i + 4) * 26, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 150; i++) { const x = r(i + 40) * 1024, h = 90 + r(i + 41) * 300, w = 10 + r(i + 42) * 26, l = c.createLinearGradient(0, 512, 0, 512 - h); l.addColorStop(0, 'rgba(255,190,70,0.9)'); l.addColorStop(0.5, 'rgba(255,120,20,0.75)'); l.addColorStop(1, 'rgba(220,60,0,0)'); c.fillStyle = l; c.beginPath(); c.moveTo(x - w, 512); c.quadraticCurveTo(x - w * 0.4, 512 - h * 0.6, x + (r(i) - 0.5) * 30, 512 - h); c.quadraticCurveTo(x + w * 0.6, 512 - h * 0.5, x + w, 512); c.fill(); }
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 20), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 9.6, -14); m.name = 'decorado'; scene.add(m);
  }
}

// ------------------------------------------------------------------ anclas para los rótulos (Vector3 del mundo; null si no hay)
function P(n) {
  if (n in SIT.LETRAS) return V(...SIT.LETRAS[n]);
  if (n === 'letrero') return V(SIT.MARQUESINA.x, (SIT.MARQUESINA.y0 + SIT.MARQUESINA.y1) / 2, SIT.MARQUESINA.z + SIT.MARQUESINA.f / 2);
  if (n === 'tu') return M.gente ? M.gente.ancla('tu') : V(SIT.SITIOS.P1[0], 1.25, SIT.SITIOS.P1[1]);
  if (n === 'poste') return V(SIT.POSTE.x, (SIT.POSTE.y0 + SIT.POSTE.y1) / 2, SIT.POSTE.z);
  if (n === 'tubo') return M.equipo ? M.equipo.ancla('tubo') : V(0, 0.1, 0.12);
  return null;
}
const borde = u => M.agua ? M.agua.borde(u) : V(-Math.cos(u * Math.PI) * SIT.COLA.r, Math.sin(u * Math.PI) * SIT.COLA.h, 0);   // el borde de la cola, de suelo a suelo: u de 0 (izquierda) a 1 (derecha)
const enCola = (ang, r) => M.agua ? M.agua.punto(ang, r) : V(Math.cos(ang) * SIT.COLA.r * r, Math.sin(ang) * SIT.COLA.h * r, 0);   // ang: 0 = derecha, π = izquierda; r: 0–1 del aparato al borde

// ------------------------------------------------------------------ la cámara
function hermite(t, get) {
  const K = KEYS, n = K.length; let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const t0 = K[i][0], h = K[i + 1][0] - t0, u = cl((t - t0) / h), u2 = u * u, u3 = u2 * u;
  const sl = j => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return get(K[b]).clone().sub(get(K[a])).multiplyScalar(1 / (K[b][0] - K[a][0])); };
  return get(K[i]).clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(sl(i), h * (u3 - 2 * u2 + u)).addScaledVector(get(K[i + 1]), -2 * u3 + 3 * u2).addScaledVector(sl(i + 1), h * (u3 - u2));
}
const lookAt = (p, tg, fov = 40) => [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov];
const apunta = (Q, foco, despl, fov) => { const D = foco.clone().sub(Q), dist = D.length(); D.normalize(); const U = V(0, 1, 0).addScaledVector(D, -D.y).normalize(); return lookAt(Q, foco.clone().addScaledVector(U, dist * despl * Math.tan(fov * Math.PI / 360)), fov); };
function camVec(t) { const s = hermite(t, k => V(k[3], k[4], 0)); return apunta(hermite(t, k => k[1]), hermite(t, k => k[2]), s.x, s.y); }

// ------------------------------------------------------------------ un fotograma
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  // sombras: 64 m en los planos de dron; 24 m (más finas) junto al aparato. El cambio cae en el rebobinado y en el estallido del agua, donde no se nota
  { const cerca = t > S.TB.reb0 + 0.35 && t < S.TB.abre + 0.2; E.sombraTam(cerca ? 24 : 64); E.seguir(cerca ? V(0, 0, 3) : V(0, 0, 9)); }
  for (const n of ['paisaje', 'gasolinera', 'equipo', 'gente', 'fuego', 'agua']) if (M[n]) M[n].set(t, cam);
}
function render3D(t) { update(t); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  const fo = sm(T.end - 0.3, T.end, t); if (fo > 0) { g.globalAlpha = fo; g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones de la toma (sin pintar)
function comprueba(paso = 0.05) {
  const out = { gente: [99, 0, ''], suelo: [99, 0], marquesina: [99, 0], tienda: [99, 0], poste: [99, 0], agua: [99, 0], vmin: [99, 0], vmax: [0, 0], giro: [0, 0] }; let a = null, da = null;
  const min = (k, d, t, x) => { if (d < out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2), ...(x === undefined ? [] : [x])]; }, caja = (c, x0, x1, y0, y1, z0, z1) => Math.hypot(Math.max(0, x0 - c.x, c.x - x1), Math.max(0, y0 - c.y, c.y - y1), Math.max(0, z0 - c.z, c.z - z1));
  const Q = SIT.MARQUESINA, D = SIT.TIENDA, O = SIT.POSTE;
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), d = V(v[3], v[4], v[5]).sub(c).normalize();
    const gente = M.gente ? M.gente.donde(t) : [['TU', ...(t < S.TB.reb0 ? SIT.SITIOS.P1 : SIT.SITIOS.PD)], ['B2', ...SIT.SITIOS.B2], ['B3', ...SIT.SITIOS.B3], ...SIT.SITIOS.curiosos.map((q, i) => ['C' + i, ...q])];
    for (const [n, x, z] of gente) min('gente', Math.hypot(c.x - x, c.y - cl(c.y, 0, 1.85), c.z - z), t, n);
    min('suelo', c.y - SIT.hT(c.x, c.z), t); min('marquesina', caja(c, Q.x - Q.a / 2, Q.x + Q.a / 2, 0, Q.y1, Q.z - Q.f / 2, Q.z + Q.f / 2), t);
    min('tienda', caja(c, D.x0, D.x1, 0, D.h, D.z0, D.z1), t); min('poste', caja(c, O.x - O.a / 2, O.x + O.a / 2, 0, O.y1, O.z - O.g / 2, O.z + O.g / 2), t); min('agua', c.z, t);
    if (a) { const s = c.distanceTo(a) / paso, w = Math.acos(cl(d.dot(da), -1, 1)) / paso * 180 / Math.PI; min('vmin', s, t); if (s > out.vmax[0]) out.vmax = [+s.toFixed(2), +t.toFixed(2)]; if (w > out.giro[0]) out.giro = [+w.toFixed(1), +t.toFixed(2)]; }
    a = c; da = d;
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, lookAt, apunta, V, proj, comprueba, P, borde, enCola, M, SIT, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: END }; S = makeEstado(T); KEYS = keysCamara(T, S.TB, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, borde, enCola, LIN, SIT }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'pavoreal: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
