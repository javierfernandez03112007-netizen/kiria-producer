// «El niño del molino»: LOS OTROS SITIOS. La biblioteca del pueblo (mapa de África en la pared, estanterías con libros, la mesa, el
// libro que se abre con el molino de papel que se levanta, y al final el mar de estanterías), el escenario de 2007 (foco, público a
// oscuras, la frase en 3D), el móvil, la familia dentro de la casa y, fuera: lo que le falta (pupitre, lata vacía, maíz seco) y las
// piezas del montaje (tubo de plástico, el ventilador de tractor y sus aspas). Todo con azar fijo (rnd): cada máquina pinta lo mismo.
import * as THREE from 'three';
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';
import * as U from './util.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildMolino, MAT as MM, oxido } from './molino.js';
import { W } from './mundo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { rnd, lerp } = U;
export const BIB = V(200, 0, 0), ESC = V(400, 0, 0);

// ------------------------------------------------------------------ lienzos (papel, mapa, páginas, pantalla)
function lienzo(w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function papel(g, w, h, base, k = 1) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600 * k; i++) { const x = rnd(i * 1.13) * w, y = rnd(i * 2.71) * h, r = 0.6 + rnd(i * 3.3) * 1.6; g.fillStyle = `rgba(90,70,40,${0.03 + rnd(i * 4.1) * 0.05})`; g.fillRect(x, y, r, r); }
  for (let i = 0; i < 16 * k; i++) {
    const x = rnd(i * 7.7) * w, y = rnd(i * 8.8) * h, r = 40 + rnd(i * 9.9) * 160, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(120,90,50,0.07)'); gr.addColorStop(1, 'rgba(120,90,50,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
// texto de libro de verdad (inglés, como el libro que leyó), en líneas justificadas a la izquierda
function parrafo(g, txt, x, y, ancho, alto, tam, col = '#2b2620') {
  g.fillStyle = col; g.font = `${tam}px Libro, Georgia, serif`; g.textBaseline = 'top';
  let linea = '', yy = y;
  for (const w of txt.split(' ')) {
    const p = linea ? linea + ' ' + w : w;
    if (g.measureText(p).width > ancho) { g.fillText(linea, x, yy); yy += alto; linea = w; } else linea = p;
  }
  if (linea) g.fillText(linea, x, yy);
  return yy + alto;
}
const TXT1 = 'Wind is moving air. When the wind blows against the blades of a windmill, it pushes them and makes them turn. The turning blades spin a shaft, and the shaft can drive a pump to lift water from a well, or a machine to grind maize.';
const TXT2 = 'A windmill can also make electricity. The spinning shaft turns a generator. Inside the generator a magnet turns near coils of copper wire, and this makes an electric current flow along the wires to a lamp.';
const TXT3 = 'A bicycle dynamo works in the same way. When the wheel turns, the small wheel of the dynamo turns too, and the lamp lights up.';

async function fuenteLibro() { try { const f = new FontFace('Libro', `url(${new URL('../../../engine/fonts/CormorantGaramond-500-normal.ttf', import.meta.url).href})`); await f.load(); document.fonts.add(f); } catch (e) { console.error('ERROR fuente libro', e); } }

// mapa de África (Natural Earth 1:50m, dominio público) con Malawi en rojo, en papel viejo
async function texMapa() {
  const d = await (await fetch(new URL('../assets/africa.json', import.meta.url))).json();
  return lienzo(1536, 1728, (g, w, h) => {
    papel(g, w, h, '#a9bcbb', 1.5);
    const s = Math.min((w - 140) / 72, (h - 160) / 74), X = lon => w / 2 + (lon - 17) * s, Y = lat => h / 2 - (lat - 0.5) * s;
    const traza = r => { g.beginPath(); r.forEach(([lo, la], i) => i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la))); g.closePath(); };
    for (const c of d) for (const r of c.r) { traza(r); g.fillStyle = c.iso === 'MWI' ? '#b8322a' : ['#dcc89c', '#d4bf8f', '#e2d2aa', '#cfb98a'][Math.floor(rnd(c.n.length * 3.7) * 4)]; g.fill(); g.strokeStyle = '#6f5c3e'; g.lineWidth = 2; g.stroke(); }
    const mw = d.find(c => c.iso === 'MWI');
    for (const r of mw.r) { traza(r); g.strokeStyle = '#3d0f0b'; g.lineWidth = 5; g.stroke(); }
    // círculo a mano alrededor de Malawi
    g.strokeStyle = 'rgba(170,25,20,0.9)'; g.lineWidth = 7; g.beginPath();
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2.1, rr = 64 + Math.sin(a * 3) * 4; const x = X(34.2) + Math.cos(a) * rr * 0.8, y = Y(-13.3) + Math.sin(a) * rr * 1.45; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    // retícula fina y marco
    g.strokeStyle = 'rgba(60,50,35,0.25)'; g.lineWidth = 1.5;
    for (let lo = -20; lo <= 60; lo += 10) { g.beginPath(); g.moveTo(X(lo), 0); g.lineTo(X(lo), h); g.stroke(); }
    for (let la = -40; la <= 40; la += 10) { g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(w, Y(la)); g.stroke(); }
    g.strokeStyle = '#4a3c28'; g.lineWidth = 10; g.strokeRect(22, 22, w - 44, h - 44);
    g.fillStyle = '#3a2f20'; g.font = 'bold 86px Libro, Georgia, serif'; g.textAlign = 'left'; g.fillText('AFRICA', 70, 140);
  });
}
// página derecha del libro: el dibujo del molino que da luz (debajo se levantan las piezas de papel)
function texPaginaDer() {
  return lienzo(1024, 1382, (g, w, h) => {
    papel(g, w, h, '#efe7d3', 0.8);
    g.fillStyle = '#2b2620'; g.font = 'bold 54px Libro, Georgia, serif'; g.textBaseline = 'top'; g.fillText('Making electricity', 80, 70);
    parrafo(g, TXT2, 80, 150, w - 160, 46, 38);
    // recuadro de la figura (las piezas de papel salen de aquí)
    g.strokeStyle = 'rgba(40,36,30,0.6)'; g.lineWidth = 3; g.strokeRect(80, 470, w - 160, 640);
    // flechas de viento a la izquierda
    g.strokeStyle = 'rgba(60,90,130,0.85)'; g.lineWidth = 6;
    for (let i = 0; i < 3; i++) { const y = 640 + i * 70; g.beginPath(); g.moveTo(110, y); g.bezierCurveTo(170, y - 20, 210, y + 20, 270, y); g.stroke(); g.beginPath(); g.moveTo(270, y); g.lineTo(250, y - 14); g.moveTo(270, y); g.lineTo(250, y + 14); g.stroke(); }
    g.fillStyle = 'rgba(40,36,30,0.75)'; g.font = 'italic 34px Libro, Georgia, serif'; g.fillText('Fig. 12  A windmill lights a lamp.', 80, 1125);
    parrafo(g, TXT3, 80, 1185, w - 160, 46, 38);
  });
}
function texPaginaIzq() {
  return lienzo(1024, 1382, (g, w, h) => {
    papel(g, w, h, '#ede4cf', 0.8);
    g.fillStyle = '#2b2620'; g.font = 'bold 54px Libro, Georgia, serif'; g.textBaseline = 'top'; g.fillText('Energy from the wind', 80, 70);
    let y = parrafo(g, TXT1, 80, 150, w - 160, 46, 38);
    // figura pequeña: la dinamo por dentro (imán y bobina)
    const cx = w / 2, cy = y + 230;
    g.strokeStyle = '#2b2620'; g.lineWidth = 4; g.strokeRect(cx - 230, cy - 190, 460, 380);
    for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(cx, cy - 110 + i * 16, 120, 18, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(150,80,30,0.9)'; g.lineWidth = 3; g.stroke(); }
    g.fillStyle = '#9b3a2e'; g.fillRect(cx - 40, cy - 90, 40, 180); g.fillStyle = '#34507a'; g.fillRect(cx, cy - 90, 40, 180);
    g.fillStyle = '#efe7d3'; g.font = 'bold 34px Libro, Georgia, serif'; g.fillText('N', cx - 32, cy - 20); g.fillText('S', cx + 10, cy - 20);
    g.fillStyle = 'rgba(40,36,30,0.75)'; g.font = 'italic 34px Libro, Georgia, serif'; g.fillText('Fig. 11  Inside a generator.', 80, cy + 210);
    parrafo(g, 'Turn the magnet faster and more current flows.', 80, cy + 270, w - 160, 46, 38);
  });
}
// tapa del libro: tela azul gastada con un molino dibujado en blanco (sin título real)
function texTapa() {
  return lienzo(1024, 1382, (g, w, h) => {
    g.fillStyle = '#25466b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = rnd(i * 1.7) * w, y = rnd(i * 2.3) * h; g.fillStyle = `rgba(${rnd(i) < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd(i * 5.1) * 0.05})`; g.fillRect(x, y, 2, 2); }
    g.strokeStyle = 'rgba(235,230,215,0.92)'; g.lineWidth = 9; g.lineCap = 'round';
    const bx = w / 2, by = 1040;
    g.beginPath(); g.moveTo(bx - 150, by); g.lineTo(bx - 20, by - 520); g.moveTo(bx + 150, by); g.lineTo(bx + 20, by - 520);
    for (let k = 1; k < 5; k++) { const yy = by - k * 110, a = 150 - k * 26; g.moveTo(bx - a, yy); g.lineTo(bx + a, yy); g.moveTo(bx - a - 26, yy + 110); g.lineTo(bx + a, yy); }
    g.stroke();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; g.save(); g.translate(bx, by - 540); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(40, -120, 10, -250); g.quadraticCurveTo(-25, -130, 0, 0); g.stroke(); g.restore(); }
    g.fillStyle = 'rgba(235,230,215,0.92)'; g.fillRect(140, 160, w - 280, 22); g.fillRect(220, 220, w - 440, 14);
  });
}
// pantalla del móvil: una biblioteca entera (portadas sin marcas)
function texPantalla() {
  return lienzo(720, 1520, (g, w, h) => {
    g.fillStyle = '#0f1114'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#23272e'; const r = 34; g.beginPath(); g.roundRect(40, 120, w - 80, 74, r); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(86, 157, 15, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.stroke();
    const cols = ['#b8322a', '#25466b', '#3d5a3a', '#8a6d3b', '#5a3b5e', '#c9a227', '#2f6f73', '#7a2e24', '#e0d6c2', '#34507a', '#6b4f2a', '#8c2f39'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
      const x = 40 + i * 220, y = 250 + j * 250, k = j * 3 + i;
      g.fillStyle = cols[k % cols.length]; g.fillRect(x, y, 190, 230);
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x + 22, y + 30, 146, 12); g.fillRect(x + 22, y + 52, 100, 9);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; g.beginPath(); g.arc(x + 95, y + 150, 34 + rnd(k) * 12, 0, Math.PI * 2); g.stroke();
    }
  });
}

