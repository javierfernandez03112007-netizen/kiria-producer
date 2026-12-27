// «LE CORTAN EL AGUA» — EL PTT DE LA RADIO (Adrián, ficha «JUEVES 31» en Notion, vídeo 1), con el molde de los dos virales: un dron que no para, fuego y agua grandes, una sola escena que
// se transforma. Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS). Sin desenfoque, estelas ni brillos.
// TODO es función pura de t. Pruebas: INI='window.SOLO="torre,fuego";' carga solo esos (lo demás, cajas); SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm } from './estado.js';
import { keysCamara, toma } from './camara.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.3, 6000); scene.add(cam); scene.background = new THREE.Color(0.32, 0.52, 0.86);

// ------------------------------------------------------------------ montaje, en este orden (el agua necesita la escala; las voces, al héroe y a los de abajo)
const MODULOS = { torre: ['./torre.js', 'makeTorre'], ciudad: ['./ciudad.js', 'makeCiudad'], cerro: ['./cerro.js', 'makeCerro'], lona: ['./lona.js', 'makeLona'], escala: ['./escala.js', 'makeEscala'], heroe: ['./heroe.js', 'makeHeroe'], abajo: ['./abajo.js', 'makeAbajo'], fuego: ['./fuego.js', 'makeFuego'], agua: ['./agua.js', 'makeAgua'], voces: ['./voces.js', 'makeVoces'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, { sombraTam: 60 }); await R.cargarCuerpos();
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
}
// lo que falte en una prueba, con cajas
const DEC = [];
function decorado() {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }), caja = (x0, x1, y0, y1, z0, z1, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.castShadow = q.receiveShadow = true; scene.add(q); return q; };
  const barra = (a, b, r, m) => { const A = V(...a), B = V(...b), q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m); q.position.copy(A).add(B).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); q.castShadow = true; scene.add(q); return q; };
  const { TORRE: O, HUECOS, CESTA: C, HEROE, MONITOR, BLANCO, BOMBA: B, OPERADOR, ESCALA: L, PUNTA, CALLE, CASA, LONA, CERRO, REPE, yPlanta, TECHO } = SIT;
  if (!M.torre) { caja(O.x0, O.x1, 0, TECHO, O.z0, O.z1 - 0.05, mat(0x35506a)); for (let i = 1; i <= 13; i++) caja(O.x0, O.x1, yPlanta(i) - 0.45, yPlanta(i) + 0.35, -0.1, 0.02, mat(0x8a97a3)); for (let x = O.x0; x <= O.x1 + 0.01; x += O.modulo) caja(x - 0.05, x + 0.05, 5, TECHO, -0.05, 0.1, mat(0xb9c1c8)); for (const h of HUECOS) caja(h.x0, h.x1, h.y0, h.y1, -0.06, 0.03, mat(0x120c08)); }
  if (!M.ciudad) {
    caja(-60, 400, -0.5, 0, CALLE.acera, CALLE.calz, mat(0x4c4d50)); caja(-60, 400, -0.5, CALLE.bordillo, -40, CALLE.acera, mat(0xa9a297)); caja(-60, 400, -0.5, CALLE.bordillo, CALLE.calz, CALLE.acera2, mat(0xa9a297)); caja(-200, 700, -0.6, -0.02, -300, 300, mat(0x77756c));
    caja(CASA.x0, CASA.x1, 0, CASA.alto, CASA.z0, CASA.z1, mat(0xb98d6a)); for (let i = 0; i < 9; i++) caja(CASA.x1 + 1 + i * 16, CASA.x1 + 16 + i * 16, 0, 15 + 9 * SIT.h1(i), -17, 0, mat([0xa98866, 0xbfb09a, 0x9b6b52][i % 3])); for (let i = 0; i < 13; i++) caja(-20 + i * 16, -5 + i * 16, 0, 15 + 9 * SIT.h1(i + 20), CALLE.acera2, CALLE.acera2 + 15, mat([0xa98866, 0xbfb09a, 0x9b6b52][(i + 1) % 3]));
  }
  if (!M.lona) {
    const l = caja(LONA.x - 0.1, LONA.x, LONA.y0, LONA.y1, LONA.z0, LONA.z1, mat(0xffc400)); l.name = 'lona'; DEC.push(t => { const k = Math.max(0.02, S.lona(t)); l.scale.y = k; l.position.y = LONA.y1 - (LONA.y1 - LONA.y0) * k / 2; });
  }
  if (!M.cerro) { const c = new THREE.Mesh(new THREE.ConeGeometry(CERRO.r, CERRO.y * 1.25, 40, 1), mat(0x5d6b3c)); c.position.set(CERRO.x, CERRO.y * 0.5, CERRO.z); scene.add(c); for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) barra([REPE.x + a, REPE.y - 2, REPE.z + b], [REPE.x + a * 0.15, REPE.y + REPE.alto, REPE.z + b * 0.15], 0.2, mat(0xcc2a1c)); for (let i = 1; i < 9; i++) { const k = 2 * (1 - 0.85 * i / 9), y = REPE.y + REPE.alto * i / 9; caja(REPE.x - k, REPE.x + k, y - 0.1, y + 0.1, REPE.z - k, REPE.z + k, mat(i % 2 ? 0xffffff : 0xcc2a1c, { wireframe: false })); } }
  if (!M.escala) { const c = caja(C.x - C.ancho / 2, C.x + C.ancho / 2, C.y - 0.1, C.y + 0.75, C.z - C.largo / 2, C.z + C.largo / 2, mat(0xc02318, { transparent: true, opacity: 0.9 })); void c; barra([L.x + 0.5, L.base + 0.4, L.z], [PUNTA.x, PUNTA.y, PUNTA.z], 0.38, mat(0xd8dadb)); caja(L.x0, L.x1, 0.5, 2.0, L.z - L.ancho / 2, L.z + L.ancho / 2, mat(0xb01812)); caja(L.x1 - 2.2, L.x1, 0.5, 3.1, L.z - 1.25, L.z + 1.25, mat(0xb01812)); caja(L.x - 1, L.x + 1, 2, L.base, L.z - 1, L.z + 1, mat(0x9a9a9a)); barra([MONITOR.x, MONITOR.y - 0.2, MONITOR.z + 0.2], [MONITOR.x + 0.2, MONITOR.y + 0.15, MONITOR.z - 0.5], 0.07, mat(0x222222)); }
  if (!M.abajo) { caja(B.x0, B.x1, 0.4, B.alto, B.z - B.ancho / 2, B.z + B.ancho / 2, mat(0xb01812)); caja(B.x0 - 0.04, B.x0, 0.7, 2.6, B.z - 1.0, B.z + 1.0, mat(0xb9bec2)); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 1.25, 4, 10), mat(0x1d2740)); m.position.set(OPERADOR.x, 0.9, OPERADOR.z); m.castShadow = true; scene.add(m); }
  if (!M.heroe) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.2, 4, 12), mat(0xc9a45c)), h = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mat(0xe8b400)), r = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.065), mat(0x111111)); m.position.set(HEROE.x, C.y + 0.86, HEROE.z); h.position.set(HEROE.x, C.y + 1.68, HEROE.z); r.position.set(SIT.RADIO.x, SIT.RADIO.y, SIT.RADIO.z); for (const o of [m, h, r]) { o.castShadow = true; scene.add(o); } const p = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.045, 0.03), mat(0xff7a1a)); p.position.set(SIT.RADIO.x - 0.022, SIT.RADIO.y + 0.03, SIT.RADIO.z); scene.add(p); const bs = [m, h, r, p].map(o => o.position.clone()); DEC.push(t => { const d = S.cesta(t).d; [m, h, r, p].forEach((o, i) => o.position.set(bs[i].x + d[0], bs[i].y + d[1], bs[i].z + d[2])); }); }
  if (!M.fuego) for (const h of HUECOS) { const g = new THREE.ConeGeometry(1.5, 5, 14).translate(0, 2.5, 0), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff7a10, transparent: true, opacity: 0.75 })); m.position.set((h.x0 + h.x1) / 2, h.y0 + 0.3, 0.6); scene.add(m); DEC.push(t => { const k = S.fuego(t); m.scale.set(0.8 + 0.2 * k, k, 0.7 + 0.8 * k); }); }
  if (!M.agua) { const b = barra([MONITOR.x + 0.2, MONITOR.y + 0.15, MONITOR.z - 0.5], [BLANCO.x, BLANCO.y, BLANCO.z], 0.09, new THREE.MeshBasicMaterial({ color: 0xeaf6ff })); DEC.push(t => { b.visible = S.chorro(t) > 0.02; b.scale.set(S.chorro(t), 1, S.chorro(t)); }); }
}

