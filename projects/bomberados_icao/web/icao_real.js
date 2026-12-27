// «PIDEN UN KILO» — EL CÓDIGO ICAO (Adrián, ficha «MIERCOLES 30» en Notion, vídeo 1), con el molde de los dos virales: un dron que no para, fuego y agua grandes, una sola
// escena que se transforma. Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · pagina.js (dónde va cada letra) · luz.js · aire.js (mojado,
// luz del fuego y bruma) · helicoptero.js · descarga.js (el agua) · fuego.js · letras.js + coreo.js · bosque.js (pinos.js y pinos_lejos.js) · monte.js (terreno) · lejos.js (montes,
// palabras hasta el horizonte, banderas y cielo) · gente.js (los cuatro y la manguera) · camion.js · rotulos.js. Sin desenfoque, estelas ni brillos. TODO es función pura de t.
// Pruebas: INI='window.SOLO="heli,agua";' carga solo esos (lo demás, un decorado sencillo); SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm } from './estado.js';
import { keysCamara, toma } from './camara.js';
import { makeAire } from './aire.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.3, 6000); scene.add(cam); scene.background = new THREE.Color(0.32, 0.52, 0.86);

// ------------------------------------------------------------------ montaje, en este orden (aire necesita fuego y agua; el terreno, los pinos y los montes necesitan aire)
const MODULOS = { heli: ['./helicoptero.js', 'makeHelicoptero'], fuego: ['./fuego.js', 'makeFuego'], agua: ['./descarga.js', 'makeDescarga'], monte: ['./monte.js', 'makeMonte'], bosque: ['./bosque.js', 'makeBosque'], lejos: ['./lejos.js', 'makeLejos'], letras: ['./coreo.js', 'makeCoreo'], camion: ['./camion.js', 'makeCamion'], gente: ['./gente.js', 'makeGente'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, aire = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { sombraTam: 60 }); E.seguir(V(0, 0, 4)); await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (n === 'fuego') { S.BOCA = Array.from({ length: 13 }, (_, i) => { const t = S.TB.cae - 0.12 + 1.75 * i / 12, h = S.heli(t); if (M.heli) { M.heli.set(t, h); return [t, ...M.heli.ancla('carga')]; } return [t, h.pos[0], h.pos[1] - 2.7 - h.eslinga, h.pos[2]]; }); }
    if (n === 'monte') aire = makeAire(THREE, M);
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, aire, KEYS }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
}
// lo que falte en una prueba, con cajas: el terreno, los pinos, los cuatro y el camión
function decorado() {
  const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  if (!M.monte) { const g = new THREE.PlaneGeometry(280, 230, 200, 190).rotateX(-Math.PI / 2), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 65; p.setXYZ(i, x, SIT.hT(x, z), z); c.push(...(z > SIT.borde(x) ? [0.42, 0.33, 0.23] : SIT.enPagina(x, z) ? [0.07, 0.06, 0.055] : [0.16, 0.14, 0.09])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; scene.add(m); }
  if (!M.bosque) { const L = SIT.PINOS, m = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 14, 7).translate(0, 9.5, 0), mat(0x2a4a20), L.length), q = new THREE.Matrix4(); L.forEach((p, i) => m.setMatrixAt(i, q.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z))); m.frustumCulled = false; scene.add(m); }
  if (!M.gente) for (const g of Object.values(SIT.GENTE)) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.3, 4, 10), mat(0xe8b400)); m.position.set(g.x, SIT.hT(g.x, g.z) + 0.9, g.z); m.castShadow = true; scene.add(m); }
  if (!M.camion) { const c = SIT.CAMION, m = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.7, 7.2), mat(0xb01812)); m.position.set(c.x, SIT.hT(c.x, c.z) + 1.75, c.z); m.rotation.y = c.yaw * Math.PI / 180; m.castShadow = true; scene.add(m); }
}

