// «¡YA HA EXPLOTADO!» — LA VELOCIDAD DEL SONIDO (Adrián, ficha «VIERNES 1» en Notion, vídeo 1), con el molde de los dos virales: un dron que no para, una sola escena que se transforma.
// Contrato en PLAN_ESCENA.md: sitios.js (el mapa) · estado.js (el tiempo) · camara.js (la toma) · luz.js · onda_suelo.js (lo que el sonido y el fuego le hacen al suelo) · y un módulo por cosa (MODULOS).
// Sin desenfoque, estelas ni brillos. TODO es función pura de t. Pruebas: INI='window.SOLO="campo,tubo";' carga solo esos (lo demás, cajas); SOLO="todo" carga lo que haya sin protestar por lo que falte.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import { ponLuz } from './luz.js';
import { makeEstado, cl, sm, mx, kf } from './estado.js';
import { keysCamara, toma } from './camara.js';
import { OU, ONDA_GLSL, ponOnda } from './onda_suelo.js';
import { makeContacto } from './contacto.js';
import * as SIT from './sitios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PRX = window.PR || 1, W2 = 1080, H2 = 1920, SS = window.SS || 1;                    // SS: supermuestreo (el 3D se pinta a SS× y el navegador lo reduce)
const renderer = new THREE.WebGLRenderer({ antialias: window.AA !== 0, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PRX * SS); renderer.setSize(W2, H2);
renderer.domElement.style.zIndex = 1; document.body.appendChild(renderer.domElement); cv.style.zIndex = 2;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.9, 14000); scene.add(cam); scene.background = new THREE.Color(0.32, 0.52, 0.86);
// MUNDO: todo lo que se cae en el vacío (suelo, planta, tubería, camión, explosión, polvo, letras). El bombero, las estrellas y el cielo van aparte, en la escena
const MUNDO = new THREE.Group(); MUNDO.name = 'mundo'; scene.add(MUNDO);
const FUERA = new Set(['heroe', 'companera', 'vacio']);

