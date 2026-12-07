// «El ascensor de Otis» · FÁBRICA: Yonkers, 1852, la fábrica de camas (pieza fabrica.js). Sin cortes: «fabrica» y «cae» son UN solo
// recorrido de cámara (RUTA, más abajo; «cae» sigue en T = 4,51 + tl con la misma posición, mirada, fov y velocidad):
//   «fabrica» (4,51 s, RELLENO, «…en una fábrica de camas, Elisha Otis tenía que subir máquinas colgadas de una cuerda»): empieza tapada
//     por un pie derecho oscuro que sale por el borde izquierdo (la cámara va a la derecha, como al final de «rebobina»); la nave a
//     contraluz con los cabeceros de hierro apilados y camas montadas («camas»); gira hacia el hueco: Otis en mangas de camisa, de espaldas
//     a ≈ 3 m, mira arriba la plataforma colgada («• ELISHA OTIS»); sube por el hueco por delante de la plataforma y de la máquina
//     («subir máquinas colgadas»), pasa el suelo de arriba y llega, frenando, a la cuerda tensa muy de cerca («cuerda»).
//   «cae» (2,60 s, CLAVE corta, «Y si la cuerda se rompía, todo caía»): muy cerca, los tres cabos se rompen uno a uno (0,44–0,92) y la
//     cuerda se parte en «rompía»; la cámara se inclina hacia abajo y baja por el hueco detrás de la plataforma, que cae con la gravedad de
//     verdad y se estrella en «caía» (tablas que se parten, astillas, la máquina rebota, polvo); sigue avanzando hacia el golpe y en los
//     últimos ≈ 0,3 s el polvo claro llena el cuadro (→ estudio blanco del freno, que empieza en ese polvo).
// Todo cuelga de o.dur y de las marcas o.m. La cuerda (tuboCuerda, materialCuerda, fibras) es la de freno.js y las personas (cargarGente,
// otis, obrero) las de gente.js: se importan con import() dinámico y, mientras no existan, hay provisionales con la misma forma.
//
// Medidas en metros. Ejes: y arriba; la nave va de x = −8 a 8 (muros de 45 cm) y de z = −20 (fondo) a z = 6 (delante). Planta baja en
// y = 0, planta de arriba en y = 4,5. El hueco del montacargas, en el centro (x = ±1,2; z de −9,2 a −6,2), entre las vigas de z = −10 y −6;
// la polea cuelga arriba (y = 7,55) y la cuerda baja por detrás hasta el torno de manivela de la planta de arriba (z = −12,6). El sol entra
// por las ventanas de la izquierda (x = −8).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { torno, ruido, normalMap, texDe, blur, cl, sm, eo, eio, lerp, rnd } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

// ------------------------------------------------------------------ medidas
const XW = 8, ZB = -20, ZF = 6, TW = 0.45;              // caras de dentro de los muros y grueso
const Y1 = 4.5;                                          // suelo de la planta de arriba
const YPO = 3.70, YV = 3.88, YJ = 4.23, YT = 4.45;       // planta baja: cabeza de los pies derechos, bajo de las vigas, de las viguetas y de las tablas
const Y2 = 8.30, Y2J = 8.60, Y2T = 8.82;                 // planta de arriba: bajo de los tirantes, de las viguetas y de las tablas del techo
const POSTX = [-2.7, 2.7], BAYZ = [-18, -14, -10, -6, -2, 2], VENZ = [-16, -12, -8, -4, 0, 4];
// hueco del montacargas (la plataforma, en x = 0, z = −8; por delante queda un paso de 0,9 m hasta la viga de z = −6: por ahí sube la cámara)
const HUE = { x0: -1.2, x1: 1.2, z0: -9.2, z1: -6.2 }, HZ = -8;
const GX = 1.09;                                         // guías lisas de madera (x = ±1,09; 12 × 12 cm)
const PL = { a: 0.9, base: 0.245, alto: 2.25 };          // plataforma: medio lado del tablero; altura del tablero apoyada; altura del travesaño
const POL = { y: 7.55, z: -8.314, r: 0.30, rr: 0.314 };  // polea de arriba (eje en x); rr: radio del centro de la cuerda en la garganta → baja por z = −8
// torno de manivela: tambor (y, z, r), eje de las manivelas (yc, zc), radio de manivela rc, rueda grande rg y piñón rp (rg + rp = distancia de ejes)
const TOR = { y: Y1 + 0.75, z: -12.6, r: 0.2, yc: Y1 + 1.0, zc: -13.02, rc: 0.22, rg: 0.40, rp: 0.0888 };
const RC = 0.018;                                        // radio de la cuerda (3,6 cm)
const GRAV = 9.81, VSUBE = 0.15;                          // la plataforma sube a 15 cm/s (dos hombres con un torno de engranajes)
const VEN = { w: 1.45, y0: 0.85, ys: 3.2, h: 0.28 }, VEN2 = { w: 1.45, y0: Y1 + 0.85, ys: Y1 + 3.0, h: 0.28 };
// marcas de «cae» (historia.js): «fabrica» las necesita para que la cuerda y la plataforma sigan sin saltos en el corte
const CAE = { dur: 2.60, cuerda: 0.44, rompia: 0.92, todo: 1.67, caia: 1.87 };
const DUR_F = 4.51;                                       // duración de «fabrica»: «cae» sigue el mismo recorrido de cámara en T = 4,51 + tl
const T_IMP = CAE.caia - 0.05 - CAE.rompia;                                          // de la rotura al golpe (s)
const YSNAP = PL.base + 0.5 * GRAV * T_IMP * T_IMP - VSUBE * T_IMP;                   // altura del tablero cuando se parte la cuerda

// ------------------------------------------------------------------ utilidades
function limpia(g) {        // no indexada, solo position/normal/uv (para fusionar piezas distintas)
  let n = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  if (!n.attributes.normal) n.computeVertexNormals();
  if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  n.clearGroups(); n.morphAttributes = {};
  return n;
}
const fusiona = L => mergeGeometries(L.map(limpia), false);
function pon(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) {
  const c = g.clone(); c.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s || V(1, 1, 1))); return c;
}
const caja = (sx, sy, sz, r = 0) => r > 0 ? new RoundedBoxGeometry(sx, sy, sz, 2, r) : new THREE.BoxGeometry(sx, sy, sz);
// UV en metros con la veta a lo largo del eje 'x' | 'y' | 'z' (madera: la textura tiene la veta en v); o = desfase
function uvVeta(g, m, eje, o = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, a = { x: 0, y: 1, z: 2 }[eje];
  for (let i = 0; i < p.count; i++) {
    const P = [p.getX(i), p.getY(i), p.getZ(i)], N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const dom = N[0] >= N[1] && N[0] >= N[2] ? 0 : N[1] >= N[2] ? 1 : 2;
    let al, ac;
    if (dom === a) { al = P[(a + 1) % 3] * 0.3; ac = P[(a + 2) % 3]; }
    else { al = P[a]; ac = P[[0, 1, 2].find(k => k !== a && k !== dom)]; }
    uv.setXY(i, ac / m + o, al / m + o * 1.7);
  }
  uv.needsUpdate = true; return g;
}
// UV planas (x, z) en metros, girables (para suelos y techos con las tablas en una dirección)
function uvSuelo(g, m, girar = false, o = [0, 0]) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / m + o[0], b = p.getZ(i) / m + o[1]; uv[i * 2] = girar ? b : a; uv[i * 2 + 1] = girar ? a : b; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const sombras = (o, cast = true, rec = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = rec; } }); return o; };
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// cámara: siempre posición, mirada, fov y near/far
function camara(S, p, t, fov, near = 0.02, far = 120) {
  const c = S.cam; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(t);
  if (c.fov !== fov || c.near !== near || c.far !== far) { c.fov = fov; c.near = near; c.far = far; c.updateProjectionMatrix(); }
  c.updateMatrixWorld(true);
}
// punto del mundo que se ve en (sx, sy) de la pantalla (−1…1) a d metros, y ancho de la pantalla a esa distancia
function enPantalla(cam, sx, sy, d) { const t = Math.tan(cam.fov * PI / 360); return V(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld); }
const anchoPant = (cam, f, d) => f * 2 * Math.tan(cam.fov * PI / 360) * cam.aspect * d;

// ------------------------------------------------------------------ texturas propias
// cristal de las ventanas: paños de vidrio viejo, cada uno con su tono (algo verdoso, algún paño más oscuro), más claro arriba
function texVidrio() {
  return canvasTex(256, 512, (g, w, h) => {
    const nc = 4, nf = 8;
    for (let f = 0; f < nf; f++) for (let c = 0; c < nc; c++) {
      const k = 0.9 + rnd(f * 7.1 + c * 3.3) * 0.1 - (rnd(f * 2.7 + c * 9.1) < 0.12 ? 0.16 : 0), up = 1 - f / nf;
      const r = Math.round(255 * k * (0.96 + 0.04 * up)), gg = Math.round(255 * k * (0.985 + 0.015 * up)), b = Math.round(255 * k);
      g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(c * w / nc, f * h / nf, w / nc + 1, h / nf + 1);
    }
    // vetas y suciedad en el cristal
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd(i) < 0.5 ? '120,118,100' : '255,255,250'},${0.03 + rnd(i * 3.1) * 0.05})`; g.fillRect(rnd(i * 1.7) * w, rnd(i * 2.3) * h, 1 + rnd(i * 5.1) * 3, 4 + rnd(i * 7.7) * 30); }
    const gr = g.createLinearGradient(0, h, 0, h * 0.55); gr.addColorStop(0, 'rgba(70,74,62,0.45)'); gr.addColorStop(1, 'rgba(70,74,62,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
// serrín y polvo en el suelo (manchas claras con borde irregular; alfa)
function texSerrin(sem = 1) {
  const N = 512, h = ruido(N, N, 90, 5, sem), h2 = ruido(N, N, 14, 3, sem + 7);
  return canvasTex(N, N, (g, w, hh) => {
    const im = g.createImageData(w, hh);
    // (borde irregular que se desvanece mucho antes del cuadrado: desde arriba no se ve la mancha cuadrada)
    for (let i = 0; i < w * hh; i++) {
      const dx = (i % w) / (w / 2) - 1, dy = Math.floor(i / w) / (hh / 2) - 1, rr = Math.hypot(dx, dy) * (0.78 + 0.4 * h2[i]), f = cl((0.95 - rr) / 0.5);
      const a = cl((h[i] - 0.5) * 3.0) * (0.5 + 0.5 * h2[i]) * f * f * (3 - 2 * f), k = 0.92 + 0.08 * h2[i];
      im.data[i * 4] = 214 * k; im.data[i * 4 + 1] = 190 * k; im.data[i * 4 + 2] = 150 * k; im.data[i * 4 + 3] = a * 255;
    }
    g.putImageData(im, 0, 0);
  });
}
// correa de cuero: marrón con vetas a lo largo y, cada 2 m (v = 0…1), el empalme cosido con tiento claro (así se ve que corre)
function texCorrea() {
  return canvasTex(64, 512, (g, w, h) => {
    g.fillStyle = '#4a3324'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rnd(i) < 0.5 ? '30,20,12' : '120,90,64'},${0.1 + rnd(i * 2.1) * 0.15})`; g.fillRect(rnd(i * 3.3) * w, rnd(i * 1.7) * h, 1 + rnd(i * 4.1) * 2, 20 + rnd(i * 5.3) * 120); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    const y0 = h * 0.42; g.fillStyle = '#3a271b'; g.fillRect(0, y0 - 6, w, 34);
    g.strokeStyle = '#c9b48e'; g.lineWidth = 3; g.beginPath();
    for (let k = 0; k < 7; k++) { const x = 6 + k * 9; g.moveTo(x, y0); g.lineTo(x + 4, y0 + 22); }
    g.stroke();
  });
}
// nube de polvo (sprite): bolas suaves con ruido, borde difuso
function texPolvo(sem = 1) {
  const N = 256, h = ruido(N, N, 40, 5, sem);
  return canvasTex(N, N, (g, w, hh) => {
    const im = g.createImageData(w, hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) / (w / 2), dy = (y - hh / 2) / (hh / 2), r = Math.hypot(dx, dy);
      const a = cl(1 - r) ** 1.6 * cl(0.35 + h[y * w + x] * 1.1) * 255, i = (y * w + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a;
    }
    g.putImageData(im, 0, 0);
  });
}

