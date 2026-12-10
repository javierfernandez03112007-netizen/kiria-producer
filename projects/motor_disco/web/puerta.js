// «El motor de 13 kilos»: LA PUERTA QUE SE CONVIERTE EN EL DISCO (frases 3, 5 y 6). Sin marca.
// Una losa de acero mecanizado (1,0 × 2,2 m, 11 cm de grueso) con chaflanes, un marco de 8,5 cm en relieve en cada cara y, dentro, el
// fondo fresado con planeadora (arcos finos que estiran los reflejos), tres bisagras de barril pesadas y un pomo redondo pulido.
//   · frase 3: con su marco de cámara acorazada y un VACÍO NEGRO detrás; sube del suelo de espejo, se desbloquea, se abre sola hacia
//     dentro y la cámara la cruza (corte escondido en la oscuridad del hueco).
//   · frase 5: colgada de su poste (el eje), vista alta de tres cuartos (quieta mientras llega la flecha) y luego la cámara baja despacio
//     a su lado; la flecha de luz empuja a un palmo de las bisagras: cruje y apenas se mueve (2–3°); el medidor (con «FUERZA» encima) se
//     va al rojo; cota «r» (del eje, saliendo del barril de las bisagras, al punto de empuje, a la altura de la flecha: r ⟂ F).
//   · frase 6: la flecha se va al pomo y la «r» crece con ella, la aguja baja; en «pomo» la puerta sale disparada y NO PARA: da vueltas sobre su poste dejando
//     una estela de luz (el pomo), y en cada vuelta nacen más hojas de la estela (1 → 2 → 6 → 12 → 24) hasta que se aplanan y se funden
//     en un plato (bisagra = eje, pomo = imán): los pomos se vuelven los 24 imanes del borde, cota «R» (eje → pomo) y el plato ES el
//     rotor de disco.js (24 imanes = 24 hojas).
// Coordenadas propias (el director cuelga P.G donde quiera, con giro y escala): origen = eje de las bisagras a ras de suelo, eje +Y;
// la puerta cerrada va hacia +X (canto de las bisagras en x = 0,075, canto del pomo en x = 1,075) y su cara de delante (la del pomo y la
// flecha) mira a +Z. Ángulo de la hoja ψ con el convenio de three.js y de disco.js: dirección (cos ψ, 0, −sin ψ); ψ > 0 = se abre hacia
// dentro (la flecha empuja la cara de delante hacia −Z; el pomo va detrás de la hoja al girar).
//
// API:
//   await cargarMarcas()                → MP: segundos de las palabras que usa la puerta (../tiempos.json; si falla, los de abajo)
//   const P = build(S, o)               o.rotor (true): construye un rotor de disco.js propio para el final (traspaso exacto)
//   P.set(e)                            aplica un estado (lo que devuelven las coreografías, o uno hecho a mano):
//     escena 'marco' | 'libre'  con marco y vacío (frase 3) o colgada de su poste (5 y 6)       bajo  m bajo el suelo (sube: 2,62 → 0)
//     psi  ángulo de la hoja (rad)        pomoGiro  giro del pomo (rad)       oscuro 0–1  la hoja entra en el vacío (se apaga)
//     hojas  Float32Array(24) 0–1 cuánto ha nacido cada hoja (la 0 es la puerta; null = solo ella)
//     aplana  0–1 la altura de las hojas → grueso del plato     funde  0–1 cada hoja se abre en una cuña de 15° y se juntan
//     iman  0–1 los pomos → imanes      rotor  0–1 fundido (tramado por subfotograma, con t) de las cuñas al rotor de disco.js
//     sinRotor  true: no pinta su rotor propio (el director ya ha puesto el suyo con P.colocar)
//     estela {int, largo}   flecha {op, x, presion, retro, psi}   medidor {op, aguja, rojo}   cota1 {op, prog, x, y, psi} («r»: del eje
//     a (x, y) en la cara)   cota2 {op, prog, az} («R»)
//     luz 0–1 (su estudio propio: sin banda en 'marco', con una banda tenue bajo el horizonte en 'libre', para que la hoja que gira nunca
//     se quede negra)   giroLuz rad (gira ese estudio: la caja grande donde se refleja la cara que mira la cámara)
//     comoDisco 0–1 las hojas toman el color y la rugosidad del acero de los platos de disco.js   aEscena 0–1 fracción de subfotogramas
//     (tramado) en que las hojas usan la luz de la escena (scene.environment, girada giroEsc, intensidad luzEsc): antes del traspaso
//     camPos Vector3 del mundo (hacia ella mira el medidor; si no, S.cam)    t  s
//   P.estadoFrase3(t, M) / P.estadoFrase5(t, M) / P.estadoFrase6(t, M)   → TODO lo de ese instante: P.set(e) y listo. Además traen:
//     e.camara {p, m, fov, ap, foco} (mundo; mi cámara del laboratorio, el director puede usar la suya), e.rotulos [{txt, ancla, op, fr,
//     dx, dy}] («FUERZA», «r», «R»: se pintan como los de main.js, sin punto ni línea, en junto(ancla, dx, dy) con ancho anchoEn(…, fr)),
//     e.estudio (para E.set; en la 6 baja el reflejo del suelo mientras gira), e.negro (multiplicador final), e.ang (ángulo del rotor, rad), e.w (rad/s), e.traspaso (true = ya se puede
//     cambiar al disco del director), e.mb (subfotogramas que pide).
//     M = marcas de la voz (las de historia.js valen; las que le falten se toman de MP).
//   TRASPASO al disco de verdad (frase 6, desde e.traspaso, ≈ «plato» + 0,0 s): el plato fundido es el rotor de abajo de disco.js (rotInf)
//     con los imanes hacia arriba, CERRADO (exp = 0), escala PD.k = 7 (radio 0,16 → 1,12 m) y su centro en el eje a PD.Yd = 1,2475 m:
//       P.colocar(S.MOT)                       // el grupo que lleva D.G (y el polvo) toma la posición, el giro y la escala del plato
//       D.set({ ang: e.ang, exp: 0, ... });     y el estátor y el plato de arriba fuera de la vista (dir6.js: exp grande, el grupo subido;
//                                              así no se toca su visible, que limpia() no repone)
//       P.set({ ...e, sinRotor: true })         // o P.G.visible = false
//     P.ancla.disco() → { pos, quat, escala } del mundo (lo mismo, a mano). Sin salto: el rotor propio de P es el mismo disco.js (calidad 1).
//   P.ancla.pomo(j), P.ancla.eje(y), P.ancla.empuje(), P.ancla.disco()      puntos del mundo
//   P.partes = { montaje, marco, vacio, hojas[], bisagras, poste, flecha, medidor, cotas, estela, rotor, mats, entorno, entornoB }
//     (E.ocultarEnReflejo(P.partes.cotas) y (P.partes.estela): las líneas de luz no salen bien en el espejo borroso del suelo)
//   CON EL DIRECTOR (dir3.js, dir5.js, dir6.js): await compartida(K) → { P, M } (una sola puerta para los tres tramos, registrada como
//     K.piezas.puerta) y aplica(P, e, r, K, o) (cámara, estudio, puerta, rótulos, r.mb / r.negro / r.dof; o.camara, o.estudio, o.puerta
//     para cambiar algo). CAM6 = la cámara quieta del final de la frase 6 (de ahí sale el plano héroe de dir6.js).
// Sonido (compose_motor.py, sin cambios): frase 3 puerta acorazada desde «abrir» − 0,05 (desbloqueo en «abrir», suelta en «puerta») y
// zambullida en «puerta» + 0,55; frase 5 flecha en «bisagras» − 0,20, crujido en + 0,02, medidor en + 0,15; frase 6 flecha en «empuja»,
// golpe en «pomo» + 0,02, un «vuuum» por vuelta (fase entera = la hoja pasa rozando la cámara), regla en «borde», encaje en «plato».
// Todas esas marcas van, como en compose_motor.py (at()), 0,03 s antes del principio de cada palabra (AV).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from './util.js';
import * as DISCO from './disco.js';

const { cl, sm, lerp, eo, eio } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, GR = Math.PI / 180;
const AV = 0.03;                                   // compose_motor.py: at() = principio de la palabra − 0,03 s
const LF = 0.48;                                   // largo de la flecha de luz (punta en su origen, apunta a −Z)
// tramado de un subfotograma (0–1): su sitio dentro del obturador de 1/120 s (main.js y el laboratorio reparten los subfotogramas uno por
// tramo alrededor de fotogramas en múltiplos de 1/60 s). «tramado(t) < s» enciende justo una fracción s de ellos: fundido limpio, sin ruido.
// (Se reparten en el tiempo del obturador: vale para fundir cosas que giran rápido y se parecen, como las cuñas y el rotor.)
const tramado = t => Math.min(0.9999, Math.max(0, (t - Math.round(t * 60) / 60) * 120 + 0.5));
// punto del marco de la hoja girada ψ (x radial, y, z grueso) → coordenadas de la puerta (P.G)
const local = (x, y, z, psi = 0) => { const c = Math.cos(psi), s = Math.sin(psi); return V(x * c + z * s, y, -x * s + z * c); };

// ------------------------------------------------------------------ medidas (m)
export const PD = {
  W: 1.00, H: 2.20, T: 0.11,                       // hoja
  tB: 0.006, mB: 0.085, ch: 0.007,                 // relieve del marco de cada cara (grueso, ancho) y chaflán de la losa
  xA: 0.075, y0: 0.015,                            // canto de las bisagras (el eje está en x = 0) y canto de abajo
  pomoX: 0.93, pomoY: 1.02, pomoZ: 0.070,          // pomo: a 14,5 cm del canto; su bola, 7 cm por delante del fondo de la cara
  pomoL: 0.0955,                                   // largo del pomo (de la roseta a la punta de la bola)
  rBar: 0.062, yBar: [0.34, 1.10, 1.86], hK: 0.148, // bisagras de barril: radio, alturas de la junta, largo de cada nudillo
  rPoste: 0.044, hPoste: 2.44,                     // poste (frases 5 y 6)
  palmo: 0.19,                                     // empuje junto a las bisagras: r
  n: 24,                                           // hojas = imanes de disco.js
  k: 7.0,                                          // escala del disco: radio 0,16 → 1,12 m
  azCam: 230 * GR,                                 // acimut de la cámara de las frases 5 y 6 (convenio de la hoja): la hoja pasa por aquí en cada «vuuum»
};
PD.xB = PD.xA + PD.W; PD.y1 = PD.y0 + PD.H;
PD.zC = PD.T / 2 - PD.tB;                          // fondo fresado de la cara (el marco en relieve sobresale tB)
PD.Rp = DISCO.DIM.R * PD.k;                        // radio del plato (1,12 m)
PD.Yd = PD.pomoY + 0.0325 * PD.k;                  // centro del disco cerrado: el plato queda a la altura del pomo
PD.yB = PD.Yd - 0.0375 * PD.k;                     // cara de abajo del plato (la de fuera del rotor)
PD.yT = PD.Yd - 0.0275 * PD.k;                     // asiento de los imanes = cara de arriba de las cuñas
// extremos de la cota «r» (c = {x, y, psi}): en el eje (sale del barril de las bisagras) y en la cara, donde empuja la flecha (r ⟂ F)
const cota1A = (c, psi, bajo = 0) => local(0, (c.y ?? PD.pomoY) - bajo, 0, c.psi ?? psi);
const cota1B = (c, psi, bajo = 0) => local(c.x ?? PD.palmo, (c.y ?? PD.pomoY) - bajo, PD.zC + 0.004, c.psi ?? psi);