// ------------------------------------------------------------------ piezas sueltas
const mats4 = (x, y, z, ry = 0, s = [1, 1, 1], rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const COL_LIBROS = ['#7a2e24', '#2f4a6b', '#3d5a3a', '#8a6d3b', '#5a3b5e', '#b0a089', '#23395b', '#6b4f2a', '#8c2f39', '#4a4a3f', '#9a8a6a', '#2e2a26', '#a5552e', '#41605f'];
const NIVELES = [0.12, 0.40, 0.68, 0.96, 1.28, 1.68], HUECO = [0.22, 0.22, 0.22, 0.27, 0.30, 0.30];
// libros en una estantería wooden_bookshelf_worn (matriz Ms): lista de [matriz, color]
function librosEn(Ms, sem, lleno = 0.82) {
  const L = [];
  NIVELES.forEach((y, n) => {
    let x = -0.585;
    while (x < 0.57) {
      const i = sem * 131 + n * 17 + Math.round(x * 1000);
      if (rnd(i * 0.37) > lleno) { x += 0.05 + rnd(i) * 0.12; continue; }
      const w = 0.018 + rnd(i * 1.9) * 0.034, h = Math.min(HUECO[n] - 0.015, 0.15 + rnd(i * 2.3) * 0.09), d = 0.14 + rnd(i * 3.1) * 0.06;
      if (x + w > 0.585) break;
      const tumb = rnd(i * 5.5) < 0.05 && x < 0.3;      // alguno inclinado (hacia el hueco que se deja a su derecha: no se mete en el vecino)
      const m = mats4(x + w / 2 + (tumb ? 0.03 : 0), y + h / 2 + (tumb ? 0.009 : 0), 0.27 - d / 2 - 0.02, 0, [w, h, d], 0, tumb ? -0.25 : 0);
      L.push([Ms.clone().multiply(m), COL_LIBROS[Math.floor(rnd(i * 7.3) * COL_LIBROS.length)]]);
      x += w + (tumb ? 0.1 : rnd(i * 4.4) < 0.08 ? 0.02 : 0.0015);
    }
  });
  return L;
}
// lomos de tela con sus bandas y su título (3 dibujos, en claro: los tiñe el color de cada libro; el lomo es redondo → bordes más
// oscuros) y cantos de papel color crema con las tapas de color en los bordes
function texLomo(v) {
  return lienzo(64, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#8e8e8e'); gr.addColorStop(0.2, '#e2e2e2'); gr.addColorStop(0.5, '#f4f4f4'); gr.addColorStop(0.8, '#dedede'); gr.addColorStop(1, '#8a8a8a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const k = rnd(i * 3.3 + v * 7); g.fillStyle = k > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'; g.fillRect(rnd(i * 1.37 + v) * w, rnd(i * 2.71 + v) * h, 1.5, 1.5); }
    const banda = (y, hh, c) => { g.fillStyle = c; g.fillRect(0, y * h, w, hh * h); }, oro = 'rgba(255,238,196,0.95)';
    if (v === 0) { banda(0.07, 0.035, 'rgba(0,0,0,0.38)'); banda(0.885, 0.035, 'rgba(0,0,0,0.38)'); banda(0.125, 0.006, oro); banda(0.866, 0.006, oro); }
    if (v === 1) { banda(0.17, 0.17, 'rgba(0,0,0,0.42)'); banda(0.19, 0.005, oro); banda(0.32, 0.005, oro); banda(0.9, 0.02, 'rgba(0,0,0,0.3)'); }
    if (v === 2) { g.fillStyle = 'rgba(255,248,230,0.85)'; g.fillRect(w * 0.16, h * 0.13, w * 0.68, h * 0.12); banda(0.05, 0.012, 'rgba(0,0,0,0.3)'); banda(0.935, 0.012, 'rgba(0,0,0,0.3)'); }
    g.fillStyle = v === 2 ? 'rgba(40,30,20,0.55)' : 'rgba(255,240,205,0.78)';          // el título (letras a lo largo del lomo)
    const y0 = v === 2 ? 0.15 : 0.4; for (let k = 0; k < (v === 2 ? 2 : 4); k++) g.fillRect(w * 0.32, h * (y0 + k * 0.045), w * 0.36, h * 0.028);
  });
}
function matPaginas() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, map: lienzo(128, 32, (g, w, h) => {
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) { g.fillStyle = `rgba(120,100,70,${0.05 + rnd(x * 1.9) * 0.12})`; g.fillRect(x, 0, 1, h); }
  }) });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
    #ifdef USE_COLOR
      { float bc = 1.0 - step(0.1, vMapUv.x) * step(vMapUv.x, 0.9); diffuseColor.rgb *= mix(vec3(1.0), vColor * 1.6, bc); }
    #endif`); };
  return m;
}
let MATS_LIBRO = null;
function instLibros(lista) {
  const G = new THREE.Group(), c = new THREE.Color(), geo = new THREE.BoxGeometry(1, 1, 1);
  if (!MATS_LIBRO) {
    const tapa = new THREE.MeshStandardMaterial({ roughness: 0.82 }), pag = matPaginas();
    MATS_LIBRO = [0, 1, 2].map(v => [tapa, tapa, pag, pag, new THREE.MeshStandardMaterial({ map: texLomo(v), roughness: 0.76 }), pag]);   // +Z = lomo
  }
  [0, 1, 2].forEach(v => {
    const L = lista.filter((x, i) => Math.floor(rnd(i * 12.7 + 0.3) * 3) === v); if (!L.length) return;
    const im = new THREE.InstancedMesh(geo, MATS_LIBRO[v], L.length);
    L.forEach(([m, col], i) => { im.setMatrixAt(i, m); c.set(col).multiplyScalar(0.8 + rnd(i * 9.1 + v) * 0.35); im.setColorAt(i, c); });
    im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); G.add(im);
  });
  return G;
}
// estantería sencilla (para el mar de estanterías) y su hilera de lomos
function geoEstanteria() {
  const L = [], b = (w, h, d, x, y, z) => L.push(R.uvMundo(new THREE.BoxGeometry(w, h, d), 1.2).translate(x, y, z));
  b(0.04, 2.06, 0.58, -0.665, 1.03, 0); b(0.04, 2.06, 0.58, 0.665, 1.03, 0); b(1.37, 2.06, 0.02, 0, 1.03, -0.28);
  for (const y of [0.1, 0.38, 0.66, 0.94, 1.26, 1.66, 2.04]) b(1.3, 0.035, 0.56, 0, y, 0);
  return mergeGeometries(L);
}
function texLomos() {
  return lienzo(1024, 256, (g, w, h) => {
    g.fillStyle = '#1a1410'; g.fillRect(0, 0, w, h);
    let x = 0, i = 0;
    while (x < w) {
      const bw = 12 + rnd(i * 1.3) * 26, bh = h * (0.62 + rnd(i * 2.1) * 0.36);
      if (rnd(i * 0.7) > 0.9) { x += bw; i++; continue; }
      g.fillStyle = COL_LIBROS[Math.floor(rnd(i * 3.7) * COL_LIBROS.length)]; g.fillRect(x, h - bh, bw - 1.5, bh);
      g.fillStyle = 'rgba(255,240,200,0.25)'; g.fillRect(x + 2, h - bh * 0.75, bw - 5, 3); g.fillRect(x + 2, h - bh * 0.3, bw - 5, 2);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + bw - 4, h - bh, 2.5, bh);
      x += bw; i++;
    }
  });
}
// subida de cada pieza del mar de estanterías: retraso por instancia en el sombreador (y su sombra)
function subidaShader(mat, uT) {
  const f = s => {
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRet; uniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y -= 2.4 * (1.0 - smoothstep(aRet, aRet + 0.5, uT));');
  };
  mat.onBeforeCompile = f; mat.customProgramCacheKey = () => 'subida';
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = f; dm.customProgramCacheKey = () => 'subidaD';
  return dm;
}

