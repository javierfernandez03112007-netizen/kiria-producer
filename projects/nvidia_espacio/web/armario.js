// «IA en el espacio»: EL ARMARIO (frases 1–3). Un armario de centro de datos de los de tierra (tipo NVL72: 18 bandejas de cálculo con
// 4 GPU y 2 CPU cada una, 9 bandejas de conmutadores NVLink en medio, estantes de corriente arriba y abajo, el lomo de cables detrás),
// negro, de 0,62 × 2,25 × 1,10 m, con la puerta perforada abierta y ruedas, flotando en órbita. Sus 72 chips se encienden de arriba abajo
// y se pliega sobre sí mismo como un mecanismo hasta ser la caja de espacio (0,62 × 0,75 × 1,1 m: un tercio de alto, sin cables, marco
// negro de cantos redondeados, mantas doradas en los cuatro lados, placa blanca con dos conectores de líquido arriba), con el armario de
// antes dibujado en líneas finas alrededor. Sin textos, marcas ni logos (las etiquetas son rectángulos lisos).
//   import { crearArmario } from './armario.js';
//   const A = crearArmario(THREE, MT, TM);  scene.add(A.grupo);  A.set({ encendidos: 72, pliegue: 0.5 });  A.anclas.caja
// EJES (los de CERCA, en metros): origen = centro del armario desplegado, que es también el centro de la caja plegada; +Y arriba, el
// frente (la puerta) mira a +Z, +X queda a la derecha de quien mira el frente. El director gira y mueve A.grupo.
// set(estado) es una función pura del estado (las claves que falten toman su valor por defecto; no hay relojes ni azar sin semilla) y
// barata (solo mueve, escala y cambia uniformes, matrices y colores de instancias: se puede llamar en cada subfotograma).
//   encendidos  0–72 (0)  GPU encendidas, en orden: la bandeja de arriba primero, de izquierda a derecha (vista desde el frente), y hacia
//                         abajo (la ola «de arriba abajo»). Con decimales, la que se está encendiendo sube poco a poco, con un pequeño golpe
//                         de brillo al llegar. Con cada bandeja: sus 2 CPU (más tenues), la barra de luz del frente, el piloto (de ámbar a
//                         blanco azulado), las luces de sus 8 discos, la luz de los chips en lo que los rodea y unas manchas azuladas suaves
//                         en la cara de abajo de la bandeja de encima. Brillo blanco frío con un toque azul (florece). Cuando la ola pasa por
//                         el medio (≈ 39–41) se encienden las luces de enlace de los conmutadores, de izquierda a derecha.
//   contados    0–72 (0)  el contador «0 → 72»: la GPU número i destella cuando contados pasa por i y el destello se apaga en las ≈ 6
//                         siguientes (mismo orden que encendidos): una onda de destellos que baja por el armario. 0 = sin destellos.
//   brillo      ≥ 0 (1)   multiplica todo lo que brilla con los chips (chips, barras y pilotos encendidos, discos, enlaces y las líneas de
//                         luz); sin tope: tramo8.js lo sube a 2,5 un momento.
//   leds        0–2 (1)   lo que se ve de noche con los chips apagados: líneas de luz del frente (cantos de los postes, techo y base), del
//                         canto libre y el de arriba de la puerta y, más tenues, del contorno de cada lado; pilotos ámbar de las bandejas y
//                         de los estantes de corriente, azules de los conmutadores y tenues de los discos. 0 = todo apagado. Las líneas se
//                         apagan con el pliegue (0,80–0,90): en la caja no hay ninguna.
//   puertas     0–1 (1)   la puerta delantera (malla negra perforada con su maneta, bisagras a la izquierda): 0 cerrada, 1 abierta 110°.
//   cables      s (0)     tiempo (segundos) de las ondas de los 8 cables sueltos (salen por detrás y por debajo): ondean despacio como
//                         algas, con ondas que viajan hacia la punta. Se recogen solos con el pliegue.
//   pliegue     0–1 (0)   el mecanismo, por tramos (cada pieza con su retraso y su curva):
//                         0–0,30     los cables se recogen hacia dentro (con el conector) y las ruedas y las patas se esconden en la base;
//                         0,17–0,27  las secciones de arriba y de abajo de los paneles y de la puerta se desenganchan (un paso hacia dentro);
//                         0,20–0,78  las bandejas se juntan hacia el centro (primero las del medio; las de fuera, el techo y la base las
//                                    últimas), los postes y los paneles entran unos en otros como un telescopio, el lomo de cables encoge y
//                                    la puerta, abierta, encoge con ellos; golpe de asiento al llegar (0,78–0,90);
//                         0,72–0,86  la puerta se cierra de golpe (rebote pequeño);
//                         0,78–0,96  las mantas doradas se despliegan sobre los cuatro lados (dos mitades por lado, de los bordes al
//                                    centro), la placa blanca se despliega sobre el techo y se pegan las cintas de las costuras;
//                         0,92–1     suben los dos conectores de líquido girando; último asiento (exacto en 1).
//                         En 1: la caja de espacio de 0,62 × 0,75 × 1,1 m.
//   fantasma    0–1 (0)   el armario de antes en líneas finas (cian claro, aditivas, florecen) alrededor de la caja; se dibuja desde
//                         la caja hacia fuera (0–0,6 las aristas verticales, 0,45–1 los rectángulos de arriba y abajo), con marcas en los
//                         tercios (y = ±0,375).
// ANCLAS (THREE.Vector3 en coordenadas del grupo; set() las mueve con las piezas): centro, chipsArriba (la primera GPU de la bandeja de
//   arriba), chipsMedio (la bandeja 9), puerta (la maneta), cables (de donde salen), caja (centro de la caja), cajaArriba (encima del
//   techo), placa (la placa blanca), puertos (entre los dos conectores), fantasmaArriba (arriba del armario dibujado), contando (la GPU
//   que destella ahora con «contados»: para que la cámara siga la onda, que de 36 a 72 va por las bandejas de abajo) y encendiendo (la
//   GPU que se está encendiendo con «encendidos»).
// DEVUELVE { grupo, set, anclas, materiales (las copias, por si hay que retocar algo), realce }.
//   realce (THREE.Vector3, por defecto 1,5 · 0,22 · 0): el realce de la manta dorada y de las cintas: x = dos luces suaves pegadas a la
//   cámara (arriba a la derecha y abajo a la izquierda; el Sol vale 4,2), y = canto cálido de Fresnel. Solo actúa donde el Sol y el relleno
//   no llegan (de noche o a contraluz el metal solo refleja el negro del espacio y la caja salía como un bloque negro). 0, 0 = metal sin ayuda.
// Térmico (termico.js): todos los materiales son copias de los de materiales.js con TM.termizar (chips 0,85; placas 0,6; marco 0,3;
//   mantas 0,22; placa blanca 0,45; cables 0,35). No toca los materiales compartidos. Coste: ≈ 99.000 triángulos (≈ 39.000 dan sombra),
//   167 mallas (21 con instancias).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eo = t => 1 - Math.pow(1 - cl(t), 3);
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ medidas (metros)
const W = 0.62, D = 1.10, H = 2.25;                 // el armario desplegado
const HC = 0.75;                                    // la caja plegada (un tercio de alto)
const TAPA = 0.04;                                  // grosor del techo y de la base
const YI = H / 2 - TAPA;                            // 1,085: techo por dentro
const YC = HC / 2 - TAPA;                           // 0,335: techo de la caja por dentro
const DY = YI - YC;                                 // 0,75: lo que baja el techo (y sube la base)
const TB = 0.48;                                    // ancho de las bandejas
// las 31 ranuras de arriba abajo: P = estante de corriente, C = bandeja de cálculo, S = conmutadores NVLink
const RAN = ['P', 'P', ...Array(10).fill('C'), ...Array(9).fill('S'), ...Array(8).fill('C'), 'P', 'P'];
const PASO0 = { P: 0.060, C: 0.086, S: 0.040 };     // paso desplegado
const PASO1 = { P: 0.028, C: 0.0213, S: 0.019 };    // paso plegado (todo cabe en 0,67 m)
const GRUE = { P: 0.027, C: 0.020, S: 0.018 };      // grueso de cada pieza
const ZG = 0.414, ZC = 0.18;                        // fila de GPU (muy delante: se ve desde 22° por encima) y fila de CPU (z)
const XG = [-0.1725, -0.0575, 0.0575, 0.1725], XC = [-0.115, 0.115];