// ------------------------------------------------------------------ materiales
let M = null;
function materiales(S) {
  const R = S.R;
  M = {};
  M.ladrillo = R.pbr('ladrillo_fabrica', { rough: 1, color: 0xc7b3a2, normal: 1.1 });
  M.arco = R.pbr('ladrillo_fabrica', { rough: 1, color: 0x9c7f6c, normal: 1.1 });
  M.viga = R.pbr('viga', { rough: 1, color: 0xc2a383, normal: 1.0 });            // madera basta de pino, vieja (pies derechos, guías)
  // lo que mira hacia abajo (vigas, viguetas, techo) recibe del HDRI la luz del suelo como si nada lo tapara: menos entorno
  M.vigaT = R.pbr('viga', { rough: 1, color: 0xb89a7c, normal: 1.0 }); M.vigaT.envMapIntensity = 0.45;
  // pies derechos del lado de las máquinas: ennegrecidos de grasa y hollín (el primero tapa el cuadro al empezar); poco reflejo rasante
  M.vigaO = R.pbr('viga', { rough: 1, color: 0x7a624d, normal: 1.0 });
  M.suelo = R.pbr('suelo_fabrica', { rough: 1, color: 0xd9c9b4, normal: 1.0 });
  M.techo = R.pbr('madera', { rough: 1, color: 0x9c8670 }); M.techo.envMapIntensity = 0.3;
  M.marco = new THREE.MeshStandardMaterial({ color: 0xcdc6b4, roughness: 0.75 });  // ventanas pintadas de blanco roto
  M.hierro = R.pbr('hierro_forjado', { sinColor: true, color: 0x2c312d, metal: 0.55, rough: 0.9, normal: 0.6 });   // hierro fundido pintado
  M.hierroN = R.pbr('hierro_forjado', { sinColor: true, color: 0x232322, metal: 0.6, rough: 0.8, normal: 0.5 });
  M.acero = new THREE.MeshStandardMaterial({ color: 0xa4a6a8, metalness: 1, roughness: 0.3 });
  M.aceroM = R.pbr('hierro_forjado', { sinColor: true, color: 0x8a8b87, metal: 1, rough: 0.5, normal: 0.3 });     // hierro torneado (gastado)
  M.hierroT = R.pbr('hierro_forjado', { sinColor: true, color: 0x55574f, metal: 0.8, rough: 0.55, normal: 0.4 });   // fundición torneada (conos, platos)
  M.cama = R.pbr('hierro_forjado', { sinColor: true, color: 0x151515, metal: 0.0, rough: 0.42, normal: 0.3 });   // hierro con laca negra (japanned)
  M.laton = new THREE.MeshStandardMaterial({ color: 0x7e6d50, metalness: 0.9, roughness: 0.5 });     // latón viejo, sin brillo de joya
  M.cuero = R.pbr('cuero', { color: 0x8a6446, rough: 0.8 });
  M.tabla = R.pbr('madera', { rough: 1, color: 0xc4ad92 });                       // cajas y bancos
  M.tablaP = R.pbr('tablas_grises', { rough: 1, color: 0xd0bba2, normal: 1.0 });   // tablero de la plataforma
  M.correa = new THREE.MeshStandardMaterial({ map: texCorrea(), roughness: 0.62, metalness: 0 });   // correas de cuero (la textura corre)
  M.astilla = new THREE.MeshStandardMaterial({ color: 0xcfb790, roughness: 0.85 });  // madera recién partida: clara, sin la veta oscura de la textura
  M.vidrio = new THREE.MeshBasicMaterial({ map: texVidrio(), toneMapped: true, side: THREE.DoubleSide });
  M.vidrio.color.setRGB(2.4, 2.35, 2.2);
  M.vidrioSombra = new THREE.MeshBasicMaterial({ map: M.vidrio.map, toneMapped: true, side: THREE.DoubleSide }); M.vidrioSombra.color.setRGB(1.55, 1.58, 1.6);
  M.serrin = new THREE.MeshStandardMaterial({ map: texSerrin(3), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return M;
}

// ------------------------------------------------------------------ LA NAVE
// contorno de una ventana de arco rebajado (u a lo largo del muro, v = altura)
function contornoVentana(cu, y0, w, ys, h, n = 18) {
  const R = (w * w / 4 + h * h) / (2 * h), yc = ys + h - R, a0 = Math.asin(w / 2 / R);
  const P = [new THREE.Vector2(cu - w / 2, y0), new THREE.Vector2(cu + w / 2, y0), new THREE.Vector2(cu + w / 2, ys)];
  for (let i = 1; i < n; i++) { const a = a0 - 2 * a0 * i / n; P.push(new THREE.Vector2(cu + R * Math.sin(a), yc + R * Math.cos(a))); }
  P.push(new THREE.Vector2(cu - w / 2, ys));
  return { P, R, yc, a0 };
}
// marco, travesaños y cristal de una ventana (coordenadas del muro: u, v, profundidad desde la cara de dentro)
function piezasVentana(cu, V0, prof) {
  const { w, y0, ys, h } = V0, { R, yc, a0 } = contornoVentana(cu, y0, w, ys, h);
  const fr = [], vi = [], bw = 0.022, mw = 0.075, d = 0.05;
  const arcoY = du => yc + Math.sqrt(Math.max(0, R * R - du * du));
  // marco perimetral
  fr.push(pon(caja(mw, ys - y0, d + 0.02), cu - w / 2 + mw / 2, (y0 + ys) / 2, prof));
  fr.push(pon(caja(mw, ys - y0, d + 0.02), cu + w / 2 - mw / 2, (y0 + ys) / 2, prof));
  fr.push(pon(caja(w, 0.09, 0.16), cu, y0 + 0.03, prof - 0.04));                      // alféizar de madera
  const na = 12;
  for (let i = 0; i < na; i++) {       // el arco del marco: trocitos
    const a1 = -a0 + 2 * a0 * i / na, a2 = -a0 + 2 * a0 * (i + 1) / na, am = (a1 + a2) / 2, L = R * (a2 - a1) * 1.04;
    fr.push(pon(caja(L, mw, d + 0.02), cu + (R - mw / 2) * Math.sin(am), yc + (R - mw / 2) * Math.cos(am), prof, 0, 0, -am));
  }
  // hojas: travesaño central horizontal grueso (las dos hojas de guillotina) y barrotes
  const ym = lerp(y0, ys, 0.52);
  fr.push(pon(caja(w - 2 * mw, 0.055, d), cu, ym, prof));
  const nc = 4;
  for (let c = 1; c < nc; c++) {
    const du = -w / 2 + mw + (w - 2 * mw) * c / nc, top = arcoY(du) - mw * 0.8;
    fr.push(pon(caja(bw, top - y0 - 0.05, d * 0.8), cu + du, (y0 + 0.05 + top) / 2, prof));
  }
  for (const yy of [lerp(y0, ym, 0.34), lerp(y0, ym, 0.67), lerp(ym, ys, 0.34), lerp(ym, ys, 0.67), ys + 0.01]) fr.push(pon(caja(w - 2 * mw, bw, d * 0.8), cu, yy, prof));
  { const yy = ys + h * 0.55; const half = Math.sqrt(Math.max(0, R * R - (yy - yc) ** 2)) - mw * 0.9; if (half > 0.1) fr.push(pon(caja(half * 2, bw, d * 0.8), cu, yy, prof)); }
  // cristal (la forma del hueco)
  const { P } = contornoVentana(cu, y0, w, ys, h, 18);
  const sg = new THREE.ShapeGeometry(new THREE.Shape(P));
  const p = sg.attributes.position, uv = sg.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - (cu - w / 2)) / w, (p.getY(i) - y0) / (ys + h - y0));
  sg.translate(0, 0, prof + 0.004);
  vi.push(sg);
  return { fr, vi };
}
// arco de ladrillos a sardinel sobre la ventana (por dentro), un poco saliente
function arcoLadrillo(cu, V0) {
  const { w, ys, h } = V0, { R, yc, a0 } = contornoVentana(cu, V0.y0, w, ys, h), e = 0.23, ext = 0.04;
  const sh = new THREE.Shape(), n = 20, A0 = a0 + ext;
  for (let i = 0; i <= n; i++) { const a = A0 - 2 * A0 * i / n; const p = [cu + (R + e) * Math.sin(a), yc + (R + e) * Math.cos(a)]; i ? sh.lineTo(...p) : sh.moveTo(...p); }
  for (let i = n; i >= 0; i--) { const a = A0 - 2 * A0 * i / n; sh.lineTo(cu + R * Math.sin(a), yc + R * Math.cos(a)); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false, curveSegments: 4 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - cu, dy = p.getY(i) - yc, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy); uv.setXY(i, (r - R) / 1.05 + 0.31, a * R / 1.05); }
  g.translate(0, 0, -0.018);
  return g;
}
// un muro con sus ventanas en coordenadas propias (u, v, prof ∈ [0, TW], prof 0 = cara de dentro) y su matriz al mundo
function muro(largo, alto, ventanas, mat) {
  const s = new THREE.Shape(); s.moveTo(-TW, 0); s.lineTo(largo + TW, 0); s.lineTo(largo + TW, alto); s.lineTo(-TW, alto); s.closePath();
  const fr = [], vi = [], ar = [];
  for (const [cu, V0] of ventanas) {
    s.holes.push(new THREE.Path(contornoVentana(cu, V0.y0, V0.w, V0.ys, V0.h).P));
    const p = piezasVentana(cu, V0, 0.27); fr.push(...p.fr); vi.push(...p.vi); ar.push(arcoLadrillo(cu, V0));
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: TW, bevelEnabled: false, curveSegments: 18 });
  S_.R.uvMundo(g, 1.05);
  return { muro: g, marco: fr.length ? fusiona(fr) : null, vidrio: vi.length ? fusiona(vi) : null, arco: ar.length ? fusiona(ar) : null };
}
let S_ = null;
function naveMuros(G) {
  const vent = (zs, V0, f) => zs.map(z => [f(z), V0]);
  const alto = 9.3;
  const L = [
    // izquierda (x = −XW): u = z − ZB; la cara de dentro mira a +x. Es la del sol.
    { u: z => z - ZB, largo: ZF - ZB, m: new THREE.Matrix4().makeRotationY(-PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-XW, 0, ZB)), zs: VENZ, sol: true },
    // derecha (x = +XW): u = ZF − z
    { u: z => ZF - z, largo: ZF - ZB, m: new THREE.Matrix4().makeRotationY(PI / 2).premultiply(new THREE.Matrix4().makeTranslation(XW, 0, ZF)), zs: VENZ, sol: false },
    // fondo (z = ZB): u = XW − x (la cara de dentro mira a +z)
    { u: x => XW - x, largo: 2 * XW, m: new THREE.Matrix4().makeRotationY(PI).premultiply(new THREE.Matrix4().makeTranslation(XW, 0, ZB)), zs: [-4.6, 4.6], sol: false },
    // delante (z = ZF): u = x + XW (la cara de dentro mira a −z)
    { u: x => x + XW, largo: 2 * XW, m: new THREE.Matrix4().makeTranslation(-XW, 0, ZF), zs: [-4.6, 4.6], sol: false },
  ];
  for (const w of L) {
    const vs = [...vent(w.zs, VEN, w.u), ...vent(w.zs, VEN2, w.u)];
    const r = muro(w.largo, alto, vs);
    for (const k of ['muro', 'marco', 'vidrio', 'arco']) if (r[k]) r[k].applyMatrix4(w.m);
    const mm = new THREE.Mesh(r.muro, M.ladrillo); G.add(mm);
    if (r.marco) G.add(new THREE.Mesh(r.marco, M.marco));
    if (r.arco) G.add(new THREE.Mesh(r.arco, M.arco));
    if (r.vidrio) { const v = new THREE.Mesh(r.vidrio, w.sol ? M.vidrio : M.vidrioSombra); v.castShadow = false; v.receiveShadow = false; G.add(v); v.userData.vidrio = true; }
  }
}
function voltear(g) {
  const idx = g.index;
  if (idx) { for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); } idx.needsUpdate = true; return; }
  for (const k in g.attributes) {
    const A = g.attributes[k], n = A.itemSize;
    for (let i = 0; i < A.count; i += 3) for (let c = 0; c < n; c++) { const a = A.array[(i + 1) * n + c]; A.array[(i + 1) * n + c] = A.array[(i + 2) * n + c]; A.array[(i + 2) * n + c] = a; }
    A.needsUpdate = true;
  }
}
// suelos, techos, pies derechos, zapatas, vigas, viguetas (dos plantas) y el hueco del montacargas
function naveEstructura(G) {
  const hueco = () => { const p = new THREE.Path(); p.moveTo(HUE.x0, -HUE.z1); p.lineTo(HUE.x1, -HUE.z1); p.lineTo(HUE.x1, -HUE.z0); p.lineTo(HUE.x0, -HUE.z0); p.closePath(); return p; };
  const rect = (conHueco) => { const s = new THREE.Shape(); s.moveTo(-XW - 0.3, -ZF - 0.3); s.lineTo(XW + 0.3, -ZF - 0.3); s.lineTo(XW + 0.3, -ZB + 0.3); s.lineTo(-XW - 0.3, -ZB + 0.3); s.closePath(); if (conHueco) s.holes.push(hueco()); return s; };
  // planta baja: suelo de tablas (y = 0)
  const sb = new THREE.ShapeGeometry(rect(false)); sb.rotateX(-PI / 2); uvSuelo(sb, 2.5, true);
  const suelo0 = new THREE.Mesh(sb, M.suelo); suelo0.receiveShadow = true; G.add(suelo0);
  // planta de arriba: suelo con el hueco (cara de arriba) y el techo de la planta baja (cara de abajo)
  const s1 = new THREE.ShapeGeometry(rect(true)); s1.rotateX(-PI / 2); s1.translate(0, Y1, 0); uvSuelo(s1, 2.5, true, [0.37, 0.11]);
  const suelo1 = new THREE.Mesh(s1, M.suelo); suelo1.receiveShadow = true; suelo1.castShadow = true; G.add(suelo1);
  const t0 = new THREE.ShapeGeometry(rect(true)); t0.rotateX(-PI / 2); voltear(t0); t0.computeVertexNormals(); t0.translate(0, YT, 0); uvSuelo(t0, 3.0, false);
  const techo0 = new THREE.Mesh(t0, M.techo); techo0.receiveShadow = true; techo0.castShadow = true; G.add(techo0);
  // canto de las tablas alrededor del hueco
  const cant = [pon(caja(HUE.x1 - HUE.x0 + 0.16, Y1 - YT, 0.08), 0, (Y1 + YT) / 2, HUE.z0 - 0.04), pon(caja(HUE.x1 - HUE.x0 + 0.16, Y1 - YT, 0.08), 0, (Y1 + YT) / 2, HUE.z1 + 0.04),
    pon(caja(0.08, Y1 - YT, HUE.z1 - HUE.z0), HUE.x0 - 0.04, (Y1 + YT) / 2, (HUE.z0 + HUE.z1) / 2), pon(caja(0.08, Y1 - YT, HUE.z1 - HUE.z0), HUE.x1 + 0.04, (Y1 + YT) / 2, (HUE.z0 + HUE.z1) / 2)];
  // techo de la planta de arriba (tablas vistas desde abajo)
  const t2 = new THREE.ShapeGeometry(rect(false)); t2.rotateX(-PI / 2); voltear(t2); t2.computeVertexNormals(); t2.translate(0, Y2T, 0); uvSuelo(t2, 3.0, false, [0.5, 0.2]);
  const techo2 = new THREE.Mesh(t2, M.techo); techo2.castShadow = true; techo2.receiveShadow = true; G.add(techo2);
  // madera: pies derechos, zapatas, vigas y viguetas (dos plantas), todo en una malla
  const P = [], PT = [], PO = [];      // pies derechos, zapatas y guías · vigas y viguetas (miran abajo: otro material) · pies oscuros
  for (const [y0, yt, yv, yj] of [[0, YPO, YV, YJ], [Y1, Y2 - 0.18, Y2, Y2J]]) {
    for (const x of POSTX) for (const z of BAYZ) {
      (y0 === 0 && x > 0 ? PO : P).push(uvVeta(pon(caja(0.28, yt - y0, 0.28, 0.018), x, (y0 + yt) / 2, z), 1.6, 'y', rnd(x * 3 + z + y0)));
      P.push(uvVeta(pon(caja(1.2, yv - yt, 0.28, 0.015), x, (yt + yv) / 2, z), 1.6, 'x', rnd(x + z * 2 + y0)));
    }
    for (const z of BAYZ) PT.push(uvVeta(pon(caja(2 * XW + 0.5, yj - yv, 0.3, 0.012), 0, (yv + yj) / 2, z), 1.6, 'x', rnd(z * 1.3 + y0)));
    const yjt = y0 === 0 ? YT : Y2T;
    for (let k = 0; k < 36; k++) {
      const x = -7.85 + k * 0.45, enH = y0 === 0 && x > HUE.x0 - 0.1 && x < HUE.x1 + 0.1;
      const tramos = enH ? [[ZB, HUE.z0 - 0.08], [HUE.z1 + 0.08, ZF]] : [[ZB, ZF]];
      for (const [za, zb] of tramos) PT.push(uvVeta(pon(caja(0.075, yjt - yj, zb - za), x, (yj + yjt) / 2, (za + zb) / 2), 1.6, 'z', rnd(k * 1.7 + y0)));
    }
    if (y0 === 0) {   // brochales y embrochaladas del hueco
      for (const x of [HUE.x0 - 0.06, HUE.x1 + 0.06]) PT.push(uvVeta(pon(caja(0.1, YT - YJ, ZF - ZB), x, (YJ + YT) / 2, (ZB + ZF) / 2), 1.6, 'z', rnd(x)));
      for (const z of [HUE.z0 - 0.04, HUE.z1 + 0.04]) PT.push(uvVeta(pon(caja(HUE.x1 - HUE.x0, YT - YJ, 0.08), 0, (YJ + YT) / 2, z), 1.6, 'x', rnd(z)));
    }
  }
  PT.push(...cant.map(g => uvVeta(g, 1.6, 'x')));
  // guías lisas del montacargas (de la planta baja a los tirantes) y los tres maderos de arriba entre los tirantes de z = −10 y −6
  for (const s of [-1, 1]) P.push(uvVeta(pon(caja(0.12, Y2, 0.12, 0.01), s * GX, Y2 / 2, HZ), 1.6, 'y', s));
  for (const x of [-GX, 0, GX]) PT.push(uvVeta(pon(caja(0.2, Y2J - Y2, 3.7, 0.01), x, (Y2 + Y2J) / 2, HZ), 1.6, 'z', x));
  const mad = new THREE.Mesh(fusiona(P), M.viga); mad.castShadow = true; mad.receiveShadow = true; G.add(mad);
  const madT = new THREE.Mesh(fusiona(PT), M.vigaT); madT.castShadow = true; madT.receiveShadow = true; G.add(madT);
  const madO = new THREE.Mesh(fusiona(PO), M.vigaO); madO.castShadow = true; madO.receiveShadow = true; G.add(madO);
  // la polea de arriba (hierro fundido, eje en x) y su horquilla colgada del madero central
  const pg = new THREE.Group(); pg.position.set(0, POL.y, POL.z); G.add(pg);
  const llanta = torno([[0.235, -0.045], [0.3, -0.045], [0.322, -0.042], [0.318, -0.03], [0.3, -0.016], [0.296, 0], [0.3, 0.016], [0.318, 0.03], [0.322, 0.042], [0.3, 0.045], [0.235, 0.045], [0.235, -0.045]], 72);
  const rueda = [llanta, pon(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 24), 0, 0, 0, PI / 2)];
  for (let k = 0; k < 6; k++) { const a = k * PI / 3; rueda.push(pon(caja(0.036, 0.19, 0.022), Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0, 0, 0, -a)); }
  const ruedaG = fusiona(rueda); ruedaG.rotateY(PI / 2);
  const polea = new THREE.Mesh(ruedaG, M.hierro); polea.castShadow = true; pg.add(polea);
  const horq = [pon(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12), 0, 0, 0, 0, 0, PI / 2)];
  for (const s of [-1, 1]) { horq.push(pon(caja(0.025, Y2 - POL.y + 0.05, 0.07), s * 0.085, (Y2 - POL.y) / 2 + 0.02, 0)); horq.push(pon(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 18), s * 0.085, 0, 0, 0, 0, PI / 2)); }
  horq.push(pon(caja(0.24, 0.025, 0.12), 0, Y2 - POL.y - 0.012, 0));
  const hq = new THREE.Mesh(fusiona(horq), M.hierroN); hq.castShadow = true; pg.add(hq);
  return { polea, suelo0, suelo1 };
}