// ------------------------------------------------------------------ LA BIBLIOTECA (con el libro, el móvil y el mar de estanterías)
async function biblioteca(S, MU, chicoDe) {
  const G = new THREE.Group(); G.name = 'biblioteca'; G.position.copy(BIB);
  const ds = MU.ENV.dir.clone(); ds.y = 0; ds.normalize();
  G.rotation.y = Math.atan2(ds.x, ds.z);              // la pared de la ventana (+Z) mira al resplandor del anochecer
  const AX = 6.2, AZ = 5.2, AH = 2.9, E = 0.22;
  const pared = R.pbr('worn_cracked_plaster', { rep: [1, 1], normal: 1.2, color: 0xd8cbb4 });
  const madera = R.pbr('worn_planks', { rep: [1, 1] });
  const caja = (w, h, d, mat, x, y, z, p = G, m = 1.6) => { const me = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(w, h, d), m), mat); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; p.add(me); return me; };
  const env = new THREE.Group(); G.add(env);         // paredes y techo (se hunden en el mar de estanterías)
  const fr = new THREE.Shape(); fr.moveTo(-AX / 2, 0); fr.lineTo(AX / 2, 0); fr.lineTo(AX / 2, AH); fr.lineTo(-AX / 2, AH); fr.closePath();
  const VX0 = 0.0, VX1 = 1.5, VY0 = 0.95, VY1 = 2.1;
  const hv = new THREE.Path(); hv.moveTo(VX0, VY0); hv.lineTo(VX1, VY0); hv.lineTo(VX1, VY1); hv.lineTo(VX0, VY1); hv.closePath(); fr.holes.push(hv);
  const gF = new THREE.ExtrudeGeometry(fr, { depth: E, bevelEnabled: false }); gF.computeVertexNormals(); R.uvMundo(gF, 1.6);
  const fren = new THREE.Mesh(gF, pared); fren.position.z = AZ / 2 - E; fren.castShadow = fren.receiveShadow = true; env.add(fren);
  caja(AX, AH, E, pared, 0, AH / 2, -AZ / 2 + E / 2, env);
  caja(E, AH, AZ, pared, -AX / 2 + E / 2, AH / 2, 0, env); caja(E, AH, AZ, pared, AX / 2 - E / 2, AH / 2, 0, env);
  const techo = caja(AX + 0.5, 0.05, AZ + 0.5, R.pbr('chapa', { rep: [1, 1], color: 0x9a948a }), 0, AH + 0.03, 0, env);
  for (let k = -1; k <= 1; k++) caja(0.12, 0.12, AZ, madera, k * 2.0, AH - 0.06, 0, env);              // vigas
  // marco de la ventana, parteluz y contraventanas abiertas hacia fuera
  for (const [w, h, x, y] of [[VX1 - VX0 + 0.1, 0.07, (VX0 + VX1) / 2, VY0], [VX1 - VX0 + 0.1, 0.07, (VX0 + VX1) / 2, VY1], [0.07, VY1 - VY0, VX0, (VY0 + VY1) / 2], [0.07, VY1 - VY0, VX1, (VY0 + VY1) / 2], [0.045, VY1 - VY0, (VX0 + VX1) / 2, (VY0 + VY1) / 2]])
    caja(w, h, 0.09, madera, x, y, AZ / 2 - E / 2, env);
  const suelo = caja(AX, 0.1, AZ, R.pbr('worn_planks', { rep: [1, 1], color: 0xb09a80 }), 0, -0.05, 0, G, 1.4);
  // haz de luz por la ventana (polvo en el aire): prisma del hueco de la ventana hacia dentro, en la dirección contraria al sol
  const dl = MU.ENV.dir.clone().applyAxisAngle(V(0, 1, 0), -G.rotation.y).negate().normalize();
  const esq = [[VX0, VY0], [VX1, VY0], [VX1, VY1], [VX0, VY1]].map(([x, y]) => V(x, y, AZ / 2 - E / 2));
  const LH = 7, P = [], I = [], K = [];
  esq.forEach(p => { P.push(p.x, p.y, p.z); K.push(0); }); esq.forEach(p => { const q = p.clone().addScaledVector(dl, LH); P.push(q.x, q.y, q.z); K.push(1); });
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(i, j, 4 + j, i, 4 + j, 4 + i); }
  const gh = new THREE.BufferGeometry(); gh.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gh.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); gh.setIndex(I); gh.computeVertexNormals();
  const matHaz = new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0.0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'attribute float k; varying float vK; varying vec3 vN, vV; void main(){ vK = k; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uOp; varying float vK; varying vec3 vN, vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(vec3(1.0, 0.62, 0.36) * uOp * f * pow(1.0 - vK, 1.6), 1.0); }' });
  const haz = new THREE.Mesh(gh, matHaz); haz.frustumCulled = false; G.add(haz);
  // estanterías (escaneadas) con sus libros
  const est = await R.objeto('wooden_bookshelf_worn'); const lib = [], estM = [];
  const ponEst = (x, z, ry, sem) => { const o = est.clone(true); o.position.set(x, 0, z); o.rotation.y = ry; G.add(o); o.updateMatrix(); estM.push(o); lib.push(...librosEn(o.matrix, sem)); };
  ponEst(-2.15, -AZ / 2 + E + 0.31, 0, 1); ponEst(-0.7, -AZ / 2 + E + 0.31, 0, 2); ponEst(0.75, -AZ / 2 + E + 0.31, 0, 3);
  ponEst(-AX / 2 + E + 0.31, -0.95, Math.PI / 2, 4); ponEst(-AX / 2 + E + 0.31, 0.5, Math.PI / 2, 5);
  // el libro que encuentra (lomo azul, en la estantería del medio, a la altura de los ojos): se sale en la frase 4
  const cantoE = new THREE.MeshStandardMaterial({ color: 0xe8dfc8, roughness: 0.9 }), telaE = new THREE.MeshStandardMaterial({ color: 0x25466b, roughness: 0.85 });
  const libroE = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.24, 0.19), [new THREE.MeshStandardMaterial({ map: texTapa(), roughness: 0.85 }), telaE, cantoE, cantoE, telaE, cantoE]);   // +Z = lomo (se ve)
  { const o = estM[1], base = V(0.12, NIVELES[4] + 0.12, 0.27 - 0.095 - 0.02); libroE.position.copy(base.applyMatrix4(o.matrix)); }
  libroE.castShadow = libroE.receiveShadow = true; G.add(libroE);
  // quita los libros instanciados que chocan con él
  const pE = libroE.position, libF = lib.filter(([m]) => { const p = V().setFromMatrixPosition(m); return !(Math.abs(p.x - pE.x) < 0.04 && Math.abs(p.y - pE.y) < 0.15 && Math.abs(p.z - pE.z) < 0.12); });
  G.add(instLibros(libF));
  // el mapa en la pared derecha (papel con chinchetas)
  const mapa = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.125, 16, 16), new THREE.MeshStandardMaterial({ map: await texMapa(), roughness: 0.92 }));
  { const p = mapa.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.004 * Math.sin(x * 9 + 1) + 0.006 * Math.max(0, Math.abs(y) - 0.45) * 8 * rnd(Math.round(x * 10))); } mapa.geometry.computeVertexNormals(); }
  mapa.position.set(AX / 2 - E - 0.012, 1.58, -0.55); mapa.rotation.y = -Math.PI / 2; mapa.receiveShadow = true; G.add(mapa);
  for (const [dx, dy] of [[-0.45, 0.52], [0.45, 0.52], [-0.45, -0.52], [0.45, -0.52]]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb02020, roughness: 0.4 })); c.position.set(AX / 2 - E - 0.02, 1.58 + dy, -0.55 + dx); G.add(c); }
  // Malawi en el mapa (para el rótulo): lon 34.2, lat −13.3 en el lienzo 1536×1728
  { const s = Math.min((1536 - 140) / 72, (1728 - 160) / 74), u = (1536 / 2 + (34.2 - 17) * s) / 1536, v = (1728 / 2 - (-13.3 - 0.5) * s) / 1728;
    G.userData.malawi = V(AX / 2 - E - 0.02, 1.58 + (0.5 - v) * 1.125, -0.55 + (u - 0.5) * 1.0); }
  // la mesa y el taburete, junto a la ventana
  const mesa = new THREE.Group(); mesa.position.set(0.75, 0, 1.05); G.add(mesa);
  caja(1.5, 0.05, 0.8, madera, 0, 0.755, 0, mesa, 1.2);
  for (const [x, z] of [[-0.68, -0.33], [0.68, -0.33], [-0.68, 0.33], [0.68, 0.33]]) caja(0.06, 0.73, 0.06, madera, x, 0.365, z, mesa);
  caja(1.4, 0.06, 0.04, madera, 0, 0.66, -0.36, mesa); caja(1.4, 0.06, 0.04, madera, 0, 0.66, 0.36, mesa);
  // el chico leyendo de pie, de espaldas a la cámara que entra (mira a la ventana), con un libro abierto bajo las manos
  let chico = null;
  try {
    chico = chicoDe(); chico.posar('sujetar', { manos: V(0, 0.84, 0.36), ancho: 0.24 }); chico.G.scale.setScalar(0.86);
    chico.girar('head', 0.55, 0, 0); chico.girar('neck01', 0.2, 0, 0); chico.girar('spine05', 0.12, 0, 0);
    chico.G.position.set(0.65, 0, 0.45); G.add(chico.G);
  } catch (e) { console.error('ERROR chico biblioteca', e); }
  const abierto = new THREE.Group(); abierto.position.set(0.66, 0.785, 0.84); G.add(abierto);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.22), new THREE.MeshStandardMaterial({ color: 0xece3cd, roughness: 0.9 })); p.position.x = s * 0.075; p.rotation.z = -s * 0.08; p.castShadow = p.receiveShadow = true; abierto.add(p); }
  // EL LIBRO de la frase 4 (cerrado sobre la mesa; se abre por el lomo y de la página sale el molino de papel)
  const LB = libroAbre(); LB.G.position.set(0.95, 0.781, 0.98); LB.G.rotation.y = 0.12; G.add(LB.G);
  // EL MÓVIL (frase 10): aparece donde estaba el libro
  const MV = movil(); MV.G.position.copy(LB.G.position); MV.G.rotation.y = 0.12; MV.G.visible = false; G.add(MV.G);
  // EL MAR DE ESTANTERÍAS (frase 10): una cuadrícula que sube del suelo alrededor de la sala
  const MAR = new THREE.Group(); MAR.visible = false; G.add(MAR);
  const uSub = { value: 0 }, gE = geoEstanteria(), gL = new THREE.BoxGeometry(1.26, 1, 0.2);
  const mEst = R.pbr('worn_planks', { rep: [1, 1], color: 0xa08870 }), mLom = new THREE.MeshStandardMaterial({ map: texLomos(), roughness: 0.85 });
  const dE = subidaShader(mEst, uSub), dL = subidaShader(mLom, uSub);
  const pos = [];
  for (let j = 0; j < 28; j++) for (let i = 0; i < 44; i++) {
    const x = -31 + i * 1.45, z = -29 + j * 2.15;
    if (Math.abs(x) < AX / 2 + 0.9 && Math.abs(z) < AZ / 2 + 0.9) continue;
    pos.push([x, z, 0.05 + Math.hypot(x * 0.8, z) * 0.034 + rnd(i * 7 + j * 3) * 0.12, j % 2 ? Math.PI : 0]);
  }
  const imE = new THREE.InstancedMesh(gE, mEst, pos.length), imL = new THREE.InstancedMesh(gL, mLom, pos.length * 6);
  const aE = new Float32Array(pos.length), aL = new Float32Array(pos.length * 6);
  pos.forEach(([x, z, r, ry], k) => {
    imE.setMatrixAt(k, mats4(x, 0, z, ry)); aE[k] = r; const sz = ry ? -1 : 1;
    NIVELES.forEach((y, n) => { const h = HUECO[n] - 0.02; imL.setMatrixAt(k * 6 + n, mats4(x, y + h / 2 + 0.02, z + 0.17 * sz, ry, [1, h, 1])); aL[k * 6 + n] = r; });
  });
  imE.geometry = imE.geometry.clone(); imE.geometry.setAttribute('aRet', new THREE.InstancedBufferAttribute(aE, 1));
  imL.geometry = imL.geometry.clone(); imL.geometry.setAttribute('aRet', new THREE.InstancedBufferAttribute(aL, 1));
  imE.customDepthMaterial = dE; imL.customDepthMaterial = dL;
  for (const im of [imE, imL]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; MAR.add(im); }
  const sueloMar = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(90, 0.1, 90), 1.4), R.pbr('worn_planks', { rep: [1, 1], color: 0x8a7660 })); sueloMar.position.y = -0.052; sueloMar.receiveShadow = true; MAR.add(sueloMar);
  S.scene.add(G);
  return { G, env, techo, haz, matHaz, mapa, libroE, mesa, chico, abierto, LB, MV, MAR, uSub, AX, AZ, AH, ventana: V((VX0 + VX1) / 2, (VY0 + VY1) / 2, AZ / 2), estM };
}