// ------------------------------------------------------------------ anclas para rótulos, voces y agua (Vector3 del mundo en el instante t)
//  cabeza · boca · radio · ptt (el botón) · antena: el bombero de la cesta — operador · radioAbajo · palanca: el de la bomba — canon (punta del cañón) · cesta — blanco — noSuelo — repe (la torre) · repeAlto — otro — lona
function P(n, t) {
  const { CESTA: C, HEROE: H, RADIO: Q, OPERADOR: O, MONITOR: N, BLANCO: B, REPE, LONA: L } = SIT, c = S.cesta(t).d, enCesta = (x, y, z) => V(x + c[0], y + c[1], z + c[2]);
  if (['cabeza', 'boca', 'radio', 'ptt', 'antena'].includes(n)) { const a = M.heroe && M.heroe.ancla && M.heroe.ancla(n, t); if (a) return V(...a); return n === 'cabeza' ? enCesta(H.x, C.y + 1.86, H.z) : n === 'boca' ? enCesta(H.x, C.y + 1.58, H.z - 0.12) : n === 'antena' ? enCesta(Q.x, Q.y + 0.24, Q.z) : enCesta(Q.x - (n === 'ptt' ? 0.03 : 0), Q.y + (n === 'ptt' ? 0.03 : 0), Q.z); }
  if (['operador', 'radioAbajo', 'palanca'].includes(n)) { const a = M.abajo && M.abajo.ancla && M.abajo.ancla(n, t); if (a) return V(...a); return n === 'operador' ? V(O.x, 1.85, O.z) : n === 'radioAbajo' ? V(O.x - 0.2, 1.6, O.z) : V(SIT.PALANCA.x, SIT.PALANCA.y, SIT.PALANCA.z); }
  if (n === 'canon') { const a = M.escala && M.escala.boca && M.escala.boca(t); return a ? V(...a.p) : enCesta(N.x + 0.2, N.y + 0.15, N.z - 0.5); }
  if (n === 'cesta') return enCesta(C.x, C.y + 0.6, C.z);
  if (n === 'blanco') return V(B.x, B.y, B.z);
  if (n === 'noSuelo') return V(SIT.NOCAE.x, 0.8, SIT.NOCAE.z);
  if (n === 'repe') return V(REPE.x, REPE.y + REPE.alto * 0.55, REPE.z);
  if (n === 'repeAlto') return V(REPE.x, REPE.y + REPE.alto, REPE.z);
  if (n === 'otro') return V(SIT.OTRO.x, 3.4, SIT.OTRO.z);
  if (n === 'lona') return V(L.x, (L.y0 + L.y1) / 2, (L.z0 + L.z1) / 2);
  return null;
}