// ------------------------------------------------------------------ CAMAS DE HIERRO (lo que se fabrica aquí)
// pie torneado (eje y, de 0 a H) con collarines; pomo de latón (origen en su base); barrote torneado (eje y, de 0 a L)
function geoPie(H, r = 0.021) {
  return torno([[0, 0], [r + 0.007, 0], [r + 0.007, 0.028], [r, 0.042], [r, 0.30], [r + 0.006, 0.312], [r + 0.006, 0.33], [r, 0.342],
    [r, H - 0.15], [r + 0.006, H - 0.138], [r + 0.006, H - 0.12], [r, H - 0.108], [r, H - 0.01], [r * 0.55, H], [0, H]], 10).rotateX(-PI / 2);
}
function geoPomo(rb = 0.034) {
  const P = [[0, 0], [0.024, 0], [0.024, 0.01], [0.012, 0.018], [0.012, 0.028]], c = 0.028 + rb * 0.93;
  for (let i = 0; i < 10; i++) { const a = -1.2 + (PI / 2 + 1.2) * i / 10; P.push([rb * Math.cos(a), c + rb * Math.sin(a)]); }
  P.push([0.008, c + rb + 0.001], [0.007, c + rb + 0.011], [0, c + rb + 0.013]);
  return torno(P, 12).rotateX(-PI / 2);
}
function geoBarrote(L, r = 0.0072) {
  const P = [[0, 0], [r, 0]];
  for (const f of [0.2, 0.5, 0.8]) { const y = L * f, k = f === 0.5 ? 2.4 : 1.8; P.push([r, y - 0.022], [r * k, y - 0.008], [r * k, y + 0.008], [r, y + 0.022]); }
  P.push([r, L], [0, L]);
  return torno(P, 7).rotateX(-PI / 2);
}
// cabecero (o piecero): x a lo ancho, y arriba (0 = suelo), la cara mira a +z. Dos pies con pomo de latón, tres travesaños, barrotes
// torneados y una franja de anillas; el cabecero lleva arriba un arco con barrotes cortos y un medallón de latón
function geoCabecero(W, H, arco) {
  const hi = [], la = [], x0 = W / 2;
  for (const s of [-1, 1]) { hi.push(pon(geoPie(H), s * x0, 0, 0)); la.push(pon(geoPomo(), s * x0, H, 0)); }
  const barra = (L, r) => new THREE.CylinderGeometry(r, r, L, 8, 1).rotateZ(PI / 2);
  const yb = 0.34, ym = H - (arco ? 0.40 : 0.30), yt = H - 0.12;
  hi.push(pon(barra(W, 0.0125), 0, yb, 0), pon(barra(W, 0.011), 0, ym, 0), pon(barra(W, 0.012), 0, yt, 0));
  const n = Math.round((W - 0.1) / 0.12);
  for (let i = 1; i < n; i++) hi.push(pon(geoBarrote(ym - yb), -x0 + W * i / n, yb, 0));
  const na = Math.max(3, Math.round(W / 0.19)), ra = (yt - ym) / 2 - 0.006;
  for (let i = 0; i < na; i++) hi.push(pon(new THREE.TorusGeometry(ra, 0.0055, 4, 14), -x0 + 0.03 + (W - 0.06) * (i + 0.5) / na, (ym + yt) / 2, 0));
  if (arco) {
    const c = new THREE.QuadraticBezierCurve3(V(-x0, yt, 0), V(0, yt + 0.36, 0), V(x0, yt, 0));
    hi.push(new THREE.TubeGeometry(c, 20, 0.012, 7));
    for (let i = 1; i < 8; i++) { if (i === 4) continue; const x = -x0 + W * i / 8, u = (x + x0) / W, ya = yt + 0.72 * u * (1 - u); if (ya - yt > 0.05) hi.push(pon(new THREE.CylinderGeometry(0.0065, 0.0065, ya - yt, 6), x, (ya + yt) / 2, 0)); }
    la.push(pon(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 24).rotateX(PI / 2), 0, yt + 0.09, 0.004), pon(new THREE.TorusGeometry(0.05, 0.006, 5, 18), 0, yt + 0.09, 0.01));
  }
  return { hi: fusiona(hi), la: fusiona(la) };
}
// larguero de cama: angular de hierro de 45 × 45 mm a lo largo de z (el ala vertical por fuera, +x)
const geoLarguero = L => fusiona([pon(caja(0.045, 0.006, L), 0, 0.003, 0), pon(caja(0.006, 0.045, L), 0.0195, 0.0225, 0)]);
const m4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s));
function instancias(G, geo, mat, L, cast = true) {
  const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); G.add(m); return m;
}
function camas(G) {
  const cab = geoCabecero(1.37, 1.36, true), pie = geoCabecero(1.37, 0.96, false), lar = geoLarguero(1.855);
  // cada montón, su propia InstancedMesh: three.js deja fuera los que no se ven, y solo echan sombra los que están donde entra el sol
  // (los demás, entre ventanas o lejos, no la proyectarían en ningún sitio que se vea): el render cuesta mucho menos
  const grupos = [], st = (sombra = false) => { const q = { cab: [], pie: [], lar: [], sombra }; grupos.push(q); return q; };
  // montón de n apoyados unos en otros contra una pared o un pie derecho: (x, y, z) = pie de la pared; la cara mira hacia yaw
  const monton = (L, H, x, y, z, yaw, n, th = 0.12, s = 0.095) => {
    const dx = Math.sin(yaw), dz = Math.cos(yaw), off = H * Math.sin(th) + 0.045;
    for (let i = 0; i < n; i++) {
      const k = off + i * s / Math.cos(th), j = (rnd(i * 3.1 + x + z) - 0.5) * 0.03;
      L.push(m4(x + dx * k + dz * j, y + 0.004, z + dz * k - dx * j, yaw + (rnd(i * 7.7 + z) - 0.5) * 0.03, -th));
    }
  };
  // cama montada (cabecero, piecero y largueros), centrada en (x, z), a lo largo de yaw
  const cama = (q, x, y, z, yaw) => {
    const R = m4(x, y, z, yaw);
    q.cab.push(R.clone().multiply(m4(0, 0, -0.95, 0))); q.pie.push(R.clone().multiply(m4(0, 0, 0.95, PI)));
    for (const s of [-1, 1]) q.lar.push(R.clone().multiply(m4(s * 0.66, 0.31, 0, s < 0 ? PI : 0)));
  };
  // planta baja: contra el muro soleado (x = −8), entre ventanas; contra los pies derechos de la izquierda; tres camas montadas
  monton(st().cab, 1.36, -XW, 0, -2.0, PI / 2, 9); monton(st().pie, 0.96, -XW, 0, 2.0, PI / 2, 8); monton(st().cab, 1.36, -XW, 0, -14.0, PI / 2, 7);
  monton(st().pie, 0.96, -XW, 0, -10.0, PI / 2, 6);
  monton(st(true).cab, 1.36, -2.7, 0, 2.14, 0, 8); monton(st(true).pie, 0.96, -2.84, 0, -2.0, -PI / 2, 5); monton(st().cab, 1.36, -2.7, 0, -14.14, PI, 6);
  // «camas»: cabeceros apoyados en el pie derecho de (−2,7; −2), de cara a la cámara, y detrás tres camas montadas al sol de la ventana
  monton(st(true).cab, 1.36, -2.56, 0, -2.0, PI / 2, 7);
  const CM = st(true); for (const x of [-6.2, -4.7, -3.2]) cama(CM, x, 0, -3.75, 0);
  // en primer término al empezar: cabeceros apoyados en el pie derecho de (2,7; −2) por detrás (los destapa la cámara al salir de él)
  monton(st().cab, 1.36, 2.56, 0, -2.0, -PI / 2, 7);
  // planta de arriba: montones contra los muros
  monton(st().cab, 1.36, -XW, Y1, -2.0, PI / 2, 10); monton(st().pie, 0.96, -XW, Y1, -14.0, PI / 2, 8); monton(st().cab, 1.36, XW, Y1, -6.0, -PI / 2, 7);
  monton(st().cab, 1.36, -2.7, Y1, -14.14, PI, 5);
  const g = new THREE.Group(); g.name = 'camas'; G.add(g);
  for (const q of grupos) {
    for (const [k, geo] of [['cab', cab], ['pie', pie]]) if (q[k].length) { instancias(g, geo.hi, M.cama, q[k], q.sombra); instancias(g, geo.la, M.laton, q[k], q.sombra); }
    if (q.lar.length) instancias(g, lar, M.cama, q.lar, q.sombra);
  }
  // barras de hierro para los pies (por tornear) apiladas en el suelo junto a los tornos
  const barras = [];
  for (let i = 0; i < 18; i++) { const f = i < 7 ? 0 : i < 12 ? 1 : 2, k = i < 7 ? i : i < 12 ? i - 7 : i - 12; barras.push(m4(6.2, 0.025 + f * 0.044, -6.3 + (k - (f === 0 ? 3 : f === 1 ? 2 : 1.5)) * 0.05 + f * 0.0, 0, 0, PI / 2)); }
  instancias(g, new THREE.CylinderGeometry(0.024, 0.024, 1.5, 9).rotateX(PI / 2).rotateY(PI / 2), M.aceroM, barras);
  return g;
}