// ------------------------------------------------------------------ anclas para los rótulos (Vector3 del mundo en el instante t; null si no hay)
//  heli · costado (la K pintada) · pesa (centro del hierro) · cubo · iker (la cabeza) · radio (la emisora) · caida (donde rompe el agua) · pagina (centro de la ladera) · camion
function P(n, t) {
  const h = S.heli(t), c = V(...h.pos);
  if (n === 'heli') return c;
  if (n === 'costado') return M.heli ? V(...M.heli.ancla('costadoI')) : c;
  if (n === 'pesa' || n === 'cubo') return M.heli ? V(...M.heli.ancla('carga')).add(V(0, -3.1, 0)) : c.add(V(0, -8.4, 0));
  if (n === 'iker') return M.gente && M.gente.ancla ? V(...M.gente.ancla('cabeza', t)) : V(SIT.GENTE.iker.x, 1.75, SIT.GENTE.iker.z);
  if (n === 'radio') return M.gente && M.gente.ancla ? V(...M.gente.ancla('radio', t)) : V(SIT.GENTE.iker.x, 1.6, SIT.GENTE.iker.z);
  if (n === 'caida') return V(SIT.CAIDA.x, -8, SIT.CAIDA.z);
  if (n === 'pagina') return V(0, SIT.hT(0, -90), -90);
  if (n === 'camion') return V(SIT.CAMION.x, 2, SIT.CAMION.z);
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
const focos = t => SIT.FOCOS.map(p => ({ ...p, k: p.k * S.fuerza(p.g, t) }));                                       // siempre la misma lista y en el mismo orden: solo cambia la fuerza
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  E.sombraTam(60); E.seguir(V(2, 0, 4)); if (aire) aire.set(t, sm(T.tu, T.elite, t));
  if (M.heli) { M.heli.G.visible = S.heliVisible(t); if (M.heli.G.visible) M.heli.set(t, S.heli(t)); }
  for (const n of ['monte', 'bosque', 'lejos', 'letras', 'camion', 'gente']) if (M[n]) M[n].set(t, cam);
  if (M.agua) { const e = S.agua(t); M.agua.G.visible = !!e; if (e) M.agua.set(t, e, cam); }
  if (M.fuego) M.fuego.set(t > T.nivel ? t - T.end : t, { focos: focos(t), humo: S.humo(t), pavesas: S.pavesas(t), viento: SIT.VIENTO }, cam);
}
function render3D(t) { update(t); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones de la toma (sin pintar)
function comprueba(paso = 1 / 30) {
  const out = { gente: [99, 0, ''], suelo: [99, 0], camion: [99, 0], heli: [99, 0], pino: [99, 0], vmin: [99, 0], vmax: [0, 0], giro: [0, 0] }; let a = null, da = null; const C = SIT.CAMION, cy = Math.cos(C.yaw * Math.PI / 180), sy = Math.sin(C.yaw * Math.PI / 180);
  const min = (k, d, t, x) => { if (d < out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2), ...(x === undefined ? [] : [x])]; };
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), d = V(v[3], v[4], v[5]).sub(c).normalize();
    for (const [n, q] of Object.entries(SIT.GENTE)) min('gente', Math.hypot(c.x - q.x, c.y - cl(c.y, 0, 1.9), c.z - q.z), t, n);
    min('suelo', c.y - SIT.hT(c.x, c.z), t); { const x = c.x - C.x, z = c.z - C.z, u = x * cy - z * sy, w = x * sy + z * cy; min('camion', Math.hypot(Math.max(0, Math.abs(u) - 1.25), Math.max(0, c.y - 3.2), Math.max(0, Math.abs(w) - 3.6)), t); }
    if (S.heliVisible(t)) min('heli', c.distanceTo(V(...S.heli(t).pos)), t);
    for (const p of SIT.PINOS) if (p.z > -45) { const y = c.y - p.y, al = 17.6 * p.s; if (y < al + 2) min('pino', Math.max(0, Math.hypot(c.x - p.x, c.z - p.z) - 2.4 * p.s * cl(1.15 - y / al, 0, 1)), t); }
    if (a) { const s = c.distanceTo(a) / paso, w = Math.acos(cl(d.dot(da), -1, 1)) / paso * 180 / Math.PI; min('vmin', s, t); if (s > out.vmax[0]) out.vmax = [+s.toFixed(2), +t.toFixed(2)]; if (w > out.giro[0]) out.giro = [+w.toFixed(1), +t.toFixed(2)]; }
    a = c; da = d;
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, comprueba, P, M, SIT, coste, get aire() { return aire; }, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: END }; S = makeEstado(T); KEYS = keysCamara(T, S.TB, S, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, LIN, SIT, M, cam }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'icao: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
