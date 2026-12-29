// «¡QUE SE AHOGA! Y EL BOMBERO… LEYENDO CÓMO SE NADA» — ANUNCIO DE BOMBERADOS (Adrián, ficha «MIÉRCOLES 30» en Notion, vídeo 2: «¿Todavía no has entrado a jugar?»), con el molde de los virales: un dron que no para, un solo sitio que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · fondo.js (cielo y orilla) · agua.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="pantalan,el";' carga solo esos (lo demás, muñecos); SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm, mx, kf } from './estado.js';
import { keysCamara, toma } from './camara.js';
import { makeFondo } from './fondo.js';
import { makeAgua, sumerge } from './agua.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 900); scene.add(cam);

const MODULOS = { pantalan: ['./pantalan.js', 'makePantalan'], movil: ['./movil.js', 'makeMovil'], aro: ['./aro.js', 'makeAro'], el: ['./el.js', 'makeEl'], ahogado: ['./ahogado.js', 'makeAhogado'], nadadores: ['./nadadores.js', 'makeNadadores'], boyas: ['./boyas.js', 'makeBoyas'], vela: ['./vela.js', 'makeVela'], salpica: ['./salpica.js', 'makeSalpica'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, CONT = null, FO = null, AG = null;
async function build() {
  sumerge(THREE); E = await ponLuz(R, THREE, renderer, scene, {}); await R.cargarCuerpos();
  FO = await makeFondo(THREE, R, { E, renderer }); scene.add(FO.G); AG = await makeAgua(THREE, R, { scene, E, renderer, S, T, F: FO });
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, AG, FO }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
  try { const { makeContacto } = await import('./contacto.js'); CONT = makeContacto(THREE, { M, S, SIT, scene }); } catch (e) { console.log('> contacto: ' + e.message); }
}
// ------------------------------------------------------------------ lo que falte en una prueba, con muñecos
const DEC = [];
function decorado() {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const muneco = (col, casco) => { const g = new THREE.Group(), cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.05, 4, 12), mat(col)), ca = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 12), mat(casco)), na = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xe0a080)); cu.position.y = 0.77; ca.position.y = 1.66; na.position.set(0, 1.62, 0.14); for (const q of [cu, ca, na]) { q.castShadow = true; g.add(q); } scene.add(g); return g; };
  if (!M.el) { const g = muneco(0x14161a, 0xf4f1e6); DEC.push(t => { const q = S.dondeEl(t), a = q.y <= 0; g.position.set(q.x, a ? -0.15 : q.y, q.z); g.rotation.set(a ? Math.PI / 2 : 0, q.yaw * Math.PI / 180, 0, 'YXZ'); if (a) g.position.z += 0.8; }); }
  if (!M.ahogado) { const g = muneco(0x8a3030, 0x4a2c14); DEC.push(t => { const q = S.hombre(t); g.position.set(q.x, -1.45 + S.ola(q.x, q.z, t), q.z); }); }
  if (!M.nadadores) for (let i = 0; i < 5; i++) { const g = muneco(0x14161a, [0x22c5c0, 0xff8a1e, 0xe85aa0, 0x8a5af0, 0xb6e03a][i]); DEC.push(t => { const r = S.rival(i, t); if (r.fase === 'agua') { g.position.set(r.x, -0.15, r.z + 0.8); g.rotation.set(-Math.PI / 2, 0, 0); } else { g.position.set(SIT.BANCO.x, SIT.PAN.y - 0.65, SIT.BANCO.r[i]); g.rotation.set(0, -Math.PI / 2, 0); } }); }
}

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t)
//  elCabeza · elPie (la punta del pie que toca el agua) · elLibro — hombre (la cabeza) — rival_0 … rival_4 (cabeza) — boya_0 … boya_2 — movil — vela — tu (en el agua)
function P(n, t) {
  const pide = (m, k) => { const a = M[m] && M[m].ancla && M[m].ancla(k, t); return a ? V(...a) : null; };
  if (n.startsWith('el')) { const s = S.dondeEl(t); return pide('el', n) || (n === 'elPie' ? V(SIT.EL.borde.x, 0.1, SIT.EL.borde.z + 0.42) : n === 'elLibro' ? V(s.x - 0.1, s.y + 1.2, s.z + 0.35) : V(s.x, s.y + (s.y > 0 ? 1.78 : 0.25), s.z)); }
  if (n === 'tu') { const s = S.tu(t); return pide('el', 'elCabeza') || V(s.x, 0.2, s.z); }
  if (n === 'hombre') { const h = S.hombre(t); return pide('ahogado', 'hombre') || V(h.x, 0.30, h.z); }
  if (/^rival_[0-4]$/.test(n)) { const i = +n[6], r = S.rival(i, t); return pide('nadadores', n) || (r.fase === 'agua' ? V(r.x, 0.2, r.z) : V(SIT.BANCO.x, SIT.PAN.y + 0.90, SIT.BANCO.r[i])); }
  if (/^boya_[0-2]$/.test(n)) { const b = SIT.BOYAS[+n[5]]; return V(SIT.BOYA_X, 0.35, b.z); }
  if (n === 'movil') return V(SIT.MOVIL.x, SIT.MOVIL.y, SIT.MOVIL.z);
  if (n === 'vela') { const b = S.barco(t); return pide('vela', n) || V(b.x, SIT.VELA.y0 + SIT.VELA.alto / 2, b.z); }
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  { const q = sombraDe(t); E.sombraTam(q[3]); E.seguir(V(q[0], q[1], q[2])); }
  for (const f of DEC) f(t);
  for (const k of Object.keys(MODULOS)) if (M[k] && M[k].set) M[k].set(t, cam);
  if (CONT) CONT.set(t);
  FO.set(t, cam); const m = []; for (const k of Object.keys(MODULOS)) if (M[k] && M[k].espuma) m.push(...M[k].espuma(t, cam)); AG.set(t, cam, m);
}
// el mapa de sombras, donde se mira: [x, y, z, tamaño]
const sombraDe = t => { const TB = S.TB, K = [[0, [0.7, 0.7, -1.2, 9]], [TB.vuela4, [0.7, 0.7, -1.2, 9]], [TB.orilla, [0.2, 0.7, -4.2, 11]], [TB.lanza - 0.2, [0.7, 0.7, -1.2, 10]], [TB.solo, [-0.8, 0.5, -4.2, 13]], [TB.sube7, [-0.8, 0.5, -4.6, 13]], [TB.boya[0], [-2.2, 0.2, -8.5, 15]], [TB.llega, [-2.2, 0.2, -10.5, 13]], [TB.comenta, [-2.15, 0.2, -12.0, 9]], [TB.marca - 0.4, [-2.15, 0.2, -12.0, 9]], [TB.marca + 0.2, [SIT.VELA.x, 6.0, SIT.VELA.z, 20]], [TB.casa, [SIT.VELA.x, 6.0, SIT.VELA.z, 20]], [TB.casa + 0.7, [0.5, 0.7, -3.4, 13]], [T.end - 0.8, [0.7, 0.7, -1.2, 9]]]; return kf(t, K); };
async function render3D(t) { update(t); for (const k of Object.keys(MODULOS)) if (M[k] && M[k].listo) await M[k].listo(t); if (!window.SIN_REFLEJO) AG.refleja(scene, cam, Object.values(M).flatMap(m => m.sinReflejo || [])); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}
window.renderAt = async t => { await render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0834); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, P, M, SIT, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, get AG() { return AG; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: Math.floor((LIN[LIN.length - 1].end + (Q.cola ?? 1.2)) * 60) / 60, L: LIN }; window.END = T.end;           // el final, con la «cola» de video.json (scene.js pone siempre 1,2 s; render.sh y compose.py usan la cola): si no, el bucle no enlaza
    S = makeEstado(T); KEYS = keysCamara(T, S.TB, S, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, LIN, SIT, M, cam }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    console.log('> carga por módulo (ms): ' + JSON.stringify(coste));
    window.READY3D = true;
  } catch (e) { window.failed = 'nadar: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