// ------------------------------------------------------------------ MÁQUINAS DE 1850
// Torno de hierro: bancada de dos guías sobre patas de arco apuntado, cabezal con cono de poleas de 4 pasos y plato, contrapunto con
// volante, carro con portaherramientas y cuchilla, husillo. Ejes propios: z a lo largo (cabezal en −z), y arriba (0 = pie de las patas),
// +x = delante (donde se pone el tornero). Devuelve { H: fundición pintada, A: hierro torneado, R: lo que gira (eje z, centrado en el eje
// del cabezal), ya: altura del eje, zc/rc: el paso del cono por el que va la correa }.
function geoTornoMaq(Lz = 1.7, pieza = true) {
  const H = [], A = [], R = [];
  const yB = 0.78, hB = 0.12, yT = yB + hB, zL = Lz / 2 - 0.22;
  const pata = new THREE.Shape(); pata.moveTo(-0.27, 0); pata.lineTo(-0.15, 0);
  for (let i = 1; i < 12; i++) { const x = -0.15 + 0.3 * i / 12, u = x / 0.15; pata.lineTo(x, 0.56 * Math.pow(Math.max(0, 1 - u * u), 0.55)); }
  pata.lineTo(0.15, 0); pata.lineTo(0.27, 0); pata.lineTo(0.16, yB); pata.lineTo(-0.16, yB); pata.closePath();
  const gp = new THREE.ExtrudeGeometry(pata, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 4 });
  gp.translate(0, 0.006, -0.0225);
  for (const z of [-zL, zL]) H.push(pon(gp, 0, 0, z));
  for (const s of [-1, 1]) { H.push(pon(caja(0.07, hB, Lz, 0.006), s * 0.105, yB + hB / 2, 0)); A.push(pon(caja(0.072, 0.006, Lz - 0.004), s * 0.105, yT + 0.002, 0)); }
  for (let i = 0; i < 6; i++) H.push(pon(caja(0.14, 0.07, 0.035), 0, yB + 0.05, -Lz / 2 + 0.1 + (Lz - 0.2) * i / 5));
  const yW = yT + 0.005, ya = yW + 0.2;
  const z1 = -Lz / 2 + 0.08, z2 = z1 + 0.3;
  for (const z of [z1, z2]) {
    H.push(pon(caja(0.2, ya - yW, 0.055, 0.008), 0, (yW + ya) / 2, z));
    H.push(pon(new THREE.CylinderGeometry(0.05, 0.05, 0.065, 16).rotateX(PI / 2), 0, ya, z));
    H.push(pon(caja(0.11, 0.02, 0.07, 0.004), 0, ya + 0.052, z));
  }
  H.push(pon(caja(0.24, 0.03, z2 - z1 + 0.1, 0.006), 0, yW + 0.015, (z1 + z2) / 2));
  // lo que gira: husillo, cono de 4 pasos, plato con su perro, rueda del tren de engranajes y (si hay) la pieza entre puntos
  const rr = [0.135, 0.112, 0.089, 0.066], lz = (z2 - z1 - 0.07) / 4;
  const cono = [[0, z1 - 0.09], [0.022, z1 - 0.09], [0.022, z1 + 0.035]];
  rr.forEach((r, i) => { const za = z1 + 0.035 + i * lz; cono.push([r, za + 0.003], [r, za + lz - 0.003]); });
  cono.push([0.022, z2 - 0.035], [0.022, z2 + 0.05], [0, z2 + 0.05]);
  R.push(torno(cono, 28));
  R.push(torno([[0, z2 + 0.05], [0.115, z2 + 0.05], [0.115, z2 + 0.074], [0.03, z2 + 0.08], [0, z2 + 0.08]], 32));
  R.push(pon(caja(0.03, 0.05, 0.03), 0.065, 0, z2 + 0.095));
  R.push(torno([[0, z1 - 0.085], [0.1, z1 - 0.085], [0.1, z1 - 0.062], [0, z1 - 0.062]], 30));
  for (let k = 0; k < 30; k++) { const a = k * 2 * PI / 30; R.push(pon(caja(0.012, 0.014, 0.023), Math.cos(a) * 0.105, Math.sin(a) * 0.105, z1 - 0.0735, 0, 0, a + PI / 2)); }
  const zT = Lz / 2 - 0.26;
  if (pieza) {
    const p0 = z2 + 0.08, p1 = zT - 0.235, Lp = p1 - p0, pts = [[0, p0], [0.026, p0]];
    for (let i = 1; i < 6; i++) { const z = p0 + Lp * i * 0.11; pts.push([0.02, z - 0.012], [0.03, z], [0.02, z + 0.012]); }
    pts.push([0.026, p0 + Lp * 0.7], [0.026, p1 - 0.01], [0.012, p1], [0, p1]);
    R.push(torno(pts, 14));
  }
  // contrapunto con caña, punto y volante
  H.push(pon(caja(0.17, ya - yW - 0.03, 0.2, 0.01), 0, (yW + ya - 0.03) / 2, zT));
  H.push(pon(new THREE.CylinderGeometry(0.048, 0.048, 0.2, 16).rotateX(PI / 2), 0, ya, zT));
  A.push(pon(new THREE.CylinderGeometry(0.028, 0.028, 0.1, 14).rotateX(PI / 2), 0, ya, zT - 0.15));
  A.push(pon(new THREE.ConeGeometry(0.02, 0.035, 12).rotateX(-PI / 2), 0, ya, zT - 0.2175));
  A.push(pon(new THREE.TorusGeometry(0.07, 0.009, 6, 24), 0, ya, zT + 0.14));
  for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3; A.push(pon(caja(0.008, 0.07, 0.008), Math.sin(a) * 0.035, ya + Math.cos(a) * 0.035, zT + 0.14, 0, 0, -a)); }
  A.push(pon(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 10).rotateX(PI / 2), 0, ya, zT + 0.12));
  A.push(pon(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 8).rotateX(PI / 2), 0.07, ya, zT + 0.17));
  // carro: silla, delantal con su volante, carro superior, portaherramientas y cuchilla
  const zC = pieza ? 0.12 : 0.02;
  H.push(pon(caja(0.36, 0.05, 0.2, 0.008), 0.02, yW + 0.025, zC));
  H.push(pon(caja(0.045, 0.17, 0.2, 0.008), 0.205, yW - 0.06, zC));
  H.push(pon(caja(0.14, 0.045, 0.11, 0.006), 0.06, yW + 0.0725, zC));
  A.push(pon(caja(0.045, 0.1, 0.045, 0.004), 0.085, yW + 0.145, zC));
  A.push(pon(caja(0.07, 0.012, 0.016), 0.062, ya - 0.003, zC));
  A.push(pon(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 8), 0.085, yW + 0.21, zC));
  A.push(pon(new THREE.TorusGeometry(0.05, 0.007, 6, 20).rotateY(PI / 2), 0.245, yW - 0.05, zC));
  A.push(pon(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 8).rotateZ(PI / 2), 0.235, yW - 0.05, zC));
  // husillo de roscar con sus soportes
  A.push(pon(new THREE.CylinderGeometry(0.011, 0.011, Lz - 0.1, 8).rotateX(PI / 2), 0.165, yB + 0.04, 0));
  for (const s of [-1, 1]) H.push(pon(caja(0.05, 0.07, 0.03, 0.004), 0.165, yB + 0.04, s * (Lz / 2 - 0.035)));
  return { H: fusiona(H), A: fusiona(A), R: fusiona(R), ya, yW, zc: z1 + 0.035 + 1.5 * lz, rc: rr[1] };
}
// taladro de columna: base, columna, mesa, cabezal con el husillo vertical (gira) y la polea de la correa arriba, detrás (eje z)
function geoTaladro() {
  const H = [], A = [], R = [];
  H.push(pon(caja(0.55, 0.07, 0.72, 0.01), 0, 0.035, 0));
  H.push(torno([[0, 0], [0.11, 0], [0.11, 0.03], [0.075, 0.06], [0.065, 1.75], [0.08, 1.78], [0.08, 1.82], [0, 1.82]], 20).rotateX(-PI / 2).translate(0, 0.07, -0.22));
  H.push(pon(caja(0.12, 0.07, 0.3, 0.01), 0, 0.8, -0.08), pon(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 30), 0, 0.85, 0.12));
  H.push(pon(caja(0.18, 0.32, 0.48, 0.012), 0, 1.72, -0.06));
  A.push(pon(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 12), 0, 1.5, 0.12));
  R.push(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 10).translate(0, -0.19, 0), new THREE.CylinderGeometry(0.008, 0.004, 0.12, 8).translate(0, -0.56, 0));
  R.push(pon(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 28), 0, 0.1, 0));
  for (let k = 0; k < 28; k++) { const a = k * 2 * PI / 28; R.push(pon(caja(0.012, 0.025, 0.012), Math.cos(a) * 0.135, 0.1, Math.sin(a) * 0.135, 0, -a, 0)); }
  A.push(pon(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 10).rotateX(PI / 2), 0, 1.88, -0.13));
  A.push(pon(new THREE.TorusGeometry(0.09, 0.008, 6, 22).rotateY(PI / 2), 0.13, 1.6, 0.0));
  return { H: fusiona(H), A: fusiona(A), R: fusiona(R), yR: 1.42, zR: 0.12, polea: V(0, 1.88, -0.38), rp: 0.15 };
}
// polea de hierro con 6 radios (eje z, centrada)
function geoPolea(r, w) {
  const L = [torno([[r - 0.025, -w / 2], [r, -w / 2], [r + 0.004, 0], [r, w / 2], [r - 0.025, w / 2], [r - 0.025, -w / 2]], 40),
    torno([[0, -w * 0.4], [0.05, -w * 0.4], [0.05, w * 0.4], [0, w * 0.4]], 18)];
  for (let k = 0; k < 6; k++) { const a = k * PI / 3; L.push(pon(caja(0.022, r - 0.06, 0.03), Math.sin(a) * (r / 2), Math.cos(a) * (r / 2), 0, 0, 0, -a)); }
  return fusiona(L);
}
// correa abierta entre dos poleas (círculos c1, r1 y c2, r2 en el plano x-y): cinta de ancho w (en z) y grueso t; UV v en metros / 2
function geoCorrea(c1, r1, c2, r2, w = 0.05, t = 0.005) {
  r1 += t / 2; r2 += t / 2;
  const d = c2.clone().sub(c1), D = d.length(), ph = Math.atan2(d.y, d.x), ga = Math.acos(cl((r1 - r2) / D, -1, 1));
  const P = [], N = [];
  const arco = (c, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); P.push(V(c.x + r * Math.cos(a), c.y + r * Math.sin(a), 0)); N.push(V(Math.cos(a), Math.sin(a), 0)); } };
  const rect = (a, b, nn, n) => { for (let i = 1; i < n; i++) { P.push(a.clone().lerp(b, i / n)); N.push(nn.clone()); } };
  const np = V(Math.cos(ph + ga), Math.sin(ph + ga), 0), nm = V(Math.cos(ph - ga), Math.sin(ph - ga), 0);
  const A1 = c1.clone().addScaledVector(np, r1), B1 = c2.clone().addScaledVector(np, r2), B2 = c2.clone().addScaledVector(nm, r2), A2 = c1.clone().addScaledVector(nm, r1);
  const lr = Math.max(4, Math.round(A1.distanceTo(B1) / 0.05));
  rect(A1, B1, np, lr); arco(c2, r2, ph + ga, ph - ga, 24); rect(B2, A2, nm, lr); arco(c1, r1, ph - ga, ph + ga - 2 * PI, 48);
  // cinta: cara de fuera, de dentro y los dos cantos
  const pos = [], nor = [], uv = [], idx = [];
  let s = 0; const S = [0]; for (let i = 1; i < P.length; i++) { s += P[i].distanceTo(P[i - 1]); S.push(s); }
  const caras = [[t / 2, 1, 'f'], [-t / 2, -1, 'f'], [0, 0, 'a'], [0, 0, 'b']];
  for (const [o, sg, tipo] of caras) {
    const b0 = pos.length / 3;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], n = N[i];
      for (const j of [0, 1]) {
        let q, nn;
        if (tipo === 'f') { q = p.clone().addScaledVector(n, o).setZ((j - 0.5) * w); nn = n.clone().multiplyScalar(sg); }
        else { const z = tipo === 'a' ? w / 2 : -w / 2; q = p.clone().addScaledVector(n, (j - 0.5) * t).setZ(z); nn = V(0, 0, tipo === 'a' ? 1 : -1); }
        pos.push(q.x, q.y, q.z); nor.push(nn.x, nn.y, nn.z); uv.push(j, S[i] / 2);
      }
    }
    for (let i = 0; i < P.length - 1; i++) {
      const a = b0 + i * 2, b = a + 2;
      if (sg > 0 || tipo === 'b') idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); return g;
}

// ------------------------------------------------------------------ EL TALLER: eje de transmisión, poleas, correas, tornos, taladro, bancos
const EJE = { x: 4.6, y: 3.42, z0: -17.6, z1: 4.6, r: 0.03, rp: 0.27, w: -13 };   // gira a w rad/s (lo de arriba de las piezas va hacia el tornero); poleas de radio rp
function taller(G) {
  const T = new THREE.Group(); T.name = 'taller'; G.add(T);
  const giran = [], correas = [];
  T.add(new THREE.Mesh(new THREE.CylinderGeometry(EJE.r, EJE.r, EJE.z1 - EJE.z0, 12).rotateX(PI / 2).translate(EJE.x, EJE.y, (EJE.z0 + EJE.z1) / 2), M.aceroM));
  // soportes colgados de las vigas
  const sop = [];
  for (const z of BAYZ.filter(z => z > EJE.z0)) {
    sop.push(pon(caja(0.34, 0.025, 0.26, 0.004), EJE.x, YV - 0.0125, z));
    for (const s of [-1, 1]) sop.push(pon(caja(0.04, YV - EJE.y - 0.03, 0.07, 0.006), EJE.x + s * 0.1, (YV + EJE.y) / 2, z));
    sop.push(pon(caja(0.24, 0.1, 0.11, 0.01), EJE.x, EJE.y, z));
  }
  T.add(new THREE.Mesh(fusiona(sop), M.hierro));
  const poleaE = geoPolea(EJE.rp, 0.1);
  const poleaEje = z => { const m = new THREE.Mesh(poleaE, M.hierro); m.position.set(EJE.x, EJE.y, z); T.add(m); giran.push({ m, w: EJE.w, eje: 'z' }); };
  const correa = (c2, r2, z) => { const g = geoCorrea(V(EJE.x, EJE.y, 0), EJE.rp, c2, r2); const m = new THREE.Mesh(g, M.correa); m.position.z = z; T.add(m); correas.push(m); };
  const vC = EJE.w * EJE.rp;          // velocidad de las correas (m/s)
  // tornos a la derecha, bajo el eje (el cabezal hacia −z), cada uno con su correa
  const tm = geoTornoMaq(1.7, true);
  const tornos = [[4.1, -0.8], [4.1, -4.4], [4.1, -12.4], [4.1, -16.2]];
  for (const [x, z] of tornos) {
    const g = new THREE.Group(); g.position.set(x, 0, z); T.add(g);
    g.add(new THREE.Mesh(tm.H, M.hierro), new THREE.Mesh(tm.A, M.aceroM));
    const r = new THREE.Mesh(tm.R, M.hierroT); r.position.set(0, tm.ya, 0); g.add(r); giran.push({ m: r, w: vC / (tm.rc + 0.0025), eje: 'z' });
    poleaEje(z + tm.zc); correa(V(x, tm.ya, 0), tm.rc, z + tm.zc);
  }
  // taladro de columna
  const td = geoTaladro(), tx = 6.1, tz = -2.6;
  const gt = new THREE.Group(); gt.position.set(tx, 0, tz); gt.rotation.y = 0; T.add(gt);
  gt.add(new THREE.Mesh(td.H, M.hierro), new THREE.Mesh(td.A, M.aceroM));
  const rt = new THREE.Mesh(td.R, M.aceroM); rt.position.set(0, td.yR + 0.4, td.zR); gt.add(rt); giran.push({ m: rt, w: 9, eje: 'y' });
  const pt = new THREE.Mesh(geoPolea(td.rp, 0.08), M.hierro); pt.position.copy(td.polea); gt.add(pt); giran.push({ m: pt, w: vC / td.rp, eje: 'z' });
  poleaEje(tz + td.polea.z); correa(V(tx + td.polea.x, td.polea.y, 0), td.rp, tz + td.polea.z);
  sombras(T, false);      // a la derecha de la nave no llega el sol: no echan sombra en nada que se vea (y el render cuesta menos)
  return { T, giran, correas, vC };
}
// bancos de trabajo y cajas (madera), serrín en el suelo
function muebles(G) {
  const B = [], C = [];
  const banco = (x, y, z, L, ry) => {
    const P = [pon(caja(0.75, 0.07, L, 0.01), 0, 0.86, 0)];
    for (const sx of [-0.3, 0.3]) for (const sz of [-L / 2 + 0.12, L / 2 - 0.12]) P.push(pon(caja(0.09, 0.83, 0.09, 0.008), sx, 0.415, sz));
    for (const sz of [-L / 2 + 0.12, L / 2 - 0.12]) P.push(pon(caja(0.55, 0.06, 0.05), 0, 0.18, sz));
    P.push(pon(caja(0.05, 0.06, L - 0.3), -0.3, 0.18, 0));
    const g = fusiona(P); uvVeta(g, 1.2, 'z'); g.applyMatrix4(m4(x, y, z, ry)); B.push(g);
  };
  banco(7.35, 0, -8.5, 3.2, 0); banco(-7.35, 0, -7.0, 2.6, 0); banco(7.35, Y1, -2.0, 3.0, 0);
  const cajon = (x, y, z, sx, sy, sz, ry) => { const g = caja(sx, sy, sz, 0.008); S_.R.uvMundo(g, 0.9); g.applyMatrix4(m4(x, y + sy / 2, z, ry)); C.push(g); };
  cajon(-6.4, 0, 3.6, 0.9, 0.6, 0.7, 0.2); cajon(-6.3, 0.6, 3.6, 0.7, 0.45, 0.6, 0.35); cajon(6.6, 0, 2.8, 1.0, 0.7, 0.8, -0.1);
  cajon(-3.6, 0, -12.6, 1.1, 0.75, 0.9, 0.05); cajon(5.9, Y1, -10.5, 1.0, 0.7, 0.8, 0.3); cajon(-4.8, Y1, -11.2, 0.9, 0.6, 0.7, -0.2);
  cajon(-5.6, Y1, -11.0, 0.8, 0.5, 0.6, 0.6);
  const m1 = new THREE.Mesh(fusiona(B), M.vigaT), m2 = new THREE.Mesh(fusiona(C), M.tabla);
  G.add(m1, m2); sombras(m1); sombras(m2);
  // tornillos de banco (hierro) en el banco de la derecha
  const tb = [];
  for (const z of [-9.6, -7.6]) { tb.push(pon(caja(0.14, 0.13, 0.1, 0.01), 7.05, 0.96, z), pon(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8).rotateZ(PI / 2), 6.9, 0.96, z)); }
  const mt = new THREE.Mesh(fusiona(tb), M.hierro); G.add(mt); sombras(mt);
  // serrín y virutas en el suelo (manchas con alfa, pegadas al suelo)
  const sp = [];
  for (const [x, z, r, a] of [[4.6, -0.6, 1.5, 0.3], [4.6, -4.3, 1.4, 1.2], [4.5, -12.3, 1.5, 2.0], [0.2, -8.0, 1.9, 0.7], [-1.6, -6.2, 1.2, 2.6], [-5.0, -4.0, 2.2, 1.9],
    [-2.4, 2.5, 1.3, 0.4], [6.4, -2.5, 1.1, 0.9], [0.4, -8.4, 1.6, 2.2]]) {
    const g = new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2); g.rotateY(a); g.translate(x, 0.003, z); sp.push(g);
  }
  const sm0 = new THREE.Mesh(fusiona(sp), M.serrin); sm0.receiveShadow = true; sm0.renderOrder = 1; G.add(sm0);
}