// ------------------------------------------------------------------ marcas de la voz
export const MP = {
  truco: 11.28, usas: 11.76, tu: 12.08, abrir: 12.48, puerta: 12.96, puertaFin: 13.22,
  puerta5: 24.21, junto: 24.45, bisagras: 24.85, bisagrasFin: 25.42,
  este: 26.82, empuja: 27.16, pomo: 28.04, sus: 28.84, imanes6: 28.92, borde: 29.72, plato: 30.28, platoFin: 30.63, f7: 33.03,
};
const CLAVES_P = [['truco', 3, 'truco'], ['usas', 3, 'usas'], ['tu', 3, 'tú'], ['abrir', 3, 'abrir'], ['puerta', 3, 'puerta'],
  ['puerta5', 5, 'puerta'], ['junto', 5, 'junto'], ['bisagras', 5, 'bisagras'],
  ['este', 6, 'este'], ['empuja', 6, 'empuja'], ['pomo', 6, 'pomo'], ['sus', 6, 'sus'], ['imanes6', 6, 'imanes'], ['borde', 6, 'borde'],
  ['plato', 6, 'plato']];
const limpia = s => s.toLowerCase().replace(/[…,.:;¿?¡!«»"]/g, '').trim();
export async function cargarMarcas(url = new URL('../tiempos.json', import.meta.url)) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    for (const [k, fi, w] of CLAVES_P) {
      const h = d[fi - 1] && d[fi - 1].words.find(x => limpia(x.w) === limpia(w));
      if (h) { MP[k] = h.start; MP[k + 'Fin'] = h.end; } else console.error(`ERROR puerta: no encuentro «${w}» en la frase ${fi}`);
    }
    if (d[6]) MP.f7 = d[6].start;
  } catch (e) { console.error('ERROR tiempos.json (puerta: uso los de MP)', e); }
  return MP;
}
const mk = (M, k) => (M && M[k] !== undefined ? M[k] : MP[k]);

// ------------------------------------------------------------------ texturas (una vez)
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // fondo de la cara: planeado con una fresa de 2,6 m que avanza a lo ancho de la puerta → arcos «⊃» cada 6,5 mm (mapa de normales) y
  // el reflejo estirado de través a los arcos, casi de lado (mapa de anisotropía: dirección radial de cada arco); así el degradado de
  // arriba abajo de la caja de luz se conserva. La textura cubre 1,2 × 2,4 m (u = x/1,2, v = y/2,4).
  {
    const w = 768, h = 1536, Rt = 1.30, yc = PD.y0 + PD.H / 2, f = 0.0065;
    const alt = new Float32Array(w * h), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = (px + 0.5) / w * 1.2, y = (1 - (py + 0.5) / h) * 2.4, dy = y - yc, s = Math.sqrt(Math.max(1e-6, Rt * Rt - dy * dy));
      const ph = (x - s) / f, fr = ph - Math.floor(ph);
      // diente de sierra suavizado (la marca de cada pasada) + una ondulación lenta entre pasadas
      alt[py * w + px] = 0.8 * Math.pow(Math.sin(Math.PI * fr), 0.6) + 0.2 * Math.sin(x * 9.0 + y * 3.0);
      const i = (py * w + px) * 4, l = Math.hypot(dy, s);
      im.data[i] = (s / l * 0.5 + 0.5) * 255; im.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[i + 2] = 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const ani = new THREE.CanvasTexture(c); ani.anisotropy = 8;
    const nor = U.normalMap(alt, w, h, 1.2, false);
    for (const t of [ani, nor]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / 1.2, 1 / 2.4); }
    TX.fresado = nor; TX.aniso = ani;
  }
  // canto y marco en relieve: satinado fino (rayas de lija a lo largo)
  {
    const w = 256, h = 16, alt = new Float32Array(w * h);
    for (let x = 0; x < w; x++) { const v = 0.6 * U.rnd(x * 3.1) + 0.4 * U.rnd(Math.floor(x / 3) * 7.7); for (let y = 0; y < h; y++) alt[y * w + x] = v; }
    TX.satinado = U.normalMap(alt, w, h, 0.9, true);
    TX.satinado.repeat.set(9, 9);
  }
  // torneado (bisagras, poste)
  {
    const w = 4, h = 512, alt = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { const v = 0.6 * Math.sin(y * 0.9) + 0.4 * U.rnd(y * 1.37); for (let x = 0; x < w; x++) alt[y * w + x] = v; }
    TX.torno = U.normalMap(alt, w, h, 0.8, true);
  }
  // esfera del medidor: rayas blancas finas y la zona roja (en el mapa de emisión: se ven solas en el estudio negro)
  {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const cx = S / 2, a0 = -135 * GR, a1 = 135 * GR, P = (a, r) => [cx + r * Math.sin(a), cx - r * Math.cos(a)];
    // zona roja (el último cuarto), banda fina
    g.strokeStyle = '#ff2a1a'; g.lineWidth = 22; g.beginPath();
    g.arc(cx, cx, 197, -Math.PI / 2 + lerp(a0, a1, 0.75), -Math.PI / 2 + a1); g.stroke();
    for (let i = 0; i <= 50; i++) {
      const v = i / 50, a = lerp(a0, a1, v), may = i % 5 === 0, rojo = v > 0.749;
      g.strokeStyle = rojo ? '#ff3a28' : '#ffffff'; g.lineWidth = may ? 7 : 3; g.lineCap = 'butt';
      const [x0, y0] = P(a, may ? 172 : 190), [x1, y1] = P(a, 226);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cx, 232, -Math.PI / 2 + a0, -Math.PI / 2 + a1); g.stroke();
    TX.esfera = new THREE.CanvasTexture(c); TX.esfera.colorSpace = THREE.SRGBColorSpace; TX.esfera.anisotropy = 8;
  }
  return TX;
}

// ------------------------------------------------------------------ materiales
function materiales() {
  const T = texturas();
  const panel = new THREE.MeshPhysicalMaterial({ color: 0xa6aaaf, metalness: 1, roughness: 0.18, normalMap: T.fresado, normalScale: new THREE.Vector2(0.16, 0.16),
    anisotropy: 0.5, anisotropyMap: T.aniso, envMapIntensity: 1.0 });
  const canto = new THREE.MeshPhysicalMaterial({ color: 0xa9adb2, metalness: 1, roughness: 0.22, normalMap: T.satinado, normalScale: new THREE.Vector2(0.15, 0.15), envMapIntensity: 1.0 });
  const borde = new THREE.MeshPhysicalMaterial({ color: 0xb6babf, metalness: 1, roughness: 0.15, normalMap: T.satinado, normalScale: new THREE.Vector2(0.08, 0.08), envMapIntensity: 1.0 });
  const pomo = new THREE.MeshStandardMaterial({ color: 0xe4e7ea, metalness: 1, roughness: 0.06, envMapIntensity: 1.1 }), pomo0 = pomo.clone();
  const barril = new THREE.MeshStandardMaterial({ color: 0xc3c7cb, metalness: 1, roughness: 0.14, normalMap: T.torno, normalScale: new THREE.Vector2(0.25, 0.25) });
  const pavon = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 1, roughness: 0.32 });
  const marco = new THREE.MeshStandardMaterial({ color: 0x8a8e94, metalness: 1, roughness: 0.36 });
  const negro = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
  const iman = new THREE.MeshStandardMaterial({ color: 0xe9e9e9, vertexColors: true, metalness: 1, roughness: 0.11, envMapIntensity: 1.0 });   // (si no hay rotor propio)
  return { panel, canto, borde, pomo, pomo0, barril, pavon, marco, negro, iman };
}

// ------------------------------------------------------------------ su estudio (PMREM propio, en coordenadas de la puerta)
// Una caja de luz grande delante (+Z: la cara de la puerta vista de frente la refleja entera, con un degradado que sube), otra al lado
// derecho (la hoja que se abre hacia dentro la barre), una tira cenital (los cantos de arriba), una tira vertical delante a la izquierda
// y otra de contra detrás a la derecha (cantos, bisagras, pomo), una caja detrás y alta (las caras de arriba: el plato) y una caja baja
// delante, bajo el horizonte (las hojas de pie vistas desde arriba en la frase 6 destellan al pasar). Se gira con giroLuz según la cámara.
// Con banda (frases 5 y 6, la puerta en su poste): además una banda tenue de 360° bajo el horizonte (de −8° a −45°): una cara de pie vista
// desde arriba refleja justo esa franja, así la hoja que gira nunca se queda negra (luz suave constante; la caja baja da el destello).
const GIRO5 = 1.5 * Math.PI - PD.azCam;            // frase 5: la caja, en el reflejo de la cara de delante vista desde la cámara
const GIRO6 = PD.azCam - 1.5 * Math.PI;            // frase 6: la caja de detrás, en el reflejo de la cara de arriba del plato
export { GIRO5, GIRO6, AV };
function texLuz(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) * 2 - 1), v = 1 - y / (h - 1), a = f(u, v), i = (y * w + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * cl(a)); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}
function entornoPuerta(renderer, banda = false) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0, 0, 0);
  if (banda) {
    // cilindro abierto (radio 6 m) de y = −6 (−45°) a y = −0,84 (−8°), con los bordes suaves y algo más claro arriba
    const tb = texLuz(4, 128, (u, v) => sm(v, 0.0, 0.35) * (1 - sm(v, 0.80, 1.0)) * (0.75 + 0.25 * v));
    const cil = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 5.16, 64, 1, true),
      new THREE.MeshBasicMaterial({ map: tb, color: new THREE.Color(0.24, 0.24, 0.24), side: THREE.DoubleSide }));
    cil.position.y = -0.84 - 5.16 / 2; sc.add(cil);
  }
  const borde = (u, a = 0.6) => 1 - sm(u, a, 1.0);
  const caja = texLuz(128, 256, (u, v) => borde(u, 0.55) * sm(v, 0.0, 0.10) * (1 - sm(v, 0.94, 1.0)) * (0.06 + 0.94 * Math.pow(v, 1.6)));
  const tira = texLuz(64, 256, (u, v) => borde(u, 0.5) * (1 - sm(Math.abs(v * 2 - 1), 0.80, 1.0)));
  const baja = texLuz(128, 128, (u, v) => borde(u, 0.40) * (1 - sm(v, 0.88, 1.0)) * Math.pow(v, 2.2));
  const pon = (p, w, h, I, t) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(I, I, I), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, p[1] * 0.35, 0); sc.add(m);
  };
  pon([0.0, 1.6, 7.0], 8.0, 5.2, 2.3, caja);         // caja grande delante (de −9° a 33° de altura, ±30° a los lados; degradado)
  pon([6.9, 1.4, -1.2], 3.0, 4.6, 1.3, caja);        // caja al lado derecho (la hoja que se abre la barre con su reflejo)
  pon([0.0, 6.0, 0.8], 8.0, 0.7, 4.5, tira);         // tira cenital
  pon([-5.5, 1.5, 2.6], 0.55, 5.5, 3.2, tira);       // tira vertical delante a la izquierda
  pon([5.0, 1.2, -3.0], 0.45, 5.0, 3.0, tira);       // tira de contra detrás a la derecha
  pon([0.0, 3.2, -6.5], 7.0, 3.2, 1.7, caja);        // caja detrás y alta (las caras de arriba)
  pon([0.0, -3.0, 2.0], 8.0, 2.0, 0.06, tira);       // rebote muy tenue del suelo
  pon([0.0, -3.4, 6.2], 6.5, 3.6, 0.55, baja);        // caja baja delante (de −15° a −40°: la ven las caras de pie desde arriba, frase 6)
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(sc, 0, 0.1, 100); pm.dispose();
  return rt.texture;
}