const MODULOS = { campo: ['./campo.js', 'makeCampo'], terraza: ['./terraza.js', 'makeTerraza'], planta: ['./planta.js', 'makePlanta'], bola: ['./bola.js', 'makeBola'], tubo: ['./tubo.js', 'makeTubo'], heroe: ['./heroe.js', 'makeHeroe'], companera: ['./companera.js', 'makeCompanera'], conductor: ['./conductor.js', 'makeConductor'], onda: ['./onda.js', 'makeOnda'], letras: ['./letras.js', 'makeLetras'], vacio: ['./vacio.js', 'makeVacio'] };
const SOLO = window.SOLO === undefined ? null : window.SOLO === 'todo' ? Object.keys(MODULOS).concat('rotulos') : String(window.SOLO).split(',').filter(Boolean);
const M = {}, coste = {}; let CONT = null, E, T = {}, S = null, KEYS = [], LIN = null, ROT = null, RH, LFU = null, ENV0 = 0.62, SOL0 = 1;
async function build() {
  E = await ponLuz(R, THREE, renderer, scene, {}); await R.cargarCuerpos(); ENV0 = scene.environmentIntensity; SOL0 = E.sol.intensity;
  LFU = new THREE.DirectionalLight(0xff7a26, 0); LFU.position.set(100, 14, 0); LFU.name = 'luz_del_fuego'; scene.add(LFU, LFU.target);            // el resplandor de la bola, desde +X: un canto naranja en el casco, la tubería y el camión
  for (const [n, [ruta, hace]] of Object.entries(MODULOS)) {
    if (SOLO && !SOLO.includes(n)) continue;
    try { const t0 = performance.now(), m = await import(ruta); M[n] = await m[hace](THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, MUNDO }); if (M[n].G && !M[n].G.parent) (FUERA.has(n) ? scene : MUNDO).add(M[n].G); if (M[n].cielo && !M[n].cielo.parent) scene.add(M[n].cielo); coste[n] = Math.round(performance.now() - t0); }
    catch (e) { if (window.SOLO !== 'todo') throw e; console.log('> falta ' + n + ': ' + e.message); }
  }
  if (SOLO) decorado();
  CONT = makeContacto(THREE, { M, S, SIT, scene });
  noche();
}
// EL VACÍO apaga también lo que no es suelo (la planta, la tubería, el camión, el conductor…): su color, ya iluminado, se multiplica por (1 − vacío). El suelo, el fuego y las letras ya lo hacen por su cuenta
function noche() {
  const hecho = new Set(), pon = m => {
    if (!m || hecho.has(m) || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial)) return; hecho.add(m); const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey.call(m);
    m.onBeforeCompile = (s, r) => { f0.call(m, s, r); if (/\boNoc\b/.test(s.fragmentShader)) return; s.uniforms.oNocM = OU.oNoc; s.fragmentShader = s.fragmentShader.replace('void main()', 'uniform float oNocM;\nvoid main()').replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - oNocM;\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => k0 + '|noche'; m.needsUpdate = true;
  };
  MUNDO.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(pon); });
}
// ------------------------------------------------------------------ lo que falte en una prueba, con cajas
const DEC = [];
export const suelo = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, OU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMun;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvMun = (modelMatrix * vec4(transformed, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMun;\n' + ONDA_GLSL).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = ondaSuelo(gl_FragColor.rgb, vMun.xz);\n#include <tonemapping_fragment>'); }; return m; };
function decorado() {
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o }), caja = (x0, x1, y0, y1, z0, z1, m, d = MUNDO) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.castShadow = q.receiveShadow = true; d.add(q); return q; };
  const { hT, D, LLANO, DEPOSITO: DP, PLANTA: PL, HEROE: H, MANO, TUBO: U, yTubo, HIDRANTE: HI, CAMION: C, LETRAS: L } = SIT;
  if (!M.campo) {   // el terreno, en tres mallas (cerca fina, lejos basta), y un cielo liso
    const malla = (xs, zs, c, falta) => { const g = new THREE.BufferGeometry(), p = [], ix = [], nx = xs.length, nz = zs.length; for (const x of xs) for (const z of zs) p.push(x, hT(x, z) - (falta || 0), z); for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = i * nz + j; ix.push(a, a + 1, a + nz, a + 1, a + nz + 1, a + nz); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, suelo(c)); m.receiveShadow = true; MUNDO.add(m); };
    const pas = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), zz = [...pas(-3200, -400, 14), ...pas(-380, -40, 34), ...pas(-36, 36, 36), ...pas(40, 380, 34), ...pas(400, 3200, 14)];
    malla([...pas(-900, -60, 28), ...pas(-54, 180, 117), ...pas(190, 5200, 100)], zz, 0x8f8a4e);
    for (let i = 0; i < 260; i++) { const x = 150 + 2400 * SIT.h1(i), z = (SIT.h1(i + 500) - 0.5) * 1800; if (Math.abs(z) < 14 || (x > PL.x0 - 30 && Math.abs(z) < 150)) continue; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + 2 * SIT.h1(i + 900), 1), mat(0x3f5a2a)); b.position.set(x, hT(x, z) + 2.4, z); MUNDO.add(b); }
    DEC.push(t => { const n = S.vacio(t); scene.background.setRGB(0.32 * (1 - n), 0.52 * (1 - n), 0.86 * (1 - n)); });
  }
  if (!M.terraza) caja(C.x0, C.x1, 0.45, C.alto, C.z - C.ancho / 2, C.z + C.ancho / 2, mat(0xb01812));
  if (!M.planta) { caja(PL.x0, PL.x1, LLANO, LLANO + 0.4, PL.z0, PL.z1, mat(0xb8b2a4)); const e = new THREE.Mesh(new THREE.SphereGeometry(DP.r, 24, 16), mat(0xf0f0ee)); e.position.set(DP.x, DP.y, DP.z); MUNDO.add(e); for (const [x, z] of [[2075, -45], [2075, 45], [2130, -20], [2130, 40]]) caja(x - 9, x + 9, LLANO, LLANO + 18, z - 9, z + 9, mat(0xdedede)); DEC.push(t => { e.visible = S.edad(t) < 0; }); }
  if (!M.bola) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffa021 })); MUNDO.add(b); DEC.push(t => { const e = S.edad(t); b.visible = e > 0.02; if (b.visible) { b.scale.set(S.bola.ancho(e) / 2, S.bola.alto(e) / 2, S.bola.ancho(e) / 2); b.position.set(D, LLANO + S.bola.alto(e) / 2, 0); b.material.color.setRGB(1, mx(0.75, 0.2, sm(1, 11, e)), mx(0.3, 0.08, sm(0.5, 6, e))); } }); }
  if (!M.tubo) { const p = []; for (let x = U.x0; x < U.x1; x += x < 200 ? 2 : 30) p.push(V(x, yTubo(x), U.z ?? 0)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 500, U.r, 10), m = mat(0xc9ced2, { metalness: 0.6, roughness: 0.35 }), q = new THREE.Mesh(g, m); q.castShadow = true; MUNDO.add(q); caja(HI.x - 0.12, HI.x + 0.12, 0, HI.alto, HI.z - 0.12, HI.z + 0.12, mat(0xc0181a)); const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff8a10 })); MUNDO.add(b); DEC.push(t => { const u = S.pulso(t); b.visible = !!u; if (u) { const x = mx(D, MANO.x, u.p), d = Math.hypot(x - cam.position.x, 40); b.position.set(x, yTubo(x), 0); b.scale.setScalar(Math.max(0.2, d * 0.006)); b.material.color.set(u.m === 'acero' ? 0xff8a10 : 0x22e07a); } m.color.setRGB(mx(0.6, 0.35, S.vidrio(t)), 0.64, mx(0.67, 0.55, S.vidrio(t))); }); }
  if (!M.heroe) { const g = new THREE.Group(), cu = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 1.15, 4, 12), mat(0xc9a45c)), ca = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), mat(0xc01818)), br = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.4, 3, 8), mat(0xc9a45c)), na = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xe0a080)); cu.position.y = 0.83; ca.position.y = 1.73; na.position.set(0, 1.66, 0.16); br.position.set(0.32, 1.2, 0.02); br.rotation.z = 0.75; g.add(cu, ca, br, na); g.traverse(o => { o.castShadow = true; }); g.rotation.y = H.yaw * Math.PI / 180; scene.add(g); DEC.push(t => { const f = S.flota(t); g.position.set(H.x, 0.55 * f + 0.16 * Math.exp(-(((t - S.TB.bum - 0.12) / 0.09) ** 2)), H.z); g.rotation.x = 0.25 * f; }); }
  if (!M.onda) { const g = new THREE.CylinderGeometry(1, 1, 1, 180, 1, true), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xe9dcc2, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); MUNDO.add(m); DEC.push(t => { const r = S.frente(t); m.visible = r > 5 && S.frenteA(t) > 0.01 && r < D - 118; m.scale.set(r, 11, r); m.position.set(D, LLANO + 5, 0); m.material.opacity = 0.6 * S.frenteA(t); }); }
  if (!M.letras) { const y0 = LLANO, f = [[0, 21, 1, 0xff9a1a, 'marca'], [27, 29, 0.8, 0xffffff, 'precio'], [59, 13, 0.4, 0xffc83d, 'mes']].map(([a, h, w, c, n]) => [caja(L.x, L.x + 3, y0 + 72 - a - h, y0 + 72 - a, -L.ancho * w / 2, L.ancho * w / 2, mat(c)), n]); DEC.push(t => { const q = S.letras(t); for (const [o, n] of f) { o.visible = q[n] > 0.01; if (o.userData.y === undefined) o.userData.y = o.position.y; o.position.y = o.userData.y - 76 * (1 - q[n]); } }); }
  if (!M.vacio) { const n = 1500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = SIT.h1(i) * 6.283, y = SIT.h1(i + 7000) * 2 - 1, r = Math.sqrt(1 - y * y); p.set([9000 * r * Math.cos(a), 9000 * y, 9000 * r * Math.sin(a)], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const q = new THREE.Points(g, new THREE.PointsMaterial({ size: 3 * PRX, sizeAttenuation: false, color: 0xffffff, transparent: true })); scene.add(q); const f = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); scene.add(f); DEC.push(t => { q.material.opacity = S.vacio(t); q.visible = S.vacio(t) > 0.01; const e = S.edadV(t); f.visible = e >= 0; if (f.visible) { f.scale.setScalar(40 + 420 * (1 - Math.exp(-e * 2.2))); f.position.set(D, LLANO + 12, 0); f.material.opacity = Math.exp(-e * 1.6); } }); }
}