// ------------------------------------------------------------------ CUERDA (de freno.js si ya está; si no, una provisional con la misma forma)
const LAY = 0.126;            // paso del trenzado: cada cabo da una vuelta cada 12,6 cm
const HEMP = [0.6, 0.55, 0.45], HEMPO = [0.24, 0.21, 0.16];
// cuerda de 3 cabos: u alrededor, v a lo largo (una vuelta del trenzado por baldosa)
function texCuerda() {
  const W = 128, H = 128, h = new Float32Array(W * H), nz = ruido(W, H, 10, 3, 5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, q = ((3 * (u - v)) % 1 + 1) % 1, cab = Math.pow(Math.sin(PI * q), 0.6);
    const hilo = 0.5 + 0.5 * Math.sin(2 * PI * (4 * q + 9 * (u + v)));
    h[y * W + x] = cab * (0.85 + 0.15 * hilo) + 0.08 * nz[y * W + x];
  }
  const map = texDe(h, W, H, (a, i) => { const k = cl(a), n = 0.9 + 0.2 * nz[i]; return HEMP.map((c, j) => lerp(HEMPO[j], c, k) * n); }, true);
  return { map, normal: normalMap(h, W, H, 3.0) };
}
// un cabo: hilos retorcidos al revés que la cuerda (u alrededor del cabo, v a lo largo: 4 cm por baldosa)
function texCabo() {
  const W = 64, H = 128, h = new Float32Array(W * H), nz = ruido(W, H, 8, 3, 9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, q = ((5 * (u + 2 * v)) % 1 + 1) % 1;
    h[y * W + x] = Math.pow(Math.sin(PI * q), 0.5) * 0.85 + 0.15 * nz[y * W + x];
  }
  // el color, el de la cuerda de freno.js (0,66 · 0,60 · 0,47): en la polea, donde los cabos se juntan con su tubo, no cambia de tono
  // (los hilos solo matizan: la sombra entre cabos la ponen los propios cabos, que son geometría)
  const map = texDe(h, W, H, (a, i) => { const b = (0.84 + 0.16 * cl(a)) * (0.92 + 0.16 * nz[i]); return [0.66 * b, 0.60 * b, 0.47 * b]; }, true);
  return { map, normal: normalMap(h, W, H, 1.2) };
}
let TEXC = null;
const cuerdaProv = {
  materialCuerda(S) {
    TEXC = TEXC || texCuerda();
    const m = new THREE.MeshStandardMaterial({ map: TEXC.map, normalMap: TEXC.normal, roughness: 0.92, metalness: 0, normalScale: new THREE.Vector2(1.4, 1.4) });
    m.map.repeat.set(1, 1 / LAY); m.normalMap.repeat.set(1, 1 / LAY);
    return m;
  },
  // Mesh a lo largo de los puntos (UV: u alrededor, v en metros a lo largo desde o.s0); userData.actualizar(pts, r, {s0}) la rehace
  tuboCuerda(S, puntos, radio = RC, o = {}) {
    const geo = (pts, r, s0) => {
      const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.2);
      const L = c.getLength(), n = Math.max(2, Math.ceil(L / 0.02));
      const g = new THREE.TubeGeometry(c, n, r, 12, false);
      // TubeGeometry: uv.x a lo largo (0–1), uv.y alrededor → u alrededor, v en metros a lo largo
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i), b = uv.getY(i); uv.setXY(i, b, s0 + a * L); }
      return g;
    };
    const m = new THREE.Mesh(geo(puntos, radio, o.s0 ?? 0), cuerdaProv.materialCuerda(S));
    m.userData.actualizar = (pts, r = radio, o2 = {}) => { const g = geo(pts, r, o2.s0 ?? o.s0 ?? 0); m.geometry.dispose(); m.geometry = g; };
    return m;
  },
  // pelos curvados de 1 m y radio 0,6 (se escalan como los de freno.js): userData.fibra(i, p0, p1, grosor), userData.ocultar()
  fibras(S, n = 90) {
    const pts = []; for (let i = 0; i <= 5; i++) { const u = i / 5; pts.push(V(0.06 * Math.sin(u * PI * 0.9), u, 0.03 * u * u)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.6, 3, false);
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xc8b893, roughness: 0.9 }), n); im.frustumCulled = false;
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(0, 0, 0), sc = V(0, 0, 0);
    im.userData.fibra = (i, p0, p1, gr = 1) => {
      d.subVectors(p1, p0); const L = d.length();
      if (L < 1e-6) mm.makeScale(0, 0, 0); else { q.setFromUnitVectors(V(0, 1, 0), d.divideScalar(L)); sc.set(0.001 * gr, L, 0.001 * gr); mm.compose(p0, q, sc); }
      im.setMatrixAt(i, mm); im.instanceMatrix.needsUpdate = true;
    };
    im.userData.ocultar = () => { mm.makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, mm); im.instanceMatrix.needsUpdate = true; };
    im.userData.ocultar();
    return im;
  },
};

// ------------------------------------------------------------------ LA PLATAFORMA (tablero, bastidor, guías y la máquina encima)
// Coordenadas propias: y = 0 en la cara de arriba del tablero, centrada en x = z = 0 (en el mundo: x = 0, z = HZ). Tablero de 9 tablas a lo
// largo de z sobre dos durmientes (z = ±0,82) y dos largueros (x = ±0,95); dos montantes con zapatas que abrazan las guías y un travesaño
// arriba con el cáncamo donde se ata la cuerda. Las tablas 1, 2, 4, 6 y 7 se parten por la mitad al golpe (mitades en una InstancedMesh).
const ROTAS = [2, 3, 4, 5, 6], OJO = PL.alto + 0.37;     // OJO: altura del arranque de la cuerda sobre el tablero (encima de la gaza)
function geoMediaTabla(w, e, L) {        // media tabla de z = −L (el borde roto, dentado) a z = 0 (el extremo sano); grueso e hacia abajo
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0);
  const f = x => { const u = x / (w / 2); return 0.035 * Math.sin(PI * u * 2.1) + 0.022 * Math.sin(PI * u * 5.3) + 0.012 * Math.sin(PI * u * 9.7); };   // impar: las dos mitades encajan
  for (let i = 0; i <= 10; i++) { const x = -w / 2 + w * i / 10; s.lineTo(x, -L + f(x)); }
  s.lineTo(w / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false });
  g.rotateX(PI / 2);         // la forma (x, y) pasa al plano x-z (y → z) y el grueso (z) hacia −y
  return uvVeta(limpia(g), 1.2, 'z');
}
function plataforma(G) {
  const P = new THREE.Group(); P.name = 'plataforma'; G.add(P);
  const W = [], TB = [], HI = [];
  const tw = 0.195, te = 0.045, tl = 1.8;
  for (let i = 0; i < 9; i++) if (!ROTAS.includes(i)) TB.push(uvVeta(pon(caja(tw, te, tl, 0.004), -0.8 + 0.2 * i, -te / 2, 0), 1.2, 'z', rnd(i * 2.3)));
  for (const s of [-1, 1]) {
    W.push(uvVeta(pon(caja(2.0, 0.2, 0.12, 0.008), 0, -0.145, s * 0.82), 1.4, 'x', s));                // durmientes
    W.push(uvVeta(pon(caja(0.1, 0.2, 1.52, 0.008), s * 0.95, -0.145, 0), 1.4, 'z', s + 3));           // largueros
    W.push(uvVeta(pon(caja(0.1, PL.alto + 0.045, 0.14, 0.008), s * 0.95, (PL.alto - 0.045) / 2, 0), 1.4, 'y', s + 5));   // montantes
    // zapatas que abrazan la guía (x de 1,0 a 1,18; la guía está en x = ±1,03…1,15, z = ±0,06)
    for (const y of [0.16, PL.alto - 0.2]) {
      for (const sz of [-1, 1]) W.push(pon(caja(0.18, 0.26, 0.035, 0.004), s * 1.09, y, sz * 0.08));
      W.push(pon(caja(0.025, 0.26, 0.195, 0.004), s * 1.1675, y, 0));
    }
    // tirantes de hierro de las esquinas al montante y escuadras
    for (const sz of [-1, 1]) {
      const a = V(s * 0.95, -0.02, sz * 0.8), b = V(s * 0.95, 1.05, sz * 0.075), d = b.clone().sub(a), L = d.length();
      const c = new THREE.CylinderGeometry(0.011, 0.011, L, 8); c.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())));
      HI.push(pon(c, (a.x + b.x) / 2 + s * 0.058, (a.y + b.y) / 2, (a.z + b.z) / 2));
    }
    for (const sz of [-1, 1]) HI.push(pon(caja(0.25, 0.33, 0.006), s * 0.875, PL.alto - 0.02, sz * 0.079));   // escuadras
  }
  W.push(uvVeta(pon(caja(2.12, 0.15, 0.15, 0.008), 0, PL.alto + 0.075, 0), 1.4, 'x', 7));                // travesaño
  // cáncamo y la gaza de la cuerda
  HI.push(pon(caja(0.16, 0.012, 0.12, 0.003), 0, PL.alto + 0.156, 0), pon(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 10), 0, PL.alto + 0.18, 0));
  HI.push(pon(new THREE.TorusGeometry(0.045, 0.011, 8, 22), 0, PL.alto + 0.24, 0));
  const mw = new THREE.Mesh(fusiona(W), M.viga), mt = new THREE.Mesh(fusiona(TB), M.tablaP), mh = new THREE.Mesh(fusiona(HI), M.hierroN);
  P.add(mw, mt, mh);
  const mr = new THREE.InstancedMesh(geoMediaTabla(tw, te, tl / 2), M.tablaP, ROTAS.length * 2); P.add(mr);
  // la máquina: un torno de hierro sobre dos patines, atravesado (a lo largo de x, el frente hacia +z: se ve de lado desde las cámaras);
  // los patines (z = ±0,24) apoyan en las tablas sanas de los extremos
  const MQ = new THREE.Group(); MQ.position.y = 0.1; MQ.rotation.y = -PI / 2; P.add(MQ);
  const tm = geoTornoMaq(1.7, false);
  const pat = [-1, 1].map(s => uvVeta(pon(caja(0.1, 0.1, 1.72, 0.006), s * 0.24, -0.05, 0), 1.2, 'z', s));
  MQ.add(new THREE.Mesh(tm.H, M.hierro), new THREE.Mesh(tm.A, M.aceroM), new THREE.Mesh(tm.R, M.hierroT).translateY(tm.ya), new THREE.Mesh(fusiona(pat), M.viga));
  sombras(P, false);       // en el hueco no da el sol (x = 0): nada que proyectar
  return { P, MQ, mr, ya: tm.ya };
}
// las tablas partidas: k = 0 (enteras) … 1 (las mitades del medio hundidas en V); asimetría por tabla. Cada mitad gira sobre el canto de
// dentro del durmiente (a 0,14 m de su punta sana, en la cara de abajo): la punta rota queda a ≥ 1 cm del suelo y nada se mete en el durmiente
const ANG_ROTA = 0.22, _T = new THREE.Matrix4();
function tablasRotas(PT, k, t) {
  const m = PT.mr, q = new THREE.Matrix4(), e = 0.045;
  _T.makeTranslation(0, e, 0.14);
  ROTAS.forEach((i, j) => for2(s => {
    const x = -0.8 + 0.2 * i, f = 0.55 + 0.45 * rnd(i * 3.7 + s), kk = cl(k * (1.0 + 0.4 * rnd(i + s * 9))) * f;
    const ang = -ANG_ROTA * kk + (kk > 0 ? 0.025 * Math.sin(t * 40 + i) * Math.exp(-t * 6) * kk : 0);
    q.copy(m4(x + (rnd(i * 5.1 + s) - 0.5) * 0.01 * kk, 0, s * 0.9, s > 0 ? 0 : PI)).multiply(m4(0, -e, -0.14, 0, ang, (rnd(i * 2.9 + s) - 0.5) * 0.08 * kk)).multiply(_T);
    m.setMatrixAt(j * 2 + (s > 0 ? 0 : 1), q);
  }));
  m.instanceMatrix.needsUpdate = true;
}
const for2 = f => { f(1); f(-1); };

// ------------------------------------------------------------------ EL TORNO DE MANIVELA (planta de arriba, detrás del hueco)
// Dos bastidores de hierro fundido en A (x = ±0,62), tambor de madera con aros (r = 0,2) donde se enrolla la cuerda, rueda dentada grande en
// el tambor y piñón en el eje de las manivelas; dos manivelas a 180°, una a cada lado (las mueven dos obreros).
function geoRueda(r, n, w, rad = true) {
  const s = new THREE.Shape(), h = 0.022 * Math.max(0.5, r / 0.4) * 0.9;
  for (let i = 0; i < n; i++) {
    const a0 = i * 2 * PI / n, da = 2 * PI / n;
    const pts = [[r - h, a0], [r - h, a0 + da * 0.15], [r + h * 0.6, a0 + da * 0.3], [r + h * 0.6, a0 + da * 0.55], [r - h, a0 + da * 0.7]];
    pts.forEach(([rr, a], j) => { const x = rr * Math.cos(a), y = rr * Math.sin(a); (i === 0 && j === 0) ? s.moveTo(x, y) : s.lineTo(x, y); });
  }
  s.closePath();
  if (rad && r > 0.2) for (let k = 0; k < 6; k++) {
    const a0 = k * PI / 3 + 0.12, a1 = (k + 1) * PI / 3 - 0.12, r0 = 0.085, r1 = r - h - 0.035, p = new THREE.Path();
    p.moveTo(r0 * Math.cos(a0 + 0.1), r0 * Math.sin(a0 + 0.1));
    for (let i = 0; i <= 8; i++) { const a = lerp(a0, a1, i / 8); p.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)); }
    p.lineTo(r0 * Math.cos(a1 - 0.1), r0 * Math.sin(a1 - 0.1)); p.closePath(); s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 2 });
  g.translate(0, 0, -w / 2);
  return g;
}
function cabrestante(G) {
  const C = new THREE.Group(); C.name = 'cabrestante'; G.add(C);
  const H = [];
  const pata = (x, za, zb, yb) => {     // pata de hierro de (za, 0) a (zb, yb) en el plano x
    const d = V(0, yb, zb - za), L = d.length(), g = caja(0.05, L, 0.075, 0.008);
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.atan2(zb - za, yb)));
    H.push(pon(g, x, Y1 + yb / 2, (za + zb) / 2));
  };
  for (const s of [-1, 1]) {
    const x = s * 0.62;
    pata(x, -12.15, -12.75, 1.15); pata(x, -13.5, -12.9, 1.15);
    H.push(pon(caja(0.05, 0.07, 0.25, 0.008), x, Y1 + 1.15, -12.825));
    H.push(pon(caja(0.05, 0.06, 1.1, 0.006), x, Y1 + 0.3, -12.82));
    for (const z of [-12.15, -13.5]) H.push(pon(caja(0.14, 0.025, 0.2, 0.004), x, Y1 + 0.0125, z));
    H.push(pon(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 18).rotateZ(PI / 2), x, TOR.y, TOR.z));
    H.push(pon(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 18).rotateZ(PI / 2), x, TOR.yc, TOR.zc));
  }
  for (const [y, z] of [[Y1 + 0.3, -12.82], [Y1 + 1.15, -12.825]]) H.push(pon(new THREE.CylinderGeometry(0.016, 0.016, 1.24, 8).rotateZ(PI / 2), 0, y, z));
  const fr = new THREE.Mesh(fusiona(H), M.hierro); C.add(fr);
  // tambor (gira): madera con dos aros de hierro y valonas; la rueda grande en x = 0,545
  const T = new THREE.Group(); T.position.set(0, TOR.y, TOR.z); C.add(T);
  const tam = new THREE.CylinderGeometry(TOR.r, TOR.r, 1.0, 32, 1).rotateZ(PI / 2); uvVeta(tam, 0.8, 'x');
  T.add(new THREE.Mesh(tam, M.viga));
  const TH = [new THREE.CylinderGeometry(0.03, 0.03, 1.34, 12).rotateZ(PI / 2)];
  for (const s of [-1, 1]) { TH.push(pon(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 36).rotateZ(PI / 2), s * 0.515, 0, 0)); TH.push(pon(new THREE.TorusGeometry(TOR.r + 0.004, 0.008, 6, 36).rotateY(PI / 2), s * 0.45, 0, 0)); }
  TH.push(pon(geoRueda(TOR.rg, 54, 0.045).rotateY(PI / 2), 0.565, 0, 0));
  T.add(new THREE.Mesh(fusiona(TH), M.hierro));
  // eje de las manivelas (gira) con el piñón y las dos manivelas a 180°
  const K = new THREE.Group(); K.position.set(0, TOR.yc, TOR.zc); C.add(K);
  const KH = [new THREE.CylinderGeometry(0.024, 0.024, 1.52, 12).rotateZ(PI / 2), pon(geoRueda(TOR.rp, 12, 0.05, false).rotateY(PI / 2), 0.565, 0, 0)];
  for (const s of [-1, 1]) KH.push(pon(caja(0.035, TOR.rc + 0.07, 0.06, 0.01), s * 0.72, s * TOR.rc / 2, 0));
  const KW = [];
  for (const s of [-1, 1]) KW.push(pon(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 12).rotateZ(PI / 2), s * 0.88, s * TOR.rc, 0));
  K.add(new THREE.Mesh(fusiona(KH), M.hierro));
  const kw = new THREE.Mesh(fusiona(KW), M.viga); K.add(kw);
  sombras(C, false);       // (arriba, en x = 0, tampoco llega el sol)
  return { C, T, K };
}
// puño de la manivela s (±1) en el mundo para un giro a del eje
const asaManivela = (s, a, x) => V(x ?? s * 0.88, TOR.yc + s * TOR.rc * Math.cos(a), TOR.zc + s * TOR.rc * Math.sin(a));

