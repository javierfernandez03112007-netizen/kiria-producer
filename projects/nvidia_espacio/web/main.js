// «IA en el espacio» · EL DIRECTOR. Carga la voz (historia.js), las piezas (armario, satélite, termo: si alguna todavía no existe, sigue
// sin ella) y los TRAMOS (tramoN.js), y en cada instante t deja la escena limpia y llama al tramo que manda en ese momento.
// Contrato de los tramos (tramo1.js, tramo4.js, tramo6.js, tramo8.js; los que existan se cargan solos):
//   export const tramo = { nombre, desde: (M, F) => s, hasta: (M, F) => s }   [desde, hasta) en segundos (marcas de la voz M, frases F)
//   export async function preparar(K)   una vez, con M ya leído de la voz
//   export function dirige(t, r, K)     el instante t (se llama en cada subfotograma; t puede ir ±4 ms): piezas, cámara, Tierra (r.P0,
//                                       r.Q, r.SOL), órbitas (K.O.set) y rótulos (K.et / K.cartel); nada de estado entre fotogramas
// K (lo que reciben): THREE, V, U, M, F, FIN, scene, cam, LEJOS, T (la Tierra), O (órbitas), MT (materiales), TM (cámara térmica),
// P = { armario, satelite, termo } (null si falta), RT, y las ayudas de abajo (camara, claves, zoom, et, cartel, contador, solDir…).
//   PAGE=projects/nvidia_espacio/web/index.html PR=0.5 FPS=1 node projects/nvidia_espacio/web/capture.mjs <carpeta> t1,t2,…   (desde la raíz)
import * as THREE from 'three';
import { crearNucleo } from './nucleo.js';
import { RT } from './tierra.js';
import { F, M, FIN, cargarTiempos, fraseEn } from './historia.js';
import { crearMateriales } from './materiales.js';
import { crearTermico } from './termico.js';
import { crearOrbita } from './orbita.js';

const K = crearNucleo({ M, F, FIN, nRot: 10 });
const { V, U, cam, scene } = K;
const { cl, sm, eio, lerp } = U;
window.K = K;

