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
//                         de brillo al llegar. Con cada bandeja: sus 2 CPU (más tenues), sus dos luces del frente y la luz azulada que
//                         dejan los chips en el techo de la bandeja de encima. Brillo blanco frío con un toque azul (florece).
//   contados    0–72 (0)  el contador «0 → 72»: la GPU número i destella cuando contados pasa por i y el destello se apaga en las ≈ 6
//                         siguientes (mismo orden que encendidos): una onda de destellos que baja por el armario. 0 = sin destellos.
//   brillo      0–1 (1)   multiplica todo lo que brilla (chips, luces de las bandejas).
//   leds        0–1 (1)   luces de reposo de los estantes de corriente (ámbar) y de los conmutadores (azul tenue): ayudan a leer la
//                         silueta de noche, con los chips apagados.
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
//   techo), placa (la placa blanca), puertos (entre los dos conectores), fantasmaArriba (arriba del armario dibujado).
// Térmico (termico.js): todos los materiales son copias de los de materiales.js con TM.termizar (chips 0,85; placas 0,6; marco 0,3;
//   mantas 0,22; placa blanca 0,45; cables 0,35). No toca los materiales compartidos.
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
function base(g, w, h) { g.fillStyle = '#111317'; g.fillRect(0, 0, w, h); }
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
    if (o.ao) m.defines.ARM_AO = ''; if (o.luz) m.defines.ARM_LUZ = ''; if (o.glow) m.defines.ARM_GLOW = '';
    const U = { uOcZ: { value: new THREE.Vector2(-0.36, 0.40) }, uOcMin: { value: o.ocMin ?? 0.14 }, uLuzCol: { value: new THREE.Color(0.42, 0.64, 1.0).multiplyScalar(0.55) } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          varying float vArmZ;
          #ifdef ARM_LUZ
            attribute float aLuz; varying float vArmLuz;
          #endif
          #ifdef ARM_GLOW
            attribute float aGlow; varying float vArmGlow;
          #endif`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec4 armP = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              armP = instanceMatrix * armP;
            #endif
            vArmZ = armP.z;
            #ifdef ARM_LUZ
              vArmLuz = aLuz * step(objectNormal.y, -0.5);
            #endif
            #ifdef ARM_GLOW
              vArmGlow = aGlow;
            #endif
          }`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying float vArmZ; uniform vec2 uOcZ; uniform float uOcMin; uniform vec3 uLuzCol;
          #ifdef ARM_LUZ
            varying float vArmLuz;
          #endif
          #ifdef ARM_GLOW
            varying float vArmGlow;
          #endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          #ifdef ARM_GLOW
            totalEmissiveRadiance *= vArmGlow;
          #endif
          #ifdef ARM_LUZ
            totalEmissiveRadiance += uLuzCol * vArmLuz * exp(-pow((vArmZ - 0.40) / 0.16, 2.0));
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
  const tDado = texDado(THREE);
  const M = {
    negro: termo(cp(MT.aluNegro), 0.3),
    negroInt: termo(retocar(cp(MT.aluNegro), { ao: true, luz: true }), 0.55),
    frenteC: termo(cp(MT.aluNegro, { color: blanco(), map: texFrenteC(THREE) }), 0.5),
    frenteS: termo(cp(MT.aluNegro, { color: blanco(), map: texFrenteS(THREE) }), 0.5),
    frenteP: termo(cp(MT.aluNegro, { color: blanco(), map: texFrenteP(THREE) }), 0.45),
    pcb: termo(retocar(cp(MT.pcb, { color: blanco(), map: texPCB(THREE) }), { ao: true }), 0.6),
    sustrato: termo(retocar(new THREE.MeshPhysicalMaterial({ color: 0x14241c, metalness: 0.1, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25,
      emissive: new THREE.Color(0.40, 0.62, 1.0).multiplyScalar(0.5), emissiveMap: texHalo(THREE) }), { ao: true, glow: true }), 0.7),
    dado: termo(retocar(cp(MT.silicio, { map: tDado, emissive: new THREE.Color(0.74, 0.87, 1.0).multiplyScalar(4.2), emissiveMap: tDado }), { ao: true, glow: true }), 0.85),
    hbm: termo(retocar(cp(MT.hbm), { ao: true }), 0.75),
    cobre: termo(retocar(cp(MT.cobre), { ao: true }), 0.6),
    cobreExt: termo(cp(MT.cobre), 0.5),
    metalInt: termo(retocar(cp(MT.aluGris), { ao: true }), 0.55),
    metal: termo(cp(MT.aluGris), 0.3),
    goma: termo(retocar(cp(MT.goma), { ao: true }), 0.5),
    gomaExt: termo(cp(MT.goma), 0.3),
    cable: termo(cp(MT.cable), 0.35),
    acero: termo(cp(MT.acero), 0.3),
    oro: termo(cp(MT.oro, { normalMap: MT.normalArrugas(11, 3) }), 0.22),
    cinta: termo(cp(MT.mliPlata, { normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.32 }), 0.22),
    blanco: termo(cp(MT.blanco), 0.45),
    malla: termo(cp(MT.aluNegro, { alphaMap: texMalla(THREE, [1, 1]), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0.3),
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
  // <<SIGUE-2>>