// ------------------------------------------------------------------ POLVO Y ASTILLAS
const NPOLVO = 64, NAST = 60, NSUBE = 12;
// El aire que sale de debajo del bastidor levanta el serrín a ras de suelo por los cuatro lados (y algo sube de las tablas rotas del medio):
// bocanadas que se abren hacia fuera, crecen y se aclaran. Color de polvo (no blanco): no brilla en la penumbra de la nave.
function polvo(G) {
  const tex = [texPolvo(4), texPolvo(11)], L = [];
  for (let i = 0; i < NPOLVO; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex[i % 2], transparent: true, depthWrite: false, opacity: 0, color: 0xa99b86 }));
    m.renderOrder = 20; m.visible = false; G.add(m);
    // lados: delante (+z, hacia la cámara) la mitad; derecha, izquierda y detrás; una de cada siete sube del medio
    const centro = i % 7 === 0, q = rnd(i * 1.3), lado = q < 0.45 ? 2 : q < 0.65 ? 0 : q < 0.85 ? 1 : 3, u = rnd(i * 2.9) * 2 - 1;
    const [px, pz, nx, nz] = centro ? [(rnd(i * 1.7) - 0.5) * 0.8, (rnd(i * 2.1) - 0.5) * 0.5, 0, 0]
      : lado === 0 ? [1.0, u * 0.85, 1, 0] : lado === 1 ? [-1.0, u * 0.85, -1, 0] : lado === 2 ? [u * 0.95, 0.9, 0, 1] : [u * 0.95, -0.9, 0, -1];
    L.push({ m, px, pz, nx: nx + (rnd(i * 3.3) - 0.5) * 0.8, nz: nz + (rnd(i * 3.7) - 0.5) * 0.8, v: lerp(1.2, 3.6, rnd(i * 4.3)),
      y0: centro ? 0.4 : lerp(0.08, 0.3, rnd(i * 6.1)), vy: centro ? lerp(0.5, 1.1, rnd(i * 7.9)) : lerp(0.1, 0.45, rnd(i * 7.9)),
      s0: lerp(0.3, 0.6, rnd(i * 5.5)), s1: lerp(1.5, 3.0, rnd(i * 8.8)), d: rnd(i * 9.9) * 0.05, rot: rnd(i * 3.3) * 6 });
  }
  // la bocanada que sube por el hueco (el aire que saca la plataforma al estrellarse): la cámara, que baja, se mete en ella
  const sube = [];
  for (let i = 0; i < NSUBE; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex[(i + 1) % 2], transparent: true, depthWrite: false, opacity: 0, color: 0xb3a691 }));
    m.renderOrder = 21; m.visible = false; G.add(m);
    sube.push({ m, px: (rnd(i * 4.7) - 0.5) * 1.6, pz: (rnd(i * 5.3) - 0.5) * 1.4, y0: lerp(0.4, 1.4, rnd(i * 6.1)), vy: lerp(3.0, 6.5, rnd(i * 7.3)),
      s0: lerp(0.5, 0.9, rnd(i * 8.1)), s1: lerp(2.2, 3.6, rnd(i * 9.7)), d: 0.04 + rnd(i * 2.2) * 0.12, rot: rnd(i * 1.9) * 6 });
  }
  // velo final (delante de la cámara)
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texPolvo(7), transparent: true, depthWrite: false, depthTest: false, opacity: 0, color: 0xd8cfbf }));
  velo.renderOrder = 25; velo.frustumCulled = false; velo.visible = false; G.add(velo);
  // con exposición 1,6 y tone mapping Neutral, 0xdbd3c3 sale (243, 234, 217): el mismo crema con que empieza «muelle» (freno.js)
  const velo2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xdbd3c3, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
  velo2.renderOrder = 26; velo2.frustumCulled = false; velo2.visible = false; G.add(velo2);
  return { L, sube, velo, velo2 };
}
function astillas(G) {
  const g = fusiona([caja(1, 1, 1)]);
  const m = new THREE.InstancedMesh(g, M.astilla, NAST); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; G.add(m);
  const L = [];
  for (let i = 0; i < NAST; i++) {
    const tabla = ROTAS[i % ROTAS.length], lado = rnd(i * 7.7) < 0.5 ? -1 : 1;
    L.push({ x: -0.8 + 0.2 * tabla + (rnd(i * 1.9) - 0.5) * 0.16, z: (rnd(i * 2.7) - 0.5) * 0.12, l: lerp(0.04, 0.26, rnd(i * 3.1) ** 2), w: lerp(0.008, 0.03, rnd(i * 4.4)), e: lerp(0.004, 0.012, rnd(i * 5.2)),
      vx: (rnd(i * 6.6) - 0.5) * 3.2, vz: lado * lerp(0.6, 3.4, rnd(i * 8.3)), vy: lerp(1.0, 3.6, rnd(i * 9.1)), w1: (rnd(i * 1.1) - 0.5) * 40, w2: (rnd(i * 2.2) - 0.5) * 30, dl: rnd(i * 3.9) * 0.05 });
  }
  // ninguna se queda encima del bastidor (durmientes, largueros, guías): o debajo de las tablas del medio o en el suelo, fuera
  for (const [i, a] of L.entries()) {
    const tl = (a.vy + Math.sqrt(a.vy * a.vy + 2 * GRAV * (0.02 + PL.base - 0.01))) / GRAV, k = tl + 0.08, r = a.l / 2 + 0.02;
    const xf = a.x + a.vx * k, zf = a.z + a.vz * k;
    const dentro = Math.abs(xf) < 0.85 - r && Math.abs(zf) < 0.74 - r;
    if (!dentro && Math.abs(zf) < 0.9 + r && Math.abs(xf) < 1.25 + r) a.vz = (Math.sign(a.vz || 1) * (1.0 + r + rnd(i * 4.9) * 0.4) - a.z) / k;
  }
  return { m, L };
}

// ------------------------------------------------------------------ LUCES
const DSOL = V(0.80, -0.42, 0.42).normalize();     // hacia donde va la luz del sol (entra por las ventanas de la izquierda)
function luces(G) {
  const sol = new THREE.DirectionalLight(0xffe6c4, 5.0);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  const c = sol.shadow.camera; c.near = 1; c.far = 70; c.left = c.bottom = -9; c.right = c.top = 9; c.updateProjectionMatrix();
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.025;
  G.add(sol, sol.target);
  return { sol };
}
// la sombra del sol cubre la nave entera, siempre igual (la cámara no corta: una caja que se moviera haría temblar las sombras). En el
// espacio de la luz (ejes de su cámara: derecha R, arriba U) la nave (x ±8, y 0…9,3, z −20…6) ocupa 30,4 × 19,5 m alrededor de (0, 4,65, −7)
const SOLC = V(0, 4.65, -7), SOLB = { r: 15.4, u: 9.9 };
function solNave(L) {
  if (L.fija) return;
  L.sol.target.position.copy(SOLC); L.sol.position.copy(SOLC).addScaledVector(DSOL, -40);
  const c = L.sol.shadow.camera; c.left = -SOLB.r; c.right = SOLB.r; c.bottom = -SOLB.u; c.top = SOLB.u; c.near = 1; c.far = 85; c.updateProjectionMatrix();
  L.sol.target.updateMatrixWorld(); L.sol.updateMatrixWorld(); L.fija = true;
}

// ------------------------------------------------------------------ GENTE (gente.js si ya está; si no, provisional)
// Otis delante del hueco, a la izquierda, mirando la plataforma; al caer, recula hacia +z (hacia la cámara de la caída). w2 detrás del
// hueco, a la derecha (se ve al fondo en «otis»); recula alejándose.
const OTIS = { x: 0.7, z: -6.1, yaw: Math.atan2(-0.7, -1.9) }, W1 = { x: -1.95, z: -6.05, yaw: Math.atan2(1.95, -1.95) };
// dos obreros detrás del hueco, mirándolo (se ven desde arriba cuando la plataforma cae; reculan)
const W2 = { x: -1.75, z: -10.6, yaw: Math.atan2(1.75, 2.6) }, W6 = { x: 1.55, z: -10.35, yaw: Math.atan2(-1.55, 2.35) };
async function gente(S, G) {
  let GE = null;
  try { GE = await import('./gente.js'); if (!(GE.cargarGente && GE.otis && GE.obrero)) GE = null; } catch (e) { console.error('ERROR(info) fabrica: gente.js aún no', e); GE = null; }
  let mk;
  if (GE) { await GE.cargarGente(S); mk = { otis: o => GE.otis(S, o), obrero: o => GE.obrero(S, o) }; }
  else {
    await S.R.cargarCuerpos(['hombre', 'hombre_ancho']);
    const RG = S.R.RG || { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };
    const prov = (o = {}) => {
      const mats = { piel: S.R.tela({ color: 0xc99a7c, rough: 0.6 }), camisa: S.R.tela({ color: o.otis ? 0xe4dfd2 : 0xcfc4ad }), pantalon: S.R.tela({ color: 0x3a3632 }), botas: S.R.tela({ color: 0x201a14, rough: 0.5 }) };
      const vestir = (i, x, y, z, reg) => reg === RG.head || reg === RG.neck || reg === RG.hand || reg === RG.eye ? ['piel', 0, 1, 1] : reg === RG.foot ? ['botas', 0.006, 1, 1] : reg >= RG.thigh ? ['pantalon', 0.004, 1, 1] : ['camisa', 0.004, 1, 1];
      return S.R.persona(o.otis ? 'hombre_ancho' : 'hombre', mats, vestir).posar('depie');
    };
    mk = { otis: o => prov({ ...o, otis: true }), obrero: o => prov(o) };
  }
  // (solo echan sombra los que pueden pisar una mancha de sol de las ventanas, x < −1,3: los demás no la proyectarían en nada que se vea)
  const nueva = (f, o, x, y, z, yaw, sol = false) => { const p = f(o); p.G.position.set(x, y, z); p.G.rotation.y = yaw; G.add(p.G); p.G.traverse(m => { if (m.isMesh) { m.castShadow = sol; m.receiveShadow = true; } }); return p; };
  const Pp = {
    otis: nueva(mk.otis, { levita: false }, OTIS.x, 0, OTIS.z, OTIS.yaw),
    w1: nueva(mk.obrero, { seed: 21, gorra: true, chaleco: true, remangado: true }, W1.x, 0, W1.z, W1.yaw, true),
    w2: nueva(mk.obrero, { seed: 33, gorra: true, chaleco: false, delantal: true }, W2.x, 0, W2.z, W2.yaw, true),
    w3: nueva(mk.obrero, { seed: 45, gorra: true, chaleco: true, remangado: true }, 0.86, Y1, -13.62, 0),
    w4: nueva(mk.obrero, { seed: 57, gorra: false, chaleco: false, remangado: true }, -0.86, Y1, -13.62, 0),
    w5: nueva(mk.obrero, { seed: 69, gorra: true, delantal: true, chaleco: false }, 4.72, 0, -0.75, -PI / 2),
    w6: nueva(mk.obrero, { seed: 81, gorra: true, chaleco: true }, W6.x, 0, W6.z, W6.yaw),
  };
  return { Pp, provisional: !GE };
}

// ------------------------------------------------------------------ LA CUERDA EN SU SITIO
// Tramo vertical del ojo de la plataforma a la polea (se estira con la subida), vuelta por la polea, diagonal al tambor del torno y vueltas
// enrolladas; la gaza atada al cáncamo de la plataforma. La textura corre a la velocidad de la cuerda. YBRK: altura del punto que se rompe.
const YBRK = 7.0;
function cuerdaBuild(S, G, CU, PT) {
  const mat = CU.materialCuerda(S).clone();          // copia: no se toca el material compartido de freno.js
  // tramo vertical (se rehace cada fotograma de la altura del ojo a la polea; s0 = 0 en el ojo: el trenzado sube con la plataforma)
  const mA = CU.tuboCuerda(S, [V(0, 4, HZ), V(0, 5, HZ), V(0, 6, HZ)], RC); mA.material = mat; mA.castShadow = true; mA.receiveShadow = true;
  G.add(mA);
  // tangente exterior de arriba entre la polea y el tambor, en el plano (z, y)
  const c1 = [POL.z, POL.y], r1 = POL.rr, c2 = [TOR.z, TOR.y], r2 = TOR.r + RC;
  const dz = c2[0] - c1[0], dy = c2[1] - c1[1], D = Math.hypot(dz, dy), ux = dz / D, uy = dy / D, ga = Math.acos((r1 - r2) / D);
  const nz = ux * Math.cos(ga) + uy * Math.sin(ga), ny = -ux * Math.sin(ga) + uy * Math.cos(ga), fn = Math.atan2(ny, nz);
  const pts = [];
  for (let i = 0; i <= 14; i++) { const a = fn * i / 14; pts.push(V(0, c1[1] + r1 * Math.sin(a), c1[0] + r1 * Math.cos(a))); }
  const T2 = V(0, c2[1] + r2 * ny, c2[0] + r2 * nz);
  for (let i = 1; i < 6; i++) pts.push(pts[14].clone().lerp(T2, i / 6));
  const NV = 11;
  for (let i = 0; i <= NV * 18; i++) { const a = fn + i * 2 * PI / 18; pts.push(V(-i / 18 * 2 * RC * 1.02, c2[1] + r2 * Math.sin(a), c2[0] + r2 * Math.cos(a))); }
  const mB = CU.tuboCuerda(S, pts, RC); mB.material = mat; mB.castShadow = true; mB.receiveShadow = true; G.add(mB);   // s0 = largo del tramo vertical: el trenzado sigue sin salto
  // gaza en el cáncamo (círculo en el plano y-z, enlazado con la anilla de hierro) y su ligada de bramante embreado
  const yg = PL.alto + 0.285, gz = [];
  for (let i = 0; i <= 24; i++) { const a = PI / 2 + i * 2 * PI / 24; gz.push(V(0, yg + 0.05 * Math.sin(a), 0.05 * Math.cos(a) * 0.82)); }
  const mG = CU.tuboCuerda(S, gz, RC * 0.92); mG.material = mat; PT.P.add(mG);
  const lig = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0x2a221a, roughness: 0.75 }));
  lig.position.set(0, yg + 0.06, 0); PT.P.add(lig); sombras(lig);
  // el trozo que queda atado a la plataforma después de la rotura (se rehace cada fotograma)
  const mS = CU.tuboCuerda(S, [V(0, 0, 0), V(0, 0.15, 0), V(0, 0.3, 0)], RC); mS.material = mat; mS.visible = false; PT.P.add(mS); mS.castShadow = true;
  return { mat, mA, mB, ptsB: pts, mG, mS, CU };
}
// trozo que queda atado al ojo tras la rotura (≈ 30 cm): tieso mientras cae (se cimbrea); tras el golpe se dobla por la gaza y cae como un
// palo hacia +x hasta apoyar la punta en el travesaño, con un rebote pequeño
function trozoCuerda(S, CR, ts, tImp) {
  const L = YBRK - (YSNAP + OJO), pts = [], tI = ts - tImp, n = 10;
  const f = tI <= 0 ? 0 : tI < 0.28 ? (tI / 0.28) ** 2 : 1 - 0.07 * Math.sin(PI * cl((tI - 0.28) / 0.12));
  const Phi = 2.23 * f, a0 = 0;          // (recto hasta el golpe, como los cabos a los que sustituye)
  pts.push(V(0, OJO, 0));
  for (let i = 1; i <= n; i++) {
    const s = L * (i - 0.5) / n, ang = Phi * sm(s, 0, 0.07) + a0 * i / n, stp = L / n;
    const q = pts[i - 1].clone().add(V(Math.sin(ang) * stp, Math.cos(ang) * stp, 0));
    q.y = Math.max(q.y, PL.alto + 0.15 + RC * 0.95);
    pts.push(q);
  }
  CR.mS.userData.actualizar(pts, RC);
  CR.mS.visible = true;
}