// ------------------------------------------------------------------ ayudas para los tramos
// dirección del Sol desde el punto de debajo de CERCA (az desde el norte (−z) hacia el este (+x), el sobre el horizonte; grados)
const solDir = (az, el) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return V(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
// cámara: posición, punto al que mira, fov y (opcional) el «arriba» (por defecto +y)
function camara(p, m, fov, up) {
  cam.position.copy(p); if (up) cam.up.copy(up); else cam.up.set(0, 1, 0); cam.lookAt(m);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
// planos de cerca/lejos de CERCA según la distancia a lo que se mira (de 1 cm a decenas de km sin perder precisión)
function rango(d) {
  const n = Math.max(0.004, d / 400), f = Math.max(60, d * 6 + 40);
  if (Math.abs(cam.near - n) > n * 0.02 || Math.abs(cam.far - f) > f * 0.02) { cam.near = n; cam.far = f; cam.updateProjectionMatrix(); }
}
// claves de cámara [t, px, py, pz, mx, my, mz, fov] → interpolación suave (Catmull-Rom con tiempos desiguales: sin paradas ni tirones)
function claves(KS, t) {
  const n = KS.length; if (t <= KS[0][0]) return KS[0].slice(1); if (t >= KS[n - 1][0]) return KS[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > KS[i + 1][0]) i++;
  const a = KS[Math.max(0, i - 1)], b = KS[i], c = KS[i + 1], d = KS[Math.min(n - 1, i + 2)];
  const h = c[0] - b[0], s = (t - b[0]) / h, s2 = s * s, s3 = s2 * s;
  const out = [];
  for (let k = 1; k < b.length; k++) {
    const m0 = (i === 0 ? (c[k] - b[k]) : (c[k] - a[k]) / (c[0] - a[0]) * h);
    const m1 = (i + 2 >= n ? (c[k] - b[k]) : (d[k] - b[k]) / (d[0] - b[0]) * h);
    out.push((2 * s3 - 3 * s2 + 1) * b[k] + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * c[k] + (s3 - s2) * m1);
  }
  return out;
}
// distancia que cambia de escala de golpe (de metros a miles de km): interpolación en logaritmos con entrada y salida suaves
const zoom = (d0, d1, k) => Math.exp(lerp(Math.log(d0), Math.log(d1), eio(k)));
// rótulo fijo en pantalla (x, y de −1 a 1; fr = ancho en fracción de la pantalla)
function cartel(r, o) { K.et(r, { ...o, pantalla: [o.x ?? 0, o.y ?? 0.62], fr: o.fr ?? 0.56 }); }
// número con puntos de miles a la española
const miles = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// aparece y desaparece (0–1) alrededor de [a, b] con rampas de e segundos
const ventana = (t, a, b, e = 0.25) => sm(t, a - e, a) * (1 - sm(t, b, b + e));

// ------------------------------------------------------------------ piezas y tramos
const P = { armario: null, satelite: null, termo: null };
const TRAMOS = [];
let MT = null, TM = null, O = null;
async function intenta(arch, fn) {
  const url = new URL('./' + arch, import.meta.url);
  const hay = await fetch(url, { method: 'HEAD' }).then(x => x.ok).catch(() => false);
  if (!hay) { console.log(`(todavía no hay ${arch})`); return null; }
  // una pieza a medio hacer no para el render: se sigue sin ella
  try { const mod = await import(url.href); return await fn(mod); }
  catch (e) { console.error(`(${arch} falla: ${e.message}; sigo sin él)`); return null; }
}
async function build() {
  await cargarTiempos();
  K.FIN = K.S.FIN = window.END = FIN;          // (FIN sale de la voz: crearNucleo lo recibió antes de leerla)
  MT = crearMateriales(); TM = crearTermico(); O = crearOrbita(K.LEJOS);
  P.armario = await intenta('armario.js', m => m.crearArmario(THREE, MT, TM));
  P.satelite = await intenta('satelite.js', m => m.crearSatelite(THREE, MT, TM));
  P.termo = await intenta('termo.js', m => m.crearTermo(THREE, MT, TM));
  for (const k in P) if (P[k]) scene.add(P[k].grupo);
  Object.assign(K, { HUDS, P, MT, TM, O, RT, solDir, camara, rango, claves, zoom, cartel, miles, ventana, fraseEn, cl, sm, eio, lerp });
  for (const a of ['tramo1.js', 'tramo4.js', 'tramo6.js', 'tramo8.js']) {
    const mod = await intenta(a, m => m); if (!mod) continue;
    if (mod.preparar) await mod.preparar(K);
    TRAMOS.push({ nombre: mod.tramo.nombre || a, desde: mod.tramo.desde(M, F), hasta: mod.tramo.hasta(M, F), dirige: mod.dirige });
  }
  TRAMOS.sort((a, b) => a.desde - b.desde);
  console.log('tramos: ' + TRAMOS.map(x => `${x.nombre} ${x.desde.toFixed(2)}–${x.hasta.toFixed(2)}`).join(' · '));
}

// todo apagado y en su sitio antes de cada tramo (cada fotograma sale solo de t)
const HUDS = [];                                  // carteles propios de los tramos (en K.HUD): apagados antes de cada fotograma
function limpia() {
  for (const h of HUDS) h.visible = false;
  for (const k in P) if (P[k]) { const g = P[k].grupo; g.visible = false; g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1); }
  TM.U.term.value = 0; TM.U.plano.value.set(0, 1, 0, 1e6);
  O.set({ dibujo: 0, punto: 0, millon: 0 });
}
function direccion(t) {
  const r = { rotulos: [], mb: 6, exposicion: 1.0, negro: 1, dof: null, umbral: 1.2, bloom: 1 };
  limpia();
  const tr = TRAMOS.find(x => t >= x.desde && t < x.hasta) || TRAMOS[TRAMOS.length - 1];
  if (tr) tr.dirige(t, r, K);
  else { r.P0 = V(0, RT + 520, 0); r.Q = K.T.giro(0, 30, 0); r.SOL = solDir(0, 10); camara(V(0, 0, 0), V(0, -0.4, -1), 40); }
  if (window.MBMAX) r.mb = Math.min(r.mb, window.MBMAX);
  return r;
}
K.arrancar(build, direccion);
