// «¡SALE EL PRIMERO… Y SE DEJA A LA VÍCTIMA DENTRO!» — ANUNCIO DE BOMBERADOS (Adrián, ficha «LUNES 28» en Notion, vídeo 2: «No basta con pensar que estás preparado»), con el molde de los virales: un dron que no para, un solo sitio que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="salas,novato";' carga solo esos (lo demás, cajas); SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm, mx, kf } from './estado.js';
import { keysCamara, toma } from './camara.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.08, 900); scene.add(cam); scene.background = new THREE.Color(0.42, 0.56, 0.80);

const MODULOS = { patio: ['./patio.js', 'makePatio'], salas: ['./salas.js', 'makeSalas'], torre: ['./torre.js', 'makeTorre'], maniqui: ['./maniqui.js', 'makeManiqui'], novato: ['./novato.js', 'makeNovato'], veterana: ['./veterana.js', 'makeVeterana'], companeros: ['./companeros.js', 'makeCompaneros'], colchon: ['./colchon.js', 'makeColchon'], movil: ['./movil.js', 'makeMovil'] };          // el colchón, después de él: le pregunta dónde tiene las manos
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, LF, CONT = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, {}); await R.cargarCuerpos();
  // EL FOCO DE OBRA de su sala (sin sombra): lo sujeta el canto del panel del fondo (SIT.FOCO; el aparato lo pinta salas.js). Es el que deja leer la senda, que está a la sombra de los paneles
  const F = SIT.FOCO; LF = new THREE.SpotLight(0xffe0b4, window.FOCO ?? 34, 8.5, 0.86, 0.75, 1.6); LF.position.set(F.x, F.y, F.z); LF.target.position.set(...F.mira); LF.name = 'foco_de_obra'; scene.add(LF, LF.target);
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P }); if (M[n].G && !M[n].G.parent) scene.add(M[n].G); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
  try { const { makeContacto } = await import('./contacto.js'); CONT = makeContacto(THREE, { M, S, SIT, scene }); } catch (e) { if (!SOLO) throw e; }
}
// ------------------------------------------------------------------ lo que falte en una prueba, con cajas
const DEC = [];
function decorado() {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }), caja = (x0, x1, y0, y1, z0, z1, m, d = scene) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.castShadow = q.receiveShadow = true; d.add(q); return q; };
  const { SALA, xSala, PUERTA, ESQUINA, MANIQUI, senda, SENDA_ANCHO, META, COLCHON, CAJAS, ARCON, MOVIL, COMPAS, TORRE, LONA, PARQUE } = SIT, TB = S.TB;
  if (!M.patio) {
    caja(-60, 60, -0.3, 0, -60, 30, mat(0x8d8a84)); caja(META.x0, META.x1, 0, 0.004, META.z - 0.06, META.z + 0.06, mat(0xffffff)); caja(PARQUE.x0, PARQUE.x1, 0, PARQUE.alto, PARQUE.z - 12, PARQUE.z, mat(0xd8cfc0)); for (let i = 0; i < 4; i++) caja(PARQUE.x1 - 5.4 * i - 5, PARQUE.x1 - 5.4 * i - 0.7, 0, 4.4, PARQUE.z, PARQUE.z + 0.05, mat(0xb01812));
    for (const c of [CAJAS.novato, CAJAS.veterana]) caja(c.x - CAJAS.ancho / 2, c.x + CAJAS.ancho / 2, 0, CAJAS.alto, c.z - CAJAS.fondo / 2, c.z + CAJAS.fondo / 2, mat(0x2c3138));
  }
  if (!M.salas) {
    const p = mat(0xc9ab7c); for (const i of SALA.n) { const x = xSala(i), a = SALA.ancho / 2, g = SALA.grosor; caja(x - a - g, x - a, 0, SALA.alto, SALA.zf, 0, p); caja(x + a, x + a + g, 0, SALA.alto, SALA.zf, 0, p); caja(x - a, x + a, 0, SALA.alto, SALA.zf - g, SALA.zf, p); caja(x - a, x + PUERTA.x0, 0, SALA.alto, SALA.zi, 0, p); caja(x + PUERTA.x1, x + a, 0, SALA.alto, SALA.zi, 0, p); caja(x - a, x + a, 0, 0.006, SALA.zf, SALA.zi, mat(0xd9c39a)); if (i) caja(x + PUERTA.x0, x + PUERTA.x1, 0.02, 1.95, -0.06, -0.04, mat(0x556055)); }
    const n = 60, g = new THREE.BufferGeometry(), v = [], ix = []; for (let i = 0; i <= n; i++) { const q = senda(i / n), a = q.yaw * Math.PI / 180, dx = Math.cos(a) * SENDA_ANCHO / 2, dz = -Math.sin(a) * SENDA_ANCHO / 2; v.push(q.x - dx, 0.009, q.z - dz, q.x + dx, 0.009, q.z + dz); if (i < n) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(0x7a6242, { side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
    const l = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); l.position.y = 0.004; scene.add(l); DEC.push(t => { const q = S.linea(t); l.visible = q.a > 0.01; l.material.opacity = 0.55 * q.a; g.setDrawRange(0, Math.round(n * q.k) * 6); m.geometry === g && g.setDrawRange(0, Infinity); l.geometry.setDrawRange(0, Infinity); });
    const e = caja(ESQUINA.x - 0.35, ESQUINA.x + 0.35, 0, 0.012, ESQUINA.z - 0.35, ESQUINA.z + 0.35, mat(0x9b8a6c)); e.rotation.y = Math.PI / 4;
  }
  if (!M.torre) { caja(TORRE.x - TORRE.ancho / 2, TORRE.x + TORRE.ancho / 2, 0, TORRE.alto, TORRE.z - TORRE.fondo, TORRE.z, mat(0xa9583c)); const q = caja(LONA.x - LONA.ancho / 2, LONA.x + LONA.ancho / 2, -1, 0, LONA.z - 0.03, LONA.z, mat(0x16181d)), h = LONA.y1 - LONA.y0, letra = [[0.05, 0.20, 0.94, 0xff8a1e, 0.2], [0.25, 0.33, 0.9, 0xffffff, 0.35], [0.42, 0.80, 0.86, 0xffffff, 0.82], [0.84, 0.94, 0.4, 0xffc83d, 0.95]].map(([a, b, w, c, u]) => [u, caja(LONA.x - LONA.ancho * w / 2, LONA.x + LONA.ancho * w / 2, LONA.y1 - h * b, LONA.y1 - h * a, LONA.z, LONA.z + 0.04, new THREE.MeshBasicMaterial({ color: c }))]); DEC.push(t => { const k = Math.max(0.03, S.lona(t)); q.scale.y = h * k; q.position.y = LONA.y1 - h * k / 2; for (const [u, m] of letra) m.visible = k > u; }); }
  const sentado = (col, o = {}) => { const g = new THREE.Group(), m = mat(col, o); const c = (x0, x1, y0, y1, z0, z1) => caja(x0, x1, y0, y1, z0, z1, m, g); c(-0.19, 0.19, 0.05, 0.62, -0.24, 0.02); c(-0.18, -0.03, 0, 0.16, 0, 0.88); c(0.03, 0.18, 0, 0.16, 0, 0.88); const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12), m); h.position.set(0.03, 0.76, -0.04); g.add(h); scene.add(g); return g; }, pon = (g, s) => { g.position.set(s.x, s.y || 0, s.z); g.rotation.y = s.yaw * Math.PI / 180; };
  if (!M.maniqui) { pon(sentado(0xff7a18), MANIQUI); const f = sentado(0xffc83d, { transparent: true, opacity: 0.6, emissive: 0x8a6410 }); pon(f, ESQUINA); DEC.push(t => { const a = S.fantasma(t); f.visible = a > 0.01; f.traverse(o => { if (o.material) o.material.opacity = 0.62 * a; }); }); }
  const muneco = (col, casco) => { const g = new THREE.Group(), cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.1, 4, 12), mat(col)), ca = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), mat(casco)), na = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xe0a080)); cu.position.y = 0.79; ca.position.y = 1.68; na.position.set(0, 1.62, 0.16); for (const q of [cu, ca, na]) { q.castShadow = true; g.add(q); } scene.add(g); return g; };
  if (!M.novato) { const g = muneco(0x1d2536, 0xf2c81a); DEC.push(t => { const q = S.dondeNovato(t); pon(g, { ...q, y: t > TB.llega + 0.15 && t < TB.levanta + 0.2 ? -0.62 : t > TB.llegaNov && t < TB.cambio ? -0.28 : 0 }); }); }
  if (!M.veterana) { const g = muneco(0x1d2536, 0xc01818); DEC.push(t => { const Q = SIT.VETERANA, k = sm(TB.duelo - 0.75, TB.llegaVet, t), d = t < TB.levanta || t > TB.cambio; g.visible = d || t > TB.duelo - 0.8; pon(g, d ? Q.dentro : { x: mx(Q.espera.x, Q.caja.x, k), z: mx(Q.espera.z, Q.caja.z, k), yaw: mx(Q.espera.yaw, Q.caja.yaw, k), y: k > 0.98 ? -0.28 : 0 }); }); }
  if (!M.companeros) COMPAS.forEach((c, i) => { const g = muneco([0x2a3a5a, 0x1d2536, 0x26304a, 0x1d2536][i], 0xe8e6de); DEC.push(t => { const k = sm(TB.batalla - 0.35 + 0.1 * i, TB.llegaCompas - 0.3 + 0.1 * i, t); g.visible = t > TB.batalla - 0.4 && t < TB.cambio; pon(g, { x: mx(c.de[0], c.x, k), z: mx(c.de[1], c.z, k), yaw: c.yaw }); }); });
  if (!M.colchon) { const r = new THREE.Mesh(new THREE.CylinderGeometry(COLCHON.rollo, COLCHON.rollo, COLCHON.ancho, 24), mat(0xe9e4d8)), l = caja(-0.45, 0.45, 0, COLCHON.grueso, -COLCHON.largo / 2, COLCHON.largo / 2, mat(0xe9e4d8)), c = caja(-0.45, 0.45, 0, 1.24, -0.05, 0.05, mat(0xe9e4d8)); r.castShadow = true; scene.add(r); DEC.push(t => { const q = S.colchon(t), n = S.dondeNovato(t), a = n.yaw * Math.PI / 180; r.visible = q.fase === 'brazos' || q.fase === 'esquina'; c.visible = q.fase === 'cuelga'; l.visible = q.fase === 'vuela' || q.fase === 'suelo'; if (q.fase === 'esquina') { r.rotation.set(0, 0, 0); r.position.set(ESQUINA.x, 0.45, ESQUINA.z); } else { r.rotation.set(0, a, Math.PI / 2); r.position.set(n.x + 0.42 * Math.sin(a), 1.22, n.z + 0.42 * Math.cos(a)); } c.position.set(n.x + 0.42 * Math.sin(a), 0.64, n.z + 0.42 * Math.cos(a)); c.rotation.y = a; const k = q.fase === 'vuela' ? q.k : 1, d = COLCHON.suelo; l.position.set(mx(n.x, d.x, k), mx(0.8, 0.05, k), mx(n.z, d.z, k)); l.rotation.y = d.yaw * Math.PI / 180; }); }
  if (!M.movil) { caja(ARCON.x - ARCON.ancho / 2, ARCON.x + ARCON.ancho / 2, 0, ARCON.alto, ARCON.z - ARCON.fondo / 2, ARCON.z + ARCON.fondo / 2, mat(0xb01812)); const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x101418 }), p = new THREE.Mesh(new THREE.BoxGeometry(MOVIL.ancho, MOVIL.alto, 0.002), m), b = new THREE.Mesh(new THREE.BoxGeometry(MOVIL.ancho + 0.006, MOVIL.alto + 0.008, 0.008), mat(0x111111)); b.position.z = -0.0055; g.add(p, b); g.position.set(MOVIL.x, MOVIL.y, MOVIL.z); g.rotation.x = MOVIL.inclina * Math.PI / 180; scene.add(g); const C = { negro: 0x08090c, inicio: 0xff7a1a, solo: 0x12b5a6, duelo: 0x7a4cf0, batalla: 0xe8362a, preg1: 0x22b060, preg2: 0xb03030 }; DEC.push(t => m.color.setHex(C[S.app(t).b])); }
}

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t)
//  novatoCabeza · novatoPuno — vetCabeza · vetMano — maniqui (el pecho) · maniquiCabeza — fantasma (el pecho del que estaba SIEMPRE en la esquina) · esquina (el suelo) — colchon (el centro) — senda_0.25 (ese punto de la senda, en el suelo) — movil (centro de la pantalla) · opcion_A … opcion_D (el centro de esa opción en la pregunta) — compa_0 … compa_3 (cabeza) — lona
function P(n, t) {
  const { MANIQUI, ESQUINA, VETERANA, MOVIL, COMPAS, LONA } = SIT, pide = (m, k) => { const a = M[m] && M[m].ancla && M[m].ancla(k, t); return a ? V(...a) : null; };
  if (n.startsWith('novato')) { const s = S.dondeNovato(t), a = s.yaw * Math.PI / 180; return pide('novato', n === 'novatoPuno' ? 'puno' : 'cabeza') || (n === 'novatoPuno' ? V(s.x - 0.34 * Math.cos(a), 2.16, s.z + 0.34 * Math.sin(a)) : V(s.x, t > S.TB.llega + 0.15 && t < S.TB.levanta ? 1.24 : 1.88, s.z)); }
  if (n.startsWith('vet')) { const s = t < S.TB.levanta || t > S.TB.cambio ? VETERANA.dentro : VETERANA.caja; return pide('veterana', n === 'vetMano' ? 'mano' : 'cabeza') || (n === 'vetMano' ? V(s.x + 0.35, 1.1, s.z + 0.4) : V(s.x, 1.84, s.z)); }
  if (n === 'maniqui') return pide('maniqui', n) || V(MANIQUI.x - 0.12, 0.46, MANIQUI.z);
  if (n === 'maniquiCabeza') return pide('maniqui', n) || V(MANIQUI.x, 0.92, MANIQUI.z);
  if (n === 'fantasma') return V(ESQUINA.x + 0.08, 0.46, ESQUINA.z + 0.08);
  if (n === 'esquina') return V(ESQUINA.x, 0.02, ESQUINA.z);
  if (n === 'colchon') { const q = pide('colchon', n); if (q) return q; const s = S.dondeNovato(t), f = S.colchon(t).fase, d = SIT.COLCHON.suelo; return f === 'suelo' || f === 'vuela' ? V(d.x, 0.1, d.z) : V(s.x, f === 'cuelga' ? 0.7 : 1.2, s.z + 0.42); }
  if (n.startsWith('senda_')) { const q = SIT.senda(+n.slice(6)); return V(q.x, 0.02, q.z); }
  if (n === 'movil') return V(MOVIL.x, MOVIL.y, MOVIL.z);
  if (/^opcion_[A-D]$/.test(n)) { const i = 'ABCD'.indexOf(n[7]); return pide('movil', n) || V(MOVIL.x, MOVIL.y - 0.004 - 0.0165 * i, MOVIL.z); }
  if (/^compa_[0-3]$/.test(n)) { const c = COMPAS[+n[6]]; return pide('companeros', n) || V(c.x, 1.84, c.z); }
  if (n === 'lona') return V(LONA.x, (LONA.y0 + LONA.y1) / 2, LONA.z);
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  { const lona = sm(S.TB.marca, S.TB.marca + 0.5, t) * (1 - sm(S.TB.casa + 0.2, S.TB.casa + 1.0, t)); if (E.sombraTam) E.sombraTam(mx(13, 22, lona)); E.seguir(V(mx(0.35, 1.9, lona), mx(0.8, 9.5, lona), mx(0.2, -7.5, lona))); }      // la sombra buena, en la sala y el patio; con la oferta, en la torre
  for (const f of DEC) f(t);
  for (const k of Object.keys(MODULOS)) if (M[k] && M[k].set) M[k].set(t, cam);
  if (CONT) CONT.set(t);
}
async function render3D(t) { update(t); for (const k of Object.keys(MODULOS)) if (M[k] && M[k].listo) await M[k].listo(t); renderer.render(scene, cam); }
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}
window.renderAt = async t => { await render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 0.6); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, P, M, SIT, coste, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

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
  } catch (e) { window.failed = 'colchon: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