// ------------------------------------------------------------------ un fotograma
// en el retrato (frases 3–6) el dron sigue el vaivén de la cesta: si no, con el zoom, la emisora se saldría del cuadro
const sigue = t => sm(T.no3, T.boton, t) * (1 - sm(T.dure + 0.2, T.ahora3 + 0.3, t));
const camVec = t => { const c = toma(KEYS, t), w = sigue(t), d = w > 0 ? S.cesta(t).d : [0, 0, 0]; return [...c.p.map((v, i) => v + w * d[i]), ...c.f.map((v, i) => v + w * d[i]), c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  // la sombra buena (mapa de 4096) sigue a lo que se mira: la cesta y la calle (54 m) o la emisora de cerca (14 m)
  const cerca = sm(T.boton - 0.5, T.boton, t) * (1 - sm(T.dure, T.ahora3 - 0.2, t)); E.sombraTam(cerca > 0.5 ? 16 : 56); E.seguir(cerca > 0.5 ? V(2, 19, 4) : V(8, 9, 5));
  for (const f of DEC) f(t);
  for (const n of Object.keys(MODULOS)) if (M[n] && M[n].set) M[n].set(t, cam);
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
  const out = { gente: [99, 0], radio: [99, 0], cesta: [99, 0], escala: [99, 0], torre: [99, 0], camion: [99, 0], suelo: [99, 0], vmin: [99, 0], vmax: [0, 0], giro: [0, 0], zoom: [0, 0] }; let a = null, da = null, fa = 0;
  const min = (k, d, t) => { if (d < out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2)]; }, caja = (c, x0, x1, y0, y1, z0, z1) => Math.hypot(Math.max(x0 - c.x, 0, c.x - x1), Math.max(y0 - c.y, 0, c.y - y1), Math.max(z0 - c.z, 0, c.z - z1));
  const { TORRE: O, CESTA: C, HEROE: H, OPERADOR: OP, ESCALA: L, PUNTA: U, BOMBA: B } = SIT, seg = (c, p, q) => { const d = q.clone().sub(p), k = cl(c.clone().sub(p).dot(d) / d.lengthSq()); return c.distanceTo(p.clone().addScaledVector(d, k)); };
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), d = V(v[3], v[4], v[5]).sub(c).normalize();
    min('gente', Math.min(seg(c, V(H.x, C.y, H.z), V(H.x, C.y + 1.85, H.z)) - 0.25, seg(c, V(OP.x, 0, OP.z), V(OP.x, 1.8, OP.z)) - 0.25), t); min('radio', c.distanceTo(P('radio', t)), t);
    min('cesta', caja(c, C.x - 0.65, C.x + 0.65, C.y - 0.2, C.y + 1.1, C.z - 1.15, C.z + 1.15), t); min('escala', seg(c, V(L.x + 0.5, L.base + 0.4, L.z), V(U.x, U.y, U.z)) - 0.45, t); min('torre', caja(c, O.x0, O.x1, 0, SIT.TECHO, O.z0, O.z1), t);
    min('camion', Math.min(caja(c, B.x0, B.x1, 0, B.alto, B.z - 1.25, B.z + 1.25), caja(c, L.x0, L.x1, 0, 3.2, L.z - 1.25, L.z + 1.25)), t); min('suelo', c.y, t);
    if (a) { const s = c.distanceTo(a) / paso, w = Math.acos(cl(d.dot(da), -1, 1)) / paso * 180 / Math.PI, z = Math.abs(Math.log(v[6] / fa)) / paso; min('vmin', s, t); if (s > out.vmax[0]) out.vmax = [+s.toFixed(2), +t.toFixed(2)]; if (w > out.giro[0]) out.giro = [+w.toFixed(1), +t.toFixed(2)]; if (z > out.zoom[0]) out.zoom = [+z.toFixed(2), +t.toFixed(2)]; }
    a = c; da = d; fa = v[6];
  }
  return out;
}

window.renderAt = async t => { render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.0); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, comprueba, P, M, SIT, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

(async () => {
  try {
    while (!_r2d) await new Promise(r => setTimeout(r, 30));
    await document.fonts.ready;
    LIN = await (await fetch('../tiempos.json')).json();
    T = { ...CUE, end: Math.floor(END * 60) / 60 }; S = makeEstado(T); KEYS = keysCamara(T, S.TB, S, V);
    await build(); await R.listo();
    if (!SOLO || SOLO.includes('rotulos')) try { const { makeRotulos } = await import('./rotulos.js'); ROT = makeRotulos(RH = { g, txt, rr, proj, W2, H2, T, S, P, LIN, SIT, M, cam }); } catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta rotulos: ' + e.message); }
    update(0); renderer.compile(scene, cam);
    window.READY3D = true;
  } catch (e) { window.failed = 'ptt: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