// ------------------------------------------------------------------ LA CUERDA MUY DE CERCA: tres cabos que se rompen uno a uno
// Cada cabo es una hélice (radio a alrededor del eje de la cuerda, paso LAY) con su grueso; dos trozos por cabo (debajo y encima del punto
// de rotura s = 0), que se separan cuando el cabo se parte. Fibras: pelusa del cáñamo, hilos que saltan en el cuello y escobillas en los
// cabos rotos; al partirse la cuerda, un estallido de fibras.
const RCAB = RC * 0.52, ACAB = RC - RCAB * 0.93, VENT = 0.42, NSEG = 150, NRAD = 10;
const ROMPE = [[0.20, 0.44], [0.44, 0.68], [0.68, 0.92]];       // (s de «cae») cuándo se rompe cada cabo; el último, en «rompía»
function cabos(S, G, CU) {
  const C = new THREE.Group(); C.name = 'cabos'; C.visible = false; C.position.set(0, 0, HZ); G.add(C);
  const tx = texCabo(), mat = new THREE.MeshStandardMaterial({ map: tx.map, normalMap: tx.normal, roughness: 0.93, normalScale: new THREE.Vector2(0.9, 0.9) });
  mat.map.repeat.set(1, 1.104 / 0.04); mat.normalMap.repeat.set(1, 1.104 / 0.04);
  const piezas = [];
  for (let k = 0; k < 3; k++) for (const lado of [-1, 1]) {
    const g = new THREE.BufferGeometry(), nv = (NSEG + 1) * (NRAD + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
    const idx = []; for (let i = 0; i < NSEG; i++) for (let j = 0; j < NRAD; j++) { const a = i * (NRAD + 1) + j, b = a + NRAD + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; C.add(m);
    piezas.push({ k, lado, g, m });
  }
  const NF = 420, fib = CU.fibras ? CU.fibras(S, NF) : cuerdaProv.fibras(S, NF);
  if (fib.material && fib.material.color) fib.material = fib.material.clone();
  fib.frustumCulled = false; C.add(fib);
  return { C, piezas, fib, NF };
}
// centro, tangente y radial del cabo k en s (eje de la cuerda vertical, s hacia arriba desde el punto que se rompe), con el giro de
// destrenzado tw. Colchado a la derecha y con la misma fase que los lóbulos del tubo de freno.js (s0 = 0 en el ojo): en la polea, donde
// los cabos se juntan con el tubo, la cuerda sigue sin salto
const SOJO = YBRK - YSNAP - OJO;         // del ojo al punto que se rompe (m de cuerda)
function heliceCabo(k, s, tw = 0) {
  const th = 2 * PI * (s + SOJO) / LAY + 2 * PI * k / 3 + tw, w = 2 * PI / LAY;
  const R = V(Math.cos(th), 0, -Math.sin(th)), T = V(-ACAB * w * Math.sin(th), 1, -ACAB * w * Math.cos(th)).normalize();
  return { c: R.clone().multiplyScalar(ACAB), T, R };
}
const _m = new THREE.Matrix4(), _Y = V(0, 1, 0), _p1 = V(0, 0, 0);
const GRF = 0.3;              // grosor de las fibras sueltas (× 0,6 mm de radio en freno.js): pelo de cáñamo de ≈ 0,35 mm
function fibra(im, i, p, d, l) { im.userData.fibra(i, p, l <= 1e-4 ? p : _p1.copy(p).addScaledVector(d, l), GRF); }
// el tramo vertical de la cuerda entero (del ojo de la plataforma a la polea) son los tres cabos: así la cuerda es la misma de lejos y de
// cerca, sin cambiar de malla. tc: segundos de «cae» (negativo = aún en «fabrica»); la cuerda sube con el torno; yRef: altura de s = 0.
// Tras la rotura, el trozo de arriba sale disparado hacia la polea y el de abajo cae con la plataforma (hasta el golpe: luego es mS).
const yArriba = ts => ts <= 0 ? 0 : 0.55 * (1 - Math.exp(-ts / 0.05)) + 2.2 * ts;
function cabosEn(CB, tc, rp, bajoVisible = true) {
  const ts = tc - rp;
  const yUp = yArriba(ts);                                                             // el trozo de arriba sale disparado hacia arriba
  const yDn = ts <= 0 ? 0 : -(0.5 * GRAV * ts * ts - VSUBE * ts);                     // el de abajo cae con la plataforma
  const yRef = YBRK + VSUBE * Math.min(ts, 0);
  const sTop = POL.y - yRef - yUp, sBot = -SOJO + 0.004;                               // arriba, la tangente de la polea; abajo, dentro de la ligada
  for (const pz of CB.piezas) {
    const [b0, b1] = ROMPE[pz.k], p = sm(tc, b0, b1), roto = tc >= b1;
    const tRot = Math.max(0, tc - b1), gap = roto ? 0.004 + 0.012 * sm(tRot, 0, 0.08) : 0;
    const off = pz.lado < 0 ? yDn : yUp;
    const s0 = pz.lado < 0 ? sBot : gap / 2, s1 = pz.lado < 0 ? -gap / 2 : sTop;
    pz.m.visible = pz.lado < 0 ? bajoVisible : s1 - s0 > 0.01;
    if (!pz.m.visible) continue;
    const pos = pz.g.attributes.position.array, nor = pz.g.attributes.normal.array, uv = pz.g.attributes.uv.array;
    for (let i = 0; i <= NSEG; i++) {
      const s = lerp(s0, s1, i / NSEG), dEnd = pz.lado < 0 ? s1 - s : s - s0;
      // destrenzado del cabo cerca de su punta rota; cuello antes de romperse; punta deshilachada (más fina)
      const tw = roto ? -0.9 * Math.exp(-dEnd / 0.02) * pz.lado * sm(tRot, 0, 0.1) : 0;
      const { c, T, R } = heliceCabo(pz.k, s, tw);
      let r = RCAB * (1 - 0.5 * p * Math.exp(-((s / 0.016) ** 2)) * (roto ? 0 : 1));
      if (roto) r *= lerp(0.35, 1, sm(dEnd, 0, 0.025));
      if (roto && ts > 0) { const ab = sm(ts, 0, 0.12) * Math.exp(-dEnd / 0.03) * 0.006; c.addScaledVector(R, ab); }    // las puntas se abren
      const B = new THREE.Vector3().crossVectors(T, R);
      for (let j = 0; j <= NRAD; j++) {
        const a = j / NRAD * 2 * PI, n = R.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)), q = (i * (NRAD + 1) + j);
        pos[q * 3] = c.x + n.x * r; pos[q * 3 + 1] = yRef + off + s + c.y + n.y * r; pos[q * 3 + 2] = c.z + n.z * r;
        nor[q * 3] = n.x; nor[q * 3 + 1] = n.y; nor[q * 3 + 2] = n.z;
        uv[q * 2] = j / NRAD; uv[q * 2 + 1] = s + (pz.k * 0.37);
      }
    }
    pz.g.attributes.position.needsUpdate = true; pz.g.attributes.normal.needsUpdate = true; pz.g.attributes.uv.needsUpdate = true;
    pz.g.computeBoundingSphere();
  }
  // fibras: 0–149 pelusa; 150–329 cuello y escobillas (60 por cabo); 330–419 estallido
  const im = CB.fib;
  for (let i = 0; i < 150; i++) {
    const s = (rnd(i * 1.37) * 2 - 1) * VENT * 0.6, k = i % 3, lado = s < 0 ? -1 : 1, off = lado < 0 ? yDn : yUp;
    if (s < sBot + 0.01 || s > sTop - 0.01 || (lado < 0 && !bajoVisible)) { fibra(im, i, V(), _Y, 0); continue; }
    const { c, T, R } = heliceCabo(k, s, rnd(i * 4.1) * 1.6 - 0.8);
    const base = c.clone().addScaledVector(R, RCAB * 0.9); base.y += yRef + off + s;
    const d = R.clone().multiplyScalar(0.7).addScaledVector(T, lerp(0.4, 1.2, rnd(i * 2.3))).add(V(0, 0, 0)).normalize();
    fibra(im, i, base, d, lerp(0.003, 0.011, rnd(i * 5.9)) * (rnd(i * 7.3) < 0.3 ? 1.8 : 1));
  }
  for (let k = 0; k < 3; k++) {
    const [b0, b1] = ROMPE[k], p = sm(tc, b0, b1), roto = tc >= b1, tRot = Math.max(0, tc - b1), gap = roto ? 0.004 + 0.012 * sm(tRot, 0, 0.08) : 0;
    for (let j = 0; j < 60; j++) {
      const i = 150 + k * 60 + j, lado = j % 2 ? 1 : -1, umbral = rnd(i * 3.3) * 0.95;
      const vis = roto ? 1 : sm(p, umbral, umbral + 0.08);
      if (vis <= 0 || (lado < 0 && !bajoVisible) || (lado > 0 && sTop - gap / 2 <= 0.01)) { fibra(im, i, V(), _Y, 0); continue; }
      const off = lado < 0 ? yDn : yUp, sE = roto ? lado * gap / 2 : (rnd(i * 6.1) - 0.5) * 0.02;
      const { c, T, R } = heliceCabo(k, sE, 0);
      const base = c.clone().addScaledVector(R, RCAB * (roto ? 0.2 + 0.5 * rnd(i * 8.1) : 0.6)).addScaledVector(T.clone().cross(R), (rnd(i * 9.7) - 0.5) * RCAB);
      base.y += yRef + off + sE;
      const abre = roto ? lerp(0.25, 0.85, rnd(i * 2.9)) * (0.5 + 0.5 * sm(tRot, 0, 0.12)) : lerp(0.6, 1.2, rnd(i * 2.9));
      const d = T.clone().multiplyScalar(lado * (roto ? 1 : 0.4)).addScaledVector(R, abre).add(V((rnd(i * 1.1) - 0.5) * 0.5, 0, (rnd(i * 1.9) - 0.5) * 0.5)).normalize();
      const l = (roto ? lerp(0.008, 0.028, rnd(i * 4.7)) : lerp(0.004, 0.016, rnd(i * 4.7))) * vis;
      fibra(im, i, base, d, l);
    }
  }
  for (let j = 0; j < 90; j++) {
    const i = 330 + j;
    if (ts <= 0) { fibra(im, i, V(), _Y, 0); continue; }
    const a = rnd(j * 2.7) * 2 * PI, v = lerp(0.4, 2.2, rnd(j * 3.9)), tau = 0.12, x = v * tau * (1 - Math.exp(-ts / tau));
    const p = V(Math.cos(a) * (RC + x), YBRK + (rnd(j * 5.3) - 0.5) * 0.02 + lerp(-0.6, 0.9, rnd(j * 6.7)) * x - 0.5 * ts * ts * 1.5, Math.sin(a) * (RC + x));
    const d = V(rnd(j * 7.1) - 0.5, rnd(j * 8.3) - 0.5, rnd(j * 9.9) - 0.5).applyAxisAngle(V(0, 1, 0), ts * 30 * rnd(j)).normalize();
    fibra(im, i, p, d, lerp(0.004, 0.012, rnd(j * 1.3)) * (1 - sm(ts, 0.25, 0.5)));
  }
  im.instanceMatrix.needsUpdate = true;
}

// ================================================================== BUILD
let P = null;
function alturaPlat(ts) {
  if (ts <= 0) return YSNAP + VSUBE * ts;
  if (ts < T_IMP) return YSNAP + VSUBE * ts - 0.5 * GRAV * ts * ts;
  return PL.base;
}
export async function build(S) {
  S_ = S;
  const t0 = performance.now();
  const G = new THREE.Group(); G.name = 'fabrica'; S.scene.add(G);
  materiales(S);
  const N = new THREE.Group(); G.add(N);
  naveMuros(N);
  const E = naveEstructura(N);
  N.traverse(o => { if (o.isMesh && !o.userData.vidrio) { o.castShadow = true; o.receiveShadow = true; } });
  camas(G); muebles(G);
  const TA = taller(G), PT = plataforma(G), CB = cabrestante(G);
  // la cuerda: la de freno.js si ya está
  let FR = null;
  try { FR = await import('./freno.js'); if (!(FR.tuboCuerda && FR.materialCuerda)) FR = null; } catch (e) { FR = null; }
  // lo que se usa de ella: rehacer la geometría (userData.actualizar con s0) y fibras con userData.fibra
  if (FR) { try { const t = FR.tuboCuerda(S, [V(0, 0, 0), V(0, 0.1, 0), V(0, 0.2, 0)], RC); if (!t.userData.actualizar) FR = null; t.geometry.dispose(); } catch (e) { FR = null; } }
  const fibrasFR = FR && FR.fibras ? (S2, n) => { const f = FR.fibras(S2, n); return f.userData.fibra ? f : cuerdaProv.fibras(S2, n); } : cuerdaProv.fibras;
  const CU = FR ? { tuboCuerda: FR.tuboCuerda, materialCuerda: FR.materialCuerda, fibras: fibrasFR } : cuerdaProv;
  const CR = cuerdaBuild(S, G, CU, PT), CA = cabos(S, G, CU);
  const L = luces(G);
  const GP = await gente(S, G);
  const PO = polvo(G), AS = astillas(PT.P);
  P = { G, N, E, L, TA, PT, CB, CR, CA, GP, PO, AS, fuente: { cuerda: FR ? 'freno.js' : 'provisional', gente: GP.provisional ? 'provisional' : 'gente.js' } };
  console.log(`ERROR(info) fabrica build ${(performance.now() - t0).toFixed(0)} ms · cuerda: ${P.fuente.cuerda} · gente: ${P.fuente.gente}`);
  return { G };
}

// ================================================================== ESTADO (todo lo que se mueve, en función de ts: segundos desde la rotura)
function estado(S, ts, rp = CAE.rompia) {
  const { TA, PT, CB, CR, CA } = P;
  const tc = ts + 10;
  for (const g of TA.giran) g.m.rotation[g.eje] = g.w * tc;
  M.correa.map.offset.y = EJE.w * EJE.rp * tc / 2;
  // plataforma
  const yP = alturaPlat(ts);
  PT.P.position.set(0, yP, HZ);
  const tI = ts - T_IMP;          // desde el golpe
  // tablas partidas y la máquina que rebota sobre sus patines
  tablasRotas(PT, tI <= 0 ? 0 : sm(tI, 0, 0.09), Math.max(0, tI));
  // (salta 6 cm y 1,4 cm, se ladea en el aire y cae plano, girada y corrida unos centímetros: los patines nunca bajan del tablero)
  let dy = 0, rz = 0, ry = 0, dz = 0;
  if (tI > 0) {
    const b1 = 0.22, b2 = 0.1, t1 = tI - 0.03;
    dy = t1 <= 0 ? 0 : t1 < b1 ? 0.06 * Math.sin(PI * t1 / b1) : t1 < b1 + b2 ? 0.014 * Math.sin(PI * (t1 - b1) / b2) : 0;
    rz = t1 > 0 && t1 < b1 ? 0.03 * Math.sin(PI * t1 / b1) : 0;
    ry = 0.04 * sm(tI, 0.03, 0.35); dz = 0.035 * sm(tI, 0.03, 0.35);
  }
  PT.MQ.position.set(0, 0.1 + dy, dz); PT.MQ.rotation.set(0, -PI / 2 + ry, rz);
  // cabrestante y polea (giran mientras la cuerda tira)
  const s = VSUBE * Math.min(ts, 0), rd = TOR.r + RC;
  CB.T.rotation.x = -s / rd; CB.K.rotation.x = s / rd * (TOR.rg / TOR.rp); P.E.polea.rotation.x = -s / POL.rr;
  // cuerda: el tramo vertical son los tres cabos (cabosEn); el tubo de freno.js da la vuelta a la polea y va al torno, con el trenzado en
  // fase con el de los cabos (s0 = metros de cuerda desde el ojo). El trozo atado a la plataforma: los cabos hasta el golpe; después, el tubo
  // que se dobla (a esa distancia ya no se distingue)
  CR.mA.visible = false;
  const yRef = YBRK + VSUBE * Math.min(ts, 0), sTop = Math.max(0, POL.y - yRef - yArriba(ts));
  CR.mB.visible = true; CR.mB.userData.actualizar(CR.ptsB, RC, { s0: sTop + SOJO });
  if (tI > 0) trozoCuerda(S, CR, ts, T_IMP); else CR.mS.visible = false;
  CA.C.visible = true; cabosEn(CA, ts + rp, rp, tI <= 0);
  return { yP, tI };
}