// el libro que se abre: media mitad (tapa + medio bloque de páginas) gira por el lomo; en la página derecha se levantan las piezas de
// papel (la torre, las aspas que giran, el cable y la bombilla que se enciende)
function libroAbre() {
  const G = new THREE.Group(), Wb = 0.2, Hb = 0.27, T = 0.03, tc = 0.0035;
  const canto = new THREE.MeshStandardMaterial({ color: 0xe9e0c9, roughness: 0.95 }), tela = new THREE.MeshStandardMaterial({ color: 0x25466b, roughness: 0.85 });
  const tapaTex = new THREE.MeshStandardMaterial({ map: texTapa(), roughness: 0.85 });
  const pagD = new THREE.MeshStandardMaterial({ map: texPaginaDer(), roughness: 0.92 }), pagI = new THREE.MeshStandardMaterial({ map: texPaginaIzq(), roughness: 0.92 });
  const box = (w, h, d, m, x, y, z, p) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; p.add(me); return me; };
  // mitad de abajo (fija): contratapa + páginas (arriba, la página derecha)
  box(Wb, tc, Hb, tela, 0, tc / 2, 0, G);
  box(Wb - 0.008, T / 2 - tc, Hb - 0.01, [canto, canto, pagD, canto, canto, canto], 0.002, tc + (T / 2 - tc) / 2, 0, G);
  // mitad de arriba (gira por el lomo, x = −Wb/2, y = T/2): páginas (abajo, la página izquierda) + tapa
  const tapa = new THREE.Group(); tapa.position.set(-Wb / 2, T / 2, 0); G.add(tapa);
  box(Wb - 0.008, T / 2 - tc, Hb - 0.01, [canto, canto, canto, pagI, canto, canto], Wb / 2 + 0.002, (T / 2 - tc) / 2, 0, tapa);
  box(Wb, tc, Hb, [tela, tela, tapaTex, tela, tela, tela], Wb / 2, T / 2 - tc / 2, 0, tapa);
  box(0.012, T, Hb, tela, -Wb / 2 - 0.004, T / 2, 0, G);         // lomo
  // piezas de papel (cartulina recortada) en la página derecha
  const y0 = T / 2 + 0.0005;
  const carta = (w, h, pinta) => { const t = lienzo(512, Math.round(512 * h / w), pinta); return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }); };
  // la torre (trapecio con celosía dibujada)
  const torreM = carta(0.08, 0.15, (g, w, h) => {
    g.fillStyle = '#f2ead6'; g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.42, h * 0.08); g.lineTo(w * 0.58, h * 0.08); g.lineTo(w * 0.9, h); g.closePath(); g.fill();
    g.strokeStyle = '#2b2620'; g.lineWidth = 9; g.stroke(); g.lineWidth = 6;
    for (let k = 1; k < 6; k++) { const y = h * (0.08 + 0.92 * k / 6), a = lerp(0.42, 0.1, k / 6) * w, b = lerp(0.58, 0.9, k / 6) * w; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); const y2 = h * (0.08 + 0.92 * (k - 1) / 6); g.beginPath(); g.moveTo(a, y); g.lineTo(lerp(0.58, 0.9, (k - 1) / 6) * w, y2); g.stroke(); }
  });
  const piv = new THREE.Group(); piv.position.set(-0.035, y0, -0.035); G.add(piv);
  const torreC = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.15), torreM); torreC.position.y = 0.075; torreC.castShadow = true; piv.add(torreC);
  const aspasM = carta(0.1, 0.1, (g, w, h) => {
    g.translate(w / 2, h / 2); g.fillStyle = '#f2ead6'; g.strokeStyle = '#2b2620'; g.lineWidth = 8;
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(-14, -20); g.quadraticCurveTo(60, -150, 20, -245); g.lineTo(-30, -240); g.quadraticCurveTo(-28, -120, -14, -20); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill(); g.stroke();
  });
  const aspasC = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), aspasM); aspasC.position.set(0, 0.148, 0.004); aspasC.castShadow = true; piv.add(aspasC);
  const bombM = carta(0.05, 0.075, (g, w, h) => {
    g.fillStyle = '#fff3c4'; g.strokeStyle = '#2b2620'; g.lineWidth = 9;
    g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.36, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(w * 0.64, h * 0.75); g.lineTo(w * 0.36, h * 0.75); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#b9b2a0'; g.fillRect(w * 0.34, h * 0.75, w * 0.32, h * 0.2); g.strokeRect(w * 0.34, h * 0.75, w * 0.32, h * 0.2);
    g.strokeStyle = '#8a5a20'; g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.42, h * 0.74); g.lineTo(w * 0.45, h * 0.42); g.lineTo(w * 0.5, h * 0.36); g.lineTo(w * 0.55, h * 0.42); g.lineTo(w * 0.58, h * 0.74); g.stroke();
  });
  const pivB = new THREE.Group(); pivB.position.set(0.055, y0, 0.06); G.add(pivB);
  const bombC = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.075), bombM); bombC.position.y = 0.0375; bombC.castShadow = true; pivB.add(bombC);
  const luzB = new THREE.PointLight(0xffc070, 0, 0.9, 2); luzB.position.set(0, 0.03, 0.02); pivB.add(luzB);
  // el cable dibujado sobre la página, que se enciende de la torre a la bombilla
  const curva = new THREE.CatmullRomCurve3([V(-0.035, y0 + 0.001, -0.033), V(-0.01, y0 + 0.001, 0.0), V(0.03, y0 + 0.001, 0.035), V(0.055, y0 + 0.001, 0.058)]);
  const matCable = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uK; varying vec2 vUv; void main(){ float on = smoothstep(uK, uK - 0.08, vUv.x); vec3 c = mix(vec3(0.05, 0.045, 0.04), vec3(6.0, 3.6, 1.2), on); gl_FragColor = vec4(c, 1.0); }' });
  const cableP = new THREE.Mesh(new THREE.TubeGeometry(curva, 60, 0.0012, 6, false), matCable); G.add(cableP);
  return { G, tapa, piv, pivB, aspasC, torreC, bombC, bombM, torreM, aspasM, luzB, matCable, cableP, Wb, Hb, T };
}