// ------------------------------------------------------------------ la hoja que se aplana y se funde (en el sombreador de vértices)
// Cada vértice (x radial, y altura, z grueso) va hacia su sitio en el plato: la altura se comprime entre la cara de abajo del plato y el
// asiento de los imanes (aplana), el grueso se abre en un ángulo de ±7,5° (z → θ) y el radio se estira hasta el borde (funde). Las
// normales salen exactas del jacobiano (cofactor), así los reflejos siguen bien durante todo el cambio.
const MORFO = {
  uFA: { value: 0 }, uFF: { value: 0 },
  uKt: { value: (Math.PI / PD.n) / (PD.T / 2) * 1.003 }, uY0: { value: PD.y0 }, uYb: { value: PD.yB },
  uSy: { value: (PD.yT - PD.yB) / PD.H }, uRx: { value: PD.Rp / PD.xB },
};
const GLSL_MORFO = /* glsl */`
  uniform float uFA, uFF, uKt, uY0, uYb, uSy, uRx;
  vec3 morfoP(vec3 p) {
    float y = mix(p.y, uYb + (p.y - uY0) * uSy, uFA);
    float r = p.x * uRx, a = p.z * uKt;
    vec2 xz = mix(p.xz, vec2(r * cos(a), r * sin(a)), uFF);
    return vec3(xz.x, y, xz.y);
  }
  vec3 morfoN(vec3 p, vec3 n) {
    float a = p.z * uKt, ca = cos(a), sa = sin(a);
    float A = (1.0 - uFF) + uFF * uRx * ca, B = -uFF * p.x * uRx * uKt * sa;
    float C = uFF * uRx * sa, D = (1.0 - uFF) + uFF * p.x * uRx * uKt * ca;
    float E = (1.0 - uFA) + uFA * uSy;
    return normalize(vec3(E * (D * n.x - C * n.z), (A * D - B * C) * n.y, E * (-B * n.x + A * n.z)));
  }`;
// lo mismo en la CPU: dónde deja el morfo un punto de la hoja, y el giro (rotation.y) que lleva la normal de la cara de delante (+Z)
// a donde la deja el morfo (A y C del jacobiano: la normal (0, 0, 1) pasa a (−C, 0, A))
function morfoCPU(x, y, z) {
  const FA = MORFO.uFA.value, FF = MORFO.uFF.value, r = x * MORFO.uRx.value, a = z * MORFO.uKt.value;
  return V(lerp(x, r * Math.cos(a), FF), lerp(y, MORFO.uYb.value + (y - MORFO.uY0.value) * MORFO.uSy.value, FA), lerp(z, r * Math.sin(a), FF));
}
function morfoGiroCara(z) {
  const FF = MORFO.uFF.value, a = z * MORFO.uKt.value;
  return -Math.atan2(FF * MORFO.uRx.value * Math.sin(a), (1 - FF) + FF * MORFO.uRx.value * Math.cos(a));
}
function morfear(mat) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, MORFO);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_MORFO)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = morfoN(position, normal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = morfoP(position);');
  };
  mat.customProgramCacheKey = () => 'puertaMorfo';
  return mat;
}

// ------------------------------------------------------------------ geometría
const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
// losa: forma en (x, y) extruida en z, centrada en z0, grueso total g, chaflán c a 45° (las paredes quedan en el contorno de la forma)
function losa(x0, y0, x1, y1, g, c, z0 = 0, steps = 1, agujero = null) {
  const sh = rect(x0 + c, y0 + c, x1 - c, y1 - c);
  if (agujero) { const [a, b, cc, d] = agujero; const hp = new THREE.Path(); hp.moveTo(a - c, b - c); hp.lineTo(a - c, d + c); hp.lineTo(cc + c, d + c); hp.lineTo(cc + c, b - c); hp.closePath(); sh.holes.push(hp); }
  const prof = Math.max(1e-4, g - 2 * c);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelSegments: 1, steps, curveSegments: 1 });
  geo.translate(0, 0, z0 - prof / 2);
  return geo;
}
// caja con chaflán (marco)
const caja = (x0, x1, y0, y1, z0, z1, c) => losa(x0, y0, x1, y1, z1 - z0, c, (z0 + z1) / 2);
// superficie de revolución alrededor de Y a partir de un perfil (r, y) en sentido antihorario
function revol(pts, n = 64) { const g = U.torno(pts, n); g.rotateX(-Math.PI / 2); return g; }
const plano = g => (g.index ? g.toNonIndexed() : g);

function geoHoja() {
  const { xA, xB, y0, y1, T, tB, mB, ch } = PD;
  const nucleo = losa(xA, y0, xB, y1, T - 2 * tB, ch, 0, 8);                              // grupos: 0 caras, 1 cantos y chaflanes
  const hueco = [xA + mB, y0 + mB, xB - mB, y1 - mB];
  const aro = losa(xA + ch + 0.004, y0 + ch + 0.004, xB - ch - 0.004, y1 - ch - 0.004, tB, 0.0015, 0, 1, hueco);
  const aroF = aro.clone(); aroF.translate(0, 0, T / 2 - tB / 2);
  const aroB = aro.clone(); aroB.translate(0, 0, -T / 2 + tB / 2);
  // lengüetas de las bisagras (del barril al canto de la hoja), una por nudillo de la hoja
  const leng = PD.yBar.map(yb => { const g = new THREE.BoxGeometry(0.055, PD.hK - 0.014, 0.034); g.translate(0.0575, yb + PD.hK / 2 + 0.001, 0); return plano(g); });
  const relieve = mergeGeometries([plano(aroF), plano(aroB), ...leng].map(g => { g.clearGroups(); return g; }));
  return { nucleo, relieve };
}
function geoPomo() {
  // de la cara hacia fuera (z): roseta con chaflán, cuello y bola achatada (perfil antihorario: normales afuera)
  const P = [[0, 0], [0.048, 0], [0.050, 0.002], [0.050, 0.008], [0.047, 0.0115], [0.018, 0.0125], [0.0135, 0.017], [0.0125, 0.025], [0.0125, 0.039],
    [0.015, 0.046], [0.023, 0.052], [0.030, 0.058], [0.0345, 0.066], [0.0350, 0.073], [0.0315, 0.083], [0.0235, 0.0905], [0.012, 0.0945], [0, 0.0955]];
  return U.torno(P, 56);
}
function geoNudillo(arriba) {
  // nudillo de barril (largo hK) con chaflanes y remate abombado; arriba = el de la hoja (remate arriba), si no el del marco (abajo)
  const { rBar: r, hK: h } = PD;
  const P = [[0, 0], [r - 0.003, 0], [r, 0.003], [r, h - 0.004], [r - 0.004, h], [0.047, h], [0.045, h + 0.010], [0.037, h + 0.019], [0.023, h + 0.025], [0, h + 0.027]];
  return revol(arriba ? P : P.map(([a, b]) => [a, -b]).reverse(), 64);     // el de abajo: espejo (y el perfil al revés: sigue antihorario)
}
function geoPoste() {
  const P = [[0, 0], [0.150, 0], [0.152, 0.004], [0.152, 0.018], [0.148, 0.024], [0.060, 0.026], [0.050, 0.034], [PD.rPoste, 0.046],
    [PD.rPoste, PD.hPoste - 0.03], [PD.rPoste - 0.002, PD.hPoste - 0.016], [0.031, PD.hPoste - 0.004], [0, PD.hPoste]];
  return revol(P, 72);
}
// imán de disco.js (mismo sector, mismo bisel), centrado en el ángulo 0, ya a escala k y a la altura del asiento
function geoIman(j) {
  const DM = DISCO.DIM, pIm = TAU / DM.nIm, ha = (pIm - DM.hueco) / 2, b = 0.0006;
  const sh = U.sector(DM.rIm0 + b, DM.rIm1 - b, -ha + b / DM.rIm0, ha - b / DM.rIm0, 24);
  const g = U.ext(sh, DM.hIm - 2 * b, b, 2, 12, 0.6); g.rotateX(-Math.PI / 2); g.translate(0, DM.yAsiento + b, 0);
  g.scale(PD.k, PD.k, PD.k); g.translate(0, PD.Yd, 0);
  const c = j % 2 ? [0.80, 0.80, 0.81] : [0.88, 0.875, 0.86];
  const n = g.attributes.position.count, cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) cc.set(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  // centro (para crecer desde él)
  g.computeBoundingBox(); const cen = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-cen.x, -cen.y, -cen.z);
  return { g, cen };
}

// ------------------------------------------------------------------ líneas de luz (cotas y estela): cada tramo es un cuadro que se abre
// en pantalla (ancho fijo en píxeles, o del tamaño en el mundo), aditivo en HDR; extremos redondos o planos.
const VS_L = /* glsl */`
  attribute vec3 aA; attribute vec3 aB; attribute vec4 aC; attribute vec2 aE;
  uniform vec2 res; uniform float px, mundo, tapas;
  varying vec3 vCol; varying vec2 vQ; varying float vL; varying float vW; varying vec2 vE;
  vec4 recorta(vec4 p, vec4 q) { if (p.w >= 0.02) return p; return mix(p, q, (0.02 - p.w) / (q.w - p.w)); }
  void main() {
    vec4 pa = projectionMatrix * modelViewMatrix * vec4(aA, 1.0);
    vec4 pb = projectionMatrix * modelViewMatrix * vec4(aB, 1.0);
    vCol = aC.rgb; vE = aE; vQ = vec2(0.0); vL = 1.0; vW = 1.0;
    if ((pa.w < 0.02 && pb.w < 0.02) || dot(aC.rgb, vec3(1.0)) <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec4 qa = recorta(pa, pb), qb = recorta(pb, pa);
    vec2 h = res * 0.5, sa = qa.xy / qa.w * h, sb = qb.xy / qb.w * h;
    float wa = mundo > 0.5 ? aC.w * projectionMatrix[1][1] * h.y / qa.w : px;
    float wb = mundo > 0.5 ? aC.w * projectionMatrix[1][1] * h.y / qb.w : px;
    float x = position.x, w = max(mix(wa, wb, x), 0.7);
    vec2 d = sb - sa; float L = length(d);
    vec2 dir = L > 1e-4 ? d / L : vec2(1.0, 0.0), nr = vec2(-dir.y, dir.x);
    vec2 s = mix(sa - dir * w * tapas, sb + dir * w * tapas, x) + nr * w * position.y;
    vec4 p = mix(qa, qb, x);
    gl_Position = vec4(s / h * p.w, p.z, p.w);
    vQ = vec2(mix(-w * tapas, L + w * tapas, x), position.y); vL = L; vW = w;
  }`;
