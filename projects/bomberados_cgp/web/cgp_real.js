// «¡ABAJO CORTAN LA LUZ… Y ARRIBA REVIENTAN LAS BOMBILLAS!» — EL NEUTRO EN LA CGP (Adrián, ficha «SABADO 2» en Notion, vídeo 1), con el molde de los virales: un dron que no para, una sola calle que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="edificio,novato";' carga solo esos (lo demás, cajas); SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, tiemposDe, cl, sm, mx, kf } from './estado.js';
import { keysCamara, toma } from './camara.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.3, 900); scene.add(cam);

const MODULOS = { edificio: ['./edificio.js', 'makeEdificio'], jardin: ['./jardin.js', 'makeJardin'], piso: ['./piso.js', 'makePiso'], calle: ['./calle.js', 'makeCalle'], zanja: ['./zanja.js', 'makeZanja'], ct: ['./ct.js', 'makeCT'], bombillas: ['./bombillas.js', 'makeBombillas'], novato: ['./novato.js', 'makeNovato'], veterana: ['./veterana.js', 'makeVeterana'], vecinos: ['./vecinos.js', 'makeVecinos'], letrero: ['./letrero.js', 'makeLetrero'], caja: ['./caja.js', 'makeCaja'] };          // la caja, la última: coloca las piezas en la mano de quien las tiene
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, LA, LB, CONT = null;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, window.HACIA ? { hacia: window.HACIA } : {}); await R.cargarCuerpos();
  // LA LUZ DE LAS VENTANAS sobre la calle (sin sombra): sale de la casa hacia fuera y hacia abajo. En A, blanca y a fogonazos; en B, cálida, y se va por tercios cuando se quitan las fases. No toca las fachadas (miran a la calle)
  LA = new THREE.DirectionalLight(0xffffff, 0); LA.position.set(0, 9, -8); LA.target.position.set(0, 0, 4); LA.name = 'luz_ventanas'; scene.add(LA, LA.target);
  // LA FAROLA de enfrente (sin sombra): cálida, alta y desde la acera de delante. Es la que deja leer las caras: con el cielo solo, al anochecer, quedaban a oscuras
  LB = new THREE.DirectionalLight(0xffd2a0, window.FAROLA ?? 1.5); LB.name = 'luz_farola'; scene.add(LB, LB.target);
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
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }), caja = (x0, x1, y0, y1, z0, z1, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(q); return q; };
  const { CASA: C, A, B, TEJADO, yPiso, xCol, NB, bombilla, TAPIA, ACERA, CALZADA, CAJA, HORNACINA, HUECO, PIEZA, CT, RUTA, NOVATO, VETERANA, NOVATO_B, ARCON, EN_ARCON, LETRERO: L } = SIT;
  if (!M.edificio) for (const [casa, col] of [[A, 0x8a5240], [B, 0xc9b999]]) {
    caja(casa.x - C.ancho / 2, casa.x + C.ancho / 2, 0, TEJADO + C.peto, C.z - C.fondo, C.z, mat(col));
    for (let c = 0; c < 3; c++) for (let f = 1; f <= C.n; f++) { const x = xCol(casa, c), y = yPiso(f), m = new THREE.MeshBasicMaterial({ color: 0xffffff }); caja(x - C.puerta.ancho / 2, x + C.puerta.ancho / 2, y, y + C.puerta.alto, C.z, C.z + 0.03, m); caja(x - C.balcon.ancho / 2, x + C.balcon.ancho / 2, y - C.balcon.losa, y, C.z, C.z + C.balcon.vuelo, mat(0xd8d2c6)); caja(x - C.balcon.ancho / 2, x + C.balcon.ancho / 2, y + C.balcon.baranda - 0.05, y + C.balcon.baranda, C.z + C.balcon.vuelo - 0.05, C.z + C.balcon.vuelo, mat(0x222222));
      DEC.push(t => { const l = S.lampara(casa.id, c, f, t), k = Math.pow(l.k, 0.6) * 0.62; m.color.setRGB(k + 0.03, k * mx(0.62, 1, l.blanco) + 0.035, k * mx(0.28, 1.05, l.blanco) + 0.05); }); }
  }
  if (!M.jardin) for (const [x0, x1] of [[-15, -4], [4, 15]]) caja(x0, x1, 0, TAPIA.alto, TAPIA.z - TAPIA.grosor, TAPIA.z, mat(0xb9a88c));
  if (!M.calle) { caja(-40, 40, -0.3, 0, -30, ACERA.z1, mat(0x9b958a)); caja(-40, 40, -0.5, CALZADA.y, ACERA.z1, 30, mat(0x3c3d40)); }
  if (!M.zanja) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0x38a8ff, depthTest: false })); p.renderOrder = 30; scene.add(p); DEC.push(t => { const q = S.pulso(t); p.visible = !!q && q.p < 1; if (q) p.position.set(...SIT.ruta(q.p)); }); }
  if (!M.caja) for (const [id, c] of [['A', SIT.CAJA_A], ['B', SIT.CAJA_B]]) {
    caja(c.x - HORNACINA.ancho / 2, c.x + HORNACINA.ancho / 2, 0, HORNACINA.alto, 1.7, 2.0, mat(0xa8977b)); caja(c.x - CAJA.ancho / 2, c.x + CAJA.ancho / 2, CAJA.y - CAJA.alto / 2, CAJA.y + CAJA.alto / 2, 1.9, 2.01, mat(0xdedbd0));
    for (const n of SIT.ORDEN) { const q = caja(c.x + HUECO[n] - PIEZA.ancho / 2, c.x + HUECO[n] + PIEZA.ancho / 2, CAJA.y - PIEZA.alto / 2, CAJA.y + PIEZA.alto / 2, 2.0, 2.0 + PIEZA.fondo, mat(n === 'N' ? 0x1f7ae0 : 0xf4f1ea)); DEC.push(t => { const f = S.fuera(id, n, t); q.visible = f < 0.5; if (id === 'B' && f >= 0.5 && t > S.TB.ensena + 0.6) { q.visible = true; q.position.set(ARCON.x + EN_ARCON[n], ARCON.alto + PIEZA.alto / 2, ARCON.z); } else q.position.set(c.x + HUECO[n], CAJA.y, 2.0 + PIEZA.fondo / 2); }); }
  }
  if (!M.ct) { caja(CT.x - CT.ancho / 2, CT.x + CT.ancho / 2, 0, CT.alto, CT.z - CT.fondo, CT.z, mat(0xb7b9b0)); const d = caja(CT.x - CT.puerta.ancho / 2, CT.x + CT.puerta.ancho / 2, 0.05, CT.puerta.alto, CT.z, CT.z + 0.04, mat(0x4d5a55)), e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0x38a8ff, depthTest: false })); e.position.set(...CT.estrella); e.renderOrder = 31; scene.add(e); DEC.push(t => { d.visible = S.puertas(t) < 0.5; e.visible = S.estrella(t) > 0.1; }); }
  if (!M.bombillas) { const I = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 24 * NB), m = new THREE.Matrix4(), c3 = new THREE.Color(); I.frustumCulled = false; scene.add(I); DEC.push(t => { let j = 0; for (const casa of [A, B]) for (let c = 0; c < 3; c++) for (let f = 1; f <= C.n; f++) for (let i = 0; i < NB; i++) { const e = casa === A ? S.estallidos.find(q => q.c === c && q.f === f && q.i === i) : null, a = e ? S.edadE(e, t) : -1, l = S.lampara(casa.id, c, f, t), g = a >= 0 && a < 0.12 ? 3.2 : a >= 0 ? 0.001 : 1; m.makeScale(g, g, g).setPosition(...bombilla(casa, c, f, i)); I.setMatrixAt(j, m); const v = S.volt(casa.id, c, f, t), k = Math.min(1, 0.05 + 0.9 * Math.pow(v / 230, 2)); c3.setRGB(k, k * mx(0.75, 1, l.blanco), k * mx(0.4, 1, l.blanco)); I.setColorAt(j, c3); j++; } I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; }); }
  const muneco = (col, casco) => { const g = new THREE.Group(), cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.1, 4, 12), mat(col)), ca = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), mat(casco)), na = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xe0a080)); cu.position.y = 0.79; ca.position.y = 1.68; na.position.set(0, 1.62, 0.16); g.add(cu, ca, na); scene.add(g); return g; }, pon = (g, s) => { g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw * Math.PI / 180; };
  if (!M.novato) { const g = muneco(0x1d2536, 0xf0f0ea); DEC.push(t => { const q = S.cuentoA(t); pon(g, q !== null ? (q < -0.7 ? NOVATO.caja : NOVATO.susto) : NOVATO_B); }); }
  if (!M.veterana) { const g = muneco(0x1d2536, 0xc01818); DEC.push(t => pon(g, t < S.TB.ensena - 0.1 ? VETERANA.caja : t < T.cgp ? VETERANA.ensena : VETERANA.pregunta)); caja(ARCON.x - ARCON.ancho / 2, ARCON.x + ARCON.ancho / 2, 0, ARCON.alto, ARCON.z - ARCON.fondo / 2, ARCON.z + ARCON.fondo / 2, mat(0xb01812)); }
  if (!M.vecinos) { for (const l of Object.values(SIT.VECINOS)) for (const [casa, c, f] of l) { const g = muneco(0x5a7a9a, 0x5a3a28); g.position.set(xCol(casa, c) + 0.5, yPiso(f), C.z + 0.55); } const g = muneco(0x5a7a9a, 0x5a3a28); g.position.set(SIT.PISO_VECINO.x, yPiso(2), SIT.PISO_VECINO.z); }
  if (!M.letrero) { const y = k => mx(L.y1, L.y0, k); for (const [a, b, w, c, n] of [[0, 0.26, 1, 0xff9a1a, 'marca'], [0.31, 0.38, 0.86, 0xffffff, 'lema'], [0.43, 0.83, 0.86, 0xffffff, 'precio'], [0.87, 1, 0.36, 0xffc83d, 'mes']]) { const m = new THREE.MeshBasicMaterial({ color: c }); caja(L.x - L.ancho * w / 2, L.x + L.ancho * w / 2, y(b), y(a), L.z - 0.1, L.z, m); DEC.push(t => { const k = S.letrero(t)[n]; m.color.setHex(c).multiplyScalar(0.06 + 0.94 * k); }); } }
}

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t)
//  novatoCabeza · novatoPieza (el neutro en su mano) · vetCabeza · vetPieza — cajaA · cajaB (centro) · huecoA_N … huecoB_T — piso (la lámpara) — col0B … col2B (el centro de la columna de pisos, a media altura) — pulso — ct (encima de la caseta) · estrella — pieza_N … pieza_T (en el arcón) — letrero
function P(n, t) {
  const { NOVATO, NOVATO_B, VETERANA, CAJA, CAJA_A, CAJA_B, ARCON, EN_ARCON, CT, LETRERO: L } = SIT, pide = (m, k) => { const a = M[m] && M[m].ancla && M[m].ancla(k, t); return a ? V(...a) : null; };
  if (n.startsWith('novato')) { const s = S.cuentoA(t) !== null ? NOVATO.susto : NOVATO_B; return pide('novato', n === 'novatoPieza' ? 'pieza' : 'cabeza') || (n === 'novatoPieza' ? V(s.x + 0.24, 1.32, s.z + 0.34) : V(s.x, 1.92, s.z)); }
  if (n.startsWith('vet')) { const s = t < S.TB.ensena - 0.1 ? VETERANA.caja : t < T.cgp ? VETERANA.ensena : VETERANA.pregunta; return pide('veterana', n === 'vetPieza' ? 'pieza' : 'cabeza') || (n === 'vetPieza' ? V(s.x - 0.2, 1.34, s.z + 0.34) : V(s.x, 1.86, s.z)); }
  if (n === 'cajaA' || n === 'cajaB') return V((n === 'cajaA' ? CAJA_A : CAJA_B).x, CAJA.y, CAJA.z);
  if (/^hueco[AB]_[NRST]$/.test(n)) return V(...SIT.hueco(n[5] === 'A' ? CAJA_A : CAJA_B, n[7]));
  if (n === 'piso') return V(...SIT.PISO_LAMPARA);
  if (/^col[012][AB]$/.test(n)) return V(SIT.xCol(SIT[n[4]], +n[3]), (SIT.yPiso(1) + SIT.TEJADO) / 2, SIT.CASA.z + 0.2);
  if (n === 'pulso') { const q = S.pulso(t); return q ? pide('zanja', 'pulso') || V(...SIT.ruta(q.p)) : null; }
  if (n === 'ct') return V(CT.x, CT.alto + 0.35, CT.z);
  if (n === 'estrella') return V(...CT.estrella);
  if (n === 'puntoEstrella') return pide('ct', n);
  if (/^pieza_[NRST]$/.test(n)) return pide('caja', n) || V(ARCON.x + EN_ARCON[n[6]], ARCON.alto + 0.14, ARCON.z);
  if (n === 'letrero') return V(L.x, (L.y0 + L.y1) / 2, L.z);
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); let g = 0; if (t > S.TB.pum && t < S.TB.pum + 0.8) g += Math.exp(-(t - S.TB.pum) / 0.14) * Math.sin((t - S.TB.pum) * 44) * 0.05; return [...c.p, c.f[0], c.f[1] + g * 8, c.f[2], c.fov]; };
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const kA = S.cuentoA(t) !== null ? 1 - sm(-2.5, 2.5, v[0]) : 0, s = S.sinNeutro(t), nB = [0, 1, 2].reduce((a, c) => a + (S.volt('B', c, 1, t) > 0 ? 1 / 3 : 0), 0), az = sm(S.TB.qR, S.TB.qT + 1.2, t) * (1 - sm(S.TB.vuelve, S.TB.tejado, t));      // kA: de la casa B (0) a la A (1), poco a poco · az: apagadas las ventanas, por detrás queda el cielo azul, que les dibuja el casco y los hombros
  { const iB = 0.55 * nB, iZ = (window.CONTRA ?? 0.9) * az, sB = Math.max(1e-4, iB + iZ), B = [[1, 0.72, 0.42], [0.55, 0.70, 1.0]], c = [0, 1, 2].map(j => (B[0][j] * iB + B[1][j] * iZ) / sB), a = [1, mx(0.72, 0.98, s), mx(0.42, 1.0, s)]; LA.color.setRGB(...c.map((x, j) => mx(x, a[j], kA))); LA.intensity = mx(iB + iZ, mx(0.4, 0.8, s) + 1.3 * S.fogonazo(t), kA); }
  LA.position.set(v[0], 9, -8); LA.target.position.set(v[0], 0, 4); LA.target.updateMatrixWorld();
  LB.position.set(v[0] - 4.4, 7, 16); LB.target.position.set(v[0], 1.2, 3); LB.target.updateMatrixWorld();
  if (E.seguir) { E.sombraTam && E.sombraTam(16); E.seguir(V(cl(v[0], -11, 12.5), 0.6, 2.6)); }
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
  } catch (e) { window.failed = 'cgp: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