// el móvil: cristal negro, marco de aluminio, pantalla encendida (sin marca)
function movil() {
  const G = new THREE.Group();
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(0.074, 0.0082, 0.154, 4, 0.0035), new THREE.MeshStandardMaterial({ color: 0x8d9096, metalness: 1, roughness: 0.32 }));
  cuerpo.position.y = 0.0041; cuerpo.castShadow = cuerpo.receiveShadow = true; G.add(cuerpo);
  const cristal = new THREE.Mesh(new RoundedBoxGeometry(0.0715, 0.0012, 0.1515, 3, 0.0005), new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }));
  cristal.position.y = 0.0083; G.add(cristal);
  const tp = texPantalla(), pant = new THREE.Mesh(new THREE.PlaneGeometry(0.0665, 0.1455), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tp, emissiveIntensity: 0, roughness: 0.1 }));
  pant.rotation.x = -Math.PI / 2; pant.position.y = 0.0090; G.add(pant);
  return { G, pant };
}

// ------------------------------------------------------------------ EL ESCENARIO (2007): sala a oscuras, un foco, el público, la frase
async function escenario(S, chicoDe) {
  const G = new THREE.Group(); G.name = 'escenario'; G.position.copy(ESC);
  const negro = new THREE.MeshStandardMaterial({ color: 0x040404, roughness: 1, side: THREE.BackSide });
  const sala = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 40), negro); sala.position.y = 8; sala.castShadow = true; G.add(sala);
  const tabla = R.pbr('worn_planks', { rep: [1, 1], color: 0x4a3a2c });
  const esc = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(14, 1.0, 8), 1.2), tabla); esc.position.set(0, 0.5, -1); esc.receiveShadow = esc.castShadow = true; G.add(esc);
  const sueloS = new THREE.Mesh(new THREE.BoxGeometry(40, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 1 })); sueloS.position.y = -0.05; G.add(sueloS);
  // público: siluetas (cabeza y hombros) en gradas, mirando al escenario
  const sil = mergeGeometries([new THREE.SphereGeometry(0.1, 12, 10).scale(1, 1.15, 1).translate(0, 0.42, 0), new THREE.CapsuleGeometry(0.17, 0.25, 4, 10).scale(1.25, 1, 0.7).translate(0, 0.0, 0)]);
  const pub = [];
  for (let f = 0; f < 11; f++) for (let c = 0; c < 22; c++) { const x = -10.5 + c * 1.0 + (f % 2) * 0.5 + (rnd(f * 31 + c) - 0.5) * 0.25, z = 4.5 + f * 1.05; pub.push(mats4(x, 1.0 + f * 0.28, z, Math.PI + (rnd(c * 7 + f) - 0.5) * 0.3, [0.9 + rnd(c + f * 9) * 0.2, 0.9 + rnd(c * 3 + f) * 0.2, 1])); }
  const imP = new THREE.InstancedMesh(sil, new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.85 }), pub.length); pub.forEach((m, i) => imP.setMatrixAt(i, m)); imP.computeBoundingSphere(); G.add(imP);
  // el foco (sin sombra: barato) y el haz en el aire
  const foco = new THREE.SpotLight(0xfff0dc, 0, 30, 0.2, 0.55, 1.6); foco.position.set(0, 9.5, 3.2); foco.target.position.set(0, 1.0, 0); G.add(foco, foco.target);
  const relleno = new THREE.SpotLight(0x9fb4ff, 0, 40, 0.9, 1.0, 1.0); relleno.position.set(0, 7, 14); relleno.target.position.set(0, 1, 0); G.add(relleno, relleno.target);
  const ejeF = foco.target.position.clone().sub(foco.position), LF = ejeF.length();
  const cono = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(0.2) * LF * 1.05, LF, 48, 1, true), new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = uv.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uOp; varying float vY; varying vec3 vN, vV; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * uOp * f * (0.35 + 0.65 * vY), 1.0); }' }));
  cono.position.copy(foco.position).addScaledVector(ejeF, 0.5); cono.quaternion.setFromUnitVectors(V(0, -1, 0), ejeF.clone().normalize()); cono.frustumCulled = false; G.add(cono);
  // él, cinco años después (más alto), de espaldas a la cámara, mirando al público
  let el = null;
  try { el = chicoDe({ arriba: 0x2a2c30, abajo: 0x24262a }); el.posar('depie', { peso: 0.03 }); el.G.position.set(0, 1.0, 0); el.G.rotation.y = 0; G.add(el.G); } catch (e) { console.error('ERROR escenario persona', e); }
  // el año y la frase en 3D (sus palabras de entonces, en su inglés)
  const font = await new FontLoader().loadAsync(new URL('./node_modules/three/examples/fonts/helvetiker_bold.typeface.json', import.meta.url).href);
  const texto = (s, tam, prof) => { const g = new TextGeometry(s, { font, size: tam, depth: prof, curveSegments: 8, bevelEnabled: true, bevelThickness: prof * 0.25, bevelSize: tam * 0.02, bevelSegments: 3 }); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2); return g; };
  const matT = () => new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.35, metalness: 0.0, emissive: 0xfff4e6, emissiveIntensity: 0.0, transparent: true, opacity: 0 });
  // (cada texto, a un ancho fijo en metros: cabe entero en el encuadre de su plano)
  const aAncho = (m, w) => { const b = m.geometry.boundingBox; m.scale.setScalar(w / (b.max.x - b.min.x)); return m; };
  const ano = aAncho(new THREE.Mesh(texto('2007', 0.8, 0.2), matT()), 1.05); ano.position.set(0, 3.0, -1.6); ano.rotation.y = Math.PI; G.add(ano);
  const f1 = aAncho(new THREE.Mesh(texto('I TRY...', 0.42, 0.16), matT()), 1.2); f1.position.set(0, 3.55, 0.8); f1.rotation.y = Math.PI; G.add(f1);
  const f2 = aAncho(new THREE.Mesh(texto('AND I MADE IT.', 0.42, 0.2), matT()), 1.5); f2.position.set(0, 3.2, 0.8); f2.rotation.y = Math.PI; G.add(f2);
  for (const m of [ano, f1, f2]) { m.castShadow = false; m.renderOrder = 2; }
  S.scene.add(G);
  return { G, foco, relleno, cono, el, ano, f1, f2, imP };
}