const FS_L = /* glsl */`
  uniform float blando, op;
  varying vec3 vCol; varying vec2 vQ; varying float vL; varying float vW; varying vec2 vE;
  float perfil(float q) { return blando > 0.5 ? exp(-2.6 * q * q) : 1.0 - smoothstep(0.45, 1.0, abs(q)); }
  void main() {
    float a = perfil(vQ.y) * mix(vE.x, vE.y, clamp(vQ.x / max(vL, 1.0), 0.0, 1.0));
    if (vQ.x < 0.0) a *= perfil(vQ.x / vW);
    if (vQ.x > vL) a *= perfil((vQ.x - vL) / vW);
    gl_FragColor = vec4(vCol * a * op, 1.0);
  }`;
function lineas(n, o = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const C = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), E = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  for (const a of [A, B, C, E]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aA', A); g.setAttribute('aB', B); g.setAttribute('aC', C); g.setAttribute('aE', E); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { res: { value: new THREE.Vector2(1080, 1920) }, px: { value: o.px ?? 1.3 }, mundo: { value: o.mundo ? 1 : 0 }, tapas: { value: o.tapas ?? 1 },
      blando: { value: o.blando ? 1 : 0 }, op: { value: 1 } },
    vertexShader: VS_L, fragmentShader: FS_L, transparent: true, depthWrite: false, depthTest: o.depthTest ?? false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = o.orden ?? 20;
  let k = 0;
  const L = {
    m, mat,
    empieza() { k = 0; },
    tramo(a, b, col, ancho = 0, ea = 1, eb = 1) {
      if (k >= n) return;
      A.setXYZ(k, a.x, a.y, a.z); B.setXYZ(k, b.x, b.y, b.z); C.setXYZW(k, col[0], col[1], col[2], ancho); E.setXY(k, ea, eb); k++;
    },
    acaba() { g.instanceCount = k; for (const a of [A, B, C, E]) a.needsUpdate = true; m.visible = k > 0; },
  };
  return L;
}