// ------------------------------------------------------------------ anclas para los rótulos y las demás piezas (Vector3 del mundo en el instante t)
//  cabeza · boca · mano · cuerpo: el bombero — tubo (la tubería a 4 m de él, por detrás) · tuboLejos (a 300 m) · pulso — deposito · bola (centro del fuego) · bolaAlta — frente (el sonido, sobre el suelo, en z = 0) · frenteD (a un lado) — marca1 … marca6 (y marca6 = sus pies) — letras · camion
function P(n, t) {
  const { HEROE: H, MANO, D, LLANO, DEPOSITO: DP, hT, yTubo, LETRAS: L, CAMION: C } = SIT, e = S.edad(t);
  if (['cabeza', 'boca', 'mano', 'cuerpo'].includes(n)) { const a = M.heroe && M.heroe.ancla && M.heroe.ancla(n, t); if (a) return V(...a); const f = 0.55 * S.flota(t); return n === 'cabeza' ? V(H.x, 1.92 + f, H.z) : n === 'boca' ? V(H.x - 0.12, 1.58 + f, H.z) : n === 'mano' ? V(MANO.x, MANO.y + f, MANO.z) : V(H.x, 1.2 + f, H.z); }
  if (n === 'amiga' || n === 'amigaCara') { const a = M.companera && M.companera.ancla && M.companera.ancla(n, t); return a ? V(...a) : V(SIT.COMPA.x, 1.78 + 0.5 * S.flota(t), SIT.COMPA.z); }                          // la compañera: encima del casco · la cara
  if (n === 'movil') { const a = M.heroe && M.heroe.ancla && M.heroe.ancla(n, t); return a ? V(...a) : V(SIT.OFERTA.heroe.x - 0.36, 1.34, SIT.OFERTA.heroe.z); }                                       // su teléfono en la venta: de ahí sale el avión
  if (n === 'tubo') return V(4, yTubo(4), 0); if (n === 'tuboLejos') return V(300, yTubo(300), 0);
  if (n === 'pulso') { const u = S.pulso(t); if (!u) return null; const x = mx(D, MANO.x, u.p); return V(x, yTubo(x), 0); }
  if (n === 'deposito') return V(DP.x, DP.y, DP.z);
  if (n === 'bola') return V(DP.x, LLANO + (e > 0 ? S.bola.alto(e) * 0.55 : 12), 0);
  if (n === 'bolaAlta') return V(DP.x, LLANO + (e > 0 ? S.bola.alto(e) : 24), 0);
  if (n === 'frente' || n === 'frenteD') { const r = Math.min(D, S.frente(t)), z = n === 'frente' ? 0 : Math.min(0.10 * (D + 8 - r), 0.7 * r), x = D - Math.sqrt(Math.max(0, r * r - z * z)); return V(x, hT(x, z) + 14, z); }
  if (/^marca[1-6]$/.test(n)) { const x = D - 340 * +n[5]; return V(x, hT(x, 0) + 1, 0); }
  if (n === 'letras') return V(L.x, LLANO + 39, 0);
  if (n === 'camion') return V((C.x0 + C.x1) / 2, C.alto, C.z);
  return null;
}