// ------------------------------------------------------------------ FUERA: lo que le falta (frase 2) y piezas del montaje (frase 5)
async function campo(S, MU) {
  const G = new THREE.Group(); G.name = 'campo'; MU.G.add(G);
  const c = W.campo, ds = MU.ENV.dir.clone(); ds.y = 0; ds.normalize();
  const mira = Math.atan2(ds.x, ds.z);               // las cosas, de cara a la cámara que mira hacia el resplandor
  const madera = R.pbr('worn_planks', { rep: [1, 1] });
  // tierra agrietada bajo el maíz
  const grieta = new THREE.Mesh(R.uvMundo(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), 2.2), R.pbr('mud_cracked_dry_03', { rep: [1, 1], normal: 1.4, color: 0xc9a27a }));
  grieta.position.set(c.x + 6, 0.012, c.z + 5); grieta.receiveShadow = true; G.add(grieta);
  // el pupitre de la escuela, vacío, con un cuaderno cerrado
  const pup = new THREE.Group(); pup.position.copy(c); pup.rotation.y = mira + Math.PI; G.add(pup);
  const cj = (w, h, d, m, x, y, z, rx = 0) => { const me = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(w, h, d), 1.2), m); me.position.set(x, y, z); me.rotation.x = rx; me.castShadow = me.receiveShadow = true; pup.add(me); return me; };
  cj(1.0, 0.035, 0.42, madera, 0, 0.74, 0, -0.12); cj(1.0, 0.035, 0.26, madera, 0, 0.44, 0.52);
  const fe = oxido(0x2b3a33, [2, 2]);
  for (const sx of [-0.44, 0.44]) { cj(0.03, 0.74, 0.03, fe, sx, 0.37, -0.15); cj(0.03, 0.74, 0.03, fe, sx, 0.37, 0.15); cj(0.03, 0.03, 0.95, fe, sx, 0.08, 0.25); cj(0.03, 0.44, 0.03, fe, sx, 0.22, 0.6); }
  const cuaderno = cj(0.17, 0.008, 0.23, new THREE.MeshStandardMaterial({ color: 0x3a5a7a, roughness: 0.8 }), 0.12, 0.765, 0.02, -0.12); cuaderno.rotation.y = 0.2;
  // la lata vacía con la tapa abierta, sobre un taburete
  const lata = new THREE.Group(); lata.position.set(c.x + 2.6, 0, c.z - 1.2); lata.rotation.y = mira; G.add(lata);
  const tab = await R.objeto('wooden_stool_01'); lata.add(tab);
  const ox = oxido(0x9a9a92, [1, 1], { oxido: 0.5 }); ox.side = THREE.DoubleSide;
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.11, 32, 1, true), ox); cuerpo.position.y = 0.437 + 0.055; lata.add(cuerpo);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(0.075, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.7, metalness: 0.4 })); fondo.position.y = 0.44; lata.add(fondo);
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.012, 32), ox); tapa.position.set(0.3, 0.006, 0.16); tapa.rotation.set(0, 0.4, 0); lata.add(tapa);   // la tapa, caída en el suelo
  for (const m of [cuerpo, tapa]) m.castShadow = m.receiveShadow = true;
  // el maíz seco: tallos con hojas caídas (instanciados)
  const tallo = [];
  { const L = []; L.push(new THREE.CylinderGeometry(0.008, 0.016, 1.9, 6).translate(0, 0.95, 0));
    for (let k = 0; k < 6; k++) {
      const y = 0.35 + k * 0.26, a = k * 2.1, l = 0.55 - k * 0.04, pts = [];
      for (let i = 0; i <= 8; i++) { const s = i / 8; pts.push(V(Math.cos(a) * s * l, y + Math.sin(s * 2.4) * 0.16 - s * s * 0.5, Math.sin(a) * s * l)); }
      const curva = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curva, 10, 0.012, 3, false); g.scale(1, 1, 1); L.push(g);
    }
    tallo.push(mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g))); }
  const mt = [];
  for (let i = 0; i < 170; i++) { const x = c.x + 2 + rnd(i * 1.3) * 10, z = c.z + 1 + rnd(i * 2.9) * 10; mt.push(mats4(x, 0, z, rnd(i * 4.1) * 6.28, [1, 0.75 + rnd(i * 5.1) * 0.45, 1], (rnd(i * 6.1) - 0.5) * 0.25, (rnd(i * 7.3) - 0.5) * 0.25)); }
  const maiz = new THREE.InstancedMesh(tallo[0], new THREE.MeshStandardMaterial({ color: 0x9c7d52, roughness: 0.95, side: THREE.DoubleSide }), mt.length);
  mt.forEach((m, i) => maiz.setMatrixAt(i, m)); maiz.castShadow = true; maiz.receiveShadow = true; maiz.computeBoundingSphere(); G.add(maiz);
  // FRASE 5: el tubo de plástico (dos mitades que se separan) y el ventilador de tractor en el suelo con sus aspas que vuelan
  // (cada pieza en su sitio libre: lejos del montón de chatarra y de donde caen los troncos de la torre)
  const tubo = new THREE.Group(); tubo.position.set(W.tubo.x, 0.058, W.tubo.z); tubo.rotation.y = 0.35; MU.G.add(tubo);
  const mitades = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 40, 1, true, k * Math.PI, Math.PI).rotateZ(Math.PI / 2), MM.pvc); m.castShadow = m.receiveShadow = true; tubo.add(m); return m; });
  const M2 = buildMolino(S), rotor2 = M2.rotor; rotor2.parent.remove(rotor2);
  const taller = new THREE.Group(); taller.position.copy(W.taller); MU.G.add(taller);
  rotor2.position.set(0, 0.16, 0); rotor2.rotation.set(-Math.PI / 2, 0, 0.3); taller.add(rotor2);
  { const calzo = new THREE.Mesh(R.uvMundo(new THREE.BoxGeometry(0.3, 0.148, 0.3), 1.0), madera); calzo.position.y = 0.074; calzo.castShadow = calzo.receiveShadow = true; taller.add(calzo); }   // un taco de madera: las aspas no tocan el suelo
  const aspas2 = []; rotor2.traverse(o => { if (o.isMesh && o.material === MM.pvc) aspas2.push({ m: o, p0: o.position.clone(), r0: o.rotation.clone() }); });
  return { G, pup, lata, maiz, grieta, tubo, mitades, taller, rotor2, aspas2 };
}