// ------------------------------------------------------------------ construcción
export function build(S, o = {}) {
  const T = texturas(), MT = materiales();
  const G = new THREE.Group(); G.name = 'PUERTA';
  const montaje = new THREE.Group(); montaje.name = 'montaje'; G.add(montaje);
  const res = S.renderer ? S.renderer.getDrawingBufferSize(new THREE.Vector2()) : new THREE.Vector2(1080, 1920);

  // ---- marco de cámara acorazada (frase 3): jambas, dintel, umbral y los topes delante de la hoja; detrás, el vacío negro
  const marco = new THREE.Group(); marco.name = 'marco'; montaje.add(marco);
  {
    const z0 = -0.16, z1 = 0.16, c = 0.008, xi = -0.075, xd = PD.xB + 0.010, ys = PD.y1 + 0.010;
    const piezas = [
      caja(xi - 0.17, xi, 0.012, ys, z0, z1, c),                 // jamba de las bisagras
      caja(xd, xd + 0.17, 0.012, ys, z0, z1, c),                 // jamba del pomo
      caja(xi - 0.17, xd + 0.17, ys, ys + 0.17, z0, z1, c),      // dintel
      caja(xi - 0.17, xd + 0.17, 0.0, 0.012, z0, z1, 0.002),     // umbral
      caja(xd - 0.04, xd, 0.012, ys - 0.04, PD.T / 2 + 0.003, PD.T / 2 + 0.041, 0.004),        // tope del lado del pomo
      caja(0.07, xd, ys - 0.04, ys, PD.T / 2 + 0.003, PD.T / 2 + 0.041, 0.004),                // tope de arriba
    ];
    const mm = new THREE.Mesh(mergeGeometries(piezas.map(g => { g.clearGroups(); return plano(g); })), MT.marco); marco.add(mm);
    // lengüetas de los nudillos del marco (a la jamba)
    const lg = PD.yBar.map(yb => { const g = new THREE.BoxGeometry(0.04, PD.hK - 0.014, 0.034); g.translate(-0.07, yb - PD.hK / 2 - 0.001, 0); return plano(g); });
    marco.add(new THREE.Mesh(mergeGeometries(lg), MT.marco));
  }
  const vacio = new THREE.Mesh(new THREE.BoxGeometry(PD.xB + 0.085, PD.y1 + 0.0, 6.04), MT.negro);
  vacio.position.set((PD.xB + 0.010 - 0.075) / 2, 0.012 + (PD.y1 - 0.002) / 2, -0.16 - 3.02); vacio.name = 'vacio'; marco.add(vacio);

  // ---- poste (frases 5 y 6): el eje de las bisagras, con su pie en el suelo
  const poste = new THREE.Group(); poste.name = 'poste'; montaje.add(poste);
  const posteM = new THREE.Mesh(geoPoste(), MT.barril); poste.add(posteM);

  // ---- bisagras: nudillos del marco (fijos) y de la hoja (giran con la hoja 0), con una arandela pavonada en cada junta
  const bisagras = new THREE.Group(); bisagras.name = 'bisagras'; montaje.add(bisagras);
  const nudFijos = new THREE.Group(), nudHoja = new THREE.Group(); bisagras.add(nudFijos, nudHoja);
  {
    const gA = geoNudillo(true), gB = geoNudillo(false), ar = revol([[0.030, -0.001], [0.058, -0.001], [0.058, 0.001], [0.030, 0.001]], 48);
    for (const yb of PD.yBar) {
      const a = new THREE.Mesh(gA, MT.barril); a.position.y = yb + 0.001; nudHoja.add(a);
      const b = new THREE.Mesh(gB, MT.barril); b.position.y = yb - 0.001; nudFijos.add(b);
      const w = new THREE.Mesh(ar, MT.pavon); w.position.y = yb; nudFijos.add(w);
    }
  }

  // ---- el rotor de disco.js (el plato fundido; traspaso exacto al del director)
  let rotor = null;
  if (o.rotor !== false) {
    rotor = DISCO.build(S, { calidad: 1 });
    rotor.partes.estator.visible = false; rotor.partes.rotSup.visible = false;
    rotor.G.position.set(0, PD.Yd, 0); rotor.G.scale.setScalar(PD.k); rotor.G.visible = false;
    montaje.add(rotor.G);
  }
  // los imanes de las hojas: el mismo material que los de disco.js (copia: el destello no toca al rotor)
  const matIman = rotor ? rotor.partes.mats.iman.clone() : MT.iman;
  matIman.emissive = new THREE.Color(0, 0, 0);

  // ---- las 24 hojas (la 0 es la puerta): cada una con su losa, su relieve, su pomo y su imán
  const GH = geoHoja(), gPomo = geoPomo();
  const hojas = [];
  for (let j = 0; j < PD.n; j++) {
    const giro = new THREE.Group(); giro.name = 'hoja' + j; montaje.add(giro);
    const crece = new THREE.Group(); giro.add(crece);
    const mats = { panel: morfear(MT.panel.clone()), canto: morfear(MT.canto.clone()), borde: morfear(MT.borde.clone()) };
    for (const m of Object.values(mats)) m.emissive = new THREE.Color(0, 0, 0);
    const nuc = new THREE.Mesh(GH.nucleo, [mats.panel, mats.canto]), rel = new THREE.Mesh(GH.relieve, mats.borde);
    crece.add(nuc, rel);
    const pomo = new THREE.Group(); pomo.position.set(PD.pomoX, PD.pomoY, PD.zC); giro.add(pomo);
    const pomoM = new THREE.Mesh(gPomo, j === 0 ? MT.pomo0 : MT.pomo); pomo.add(pomoM);    // (el de la puerta se apaga con ella en el vacío)
    const gi = geoIman(j), iman = new THREE.Mesh(gi.g, matIman); iman.position.copy(gi.cen); iman.visible = false; giro.add(iman);
    hojas.push({ giro, crece, mats, pomo, pomoM, iman, imanCen: gi.cen });
  }

  // ---- su estudio (PMREM propio) en todos los aceros de la puerta; los imanes se quedan con el de la escena (como los de disco.js).
  // Dos: sin banda (frase 3, con su marco) y con la banda tenue bajo el horizonte (frases 5 y 6). Para el traspaso, las hojas pasan a la
  // luz de la escena (envEsc) y a su acero (el de los platos de disco.js) antes de fundirse con el rotor: sin salto de brillo.
  const entorno = entornoPuerta(S.renderer), entornoB = entornoPuerta(S.renderer, true);
  const envEsc = S.scene ? S.scene.environment : null;
  const matsEnv = [MT.pomo, MT.pomo0, MT.barril, MT.pavon, MT.marco], matsHoja = [];
  for (const h of hojas) { matsEnv.push(h.mats.panel, h.mats.canto, h.mats.borde); matsHoja.push(h.mats.panel, h.mats.canto, h.mats.borde); }
  for (const m of matsEnv) { m.envMap = entorno; m.userData.I = m.envMapIntensity; }
  for (const m of matsHoja) { m.userData.c0 = m.color.clone(); m.userData.r0 = m.roughness; m.userData.a0 = m.anisotropy || 0; }
  const aceroC = rotor ? rotor.partes.mats.acero.color.clone() : new THREE.Color(0xbfc2c7), aceroR = rotor ? rotor.partes.mats.acero.roughness : 0.25;

  // ---- flecha de luz «FUERZA» (tubo y punta de neón con pulsos que corren hacia la punta) y el medidor que lleva detrás
  const flecha = new THREE.Group(); flecha.name = 'flecha'; G.add(flecha);
  const matF = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(1.0, 0.95, 0.86) }, inten: { value: 1 }, fase: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vZ; void main(){ vZ = position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 col; uniform float inten, fase; varying vec3 vN; varying vec3 vV; varying float vZ;
      void main(){
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float pulso = pow(0.5 + 0.5 * cos(6.2832 * (vZ / 0.16 + fase)), 8.0);
        gl_FragColor = vec4(col * inten * (1.1 + 1.4 * f * f + 1.2 * pulso), 1.0);
      }`,
  });
  {
    const cab = new THREE.ConeGeometry(0.040, 0.105, 40, 1); cab.rotateX(-Math.PI / 2); cab.translate(0, 0, 0.0525);
    const tub = new THREE.CylinderGeometry(0.0125, 0.0125, LF - 0.10, 24, 1); tub.rotateX(Math.PI / 2); tub.translate(0, 0, 0.10 + (LF - 0.10) / 2);
    const tapa = new THREE.SphereGeometry(0.0125, 20, 10); tapa.translate(0, 0, LF);
    flecha.add(new THREE.Mesh(mergeGeometries([plano(cab), plano(tub), plano(tapa)]), matF));
  }
  const medidor = new THREE.Group(); medidor.name = 'medidor'; G.add(medidor);
  const MED = {};
  {
    const R0 = 0.064;
    const bisel = U.torno([[R0 - 0.002, 0.004], [R0, -0.002], [R0 + 0.010, -0.002], [R0 + 0.0125, 0.002], [R0 + 0.0125, 0.010], [R0 + 0.009, 0.0145], [R0 + 0.002, 0.0145], [R0 - 0.001, 0.011]], 72);
    const caja_ = U.torno([[0, -0.030], [R0 + 0.008, -0.030], [R0 + 0.011, -0.026], [R0 + 0.011, -0.002], [0, -0.002]], 72);
    medidor.add(new THREE.Mesh(bisel, MT.pomo), new THREE.Mesh(caja_, MT.pavon));
    const esfera = new THREE.Mesh(new THREE.CircleGeometry(R0, 72), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.6, metalness: 0,
      emissive: 0xffffff, emissiveMap: T.esfera, emissiveIntensity: 1.25 }));
    esfera.position.z = 0.0005; medidor.add(esfera);
    // zona roja que se enciende cuando la aguja entra
    const rojo = new THREE.Mesh(new THREE.RingGeometry(R0 * 0.73, R0 * 0.83, 48, 1, Math.PI / 2 - 135 * GR, 67.5 * GR),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.12, 0.06), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    rojo.position.z = 0.0012; medidor.add(rojo);
    // aguja (con contrapeso) y tapón
    const ag = new THREE.Shape(); ag.moveTo(-0.0022, -0.014); ag.lineTo(0.0022, -0.014); ag.lineTo(0.0011, 0.054); ag.lineTo(-0.0011, 0.054); ag.closePath();
    const aguja = new THREE.Mesh(new THREE.ShapeGeometry(ag), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.05, 1.8) }));
    const pivote = new THREE.Group(); pivote.position.z = 0.0035; pivote.add(aguja); medidor.add(pivote);
    const tapon = new THREE.Mesh(U.torno([[0, 0.006], [0.0042, 0.006], [0.0062, 0.003], [0.0062, 0], [0, 0]].reverse(), 32), MT.pomo);
    tapon.position.z = 0.002; medidor.add(tapon);
    // cristal: solo su reflejo (aditivo)
    const cristal = new THREE.Mesh(new THREE.CircleGeometry(R0 + 0.002, 72), new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.04, metalness: 0,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 2.2 }));
    cristal.position.z = 0.009; medidor.add(cristal);
    Object.assign(MED, { pivote, rojo, esfera });
    medidor.scale.setScalar(1.5);
  }

  // ---- cotas (r y R) y estela de los pomos
  const cotas = lineas(48, { px: 1.25, depthTest: false, orden: 22 });
  const estela = lineas(260, { mundo: true, blando: true, tapas: 0, depthTest: true, orden: 12 });
  for (const L of [cotas, estela]) L.mat.uniforms.res.value.copy(res);
  cotas.m.name = 'cotas'; estela.m.name = 'estela';
  G.add(cotas.m, estela.m);

  const P = {
    G, PD,
    partes: { montaje, marco, vacio, hojas, bisagras, poste, flecha, medidor, cotas: cotas.m, estela: estela.m, rotor, mats: MT, entorno, entornoB },
    estado: {},
    rIman: hojas[0].imanCen.x,                        // radio de los imanes (centro del anillo) en el plato: la «R»
  };

  // ---- anclas (mundo)
  const _m = new THREE.Matrix4();
  const mundo = p => { G.updateMatrixWorld(); return p.clone().applyMatrix4(G.matrixWorld); };
  P.ancla = {
    eje: (y = PD.pomoY) => mundo(V(0, y - (P.estado.bajo || 0), 0)),
    pomo: (j = 0) => { const h = hojas[j]; h.pomo.updateMatrixWorld(); return h.pomo.localToWorld(V(0, 0, PD.pomoZ)); },
    empuje: () => mundo(P.estado.puntaFlecha || local(PD.palmo, PD.pomoY, PD.zC, P.estado.psi || 0)),
    disco: () => {
      G.updateMatrixWorld();
      _m.compose(V(0, PD.Yd - (P.estado.bajo || 0), 0), new THREE.Quaternion(), V(PD.k, PD.k, PD.k)).premultiply(G.matrixWorld);
      const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), esc = new THREE.Vector3(); _m.decompose(pos, quat, esc);
      return { pos, quat, escala: esc.x, matriz: _m.clone() };
    },
  };
  // pone un objeto (D.G, o el grupo que lo lleva con el polvo) exactamente donde está el plato fundido
  P.colocar = obj => {
    const d = P.ancla.disco(), m = d.matriz.clone();
    if (obj.parent) { obj.parent.updateMatrixWorld(); m.premultiply(new THREE.Matrix4().copy(obj.parent.matrixWorld).invert()); }
    m.decompose(obj.position, obj.quaternion, obj.scale);
    obj.updateMatrixWorld(true);
  };

  // ---- set
  const colLuz = [1.0, 0.95, 0.86];
  P.set = (e = {}) => {
    const st = P.estado = {
      escena: 'libre', bajo: 0, psi: 0, pomoGiro: 0, oscuro: 0, hojas: null, aplana: 0, funde: 0, iman: 0, rotor: 0, sinRotor: false, t: 0,
      estela: null, flecha: null, medidor: null, cota1: null, cota2: null, luz: 1, giroLuz: 0, camPos: null,
      aEscena: 0, comoDisco: 0, giroEsc: 0, luzEsc: 1, ...e,
    };
    const conMarco = st.escena === 'marco';
    montaje.position.y = -st.bajo;
    marco.visible = conMarco; poste.visible = !conMarco;
    MORFO.uFA.value = st.aplana; MORFO.uFF.value = st.funde;

    // fundido tramado: en cada subfotograma se ve o lo mío o el rotor (con muchos subfotogramas, un encadenado limpio)
    const tr = tramado(st.t);
    const verRotor = !!rotor && !st.sinRotor && st.rotor > 0 && tr < st.rotor;
    const verMio = !(st.rotor > 0 && tr < st.rotor);
    if (rotor) {
      rotor.G.visible = verRotor;
      if (verRotor) rotor.set({ ang: st.psi, exp: 0, onda: 0, luz: 0, base: 0, halo: 0, luzPunto: 0 });
    }

    // pomo e imán (igual en todas las hojas): el pomo va donde el morfo deja la cara; en «borde» se pone de pie sobre el sitio de su
    // imán, se encoge y el imán crece desde ahí (con un destello)
    const fi = cl(st.iman), cara = morfoCPU(PD.pomoX, PD.pomoY, PD.zC), giroC = morfoGiroCara(PD.zC);
    const va = eio(cl(fi / 0.7)), sP = 1 - sm(fi, 0.40, 0.95), sI = eo(sm(fi, 0.30, 1.0));
    const pp = V(lerp(cara.x, hojas[0].imanCen.x, va), lerp(cara.y, PD.yT, va), lerp(cara.z, hojas[0].imanCen.z, va));
    const rx = -Math.PI / 2 * va, ry = giroC * (1 - va);
    const eje = V(Math.sin(ry), -Math.cos(ry) * Math.sin(rx), Math.cos(ry) * Math.cos(rx));   // hacia dónde apunta el pomo
    const bola = pp.clone().addScaledVector(eje, PD.pomoZ * Math.max(sP, 0.3));
    P.estado.bola = bola;
    const flash = Math.sin(Math.PI * sm(fi, 0.25, 0.9)) ** 2 * 0.6;
    matIman.emissive.setRGB(colLuz[0] * flash, colLuz[1] * flash, colLuz[2] * flash);
    // hojas
    const ap = st.hojas;
    for (let j = 0; j < PD.n; j++) {
      const h = hojas[j], a = j === 0 ? (ap ? ap[0] : 1) : (ap ? ap[j] : 0);
      h.giro.visible = verMio && a > 0.001;
      if (!h.giro.visible) continue;
      h.giro.rotation.y = st.psi + j * TAU / PD.n;
      const s = eo(cl(a / 0.85));                       // nace de la estela (a la altura del pomo) hacia arriba y hacia abajo
      h.crece.scale.y = Math.max(0.002, s); h.crece.position.y = PD.pomoY * (1 - h.crece.scale.y);
      const brillo = Math.pow(1 - cl(a), 2.5) * 2.0;    // recién nacida: blanca de luz que se enfría
      for (const m of [h.mats.panel, h.mats.canto, h.mats.borde]) m.emissive.setRGB(colLuz[0] * brillo, colLuz[1] * brillo, colLuz[2] * brillo);
      h.pomo.position.copy(pp); h.pomo.rotation.set(rx, ry, st.pomoGiro);
      const sp = sP * Math.min(1, s * 1.2);
      h.pomo.scale.setScalar(Math.max(0.001, sp)); h.pomo.visible = sp > 0.01;
      h.iman.visible = sI > 0.01;
      if (h.iman.visible) h.iman.scale.set(sI, sI, lerp(0.35, 1, st.funde) * sI);
    }
    // bisagras: se aplanan con la hoja (la misma cuenta que el morfo en y); el poste se recoge hasta el eje de disco.js y engorda
    nudHoja.rotation.y = st.psi;
    const fa = st.aplana, sy = lerp(1, MORFO.uSy.value, fa), oy = fa * (PD.yB - PD.y0 * MORFO.uSy.value);
    for (const g of [nudHoja, nudFijos]) { g.scale.y = sy; g.position.y = oy; }
    bisagras.visible = verMio;
    {
      const DM = DISCO.DIM, top = lerp(PD.hPoste, PD.Yd - 0.0244 * PD.k, fa), bot = lerp(0, PD.Yd - 0.0805 * PD.k, fa);
      const rr = lerp(1, DM.rEje * PD.k / PD.rPoste, st.funde);
      posteM.scale.set(rr, (top - bot) / PD.hPoste, rr);
      posteM.position.y = bot;
      poste.visible = !conMarco && verMio;
    }

    // su estudio (con banda fuera del marco): intensidad y giro; la hoja 0 (y su pomo) se apagan al entrar en el vacío
    const envP = conMarco ? entorno : entornoB;
    for (const m of matsEnv) { m.envMap = envP; m.envMapIntensity = m.userData.I * st.luz; m.envMapRotation.set(0, st.giroLuz, 0); }
    for (const m of [hojas[0].mats.panel, hojas[0].mats.canto, hojas[0].mats.borde, MT.pomo0]) m.envMapIntensity *= 1 - 0.88 * st.oscuro;
    // antes del traspaso las hojas se vuelven el acero de los platos (color y rugosidad) y pasan a la luz de la escena (tramado: en una
    // fracción aEscena de los subfotogramas), con su giro (giroEsc = el giroLuz de E.set) y su intensidad
    const cd = cl(st.comoDisco);
    for (const m of matsHoja) {
      m.color.copy(m.userData.c0).lerp(aceroC, cd); m.roughness = lerp(m.userData.r0, aceroR, cd);
      if (m.userData.a0 > 0) m.anisotropy = lerp(m.userData.a0, 0.08, cd);     // (sigue > 0: el mismo programa)
    }
    if (envEsc && st.aEscena > 0 && tr < st.aEscena) {
      for (const m of matsHoja) { m.envMap = envEsc; m.envMapIntensity = st.luzEsc; m.envMapRotation.set(0, st.giroEsc, 0); }
    }

    // flecha y medidor
    const camW = st.camPos || (S.cam ? S.cam.position : V(0, 1, 5));
    // la flecha: x a lo largo de la hoja, z = punta por delante del fondo de la cara (0,004: la cara; ≈ 0,10: la punta del pomo),
    // retro = lo que le falta para llegar (viene volando de delante); el medidor va con ella, arriba y por delante, mirando a la cámara
    const fl = st.flecha, psiF = fl && fl.psi !== undefined ? fl.psi : st.psi;
    const xF = fl && fl.x !== undefined ? fl.x : PD.palmo, zF = fl && fl.z !== undefined ? fl.z : 0.004, atras = fl ? fl.retro || 0 : 0;
    P.estado.puntaFlecha = local(xF, PD.pomoY, PD.zC + zF, psiF);
    flecha.visible = !!fl && fl.op > 0.003;
    if (flecha.visible) {
      flecha.position.copy(local(xF, PD.pomoY, PD.zC + zF + atras, psiF)).add(V(0, -st.bajo, 0)); flecha.rotation.set(0, psiF, 0);
      flecha.scale.set(1, 1, 1 - 0.07 * (fl.presion || 0));
      matF.uniforms.inten.value = fl.op * (1 + 0.25 * (fl.presion || 0)); matF.uniforms.fase.value = (st.t * 2.2) % 1;
    }
    const md = st.medidor;
    medidor.visible = !!md && md.op > 0.003;
    if (medidor.visible) {
      medidor.position.copy(local(xF - 0.02, PD.pomoY + 0.27, PD.zC + zF + LF * 0.80 + atras, psiF)).add(V(0, -st.bajo, 0));
      medidor.lookAt(camW);                              // (lookAt toma el punto en el mundo y descuenta el giro de los padres)
      medidor.scale.setScalar(1.5 * eo(cl(md.op * 1.4)));
      MED.pivote.rotation.z = -lerp(-135, 135, cl(md.aguja)) * GR;
      MED.rojo.material.opacity = cl(md.rojo || 0);
    }

    // cotas
    cotas.empieza();
    const blanco = [2.4, 2.4, 2.4];
    const cota = (A, B, arriba, prog, op) => {
      if (op <= 0.003 || prog <= 0.001) return;
      const c = blanco.map(v => v * op), d = B.clone().sub(A), L = d.length(), u = d.clone().normalize();
      const fin = A.clone().addScaledVector(u, L * prog), pt = 0.045, an = 22 * GR;
      const flechita = (p, dir) => {                     // punta abierta hacia dir
        const n = arriba.clone(), b1 = p.clone().addScaledVector(dir, -pt * Math.cos(an)).addScaledVector(n, pt * Math.sin(an)),
          b2 = p.clone().addScaledVector(dir, -pt * Math.cos(an)).addScaledVector(n, -pt * Math.sin(an));
        cotas.tramo(b1, p, c); cotas.tramo(b2, p, c);
      };
      cotas.tramo(A, fin, c);
      cotas.tramo(A.clone().addScaledVector(arriba, -0.05), A.clone().addScaledVector(arriba, 0.05), c);
      flechita(A, u.clone().negate());
      if (prog > 0.98) { cotas.tramo(B.clone().addScaledVector(arriba, -0.05), B.clone().addScaledVector(arriba, 0.05), c); flechita(B, u); }
      else flechita(fin, u);
    };
    if (st.cota1) {
      // «r»: del eje de las bisagras (sale del barril) al punto de empuje en la cara, a la altura de la flecha (r ⟂ F)
      const A = cota1A(st.cota1, st.psi, st.bajo), B = cota1B(st.cota1, st.psi, st.bajo);
      cota(A, B, V(0, 1, 0), st.cota1.prog ?? 1, st.cota1.op);
    }
    if (st.cota2) {
      const az = st.cota2.az ?? (PD.azCam - Math.PI / 2), yc = PD.yT + 0.11 - st.bajo, r = st.cota2.r ?? P.rIman;
      const A = V(0, yc, 0), B = V(r * Math.cos(az), yc, -r * Math.sin(az));
      cota(A, B, V(0, 1, 0), st.cota2.prog ?? 1, st.cota2.op);
    }
    cotas.acaba();

    // estela de los pomos: un anillo a la altura y al radio de la bola del pomo (el pomo va detrás de su hoja: del); cada hoja nacida
    // deja su cola de luz detrás; al volverse imanes, se apaga a un hilo
    estela.empieza();
    const es = st.estela;
    if (es && es.int > 0.003 && verMio) {
      const N = 180, largo = Math.max(0.05, es.largo || 1);
      const rP = Math.hypot(bola.x, bola.z), del = Math.atan2(bola.z, bola.x), yP = bola.y;
      const brillo = new Float32Array(N);
      for (let j = 0; j < PD.n; j++) {
        const a = j === 0 ? (ap ? ap[0] : 1) : (ap ? ap[j] : 0); if (a < 0.02) continue;
        const ang0 = st.psi + j * TAU / PD.n - del;           // el pomo de la hoja j (va detrás de la hoja)
        for (let i = 0; i < N; i++) {
          const th = i / N * TAU;
          let u = (ang0 - th) % TAU; if (u < 0) u += TAU;     // cuánto lleva detrás del pomo
          if (u < largo) brillo[i] += a * Math.exp(-3.2 * u / largo) * (1 - Math.exp(-u / 0.05));
        }
      }
      const k0 = es.int * (1 - 0.75 * sm(fi, 0.3, 0.9));
      for (let i = 0; i < N; i++) {
        const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, b0 = Math.min(1.6, brillo[i]), b1 = Math.min(1.6, brillo[(i + 1) % N]);
        if (b0 + b1 < 0.004) continue;
        const pA = V(rP * Math.cos(a0), yP, -rP * Math.sin(a0)), pB = V(rP * Math.cos(a1), yP, -rP * Math.sin(a1));
        estela.tramo(pA.add(V(0, -st.bajo, 0)), pB.add(V(0, -st.bajo, 0)), [4.6 * k0, 4.3 * k0, 3.8 * k0], 0.032, b0, b1);
      }
    }
    estela.acaba();
  };

  // ---- coreografías (también como métodos)
  P.estadoFrase3 = (t, M) => estadoFrase3(t, M, P);
  P.estadoFrase5 = (t, M) => estadoFrase5(t, M, P);
  P.estadoFrase6 = (t, M) => estadoFrase6(t, M, P);
  P.estadoEn = (t, M) => estadoEn(t, M, P);
  P.set({});
  return P;
}

// ================================================================== COREOGRAFÍAS
// Cámara: claves [t, px, py, pz, mx, my, mz, fov, apertura] en coordenadas de la puerta, Catmull-Rom no uniforme (como main.js).
function crNU(K, t, j) {
  const n = K.length;
  if (t <= K[0][0]) return K[0][j];
  if (t >= K[n - 1][0]) return K[n - 1][j];
  let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const k1 = K[i], k2 = K[i + 1];
  const k0 = i > 0 ? K[i - 1] : [k1[0] - (k2[0] - k1[0]), ...k1.slice(1)];
  const k3 = i + 2 < n ? K[i + 2] : [k2[0] + (k2[0] - k1[0]), ...k2.slice(1)];
  const [t0, t1, t2, t3] = [k0[0], k1[0], k2[0], k3[0]], [p0, p1, p2, p3] = [k0[j], k1[j], k2[j], k3[j]];
  const A1 = ((t1 - t) * p0 + (t - t0) * p1) / (t1 - t0), A2 = ((t2 - t) * p1 + (t - t1) * p2) / (t2 - t1), A3 = ((t3 - t) * p2 + (t - t2) * p3) / (t3 - t2);
  const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0), B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
  return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
}
const claveEn = (K, t) => K[0].slice(1).map((_, j) => crNU(K, t, j + 1));
const polar = (az, d, y) => V(d * Math.cos(az), y, -d * Math.sin(az));
function camaraMundo(P, p, m, fov, ap = 0, foco = null) {
  P.G.updateMatrixWorld();
  const pw = p.clone().applyMatrix4(P.G.matrixWorld), mw = m.clone().applyMatrix4(P.G.matrixWorld);
  const s = P.G.matrixWorld.getMaxScaleOnAxis();
  return { p: pw, m: mw, fov, ap: ap * s, foco: (foco ?? p.distanceTo(m)) * s };
}
const W_ = (P, p) => { P.G.updateMatrixWorld(); return p.clone().applyMatrix4(P.G.matrixWorld); };
function rot(txt, ancla, op, o = {}) { return { txt, ancla, op, fr: o.fr ?? 0.40, dx: o.dx ?? 0, dy: o.dy ?? 0.05, grande: !!o.grande }; }
// el rótulo «r», a media cota (debajo)
const anclaR = (P, c, psi) => W_(P, cota1A(c, psi).add(cota1B(c, psi)).multiplyScalar(0.5));
// «FUERZA» va encima del medidor (que viaja con la flecha y mira a la cámara): el punto de arriba de su bisel, en el mundo. (Junto a la
// flecha tapaba el medidor en la vista alta de la frase 5.) Necesita e.camara (mundo).
const anclaMedidor = (P, e) => {
  const fl = e.flecha || {}, md = e.medidor || {};
  const c = W_(P, local((fl.x ?? PD.palmo) - 0.02, PD.pomoY + 0.27 - (e.bajo || 0), PD.zC + (fl.z ?? 0.004) + LF * 0.80 + (fl.retro || 0), fl.psi ?? e.psi));
  const f = e.camara.m.clone().sub(e.camara.p).normalize(), arriba = V(0, 1, 0).addScaledVector(f, -f.y).normalize();
  return c.addScaledVector(arriba, 0.115 * eo(cl((md.op ?? 1) * 1.4)) * P.G.scale.x);
};
// temblor de la hoja empujada junto a las bisagras (rad)
const tiembla = t => (0.10 * Math.sin(t * TAU * 13.0) * Math.sin(t * TAU * 2.3 + 1.0) + 0.05 * Math.sin(t * TAU * 29.0)) * GR;

// lo que toca en t (frase 3 hasta mitad de camino a la 5; frase 5 hasta «Este»; luego la 6)
export function estadoEn(t, M, P) {
  if (t < (mk(M, 'puertaFin') + mk(M, 'puerta5')) / 2) return estadoFrase3(t, M, P);
  return t < mk(M, 'este') - AV ? estadoFrase5(t, M, P) : estadoFrase6(t, M, P);
}

// ---- FRASE 3 · «Y su truco lo usas tú al abrir una puerta.»: sube del suelo, se desbloquea, se abre hacia dentro y la cámara la cruza
export function estadoFrase3(t, M, P) {
  const tr = mk(M, 'truco') - AV, ab = mk(M, 'abrir') - AV, pu = mk(M, 'puerta') - AV;
  // sube (whoosh desde «truco» − 0,05, pico ≈ + 0,25): de 2,62 m bajo el suelo a ras, deprisa y frenando como una losa pesada
  // (el arranque brusco queda bajo el suelo: el dintel asoma a los 0,03 s)
  const xs = cl((t - (tr - 0.05)) / 0.85), bajo = 2.62 * Math.pow(1 - xs, 3);
  // desbloqueo («abrir»: el golpe de la cerradura): el pomo gira 80° y la hoja da un golpe seco de 0,35°
  const pomoGiro = -80 * GR * eio(sm(t, ab - 0.08, ab + 0.10));
  const dg = t - (ab + 0.03), golpe = dg > 0 ? 0.35 * GR * Math.exp(-dg * 14) * Math.min(1, dg * 60) : 0;
  // «puerta»: se suelta y se abre hacia dentro, pesada (parte de parada, la velocidad máxima a un tercio, frena hasta parar a 92°)
  const sA = cl((t - pu) / 1.05), abre = 1 - Math.pow(1 - sA, 3) * (1 + 3 * sA);
  const psi = golpe + 92 * GR * abre, oscuro = sm(psi, 45 * GR, 88 * GR);
  const e = {
    escena: 'marco', bajo, psi, pomoGiro, oscuro, t, luz: 1, giroLuz: 0,
    hojas: null, flecha: null, medidor: null, cota1: null, cota2: null, estela: null, ang: psi, w: 0, traspaso: false,
  };
  // cámara: baja y de tres cuartos (a la derecha: se ve el grueso del marco y de los barriles) mientras sube; gira despacio hasta
  // ponerse de frente y se acerca; en «puerta» un solo empujón por el hueco (a la derecha de la hoja, que se va hacia dentro) hasta
  // el vacío negro
  const K = [
    [tr - 0.25, 2.30, 0.72, 5.80, 0.46, 1.16, 0.0, 33, 0.0009],
    [tr + 0.80, 1.45, 0.88, 5.45, 0.49, 1.17, 0.0, 33, 0.0009],
    [pu - 0.05, 0.62, 1.05, 4.95, 0.52, 1.17, 0.0, 33, 0.0008],
    [pu + 0.40, 0.58, 1.10, 4.45, 0.60, 1.14, -1.0, 33, 0.0007],      // la puerta ya a 45°: el marco entero y el hueco negro
    [pu + 0.62, 0.70, 1.12, 1.90, 0.74, 1.11, -3.0, 35, 0.0003],      // el empujón (zambullida)
    [pu + 0.80, 0.76, 1.12, -0.40, 0.79, 1.10, -4.5, 38, 0.0],
    [pu + 1.10, 0.79, 1.10, -2.60, 0.81, 1.08, -6.0, 40, 0.0],
  ];
  const k = claveEn(K, t);
  e.camara = camaraMundo(P, V(k[0], k[1], k[2]), V(k[3], k[4], k[5]), k[6], k[7]);
  e.camara.foco = e.camara.p.distanceTo(W_(P, V(0.55, 1.1, 0.06)));
  e.camPos = e.camara.p;
  e.estudio = { centro: W_(P, V(0.505, 0, 0.3)), altura: 0.0, sombra: 0.0, charco: 1.2, giroLuz: Math.PI };    // la caja de luz grande, detrás de la cámara
  e.negro = 1 - sm(t, pu + 0.80, pu + 0.94);              // ya dentro del vacío: negro del todo para el corte (≈ 14,0 s)
  e.rotulos = [];
  e.mb = 10;
  return e;
}

// ---- FRASE 5 · «…como empujar una puerta junto a las bisagras.»: vista alta de tres cuartos (la puerta y su cota «r» desde arriba)
// → la cámara baja en arco a su lado, delante a la izquierda (puerta enorme); la flecha empuja a un palmo de las bisagras:
// cruje y apenas se mueve; el medidor al rojo; cota «r»
// (Javi: «explicarlo lentamente y mejor», sin latigazos) la cámara se queda quieta arriba mientras la flecha llega y empuja (la «r» y la
// fuerza, vistas desde arriba) y, cuando cruje, baja despacio: 1,6 s con smoothstep (pico ≈ 3,6 m/s; antes 0,6 s con eio∘sm: ≈ 30 m/s).
// Acaba en el mismo sitio y con la misma deriva que antes, así que la frase 6 (que sale de cam5 en «Este») no cambia.
function cam5(t, M) {
  const pu = mk(M, 'puerta5') - AV, bi = mk(M, 'bisagras') - AV;
  const s = sm(t, bi - 0.12, bi + 1.48);
  const arriba = polar(PD.azCam + 12 * GR, 2.30, 3.95), mArriba = V(0.45, 0.95, 0.05), medio = polar(PD.azCam + 6 * GR, 3.30, 2.30);
  const pBaja = polar(PD.azCam, 2.90, 0.40), mBaja = V(0.30, 1.05, 0.05);
  const u = 1 - s, p = arriba.clone().multiplyScalar(u * u).addScaledVector(medio, 2 * u * s).addScaledVector(pBaja, s * s);
  const m = mArriba.clone().lerp(mBaja, s);
  p.lerp(m, Math.min(0.10, Math.max(0, t - (pu + 0.58)) * 0.035));     // después, deriva lenta hacia la pieza (≈ 3,5 %/s)
  return { p, m, fov: lerp(36, 40, s), ap: lerp(0.0004, 0.0009, s) };
}
const aguja5 = (t, tM) => 0.03 + 0.90 * eo(sm(t, tM, tM + 0.42)) + 0.012 * Math.sin(t * TAU * 11) * sm(t, tM + 0.3, tM + 0.5);
const rojo5 = (t, tM) => sm(t, tM + 0.28, tM + 0.45) * (0.75 + 0.25 * Math.sin(t * TAU * 5));
export function estadoFrase5(t, M, P) {
  const pu = mk(M, 'puerta5') - AV, bi = mk(M, 'bisagras') - AV;
  const tF = bi - 0.20;                                     // la flecha llega (sonido «flecha»)
  const tC = bi + 0.02;                                     // crujido: la puerta se tensa
  const tM = bi + 0.15;                                     // medidor
  const tension = eo(sm(t, tC, tC + 0.55));
  const psi = 2.4 * GR * tension + tiembla(t) * tension * (0.6 + 0.4 * sm(t, tC + 0.5, tC + 0.9));
  const e = { escena: 'libre', bajo: 0, psi, t, luz: 1, giroLuz: GIRO5, hojas: null, estela: null, cota2: null, ang: psi, w: 0, traspaso: false };
  // flecha: llega volando de delante (0,16 s) y se clava a un palmo del eje; presiona (se encoge un poco al tensarse)
  const lleg = sm(t, tF - 0.16, tF);
  e.flecha = { op: sm(t, tF - 0.16, tF - 0.06), x: PD.palmo, z: 0.004, retro: 0.9 * (1 - eo(lleg)), presion: tension * (0.75 + 0.25 * Math.sin(t * TAU * 7)) };
  e.medidor = { op: sm(t, tF - 0.05, tF + 0.20), aguja: aguja5(t, tM), rojo: rojo5(t, tM) };
  e.cota1 = { op: sm(t, pu - 0.25, pu - 0.05), prog: eo(sm(t, pu - 0.25, pu + 0.12)), x: PD.palmo };
  const c = cam5(t, M);
  e.camara = camaraMundo(P, c.p, c.m, c.fov, c.ap);
  e.camPos = e.camara.p;
  e.estudio = { centro: W_(P, V(0.5, 0, 0)), altura: 0.0, sombra: 0.2, charco: 1, giroLuz: GIRO6 };
  e.negro = 1;
  e.rotulos = [
    rot('FUERZA', anclaMedidor(P, e), sm(t, tF - 0.02, tF + 0.14), { dy: 0.05, dx: 0 }),
    rot('r', anclaR(P, e.cota1, psi), e.cota1.op * sm(t, pu - 0.1, pu + 0.15), { dy: -0.045, fr: 0.5 }),
  ];
  e.mb = t > tF - 0.20 && t < tF + 0.03 ? 24 : 10;          // (la flecha llega volando: más subfotogramas, sin escalones)
  return e;
}

// ---- FRASE 6 · «Este empuja desde el pomo: sus imanes van en el borde de un plato.» y 2,4 s de plano héroe
// La ley de vueltas es la del sonido (compose_motor.py, puerta_gira): desde a6 = «pomo» − 0,03 + 0,45 hasta «plato» − 0,03 + 0,30,
// vueltas/s r(u) = 0,9 + 6,6·u^1,5; un «vuuum» cuando la fase es un número entero de vueltas (fase 0 en a6). La hoja pasa en cada uno
// por el acimut de la cámara (PD.azCam). Antes de a6, el golpe: arranca en «pomo» − 0,03 + 0,02, sube en 0,07 s a ωp y cae suave hasta
// 0,9 vueltas/s justo en a6 (ωp sale de que tiene que llegar a ese ángulo).
// la cámara de la frase 6 al acabar (quieta desde ≈ 30,1 s): plato entero de tres cuartos (coordenadas de la puerta; polar en PD.azCam)
export const CAM6 = { d: 6.40, y: 4.00, my: 0.98, fov: 36, ap: 0.0012 };
export function ley6(M) {
  const pomo = mk(M, 'pomo') - AV, a6 = pomo + 0.45, fin = mk(M, 'plato') - AV + 0.30, d6 = fin - a6;
  const phiFin = 0.9 * d6 + 6.6 * d6 / 2.5;
  const phi = tau => (tau <= 0 ? 0.9 * tau : tau <= d6 ? 0.9 * tau + 6.6 * d6 / 2.5 * Math.pow(tau / d6, 2.5) : phiFin + 7.5 * (tau - d6));
  const rps = tau => (tau <= 0 ? 0.9 : tau <= d6 ? 0.9 + 6.6 * Math.pow(tau / d6, 1.5) : 7.5);
  const tPhi = f => { let a = 0, b = d6 + 20; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (phi(c) < f) a = c; else b = c; } return a6 + (a + b) / 2; };
  return { pomo, a6, fin, d6, phi, rps, tPhi };
}
export function estadoFrase6(t, M, P) {
  const L = ley6(M);
  const es = mk(M, 'este') - AV, em = mk(M, 'empuja') - AV, bo = mk(M, 'borde') - AV, pl = mk(M, 'plato') - AV;
  const tLlega = em + 0.02;                               // la flecha llega al pomo (sonido «flecha»)
  const tb = L.pomo + 0.02;                               // golpe (sonido «puerta_vuela»)
  const psiRef = PD.azCam, psiB = 5.0 * GR;
  // ---- ángulo de la hoja: suelta la tensión (la flecha se va de las bisagras), cede un poco al empujar el pomo, el golpe y la ley
  let psi, w;
  if (t < tb) {
    const relaja = sm(t, es, es + 0.30), cede = eio(sm(t, tLlega + 0.10, tb - 0.04));
    psi = lerp(lerp(2.4 * GR, 1.6 * GR, relaja) + tiembla(t) * (1 - relaja), psiB, cede); w = 0;
  } else if (t < L.a6) {
    const tauR = 0.07, Dt = L.a6 - tb, Lb = Dt - tauR, wa = TAU * 0.9;
    const wp = ((psiRef - psiB) - wa * Lb * 2 / 3) / (tauR / 2 + Lb / 3);
    const tau = t - tb;
    if (tau < tauR) { const x = tau / tauR; psi = psiB + wp * tauR * (x * x * x - x * x * x * x / 2); w = wp * x * x * (3 - 2 * x); }
    else { const q = (Dt - tau) / Lb; psi = psiB + wp * tauR / 2 + wa * (tau - tauR) + (wp - wa) * Lb / 3 * (1 - q * q * q); w = wa + (wp - wa) * q * q; }
  } else { psi = psiRef + TAU * L.phi(t - L.a6); w = TAU * L.rps(t - L.a6); }
  // ---- hojas: nacen de la estela al cerrar vuelta (1 → 2 → 6 → 12 → 24); todas altas: una puerta giratoria que se llena
  const tandas = [[1.0, [12]], [2.0, [4, 8, 16, 20]], [2.5, [2, 6, 10, 14, 18, 22]], [3.0, [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23]]];
  const hojas = new Float32Array(PD.n); hojas[0] = 1;
  for (const [f, js] of tandas) { const tn = L.tPhi(f); const a = cl((t - tn) / 0.16); for (const j of js) hojas[j] = a; }
  // ---- en «borde» el cilindro de hojas se aplasta en un disco a la altura de los pomos; los pomos se vuelven imanes; se funden
  // en el plato y, justo antes de «plato» (el «clac» de encaje), el plato es ya el rotor de disco.js
  const aplana = eio(sm(t, L.tPhi(2.75), L.tPhi(3.75)));
  const funde = eio(sm(t, L.tPhi(3.4), L.tPhi(4.6)));
  const iman = sm(t, L.tPhi(3.45), L.tPhi(4.45));
  const rotor = sm(t, L.tPhi(4.7), pl + 0.01);
  // su estudio gira mientras la puerta da vueltas (no se nota): de la cara que mira la cámara (frase 5) a la cara de arriba del plato
  const e = { escena: 'libre', bajo: 0, psi, t, luz: 1, giroLuz: lerp(GIRO5, GIRO6, sm(t, tb, tb + 0.35)), hojas, aplana, funde, iman, rotor, ang: psi, w };
  e.traspaso = rotor >= 1;
  // ya aplanadas, las cuñas se vuelven el acero de los platos y pasan a la luz de la escena (la del rotor): el fundido con el rotor de
  // disco.js no cambia el brillo
  e.comoDisco = eio(sm(t, L.tPhi(3.6), L.tPhi(4.5)));
  e.aEscena = sm(t, L.tPhi(3.75), L.tPhi(4.55));
  e.giroEsc = GIRO6; e.luzEsc = 1;
  // ---- estela de luz del pomo: desde el golpe hasta que el plato es el rotor
  e.estela = { int: sm(t, tb, tb + 0.12) * (1 - sm(t, L.tPhi(4.6), pl + 0.22)) * (0.8 + 0.2 * sm(t, L.a6, L.tPhi(2))), largo: Math.min(TAU * 0.97, Math.max(0.15, w * 0.30), Math.max(0.03, psi - psiB)) };   // (no más larga que lo recorrido)
  // ---- flecha: deja las bisagras, va por la cara hasta el pomo (llega con su sonido) y empuja la bola; en «pomo» sale con la hoja
  const viaje = eio(sm(t, es + 0.10, tLlega));
  const sale = sm(t, tb, tb + 0.22);
  e.flecha = {
    op: 1 - sale, x: lerp(PD.palmo, PD.pomoX, viaje), z: lerp(0.004, PD.pomoL + 0.004, viaje),
    retro: Math.sin(Math.PI * viaje) * 0.10 + 0.25 * eo(sale),                       // se aparta un poco de la cara mientras viaja
    presion: (0.75 + 0.25 * Math.sin(t * TAU * 7)) * (1 - sm(t, es, es + 0.25)) + (t < tb ? 0.6 * sm(t, tLlega - 0.02, tLlega + 0.08) : 0),
    psi: t < tb ? psi : Math.min(psi, psiB + 40 * GR),
  };
  // medidor: con la flecha en el pomo, la aguja cae (hace falta mucha menos fuerza); se apaga con el golpe
  const tM5 = mk(M, 'bisagras') - AV + 0.15, baja = eio(sm(t, tLlega, tLlega + 0.40));
  e.medidor = { op: 1 - sm(t, tb + 0.02, tb + 0.20), aguja: lerp(aguja5(t, tM5), 0.16 + 0.004 * Math.sin(t * TAU * 6), baja), rojo: rojo5(t, tM5) * (1 - sm(t, tLlega, tLlega + 0.22)) };
  // cotas: la «r» va con la flecha (del eje a donde empuja: crece hasta el pomo) y se apaga con el golpe; la «R» (eje → imanes) se dibuja
  // en «borde» y se apaga al acabar la frase (antes de que se cierre el motor encima: dir6.js)
  e.cota1 = { op: 1 - sm(t, tb - 0.04, tb + 0.10), prog: 1, x: e.flecha.x, psi: e.flecha.psi };
  e.cota2 = { op: sm(t, bo, bo + 0.10) * (1 - sm(t, pl + 0.40, pl + 0.58)), prog: eo(sm(t, bo + 0.02, bo + 0.30)), az: PD.azCam + Math.PI / 2 + 0.10 };
  // ---- cámara: sale de donde la dejó la frase 5; sigue a la flecha hasta ver la puerta entera; el golpe la echa atrás y arriba (un solo
  // movimiento, en su acimut: la hoja pasa rozándola en los primeros «vuuum») hasta el plato entero de tres cuartos (CAM6: quieta desde
  // ≈ 30,1 s; el plano héroe del final lo mueve dir6.js desde ahí)
  const az = PD.azCam, c5 = cam5(Math.min(t, es), M);
  const sigue = eio(sm(t, es + 0.05, tLlega + 0.30));
  const pA = c5.p.clone().lerp(polar(az + 4 * GR, 3.90, 0.80), sigue), mA = c5.m.clone().lerp(V(0.72, 1.12, 0.16), sigue);
  const golpe = eo(sm(t, tb - 0.06, tb + 0.45));        // el golpe la echa atrás: arranca fuerte y frena (la vuelta entera, en cuadro)
  const subeC = eio(sm(t, tb + 0.45, L.tPhi(4.4)));     // y luego sube despacio hasta el plato de tres cuartos
  const pB = polar(az, 6.90, 2.70), pC = polar(az, CAM6.d, CAM6.y);
  const p = pA.clone().lerp(pB, golpe).lerp(pC, subeC);
  const m = mA.clone().lerp(V(0.05, 1.05, 0.0), golpe).lerp(V(0.0, CAM6.my, 0.0), subeC);
  const fov = lerp(lerp(lerp(c5.fov, 38, sigue), 38, golpe), CAM6.fov, subeC);
  e.camara = camaraMundo(P, p, m, fov, lerp(0.0009, CAM6.ap, golpe));
  e.camPos = e.camara.p;
  // (el espejo del suelo, más tenue mientras gira: las hojas y la estela salen a manchas en el reflejo borroso)
  const reflejo = 1 - 0.5 * sm(t, tb, tb + 0.30) * (1 - sm(t, L.tPhi(4.4), L.fin));
  e.estudio = { centro: W_(P, V(0, 0, 0)), altura: lerp(0, PD.yB, aplana), sombra: lerp(0.2, 0.5, aplana), charco: 1, reflejo, giroLuz: GIRO6 };   // (el disco, como en main.js)
  e.negro = 1;
  // rótulos
  e.rotulos = [
    rot('FUERZA', anclaMedidor(P, e), 1 - sm(t, tb - 0.05, tb + 0.12), { dy: 0.05, dx: 0 }),
    rot('r', anclaR(P, e.cota1, psi), e.cota1.op, { dy: -0.045, fr: 0.5 }),
    rot('R', W_(P, V(0.5 * P.rIman * Math.cos(e.cota2.az), PD.yT + 0.11, -0.5 * P.rIman * Math.sin(e.cota2.az))), e.cota2.op * sm(t, bo + 0.08, bo + 0.25), { dy: 0.06, fr: 0.42, grande: true }),
  ];
  // subfotogramas: 24 mientras la flecha viaja al pomo, 32 donde las hojas pasan más deprisa por delante y se aplastan (≈ 29,5–29,9 s),
  // 16 mientras gira
  e.mb = t <= tb ? (t > es + 0.06 && t < tLlega + 0.08 ? 24 : 10) : t > L.tPhi(1.85) && t < L.tPhi(3.6) ? 32 : 16;
  return e;
}

// ================================================================== CON EL DIRECTOR (main.js: tramos dir3.js, dir5.js y dir6.js)
// Una sola puerta para los tres tramos: la primera llamada la construye (con su rotor propio para el traspaso), la cuelga en la escena,
// la registra como pieza ('puerta': el director la esconde fuera de su tramo) y saca del espejo del suelo las líneas de luz.
let COMPARTIDA = null;
export function compartida(K) {
  if (!COMPARTIDA) COMPARTIDA = (async () => {
    const M = await cargarMarcas();
    const P = build(K.S, { rotor: true });
    K.scene.add(P.G); K.pieza('puerta', P.G);
    K.E.ocultarEnReflejo(P.partes.cotas); K.E.ocultarEnReflejo(P.partes.estela);
    return { P, M };
  })();
  return COMPARTIDA;
}
// aplica un estado de las coreografías con el kit del director: cámara (la de e, o o.camara = {p, m, fov, ap, foco} del mundo), estudio,
// la puerta, los rótulos y los ajustes del fotograma (r.mb, r.negro, r.dof). P.G ya colocado (posición, giro, escala) antes de pedir e.
export function aplica(P, e, r, K, o = {}) {
  const c = o.camara || e.camara;
  K.camara(c.p, c.m, c.fov);
  r.dof = c.ap > 0 ? { ap: c.ap, foco: c.foco ?? c.p.distanceTo(c.m) } : null;
  K.E.set(o.estudio || e.estudio);
  P.G.visible = true;
  P.set({ ...e, ...(o.puerta || {}), camPos: K.cam.position });
  for (const q of e.rotulos || []) {
    if (!(q.op > 0.003)) continue;
    const pos = K.junto(q.ancla, q.dx, q.dy);
    r.rotulos.push({ txt: q.txt, pos, w: K.anchoEn(pos, q.fr), op: q.op, grande: q.grande });
  }
  r.mb = e.mb; r.negro = e.negro ?? 1;
}