// ------------------------------------------------------------------ un fotograma
const camVec = t => { const c = toma(KEYS, t); let g = 0; S.golpes.forEach((q, i) => { if (t > q) g += (i ? 0.3 : 1) * Math.exp(-(t - q) / 0.16) * Math.sin((t - q) * 41) * 0.16; }); return [...c.p, c.f[0], c.f[1] + g, c.f[2] + g * 0.6, c.fov]; };     // el golpe del sonido también le llega al dron: una sacudida corta
function update(t) {
  const v = (window.CAM_OVR && window.CAM_OVR(t, { V, T, S })) || camVec(t);
  cam.position.set(v[0], v[1], v[2]); cam.up.set(0, 1, 0); cam.lookAt(v[3], v[4], v[5]); cam.fov = v[6]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const n = S.vacio(t), y = S.mundo(t); MUNDO.position.y = y; MUNDO.visible = S.hayMundo(t); MUNDO.updateMatrixWorld(true); ponOnda(S, t);
  scene.environmentIntensity = ENV0 * (1 - 0.82 * n); E.sol.intensity = SOL0 * (1 + 0.25 * n); LFU.intensity = 1.5 * S.luz(t) * (1 - n) + (S.edadV(t) >= 0 ? 3.2 * Math.exp(-S.edadV(t) * 2.2) : 0);
  // la sombra buena (mapa de 4096) sigue a lo que se mira: él, la tubería y el camión (18 m) o las letras (260 m)
  const le = t > S.TB.marca - 0.02 && t < S.TB.casa + 0.56; E.sombraTam(le ? 270 : 18); E.seguir(le ? V(SIT.LETRAS.x - 30, SIT.LLANO, 0) : V(0.6, 0.6, -1.6));
  for (const f of DEC) f(t);
  for (const k of Object.keys(MODULOS)) if (M[k] && M[k].set) M[k].set(t, cam);
  if (CONT) CONT.set(t);                                                                               // las botas, ya en su sitio
}
async function render3D(t) { update(t); for (const k of Object.keys(MODULOS)) if (M[k] && M[k].listo) await M[k].listo(t); renderer.render(scene, cam); }           // listo(t): lo que haya que cargar para ESE fotograma (los del libro de la explosión)
function proj(v) { const p = v.clone().project(cam); return { x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2, ok: p.z < 1 && p.z > -1 }; }
async function overlay(t) {
  g.setTransform(PRX, 0, 0, PRX, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W2, H2);
  if (!window.SIN_TEXTOS && ROT) ROT.dibujar(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 2, 2);
}

