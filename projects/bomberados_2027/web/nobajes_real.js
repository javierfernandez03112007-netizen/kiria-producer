// «¡NO TE BAJES, BOMBERO, QUE TE FALTA UN PISO PARA SALVARLA!» — ANUNCIO DE BOMBERADOS para fin de año (Adrián, ficha «MARTES 29» en Notion, vídeo 2: «El 1 de enero no tienes que empezar de cero»), con el molde de los virales: un dron que no para, un solo sitio que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="torre,novato";' carga solo esos (lo demás, cajas); SOLO="todo" carga lo que haya sin protestar por lo que falte.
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

const MODULOS = { patio: ['./patio.js', 'makePatio'], torre: ['./torre.js', 'makeTorre'], escala: ['./escala.js', 'makeEscala'], novato: ['./novato.js', 'makeNovato'], veterana: ['./veterana.js', 'makeVeterana'], companeros: ['./companeros.js', 'makeCompaneros'], movil: ['./movil.js', 'makeMovil'], confeti: ['./confeti.js', 'makeConfeti'], oro: ['./oro.js', 'makeOro'], colgado: ['./colgado.js', 'makeColgado'] };      // la torre trae la lona y la pancarta · oro: los peldaños que ya tenía subidos · colgado: el de la cuerda, delante de la oferta
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, CONT = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, {}); await R.cargarCuerpos();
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
  const { TORRE: Q, planta, VENTANA: W, NUM, LONA, PANCARTA: PA, ESCALA: L, EJES, enEscala, sPeldano, CAMION: CM, CERO, ARCON, MOVIL, CAJAS, NOVATO, VICTIMA, COMPAS } = SIT, TB = S.TB;
  const num = (txt, w, h, col, fondo = null) => { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const x = c.getContext('2d'); if (fondo) { x.fillStyle = fondo; x.fillRect(0, 0, 256, c.height); } x.fillStyle = '#fff'; x.font = `${c.height * 1.02}px Bebas`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, c.height * 0.55); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true })); };
  if (!M.patio) {
    caja(-90, 90, -0.3, 0, -120, 40, mat(0x8d8a84)); for (let i = -6; i < 10; i++) { caja(i * 3 - 0.05, i * 3 + 0.05, 0, 0.01, -24, -12, mat(0xe8e6de)); if (h(i) > 0.4) caja(i * 3 + 0.6, i * 3 + 2.4, 0, 1.4, -23, -18.6, mat([0xb01812, 0x2a4a7a, 0xd8d6ce, 0x33363a][(i + 6) % 4])); } for (let i = 0; i < 14; i++) { const x = -40 + i * 6.5, z = -36 - 8 * h(i); const a = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), mat(0x51692c)); a.position.set(x, 3.4, z); a.castShadow = true; scene.add(a); } caja(-30, 26, 0, 6, -64, -50, mat(0xc9b79a));
    const o = num('0', CERO.ancho, CERO.largo, 0xf2f0e6); o.rotation.x = -Math.PI / 2; o.position.set(CERO.x, 0.012, CERO.z); scene.add(o);
    for (const c of [CAJAS.novato, CAJAS.rival]) caja(c.x - CAJAS.ancho / 2, c.x + CAJAS.ancho / 2, 0, CAJAS.alto, c.z - CAJAS.fondo / 2, c.z + CAJAS.fondo / 2, mat(0x2c3138));
  }
  if (!M.torre) {
    const p = mat(0xa9583c), b = 0.4, pil = [[Q.x0, W.x0], [W.x1, Q.x1]]; for (const [a, c] of pil) caja(a, c, 0, Q.alto, -b, 0, p); for (let i = 0; i < Q.n; i++) { const y = planta(i); caja(W.x0, W.x1, y + (i ? W.y1 : 2.3), y + Q.planta + (i < Q.n - 1 ? W.y0 : Q.alto - Q.planta * Q.n), -b, 0, p); if (!i) caja(W.x0, W.x1, 0, 2.3, -0.2, -0.1, mat(0x4a5058)); } caja(Q.x0, Q.x1, 0, Q.alto, -Q.fondo, -Q.fondo + 0.3, mat(0x3a2c26)); caja(Q.x1 - 0.3, Q.x1, 0, Q.alto, -Q.fondo, -b, p); for (let i = 0; i < Q.n; i++) caja(Q.x0, Q.x1 - 0.3, planta(i) - 0.15, planta(i), -Q.fondo, -b, mat(0x6a6258));
    const C = { oro: 0xffb81c, rojo: 0xff2a1a, verde: 0x2fd35c }; for (let i = 1; i < 5; i++) { const f = caja(NUM.x - NUM.ancho / 2, NUM.x + NUM.ancho / 2, planta(i) + NUM.y - NUM.alto / 2, planta(i) + NUM.y + NUM.alto / 2, 0, 0.07, new THREE.MeshBasicMaterial({ color: 0x24262a })), q = num(String(i), NUM.ancho, NUM.alto, 0xffffff), k = num('✔', 0.6, 0.6, C.verde); q.position.set(NUM.x, planta(i) + NUM.y, 0.08); k.position.set(NUM.x - 0.95, planta(i) + NUM.y, 0.09); scene.add(q, k); DEC.push(t => { const n = S.num(i, t); f.material.color.setHex(n.on > 0.5 ? C[n.color] : 0x24262a); q.material.color.setHex(n.on > 0.5 ? (n.color === 'oro' ? 0x15100a : 0xffffff) : 0x6a6c70); k.visible = n.check > 0.02; k.scale.setScalar(Math.max(0.01, n.check)); }); }
    const q = caja(LONA.x - LONA.ancho / 2, LONA.x + LONA.ancho / 2, -1, 0, LONA.z - 0.03, LONA.z, mat(0x16181d)), H = LONA.y1 - LONA.y0, le = [[0.05, 0.20, 0.94, 0xff8a1e, 0.2], [0.25, 0.33, 0.9, 0xffffff, 0.35], [0.42, 0.80, 0.86, 0xffffff, 0.82], [0.84, 0.94, 0.4, 0xffc83d, 0.95]].map(([a, b2, w, c, u]) => [u, caja(LONA.x - LONA.ancho * w / 2, LONA.x + LONA.ancho * w / 2, LONA.y1 - H * b2, LONA.y1 - H * a, LONA.z, LONA.z + 0.04, new THREE.MeshBasicMaterial({ color: c }))]); DEC.push(t => { const k = Math.max(0.03, S.lona(t)); q.scale.y = H * k; q.position.y = LONA.y1 - H * k / 2; for (const [u, m] of le) m.visible = k > u; });
    const pc = num('2027', PA.ancho, PA.y1 - PA.y0, 0xffffff, '#c0392b'); pc.material.transparent = false; scene.add(pc); DEC.push(t => { const k = S.pancarta(t); pc.visible = k > 0.02; pc.scale.y = Math.max(0.02, k); pc.position.set(PA.x, PA.y1 - (PA.y1 - PA.y0) * k / 2, PA.z); });
  }
  const palo = (a, b, r, m, d = scene) => { const A = V(...a), D = V(...b).sub(A), q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, D.length(), 8), m); q.position.copy(A).addScaledVector(D, 0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), D.normalize()); q.castShadow = true; d.add(q); return q; };
  if (!M.escala) {
    const al = mat(0xd3d6d8, { metalness: 0.5, roughness: 0.45 }), a = L.ancho / 2; for (const s of [-1, 1]) { palo(enEscala(0, s * a), enEscala(EJES.L, s * a), 0.028, al); palo(enEscala(0, s * a, L.baranda), enEscala(EJES.L - 0.5, s * a, L.baranda), L.tubo, al); for (let i = 0; i < 38; i++) palo(enEscala(sPeldano(i), s * a), enEscala(sPeldano(i) + (i % 2 ? -0.3 : 0.3), s * a, L.baranda), 0.011, al); } for (let i = 0; i < 38; i++) palo(enEscala(sPeldano(i), -a), enEscala(sPeldano(i), a), L.peldano, al);
    const r = mat(0xb3241a); caja(CM.x0, CM.x1 - 2.6, 0.55, CM.techo, CM.z - CM.ancho / 2, CM.z + CM.ancho / 2, r); caja(CM.x1 - 2.5, CM.x1, 0.45, 2.95, CM.z - CM.ancho / 2, CM.z + CM.ancho / 2, r); for (const x of [CM.x0 + 1.6, CM.x0 + 3, CM.x1 - 1.4]) for (const s of [-1, 1]) { const q = palo([x, 0.5, CM.z + s * 1.0], [x, 0.5, CM.z + s * 1.3], 0.5, mat(0x18181a)); q.castShadow = true; } palo([L.P0[0], CM.techo, L.P0[2]], [L.P0[0], L.P0[1], L.P0[2]], 0.55, mat(0x8a8d90));
  }
  // muñecos: cápsula, casco, nariz y dos brazos de palo que se colocan cada fotograma
  const muneco = (col, casco, o = {}) => { const g = new THREE.Group(), m = mat(col, o), cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 1.0, 4, 12), m), ca = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), mat(casco, o)), na = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xe0a080, o)); cu.position.y = 0.75; ca.position.y = 1.62; na.position.set(0, 1.56, 0.16); for (const q of [cu, ca, na]) { q.castShadow = true; g.add(q); } const br = [1, -1].map(s => palo([s * 0.24, 1.32, 0], [s * 0.24, 0.72, 0], 0.055, m, g)); g.userData.brazo = (i, p) => { const A = V((i ? -1 : 1) * 0.24, 1.32, 0), D = V(...p).sub(A), l = D.length(), q = br[i]; q.scale.y = l / 0.6; q.position.copy(A).addScaledVector(D, 0.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), D.normalize()); }; scene.add(g); return g; }, pon = (g, p, yaw) => { g.position.set(...p); g.rotation.y = yaw * Math.PI / 180; };
  if (!M.novato) { const g = muneco(0x6b5735, 0xf2c81a), f = muneco(0xffc83d, 0xffd86a, { transparent: true, opacity: 0.65, emissive: 0x8a6410 }), bo = [0, 1].map(() => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.28), mat(0x1a1a1a)); scene.add(q); return q; }), base = enEscala(sPeldano(NOVATO.peldano), 0, 0.36); f.position.set(base[0], base[1] + 0.05, base[2]); f.rotation.y = -73 * Math.PI / 180; DEC.push(t => { const q = S.dondeNovato(t), a = S.fantasma(t); const p = [...q.p]; if (q.donde !== 'suelo') { p[0] += 0.33; p[1] += 0.08; } pon(g, p, q.yaw); f.visible = a > 0.01; f.traverse(o => { if (o.material) o.material.opacity = 0.65 * a; }); if (q.donde === 'suelo') { bo[0].visible = bo[1].visible = false; g.userData.brazo(1, t > TB.senala ? [-0.1, 1.95, -0.2] : [-0.3, 0.75, 0]); } else { bo[0].visible = bo[1].visible = true; g.userData.brazo(0, [0.24, 1.45, 0.42]); g.userData.brazo(1, [-0.24, 1.30, 0.42]); const c = S.cuento(t), n = c === null ? 0 : S.baja(c), b = c === null ? NOVATO.arriba : NOVATO.peldano; const ap = enEscala(sPeldano(b + Math.floor(n)), 0.10, 0.10), k = n - Math.floor(n), ai = enEscala(sPeldano(b - 1 + Math.floor(n) + 2 * k), -0.10, 0.10 + 0.16 * Math.sin(Math.PI * k)); const [x, y] = Math.floor(n) % 2 ? [ap, ai] : [ai, ap]; bo[0].position.set(...x); bo[1].position.set(...y); } }); }
  if (!M.veterana) { const g = muneco(0xff7a18, 0xc01818), Q0 = VICTIMA; DEC.push(t => { pon(g, [Q0.x, Q0.y, Q0.z], Q0.yaw); g.rotation.x = 0.35; g.userData.brazo(0, [0.62, 0.78, 0.62]); g.userData.brazo(1, [-0.2, 1.0, 0.45]); }); }
  if (!M.companeros) COMPAS.forEach((c, i) => { const g = muneco([0x2a3a5a, 0x1d2536, 0x26304a, 0x1d2536, 0x33302a][i], 0xe8e6de); DEC.push(t => { const { a, b, k } = S.dondeCompa(i, t), x = mx(a.x, b.x, k), z = mx(a.z, b.z, k); pon(g, [x, 0, z], mx(a.yaw, b.yaw, k)); const s = a === c.lejos ? 1 : 0; g.userData.brazo(0, s ? [0.35, 2.0, 0.1] : [0.3, 0.75, 0.05]); g.userData.brazo(1, s ? [-0.35, 2.0, 0.1] : [-0.3, 0.75, 0.05]); }); });
  if (!M.movil) { caja(ARCON.x - ARCON.ancho / 2, ARCON.x + ARCON.ancho / 2, 0, ARCON.alto, ARCON.z - ARCON.fondo / 2, ARCON.z + ARCON.fondo / 2, mat(0xb01812)); const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x101418 }), p = new THREE.Mesh(new THREE.BoxGeometry(MOVIL.ancho, MOVIL.alto, 0.002), m), b = new THREE.Mesh(new THREE.BoxGeometry(MOVIL.ancho + 0.006, MOVIL.alto + 0.008, 0.008), mat(0x111111)); b.position.z = -0.0055; g.add(p, b); g.position.set(MOVIL.x, MOVIL.y, MOVIL.z); g.rotation.x = MOVIL.inclina * Math.PI / 180; scene.add(g); const C = { negro: 0x08090c, inicio: 0xff7a1a, solo: 0x12b5a6, duelo: 0x7a4cf0, batalla: 0xe8362a, preg2: 0xb03030 }; DEC.push(t => m.color.setHex(C[S.app(t).b])); }
}
const h = i => SIT.h1(i);

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t)
//  novatoCabeza · novatoMano · novatoBota (la que está en el aire) — vetCabeza · vetMano — hueco (a medio camino entre la mano de ella y el casco de él) — num_1 … num_4 (centro del número) · ventana_1 … ventana_4 — cero (el 0 del suelo) — fantasma (el pecho del dorado) — movil · opcion_A … opcion_D — compa_0 … compa_4 (cabeza) — lona · pancarta · colgado (cabeza) · colgadoMovil
function P(n, t) {
  const { TORRE: Q, planta, VENTANA: W, NUM, LONA, PANCARTA, CERO, MOVIL, COMPAS, NOVATO, VICTIMA, enEscala, sPeldano } = SIT, pide = (m, k) => { const a = M[m] && M[m].ancla && M[m].ancla(k, t); return a ? V(...a) : null; };
  if (n.startsWith('novato')) { const k = { novatoCabeza: 'cabeza', novatoMano: 'mano', novatoBota: 'bota' }[n], s = S.dondeNovato(t); return pide('novato', k) || (k === 'cabeza' ? V(s.p[0] + (s.donde === 'suelo' ? 0 : 0.12), s.p[1] + 1.66, s.p[2]) : k === 'mano' ? V(s.p[0] - 0.3, s.p[1] + 1.9, s.p[2]) : V(s.p[0] + 0.1, s.p[1] - 0.15, s.p[2] + 0.1)); }
  if (n.startsWith('vet')) return pide('veterana', n === 'vetMano' ? 'mano' : 'cabeza') || (n === 'vetMano' ? V(2.62, 12.95, 0.62) : V(2.02, 13.95, 0.35));
  if (n === 'hueco') return P('vetMano', t).lerp(P('novatoCabeza', t), 0.5);
  if (/^num_[1-4]$/.test(n)) return V(NUM.x, planta(+n[4]) + NUM.y, 0.1);
  if (/^ventana_[1-4]$/.test(n)) return V(W.x, planta(+n[8]) + (W.y0 + W.y1) / 2, 0);
  if (n === 'cero') return V(CERO.x, 0.02, CERO.z);
  if (n === 'fantasma') return V(...enEscala(sPeldano(NOVATO.peldano) - 1.1, 0, 0.30));
  if (n === 'colgado' || n === 'colgadoMovil') return pide('colgado', n === 'colgado' ? 'cabeza' : 'movil');      // null si no está
  if (n === 'movil') return V(MOVIL.x, MOVIL.y, MOVIL.z);
  if (/^opcion_[A-D]$/.test(n)) { const i = 'ABCD'.indexOf(n[7]); return pide('movil', n) || V(MOVIL.x, MOVIL.y - 0.004 - 0.0165 * i, MOVIL.z); }
  if (/^compa_[0-4]$/.test(n)) { const i = +n[6], { a, b, k } = S.dondeCompa(i, t); return pide('companeros', n) || V(mx(a.x, b.x, k), 1.84, mx(a.z, b.z, k)); }
  if (n === 'lona') return V(LONA.x, (LONA.y0 + LONA.y1) / 2, LONA.z);
  if (n === 'pancarta') return V(PANCARTA.x, (PANCARTA.y0 + PANCARTA.y1) / 2, PANCARTA.z);
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); return [...c.p, ...c.f, c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  // la sombra buena (16 m), donde mira el dron: arriba, en la ventana y la escala; abajo, en el patio
  { const y = Math.max(1.0, Math.min(13.2, cam.position.y - 1.2)), lej = sm(6.5, 11, cam.position.z); if (E.sombraTam) E.sombraTam(mx(13, 24, lej)); E.seguir(V(mx(1.8, 1.2, lej), mx(y, 6, lej), 0.8)); }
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
  } catch (e) { window.failed = 'nobajes: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