// ------------------------------------------------------------------ texturas (lienzo, una vez)
function lienzo(THREE, w, h, pinta, srgb = true, rep = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); pinta(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
// el dado de una GPU (dos dados de retícula juntos, como Rubin): rejilla de bloques de cálculo, la caché en medio y el borde de E/S
function texDado(THREE) {
  return lienzo(THREE, 256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (const [x0, x1] of [[6, 125], [131, 250]]) {
      g.fillStyle = '#2a2a2a'; g.fillRect(x0, 6, x1 - x0, h - 12);                       // anillo de E/S
      const nx = 6, ny = 11, ix0 = x0 + 6, iy0 = 12, iw = x1 - x0 - 12, ih = h - 24;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        if (j === 5) continue;                                                            // franja de la caché
        const v = 0.62 + 0.38 * rnd(i * 7 + j * 13 + x0), c = Math.round(255 * v);
        g.fillStyle = `rgb(${c},${c},${c})`;
        g.fillRect(ix0 + i * iw / nx + 1.5, iy0 + j * ih / ny + 1.5, iw / nx - 3, ih / ny - 3);
        g.fillStyle = `rgba(0,0,0,0.35)`; g.fillRect(ix0 + i * iw / nx + iw / nx * 0.45, iy0 + j * ih / ny + 2, 1.2, ih / ny - 4);
      }
      g.fillStyle = '#d8d8d8'; g.fillRect(ix0 + 1, iy0 + 5 * ih / ny + 2, iw - 2, ih / ny - 4);   // caché (más lisa)
      g.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 1; k < 12; k++) g.fillRect(ix0 + k * iw / 12, iy0 + 5 * ih / ny + 2, 1, ih / ny - 4);
    }
  }, false);
}
// halo de luz de un chip sobre su sustrato (centro claro, bordes oscuros)
function texHalo(THREE) {
  return lienzo(THREE, 64, 64, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w - 0.5, v = (j + 0.5) / h - 0.5, d = Math.max(Math.abs(u), Math.abs(v)) * 0.6 + Math.hypot(u, v) * 0.4;
      const k = Math.exp(-Math.pow(d / 0.26, 2)) * 255, o = (j * w + i) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = k; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, false);
}
// chapa perforada de la puerta (agujeros redondos al tresbolillo): blanco = chapa, negro = agujero (alphaMap)
function texMalla(THREE, rep) {
  return lienzo(THREE, 128, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000';
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const x = i * 32 + (j % 2 ? 16 : 0), y = j * 32;
      for (const [dx, dy] of [[0, 0], [-128, 0], [128, 0], [0, -128], [0, 128]]) { g.beginPath(); g.arc(x + dx, y + dy, 11.5, 0, Math.PI * 2); g.fill(); }
    }
  }, false, rep);
}
// placa de circuito: pistas finas, pads y contornos de componentes (sin letras)
function texPCB(THREE) {
  return lienzo(THREE, 512, 512, (g, w, h) => {
    g.fillStyle = '#0c0e0d'; g.fillRect(0, 0, w, h);
    let s = 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.lineCap = 'round';
    for (let k = 0; k < 520; k++) {
      let x = r() * w, y = r() * h; const n = 2 + (r() * 4 | 0);
      g.strokeStyle = r() < 0.15 ? '#1a1f1a' : '#131713'; g.lineWidth = 0.8 + r() * 1.6;
      g.beginPath(); g.moveTo(x, y);
      for (let q = 0; q < n; q++) { const l = 10 + r() * 60; if (r() < 0.5) x += (r() < 0.5 ? -l : l); else y += (r() < 0.5 ? -l : l); g.lineTo(x, y); }
      g.stroke();
    }
    for (let k = 0; k < 160; k++) { g.fillStyle = r() < 0.5 ? '#3b3a30' : '#262a26'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
    g.strokeStyle = 'rgba(150,155,150,0.22)'; g.lineWidth = 1;
    for (let k = 0; k < 26; k++) g.strokeRect(r() * w, r() * h, 8 + r() * 30, 6 + r() * 20);
  }, true, [1, 1]);
}
// frentes: cada uno es un lienzo con el color del aluminio negro (#111317) y sus huecos, rejillas y etiquetas lisas
function base(g, w, h) { g.fillStyle = '#1b1d22'; g.fillRect(0, 0, w, h); }
function rejilla(g, x, y, ww, hh, paso, r) { g.fillStyle = '#030304'; for (let j = y + paso / 2; j < y + hh; j += paso) for (let i = x + paso / 2 + ((j / paso | 0) % 2) * paso / 2; i < x + ww; i += paso) { g.beginPath(); g.arc(i, j, r, 0, Math.PI * 2); g.fill(); } }
function puerto(g, x, y, ww, hh) {
  g.fillStyle = '#5a5e66'; g.fillRect(x, y, ww, hh);
  g.fillStyle = '#020203'; g.fillRect(x + ww * 0.12, y + hh * 0.18, ww * 0.76, hh * 0.64);
  g.fillStyle = '#2b2d31'; g.fillRect(x + ww * 0.3, y + hh * 0.45, ww * 0.4, hh * 0.1);
}
function texFrenteC(THREE) {                       // bandeja de cálculo: 1536 × 64 (0,48 × 0,020 m)
  return lienzo(THREE, 1536, 64, (g, w, h) => {
    base(g, w, h);
    for (const x0 of [150, 1230]) { puerto(g, x0, 14, 66, 36); puerto(g, x0 + 74, 14, 66, 36); }        // red (OSFP)
    for (let i = 0; i < 8; i++) { const x = 560 + i * 52; g.fillStyle = '#26282d'; g.fillRect(x, 8, 44, 48); g.fillStyle = '#050506'; g.fillRect(x + 4, 12, 36, 34); g.fillStyle = '#3c4048'; g.fillRect(x + 6, 48, 32, 5); }   // discos E1.S
    rejilla(g, 330, 10, 200, 44, 9, 2.6); rejilla(g, 1000, 10, 200, 44, 9, 2.6);
    g.fillStyle = '#c9ccd2'; g.fillRect(1436, 18, 56, 26);                                             // etiqueta lisa
    g.fillStyle = '#08090a'; g.fillRect(462, 20, 46, 24);                                              // marco de las luces
    g.fillStyle = '#0a0b0d'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  });
}
function texFrenteS(THREE) {                       // conmutadores NVLink: 1536 × 58
  return lienzo(THREE, 1536, 58, (g, w, h) => {
    base(g, w, h);
    for (let i = 0; i < 16; i++) puerto(g, 260 + i * 62, 10, 54, 38);
    rejilla(g, 60, 8, 170, 42, 9, 2.6); rejilla(g, 1372, 8, 100, 42, 9, 2.6);
    g.fillStyle = '#08090a'; g.fillRect(1256, 14, 110, 30); g.fillStyle = '#c9ccd2'; g.fillRect(1484, 16, 34, 24);
    g.fillStyle = '#0a0b0d'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  });
}
function texFrenteP(THREE) {                       // estante de corriente: 6 fuentes con ventilador, 1536 × 86
  return lienzo(THREE, 1536, 86, (g, w, h) => {
    base(g, w, h);
    const mw = w / 6;
    for (let i = 0; i < 6; i++) {
      const x = i * mw;
      g.fillStyle = '#050506'; g.fillRect(x, 0, 3, h);                                                   // junta entre fuentes
      const cx = x + mw * 0.30, cy = h / 2, R = h * 0.40;
      g.fillStyle = '#040405'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3a3d44'; g.lineWidth = 2.2;
      for (const k of [0.95, 0.7, 0.45, 0.2]) { g.beginPath(); g.arc(cx, cy, R * k, 0, Math.PI * 2); g.stroke(); }
      for (let a = 0; a < 4; a++) { g.beginPath(); g.moveTo(cx + Math.cos(a * 0.785 + 0.4) * R, cy + Math.sin(a * 0.785 + 0.4) * R); g.lineTo(cx - Math.cos(a * 0.785 + 0.4) * R, cy - Math.sin(a * 0.785 + 0.4) * R); g.stroke(); }
      rejilla(g, x + mw * 0.55, 12, mw * 0.40, h - 24, 10, 2.8);
    }
    g.fillStyle = '#0a0b0d'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  });
}
// riel de montaje (agujeros cuadrados), techo con rejillas y cartuchos de cable del lomo (rayas verticales)
function texRiel(THREE, rep) {
  return lienzo(THREE, 32, 64, (g, w, h) => { g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h); g.fillStyle = '#020203'; for (let j = 0; j < 3; j++) g.fillRect(9, 4 + j * 21, 14, 14); }, true, rep);
}
function texTecho(THREE) {
  return lienzo(THREE, 256, 448, (g, w, h) => {
    base(g, w, h);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) rejilla(g, 30 + i * 110, 40 + j * 200, 86, 150, 11, 3.3);
    g.fillStyle = '#060607'; g.fillRect(40, 410, 176, 14);                                                // entrada de cables (cepillo)
  });
}
function texLomo(THREE, rep) {
  return lienzo(THREE, 64, 64, (g, w, h) => {
    for (let i = 0; i < 16; i++) { const v = 10 + (rnd(i * 3.1) * 16 | 0); g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(i * 4, 0, 4, h); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(i * 4 + 1, 0, 1, h); }
  }, true, rep);
}
export function crearArmario(THREE, MT, TM) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const termo = (m, t) => { if (TM) TM.termizar(m, t); return m; };
  const blanco = () => new THREE.Color(1, 1, 1);
  const cp = (m, o = {}) => { const c = m.clone(); for (const k in o) c[k] = o[k]; return c; };

  // ---------------------------------------------------------------- retoques del sombreador (antes del térmico, que se encadena detrás)
  // ao: la luz de relleno (el reflejo de la Tierra) se apaga hacia el fondo del armario (z), como dentro de un armario de verdad;
  // luz: luz azulada de los chips de abajo en las caras que miran hacia abajo (atributo aLuz por instancia);
  // glow: brillo por instancia (atributo aGlow) que multiplica el emisivo. Cada variante lleva su «define» (clave de programa propia).
  function retocar(m, o = {}) {
    m.defines = { ...(m.defines || {}) };
    if (o.ao) m.defines.ARM_AO = ''; if (o.luz) m.defines.ARM_LUZ = ''; if (o.glow) m.defines.ARM_GLOW = ''; if (o.spill) m.defines.ARM_SPILL = '';
    if (o.realce) m.defines.ARM_REALCE = '';
    const U = { uOcZ: { value: new THREE.Vector2(-0.36, 0.40) }, uOcMin: { value: o.ocMin ?? 0.14 }, uLuzCol: { value: new THREE.Color(0.45, 0.66, 1.0).multiplyScalar(0.05) },
      uSpill: { value: new THREE.Color(0.45, 0.66, 1.0).multiplyScalar(o.spill || 0) } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { uRealce: REALCE });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          varying float vArmZ;
          #ifdef ARM_LUZ
            attribute vec4 aLuz; varying vec4 vArmLuz; varying vec2 vArmXZ;
          #endif
          #ifdef ARM_GLOW
            attribute float aGlow; varying float vArmGlow;
          #endif
          #ifdef ARM_SPILL
            attribute vec4 aG4; varying vec4 vArmG4; varying vec3 vArmL; varying vec3 vArmN;
          #endif`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec4 armP = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              armP = instanceMatrix * armP;
            #endif
            vArmZ = armP.z;
            #ifdef ARM_LUZ
              vArmLuz = aLuz * step(objectNormal.y, -0.5); vArmXZ = transformed.xz;
            #endif
            #ifdef ARM_GLOW
              vArmGlow = aGlow;
            #endif
            #ifdef ARM_SPILL
              vArmG4 = aG4; vArmL = transformed; vArmN = objectNormal;
            #endif
          }`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying float vArmZ; uniform vec2 uOcZ; uniform float uOcMin; uniform vec3 uLuzCol; uniform vec3 uRealce;
          #ifdef ARM_LUZ
            varying vec4 vArmLuz; varying vec2 vArmXZ;
            float armBajo(vec2 c){ vec2 d = vArmXZ - c; float k = 0.0055 / (0.0055 + dot(d, d)); return k * sqrt(k); }
          #endif
          #ifdef ARM_GLOW
            varying float vArmGlow;
          #endif
          #ifdef ARM_SPILL
            varying vec4 vArmG4; varying vec3 vArmL; varying vec3 vArmN; uniform vec3 uSpill;
            float armUno(vec3 q, vec3 n, vec3 c, float g){ vec3 d = c - q; float r2 = dot(d, d); return g * (0.3 + 0.7 * max(dot(n, d * inversesqrt(r2 + 1e-6)), 0.0)) * 0.0022 / (r2 + 0.0022); }
          #endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          #ifdef ARM_GLOW
            totalEmissiveRadiance *= vArmGlow;
          #endif
          #ifdef ARM_LUZ
          { float s = vArmLuz.x * armBajo(vec2(${XG[0]}, ${ZG})) + vArmLuz.y * armBajo(vec2(${XG[1]}, ${ZG}))
                    + vArmLuz.z * armBajo(vec2(${XG[2]}, ${ZG})) + vArmLuz.w * armBajo(vec2(${XG[3]}, ${ZG}))
                    + 0.5 * (vArmLuz.y * armBajo(vec2(${XC[0]}, ${ZC})) + vArmLuz.w * armBajo(vec2(${XC[1]}, ${ZC})));
            totalEmissiveRadiance += uLuzCol * s; }
          #endif
          #ifdef ARM_SPILL
          { vec3 n = normalize(vArmN), q = vArmL;
            float s = armUno(q, n, vec3(${XG[0]}, 0.0125, ${ZG}), vArmG4.x) + armUno(q, n, vec3(${XG[1]}, 0.0125, ${ZG}), vArmG4.y)
                    + armUno(q, n, vec3(${XG[2]}, 0.0125, ${ZG}), vArmG4.z) + armUno(q, n, vec3(${XG[3]}, 0.0125, ${ZG}), vArmG4.w)
                    + 0.5 * armUno(q, n, vec3(${XC[0]}, 0.0125, ${ZC}), vArmG4.y) + 0.5 * armUno(q, n, vec3(${XC[1]}, 0.0125, ${ZC}), vArmG4.w);
            totalEmissiveRadiance += uSpill * s * (diffuseColor.rgb + 0.025); }
          #endif`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          #ifdef ARM_REALCE
          { // realce de la manta (y de las cintas): dos luces suaves pegadas a la cámara (arriba a la derecha y abajo a la izquierda; la de
            // relleno de nucleo.js llega de arriba a la izquierda) y un canto cálido de Fresnel, solo donde el Sol y el relleno no llegan:
            // de noche o a contraluz las arrugas siguen chispeando en oro (el metal solo refleja el entorno, y de noche es negro)
            vec3 ya = reflectedLight.directSpecular + reflectedLight.directDiffuse;
            float falta = 1.0 - smoothstep(0.04, 0.5, dot(ya, vec3(0.2126, 0.7152, 0.0722)));
            if (falta > 0.001) {
              IncidentLight rl; rl.visible = true;
              rl.direction = normalize(vec3(0.55, 0.5, 0.67)); rl.color = vec3(1.0, 0.95, 0.88) * (uRealce.x * falta);
              RE_Direct(rl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
              rl.direction = normalize(vec3(-0.6, -0.3, 0.74)); rl.color = vec3(1.0, 0.95, 0.88) * (0.65 * uRealce.x * falta);
              RE_Direct(rl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
              float nvr = saturate(dot(geometryNormal, geometryViewDir));
              totalEmissiveRadiance += diffuseColor.rgb * (uRealce.y * falta * pow(1.0 - nvr, 3.0));
            }
          }
          #endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          #ifdef ARM_AO
          { float oc = mix(uOcMin, 1.0, smoothstep(uOcZ.x, uOcZ.y, vArmZ));
            reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc;
            #ifdef USE_CLEARCOAT
              clearcoatSpecularIndirect *= oc;
            #endif
          }
          #endif`);
    };
    return m;
  }

  // ---------------------------------------------------------------- materiales (copias: no se tocan los compartidos)
  // realce de la manta dorada y las cintas (ver retocar): x = luces pegadas a la cámara (el Sol vale 4,2), y = canto de Fresnel; 0, 0 =
  // metal «de verdad» (a contraluz y de noche, casi negro). Se devuelve como A.realce para retocarlo desde fuera
  const REALCE = { value: new THREE.Vector3(1.5, 0.22, 0) };
  const tDado = texDado(THREE);
  const M = {
    // (el negro de materiales.js es de terciopelo (albedo 0,6 %): de noche, con la luz de relleno, el armario era una silueta sin nada;
    //  el anodizado negro de verdad refleja un 2–3 %. Los metales, sin el mapa de cepillado: aquí eran espejos que solo reflejaban el negro)
    negro: termo(cp(MT.aluNegro, { color: new THREE.Color(0x1d2025), roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.07 }), 0.3),
    negroInt: termo(retocar(cp(MT.aluNegro, { color: new THREE.Color(0x16181c) }), { ao: true, luz: true, spill: 1.0 }), 0.55),
    frenteC: termo(cp(MT.aluNegro, { color: blanco(), map: texFrenteC(THREE) }), 0.5),
    frenteS: termo(cp(MT.aluNegro, { color: blanco(), map: texFrenteS(THREE) }), 0.5),
    frenteP: termo(cp(MT.aluNegro, { color: blanco(), map: texFrenteP(THREE) }), 0.45),
    pcb: termo(retocar(cp(MT.pcb, { color: blanco(), map: texPCB(THREE) }), { ao: true, spill: 1.6 }), 0.6),
    sustrato: termo(retocar(new THREE.MeshPhysicalMaterial({ color: 0x14241c, metalness: 0.1, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25,
      emissive: new THREE.Color(0.40, 0.62, 1.0).multiplyScalar(0.5), emissiveMap: texHalo(THREE) }), { ao: true, glow: true }), 0.7),
    dado: termo(retocar(cp(MT.silicio, { map: tDado, emissive: new THREE.Color(0.74, 0.87, 1.0).multiplyScalar(2.6), emissiveMap: tDado }), { ao: true, glow: true }), 0.85),
    hbm: termo(retocar(cp(MT.hbm), { ao: true, spill: 2.2 }), 0.75),
    cobre: termo(retocar(cp(MT.cobre), { ao: true, spill: 1.2 }), 0.6),
    cobreExt: termo(cp(MT.cobre), 0.5),
    metalInt: termo(retocar(cp(MT.aluGris, { roughnessMap: null, roughness: 0.45 }), { ao: true, spill: 1.2 }), 0.55),
    metal: termo(cp(MT.aluGris, { roughnessMap: null, roughness: 0.4 }), 0.3),
    goma: termo(retocar(cp(MT.goma), { ao: true, spill: 1.6 }), 0.5),
    gomaExt: termo(cp(MT.goma), 0.3),
    // goma negra satinada
    cable: termo(cp(MT.cable, { roughness: 0.45, clearcoat: 0.15, clearcoatRoughness: 0.35, specularIntensity: 0.7 }), 0.35),
    acero: termo(cp(MT.acero, { roughnessMap: null, roughness: 0.36, anisotropy: 0 }), 0.3),
    oro: termo(retocar(cp(MT.oro, { normalMap: MT.normalArrugas(11, 3), roughness: 0.28 }), { realce: true }), 0.22),
    cinta: termo(retocar(cp(MT.mliPlata, { normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.32 }), { realce: true }), 0.22),
    blanco: termo(cp(MT.blanco), 0.45),
    // chapa perforada pintada (mate, sin barniz: con brillo, a contraluz rasante el Sol la volvía un espejo blanco)
    malla: termo(cp(MT.aluNegro, { color: new THREE.Color(0x1a1c20), roughness: 0.62, clearcoat: 0, metalness: 0.2, specularIntensity: 0.55, alphaMap: texMalla(THREE, [1, 1]),
      transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0.3),
    riel: termo(cp(MT.aluNegro, { color: blanco(), map: texRiel(THREE, [1, 16]) }), 0.3),
    techo: termo(cp(MT.aluNegro, { color: blanco(), map: texTecho(THREE) }), 0.3),
    lomo: termo(cp(MT.aluNegro, { color: blanco(), map: texLomo(THREE, [1, 30]) }), 0.5),
    etiqueta: termo(new THREE.MeshPhysicalMaterial({ color: 0xc9ccd2, roughness: 0.55, metalness: 0 }), 0.3),
    led: termo(new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.5),
    anilloA: termo(new THREE.MeshPhysicalMaterial({ color: 0x1d5fd6, roughness: 0.35 }), 0.3),
    anilloR: termo(new THREE.MeshPhysicalMaterial({ color: 0xc9301f, roughness: 0.35 }), 0.5),
    fantasma: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.86, 1.0).multiplyScalar(1.9), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  };

  // ---------------------------------------------------------------- kit: piezas sueltas que se juntan en una geometría por material
  function Kit() {
    const L = [];
    const k = {
      L,
      caja(w, h, d, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(g); return k; },
      redonda(w, h, d, r, x, y, z, s = 2) { const g = new RoundedBoxGeometry(w, h, d, s, r); g.translate(x, y, z); L.push(g); return k; },
      cil(r, h, n, x, y, z, eje = 'y', r2 = r, abierto = false) {
        const g = new THREE.CylinderGeometry(r2, r, h, n, 1, abierto);
        if (eje === 'x') g.rotateZ(-Math.PI / 2); else if (eje === 'z') g.rotateX(Math.PI / 2);
        g.translate(x, y, z); L.push(g); return k;
      },
      geo(g) { L.push(g); return k; },
      tubo(pts, r, n = 6) { tuberia(pts, r, n, L); return k; },
      unir() { return L.length ? mergeGeometries(L, false) : new THREE.BufferGeometry(); },
    };
    return k;
  }
  // tubería por una polilínea de tramos rectos con codos de 90° (cuartos de toro)
  function tuberia(pts, r, n, L) {
    const R = r * 2.4, P = pts.map(p => V(...p));
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], d = b.clone().sub(a).normalize();
      const a2 = i > 0 ? a.clone().addScaledVector(d, R) : a.clone(), b2 = i < P.length - 2 ? b.clone().addScaledVector(d, -R) : b.clone();
      const l2 = a2.distanceTo(b2);
      if (l2 > 1e-5) {
        const g = new THREE.CylinderGeometry(r, r, l2, n, 1, true);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); g.translate((a2.x + b2.x) / 2, (a2.y + b2.y) / 2, (a2.z + b2.z) / 2); L.push(g);
      }
      if (i < P.length - 2) {
        const d2 = P[i + 2].clone().sub(b).normalize(), C = b.clone().addScaledVector(d, -R).addScaledVector(d2, R);
        const u = d2.clone().negate(), v = d.clone(), w = new THREE.Vector3().crossVectors(u, v).normalize();
        const g = new THREE.TorusGeometry(R, r, n, 5, Math.PI / 2);
        g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, w).setPosition(C)); L.push(g);
      }
    }
  }

  // ---------------------------------------------------------------- bandeja de cálculo (y = 0 abajo; z como el armario; abierta, sin tapa)
  // 4 GPU (sobre su placa fría de cobre: sustrato, dado y 8 HBM, anillo de refuerzo, bobinas y condensadores) en la mitad delantera para
  // que se vean desde delante, 2 CPU detrás con su memoria, tubos de cobre del líquido, tarjetas de red con disipador, discos, conectores
  // NVLink y acoples rápidos del líquido atrás. Los dados y sustratos van aparte (instancias con brillo propio).
  const YP = 0.0051 + 0.0035;                       // altura del eje de los tubos
  function bandejaC() {
    const kN = Kit(), kF = Kit(), kP = Kit(), kH = Kit(), kCu = Kit(), kMi = Kit(), kMe = Kit(), kG = Kit(), kE = Kit();
    kN.caja(TB, 0.0012, 1.0, 0, 0.0006, 0).caja(0.0012, 0.012, 1.0, -TB / 2 + 0.0006, 0.006, 0).caja(0.0012, 0.012, 1.0, TB / 2 - 0.0006, 0.006, 0)
      .caja(TB, 0.008, 0.0012, 0, 0.004, -0.4994);
    kF.caja(TB, 0.020, 0.004, 0, 0.010, 0.498);
    for (const s of [-1, 1]) {
      kN.caja(0.017, 0.020, 0.0025, s * 0.2485, 0.010, 0.4978);
      kMe.cil(0.0032, 0.006, 10, s * 0.2495, 0.010, 0.5015, 'z');
      const x0 = s * 0.198;
      kMe.tubo([[x0 - 0.024, 0.0105, 0.4995], [x0 - 0.024, 0.0105, 0.5165], [x0 + 0.024, 0.0105, 0.5165], [x0 + 0.024, 0.0105, 0.4995]], 0.0021, 6);
    }
    kP.caja(0.462, 0.0016, 0.96, 0, 0.0043, -0.012);
    for (const x of XG) {
      kCu.caja(0.108, 0.0032, 0.108, x, 0.0067, ZG);
      for (const s of [-1, 1]) { kMi.caja(0.100, 0.0016, 0.005, x, 0.0115, ZG + s * 0.0475).caja(0.005, 0.0016, 0.090, x + s * 0.0475, 0.0115, ZG); }
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) kH.caja(0.0115, 0.0028, 0.0085, x + s * 0.0295, 0.0121, ZG - 0.0165 + k * 0.011);
      for (let k = 0; k < 7; k++) kH.caja(0.0095, 0.0055, 0.0095, x - 0.045 + k * 0.015, 0.0051 + 0.00275, ZG - 0.083);
      for (let k = 0; k < 6; k++) kMi.cil(0.0022, 0.0045, 8, x - 0.0375 + k * 0.015, 0.0051 + 0.00225, ZG - 0.099);
      kCu.caja(0.014, 0.007, 0.008, x, YP, ZG + 0.0575).caja(0.014, 0.007, 0.007, x, YP, ZG - 0.0575);           // racores
    }
    for (const x of XC) {
      kCu.caja(0.082, 0.0032, 0.082, x, 0.0067, ZC);
      for (const s of [-1, 1]) { kMi.caja(0.075, 0.0016, 0.004, x, 0.0115, ZC + s * 0.0355).caja(0.004, 0.0016, 0.067, x + s * 0.0355, 0.0115, ZC); }
      const xs = x + Math.sign(x) * 0.068;
      for (const zz of [ZC - 0.032, ZC - 0.004]) { kH.caja(0.03, 0.0026, 0.022, xs, 0.0064, zz); kMi.caja(0.009, 0.0008, 0.007, xs - 0.007, 0.0081, zz).caja(0.009, 0.0008, 0.007, xs + 0.007, 0.0081, zz); }
    }
    // tubos del líquido: ida por la izquierda y por delante; vuelta por detrás de las GPU y por la derecha; ramales a las CPU
    kCu.tubo([[-0.215, YP, -0.44], [-0.215, YP, ZG + 0.064], [0.205, YP, ZG + 0.064]], 0.0035, 8);
    kCu.tubo([[-0.205, YP, ZG - 0.062], [0.222, YP, ZG - 0.062], [0.222, YP, -0.44]], 0.0035, 8);
    kCu.tubo([[-0.215, YP, ZC + 0.025], [-0.156, YP, ZC + 0.025]], 0.003, 8).tubo([[0.222, YP, ZC + 0.025], [0.156, YP, ZC + 0.025]], 0.003, 8).tubo([[-0.074, YP, ZC + 0.025], [0.074, YP, ZC + 0.025]], 0.003, 8);
    kCu.caja(0.012, 0.008, 0.012, -0.215, YP, ZC + 0.025).caja(0.012, 0.008, 0.012, 0.222, YP, ZC + 0.025).caja(0.009, 0.008, 0.009, 0.205, YP, ZG + 0.064).caja(0.009, 0.008, 0.009, -0.205, YP, ZG - 0.062);
    for (const x of [-0.215, 0.222]) { kMi.cil(0.0065, 0.032, 12, x, YP, -0.457, 'z'); kG.cil(0.0045, 0.03, 8, x, YP, -0.488, 'z'); }
    // tarjetas de red con disipador de aletas, caja de discos, conectores NVLink y pinza de la barra de corriente
    for (const s of [-1, 1]) {
      const x = s * 0.172;
      kP.caja(0.07, 0.0014, 0.052, x, 0.0072, -0.30); kMi.caja(0.042, 0.0015, 0.042, x, 0.0087, -0.30);
      for (let k = 0; k < 9; k++) kMi.caja(0.0007, 0.0068, 0.042, x - 0.018 + k * 0.0045, 0.0128, -0.30);
    }
    for (const x of XG) kG.caja(0.085, 0.011, 0.026, x, 0.0106, -0.472);
    kCu.caja(0.024, 0.010, 0.02, 0, 0.0101, -0.486);
    kE.caja(0.026, 0.0004, 0.014, -0.15, 0.0053, -0.05).caja(0.022, 0.0004, 0.012, 0.13, 0.0053, 0.21);         // etiquetas lisas en la placa
    return { n: kN.unir(), f: kF.unir(), p: kP.unir(), h: kH.unir(), cu: kCu.unir(), mi: kMi.unir(), me: kMe.unir(), g: kG.unir(), e: kE.unir() };
  }
  // conmutadores NVLink (cajas cerradas de 1U fino) y estantes de corriente (6 fuentes con ventilador y asa)
  function bandejaS() {
    const kN = Kit(), kF = Kit(), kMe = Kit();
    kN.caja(TB, 0.018, 0.99, 0, 0.009, -0.003);
    kF.caja(TB, 0.018, 0.003, 0, 0.009, 0.4985);
    for (const s of [-1, 1]) {
      kN.caja(0.017, 0.018, 0.0025, s * 0.2485, 0.009, 0.4978); kMe.cil(0.003, 0.006, 10, s * 0.2495, 0.009, 0.5015, 'z');
      const x0 = s * 0.226; kMe.tubo([[x0, 0.0035, 0.4995], [x0, 0.0035, 0.511], [x0, 0.0145, 0.511], [x0, 0.0145, 0.4995]], 0.0017, 6);
    }
    return { n: kN.unir(), f: kF.unir(), me: kMe.unir() };
  }
  function estanteP() {
    const kN = Kit(), kF = Kit(), kMe = Kit();
    kN.caja(TB, 0.027, 0.98, 0, 0.0135, -0.008);
    kF.caja(TB, 0.027, 0.003, 0, 0.0135, 0.4985);
    for (const s of [-1, 1]) { kN.caja(0.017, 0.027, 0.0025, s * 0.2485, 0.0135, 0.4978); kMe.cil(0.003, 0.006, 10, s * 0.2495, 0.0135, 0.5015, 'z'); }
    for (let i = 0; i < 6; i++) { const x = -TB / 2 + (i + 0.8) * TB / 6; kMe.tubo([[x, 0.0055, 0.4995], [x, 0.0055, 0.5105], [x, 0.0215, 0.5105], [x, 0.0215, 0.4995]], 0.0016, 6); }
    return { n: kN.unir(), f: kF.unir(), me: kMe.unir() };
  }
  // ---------------------------------------------------------------- montaje
  const grupo = new THREE.Group(); grupo.name = 'armario';
  const cont = new THREE.Group(); grupo.add(cont);                       // todo lo que se pliega (el asiento final lo escala en y)
  const est = new THREE.Group(); cont.add(est);                          // lo fijo del armario (el tercio del medio)
  const arriba = new THREE.Group(), abajo = new THREE.Group(); cont.add(arriba, abajo);   // lo que baja con el techo / sube con la base
  const sombra = (o, c = true) => { o.castShadow = c; o.receiveShadow = true; return o; };
  const pieza = (geo, mat, padre, c = true) => { const m = sombra(new THREE.Mesh(geo, mat), c); padre.add(m); return m; };

  // ranuras: fondo de cada pieza desplegada (Y0) y plegada (Y1), y su retraso en el pliegue (las del medio primero)
  const NR = RAN.length, Y0 = new Float32Array(NR), Y1 = new Float32Array(NR), IN = new Float32Array(NR), Y = new Float32Array(NR);
  {
    let a = YI - 0.011, b = RAN.reduce((s, t) => s + PASO1[t], 0) / 2;
    for (let i = 0; i < NR; i++) { const t = RAN[i]; a -= PASO0[t]; b -= PASO1[t]; Y0[i] = a; Y1[i] = b; }
    const c1 = i => Math.abs(Y1[i] + GRUE[RAN[i]] / 2); let mx = 0;
    for (let i = 0; i < NR; i++) mx = Math.max(mx, c1(i));
    for (let i = 0; i < NR; i++) IN[i] = 0.20 + 0.10 * c1(i) / mx;
  }
  const SC = [], SS = [], SP = [];
  RAN.forEach((t, i) => (t === 'C' ? SC : t === 'S' ? SS : SP).push(i));
  const DUR = 0.48;                                                      // lo que tarda cada ranura en llegar (en pliegue)

  // ---------------------------------------------------------------- bandejas (instancias: una geometría por material y por tipo)
  const bandejas = new THREE.Group(); cont.add(bandejas);
  const matrizComun = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); a.setUsage(THREE.DynamicDrawUsage); return a; };
  function instancias(geo, mat, n, padre, cs = true, mc = null) {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; sombra(m, cs); padre.add(m);
    if (mc) m.instanceMatrix = mc; else { const e = new THREE.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, e); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    return m;
  }
  const gC = bandejaC(), gS = bandejaS(), gP = estanteP();
  const LUZ = {};
  // aLuz: brillo de las 4 GPU de la bandeja de abajo (su luz en la cara de abajo de esta: manchas azuladas suaves en el «techo» de cada hueco)
  for (const [k, g, n] of [['C', gC.n, 18], ['S', gS.n, 9], ['P', gP.n, 4]]) { LUZ[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); LUZ[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLuz', LUZ[k]); }
  const G4 = new THREE.InstancedBufferAttribute(new Float32Array(72), 4); G4.setUsage(THREE.DynamicDrawUsage);   // brillo de las 4 GPU de cada bandeja (luz en lo de alrededor)
  for (const k in gC) gC[k].setAttribute('aG4', G4);
  gS.n.setAttribute('aG4', new THREE.InstancedBufferAttribute(new Float32Array(36), 4)); gP.n.setAttribute('aG4', new THREE.InstancedBufferAttribute(new Float32Array(16), 4));
  const MC = matrizComun(18), MS = matrizComun(9), MP = matrizComun(4);
  const matC = { n: M.negroInt, f: M.frenteC, p: M.pcb, h: M.hbm, cu: M.cobre, mi: M.metalInt, me: M.metal, g: M.goma, e: M.etiqueta };
  for (const k in gC) instancias(gC[k], matC[k], 18, bandejas, !['e', 'mi', 'h'].includes(k), MC);
  instancias(gS.n, M.negroInt, 9, bandejas, true, MS); instancias(gS.f, M.frenteS, 9, bandejas, true, MS); instancias(gS.me, M.metal, 9, bandejas, false, MS);
  instancias(gP.n, M.negroInt, 4, bandejas, true, MP); instancias(gP.f, M.frenteP, 4, bandejas, true, MP); instancias(gP.me, M.metal, 4, bandejas, false, MP);
  // los chips: 72 GPU (0–71) y 36 CPU (72–107); sustrato y dado comparten la geometría y el brillo de cada uno (aGlow)
  const gPaq = new THREE.BoxGeometry(1, 1, 1);
  const aGlow = new THREE.InstancedBufferAttribute(new Float32Array(108), 1); aGlow.setUsage(THREE.DynamicDrawUsage); gPaq.setAttribute('aGlow', aGlow);
  const iSub = instancias(gPaq, M.sustrato, 108, bandejas, true), iDado = instancias(gPaq, M.dado, 108, bandejas, false);
  // luces del frente: 2 por bandeja de cálculo, 4 por conmutador, 6 por estante de corriente
  const LEDL = [];
  // C: barra (se enciende con sus GPU) y piloto (ámbar en reposo, blanco azulado al encenderse); S: 4 de estado (azul en reposo) y 8 de
  // enlace entre los puertos (se encienden cuando la ola pasa por el medio); P: 6 ámbar (una por fuente)
  SC.forEach((s, t) => {
    LEDL.push({ s, x: -0.0886, y: 0.0105, w: 0.0125, h: 0.0034, tipo: 'C', k: t }); LEDL.push({ s, x: 0.082, y: 0.0105, w: 0.0105, h: 0.0034, tipo: 'Cr', k: t });
    for (let j = 0; j < 8; j++) LEDL.push({ s, x: (582 + j * 52) / 1536 * TB - TB / 2, y: 0.0042, w: 0.0062, h: 0.0012, tipo: 'D', k: t, j });   // discos E1.S
  });
  SS.forEach((s, k) => {
    for (let j = 0; j < 4; j++) LEDL.push({ s, x: 0.1595 + j * 0.0095, y: 0.0092, w: 0.0055, h: 0.0034, tipo: 'S', k });
    for (let j = 0; j < 8; j++) LEDL.push({ s, x: (318 + 62 * (2 * j + 1)) / 1536 * TB - TB / 2, y: 0.0092, w: 0.0019, h: 0.0062, tipo: 'L', k, j });
  });
  SP.forEach((s, k) => { for (let j = 0; j < 6; j++) LEDL.push({ s, x: -TB / 2 + (j + 0.13) * TB / 6, y: 0.0215, w: 0.0075, h: 0.0036, tipo: 'P', k }); });
  const iLed = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.0012), M.led, LEDL.length); iLed.frustumCulled = false; bandejas.add(iLed);
  { const c = new THREE.Color(0, 0, 0), e = new THREE.Matrix4(); for (let i = 0; i < LEDL.length; i++) { iLed.setColorAt(i, c); iLed.setMatrixAt(i, e); } }
  iLed.instanceMatrix.setUsage(THREE.DynamicDrawUsage); iLed.instanceColor.setUsage(THREE.DynamicDrawUsage);

  // ---------------------------------------------------------------- postes, rieles, paneles, techo, base, ruedas y lomo
  const XP = W / 2 - 0.0225, ZP = D / 2 - 0.0225, LT = YI - YC;          // LT = 0,75: lo que mide cada tramo que se esconde
  const tele = [];                                                       // tramos telescópicos: { m, lado, x0, dx } (lado 1 arriba, −1 abajo)
  const conPivote = (g, lado) => g.translate(0, -lado * LT / 2, 0);      // el pivote en el extremo de fuera (el que se lleva el techo o la base)
  const M_LINEA = new THREE.MeshBasicMaterial({ color: 0xffffff }); termo(M_LINEA, 0.4);   // líneas de luz del frente de los postes
  const M_LADO = new THREE.MeshBasicMaterial({ color: 0xffffff }); termo(M_LADO, 0.4);     // las de los lados (más tenues): de noche, el
  // lado sin luz era un agujero negro; con su contorno (canto de atrás, techo y base) el armario se lee como una caja
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pc = pieza(new RoundedBoxGeometry(0.045, 2 * YC, 0.045, 2, 0.008), M.negro, est); pc.position.set(sx * XP, 0, sz * ZP);
    for (const lado of [1, -1]) {
      const m = pieza(conPivote(new RoundedBoxGeometry(0.041, LT, 0.041, 2, 0.007), lado), M.negro, lado > 0 ? arriba : abajo);
      m.position.set(sx * XP, lado * YI, sz * ZP); tele.push({ m, lado });
      if (sz > 0) { const l = new THREE.Mesh(conPivote(new THREE.BoxGeometry(0.0026, LT - 0.02, 0.0008), lado), M_LINEA); l.position.set(sx * 0.0125, 0, 0.0209); m.add(l); }
      else { const l = new THREE.Mesh(conPivote(new THREE.BoxGeometry(0.0008, LT - 0.02, 0.0026), lado), M_LADO); l.position.set(sx * 0.0209, 0, -0.0125); m.add(l); }
    }
    if (sz > 0) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 2 * YC - 0.03, 0.0008), M_LINEA); l.position.set(sx * 0.0145, 0, 0.0229); pc.add(l); }
    else { const l = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 2 * YC - 0.03, 0.0026), M_LADO); l.position.set(sx * 0.0229, 0, -0.0145); pc.add(l); }
    // riel de montaje con agujeros cuadrados (detrás del poste, hacia dentro)
    const zr = sz * 0.4945;
    pieza(new THREE.BoxGeometry(0.022, 2 * YC, 0.003), M.riel, est, false).position.set(sx * 0.252, 0, zr);
    for (const lado of [1, -1]) {
      const m = pieza(conPivote(new THREE.BoxGeometry(0.022, LT, 0.003), lado), M.riel, lado > 0 ? arriba : abajo, false);
      m.position.set(sx * 0.252, lado * YI, zr - sz * 0.004); tele.push({ m, lado });
    }
  }
  // paneles de los lados: el del medio fijo; los de arriba y abajo dan un paso hacia dentro y se meten detrás
  const lados = [];
  for (const sx of [-1, 1]) {
    pieza(new THREE.BoxGeometry(0.010, 2 * YC, 1.01), M.negro, est).position.set(sx * 0.295, 0, 0);
    for (const lado of [1, -1]) {
      const m = pieza(conPivote(new THREE.BoxGeometry(0.010, LT, 1.01), lado), M.negro, lado > 0 ? arriba : abajo);
      m.position.set(sx * 0.295, lado * YI, 0); tele.push({ m, lado }); lados.push({ m, sx });
    }
  }
  // techo (con rejillas, cáncamos y entrada de cables) y base (con ruedas y patas que se esconden)
  pieza(new RoundedBoxGeometry(W, TAPA, D, 2, 0.012), M.negro, arriba).position.y = YI + TAPA / 2;
  pieza(new THREE.BoxGeometry(0.44, 0.0008, 0.77), M.techo, arriba, false).position.y = YI + TAPA + 0.0004;
  for (const [g, y] of [[arriba, YI + TAPA / 2], [abajo, -YI - TAPA / 2]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.0026, 0.0008), M_LINEA); l.position.set(0, y, D / 2 + 0.0004); g.add(l);
    for (const sx of [-1, 1]) { const ll = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.0026, D - 0.05), M_LADO); ll.position.set(sx * (W / 2 + 0.0004), y, 0); g.add(ll); }
  }
  {
    const k = Kit();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 0.268, z = sz * 0.505, y = YI + TAPA;
      k.cil(0.012, 0.002, 16, x, y + 0.001, z).cil(0.005, 0.01, 10, x, y + 0.006, z);
      const t = new THREE.TorusGeometry(0.015, 0.0036, 8, 20); t.rotateY(sx * sz > 0 ? 0.6 : -0.6); t.translate(x, y + 0.026, z); k.geo(t);
    }
    pieza(k.unir(), M.metal, arriba);
  }
  pieza(new RoundedBoxGeometry(W, TAPA, D, 2, 0.012), M.negro, abajo).position.y = -YI - TAPA / 2;
  const ruedas = new THREE.Group(); ruedas.position.y = -H / 2; abajo.add(ruedas);
  {
    const kM = Kit(), kG = Kit();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 0.235, z = sz * 0.43;
      kM.caja(0.05, 0.004, 0.05, x, -0.002, z).cil(0.013, 0.012, 14, x, -0.010, z).caja(0.036, 0.004, 0.034, x, -0.017, z)
        .caja(0.004, 0.05, 0.034, x - 0.0165, -0.04, z).caja(0.004, 0.05, 0.034, x + 0.0165, -0.04, z).cil(0.004, 0.038, 8, x, -0.06, z, 'x').cil(0.012, 0.024, 14, x, -0.06, z, 'x');
      kG.cil(0.03, 0.021, 22, x, -0.06, z, 'x');
      const xf = sx * 0.255, zf = sz * 0.30;
      kM.cil(0.006, 0.03, 10, xf, -0.015, zf); kG.cil(0.022, 0.008, 18, xf, -0.034, zf);
    }
    pieza(kM.unir(), M.metal, ruedas); pieza(kG.unir(), M.gomaExt, ruedas);
  }
  // lomo de cables (cartuchos de cobre forrado y barras de corriente) detrás: encoge con el pliegue
  const lomo = new THREE.Group(); cont.add(lomo);
  for (const x of [-0.15, -0.05, 0.05, 0.15]) pieza(new THREE.BoxGeometry(0.085, 2 * YI - 0.02, 0.026), M.lomo, lomo).position.set(x, 0, -0.523);
  for (const x of [-0.21, 0.21]) pieza(new THREE.BoxGeometry(0.014, 2 * YI - 0.02, 0.006), M.cobreExt, lomo).position.set(x, 0, -0.518);

  // ---------------------------------------------------------------- la puerta: tres tramos (marco + chapa perforada), bisagras a la izquierda
  const WD = 0.527;
  const puerta = new THREE.Group(); puerta.position.set(-0.2635, 0, 0.5455); est.add(puerta);
  function tramoPuerta(h, piv) {                                         // piv: 0 centro, 1 pivote arriba, −1 pivote abajo
    const g = new THREE.Group(), oy = -piv * h / 2, k = Kit();
    k.caja(WD, 0.028, 0.014, WD / 2, oy + h / 2 - 0.014, -0.007).caja(WD, 0.028, 0.014, WD / 2, oy - h / 2 + 0.014, -0.007)
      .caja(0.026, h - 0.056, 0.014, 0.013, oy, -0.007).caja(0.026, h - 0.056, 0.014, WD - 0.013, oy, -0.007);
    pieza(k.unir(), M.negro, g);
    // línea de luz en el canto libre (abierta 110°, ese canto mira hacia delante: dibuja la puerta en la oscuridad)
    const tira = new THREE.Mesh(new THREE.BoxGeometry(0.0008, h - 0.014, 0.0045), M_LINEA); tira.position.set(WD + 0.0004, oy, -0.007); g.add(tira);
    if (piv) { const t2 = new THREE.Mesh(new THREE.BoxGeometry(WD - 0.03, 0.0008, 0.0045), M_LINEA); t2.position.set(WD / 2 + 0.008, piv * 0.0004, -0.007); g.add(t2); }
    const pg = new THREE.PlaneGeometry(WD - 0.04, h - 0.04), p = pg.attributes.position, uv = pg.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.024, p.getY(i) / 0.024);
    // los tramos de arriba y abajo encogen al plegarse: su chapa lleva su propia copia del mapa (repeat.y = escala: agujeros redondos)
    let mat = M.malla;
    if (piv) { mat = M.malla.clone(); mat.alphaMap = M.malla.alphaMap.clone(); termo(mat, 0.3); }
    const ml = new THREE.Mesh(pg, mat); ml.position.set(WD / 2, oy, -0.007); ml.receiveShadow = true; g.add(ml);
    g.userData.mapa = piv ? mat.alphaMap : null;
    puerta.add(g); return g;
  }
  const pMedio = tramoPuerta(2 * YC, 0), pArriba = tramoPuerta(LT, 1), pAbajo = tramoPuerta(LT, -1);
  pArriba.position.y = YI; pAbajo.position.y = -YI;
  {
    const k = Kit();
    k.cil(0.0065, 0.05, 12, 0.0, 0.24, -0.007).cil(0.0065, 0.05, 12, 0.0, -0.24, -0.007);
    pieza(k.unir(), M.metal, pMedio);
  }
  const maneta = new THREE.Group(); pMedio.add(maneta);
  {
    const k = Kit();
    k.caja(0.012, 0.17, 0.012, 0.497, 0, 0.027).caja(0.01, 0.012, 0.022, 0.497, 0.066, 0.011).caja(0.01, 0.012, 0.022, 0.497, -0.066, 0.011).cil(0.008, 0.012, 14, 0.497, 0.112, 0.006, 'z');
    pieza(k.unir(), M.metal, maneta);
  }
  // ---------------------------------------------------------------- la piel de la caja: mantas doradas (dos mitades por lado, de los bordes
  // a la costura del medio), cintas en las costuras y botones; placa blanca sobre el techo y dos conectores de líquido
  function manta(ancho, alto, piv, sem) {                                // plano que mira a +z, algo hinchado (como las mantas de verdad)
    const g = new THREE.PlaneGeometry(ancho, alto, 18, 8), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = x / ancho + 0.5, v = y / alto + 0.5, b = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      p.setZ(i, b * (0.0042 + 0.0014 * Math.sin(u * 9.0 + sem) * Math.sin(v * 7.0 + sem * 2.0)));
      uv.setXY(i, x / 0.9 + sem * 0.37, y / 0.9 + sem * 0.21);
    }
    g.computeVertexNormals(); g.translate(0, -piv * alto / 2, 0);
    return g;
  }
  const caras = [                                                        // [giro y, x, z, ancho]
    [Math.PI / 2, W / 2 - 0.0055, 0, 1.006], [-Math.PI / 2, -(W / 2 - 0.0055), 0, 1.006],
    [0, 0, D / 2 - 0.0015, 0.526], [Math.PI, 0, -(D / 2 - 0.0015), 0.526],
  ];
  const piel = [], cintas = [], botonesBase = [];
  caras.forEach(([ry, x, z, an], ci) => {
    const fg = new THREE.Group(); fg.rotation.y = ry; fg.position.set(x, 0, z); cont.add(fg);
    const mitades = [];
    for (const piv of [1, -1]) { const m = pieza(manta(an, YC - 0.001, piv, ci * 2 + (piv > 0 ? 0 : 1)), M.oro, fg); m.position.y = piv * YC; m.visible = false; mitades.push(m); }
    piel.push(mitades);
    const cs = [];
    const cinta = (w, h, px, py, eje) => { const m = pieza(new THREE.BoxGeometry(w, h, 0.0012), M.cinta, fg, false); m.position.set(px, py, 0.0009); m.visible = false; cs.push({ m, eje }); };
    cinta(an, 0.024, 0, 0, 'x'); cinta(an, 0.016, 0, YC - 0.008, 'x'); cinta(an, 0.016, 0, -YC + 0.008, 'x');
    cinta(0.018, 2 * YC, an / 2 - 0.009, 0, 'y'); cinta(0.018, 2 * YC, -an / 2 + 0.009, 0, 'y');
    cintas.push(cs);
    fg.updateMatrix();
    for (const sy of [-1, 1]) for (const yy of [0.045, YC - 0.045]) for (const sxx of [-1, 1]) {
      const m = new THREE.Matrix4().makeTranslation(sxx * (an / 2 - 0.035), sy * yy, 0.0045 * (yy < 0.1 ? 0.25 : 0.25)); botonesBase.push(fg.matrix.clone().multiply(m));
    }
  });
  const gBoton = new THREE.CylinderGeometry(0.0065, 0.0072, 0.003, 14); gBoton.rotateX(Math.PI / 2);
  const iBoton = new THREE.InstancedMesh(gBoton, M.metal, botonesBase.length); iBoton.frustumCulled = false; iBoton.visible = false; cont.add(iBoton);
  iBoton.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // placa blanca de la interfaz con el radiador (se despliega desde atrás sobre el techo) con su tornillería
  const placa = new THREE.Group(); placa.position.set(0, YI + TAPA, -0.47); placa.visible = false; arriba.add(placa);
  {
    const g = new RoundedBoxGeometry(0.52, 0.006, 0.94, 1, 0.0025); g.translate(0, 0.004, 0.47); pieza(g, M.blanco, placa);
    const k = Kit();
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) k.cil(0.0045, 0.003, 12, sx * 0.243, 0.0083, 0.03 + i * 0.11);
    for (const x of [-0.16, 0, 0.16]) for (const z of [0.022, 0.918]) k.cil(0.0045, 0.003, 12, x, 0.0083, z);
    pieza(k.unir(), M.metal, placa, false);
  }
  const puertos = [];
  for (const [x, mat] of [[-0.12, M.anilloA], [0.12, M.anilloR]]) {
    const g = new THREE.Group(); g.position.set(x, YI + TAPA, -0.33); g.visible = false; arriba.add(g);
    const kM = Kit(), kA = Kit();
    kM.cil(0.034, 0.006, 28, 0, 0.010, 0).cil(0.026, 0.014, 6, 0, 0.020, 0).cil(0.016, 0.008, 20, 0, 0.066, 0);
    kA.cil(0.019, 0.034, 24, 0, 0.044, 0).cil(0.0225, 0.012, 28, 0, 0.052, 0);
    pieza(kM.unir(), M.metal, g); pieza(kA.unir(), M.acero, g);
    pieza(new THREE.CylinderGeometry(0.0229, 0.0229, 0.003, 28), mat, g, false).position.y = 0.041;
    puertos.push(g);
  }

  // ---------------------------------------------------------------- cables sueltos (algas): tubo que se rehace en cada set() con ondas que
  // viajan hacia la punta; conector de metal con funda de goma en la punta; se recogen hacia dentro con el pliegue
  const NCAB = 30, RCAB = 8;
  const CAB = [
    { a: [-0.20, -H / 2, -0.42], d: [-0.25, -1, -0.30], L: 1.15, r: 0.018, f: 0.3 },
    { a: [-0.07, -H / 2, -0.47], d: [-0.05, -1, -0.45], L: 0.95, r: 0.019, f: 1.9 },
    { a: [0.05, -H / 2, -0.38], d: [0.12, -1, -0.20], L: 1.30, r: 0.016, f: 3.1 },
    { a: [0.19, -H / 2, -0.46], d: [0.35, -1, -0.42], L: 1.05, r: 0.017, f: 4.4 },
    { a: [0.11, -H / 2, -0.25], d: [0.06, -1, 0.04], L: 0.80, r: 0.014, f: 5.3 },
    { a: [-0.12, -0.62, -0.537], d: [-0.22, -0.45, -1], L: 0.90, r: 0.011, f: 0.9 },
    { a: [0.02, -0.18, -0.537], d: [0.10, -0.60, -1], L: 1.10, r: 0.010, f: 2.6 },
    { a: [0.14, 0.35, -0.537], d: [0.30, -0.50, -1], L: 0.85, r: 0.011, f: 3.8 },
  ];
  const cabs = CAB.map((c, i) => {
    const d = V(...c.d).normalize(), a = V(...c.a);
    const p1 = new THREE.Vector3().crossVectors(d, Math.abs(d.z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0)).normalize(), p2 = new THREE.Vector3().crossVectors(d, p1).normalize();
    const nv = (NCAB + 1) * (RCAB + 1), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
    for (let k = 0; k <= NCAB; k++) for (let j = 0; j <= RCAB; j++) { const o = k * (RCAB + 1) + j; uv[o * 2] = k / NCAB * c.L * 8; uv[o * 2 + 1] = j / RCAB; }
    for (let k = 0; k < NCAB; k++) for (let j = 0; j < RCAB; j++) { const q = k * (RCAB + 1) + j, w = q + RCAB + 1; idx.push(q, q + 1, w, w, q + 1, w + 1); }   // caras hacia fuera
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = pieza(g, M.cable, cont); m.frustumCulled = false;
    const P = Array.from({ length: NCAB + 1 }, () => new THREE.Vector3()), T = P.map(() => new THREE.Vector3()), N = P.map(() => new THREE.Vector3());
    return { ...c, i, d, a, p1, p2, g, m, P, T, N };
  });
  {                                                                      // pasacables de goma en la base
    const k = Kit();
    for (const c of CAB) if (c.a[1] === -H / 2) { const t = new THREE.TorusGeometry(c.r + 0.006, 0.0045, 8, 20); t.rotateX(Math.PI / 2); t.translate(c.a[0], -H / 2 - 0.001, c.a[2]); k.geo(t); }
    pieza(k.unir(), M.gomaExt, abajo, false);
  }
  const gFunda = new THREE.CylinderGeometry(0.0135, 0.0105, 0.028, 14); gFunda.translate(0, 0.014, 0);
  const kCon = Kit(); kCon.cil(0.016, 0.045, 18, 0, 0.0505, 0).cil(0.0172, 0.006, 18, 0, 0.069, 0).cil(0.0105, 0.004, 14, 0, 0.0745, 0);
  const iFunda = new THREE.InstancedMesh(gFunda, M.gomaExt, CAB.length), iCon = new THREE.InstancedMesh(kCon.unir(), M.acero, CAB.length);
  for (const im of [iFunda, iCon]) { im.frustumCulled = false; sombra(im); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cont.add(im); }

  // ---------------------------------------------------------------- el armario de antes en líneas finas (fuera de cont: no se asienta)
  const fant = new THREE.Group(); fant.visible = false; grupo.add(fant);
  const TF = 0.0035, XF = W / 2 + 0.004, ZF = D / 2 + 0.004, YF = H / 2 + 0.004, LV = YF - HC / 2;
  const fMid = [], fV = [], fTick = [], fH = [];
  const barra = (g, x, y, z) => { const m = new THREE.Mesh(g, M.fantasma); m.position.set(x, y, z); m.renderOrder = 5; fant.add(m); return m; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    fMid.push(barra(new THREE.BoxGeometry(TF, HC, TF), sx * XF, 0, sz * ZF));
    for (const lado of [1, -1]) {
      fV.push(barra(new THREE.BoxGeometry(TF, LV, TF).translate(0, lado * LV / 2, 0), sx * XF, lado * HC / 2, sz * ZF));
      fTick.push(barra(new THREE.BoxGeometry(0.05, TF, TF).translate(sx * 0.025, 0, 0), sx * XF, lado * HC / 2, sz * ZF));
    }
  }
  for (const lado of [1, -1]) {
    for (const sz of [-1, 1]) fH.push(barra(new THREE.BoxGeometry(2 * XF, TF, TF).translate(XF, 0, 0), -XF, lado * YF, sz * ZF));
    for (const sx of [-1, 1]) fH.push(barra(new THREE.BoxGeometry(TF, TF, 2 * ZF).translate(0, 0, -ZF), sx * XF, lado * YF, ZF));
  }
  // ---------------------------------------------------------------- anclas
  const anclas = { centro: V(0, 0, 0), chipsArriba: V(), chipsMedio: V(), puerta: V(), cables: V(...CAB[0].a), caja: V(0, 0, 0), cajaArriba: V(0, HC / 2, 0),
    placa: V(), puertos: V(), fantasmaArriba: V(0, YF, 0), contando: V(), encendiendo: V() };

  // ---------------------------------------------------------------- set(estado)
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _b = new THREE.Vector3(),
    _c = new THREE.Color(), _c2 = new THREE.Color(), _y = V(0, 1, 0);
  const G = new Float32Array(108), FR = new Float32Array(18);
  const COL = { C: new THREE.Color(0.50, 0.84, 1.0), S: new THREE.Color(0.32, 0.62, 1.0), P: new THREE.Color(1.0, 0.56, 0.20), off: new THREE.Color(0.016, 0.017, 0.019) };
  const asiento = (x, a, n) => (x <= 0 || x >= 1) ? 0 : a * Math.sin(n * Math.PI * x) * Math.exp(-5 * x);
  const tr = (arr, k, x, y, z, sx = 1, sy = 1, sz = 1) => { _m.makeScale(sx, sy, sz).setPosition(x, y, z); _m.toArray(arr, k * 16); };

  function tuboCable(c, tt, Lv) {
    const off = c.L - Lv, P = c.P, T = c.T, N = c.N, giro = c.i % 2 ? 1 : -1;
    for (let k = 0; k <= NCAB; k++) {
      const s = Lv * k / NCAB, m = s + off, A = 0.11 * c.L * Math.pow(s / c.L, 1.35);
      const w1 = Math.sin(4.0 * m - 1.5 * tt + c.f), w2 = Math.sin(2.9 * m - 1.1 * tt + c.f * 1.7 + 1.3);
      P[k].copy(c.a).addScaledVector(c.d, s).addScaledVector(c.p1, A * w1 + giro * 0.10 * s * s).addScaledVector(c.p2, 0.6 * A * w2);
    }
    for (let k = 0; k <= NCAB; k++) T[k].subVectors(P[Math.min(NCAB, k + 1)], P[Math.max(0, k - 1)]).normalize();
    N[0].copy(c.p1).addScaledVector(T[0], -c.p1.dot(T[0])).normalize();
    for (let k = 1; k <= NCAB; k++) N[k].copy(N[k - 1]).addScaledVector(T[k], -N[k - 1].dot(T[k])).normalize();
    const pos = c.g.attributes.position.array, nor = c.g.attributes.normal.array;
    for (let k = 0; k <= NCAB; k++) {
      const n = N[k], b = _b.crossVectors(T[k], n);
      for (let j = 0; j <= RCAB; j++) {
        const a = j / RCAB * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = (k * (RCAB + 1) + j) * 3;
        const nx = n.x * ca + b.x * sa, ny = n.y * ca + b.y * sa, nz = n.z * ca + b.z * sa;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
        pos[o] = P[k].x + nx * c.r; pos[o + 1] = P[k].y + ny * c.r; pos[o + 2] = P[k].z + nz * c.r;
      }
    }
    c.g.attributes.position.needsUpdate = true; c.g.attributes.normal.needsUpdate = true;
  }

  function set(e = {}) {
    const enc = cl(e.encendidos ?? 0, 0, 72), con = e.contados ?? 0, br = Math.max(0, e.brillo ?? 1), lz = cl(e.leds ?? 1, 0, 2);
    const pu = cl(e.puertas ?? 1), tt = e.cables ?? 0, pl = cl(e.pliegue ?? 0), fa = cl(e.fantasma ?? 0);

    // 1) el pliegue: cada ranura con su retraso; el techo y la base con la última; telescopios; asiento
    const ue = x => { x = cl(x); return x * x * (3 - 2 * x); };
    for (let i = 0; i < NR; i++) Y[i] = Y0[i] + (Y1[i] - Y0[i]) * ue((pl - IN[i]) / DUR);
    const uT = ue((pl - IN[0]) / DUR), uB = ue((pl - IN[NR - 1]) / DUR);
    const sy = 1 + asiento((pl - 0.78) / 0.12, -0.012, 3) + asiento((pl - 0.90) / 0.10, -0.007, 3);
    cont.scale.y = sy;
    arriba.position.y = -DY * uT; abajo.position.y = DY * uB;
    const yT = YI - DY * uT, yB = -YI + DY * uB;
    const kT = Math.min(1, (yT + YC - 0.003) / LT), kB = Math.min(1, (-yB + YC - 0.003) / LT);
    for (const t of tele) t.m.scale.y = Math.max(1e-3, t.lado > 0 ? kT : kB);
    const paso = sm(pl, 0.17, 0.27);
    for (const l of lados) l.m.position.x = l.sx * (0.295 - 0.013 * paso);
    lomo.scale.y = 1 + (YC / YI - 1) * (uT + uB) / 2;
    const kr = eio(sm(pl, 0.06, 0.30));
    ruedas.position.y = -H / 2 + 0.055 * kr; ruedas.scale.setScalar(Math.max(1e-3, 1 - 0.8 * kr));

    // 2) la puerta: abierta según «puertas»; encoge con el armario; se cierra de golpe (0,72–0,84) con un rebote pequeño
    const cierre = sm(pl, 0.72, 0.84), reb = pl > 0.84 && pl < 0.90 ? Math.sin(Math.PI * (pl - 0.84) / 0.06) * 0.055 : 0;
    puerta.rotation.y = -(THREE.MathUtils.degToRad(110) * pu * (1 - cierre) + reb * pu);
    pArriba.position.set(0, yT, -0.016 * paso); pArriba.scale.y = Math.max(1e-3, kT);
    pAbajo.position.set(0, yB, -0.016 * paso); pAbajo.scale.y = Math.max(1e-3, kB);
    pArriba.userData.mapa.repeat.y = pArriba.scale.y; pAbajo.userData.mapa.repeat.y = pAbajo.scale.y;
    maneta.position.z = -0.034 * sm(pl, 0.85, 0.88);

    // 3) los chips: encendido (con golpe al llegar) + destello del contador; CPU con su vecina; luz en la bandeja de encima
    for (let i = 0; i < 72; i++) {
      const d = enc - i, c = con - i;
      const g = d <= 0 ? 0 : (d >= 1 ? 1 : d * d * (3 - 2 * d)) * (1 + 0.45 * Math.exp(-Math.pow((d - 1.05) / 0.55, 2)));
      const fl = c <= 0 ? 0 : (c < 0.3 ? c / 0.3 : Math.exp(-(c - 0.3) * 0.8)) * (1 - sm(c, 5, 6.5));
      G[i] = br * (g + 4.0 * fl);
    }
    for (let j = 0; j < 36; j++) G[72 + j] = 0.5 * G[(j >> 1) * 4 + 1 + 2 * (j & 1)];
    aGlow.array.set(G); aGlow.needsUpdate = true; G4.array.set(G.subarray(0, 72)); G4.needsUpdate = true;
    for (let t = 0; t < 18; t++) FR[t] = (G[t * 4] + G[t * 4 + 1] + G[t * 4 + 2] + G[t * 4 + 3]) / 4;
    const bajo = (arr, k, s) => { const t = SC.indexOf(s + 1); if (t >= 0) arr.set(G.subarray(t * 4, t * 4 + 4), k * 4); else arr.fill(0, k * 4, k * 4 + 4); };
    SC.forEach((s, t) => bajo(LUZ.C.array, t, s)); SS.forEach((s, k) => bajo(LUZ.S.array, k, s)); SP.forEach((s, k) => bajo(LUZ.P.array, k, s));
    LUZ.C.needsUpdate = LUZ.S.needsUpdate = LUZ.P.needsUpdate = true;

    // 4) matrices: bandejas, chips y luces del frente
    SC.forEach((s, t) => tr(MC.array, t, 0, Y[s], 0)); MC.needsUpdate = true;
    SS.forEach((s, k) => tr(MS.array, k, 0, Y[s], 0)); MS.needsUpdate = true;
    SP.forEach((s, k) => tr(MP.array, k, 0, Y[s], 0)); MP.needsUpdate = true;
    const A1 = iSub.instanceMatrix.array, A2 = iDado.instanceMatrix.array;
    for (let i = 0; i < 72; i++) { const y = Y[SC[i >> 2]], x = XG[i & 3]; tr(A1, i, x, y + 0.0095, ZG, 0.100, 0.0024, 0.100); tr(A2, i, x, y + 0.0114, ZG, 0.040, 0.0014, 0.040); }
    for (let j = 0; j < 36; j++) { const y = Y[SC[j >> 1]], x = XC[j & 1]; tr(A1, 72 + j, x, y + 0.0095, ZC, 0.075, 0.0024, 0.075); tr(A2, 72 + j, x, y + 0.0114, ZC, 0.034, 0.0014, 0.028); }
    iSub.instanceMatrix.needsUpdate = true; iDado.instanceMatrix.needsUpdate = true;
    const AL = iLed.instanceMatrix.array, CLR = iLed.instanceColor.array;
    for (let i = 0; i < LEDL.length; i++) {
      const l = LEDL[i]; let k, col;
      tr(AL, i, l.x, Y[l.s] + l.y, 0.5006, l.w, l.h, 1);
      if (l.tipo === 'C') { k = (4.0 * sm(enc - 4 * l.k, 0, 0.6) + 0.6 * Math.max(0, FR[l.k] - 1)) * br; col = COL.C; }
      else if (l.tipo === 'Cr') { const u = sm(enc - 4 * l.k, 0, 0.6); _c.copy(COL.P).multiplyScalar(1.5 * lz * (1 - u)).add(_c2.copy(COL.C).multiplyScalar(3.0 * br * u)).add(COL.off).toArray(CLR, i * 3); continue; }
      else if (l.tipo === 'S') { k = Math.max(1.4 * lz, 3.2 * br * sm(enc, 39.2 + l.k * 0.12, 40 + l.k * 0.12)); col = COL.S; }
      else if (l.tipo === 'D') { k = Math.max(0.55 * lz, 1.8 * br * sm(enc - 4 * l.k, 0.2 + l.j * 0.06, 0.8 + l.j * 0.06)); col = COL.S; }
      else if (l.tipo === 'L') { k = Math.max(0.35 * lz, 2.4 * br * sm(enc, 39.0 + l.j * 0.11 + l.k * 0.05, 39.6 + l.j * 0.11 + l.k * 0.05)); col = COL.C; }
      else { k = 1.8 * lz; col = COL.P; }
      _c.copy(col).multiplyScalar(k).add(COL.off).toArray(CLR, i * 3);
    }
    iLed.instanceMatrix.needsUpdate = true; iLed.instanceColor.needsUpdate = true;
    const kl = lz * (1 - sm(pl, 0.80, 0.90));
    M_LINEA.visible = M_LADO.visible = kl > 0.001; M_LINEA.color.copy(COL.C).multiplyScalar(kl * (1.6 + 0.9 * br * sm(enc, 0, 4)));
    M_LADO.color.copy(M_LINEA.color).multiplyScalar(0.55);

    // 5) la piel de la caja: mantas, cintas, botones, placa blanca y conectores
    const kx = eo(sm(pl, 0.78, 0.90)), kb = eo(sm(pl, 0.80, 0.92)), kf = eo(sm(pl, 0.86, 0.95));
    [kx, kx, kf, kb].forEach((k, ci) => { for (const m of piel[ci]) { m.visible = k > 0.002; m.scale.y = Math.max(1e-3, k); } });
    const kc = sm(pl, 0.91, 0.97);
    for (const cs of cintas) for (const c of cs) { c.m.visible = kc > 0.002; if (c.eje === 'x') c.m.scale.x = Math.max(1e-3, kc); else c.m.scale.y = Math.max(1e-3, kc); }
    const kbt = eo(sm(pl, 0.93, 0.985)); iBoton.visible = kbt > 0.002;
    if (iBoton.visible) { _m2.makeScale(kbt, kbt, kbt); botonesBase.forEach((b, i) => { _m.multiplyMatrices(b, _m2); iBoton.setMatrixAt(i, _m); }); iBoton.instanceMatrix.needsUpdate = true; }
    const kp = eio(sm(pl, 0.85, 0.95)); placa.visible = kp > 0.002; placa.scale.z = Math.max(1e-3, kp);
    const kq = eo(sm(pl, 0.92, 1.0));
    puertos.forEach((g, i) => { g.visible = pl > 0.915; g.position.y = YI + TAPA - 0.06 * (1 - kq); g.rotation.y = (i ? 1 : -1) * 2.2 * (1 - kq); });

    // 6) los cables: se recogen uno tras otro (0,02–0,29); el conector entra el último
    cabs.forEach((c, ci) => {
      const sc = c.r / 0.0115, fin = 0.0775 * sc + 0.008;               // el conector (escalado con el cable) entra entero y desaparece
      const q = eio(sm(pl, 0.02 + 0.012 * ci, 0.20 + 0.012 * ci)), Lv = c.L - (c.L + fin) * q, vis = Lv > 0.004;
      c.m.visible = vis;
      if (vis) tuboCable(c, tt, Lv);
      const dentro = q > 0.9995;
      _q.setFromUnitVectors(_y, vis ? c.T[NCAB] : c.d); _s.setScalar(dentro ? 1e-4 : sc);
      _m.compose(vis ? c.P[NCAB] : _p.copy(c.a).addScaledVector(c.d, Lv), _q, _s);
      iFunda.setMatrixAt(ci, _m); iCon.setMatrixAt(ci, _m);
    });
    iFunda.instanceMatrix.needsUpdate = true; iCon.instanceMatrix.needsUpdate = true;

    // 7) el armario de antes en líneas: aristas verticales desde la caja hacia fuera, luego los rectángulos de arriba y abajo
    fant.visible = fa > 0.001;
    if (fant.visible) {
      M.fantasma.opacity = sm(fa, 0, 0.15);
      const kv = eo(sm(fa, 0.0, 0.6)), kh = eo(sm(fa, 0.45, 1.0)), km = sm(fa, 0, 0.2), kk = sm(fa, 0.5, 0.8);
      for (const m of fMid) m.scale.y = Math.max(1e-3, km);
      for (const m of fV) m.scale.y = Math.max(1e-3, kv);
      for (const m of fTick) m.scale.x = Math.max(1e-3, kk);
      for (const m of fH) { if (m.geometry.parameters.width > 0.1) m.scale.x = Math.max(1e-3, kh); else m.scale.z = Math.max(1e-3, kh); }
    }

    // 8) anclas (en coordenadas del grupo)
    anclas.chipsArriba.set(XG[0], (Y[SC[0]] + 0.0125) * sy, ZG);
    anclas.chipsMedio.set(XG[1], (Y[SC[8]] + 0.0125) * sy, ZG);
    { const ic = Math.min(71, Math.max(0, Math.floor(con))), ie = Math.min(71, Math.max(0, Math.floor(enc)));
      anclas.contando.set(XG[ic & 3], (Y[SC[ic >> 2]] + 0.0125) * sy, ZG); anclas.encendiendo.set(XG[ie & 3], (Y[SC[ie >> 2]] + 0.0125) * sy, ZG); }
    { const a = puerta.rotation.y, px = 0.497, pz = 0.03 + maneta.position.z;
      anclas.puerta.set(puerta.position.x + px * Math.cos(a) + pz * Math.sin(a), 0, puerta.position.z - px * Math.sin(a) + pz * Math.cos(a)); }
    anclas.cajaArriba.set(0, (yT + TAPA) * sy + 0.01, 0);
    anclas.placa.set(0, (yT + TAPA + 0.007) * sy, 0);
    anclas.puertos.set(0, (yT + TAPA + 0.075) * sy, -0.33);
    anclas.cables.set(CAB[0].a[0], (yB - TAPA) * sy, CAB[0].a[2]);
  }
  set({});
  return { grupo, set, anclas, materiales: M, realce: REALCE.value };
}