// ------------------------------------------------------------------ comprobaciones de la toma (sin pintar)
function comprueba(paso = 1 / 30) {
  const out = { gente: [99, 0], tubo: [99, 0], camion: [99, 0], suelo: [99, 0], vmin: [999, 0], giro: [0, 0], escala: [0, 0], zoom: [0, 0] }; let a = null, da = null, fa = 0, la = 0;
  const min = (k, d, t) => { if (d < out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2)]; }, max = (k, d, t) => { if (d > out[k][0]) out[k] = [+d.toFixed(2), +t.toFixed(2)]; }, caja = (c, x0, x1, y0, y1, z0, z1) => Math.hypot(Math.max(x0 - c.x, 0, c.x - x1), Math.max(y0 - c.y, 0, c.y - y1), Math.max(z0 - c.z, 0, c.z - z1));
  const { HEROE: H, CAMION: C, hT, TUBO: U, yTubo } = SIT;
  for (let t = 0; t <= T.end; t += paso) {
    const v = camVec(t), c = V(v[0], v[1], v[2]), d = V(v[3], v[4], v[5]).sub(c).normalize(), h = cl(c.y, 0, 1.9);
    min('gente', c.distanceTo(V(H.x, h, H.z)) - 0.25, t); min('tubo', c.distanceTo(V(Math.max(c.x, U.x0), yTubo(Math.max(c.x, U.x0)), 0)) - U.r, t); min('camion', caja(c, C.x0, C.x1, 0, C.alto, C.z - 1.25, C.z + 1.25), t); min('suelo', c.y - hT(c.x, c.z), t);
    const L = Math.log(Math.hypot(c.x, c.y - 1, c.z));                                                                                       // la velocidad se mide EN ESCALA (distancia a él): subir de 8 a 500 m no es un tirón si la escala va regular
    if (a) { const s = c.distanceTo(a) / paso, w = Math.acos(cl(d.dot(da), -1, 1)) / paso * 180 / Math.PI; min('vmin', s, t); max('giro', w, t); max('escala', Math.abs(L - la) / paso, t); max('zoom', Math.abs(Math.log(v[6] / fa)) / paso, t); }
    a = c; da = d; fa = v[6]; la = L;
  }
  return out;
}

window.renderAt = async t => { await render3D(t); await overlay(t); };
window.__T = () => T;
window.renderCover = () => { window.SIN_TEXTOS = true; return window.renderAt(window.COVER_T ?? 2.2); };
window.DBG = { get RH() { return RH; }, scene, cam, THREE, R, renderer, update, overlay, camVec, V, proj, comprueba, P, M, SIT, coste, MUNDO, get E() { return E; }, get T() { return T; }, get S() { return S; }, KEYS: () => KEYS };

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
  } catch (e) { window.failed = 'sonido: ' + (e.stack || e); console.log('ERROR', e.stack || e); }
})();