// ------------------------------------------------------------------ LA GENTE (todos a la vez y siempre en su sitio: la cámara no corta)
// ts: segundos desde la rotura (negativo antes). Otis y los obreros miran la plataforma colgada; al caer, reculan.
function posarGente(ts) {
  const Pp = P.GP.Pp;
  for (const k in Pp) Pp[k].G.visible = true;
  const tc = ts + 10;
  // Otis: mira arriba, a la máquina colgada (las manos a la espalda); al caer, da un paso atrás
  {
    const p = Pp.otis, atras = sm(ts, 0.3, 0.85) * 0.6;
    p.G.position.set(OTIS.x, 0, OTIS.z + atras); p.G.rotation.y = lerp(OTIS.yaw, PI, 0.6 * sm(ts, 0.3, 0.85));
    if (ts > 0.3 && ts < 0.95) p.posar('andando', { fase: -(ts - 0.3) * 1.5, cabeza: [0, -0.35] });
    else p.posar('mirar_arriba', { k: ts < 0 ? lerp(0.75, 0.95, sm(tc, 7.0, 9.0)) : 0.35, brazos: ts < 0 ? 'espalda' : 'abajo', giro: 0.0 });
  }
  // el capataz, a la izquierda del hueco, con los brazos cruzados
  {
    const p = Pp.w1, atras = sm(ts, 0.35, 0.9) * 0.8;
    p.G.position.set(W1.x - Math.sin(W1.yaw) * atras, 0, W1.z - Math.cos(W1.yaw) * atras); p.G.rotation.y = W1.yaw;
    if (ts > 0.35 && ts < 1.0) p.posar('andando', { fase: -(ts - 0.35) * 1.6 });
    else p.posar('mirar_arriba', { k: ts < 0 ? 0.6 : 0.2, brazos: 'cruzados' });
  }
  // detrás del hueco, dos obreros que miran la plataforma; al caer, se apartan
  for (const [k, Q, kk] of [['w2', W2, 0.4], ['w6', W6, 0.3]]) {
    const p = Pp[k], atras = sm(ts, kk, kk + 0.6) * 0.7;
    p.G.position.set(Q.x - Math.sin(Q.yaw) * atras, 0, Q.z - Math.cos(Q.yaw) * atras); p.G.rotation.y = Q.yaw;
    if (ts > kk && ts < kk + 0.7) p.posar('andando', { fase: -(ts - kk) * 1.6 });
    else p.posar('mirar_arriba', { k: ts < kk ? 0.55 : 0.15, brazos: k === 'w2' ? 'abajo' : 'cruzados' });
  }
  // el tornero, en su torno
  { const p = Pp.w5; p.G.position.set(4.72, 0, -0.75); p.G.rotation.y = -PI / 2; p.posar('sujetar', { manos: V(0.02, 1.02, 0.38), ancho: 0.3, cabeza: [0, 0.4] }); }
  // los del torno de manivela: las dos manos en el puño de su manivela, el cuerpo acompaña la vuelta
  for (const [k, sg] of [['w3', 1], ['w4', -1]]) {
    const p = Pp[k], a = P.CB.K.rotation.x, lean = 0.12 + 0.1 * Math.sin(a * sg + 0.4);
    p.posar('andando', { fase: 0.13 });
    p.girar('spine05', lean, 0, 0); p.girar('spine03', lean * 0.6, 0, 0);
    const o = p.G.position;
    for (const [lado, x] of [['R', sg * 0.79], ['L', sg * 0.95]]) {
      const h = asaManivela(sg, a, x).sub(o);              // mundo → cuerpo (los dos miran a +z: sin giro)
      const mano = sg > 0 ? lado : (lado === 'R' ? 'L' : 'R');      // +x es la izquierda del cuerpo
      p.ik(mano, h.clone().add(V(0, 0.01, -0.07)), V(mano === 'L' ? 1 : -1, -0.7, -0.3));
    }
    p.puño('L', 0.85); p.puño('R', 0.85);
  }
}

// ================================================================== LA CÁMARA: un solo recorrido para «fabrica» y «cae»
// T = segundos desde el principio de «fabrica» («cae» es T = 4,51 + tl). Puntos de paso: posición, rumbo (az: 0 = mirar a −z, −90° = a −x),
// inclinación (el: + arriba) y fov; entre ellos, curvas de Hermite con tangentes de Catmull-Rom (velocidad continua: ni esquinas ni parones).
// Un punto puede fijar su velocidad (v: m/s; w: °/s de az y el) para que el movimiento no empiece antes de tiempo.
//   0–0,55  sale de detrás de un pie derecho oscuro hacia la derecha: la nave a contraluz, cabeceros apilados y camas montadas («camas»)
//   0,55–2,0 gira hacia el hueco: Otis de espaldas a ≈ 3 m mirando la plataforma colgada («Elisha Otis»; el rótulo, de 1,16 a 2,15)
//   2,0–3,0 sube por delante de la plataforma (pasa por encima de Otis y por el hueco, a ≥ 0,35 m de la viga y del canto del suelo) con
//           la máquina en el cuadro («subir máquinas»); 3,0–4,02 sigue subiendo con la cuerda («colgadas») y llega frenando a ella («cuerda»)
//   4,02–5,43 la cuerda muy de cerca, casi quieta: los cabos se rompen; «rompía»
//   5,43–7,11 se inclina hacia abajo y baja por el hueco detrás de la plataforma que cae; el golpe; sigue hacia el polvo
const RUTA = [
  { T: -0.30, p: [3.28, 1.92, -1.62], az: -87.5, el: -6.0, fov: 50 },
  { T: 0.00, p: [3.28, 1.92, -1.98], az: -87.5, el: -6.0, fov: 50, v: [-0.05, -0.3, -1.5] },   // como al final de «rebobina»: a la derecha y algo abajo
  { T: 0.55, p: [3.20, 1.86, -2.62], az: -80.0, el: -5.0, fov: 50 },
  { T: 1.10, p: [2.62, 1.72, -3.02], az: -42.0, el: 3.0, fov: 51 },
  { T: 1.65, p: [2.10, 1.66, -3.20], az: -25.0, el: 7.0, fov: 52 },
  { T: 2.00, p: [1.87, 1.79, -3.65], az: -22.0, el: 10.0, fov: 52 },
  { T: 2.35, p: [1.42, 2.29, -4.55], az: -19.0, el: 20.0, fov: 51 },
  { T: 2.70, p: [0.78, 3.10, -6.05], az: -18.0, el: 29.0, fov: 50 },
  { T: 3.00, p: [0.30, 4.15, -6.68], az: -12.0, el: 14.0, fov: 50 },
  { T: 3.30, p: [0.12, 5.05, -6.82], az: -4.0, el: 18.0, fov: 48 },
  { T: 3.65, p: [-0.06, 5.95, -7.15], az: 10.0, el: 19.0, fov: 44 },
  { T: 4.02, p: [-0.27, 6.70, -7.58], az: 28.0, el: 13.0, fov: 38, v: [-0.2, 0.8, -0.4] },
  { T: 4.40, p: [-0.28, 6.86, -7.645], az: 34.0, el: 4.0, fov: 35 },
  { T: 4.75, p: [-0.27, 6.92, -7.66], az: 37.0, el: 0.0, fov: 34 },
  { T: 5.43, p: [-0.24, 7.02, -7.69], az: 38.0, el: -2.4, fov: 33, v: [0, 0.13, -0.01], w: [1, -15] },
  { T: 5.75, p: [-0.27, 6.86, -7.38], az: 28.0, el: -38.0, fov: 38 },
  { T: 6.05, p: [-0.28, 6.45, -7.10], az: 18.0, el: -64.0, fov: 44 },
  { T: 6.40, p: [-0.27, 5.62, -6.95], az: 14.0, el: -74.0, fov: 48 },
  { T: 7.11, p: [-0.22, 3.95, -7.05], az: 11.8, el: -72.2, fov: 52 },
  { T: 7.40, p: [-0.20, 3.25, -7.27], az: 12.8, el: -72.4, fov: 52 },
];
const RAD = PI / 180;
function tanRuta(i, get) {
  const K = RUTA, n = K.length;
  if (i === 0) return (get(K[1]) - get(K[0])) / (K[1].T - K[0].T);
  if (i === n - 1) return (get(K[n - 1]) - get(K[n - 2])) / (K[n - 1].T - K[n - 2].T);
  return (get(K[i + 1]) - get(K[i - 1])) / (K[i + 1].T - K[i - 1].T);
}
function hermiteRuta(T, get, getV) {
  const K = RUTA, n = K.length;
  let i = 0; while (i < n - 2 && K[i + 1].T < T) i++;
  const a = K[i], b = K[i + 1], h = b.T - a.T, u = cl((T - a.T) / h);
  const m0 = ((getV && getV(a)) ?? tanRuta(i, get)) * h, m1 = ((getV && getV(b)) ?? tanRuta(i + 1, get)) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * m1;
}
function camEn(T) {
  const p = V(0, 0, 0);
  for (let c = 0; c < 3; c++) p.setComponent(c, hermiteRuta(T, k => k.p[c], k => k.v ? k.v[c] : undefined));
  const az = hermiteRuta(T, k => k.az, k => k.w ? k.w[0] : undefined) * RAD, el = hermiteRuta(T, k => k.el, k => k.w ? k.w[1] : undefined) * RAD;
  const fov = hermiteRuta(T, k => k.fov);
  const d = V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  return { p, d, t: p.clone().add(d), fov };
}

// ================================================================== PLANOS
export function plano(S, nombre, tl, o = {}) {
  const L = P.L, m = o.m || {};
  const r = { entorno: 'taller', entornoOpc: { int: 0.55, fondo: 0x000000 }, rotulos: [], exposicion: 1.0, mb: 0 };
  const T = nombre === 'fabrica' ? tl : DUR_F + tl;           // los dos planos son un solo recorrido de cámara
  const rp = CAE.rompia, ts = T - DUR_F - rp;
  if (nombre === 'fabrica') r.fundido = 1 - sm(tl, 0.008, 0.04);    // el primer fotograma, negro del todo; luego el pie derecho lo tapa
  const st = estado(S, ts, rp);
  posarGente(ts);
  for (const d of [...P.PO.L, ...P.PO.sube]) d.m.visible = false; P.PO.velo.visible = false; P.PO.velo2.visible = false;
  P.AS.m.visible = false;
  const cam = S.cam, C = camEn(T);
  camara(S, C.p, C.t, C.fov, T > 3.6 && T < 5.9 ? 0.012 : 0.02, 120);
  solNave(L);
  // el HDRI de main.js va en scene.environment, y entonces three.js usa scene.environmentIntensity y no el envMapIntensity del material:
  // lo que mira hacia abajo (vigas, techos) y los pies derechos oscuros llevan el mapa como propio para recibir menos (si no, a ras se
  // ven azulados)
  const env = S.scene.environment, ei = r.entornoOpc.int;
  if (env) for (const [mt, k] of [[M.vigaT, 0.45], [M.techo, 0.3], [M.vigaO, 0.3]]) { if (mt.envMap !== env) { mt.envMap = env; mt.needsUpdate = true; } mt.envMapIntensity = ei * k; }
  // «• ELISHA OTIS»: arriba a la izquierda (por encima de la mitad de la pantalla) con una línea fina hasta su cabeza; se va antes de
  // «subir» (en 1,90–2,05), cuando la cámara empieza a subir y Otis sale por abajo
  const tE = m.elisha ?? 1.16, tS = m.subir ?? 2.42, tF = tS - 0.52;
  if (nombre === 'fabrica' && T > tE && T < tF + 0.15) {
    const op = sm(T, tE, tE + 0.14) * (1 - sm(T, tF, tF + 0.15)), Po = P.GP.Pp.otis;
    const cab = Po.mundo ? Po.mundo('head') : V(OTIS.x, 1.75, OTIS.z);
    r.rotulos.push({ txt: 'ELISHA OTIS', punto: true, alin: 'izq', op, pos: enPantalla(cam, -0.32, 0.34, 3.2), w: anchoPant(cam, 0.6, 3.2),
      linea: cab.clone().add(V(0, 0.17, 0)), lineaDesde: enPantalla(cam, -0.54, 0.255, 3.2) });
  }
  if (st.tI > 0) {
    // el golpe: astillas y polvo (a ras de suelo por los cuatro lados, y una bocanada que sube por el hueco)
    P.AS.m.visible = true; astillasEn(st.tI);
    polvoEn(cam, st.tI);
    // velo de polvo claro en los últimos 0,3 s (la cámara sigue bajando hacia el golpe)
    const fin = DUR_F + (nombre === 'cae' ? (o.dur ?? CAE.dur) : CAE.dur), v = sm(T, fin - 0.32, fin - 0.02);
    if (v > 0) {
      const V0 = P.PO.velo, V2 = P.PO.velo2;
      V0.visible = V2.visible = true;
      V0.position.copy(enPantalla(cam, 0, 0, 0.3)); V0.quaternion.copy(cam.quaternion); V0.scale.setScalar(anchoPant(cam, 2.6, 0.3) * 1.2);
      V0.material.opacity = sm(v, 0, 0.7);
      V2.position.copy(enPantalla(cam, 0, 0, 0.25)); V2.quaternion.copy(cam.quaternion); V2.scale.setScalar(anchoPant(cam, 3.0, 0.25) * 2);
      V2.material.opacity = sm(v, 0.3, 0.95);           // el último fotograma, polvo claro sin nada detrás (= el primero de «muelle»)
      r.exposicion = 1 + 0.6 * v;
    }
  }
  return r;
}
function astillasEn(tI) {
  const im = P.AS.m;
  P.AS.L.forEach((a, i) => {
    const t = Math.max(0, tI - a.dl);
    let x = a.x + a.vx * t, z = a.z + a.vz * t, y = 0.02 + a.vy * t - 0.5 * GRAV * t * t;
    const tl = (a.vy + Math.sqrt(a.vy * a.vy + 2 * GRAV * (0.02 + PL.base - 0.01))) / GRAV;     // cuándo llega al suelo (y del mundo = 0)
    let rx = a.w1 * t, ry = a.w2 * t;
    if (t > tl) { const tt = tl; x = a.x + a.vx * tt + a.vx * 0.08 * (1 - Math.exp(-(t - tl) * 8)); z = a.z + a.vz * tt + a.vz * 0.08 * (1 - Math.exp(-(t - tl) * 8)); y = -PL.base + a.e / 2 + 0.002; rx = 0; ry = a.w2 * tl; }
    if (tI < a.dl) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; }
    im.setMatrixAt(i, m4(x, y, z, ry, rx, 0).multiply(_m.makeScale(a.w, a.e, a.l)));
  });
  im.instanceMatrix.needsUpdate = true;
}
function polvoEn(cam, tI) {
  for (const d of P.PO.L) {
    const t = tI - d.d; if (t <= 0) continue;
    const tau = 0.35, x = d.v * tau * (1 - Math.exp(-t / tau)), s = lerp(d.s0, d.s1, 1 - Math.exp(-t / 0.45));
    const y = Math.max(d.y0 + d.vy * t, 0.32 * s);          // el centro sube al crecer: la bocanada no se corta contra el suelo
    d.m.visible = true;
    d.m.position.set(d.px + d.nx * x, y, HZ + d.pz + d.nz * x);
    d.m.quaternion.copy(cam.quaternion); d.m.rotateZ(d.rot + t * 0.3);
    d.m.scale.setScalar(s);
    d.m.material.opacity = 0.5 * sm(t, 0, 0.04) * (1 - 0.45 * sm(t, 0.4, 1.2));
  }
  for (const d of P.PO.sube) {
    const t = tI - d.d; if (t <= 0) continue;
    const tau = 0.5, y = d.y0 + d.vy * tau * (1 - Math.exp(-t / tau)), s = lerp(d.s0, d.s1, 1 - Math.exp(-t / 0.5));
    d.m.visible = true;
    d.m.position.set(d.px, y, HZ + d.pz);
    d.m.quaternion.copy(cam.quaternion); d.m.rotateZ(d.rot + t * 0.4);
    d.m.scale.setScalar(s);
    d.m.material.opacity = 0.55 * sm(t, 0, 0.1);
  }
}