// la familia dentro de la casa, mirando la bombilla (de espaldas a la cámara que está al fondo)
function familia(MU, persona) {
  const C = MU.C, L = [];
  const pon = (o, x, z, ry, s, cab) => { try { const p = persona(o); p.posar('depie'); p.G.scale.setScalar(s); p.G.position.set(x, 0, z); p.G.rotation.y = ry; p.girar('head', cab, 0, 0); p.girar('neck01', cab * 0.4, 0, 0); C.add(p.G); L.push(p); } catch (e) { console.error('ERROR familia', e); } };
  // (alrededor de la bombilla, que cuelga en x 0.55, z 0.45, y dentro del encuadre de la cámara del fondo de la casa)
  pon({ cuerpo: 'mujer', seed: 11, arriba: 0x7a3b2e, abajo: 0x2f3f5f }, 0.22, 0.5, 0.4, 0.95, -0.55);
  pon({ cuerpo: 'hombre', seed: 13, arriba: 0x5b6a3a, abajo: 0x3a3a3a }, 0.92, 0.6, -0.6, 0.72, -0.65);
  pon({ cuerpo: 'mujer', seed: 17, arriba: 0x9a7a2a, abajo: 0x4a2f3a }, 0.58, 0.2, 0.0, 0.62, -0.7);
  L.forEach(p => { p.G.visible = false; });
  return L;
}

// ------------------------------------------------------------------ montaje
export async function buildInteriores(S, MU) {
  await fuenteLibro();
  try { await R.cargarCuerpos(['hombre', 'mujer']); } catch (e) { console.error('ERROR cuerpos', e); }
  const persona = (o = {}) => R.curioso({ cuerpo: 'hombre', seed: 4, piel: 0x4a3326, pelo: 0x0c0b0a, arriba: 0x7a6a52, abajo: 0x3c4148, zapatos: 0x2a2622, manga: 'corta', abrigo: false, movil: false, ...o, ...(o.cuerpo ? { piel: o.piel ?? 0x43301f + Math.floor(rnd(o.seed || 1) * 4) * 0x020100 } : {}) });
  const BI = await biblioteca(S, MU, persona);
  const ES = await escenario(S, o => persona({ ...o }));
  const CA = await campo(S, MU);
  const FA = familia(MU, persona);
  return { BI, ES, CA, FA };
}
