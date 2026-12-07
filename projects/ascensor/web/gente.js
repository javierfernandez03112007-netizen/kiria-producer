// «El ascensor de Otis»: LA GENTE DE 1854 (módulo compartido, no es una pieza con planos). Lo usan palacio.js y fabrica.js.
// Personas del kit de realismo (malla MakeHuman con esqueleto, ropa hinchando la piel por zonas con corte de bordes, telas con trama)
// vestidas de 1850 + mallas aparte pegadas a sus huesos (sombrero de copa, bombín, gorra, capota, falda de miriñaque, faldón de la
// levita, delantal, hacha). De cerca las caras son de maniquí: pensadas para verse a ≥ 3 m, de espaldas o de tres cuartos.
//
//   await cargarGente(S)                       → una vez, en el build de la pieza (cuerpos MakeHuman y medidas)
//   caballero(S, { seed, sombrero: 'copa'|'bombin'|false, barba: true|'otis'|'patillas'|'completa'|false, levita: true, cuerpo })
//   dama(S, { seed, chal: true|false, capota: true, color })
//   obrero(S, { seed, gorra: true, delantal: false, chaleco: true, remangado: false })
//   otis(S, { levita: true })                   → Elisha Otis (42 años, corpulento, barba recortada por la mandíbula sin bigote)
//                                                  levita: true = palacio (levita, chaleco, copa) · false = fábrica (mangas de camisa, chaleco)
//   ayudante(S, { seed })                       → obrero joven con un hacha de mango largo: p.hacha(k) (0 = levantada sobre el hombro
//                                                  derecho, 1 = golpe terminado) y p.userData.filo() → posición del filo en el mundo
//   multitud(S, { n, centro, radio, radioMin, puntos, mira, cerca, cercaDe, seed, sombras }) → THREE.Group;
//                                                  G.userData.animar(t, modo, opc) con modo 'mirar' | 'murmullo' | 'aplaudir' |
//                                                  'sombreros' | 'congelado' | 'susto' | 'andar'
//                                                  Los de lejos (horneados, ≈ 2 mil triángulos cada uno) NO dan sombra salvo sombras: true
//                                                  (los asientan manchas de contacto); los de cerca (personas de verdad) sí.
//   El hacha: el filo toca algo delante del pecho hacia k ≈ 0,55–0,65 (mango horizontal); filo() da el punto en cada k.
// Todas devuelven la Persona del kit (p.G, p.posar(nombre, o), p.ik, p.apuntar, p.pegar, p.puño, p.mundo) con p.sombrero (la malla del
// sombrero, o null). Poses nuevas (además de las del kit; todas continuas en su fase o k, sin saltos):
//   'mirar_arriba' { k, brazos: 'abajo'|'cruzados'|'espalda'|'juntas'|'pecho' } · 'aplaudir' { fase, alto } · 'sombrero_en_alto' { k, fase }
//   'quitarse_sombrero' { k, final: 'alto'|'pecho' } · 'tirar_cuerda' { fase, cuerda: Vector3 (punto de la cuerda, espacio del cuerpo) }
//   'señalar_arriba' { k, hacia } · 'manos_boca' { k } · 'hacha' { k } (solo el ayudante)
// Opciones comunes: cabeza: [giro, inclinación], suelo (altura del suelo en el espacio del cuerpo), peso.
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const n3 = (x, y, z) => V(x, y, z).normalize();
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;
const CACHE = new URL('../../../bomberados/plantillas/realismo/cache/', import.meta.url).href;
const RG = { head: 0, neck: 1, torso: 2, uarm: 3, farm: 4, hand: 5, thigh: 6, shin: 7, foot: 8, eye: 9 };
const CUERPOS = ['hombre', 'hombre_ancho', 'hombre_alto', 'mujer'];
let LOD = 0;            // al hornear la multitud de lejos: mallas aparte con menos detalle

let K = null;            // el kit de realismo (S.R)
const CU = {};           // datos de cada cuerpo (posiciones, normales, regiones, huesos y medidas), para medir y ajustar la ropa

// ------------------------------------------------------------------ CARGA
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export async function cargarGente(S) {
  K = S.R;
  await S.R.cargarCuerpos(CUERPOS);
  await Promise.all(CUERPOS.map(async n => {
    if (CU[n]) return;
    const d = await (await fetch(`${CACHE}mh_${n}.json`)).json();
    const C = { nombre: n, H: d.altura, nv: d.nv, pos: dec(d.pos, Float32Array), nor: dec(d.nor, Float32Array), reg: dec(d.reg, Uint8Array) };
    C.hb = {}; d.huesos.forEach((b, i) => { C.hb[b.n] = { ...b, i }; });
    C.L = medidas(C); CU[n] = C;
  }));
}
// medidas del cuerpo (en reposo, metros): alturas de cuello, cintura, cadera… y la forma de la cabeza para los sombreros
function medidas(C) {
  const Y = b => C.hb[b].h[1], P = C.pos, reg = C.reg;
  let top = -1, cz = 0, nh = 0;
  for (let i = 0; i < C.nv; i++) if (reg[i] === RG.head) { top = Math.max(top, P[i * 3 + 1]); cz += P[i * 3 + 2]; nh++; }
  cz /= nh;
  // sección de la cabeza a una altura (para el sombrero): semiejes y centro en z
  const seccion = (y, h = 0.006) => {
    let x0 = 1, x1 = -1, z0 = 1, z1 = -1;
    for (let i = 0; i < C.nv; i++) if (reg[i] === RG.head && Math.abs(P[i * 3 + 1] - y) < h) { x0 = Math.min(x0, P[i * 3]); x1 = Math.max(x1, P[i * 3]); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); }
    return { a: (x1 - x0) / 2, b: (z1 - z0) / 2, z: (z1 + z0) / 2 };
  };
  const cab = seccion(top - 0.072);
  // columna del cuello (por encima de la base, los cuellos y el corbatín van solo dentro de esta elipse; fuera, los hombros)
  let nx = 0, nz0 = 1, nz1 = -1;
  for (let i = 0; i < C.nv; i++) { const y = P[i * 3 + 1]; if (reg[i] === RG.neck && y > Y('neck01') + 0.005 && y < Y('neck01') + 0.03) { nx = Math.max(nx, Math.abs(P[i * 3])); nz0 = Math.min(nz0, P[i * 3 + 2]); nz1 = Math.max(nz1, P[i * 3 + 2]); } }
  const col = { z: (nz0 + nz1) / 2, a: nx + 0.007, b: (nz1 - nz0) / 2 + 0.016 };
  const J = C.hb['upperarm01.L'].h, sisa = { x: J[0], y: J[1] - 0.03, z: J[2], r: 0.118 };     // sisa: esfera alrededor del hombro
  return { H: C.H, top, cz, cab, seccion, col, enCuello: (x, z) => (x / col.a) ** 2 + ((z - col.z) / col.b) ** 2 < 1,
    dCuello: (x, z) => (1 - Math.hypot(x / col.a, (z - col.z) / col.b)) * (col.a + col.b) / 2,
    dSisa: (x, y, z) => sisa.r - Math.hypot(Math.abs(x) - sisa.x, y - sisa.y, z - sisa.z), cuello: Y('neck01'), base: Y('clavicle.L') + 0.012, nuca: Y('neck03'), cabeza: Y('head'), hombro: Y('upperarm01.L'), pecho: Y('spine01'),
    cintura: (Y('spine04') + Y('spine03')) / 2, cadera: Y('upperleg01.L'), rodilla: Y('lowerleg01.L'), tobillo: Y('foot.L'), hombroX: C.hb['upperarm01.L'].h[0] };
}
// radio del cuerpo (en reposo) en cada dirección alrededor de un eje vertical por (0, zc), en la franja [y0, y1] y en las regiones dadas
function perfilCuerpo(C, y0, y1, zc, regs, nA = 48) {
  const r = new Float32Array(nA), P = C.pos;
  for (let i = 0; i < C.nv; i++) {
    const y = P[i * 3 + 1]; if (y < y0 || y > y1 || !regs.includes(C.reg[i])) continue;
    const x = P[i * 3], z = P[i * 3 + 2] - zc, a = Math.atan2(x, z), j = ((Math.round(a / TAU * nA) % nA) + nA) % nA;
    r[j] = Math.max(r[j], Math.hypot(x, z));
  }
  // huecos (direcciones sin vértices): del vecino
  for (let it = 0; it < 3; it++) for (let j = 0; j < nA; j++) if (!r[j]) r[j] = Math.max(r[(j + 1) % nA], r[(j + nA - 1) % nA]);
  return r;
}

// ------------------------------------------------------------------ MATERIALES (telas mate con trama; colores apagados de 1850)
const MATS = new Map();
const mat = (k, f) => { if (!MATS.has(k)) MATS.set(k, f()); return MATS.get(k); };
const hex = c => new THREE.Color(c).getHex();
function tag(m, slot) { m.userData.slot = slot; return m; }
// slots (para hornear la multitud de lejos): 0 prenda principal, 1 pantalón o falda, 2 piel, 3 sombrero o capota, 4 chaleco o chal,
// 5 pelo, 6 blanco (camisa, cuello), 7 negro (botas, corbatín), 8 ojos, 9 cinta del sombrero
const T = {
  pano: (c, s = 0) => mat(`pano${hex(c)}${s}`, () => tag(K.tela({ color: c, rough: 0.93, trama: 'tela_traje', rep: 44, arrugas: 0.5, trNormal: 0.55 }), s)),
  sarga: (c, s = 1) => mat(`sarga${hex(c)}${s}`, () => tag(K.tela({ color: c, rough: 0.92, trama: 'tela_traje', rep: 34, arrugas: 0.65, trNormal: 0.7 }), s)),
  lona: (c, s = 1) => mat(`lona${hex(c)}${s}`, () => tag(K.tela({ color: c, rough: 0.95, trama: 'vaquero', rep: 26, arrugas: 0.75, trNormal: 0.6 }), s)),
  lino: (c, s = 6) => mat(`lino${hex(c)}${s}`, () => tag(K.tela({ color: c, rough: 0.82, trama: 'tela_traje', rep: 80, arrugas: 0.8, trNormal: 0.3 }), s)),
  seda: (c, s = 0) => mat(`seda${hex(c)}${s}`, () => tag(K.tela({ color: c, rough: 0.62, trama: 'tela_traje', rep: 70, arrugas: 0.7, trNormal: 0.25 }), s)),
  cuero: (c, s = 7) => mat(`cuero${hex(c)}${s}`, () => tag(K.tela({ color: c, rough: 0.5, trama: 'cuero', rep: 14, arrugas: 0.25 }), s)),
  pelo: c => mat(`pelo${hex(c)}`, () => tag(K.tela({ color: c, rough: 0.78, trama: 'tela_traje', rep: 60, arrugas: 1.0, trNormal: 1.2, repArrugas: 20 }), 5)),
  piel: c => mat(`piel${hex(c)}`, () => tag(new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }), 2)),
  ojos: () => mat('ojos', () => tag(new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.25 }), 8)),
  // fieltro de sombrero: negro con algo de brillo (felpa de seda) o mate (lana)
  fieltro: (c, brillo = 1) => mat(`fieltro${hex(c)}${brillo}`, () => tag(new THREE.MeshPhysicalMaterial({ color: c, roughness: brillo ? 0.42 : 0.82, sheen: brillo ? 0.9 : 0.5,
    sheenColor: new THREE.Color(brillo ? 0x4a4a4c : 0x2a2a2a), sheenRoughness: brillo ? 0.32 : 0.6 }), 3)),
  cinta: c => mat(`cinta${hex(c)}`, () => tag(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }), 9)),
  paja: c => mat(`paja${hex(c)}`, () => tag(K.tela({ color: c, rough: 0.85, trama: 'vaquero', rep: 18, arrugas: 0.2, trNormal: 1.0 }), 3)),
};
// paletas (sRGB) de la época: apagadas, telas mate
const PAL = {
  levita: [0x17171a, 0x1c1c20, 0x23242a, 0x2a221c, 0x1b2130, 0x262822, 0x141416, 0x2e2a26],
  chaleco: [0x141414, 0x4a2023, 0x2b3a2d, 0x8a7a5a, 0x5a5856, 0xb9ae94, 0x3a2e28, 0x2c2c34, 0x6e5a3a],
  pantalon: [0x3c3c3b, 0x56524c, 0x1c1c1e, 0x4a3e32, 0x6c665c, 0x2e2f33, 0x7a705e],
  vestido: [0x5a1e24, 0x24382c, 0x3a4a5a, 0x4a3426, 0x8e8c86, 0x3e2a40, 0x7a5c34, 0x2a2c3a, 0x5e4a3e, 0x6a2e2a, 0x384034, 0x9a8a72],
  chal: [0x5a3226, 0x1a1a1a, 0x4a4640, 0x5e5240, 0x3a2a2a, 0x6a604e, 0x2a3440, 0x4a2a2e],
  capota: [0xc8b48a, 0x1c1c1e, 0x4a3a2e, 0x2e3a2e, 0x5a2a2c, 0xb8a888, 0x3a3e4a],
  camisaObrero: [0xcdc5b0, 0xc4baa0, 0xd4cec0, 0x8e96a0, 0xaea48c, 0x9a8f7a],
  chalecoObrero: [0x3e3228, 0x4a4a46, 0x1e1e1e, 0x5a4a36, 0x2e3430],
  pantObrero: [0x6e6450, 0x4e3e2e, 0x55534e, 0x7a6e58, 0x3a3630],
  gorra: [0x2a2826, 0x3e3c38, 0x1e2026, 0x4a4036],
  piel: [0xc4a089, 0xd2b09a, 0xbc927c, 0xb08672, 0xd8bba6, 0x9c735e, 0x84604c],
  pelo: [0x2b1d12, 0x15110d, 0x4a3320, 0x6e5434, 0x3a2a1c, 0x231a14, 0x5a4636, 0x7a7068],
};
const elegir = (L, s, k) => L[Math.floor(rnd(s * 7.31 + k * 13.7) * L.length) % L.length];
// un poco de variación (tono y luz) para que no haya dos telas idénticas
function variar(c, s, k = 0, a = 0.06) {
  const C = new THREE.Color(c), h = {}; C.getHSL(h);
  C.setHSL((h.h + (rnd(s * 3.1 + k) - 0.5) * a * 0.3 + 1) % 1, cl(h.s * (1 + (rnd(s * 5.3 + k) - 0.5) * a * 3)), cl(h.l * (1 + (rnd(s * 9.7 + k) - 0.5) * a * 2.5)));
  return C.getHex();
}

// ------------------------------------------------------------------ VESTIR (zonas del cuerpo → prenda, grosor, borde)
// Devuelve la función vestir(i, x, y, z, región, info) → [prenda, grosor (m), 1, distancia con signo al borde] que usa persona() del kit.
function zonaCabeza(L, x, y, z, o) {
  const dy = y - L.top, ax = Math.abs(x), zc = L.cab.z;      // zc: centro de la cabeza en z (a la altura de la cinta)
  const delante = z > zc + 0.055;                             // la cara (frente, nariz, boca, mentón)
  const oreja = ax > 0.072 && dy < -0.092 && dy > -0.172 && z > zc - 0.075 && z < zc + 0.03;
  // pelo: casquete por arriba, sienes, nuca; delante, la frente despejada (raya de pelo a 4–5 cm de la coronilla)
  let pelo = (dy > -0.045 && !(z > zc + 0.07 && dy < -0.03)) || (!delante && dy > -0.105 && z < zc + 0.035 && !oreja)
    || (z < zc - 0.02 && dy > (o.largo ? -0.25 : -0.175) && !oreja);
  if (o.mujer) pelo = pelo || (ax > 0.045 && z > zc && dy > -0.13 && dy < -0.03 && !oreja);   // pelo liso con raya en medio, sobre las sienes
  const b = o.barba;
  let barba = false;
  if (b && !o.mujer) {
    const patilla = ax > 0.058 && z > zc - 0.01 && z < zc + 0.075 && dy < -0.095 && dy > -0.215 && !oreja;
    const mandibula = dy < -0.19 && (z > zc - 0.02) && !(ax < 0.03 && dy > -0.218);           // mentón y quijada (sin el labio de abajo)
    const bigote = ax < 0.034 && dy < -0.178 && dy > -0.2 && z > zc + 0.06;
    if (b === 'patillas') barba = patilla;
    else if (b === 'otis') barba = patilla || (mandibula && !(ax < 0.022 && dy > -0.226)) || (dy < -0.2 && ax > 0.03 && z > zc + 0.02);
    else barba = patilla || mandibula || (b === 'completa' && bigote) || (dy < -0.18 && ax > 0.035 && z > zc + 0.02);
  }
  if (barba) return ['barba', dy < -0.2 ? 0.011 : 0.006, 1, 0.01];
  if (pelo) return ['pelo', 0.005 + (dy > -0.05 ? 0.006 : 0.002), 1, 0.01];
  return ['piel', 0, 1, 0.01];
}
function barbaCuello(L, x, y, z, o) {   // la barba sigue por debajo de la mandíbula (cuello por delante)
  return o.barba && o.barba !== 'patillas' && !o.mujer && y > L.cuello + 0.075 && z > 0.0;
}
// Cada prenda devuelve también la distancia (con signo, en m) a su borde más cercano: el kit corta los triángulos por ahí (bordes rectos).
function vestirCaballero(n, o) {
  const C = CU[n], L = C.L, k = L.H / 1.79;
  const levita = o.levita !== false, chaleco = o.chaleco !== false;
  const yCam = L.cuello + 0.05 * k;                  // borde de arriba del cuello de la camisa (alto, hasta la mandíbula)
  const yCorb0 = L.base + 0.012 * k, yCorb1 = L.base + 0.058 * k;       // corbatín: banda ancha negra alrededor del cuello
  const yBoton = L.cintura + 0.035 * k;              // donde se cierra la levita (un botón a la cintura)
  const yPant = L.cintura - 0.01 * k;                // cintura del pantalón
  const yHom = L.hombro - 0.02, yBase = L.base - 0.004;
  // abertura en V de la levita (solapas: más ancha en la muesca, se cierra hacia el cuello) y del chaleco (más alta y estrecha)
  const yNot = L.base - 0.05 * k, yV = L.pecho + 0.07 * k;
  const wLev = y => y < yBoton ? -1 : y < yNot ? 0.012 + (y - yBoton) / (yNot - yBoton) * 0.08 : lerp(0.092, 0.068, cl((y - yNot) / (L.base - yNot)));
  const wCha = y => y < yV ? -1 : 0.006 + Math.min(1, (y - yV) / (L.base - yV)) * 0.046;
  const remangado = o.remangado;
  // cuello (dentro de la columna del cuello, por encima de su base): por detrás, el cuello alto de la levita; el corbatín; el cuello de la camisa
  const cuello = (x, y, z) => {
    // el cuello de la levita rodea el cuello por detrás y por los lados (delante, entre las solapas, se ve el corbatín)
    const dB = Math.min(L.dCuello(x, z), y - yBase), yLc = L.cuello + 0.022 * k, ang = Math.atan2(Math.abs(x), z - L.col.z), dLado = (ang - 0.75) * 0.06;
    if (levita && dLado > 0 && y < yLc) return ['levita', 0.017, 1, Math.min(yLc - y, dLado)];
    const dAtras = levita && y < yLc ? -dLado : 1;
    if (y > yCorb0 && y < yCorb1 && !o.sinCorbata) return ['corbata', 0.013, 1, Math.min(y - yCorb0, yCorb1 - y, dAtras, dB)];
    const yc = yCam + (z > 0.05 ? 0.008 : 0);
    if (y < yc) return ['camisa', 0.006, 1, Math.min(yc - y, o.sinCorbata ? 1 : y > yCorb1 ? y - yCorb1 : yCorb0 - y, dAtras, y < yCorb0 ? dB : 1)];
    return ['piel', 0, 1, Math.min(y - yc, levita && dLado > 0 ? y - yLc : 1)];
  };
  // tronco: levita fuera de la V de las solapas; dentro, el chaleco (con su V) y la camisa; sin levita, el chaleco con sisas; abajo, el pantalón
  const tronco = (x, y, z) => {
    const ax = Math.abs(x);
    if (y < yPant) return ['pantalon', 0.008, 1, yPant - y];
    if (y > yBase && L.enCuello(x, z)) return cuello(x, y, z);
    const dPant = y - yPant, dCue = Math.max(-L.dCuello(x, z), yBase - y);
    const delante = z > 0.05 * k, wl = wLev(y), wc = wCha(y);
    const dV = delante && wl > 0 ? ax - wl : 0.05, dVc = delante && wc > 0 ? ax - wc : 0.05;     // > 0: fuera de la V
    if (levita && dV > 0) return ['levita', y > yHom ? 0.017 : 0.014, 1, Math.min(dV, dPant, dCue)];
    const dS = levita ? -1 : L.dSisa(x, y, z);                                                  // > 0: dentro de la sisa
    if (chaleco && dVc > 0 && dS < 0) return ['chaleco', 0.008, 1, Math.min(levita ? -dV : 1, dVc, -dS, dPant, dCue)];
    return ['camisa', dS > 0 ? lerp(0.006, 0.014, cl(dS / 0.03)) : 0.004, 1, Math.min(levita ? -dV : 1, chaleco ? Math.max(-dVc, dS) : 1, dPant, dCue)];
  };
  return (i, x, y, z, r) => {
    switch (r) {
      case RG.eye: return ['ojos', 0];
      case RG.head: return zonaCabeza(L, x, y, z, o);
      case RG.neck: return barbaCuello(L, x, y, z, o) ? ['barba', 0.009, 1, 0.01] : tronco(x, y, z);
      case RG.torso: return tronco(x, y, z);
      case RG.uarm: case RG.farm: case RG.hand: {
        const s = K.limbS(C.hb, 'lowerarm01', 'wrist', x, y, z);
        if (levita) {
          if (r === RG.uarm || s < 0.9) return ['levita', r === RG.uarm ? 0.014 : 0.012, 1, (s - 0.9) * 0.21];
          if (s < 0.955 && r !== RG.hand) return ['camisa', 0.008, 1, Math.min(s - 0.9, 0.955 - s) * 0.21];
          return [o.guantes ? 'guantes' : 'piel', o.guantes ? 0.003 : 0, 1, (s - 0.955) * 0.21];
        }
        // en mangas de camisa (fábrica): mangas anchas con puño, o remangadas por debajo del codo
        const s0 = remangado ? 0.32 : 0.95;
        if (r === RG.uarm) return ['camisa', 0.014, 1, 0.05];
        if (s < s0) return ['camisa', remangado && s > s0 - 0.12 ? 0.02 : 0.013, 1, (s0 - s) * 0.21];
        return ['piel', 0, 1, (s - s0) * 0.21];
      }
      case RG.thigh: return ['pantalon', 0.011, 1, 0.05];
      case RG.shin: { const yb = L.tobillo + 0.03 * k; return y > yb ? ['pantalon', 0.012, 1, y - yb] : ['botas', 0.012, 1, yb - y]; }
      case RG.foot: return ['botas', 0.012, 1, 1];
    }
    return ['levita', 0.01];
  };
}
function vestirObrero(n, o) {
  const C = CU[n], L = C.L, k = L.H / 1.79;
  const chaleco = o.chaleco !== false, rem = o.remangado;
  const yCam = L.base + 0.035 * k, yPant = L.cintura + 0.01 * k, yBase = L.base - 0.004;
  const wCha = y => y < L.pecho - 0.02 ? -1 : 0.02 + (y - (L.pecho - 0.02)) / (L.cuello - L.pecho + 0.02) * 0.07;
  // cuello: pañuelo anudado, o la camisa abierta (sube por detrás y por los lados; delante se abre en V)
  const cuello = (x, y, z) => {
    const dB = Math.min(L.dCuello(x, z), y - yBase), ax = Math.abs(x);
    if (o.panuelo) { const yP = L.base + 0.045 * k; return y < yP ? ['panuelo', 0.012, 1, Math.min(yP - y, dB)] : ['piel', 0, 1, y - yP]; }
    const yc = yCam - (z > 0.04 ? cl((0.035 - ax) / 0.035) * 0.04 : 0);
    return y < yc ? ['camisa', 0.007, 1, Math.min(yc - y, dB)] : ['piel', 0, 1, y - yc];
  };
  const tronco = (x, y, z) => {
    const ax = Math.abs(x);
    if (y < yPant) return ['pantalon', 0.01, 1, yPant - y];
    if (y > yBase && L.enCuello(x, z)) return cuello(x, y, z);
    const dPant = y - yPant, dCue = Math.max(-L.dCuello(x, z), yBase - y);
    const delante = z > 0.05 * k, wc = wCha(y), dVc = delante && wc > 0 ? ax - wc : 0.05, dS = L.dSisa(x, y, z);
    // tirantes: dos bandas por delante y por detrás (se ven si no hay chaleco)
    const tir = !chaleco && y < L.hombro + 0.04, dT = 0.017 - Math.abs(ax - (0.075 + (y - yPant) * 0.04));
    if (tir && dT > 0) return ['tirantes', 0.007, 1, Math.min(dT, dPant + 0.01)];
    if (chaleco && dVc > 0 && dS < 0) return ['chaleco', 0.009, 1, Math.min(dVc, -dS, dPant, dCue)];
    return ['camisa', dS > 0 ? lerp(0.006, 0.014, cl(dS / 0.03)) : 0.006, 1, Math.min(tir ? -dT : 1, chaleco ? Math.max(-dVc, dS) : 1, dPant, dCue)];
  };
  return (i, x, y, z, r) => {
    switch (r) {
      case RG.eye: return ['ojos', 0];
      case RG.head: return zonaCabeza(L, x, y, z, o);
      case RG.neck: return barbaCuello(L, x, y, z, o) ? ['barba', 0.009, 1, 0.01] : tronco(x, y, z);
      case RG.torso: return tronco(x, y, z);
      case RG.uarm: case RG.farm: case RG.hand: {
        const s = K.limbS(C.hb, 'lowerarm01', 'wrist', x, y, z), s0 = rem ? 0.3 : 0.95;
        if (r === RG.uarm) return ['camisa', 0.014, 1, 0.05];
        if (s < s0) return ['camisa', rem && s > s0 - 0.14 ? 0.022 : 0.013, 1, (s0 - s) * 0.21];
        return ['piel', 0, 1, (s - s0) * 0.21];
      }
      case RG.thigh: return ['pantalon', 0.013, 1, 0.05];
      case RG.shin: { const yb = L.tobillo + 0.07 * k; return y > yb ? ['pantalon', 0.014, 1, y - yb] : ['botas', 0.013, 1, yb - y]; }
      case RG.foot: return ['botas', 0.013, 1, 1];
    }
    return ['camisa', 0.01];
  };
}
function vestirDama(n, o) {
  const C = CU[n], L = C.L, k = L.H / 1.65;
  const yCue = L.base + 0.045 * k;       // cuello del vestido (alto, cerrado), con cuellito blanco
  const yCin = L.cintura - 0.025;        // el corpiño baja un poco por dentro de la falda (que empieza en la cintura); por debajo, oculto
  const yBase = L.base - 0.004, chal = o.chal, ORLA = 0.024;
  // chal de lana doblado en triángulo: por la espalda hasta la cintura (en pico), sobre los hombros y los brazos hasta el codo, y por
  // delante las dos puntas caen abiertas. sChal > 0 dentro (distancia al borde); la orla (franja de otro color) va junto al borde.
  const yFr = L.cintura + 0.05, ySide = L.pecho - 0.07, yBack = L.cintura - 0.005;
  const sChal = (x, y, z) => {
    const ax = Math.abs(x), u = Math.atan2(ax, z - 0.02) / Math.PI;          // 0 delante … 1 detrás
    const yLow = u < 0.22 ? yFr : u < 0.5 ? lerp(yFr, ySide, sm(u, 0.22, 0.5)) : lerp(ySide, yBack, (u - 0.5) / 0.5);
    let s = (y - yLow) * 0.8;
    if (u < 0.32) s = Math.min(s, ax - (0.064 + (L.base - y) * 0.05));
    return s;
  };
  const tela = (s, d) => s < ORLA ? ['orla', 0.017, 1, Math.min(s, ORLA - s, d)] : ['chal', 0.018, 1, Math.min(s - ORLA, d)];
  const cuello = (x, y, z) => {
    const dB = Math.min(L.dCuello(x, z), y - yBase);
    if (y < yCue - 0.012) {
      if (chal && z < 0.02) return ['chal', 0.018, 1, Math.min(yCue - 0.012 - y, 0.02 - z)];
      return ['corpino', 0.006, 1, Math.min(yCue - 0.012 - y, dB, chal ? z - 0.02 : 1)];
    }
    if (y < yCue) return ['cuellito', 0.008, 1, Math.min(y - yCue + 0.012, yCue - y)];
    return ['piel', 0, 1, y - yCue];
  };
  const tronco = (x, y, z) => {
    if (y < yCin) return ['oculto', 0.004, 1, yCin - y];
    if (y > yBase && L.enCuello(x, z)) return cuello(x, y, z);
    const dCue = Math.max(-L.dCuello(x, z), yBase - y), dCin = y - yCin;
    if (chal) { const s = sChal(x, y, z); if (s > 0) return tela(s, dCue); return ['corpino', 0.005, 1, Math.min(-s, dCin, dCue)]; }
    return ['corpino', 0.005, 1, Math.min(dCin, dCue)];
  };
  return (i, x, y, z, r) => {
    switch (r) {
      case RG.eye: return ['ojos', 0];
      case RG.head: return zonaCabeza(L, x, y, z, o);
      case RG.neck: case RG.torso: return tronco(x, y, z);
      case RG.uarm: case RG.farm: case RG.hand: {
        const s = K.limbS(C.hb, 'lowerarm01', 'wrist', x, y, z);
        if (chal && r === RG.uarm) { const e = (0.9 - K.limbS(C.hb, 'upperarm01', 'lowerarm01', x, y, z)) * 0.28; if (e > 0) return tela(e, 1); }
        // manga de pagoda (acampanada hacia la muñeca) y, debajo, la manga blanca interior
        if (r === RG.uarm || s < 0.84) return ['corpino', r === RG.uarm ? 0.008 : lerp(0.009, 0.03, sm(s, 0.35, 0.84)), 1, chal && r === RG.uarm ? 0.05 : (0.84 - s) * 0.21];
        if (s < 0.95 && r !== RG.hand) return ['cuellito', 0.012, 1, Math.min(s - 0.84, 0.95 - s) * 0.21];
        return [o.guantes ? 'guantes' : 'piel', o.guantes ? 0.003 : 0, 1, (s - 0.95) * 0.21];
      }
      case RG.thigh: case RG.shin: case RG.foot: return ['oculto', 0.004, 1, 0.05];
    }
    return ['corpino', 0.006];
  };
}

// ------------------------------------------------------------------ MALLAS APARTE: SOMBREROS
// Forma de la cabeza a la altura de la cinta → óvalo interior del sombrero. Todos con el origen en el centro de la boca del sombrero.
function bocaSombrero(L, holgura = 0.009) { return { a: L.cab.a + holgura, b: L.cab.b + holgura }; }
function latheOval(pts, a, b, seg = 40, ala = null) {
  if (LOD) seg = Math.max(14, Math.round(seg * 0.45));
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position, s = a / b;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    let yy = y;
    if (ala) yy += ala(r, x / (r || 1), z / (r || 1));
    p.setXYZ(i, x * s, yy, z);
  }
  return toCreasedNormals(g, 0.6);
}
// sombrero de copa de 1850 («chimenea»): copa alta algo acampanada arriba, ala estrecha curvada hacia arriba a los lados, cinta
function geoCopa(a, b, o = {}) {
  const h = o.alto ?? 0.168, r0 = b + 0.004, r1 = r0 * 1.055, ala = o.ala ?? 0.046, w = r0 * 0.988;
  const pts = [[0, h], [r1 - 0.012, h], [r1 - 0.002, h - 0.0015], [r1, h - 0.008], [r1 * 0.997, h - 0.02], [w, h * 0.5], [r0, 0.03], [r0, 0.012],
    [r0 + 0.003, 0.0062], [r0 + 0.012, 0.0052], [r0 + ala - 0.006, 0.0048], [r0 + ala - 0.001, 0.0036], [r0 + ala, 0.0018], [r0 + ala - 0.003, 0.0],
    [r0 + 0.004, -0.0006], [b + 0.0015, 0.0], [b, 0.004], [b, h - 0.012], [0, h - 0.012]];
  const curl = o.curl ?? 0.018;
  return latheOval(pts, a + 0.004, b + 0.004 - 0.004 + 0.004, 44, (r, sx, sz) => r > r0 + 0.002 ? curl * sx * sx * ((r - r0) / ala) ** 1.6 - 0.004 * sz * sz * ((r - r0) / ala) : 0);
}
function geoCintaCopa(a, b, o = {}) {
  const r0 = b + 0.004 + 0.0016, hh = o.cinta ?? 0.034;
  return latheOval([[r0 - 0.002, 0.0115], [r0, 0.013], [r0 * 0.9995, hh], [r0 - 0.002, hh + 0.001]], a + 0.004, b + 0.004, 44);
}
function geoBombin(a, b, o = {}) {
  const h = o.alto ?? 0.118, r0 = b + 0.005, ala = o.ala ?? 0.038, pts = [[0, h]];
  for (let i = 1; i <= 9; i++) { const t = i / 9 * Math.PI / 2; pts.push([Math.sin(t) ** 0.85 * r0 * (1 + 0.02 * Math.sin(t * 2)), 0.014 + (h - 0.014) * Math.cos(t) ** 1.25]); }
  pts.push([r0, 0.012], [r0 + 0.004, 0.006], [r0 + ala - 0.004, 0.005], [r0 + ala, 0.0025], [r0 + ala - 0.004, 0], [b + 0.002, 0], [b, 0.004], [b, h - 0.012], [0, h - 0.012]);
  return latheOval(pts, a + 0.005, b + 0.005, 44, (r, sx, sz) => r > r0 + 0.002 ? 0.022 * sx * sx * ((r - r0) / ala) ** 1.4 : 0);
}
// gorra de paño blanda con visera de cuero (obreros de 1850)
function geoGorra(a, b, lod = 0) {
  const r0 = b + 0.005, pts = [[0, 0.066], [r0 * 0.55, 0.066], [r0 * 0.95, 0.061], [r0 * 1.16, 0.05], [r0 * 1.2, 0.04], [r0 * 1.12, 0.03], [r0 * 1.02, 0.02], [r0, 0.012], [r0, 0.0], [b, 0], [b, 0.045], [0, 0.052]];
  const g = latheOval(pts, a + 0.005, b + 0.005, lod ? 20 : 36);
  // la copa cae hacia delante (sobre la visera) y se aplana un poco detrás
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = sm(y, 0.012, 0.066); p.setZ(i, p.getZ(i) + 0.022 * w); p.setY(i, y - 0.008 * w * cl(-p.getZ(i) / b)); }
  g.computeVertexNormals();
  return g;
}
function geoVisera(a, b) {
  const s = new THREE.Shape(), r = b + 0.006, L = 0.055;
  s.moveTo(-a * 0.95, 0); s.quadraticCurveTo(-a * 0.7, L * 0.95, 0, L); s.quadraticCurveTo(a * 0.7, L * 0.95, a * 0.95, 0); s.lineTo(-a * 0.95, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 12 });
  g.rotateX(Math.PI / 2); g.translate(0, 0.002, r - 0.006);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const zz = p.getZ(i) - (r - 0.006); p.setY(i, p.getY(i) - zz * 0.32 - (p.getX(i) / a) ** 2 * 0.008); }
  g.computeVertexNormals(); return g;
}
// normales iguales en los vértices repetidos (polo y costura de una malla paramétrica): sin pliegues falsos
function soldarNormales(g) {
  const p = g.attributes.position, n = g.attributes.normal, M = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`; if (!M.has(k)) M.set(k, []); M.get(k).push(i); }
  const v = new THREE.Vector3();
  for (const L of M.values()) { if (L.length < 2) continue; v.set(0, 0, 0); for (const i of L) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i); v.normalize(); for (const i of L) n.setXYZ(i, v.x, v.y, v.z); }
  n.needsUpdate = true;
}
// forma de la cabeza (en reposo): radio desde un centro en cada dirección (tabla lat × lon, sin huecos y suavizada), para ajustar capotas
const RADIOS = new Map();
function radioCabeza(C) {
  if (RADIOS.has(C.nombre)) return RADIOS.get(C.nombre);
  const L = C.L, c = V(0, L.top - 0.105 * L.H / 1.65, L.cab.z - 0.005), nLa = 30, nLo = 60, T = new Float32Array(nLa * nLo), P = C.pos;
  for (let i = 0; i < C.nv; i++) {
    if (C.reg[i] !== RG.head && C.reg[i] !== RG.eye) continue;
    const x = P[i * 3] - c.x, y = P[i * 3 + 1] - c.y, z = P[i * 3 + 2] - c.z, r = Math.hypot(x, y, z);
    const la = Math.min(nLa - 1, Math.floor(Math.acos(y / r) / Math.PI * nLa)), lo = Math.floor((Math.atan2(x, z) / TAU + 0.5) * nLo) % nLo;
    T[la * nLo + lo] = Math.max(T[la * nLo + lo], r);
  }
  // huecos (sobre todo por debajo, donde no hay cabeza): del vecino; luego máximo y media 3×3 (sin hoyos de ojos ni de orejas)
  for (let it = 0; it < 40; it++) { let n = 0; for (let la = 0; la < nLa; la++) for (let lo = 0; lo < nLo; lo++) { const j = la * nLo + lo; if (T[j]) continue; n++;
    const v = [la > 0 ? T[j - nLo] : 0, la < nLa - 1 ? T[j + nLo] : 0, T[la * nLo + (lo + 1) % nLo], T[la * nLo + (lo + nLo - 1) % nLo]].filter(a => a); if (v.length) T[j] = Math.max(...v); } if (!n) break; }
  const filtro = (f) => { const U = T.slice(); for (let la = 0; la < nLa; la++) for (let lo = 0; lo < nLo; lo++) { const v = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l2 = Math.min(nLa - 1, Math.max(0, la + a)); v.push(T[l2 * nLo + (lo + b + nLo) % nLo]); } U[la * nLo + lo] = f(v); } T.set(U); };
  filtro(v => Math.max(...v)); filtro(v => v.reduce((a, b) => a + b, 0) / v.length); filtro(v => v.reduce((a, b) => a + b, 0) / v.length);
  const R = d => {        // interpolación bilineal en la tabla
    const la = Math.acos(cl(d.y, -1, 1)) / Math.PI * nLa - 0.5, lo = (Math.atan2(d.x, d.z) / TAU + 0.5) * nLo - 0.5;
    const a0 = Math.max(0, Math.min(nLa - 1, Math.floor(la))), a1 = Math.min(nLa - 1, a0 + 1), fa = cl(la - a0);
    const b0 = ((Math.floor(lo) % nLo) + nLo) % nLo, b1 = (b0 + 1) % nLo, fb = lo - Math.floor(lo);
    return lerp(lerp(T[a0 * nLo + b0], T[a0 * nLo + b1], fb), lerp(T[a1 * nLo + b0], T[a1 * nLo + b1], fb), fa);
  };
  const out = { c, R }; RADIOS.set(C.nombre, out); return out;
}
// capota de 1854: se lleva hacia atrás (deja ver el pelo con raya en medio); cubre la coronilla, la nuca y las orejas; el borde de la cara
// va de la coronilla a la mejilla y se abre un poco (el ala); detrás, la cortinilla (bavolet) fruncida; las cintas bajan por las mejillas y
// se atan bajo la barbilla. El casco sigue la forma de la cabeza (más el pelo recogido en un moño bajo), así que nada la atraviesa.
function geoCapota(C, lod = 0) {
  const L = C.L, { c, R } = radioCabeza(C), s = L.H / 1.65;
  const zF = L.cab.z + 0.05 * s, yF = L.top - 0.06 * s, nF = n3(0, 0.16, 1);          // plano de la cara (lo de delante queda fuera)
  const yBot = L.top - 0.178 * s;                                                     // corte de abajo (mandíbula → nuca)
  const moño = n3(0, -0.3, -1);
  const off = d => 0.019 + 0.024 * Math.exp(-(d.angleTo(moño) ** 2) / (2 * 0.42 * 0.42)) + 0.004 * cl(d.y);
  const pt = d => c.clone().addScaledVector(d, R(d) + off(d));
  const fuera = p => p.clone().sub(V(0, yF, zF)).dot(nF) > 0 || p.y < yBot + 0.025 * cl(-(p.z - c.z) / 0.1);
  const eje = n3(0, 0.25, -1), e1 = V(1, 0, 0), e2 = new THREE.Vector3().crossVectors(eje, e1).normalize();
  const dir = (al, ph) => eje.clone().multiplyScalar(Math.cos(al)).addScaledVector(e1, Math.sin(al) * Math.cos(ph)).addScaledVector(e2, Math.sin(al) * Math.sin(ph)).normalize();
  const nPh = lod ? 24 : 56, nAl = lod ? 7 : 16, W = nPh + 1;
  const amax = [], tipo = [];
  for (let i = 0; i <= nPh; i++) {
    const ph = i / nPh * TAU; let lo = 0, hi = Math.PI;
    for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (fuera(pt(dir(m, ph)))) hi = m; else lo = m; }
    amax.push(lo);
    const q = pt(dir(lo + 0.02, ph)); tipo.push(q.clone().sub(V(0, yF, zF)).dot(nF) > 0 ? 'cara' : 'nuca');
  }
  const P = [];
  for (let j = 0; j <= nAl; j++) for (let i = 0; i <= nPh; i++) {
    const t = j / nAl, d = dir(amax[i] * Math.pow(t, 0.8), i / nPh * TAU), q = pt(d), e = sm(t, 0.8, 1);
    if (tipo[i] === 'cara') { q.addScaledVector(d, 0.012 * e); q.z += 0.012 * e; }          // el ala se abre un poco y sale hacia delante
    P.push(q.x, q.y, q.z);
  }
  const I = [];
  for (let j = 0; j < nAl; j++) for (let i = 0; i < nPh; i++) { const a = j * W + i, b = a + W; I.push(a, b, a + 1, b, b + 1, a + 1); }
  // ala: un dobladillo hacia dentro en el borde de la cara (grosor), y la cortinilla en el borde de la nuca
  const b0 = P.length / 3;
  for (let r = 1; r <= 3; r++) for (let i = 0; i <= nPh; i++) {
    const e = (nAl * W + i) * 3, q = V(P[e], P[e + 1], P[e + 2]), fu = V(q.x - c.x, 0, q.z - c.z).normalize();
    if (tipo[i] === 'nuca') {
      const ph = i / nPh * TAU, w = sm(Math.abs(Math.sin(ph)) < 2 ? 1 : 0, 0, 1);
      q.y -= 0.019 * r * s * w; q.addScaledVector(fu, (0.008 * r + 0.004 * Math.sin(ph * 14) * r / 3) * w);
    } else { const d = q.clone().sub(c).normalize(); q.addScaledVector(d, -0.007 * r / 3); q.z -= 0.004 * r / 3; }
    P.push(q.x, q.y, q.z);
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < nPh; i++) { const a = r === 0 ? nAl * W + i : b0 + (r - 1) * W + i, b = b0 + r * W + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const uv = []; for (let q = 0; q < P.length / 3; q++) uv.push(P[q * 3] * 6, P[q * 3 + 1] * 6 + P[q * 3 + 2] * 3); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); soldarNormales(g);
  // cintas: de la esquina de abajo del ala, por la mejilla, a un lazo bajo la barbilla
  const cintas = [];
  let chin = V(0, 1e9, 0); for (let i = 0; i < C.nv; i++) if (C.reg[i] === RG.head && Math.abs(C.pos[i * 3]) < 0.015 && C.pos[i * 3 + 2] > L.cab.z + 0.05 && C.pos[i * 3 + 1] < chin.y) chin.set(C.pos[i * 3], C.pos[i * 3 + 1], C.pos[i * 3 + 2]);
  const nudo = V(0.008, chin.y + 0.004, chin.z + 0.026);
  for (const sx of [1, -1]) {
    // esquina: el punto del borde más bajo por delante en ese lado
    let best = null; for (let i = 0; i <= nPh; i++) { const e = (nAl * W + i) * 3; if (tipo[i] !== 'cara' || Math.sign(P[e]) !== sx) continue; if (!best || P[e + 1] < best.y) best = V(P[e], P[e + 1], P[e + 2]); }
    if (!best) continue;
    const pts = [best.clone().add(V(-sx * 0.006, 0.012, -0.012)), V(sx * 0.056, chin.y + 0.02, chin.z - 0.03), V(sx * 0.028, chin.y + 0.004, chin.z + 0.006), nudo.clone().add(V(sx * 0.01, 0, -0.004))];
    const cur = new THREE.CatmullRomCurve3(pts), n = 16, ancho = 0.03 * s;
    const Q = [], J = [];
    for (let k = 0; k <= n; k++) {
      const p = cur.getPoint(k / n), tg = cur.getTangent(k / n), d = p.clone().sub(c).normalize();
      const rr = R(d) + 0.006; if (p.distanceTo(c) < rr && k < n) p.copy(c).addScaledVector(d, rr);           // que no entre en la cara
      const lado = new THREE.Vector3().crossVectors(tg, d).normalize().multiplyScalar(ancho / 2);
      Q.push(p.x - lado.x, p.y - lado.y, p.z - lado.z, p.x + lado.x, p.y + lado.y, p.z + lado.z);
      if (k < n) { const a = k * 2; J.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); gc.setIndex(J); gc.computeVertexNormals(); cintas.push(gc);
  }
  // el lazo: dos lazadas y dos caídas
  const lazo = new THREE.TorusGeometry(0.0135 * s, 0.0068, 6, 12); lazo.scale(1, 0.62, 0.38);
  for (const sx of [1, -1]) { const l = lazo.clone(); l.rotateZ(sx * 0.3 - 0.1); l.translate(nudo.x + sx * 0.019, nudo.y + 0.002, nudo.z + 0.003); cintas.push(l); }
  for (const sx of [1, -1]) { const cc = new THREE.BoxGeometry(0.02, 0.07 * s, 0.003); cc.translate(0, -0.035 * s, 0); cc.rotateZ(sx * 0.16); cc.rotateX(-0.25); cc.translate(nudo.x + sx * 0.007, nudo.y - 0.004, nudo.z + 0.004); cintas.push(cc); }
  const nudoG = new THREE.SphereGeometry(0.0085, 8, 6); nudoG.scale(1, 0.8, 0.7); nudoG.translate(nudo.x, nudo.y, nudo.z + 0.004); cintas.push(nudoG);
  const cintasG = mergeGeometries(cintas.map(q => { const r = q.index ? q.toNonIndexed() : q; r.deleteAttribute('uv'); r.deleteAttribute('normal'); return r; }));
  cintasG.computeVertexNormals();
  return { casco: g, cintas: cintasG };
}

// ------------------------------------------------------------------ MALLAS APARTE: FALDAS (pegadas al esqueleto con pesos propios)
// Malla con piel (SkinnedMesh) que comparte el esqueleto de la persona: el borde de arriba copia los pesos del vértice del cuerpo más
// cercano (así la cintura se mueve igual que el cuerpo) y, hacia abajo, se reparte entre la cadera (root) y el muslo de su lado.
function prendaConPiel(P, geo, material, pesoPierna) {
  const C = P.C, sk = P.mesh.skeleton, bi = n => sk.bones.indexOf(P.bone[n]);
  const pos = geo.attributes.position, nv = pos.count, si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
  const iRoot = bi('root'), iL = bi('upperleg02.L'), iR = bi('upperleg02.R');
  const yTop = geo.userData.yTop;
  const cand = []; for (let j = 0; j < C.nv; j++) if (C.reg[j] === RG.torso && Math.abs(C.pos[j * 3 + 1] - yTop) < 0.07) cand.push(j);
  for (let v = 0; v < nv; v++) {
    const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
    const u = cl((yTop - y) / geo.userData.largo), wp = pesoPierna ? pesoPierna(u, x, z) : 0, wTop = (1 - sm(u, 0, 0.35));
    // pesos del vértice del cuerpo más cercano a la altura de la cintura (solo torso)
    let best = 1e9, bj = cand[0];
    if (wTop > 0) for (const j of cand) {
      const dx = C.pos[j * 3] - x, dy = C.pos[j * 3 + 1] - Math.min(y, yTop), dz = C.pos[j * 3 + 2] - z, d = dx * dx + dy * dy * 4 + dz * dz;
      if (d < best) { best = d; bj = j; }
    }
    const m = new Map();
    for (let c = 0; c < 4; c++) { const w = C.sw[bj * 4 + c] * wTop; if (w > 0) m.set(C.si[bj * 4 + c], (m.get(C.si[bj * 4 + c]) || 0) + w); }
    const rest = 1 - wTop, wl = rest * wp;
    m.set(iRoot, (m.get(iRoot) || 0) + rest - wl);
    if (wl > 0) { const ib = x >= 0 ? iL : iR; m.set(ib, (m.get(ib) || 0) + wl); }
    const top4 = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4); while (top4.length < 4) top4.push([0, 0]);
    const tot = top4.reduce((a, b) => a + b[1], 0) || 1;
    top4.forEach(([b, w], c) => { si[v * 4 + c] = b; sw[v * 4 + c] = w / tot; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const m = new THREE.SkinnedMesh(geo, material);
  m.bind(sk, new THREE.Matrix4());
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  P.G.add(m); P.extra.push(m);
  return m;
}
// falda de campana (miriñaque y enaguas, 1850): de la cintura (óvalo del cuerpo) a una campana de ≈ 1 m de diámetro en el suelo, con
// tablas fruncidas en la cintura, pliegues blandos abajo y tres volantes; la cadera y las piernas quedan dentro
function geoFalda(C, o = {}) {
  const L = C.L, yTop = L.cintura + 0.012, zc = 0.035;
  const prof = perfilCuerpo(C, L.cintura - 0.02, L.cintura + 0.03, zc, [RG.torso], 64);
  const H = yTop - 0.018, R = o.radio ?? 0.5, nA = o.lod ? 40 : 96, nY = o.lod ? 22 : 46, pl = o.pliegues ?? 22;
  const vol = o.volantes ?? 3, y0 = 0.018;
  const P = [], I = [];
  // perfil: cúpula (rápida al salir de la cintura, luego casi vertical)
  const perfil = u => { const d = 1 - Math.pow(1 - cl(u / 0.82), 2.3); return lerp(0, 1, d) * 0.93 + 0.07 * u; };
  for (let j = 0; j <= nY; j++) {
    const u = j / nY, y = yTop - u * (yTop - y0);
    let tier = 0, ft = 0;
    if (vol) { const yv = (yTop - y0) * 0.62, f = (yTop - y - (yTop - y0 - yv)) / yv; if (f > 0) { tier = Math.floor(f * vol); ft = f * vol - tier; } }
    const lip = vol && (yTop - y) > (yTop - y0) * 0.38 ? 0.012 * sm(ft, 0.75, 1) : 0;   // el bajo de cada volante, un poco afuera
    for (let i = 0; i <= nA; i++) {
      const a = i / nA * TAU, s = Math.sin(a), c = Math.cos(a);
      const rw = prof[Math.round(i / nA * 64) % 64] + 0.008;
      const rb = R * (1 + 0.06 * (-c)) ;                                   // un poco más de vuelo por detrás
      let r = lerp(rw, rb, perfil(u));
      r += Math.sin(a * pl + rnd(i % 7) * 0.4) * lerp(0.002, 0.016, u) + Math.sin(a * pl * 3 + 1.3) * 0.0025 * (1 - u) + lip;
      P.push(s * r, y, zc + c * r - 0.012 * u);
    }
  }
  for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  // dobladillo: el borde de abajo se dobla hacia dentro (no se ve el canto de papel)
  const b0 = P.length / 3;
  for (let i = 0; i <= nA; i++) { const j = nY * (nA + 1) + i; P.push(P[j * 3] * 0.97, y0 + 0.002, zc + (P[j * 3 + 2] - zc) * 0.97); }
  for (let i = 0; i < nA; i++) { const a = nY * (nA + 1) + i, b = b0 + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const uv = []; for (let k = 0; k < P.length / 3; k++) uv.push(Math.atan2(P[k * 3], P[k * 3 + 2] - zc) * 0.5, P[k * 3 + 1] * 0.7); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.userData = { yTop, largo: yTop - y0 };
  return g;
}
// faldón de la levita: de la cintura a la rodilla por los lados y por detrás (con abertura detrás), abierto por delante
function geoFaldon(C, o = {}) {
  const L = C.L, k = L.H / 1.79, yTop = L.cintura + 0.035 * k, yBot = L.rodilla + (o.largo ?? 0.06) * k, zc = 0.03;
  const nA = o.lod ? 26 : 64, nY = o.lod ? 8 : 22, ab = o.abertura ?? 0.32;
  const perf = []; for (let j = 0; j <= nY; j++) { const y = lerp(yTop, yBot, j / nY); perf.push(perfilCuerpo(C, y - 0.03, y + 0.03, zc, [RG.torso, RG.thigh], nA)); }
  // la tela cae desde lo más ancho (cadera, glúteos): el radio no baja nunca al bajar
  for (let j = 1; j <= nY; j++) for (let i = 0; i < nA; i++) perf[j][i] = Math.max(perf[j][i], perf[j - 1][i] * 0.995);
  const P = [], I = [], th = 0.006, gr = o.grosor ?? 0.016;
  const ring = (j, out) => {
    const u = j / nY, y = lerp(yTop, yBot, u), aa = lerp(ab * 0.4, ab, sm(u, 0, 0.6));
    for (let i = 0; i <= nA; i++) {
      const a = lerp(aa, TAU - aa, i / nA), s = Math.sin(a), c = Math.cos(a), q = ((Math.round(a / TAU * nA) % nA) + nA) % nA;
      let r = perf[j][q] + gr + u * 0.03 + (out ? 0 : -th);
      r += Math.sin(a * 9 + 0.7) * 0.004 * u;
      P.push(s * r, y, zc + c * r);
    }
  };
  for (let j = 0; j <= nY; j++) ring(j, true);
  const nO = P.length / 3; for (let j = 0; j <= nY; j++) ring(j, false);
  const W = nA + 1;
  for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) {
    const a = j * W + i, b = a + W; I.push(a, b, a + 1, b, b + 1, a + 1);                    // fuera
    const a2 = nO + a, b2 = nO + b; I.push(a2, a2 + 1, b2, b2, a2 + 1, b2 + 1);            // dentro
  }
  // cantos: bajo y bordes delanteros
  for (let i = 0; i < nA; i++) { const a = nY * W + i, b = nO + nY * W + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  for (let j = 0; j < nY; j++) { for (const i of [0, nA]) { const a = j * W + i, b = a + W, a2 = nO + a, b2 = nO + b; if (i === 0) I.push(a, a2, b, b, a2, b2); else I.push(a, b, a2, b, b2, a2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const uv = []; for (let q = 0; q < P.length / 3; q++) uv.push(Math.atan2(P[q * 3], P[q * 3 + 2] - zc) * 0.5, P[q * 3 + 1] * 0.7); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.userData = { yTop, largo: yTop - yBot };
  return g;
}
// delantal de cuero del obrero: por delante, del pecho a la rodilla
function geoDelantal(C) {
  const L = C.L, k = L.H / 1.79, yTop = L.cintura + 0.16 * k, yBot = L.rodilla - 0.02, zc = 0.03, nA = 24, nY = 18;
  const P = [], I = [];
  for (let j = 0; j <= nY; j++) {
    const u = j / nY, y = lerp(yTop, yBot, u), pr = perfilCuerpo(C, y - 0.03, y + 0.03, zc, [RG.torso, RG.thigh], 64);
    const half = lerp(0.55, 0.95, sm(u, 0.25, 0.5));
    for (let i = 0; i <= nA; i++) {
      const a = lerp(-half, half, i / nA), q = ((Math.round(a / TAU * 64) % 64) + 64) % 64;
      const r = Math.max(pr[q], pr[0] * 0.9) + 0.022 + u * 0.01;
      P.push(Math.sin(a) * r, y, zc + Math.cos(a) * r);
    }
  }
  for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const uv = []; for (let q = 0; q < P.length / 3; q++) uv.push(P[q * 3] * 1.2, P[q * 3 + 1] * 1.2); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); g.userData = { yTop, largo: yTop - yBot };
  return g;
}

// ------------------------------------------------------------------ SOMBRERO: ponerlo, quitarlo, llevarlo en la mano
// El sombrero es hijo del cuerpo (espacio del cuerpo) y se coloca en cada pose: en la cabeza (con el hueso de la cabeza) o en la mano.
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
function matHueso(P, hueso) {    // matriz del hueso en el espacio del cuerpo (mesh), ya posado
  P.mesh.updateMatrixWorld(true);
  return new THREE.Matrix4().copy(P.mesh.matrixWorld).invert().multiply(P.bone[hueso].matrixWorld);
}
function ponerSombrero(P, donde = 'cabeza', rel = null) {
  const s = P.sombrero; if (!s) return;
  if (donde === 'cabeza') { const M = matHueso(P, 'head').multiply(s.userData.enCabeza); M.decompose(s.position, s.quaternion, s.scale); }
  else if (donde === 'mano') { const M = matHueso(P, 'wrist.R').multiply(rel || s.userData.enMano); M.decompose(s.position, s.quaternion, s.scale); }
  s.visible = donde !== 'fuera';
  s.updateMatrixWorld(true);
}
function crearSombrero(P, tipo, o = {}) {
  const L = CU[P.cuerpoN].L, { a, b } = bocaSombrero(L, tipo === 'capota' ? 0.0 : 0.009);
  const G = new THREE.Group(); G.name = 'sombrero_' + tipo;
  let base;           // posición de la boca del sombrero en el espacio del cuerpo (reposo) y su inclinación
  if (tipo === 'copa') {
    const m = new THREE.Mesh(geoCopa(a, b, o), T.fieltro(o.color ?? 0x0e0e10, 1)); G.add(m);
    const c = new THREE.Mesh(geoCintaCopa(a, b, o), T.cinta(o.cinta ?? 0x0a0a0a)); G.add(c);
    base = { y: L.top - 0.074, z: L.cab.z + 0.004, inc: -0.06 };
  } else if (tipo === 'bombin') {
    const m = new THREE.Mesh(geoBombin(a, b, o), T.fieltro(o.color ?? 0x121212, 0)); G.add(m);
    const c = new THREE.Mesh(geoCintaCopa(a + 0.001, b + 0.001, { cinta: 0.026 }), T.cinta(0x0a0a0a)); G.add(c);
    base = { y: L.top - 0.07, z: L.cab.z + 0.004, inc: -0.05 };
  } else if (tipo === 'gorra') {
    const m = new THREE.Mesh(geoGorra(a, b, LOD), T.pano(o.color ?? 0x2a2826, 3)); G.add(m);
    const v = new THREE.Mesh(geoVisera(a + 0.006, b), T.pano(0x161412, 3)); G.add(v);      // visera mate (forrada de paño): sin reflejos del cielo
    base = { y: L.top - 0.06, z: L.cab.z + 0.0, inc: -0.12 };
  } else if (tipo === 'capota') {
    const mm = o.paja ? T.paja(o.color) : T.seda(o.color ?? 0x1c1c1e, 3), gc = geoCapota(CU[P.cuerpoN], LOD);
    const m = new THREE.Mesh(gc.casco, mm); m.material = mm.clone(); m.material.side = THREE.DoubleSide; m.material.userData.slot = 3; G.add(m);
    const ci = new THREE.Mesh(gc.cintas, T.seda(o.cinta ?? 0x2a2420, 9)); ci.material = ci.material.clone(); ci.material.side = THREE.DoubleSide; ci.material.userData.slot = 9; G.add(ci);
    base = { y: 0, z: 0, inc: 0, abs: true };
  }
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // matriz «en la cabeza»: relativa al hueso de la cabeza en reposo
  const hh = P.rest.head.h;
  const M = new THREE.Matrix4();
  if (base.abs) M.makeTranslation(-hh.x, -hh.y, -hh.z);
  else M.compose(V(0, base.y - hh.y, base.z - hh.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(base.inc, 0, 0)), V(1, 1, 1));
  G.userData.enCabeza = M; G.userData.tipo = tipo;
  P.mesh.add(G); P.sombrero = G; P.extra.push(G);
  ponerSombrero(P, 'cabeza');
  return G;
}

// ------------------------------------------------------------------ POSES NUEVAS
const LIMB = s => ({ ua: [`upperarm01.${s}`, `upperarm02.${s}`], la: [`lowerarm01.${s}`, `lowerarm02.${s}`], ul: [`upperleg01.${s}`, `upperleg02.${s}`], ll: [`lowerleg01.${s}`, `lowerleg02.${s}`] });
function piernas(P, aL = 0, aR = 0, kL = 0, kR = 0, sep = 0.03) {
  const L = LIMB('L'), R = LIMB('R'), d = (a, s) => n3(s * sep, -Math.cos(a), Math.sin(a));
  P.apuntar(L.ul, d(aL, 1)); P.apuntar(R.ul, d(aR, -1));
  P.apuntar(L.ll, n3(sep * 0.5, -Math.cos(aL - kL), Math.sin(aL - kL))); P.apuntar(R.ll, n3(-sep * 0.5, -Math.cos(aR - kR), Math.sin(aR - kR)));
  P.apuntar(['foot.L'], n3(0.06, -Math.sin(aL - kL) * 0.3 - 0.2, 1)); P.apuntar(['foot.R'], n3(-0.06, -Math.sin(aR - kR) * 0.3 - 0.2, 1));
}
function brazosAbajo(P, abL = 0.1, abR = 0.1, fw = 0.05) {
  const L = LIMB('L'), R = LIMB('R');
  P.apuntar(L.ua, n3(abL, -1, fw)); P.apuntar(R.ua, n3(-abR, -1, fw));
  P.apuntar(L.la, n3(abL * 0.5, -1, fw + 0.22)); P.apuntar(R.la, n3(-abR * 0.5, -1, fw + 0.22));
  P.apuntar(['wrist.L'], n3(0.02, -1, fw + 0.2)); P.apuntar(['wrist.R'], n3(-0.02, -1, fw + 0.2));
  P.puño('L', 0.35); P.puño('R', 0.35);
}
function cabeza(P, yaw = 0, pitch = 0) { P.girar('neck01', pitch * 0.4, yaw * 0.4, 0); P.girar('head', pitch * 0.6, yaw * 0.6, 0); }
// punto del cuerpo (espacio del cuerpo) de un hueso ya posado
function enCuerpo(P, hueso, off = null) {
  P.mesh.updateMatrixWorld(true);
  const w = off ? P.bone[hueso].localToWorld(off.clone()) : P.bone[hueso].getWorldPosition(V());
  return P.mesh.worldToLocal(w);
}
// orientación (espacio del cuerpo) de un hueso: q tal que q · (dirección en reposo) = dirección actual
function fijarOrientacion(P, hueso, qCuerpo) {
  const qp = P._q(hueso).invert();
  P.bone[hueso].quaternion.copy(qp.multiply(qCuerpo));
}
// ---- AGARRE: la mano s rodea un mango (eje d, centro c, espacio del cuerpo) de verdad
// En reposo se mide el puño: centro del hueco que dejan los dedos cerrados y eje (del índice al meñique), en el espacio de la muñeca.
function datosPuño(P, s) {
  P._puño = P._puño || {};
  if (P._puño[s]) return P._puño[s];
  const r = P.rest, W = r[`wrist.${s}`].h, K2 = r[`finger2-1.${s}`].h, K5 = r[`finger5-1.${s}`].h, K3 = r[`finger3-1.${s}`].h;
  const eje = K5.clone().sub(K2).normalize(), dirMano = K3.clone().sub(W).normalize();
  let palma = new THREE.Vector3().crossVectors(eje, dirMano).normalize();
  // la palma mira hacia donde se cierran los dedos: hacia la punta del pulgar
  const T1 = r[`finger1-3.${s}`].t || r[`finger1-3.${s}`].h;
  if (palma.dot(T1.clone().sub(W)) < 0) palma.negate();
  const M = K2.clone().add(K5).multiplyScalar(0.5);
  const centro = M.clone().addScaledVector(palma, 0.021).addScaledVector(dirMano, -0.006);
  return (P._puño[s] = { off: centro.sub(W), eje, dirMano, palma });
}
function agarrar(P, s, c, d, o = {}) {
  const D = datosPuño(P, s), dd = d.clone().normalize();
  const q0 = new THREE.Quaternion().setFromUnitVectors(D.eje, dd);
  let best = null;
  const hint = o.codo || V(s === 'L' ? 1 : -1, -0.6, -0.2);
  for (let it = 0; it < 2; it++) {
    // el giro alrededor del mango que menos dobla la muñeca respecto al antebrazo
    let fore = null;
    if (best) { const e = enCuerpo(P, `lowerarm01.${s}`), w = enCuerpo(P, `wrist.${s}`); fore = w.sub(e).normalize(); }
    else fore = o.antebrazo ? o.antebrazo.clone().normalize() : V(0, -0.3, 1).normalize();
    let mejor = -2, qb = null;
    for (let k = 0; k < 36; k++) {
      const q = new THREE.Quaternion().setFromAxisAngle(dd, k / 36 * TAU).multiply(q0);
      const h = D.dirMano.clone().applyQuaternion(q), pm = D.palma.clone().applyQuaternion(q);
      const sc = h.dot(fore) + (o.palma ? 0.6 * pm.dot(o.palma) : 0);
      if (sc > mejor) { mejor = sc; qb = q; }
    }
    best = qb;
    const W = c.clone().sub(D.off.clone().applyQuaternion(best));
    P.ik(s, W, hint);
  }
  fijarOrientacion(P, `wrist.${s}`, best);
  P.puño(s, o.cierre ?? 0.82);
  return best;
}

// tabla de poses (k y fase continuas). Cada una deja el cuerpo posado (sin apoyar); posar() apoya después.
const POSES = {
  // cabeza y vista hacia arriba, el cuerpo un poco hacia atrás
  mirar_arriba(P, o) {
    const k = o.k ?? 1;
    piernas(P, 0, 0, 0, 0, 0.06);
    brazosVar(P, o.brazos || 'abajo', o);
    P.girar('spine05', -0.05 * k, 0, 0); P.girar('spine03', -0.04 * k, 0, 0); P.girar('spine01', -0.05 * k, 0, 0);
    cabeza(P, (o.giro ?? 0), -0.75 * k);
  },
  aplaudir(P, o) {
    const f = (o.fase ?? 0) % 1, c = 0.5 + 0.5 * Math.cos(f * TAU);   // 1 = separadas … 0 = juntas (palmada en f = 0.5)
    piernas(P, 0, 0, 0, 0, 0.06);
    brazosAbajo(P);
    P.girar('spine01', -0.03, 0, 0);
    if (o.mirar !== false) cabeza(P, o.giro ?? 0, -0.55 * (o.kMirar ?? 1));
    P._manos = { tipo: 'aplaudir', c, alto: o.alto ?? 0 };
  },
  sombrero_en_alto(P, o) {
    const k = o.k ?? 1, f = o.fase ?? 0;
    piernas(P, 0, 0, 0, 0, 0.06); brazosAbajo(P);
    cabeza(P, 0, -0.5);
    P._manos = { tipo: 'alto', k, f };
  },
  quitarse_sombrero(P, o) {
    piernas(P, 0, 0, 0, 0, 0.06); brazosAbajo(P);
    const k = cl(o.k ?? 1);
    cabeza(P, 0, -0.08 * sm(k, 0.4, 0.8));
    P._manos = { tipo: 'quitar', k, final: o.final || 'alto' };
  },
  tirar_cuerda(P, o) {
    const f = o.fase ?? 0, s = Math.sin(f * TAU);
    piernas(P, 0.32, -0.12, 0.42, 0.2, 0.08);
    P.girar('spine05', -0.22 - 0.04 * s, 0, 0); P.girar('spine03', -0.05, 0, 0);
    cabeza(P, 0, -0.25);
    P._manos = { tipo: 'cuerda', f, cuerda: o.cuerda || null };
  },
  señalar_arriba(P, o) {
    const k = o.k ?? 1;
    piernas(P, 0, 0, 0, 0, 0.05); brazosAbajo(P);
    cabeza(P, 0, -0.6 * k);
    const d = (o.hacia || V(-0.25, 1, 0.45)).clone().normalize(), ab = n3(-0.1, -1, 0.05);
    const dd = ab.clone().lerp(d, sm(k, 0, 1)).normalize();
    P.apuntar(LIMB('R').ua, dd); P.apuntar(LIMB('R').la, ab.clone().lerp(d, sm(k, 0.1, 1)).normalize()); P.apuntar(['wrist.R'], dd);
    P.puño('R', lerp(0.35, 0.9, k), true);
  },
  manos_boca(P, o) {
    const k = cl(o.k ?? 1);
    piernas(P, 0, 0, 0, 0, 0.05); brazosAbajo(P);
    P.girar('spine01', 0.05 * k, 0, 0);
    cabeza(P, 0, -0.35 * (o.kMirar ?? 1));
    P._manos = { tipo: 'boca', k };
  },
};
function brazosVar(P, tipo, o) {
  const L = LIMB('L'), R = LIMB('R');
  switch (tipo) {
    case 'cruzados':
      P.apuntar(L.ua, n3(0.25, -1, 0.35)); P.apuntar(R.ua, n3(-0.25, -1, 0.42));
      P.apuntar(L.la, n3(-1, 0.18, 0.4)); P.apuntar(R.la, n3(1, 0.26, 0.32));
      P.apuntar(['wrist.L'], n3(-1, 0.1, 0.2)); P.apuntar(['wrist.R'], n3(1, 0.1, 0.2)); P.puño('L', 0.6); P.puño('R', 0.6); break;
    case 'espalda':
      P.apuntar(L.ua, n3(0.12, -1, -0.32)); P.apuntar(R.ua, n3(-0.12, -1, -0.32));
      P.apuntar(L.la, n3(-0.75, -0.55, -0.45)); P.apuntar(R.la, n3(0.75, -0.55, -0.45));
      P.apuntar(['wrist.L'], n3(-1, -0.2, -0.2)); P.apuntar(['wrist.R'], n3(1, -0.2, -0.2)); P.puño('L', 0.5); P.puño('R', 0.6); break;
    case 'juntas': P._manos = { tipo: 'juntas' }; brazosAbajo(P); break;
    case 'pecho': P._manos = { tipo: 'pecho' }; brazosAbajo(P); break;
    default: brazosAbajo(P, 0.1 + (o.abre ?? 0), 0.1 + (o.abre ?? 0));
  }
}
// las manos de cada pose (después de apoyar: así los puntos son los del cuerpo ya colocado)
function manosPose(P) {
  const M = P._manos; if (!M) return;
  const L = CU[P.cuerpoN].L, cz = 0.0;
  const pecho = enCuerpo(P, 'spine01'), cuello = enCuerpo(P, 'neck01');
  switch (M.tipo) {
    case 'aplaudir': {
      const sep = lerp(0.028, 0.17, M.c), y = lerp(pecho.y + 0.02, cuello.y + 0.22, M.alto), z = pecho.z + lerp(0.3, 0.26, M.alto);
      P.ik('L', V(sep / 2 + 0.01, y - 0.04, z), V(1, -0.8, -0.4)); P.ik('R', V(-sep / 2 - 0.01, y - 0.04, z), V(-1, -0.8, -0.4));
      // palmas enfrentadas, dedos hacia arriba y adelante
      fijarOrientacion(P, 'wrist.L', manoHacia(P, 'L', n3(-1, 0, 0), n3(0, 0.75, 0.65)));
      fijarOrientacion(P, 'wrist.R', manoHacia(P, 'R', n3(1, 0, 0), n3(0, 0.75, 0.65)));
      P.puño('L', 0.12); P.puño('R', 0.12);
      break;
    }
    case 'juntas': {   // manos cogidas delante, a la altura de la cintura
      const c = V(0, L.cintura - 0.02, pecho.z + 0.2);
      P.ik('L', c.clone().add(V(0.035, 0, 0)), V(1, -0.6, -0.3)); P.ik('R', c.clone().add(V(-0.035, 0.012, 0.01)), V(-1, -0.6, -0.3));
      fijarOrientacion(P, 'wrist.L', manoHacia(P, 'L', n3(-1, 0.2, 0.3), n3(-0.3, -0.6, 0.6)));
      fijarOrientacion(P, 'wrist.R', manoHacia(P, 'R', n3(0.2, 0.2, 1), n3(0.6, -0.5, 0.4)));
      P.puño('L', 0.5); P.puño('R', 0.45); break;
    }
    case 'pecho': {   // una mano en el pecho (sorpresa contenida)
      const c = V(0.02, pecho.y + 0.08, pecho.z + 0.17);
      P.ik('R', c, V(-1, -0.7, -0.2));
      fijarOrientacion(P, 'wrist.R', manoHacia(P, 'R', n3(0, 0, -1), n3(0.85, 0.35, 0)));
      P.puño('R', 0.25); break;
    }
    case 'boca': {
      const k = M.k, cab = enCuerpo(P, 'head'), boca = V(0, cab.y - 0.01, cab.z + 0.135);
      const reposoL = enCuerpo(P, 'wrist.L'), reposoR = enCuerpo(P, 'wrist.R');
      const tR = reposoR.clone().lerp(boca.clone().add(V(-0.02, -0.03, 0.03)), sm(k, 0, 1));
      const tL = reposoL.clone().lerp(boca.clone().add(V(0.035, -0.075, 0.035)), sm(k, 0.1, 1));
      P.ik('R', tR, V(-1, -0.8, -0.1)); P.ik('L', tL, V(1, -0.8, -0.1));
      if (k > 0.01) {
        fijarOrientacion(P, 'wrist.R', manoHacia(P, 'R', n3(0, 0, -1), n3(0.7, 0.7, 0)).slerp(qActual(P, 'wrist.R'), 1 - sm(k, 0.3, 1)));
        fijarOrientacion(P, 'wrist.L', manoHacia(P, 'L', n3(0, 0, -1), n3(-0.6, 0.75, 0)).slerp(qActual(P, 'wrist.L'), 1 - sm(k, 0.4, 1)));
      }
      P.puño('R', lerp(0.35, 0.15, k)); P.puño('L', lerp(0.35, 0.2, k));
      break;
    }
    case 'alto': {   // brazo derecho arriba con el sombrero en la mano (agitándolo con la fase); sin sombrero, la mano abierta
      if (P.sombrero && P.sombrero.userData.tipo !== 'capota') { quitarSombrero(P, M.k, 'arriba', M.f); break; }
      const k = M.k, sh = enCuerpo(P, 'upperarm01.R'), w = Math.sin(M.f * TAU) * sm(k, 0.7, 1);
      const arriba = sh.clone().add(V(-0.16 - 0.1 * w, 0.52, 0.14));
      const reposo = enCuerpo(P, 'wrist.R');
      P.ik('R', reposo.lerp(arriba, sm(k, 0, 1)), V(-1, -0.3, -0.3));
      fijarOrientacion(P, 'wrist.R', qActual(P, 'wrist.R').slerp(manoHacia(P, 'R', n3(0.1, 0.1, 1), n3(-0.1 - 0.3 * w, 1, 0.1)), sm(k, 0.3, 1)));
      P.puño('R', lerp(0.35, 0.1, k));
      break;
    }
    case 'quitar': quitarSombrero(P, M.k, M.final); break;
    case 'cuerda': {
      const cu = M.cuerda || V(0, 0, 0.42), f = M.f, s = Math.sin(f * TAU);
      const hA = cuello.y + 0.12 + 0.12 * s, hB = pecho.y - 0.05 - 0.12 * s;
      agarrar(P, 'R', V(cu.x, hA, cu.z), V(0, -1, 0), { antebrazo: V(0, 0.4, 1) });
      agarrar(P, 'L', V(cu.x, hB, cu.z), V(0, -1, 0), { antebrazo: V(0, 0.2, 1) });
      break;
    }
  }
}
// orientación de la mano (espacio del cuerpo) con la palma hacia «palma» y los dedos hacia «dedos»
function manoHacia(P, s, palma, dedos) {
  const D = datosPuño(P, s);
  const a = new THREE.Matrix4().makeBasis(D.dirMano, D.palma, new THREE.Vector3().crossVectors(D.dirMano, D.palma));
  const d = dedos.clone().normalize(), p = palma.clone().sub(d.clone().multiplyScalar(palma.dot(d))).normalize();
  const b = new THREE.Matrix4().makeBasis(d, p, new THREE.Vector3().crossVectors(d, p));
  return new THREE.Quaternion().setFromRotationMatrix(b.multiply(a.transpose()));
}
function qActual(P, hueso) { P.mesh.updateMatrixWorld(true); return P._q(hueso).multiply(P.bone[hueso].quaternion); }
// quitarse el sombrero (Otis): la mano sube al ala (0–0,3), lo coge (0,3–0,38), lo levanta (0,38–0,6) y lo alza para saludar o lo baja
// al pecho (0,6–1). El sombrero pasa de la cabeza a la mano en k = 0,38 sin moverse (su matriz relativa a la mano se mide ahí).
const K_COGE = 0.38;
function quitarSombrero(P, k, final, fase = 0) {
  const s = P.sombrero;
  const cab = enCuerpo(P, 'head');
  // punto del ala por donde se coge (delante a la derecha) en el espacio del cuerpo
  const ala = () => { ponerSombrero(P, 'cabeza'); s.updateMatrix(); return V(-0.07, 0.006, 0.075).applyMatrix4(s.matrix); };
  const reposo = enCuerpo(P, 'wrist.R');
  const agarreAla = (pt) => agarrar(P, 'R', pt, n3(-0.4, 0, 1), { antebrazo: V(0.2, 0.7, 0.6), cierre: 0.75, codo: V(-1, -0.4, -0.3) });
  if (!s) return;
  if (k <= K_COGE) {
    const pt = ala();
    if (k < 0.3) {
      // la mano sube hacia el ala
      const D = datosPuño(P, 'R');
      const W = pt.clone().sub(D.off.clone().applyQuaternion(manoHacia(P, 'R', n3(0.2, -0.3, -1), n3(0.3, 0.9, 0.2))));
      const t = sm(k, 0, 0.3);
      P.ik('R', reposo.clone().lerp(W, t), V(-1, -0.4, -0.3));
      if (t > 0.6) agarreAla(pt.clone().lerp(pt, 1));
    } else agarreAla(pt);
    ponerSombrero(P, 'cabeza');
    return;
  }
  // relativa a la mano, medida en el instante en que se coge (se cachea: la pose en K_COGE es siempre la misma)
  if (!s.userData.relMano) {
    const prev = P._manos; P._manos = null;
    const sav = Object.fromEntries(Object.entries(P.bone).map(([n, b]) => [n, b.quaternion.clone()])), rp = P.bone.root.position.clone();
    agarreAla(ala());
    s.userData.relMano = matHueso(P, 'wrist.R').invert().multiply(matHueso(P, 'head').multiply(s.userData.enCabeza));
    for (const n in sav) P.bone[n].quaternion.copy(sav[n]); P.bone.root.position.copy(rp); P._manos = prev;
  }
  const pt0 = ala();
  const u = sm(k, K_COGE, 0.62), w = sm(k, 0.6, 1);
  const subir = pt0.clone().add(V(-0.03, 0.12, 0.08));
  const wv = Math.sin(fase * TAU) * sm(k, 0.85, 1);
  const fin = final === 'pecho' ? V(-0.12, CU[P.cuerpoN].L.pecho + 0.02, 0.28)
    : final === 'arriba' ? enCuerpo(P, 'upperarm01.R').add(V(-0.13 - 0.1 * wv, 0.6, 0.1))
    : enCuerpo(P, 'upperarm01.R').add(V(-0.22, 0.42, 0.22));
  const pt = pt0.clone().lerp(subir, u).lerp(fin, w);
  agarreAla(pt);
  ponerSombrero(P, 'mano', s.userData.relMano);
}

// el posar ampliado: poses nuevas + las del kit; el sombrero en su sitio
function ampliar(P, cuerpoN) {
  P.cuerpoN = cuerpoN;
  const base = P.posar.bind(P);
  P.posar = (n, o = {}) => {
    P._manos = null;
    const f = POSES[n];
    if (!f) {
      base(n, o);
    } else {
      P.reset(); P.pose = n;
      f(P, o);
      if (o.cabeza) cabeza(P, o.cabeza[0] || 0, o.cabeza[1] || 0);
      if (o.peso) P.girar('spine05', 0, 0, o.peso);
      P.apoyar(o.suelo ?? 0);
    }
    if (P.sombrero && !(P._manos && (P._manos.tipo === 'quitar' || P._manos.tipo === 'alto'))) ponerSombrero(P, P._fueraSombrero ? 'fuera' : 'cabeza');
    if (!manosHacha(P)) manosPose(P);
    if (P._despues) P._despues(n, o);
    return P;
  };
  return P;
}

// ------------------------------------------------------------------ LA TELA NO SE METE EN LOS HUECOS
// La ropa del kit sigue la piel (se le notan el canalillo, los abdominales, la columna). La tela de verdad pasa por encima: los vértices de
// ropa del tronco salen hacia fuera hasta tapar las concavidades (solo hacia fuera: lo convexo no encoge) y se recalculan sus normales.
function suavizarTela(P, cuerpo, o = {}) {
  const L = CU[cuerpo].L, g = P.mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, nv = pos.count, idx = g.index.array;
  const mats = [].concat(P.mesh.material), tela = new Uint8Array(nv), fijo = new Uint8Array(nv);
  for (const gr of g.groups) {
    const sl = mats[gr.materialIndex].userData.slot, esTela = !(sl === 2 || sl === 5 || sl === 8 || sl === undefined || sl < 0);
    for (let t = gr.start; t < gr.start + gr.count; t++) { if (esTela) tela[idx[t]] = 1; else fijo[idx[t]] = 1; }
  }
  const map = new Map(), wid = new Int32Array(nv); let nw = 0;
  for (let i = 0; i < nv; i++) { const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`; let w = map.get(k); if (w === undefined) { w = nw++; map.set(k, w); } wid[i] = w; }
  let wp = new Float32Array(nw * 3); const wn = new Float32Array(nw * 3), act = new Uint8Array(nw), wf = new Uint8Array(nw);
  for (let i = 0; i < nv; i++) { const w = wid[i]; wp[w * 3] = pos.getX(i); wp[w * 3 + 1] = pos.getY(i); wp[w * 3 + 2] = pos.getZ(i); wn[w * 3] += nor.getX(i); wn[w * 3 + 1] += nor.getY(i); wn[w * 3 + 2] += nor.getZ(i); if (tela[i]) act[w] = 1; if (fijo[i]) wf[w] = 1; }
  const y0 = o.y0 ?? L.cintura - 0.2, y1 = o.y1 ?? L.cuello - 0.005, xm = o.xm ?? L.hombroX - 0.035;
  for (let w = 0; w < nw; w++) { const l = Math.hypot(wn[w * 3], wn[w * 3 + 1], wn[w * 3 + 2]) || 1; wn[w * 3] /= l; wn[w * 3 + 1] /= l; wn[w * 3 + 2] /= l;
    const y = wp[w * 3 + 1]; if (wf[w] || y < y0 || y > y1 || Math.abs(wp[w * 3]) > xm) act[w] = 0; }
  const adj = Array.from({ length: nw }, () => []);
  for (let t = 0; t < idx.length; t += 3) for (let a = 0; a < 3; a++) { const u = wid[idx[t + a]], v = wid[idx[t + (a + 1) % 3]]; if (u !== v) { if (!adj[u].includes(v)) adj[u].push(v); if (!adj[v].includes(u)) adj[v].push(u); } }
  const its = o.iter ?? 30, lam = 0.55;
  for (let it = 0; it < its; it++) {
    const np = wp.slice();
    for (let w = 0; w < nw; w++) {
      if (!act[w] || !adj[w].length) continue;
      let ax = 0, ay = 0, az = 0; for (const q of adj[w]) { ax += wp[q * 3]; ay += wp[q * 3 + 1]; az += wp[q * 3 + 2]; }
      const n = adj[w].length, dx = ax / n - wp[w * 3], dy = ay / n - wp[w * 3 + 1], dz = az / n - wp[w * 3 + 2];
      const sp = dx * wn[w * 3] + dy * wn[w * 3 + 1] + dz * wn[w * 3 + 2];
      if (sp > 0) { np[w * 3] += lam * sp * wn[w * 3]; np[w * 3 + 1] += lam * sp * wn[w * 3 + 1]; np[w * 3 + 2] += lam * sp * wn[w * 3 + 2]; }
    }
    wp = np;
  }
  // corsé (damas): el delantero del corpiño es una superficie lisa (sin pechos marcados): se ajusta una superficie suave z = f(x, y)
  // a la tela del delantero y se lleva la tela hacia ella (del todo en el centro, nada en los bordes de la zona)
  if (o.corse) {
    const yA = L.cintura + 0.05, yB = L.base - 0.035, xA = 0.14, yc = (yA + yB) / 2, hy = (yB - yA) / 2;
    const fila = (x, y) => { const t = (y - yc) / hy, x2 = (x / xA) ** 2; return [1, t, t * t, t * t * t, x2, x2 * t, x2 * t * t]; };
    const nB = 7, A = Array.from({ length: nB }, () => new Float64Array(nB + 1)), zona = [];
    for (let w = 0; w < nw; w++) {
      const x = wp[w * 3], y = wp[w * 3 + 1], z = wp[w * 3 + 2];
      if (!act[w] || y < yA || y > yB || Math.abs(x) > xA || z < 0.04 || wn[w * 3 + 2] < 0.25) continue;
      zona.push(w);
      const f = fila(x, y);
      for (let r = 0; r < nB; r++) { for (let c = 0; c < nB; c++) A[r][c] += f[r] * f[c]; A[r][nB] += f[r] * z; }
    }
    for (let r = 0; r < nB; r++) A[r][r] += 1e-6;
    for (let c = 0; c < nB; c++) {          // Gauss con pivote
      let pr = c; for (let r = c + 1; r < nB; r++) if (Math.abs(A[r][c]) > Math.abs(A[pr][c])) pr = r;
      [A[c], A[pr]] = [A[pr], A[c]];
      for (let r = 0; r < nB; r++) if (r !== c) { const m = A[r][c] / A[c][c]; for (let q = c; q <= nB; q++) A[r][q] -= m * A[c][q]; }
    }
    const coef = A.map((r, i) => r[nB] / r[i]);
    for (const w of zona) {
      const x = wp[w * 3], y = wp[w * 3 + 1], f = fila(x, y).reduce((acc, v, i) => acc + v * coef[i], 0);
      const e = Math.min(sm(y, yA, yA + 0.05), 1 - sm(y, yB - 0.04, yB), 1 - sm(Math.abs(x), xA - 0.04, xA));
      wp[w * 3 + 2] = lerp(wp[w * 3 + 2], f + 0.003, e * (o.corse === true ? 1 : o.corse));
    }
  }
  // normales nuevas (por caras, en la malla soldada) para lo que se ha movido y su vecindad
  const fn = new Float32Array(nw * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = wid[idx[t]], b = wid[idx[t + 1]], c = wid[idx[t + 2]];
    const ux = wp[b * 3] - wp[a * 3], uy = wp[b * 3 + 1] - wp[a * 3 + 1], uz = wp[b * 3 + 2] - wp[a * 3 + 2];
    const vx = wp[c * 3] - wp[a * 3], vy = wp[c * 3 + 1] - wp[a * 3 + 1], vz = wp[c * 3 + 2] - wp[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { fn[q * 3] += nx; fn[q * 3 + 1] += ny; fn[q * 3 + 2] += nz; }
  }
  const toca = new Uint8Array(nw); for (let w = 0; w < nw; w++) if (act[w]) { toca[w] = 1; for (const q of adj[w]) if (!wf[q]) toca[q] = 1; }
  for (let i = 0; i < nv; i++) {
    const w = wid[i]; pos.setXYZ(i, wp[w * 3], wp[w * 3 + 1], wp[w * 3 + 2]);
    if (toca[w]) { const l = Math.hypot(fn[w * 3], fn[w * 3 + 1], fn[w * 3 + 2]) || 1; nor.setXYZ(i, fn[w * 3] / l, fn[w * 3 + 1] / l, fn[w * 3 + 2] / l); }
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
}

// ------------------------------------------------------------------ PERSONAJES
function nuevaPersona(cuerpo, mats, vestir, o = {}) {
  const P = K.persona(cuerpo, mats, vestir, { radioPie: 0.032, extraPie: 0.006 });
  if (o.suavizar !== false) suavizarTela(P, cuerpo, o.suave || {});
  P.mesh.userData.cuerpo = true;
  ampliar(P, cuerpo);
  P.G.userData.persona = P;
  return P;
}
function tonoPiel(s, o) { return o.piel ?? elegir(PAL.piel, s, 3); }
export function caballero(S, o = {}) {
  K = S.R;
  const s = o.seed ?? 1;
  const cuerpo = o.cuerpo || ['hombre', 'hombre_ancho', 'hombre_alto', 'hombre'][Math.floor(rnd(s * 3.7) * 4)];
  const colPelo = o.pelo ?? elegir(PAL.pelo, s, 4);
  const mats = {
    levita: T.pano(variar(o.color ?? elegir(PAL.levita, s, 1), s, 1, 0.05), 0),
    chaleco: T.pano(variar(typeof o.chaleco === 'number' ? o.chaleco : elegir(PAL.chaleco, s, 2), s, 2), 4),
    pantalon: T.sarga(variar(o.pantalon ?? elegir(PAL.pantalon, s, 5), s, 5), 1),
    camisa: T.lino(0xdcd6c8, 6), corbata: T.seda(0x0c0c0d, 7),
    botas: T.cuero(0x141210, 7), guantes: T.cuero(elegir([0x2a2622, 0x4a4640, 0x3a2e24, 0x6a6258], s, 12), 7),
    piel: T.piel(tonoPiel(s, o)), pelo: T.pelo(colPelo), barba: T.pelo(o.colorBarba ?? colPelo), ojos: T.ojos(),
  };
  const barba = o.barba === true ? ['patillas', 'completa', 'otis'][Math.floor(rnd(s * 5.9) * 3)] : (o.barba ?? (rnd(s * 2.3) < 0.55 ? ['patillas', 'completa', 'otis'][Math.floor(rnd(s * 5.9) * 3)] : false));
  const vo = { ...o, barba, levita: o.levita !== false, guantes: o.guantes ?? rnd(s * 8.1) < 0.25 };
  const P = nuevaPersona(cuerpo, mats, vestirCaballero(cuerpo, vo));
  if (vo.levita) {
    const f = prendaConPiel(P, geoFaldon(CU[cuerpo], { largo: o.largoFaldon ?? 0.05 + rnd(s * 4.4) * 0.05, lod: LOD }), mats.levita, (u, x, z) => {
      const a = Math.abs(Math.atan2(x, z - 0.03));          // 0 delante … π detrás
      return u * u * lerp(0.9, 0.35, a / Math.PI);
    });
    f.name = 'faldon'; P.faldon = f;
  }
  const som = o.sombrero ?? (rnd(s * 6.3) < 0.72 ? 'copa' : 'bombin');
  if (som) crearSombrero(P, som, { alto: som === 'copa' ? 0.155 + rnd(s * 1.9) * 0.03 : undefined, color: som === 'copa' ? (rnd(s * 4.1) < 0.85 ? 0x0e0e10 : 0x3a3632) : (rnd(s * 4.1) < 0.7 ? 0x121212 : 0x3a2c22) });
  P.tipo = 'caballero';
  return P.posar('depie');
}
export function dama(S, o = {}) {
  K = S.R;
  const s = o.seed ?? 1, cuerpo = 'mujer';
  const colV = variar(o.color ?? elegir(PAL.vestido, s, 1), s, 1);
  const chal = o.chal ?? rnd(s * 3.3) < 0.5;
  const colChal = variar(o.colorChal ?? elegir(PAL.chal, s, 2), s, 2), orla = variar(elegir([0x6a2a22, 0x1a1a1a, 0x8a6a3a, 0x2a3a2a, 0x3a2030], s, 11), s, 11);
  const colPelo = o.pelo ?? elegir(PAL.pelo, s, 4);
  const mats = {
    corpino: T.seda(colV, 0), cuellito: T.lino(0xece8de, 6), chal: T.pano(colChal, 4), orla: T.pano(orla, 4),
    oculto: mat('oculto', () => { const m = new THREE.MeshBasicMaterial({ visible: false }); m.userData.slot = -1; return m; }),
    piel: T.piel(tonoPiel(s, o)), pelo: T.pelo(colPelo), ojos: T.ojos(), guantes: T.cuero(0xd8d0bc, 6),
  };
  const P = nuevaPersona(cuerpo, mats, vestirDama(cuerpo, { ...o, mujer: true, chal, guantes: o.guantes ?? rnd(s * 8.1) < 0.4 }), { suave: { corse: true } });
  const falda = prendaConPiel(P, geoFalda(CU[cuerpo], { radio: o.radio ?? 0.46 + rnd(s * 5.1) * 0.1, volantes: o.volantes ?? (rnd(s * 2.9) < 0.6 ? 3 : 0), pliegues: 20 + Math.floor(rnd(s * 7.7) * 8), lod: LOD }),
    T.seda(variar(colV, s, 9, 0.03), 1), (u) => 0.0);
  falda.name = 'falda'; P.falda = falda;
  if (o.capota !== false) crearSombrero(P, 'capota', { color: o.colorCapota ?? elegir(PAL.capota, s, 6), paja: o.paja ?? rnd(s * 6.6) < 0.3, cinta: elegir([0x3a2a3a, 0x2a3440, 0x5a2a2c, 0x1a1a1a, 0x6a5a3a, 0x3a4a3a, 0x7a6a5a], s, 13) });
  P.tipo = 'dama';
  return P.posar('depie');
}
export function obrero(S, o = {}) {
  K = S.R;
  const s = o.seed ?? 1;
  const cuerpo = o.cuerpo || ['hombre', 'hombre_ancho', 'hombre', 'hombre_alto'][Math.floor(rnd(s * 3.7) * 4)];
  const colPelo = o.pelo ?? elegir(PAL.pelo, s, 4);
  const mats = {
    camisa: T.lino(variar(o.camisa ?? elegir(PAL.camisaObrero, s, 1), s, 1, 0.03), 6), chaleco: T.pano(variar(typeof o.chaleco === 'number' ? o.chaleco : elegir(PAL.chalecoObrero, s, 2), s, 2), 4),
    pantalon: T.lona(variar(o.pantalon ?? elegir(PAL.pantObrero, s, 5), s, 5), 1), tirantes: T.cuero(0x3a2a1e, 7), panuelo: T.lino(o.panuelo ?? 0x5a2a24, 4),
    botas: T.cuero(0x221c16, 7), piel: T.piel(tonoPiel(s, o)), pelo: T.pelo(colPelo), barba: T.pelo(colPelo), ojos: T.ojos(),
  };
  const barba = o.barba ?? (rnd(s * 2.3) < 0.4 ? ['patillas', 'completa'][Math.floor(rnd(s * 5.9) * 2)] : false);
  const P = nuevaPersona(cuerpo, mats, vestirObrero(cuerpo, { ...o, barba, chaleco: o.chaleco !== false && (o.chaleco ?? rnd(s * 4.9) < 0.7), remangado: o.remangado ?? rnd(s * 6.1) < 0.4, panuelo: o.panuelo ?? rnd(s * 1.7) < 0.35 }));
  if (o.delantal ?? rnd(s * 9.3) < 0.25) { const d = prendaConPiel(P, geoDelantal(CU[cuerpo]), T.cuero(0x5a3e28, 0), (u, x) => u * 0.7); d.name = 'delantal'; }
  if (o.gorra ?? rnd(s * 6.3) < 0.75) crearSombrero(P, 'gorra', { color: elegir(PAL.gorra, s, 6) });
  P.tipo = 'obrero';
  return P.posar('depie');
}
export function otis(S, o = {}) {
  const lev = o.levita !== false;
  const P = lev
    ? caballero(S, { seed: 1854, cuerpo: 'hombre_ancho', barba: 'otis', color: 0x151517, chaleco: 0x161616, pantalon: 0x2b2b2c, pelo: 0x2a1e16, colorBarba: 0x2e2219, piel: 0xc99a7c, sombrero: o.sombrero ?? 'copa', guantes: false, largoFaldon: 0.07, ...o })
    : caballero(S, { seed: 1852, cuerpo: 'hombre_ancho', barba: 'otis', levita: false, chaleco: 0x2e2a26, pantalon: 0x3a3632, pelo: 0x2a1e16, colorBarba: 0x2e2219, piel: 0xc99a7c, sombrero: o.sombrero ?? false, remangado: o.remangado ?? false, ...o });
  P.tipo = 'otis';
  return P;
}

// ------------------------------------------------------------------ EL AYUDANTE Y SU HACHA
// Hacha de mango largo (≈ 90 cm): mango de fresno algo curvado con el pomo, hoja de hierro forjado gris oscuro con el filo más claro.
// Ejes del hacha: el mango a lo largo de +y (0 = pomo, LARGO = cabeza), el filo hacia +z.
const HACHA = { largo: 0.9 };
function geoHacha() {
  const G = new THREE.Group();
  const fresno = mat('fresno', () => tag(K.pbr('madera_fina', { rep: [0.25, 2], color: 0xc9b08a, rough: 0.55 }), 4));
  const hierro = mat('hierroHacha', () => tag(K.pbr('hierro_forjado', { rep: [0.6, 0.6], color: 0x55575a, rough: 0.5, metal: 0.85 }), 7));
  const filo = mat('filoHacha', () => tag(new THREE.MeshStandardMaterial({ color: 0xb4b7ba, metalness: 1, roughness: 0.28 }), 6));
  // mango: sección oval (3,6 × 2,6 cm), más grueso en el pomo, con una curva suave
  const L = HACHA.largo, pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(V(0, t * L, -0.012 * Math.sin(t * Math.PI) - (t < 0.06 ? 0.006 * (1 - t / 0.06) : 0))); }
  const cur = new THREE.CatmullRomCurve3(pts);
  const mg = new THREE.TubeGeometry(cur, 40, 0.0155, 12, false);
  const p = mg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = y / L, c = cur.getPointAt(cl(t)), dx = p.getX(i) - c.x, dz = p.getZ(i) - c.z;
    const k = 1 + (t < 0.05 ? 0.35 * (1 - t / 0.05) : 0) - 0.08 * sm(t, 0.15, 0.6);
    p.setX(i, c.x + dx * k * 0.85); p.setZ(i, c.z + dz * k * 1.12);
  }
  mg.computeVertexNormals();
  const mango = new THREE.Mesh(mg, fresno); G.add(mango);
  const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 8), fresno); tapa.scale.set(0.85 * 1.35, 0.5, 1.12 * 1.35); tapa.position.set(0, 0, -0.006); G.add(tapa);
  // cabeza: perfil de hacha americana (ojo, mejillas, hoja que se abre hacia el filo), extruida con bisel; el filo aparte
  const s = new THREE.Shape();
  s.moveTo(-0.045, 0.03); s.lineTo(-0.045, -0.03); s.lineTo(0.0, -0.032); s.quadraticCurveTo(0.07, -0.04, 0.125, -0.075);
  s.lineTo(0.135, -0.07); s.quadraticCurveTo(0.15, 0.0, 0.135, 0.07); s.lineTo(0.125, 0.075); s.quadraticCurveTo(0.07, 0.04, 0.0, 0.032); s.lineTo(-0.045, 0.03);
  const hg = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, curveSegments: 10 });
  hg.translate(0, 0, -0.015);
  const hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), f = cl((x - 0.01) / 0.13); hp.setZ(i, hp.getZ(i) * (1 - 0.82 * f * f)); }   // la hoja se afila
  hg.computeVertexNormals();
  const cabezaH = new THREE.Mesh(hg, hierro);
  // la hoja en el plano yz: x de la forma → +z del hacha; y de la forma → y (a lo largo del mango)
  cabezaH.rotation.set(0, -Math.PI / 2, 0); cabezaH.position.set(0, L - 0.045, 0.0);
  G.add(cabezaH);
  const fg = new THREE.BoxGeometry(0.003, 0.15, 0.012); const fm = new THREE.Mesh(fg, filo);
  const fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const yy = fp.getY(i); fp.setZ(i, fp.getZ(i) - (yy / 0.075) ** 2 * 0.01); }
  fg.computeVertexNormals();
  fm.position.set(0, L - 0.045, 0.142); G.add(fm);
  G.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  G.userData.filo = V(0, L - 0.045, 0.148);       // centro del filo (espacio del hacha)
  return G;
}
// trayectoria del golpe (espacio del cuerpo, con el cuerpo ya posado): pomo y dirección del mango según k
function golpe(P, k) {
  // claves del golpe (espacio del cuerpo, relativas al hombro derecho y al pecho, que ya están girados por la pose):
  // 0 = levantada sobre el hombro derecho (la hoja detrás, arriba) · 0,35 = pasa por encima de la cabeza · 0,6 = mango horizontal delante
  // del pecho (aquí suele tocar la cuerda) · 1 = hoja abajo delante del cuerpo, a la izquierda
  const hR = enCuerpo(P, 'upperarm01.R'), pe = enCuerpo(P, 'spine01');
  const E = [0, 0.35, 0.6, 1];
  const Kp = [hR.clone().add(V(0.12, 0.1, 0.12)), hR.clone().add(V(0.18, 0.12, 0.25)), pe.clone().add(V(-0.02, 0.06, 0.44)), pe.clone().add(V(0.04, -0.26, 0.34))];
  const Dd = [n3(-0.35, 0.8, -0.5), n3(-0.1, 0.85, 0.5), n3(0.25, 0.1, 1), n3(0.3, -0.7, 0.65)];
  const en = e => {        // posición del pomo y dirección del mango para el parámetro del arco e (Catmull-Rom entre claves)
    e = cl(e); let i = 0; while (i < 2 && e > E[i + 1]) i++;
    const t = (e - E[i]) / (E[i + 1] - E[i]), g = (A, j) => A[Math.max(0, Math.min(3, j))];
    const cr = (A) => { const p0 = g(A, i - 1), p1 = g(A, i), p2 = g(A, i + 1), p3 = g(A, i + 2), t2 = t * t, t3 = t2 * t;
      return p1.clone().multiplyScalar(2).add(p2.clone().sub(p0).multiplyScalar(t)).add(p0.clone().multiplyScalar(2).sub(p1.clone().multiplyScalar(5)).add(p2.clone().multiplyScalar(4)).sub(p3).multiplyScalar(t2))
        .add(p1.clone().multiplyScalar(3).sub(p0).sub(p2.clone().multiplyScalar(3)).add(p3).multiplyScalar(t3)).multiplyScalar(0.5); };
    return { pomo: cr(Kp), dir: cr(Dd).normalize() };
  };
  const e = eGolpe(k), a = en(e);
  // el filo mira hacia donde va la hoja (perpendicular al mango)
  const h = q => q.pomo.clone().addScaledVector(q.dir, HACHA.largo);
  const e0 = Math.max(0, Math.min(e - 0.01, 0.98)), b0 = en(e0), b1 = en(e0 + 0.02);
  const mv = h(b1).sub(h(b0)), tg = mv.sub(a.dir.clone().multiplyScalar(mv.dot(a.dir))).normalize();
  return { pomo: a.pomo, dir: a.dir, filoHacia: tg, e };
}
// tiempo del golpe: arranca despacio y acelera (como un golpe de verdad)
const eGolpe = k => { k = cl(k); return k * k * (2.2 - 1.2 * k); };
export function ayudante(S, o = {}) {
  const P = obrero(S, { seed: o.seed ?? 77, cuerpo: 'hombre', gorra: true, chaleco: true, remangado: true, barba: false, delantal: false, panuelo: false, ...o });
  const h = geoHacha(); h.name = 'hacha'; P.mesh.add(h); P.extra.push(h); P.hachaG = h;
  P.tipo = 'ayudante';
  P.hacha = k => P.posar('hacha', { k });
  P.userData = P.userData || {};
  P.userData.filo = () => { h.updateMatrixWorld(true); return h.localToWorld(h.userData.filo.clone()); };
  P.G.userData.filo = P.userData.filo;
  return P.posar('hacha', { k: 0 });
}
POSES.hacha = (P, o) => {
  const k = cl(o.k ?? 0), e = sm(k, 0, 1);
  // pies separados, el izquierdo delante; el tronco gira de derecha (preparado) a izquierda y se inclina al golpear
  piernas(P, 0.22, -0.1, 0.12 + 0.1 * e, 0.06 + 0.12 * e, 0.09);
  P.girar('spine05', 0.05 + 0.2 * e, lerp(-0.22, 0.28, e), 0);
  P.girar('spine03', 0.02 + 0.08 * e, lerp(-0.12, 0.12, e), 0);
  cabeza(P, lerp(0.15, -0.1, e), lerp(-0.1, 0.25, e));
  P._manos = { tipo: 'hacha', k };
};
function manosHacha(P) {
  const M = P._manos; if (!M || M.tipo !== 'hacha' || !P.hachaG) return false;
  const g = golpe(P, M.k), h = P.hachaG;
  // el hacha: pomo en g.pomo, mango a lo largo de g.dir, filo hacia delante en el plano del golpe
  const y = g.dir.clone(), zf = g.filoHacia.clone().sub(y.clone().multiplyScalar(g.filoHacia.dot(y))).normalize(), x = new THREE.Vector3().crossVectors(y, zf);
  h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, zf)); h.position.copy(g.pomo); h.updateMatrix();
  // manos: la izquierda junto al pomo; la derecha cerca de la hoja al principio y resbala hacia la izquierda al golpear
  const dR = lerp(0.4, 0.14, sm(g.e, 0.08, 0.5)), dL = 0.06, u = sm(g.e, 0.2, 0.9);
  agarrar(P, 'L', g.pomo.clone().addScaledVector(g.dir, dL), g.dir.clone().negate(), { antebrazo: V(-0.5, 0.2, 1), codo: V(lerp(0.4, 0.8, u), -1, lerp(0.3, -0.1, u)) });
  agarrar(P, 'R', g.pomo.clone().addScaledVector(g.dir, dR), g.dir.clone().negate(), { antebrazo: V(-0.3, 0.3, 1), codo: V(-1, lerp(-0.4, -1, u), lerp(-0.1, -0.2, u)) });
  return true;
}

// ------------------------------------------------------------------ MULTITUD
// Cerca: personas de verdad (con esqueleto). Lejos: cuerpos posados y horneados sin esqueleto, reducidos (agrupando vértices) y en
// InstancedMesh: unos pocos modelos, colores por instancia (levita, pantalón o falda, piel, sombrero, chaleco o chal, pelo) y animación en
// el sombreador (mezcla de poses horneadas: palmas abiertas/juntas y brazo arriba; giro de la cabeza; paso de las piernas).
export function multitud(S, o = {}) {
  K = S.R;
  const G = new THREE.Group(); G.name = 'multitud';
  const seed = o.seed ?? 7;
  const mira = o.mira || V(0, 9, 0);
  // puntos
  let pts = o.puntos ? o.puntos.map(p => p.clone()) : repartir(o, seed);
  const n = Math.min(o.n ?? 200, pts.length);
  pts = pts.slice(0, n);
  // los de cerca: los más próximos a cercaDe (por defecto, los del borde más cercano a la torre)
  const ref = o.cercaDe || new THREE.Vector3(mira.x, pts.length ? pts[0].y : 0, mira.z);
  const orden = pts.map((p, i) => [p.distanceTo(ref), i]).sort((a, b) => a[0] - b[0]);
  const nCerca = Math.min(o.cerca ?? 8, n);
  const cerca = new Set(orden.slice(0, nCerca).map(x => x[1]));
  const gente = [];
  // personas de verdad
  let kc = 0;
  for (let i = 0; i < n; i++) if (cerca.has(i)) {
    const sd = seed * 100 + i, r = rnd(sd * 1.3), p = pts[i];
    const per = r < 0.5 ? caballero(S, { seed: sd }) : r < 0.85 ? dama(S, { seed: sd }) : obrero(S, { seed: sd, delantal: false });
    per.G.position.copy(p);
    const a = Math.atan2(mira.x - p.x, mira.z - p.z) + (rnd(sd * 2.7) - 0.5) * 0.7;
    per.G.rotation.y = a; const sc = 0.95 + rnd(sd * 5.1) * 0.07; per.G.scale.setScalar(sc);
    per._var = { fase: rnd(sd * 7.7), giro: (rnd(sd * 3.9) - 0.5) * 0.6, brazos: ['abajo', 'abajo', 'cruzados', 'espalda', 'juntas', 'pecho'][Math.floor(rnd(sd * 8.3) * 6)], vel: 2.2 + rnd(sd * 4.4) * 0.9 };
    if (per.tipo === 'dama' && per._var.brazos === 'cruzados') per._var.brazos = 'juntas';
    if (per.tipo !== 'dama' && per._var.brazos === 'juntas') per._var.brazos = 'abajo';
    G.add(per.G); gente.push(per); kc++;
  }
  // de lejos: horneados
  const lejos = pts.filter((p, i) => !cerca.has(i));
  let inst = null;
  if (lejos.length) inst = multitudLejos(S, G, lejos, mira, seed, o);
  G.userData.personas = gente;
  G.userData.inst = inst;
  G.userData.animar = (t, modo = 'mirar', op = {}) => animarMultitud(G, t, modo, op);
  G.userData.animar(0, 'mirar');
  return G;
}
// reparto de puntos (Poisson: a ≥ 0,55 m unos de otros) en un círculo (o anillo) alrededor de centro, o en el polígono o.zona
function repartir(o, seed) {
  const c = o.centro || V(0, 0, 0), R = o.radio ?? 8, R0 = o.radioMin ?? 0, dmin = o.sep ?? 0.56, n = o.n ?? 200;
  const pts = [], grid = new Map(), cs = dmin / Math.SQRT2, key = (x, z) => `${Math.floor(x / cs)},${Math.floor(z / cs)}`;
  const ok = (x, z) => {
    const r = Math.hypot(x - c.x, z - c.z); if (r > R || r < R0) return false;
    if (o.dentro && !o.dentro(x, z)) return false;
    const gx = Math.floor(x / cs), gz = Math.floor(z / cs);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const q = grid.get(`${gx + i},${gz + j}`); if (q && Math.hypot(q.x - x, q.z - z) < dmin) return false; }
    return true;
  };
  let tries = 0;
  // primero cerca del anillo interior (la gente se agolpa junto a la torre)
  while (pts.length < n && tries < n * 60) {
    tries++;
    const u = rnd(seed * 31.7 + tries * 1.618), v = rnd(seed * 17.3 + tries * 2.414);
    const rr = R0 + (R - R0) * Math.pow(u, 1.25), a = v * TAU;
    const x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr;
    if (ok(x, z)) { const p = V(x, c.y, z); pts.push(p); grid.set(key(x, z), p); }
  }
  return pts;
}

// ---- horneado de un cuerpo posado (malla sin esqueleto) ----
// Devuelve, para cada pose de la lista, las posiciones y normales de todos los vértices de la persona (cuerpo + faldas + sombrero) en el
// espacio de la persona, más los triángulos y el «slot» de color de cada triángulo.
function hornearPoses(P, poses) {
  P.G.position.set(0, 0, 0); P.G.rotation.set(0, 0, 0); P.G.scale.set(1, 1, 1);
  const mallas = []; P.G.traverse(m => { if (m.isMesh && m.visible !== false) mallas.push(m); });
  const res = poses.map(([n, op]) => {
    P.posar(n, op); P.G.updateMatrixWorld(true);
    const out = [];
    for (const m of mallas) {
      const vis = m.visible && (!m.parent || visibleArriba(m));
      const g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, nv = pa.count;
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
      if (m.isSkinnedMesh) {
        m.skeleton.update();
        const bm = m.skeleton.boneMatrices, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, M = new THREE.Matrix4(), e = M.elements;
        for (let v = 0; v < nv; v++) {
          e.fill(0);
          for (let c = 0; c < 4; c++) { const w = sw.getComponent(v, c); if (!w) continue; const b = si.getComponent(v, c) * 16; for (let q = 0; q < 16; q++) e[q] += bm[b + q] * w; }
          _v.fromBufferAttribute(pa, v).applyMatrix4(M); pos.set([_v.x, _v.y, _v.z], v * 3);
          _v.fromBufferAttribute(na, v).transformDirection(M); nor.set([_v.x, _v.y, _v.z], v * 3);
        }
      } else {
        const M = m.matrixWorld;
        for (let v = 0; v < nv; v++) {
          _v.fromBufferAttribute(pa, v).applyMatrix4(M); pos.set([_v.x, _v.y, _v.z], v * 3);
          _v.fromBufferAttribute(na, v).transformDirection(M); nor.set([_v.x, _v.y, _v.z], v * 3);
        }
      }
      out.push({ m, pos, nor, vis });
    }
    return out;
  });
  return { mallas, res };
}
function visibleArriba(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
// reduce la malla agrupando vértices en celdas (de tamaño «celda»), por slot y por orientación (no junta las dos caras de un ala)
function reducir(H, celda, extraAttr, celdaExtra = celda * 0.75) {
  const { mallas, res } = H, np = res.length;
  const clusters = new Map(), cl0 = []; let nc = 0;
  const tris = [];
  mallas.forEach((m, mi) => {
    const g = m.geometry, idx = g.index ? g.index.array : null, nTri = (idx ? idx.length : g.attributes.position.count) / 3;
    const mats = [].concat(m.material), groups = g.groups.length ? g.groups : [{ start: 0, count: nTri * 3, materialIndex: 0 }];
    const base = res[0][mi];
    if (!base.vis) return;
    const vmap = new Int32Array(g.attributes.position.count).fill(-1);
    const extra = extraAttr(m), esC = !!m.userData.cuerpo, ce = esC ? celda : celdaExtra;
    for (const gr of groups) {
      const mt = mats[gr.materialIndex] || mats[0]; if (!mt || mt.visible === false) continue;
      const slot = mt.userData.slot ?? 0; if (slot < 0) continue;
      for (let t = gr.start; t < gr.start + gr.count; t += 3) {
        const tv = [];
        for (let a = 0; a < 3; a++) {
          const v = idx ? idx[t + a] : t + a;
          const px = base.pos[v * 3], py = base.pos[v * 3 + 1], pz = base.pos[v * 3 + 2];
          const nx = base.nor[v * 3], ny = base.nor[v * 3 + 1], nz = base.nor[v * 3 + 2];
          const ob = esC ? 9 : (nx > 0 ? 1 : 0) | (ny > 0 ? 2 : 0) | (nz > 0 ? 4 : 0);
          const key = `${mi > 0 && !esC ? 'x' : ''}${Math.floor(px / ce)},${Math.floor(py / ce)},${Math.floor(pz / ce)},${slot},${ob}`;
          let c = clusters.get(key);
          if (c === undefined) { c = nc++; clusters.set(key, c); cl0.push({ slot, m: [], ex: [0, 0, 0, 0] }); }
          const C = cl0[c];
          if (vmap[v] !== c) { C.m.push([mi, v]); const ev = extra(v); for (let q = 0; q < 4; q++) C.ex[q] += ev[q]; vmap[v] = c; }
          tv.push(c);
        }
        if (tv[0] !== tv[1] && tv[1] !== tv[2] && tv[0] !== tv[2]) tris.push(tv[0], tv[1], tv[2]);
      }
    }
  });
  // posiciones y normales medias de cada grupo, en cada pose
  const P = [], N = []; for (let k = 0; k < np; k++) { P.push(new Float32Array(nc * 3)); N.push(new Float32Array(nc * 3)); }
  const slot = new Float32Array(nc), ex = new Float32Array(nc * 4);
  for (let c = 0; c < nc; c++) {
    const C = cl0[c], nm = C.m.length; slot[c] = C.slot;
    for (let q = 0; q < 4; q++) ex[c * 4 + q] = C.ex[q] / nm;
    for (let k = 0; k < np; k++) {
      let x = 0, y = 0, z = 0, a = 0, b = 0, d = 0;
      for (const [mi, v] of C.m) { const r = res[k][mi]; x += r.pos[v * 3]; y += r.pos[v * 3 + 1]; z += r.pos[v * 3 + 2]; a += r.nor[v * 3]; b += r.nor[v * 3 + 1]; d += r.nor[v * 3 + 2]; }
      const l = Math.hypot(a, b, d) || 1;
      P[k].set([x / nm, y / nm, z / nm], c * 3); N[k].set([a / l, b / l, d / l], c * 3);
    }
  }
  // triángulos repetidos fuera
  const seen = new Set(), T2 = [];
  for (let t = 0; t < tris.length; t += 3) { const s = [tris[t], tris[t + 1], tris[t + 2]].sort((a, b) => a - b).join(','); if (!seen.has(s)) { seen.add(s); T2.push(tris[t], tris[t + 1], tris[t + 2]); } }
  return { nc, P, N, slot, ex, idx: T2 };
}
// normal → 2 floats (octaedro)
function oct(x, y, z) {
  const l = Math.abs(x) + Math.abs(y) + Math.abs(z); let u = x / l, v = y / l;
  if (z < 0) { const uu = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1), vv = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1); u = uu; v = vv; }
  return [u, v];
}
const GLSL_COMUN = `
attribute vec3 pA; attribute vec3 pB; attribute vec3 pC;
attribute vec4 nAB; attribute vec4 nCs; attribute vec4 aInfo;
attribute vec4 iCol; attribute vec4 iVar;
uniform float uT, uClap, uRaise, uHead, uLook, uWalk, uWalkD, uHat, uHatT0, uFrz;
uniform vec3 uNeck, uHip;
varying vec3 vCol; varying float vRough;
vec3 octDec(vec2 e) { vec3 v = vec3(e.x, e.y, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) { v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); } return normalize(v); }
vec3 unpackC(float f) { float r = floor(f / 65536.0); float g = floor((f - r * 65536.0) / 256.0); float b = f - r * 65536.0 - g * 256.0; return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
float hsh(float x) { return fract(sin(x * 127.1 + 311.7) * 43758.5453); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
void animar(inout vec3 p, inout vec3 n, bool conN) {
  float fase = iVar.z, sem = iVar.w, t = uT * (1.0 - uFrz);
  // quién lanza el sombrero (los que lo llevan): la mitad; el resto aplaude
  float lanza = step(hsh(sem * 3.7), 0.55) * uHat;
  // palmas: separadas (A) → juntas (B), 2,2–3 palmadas por segundo
  float f = 2.2 + 0.9 * hsh(sem * 1.3);
  float c = 0.5 + 0.5 * sin(6.2832 * (t * f + fase));
  c = c * c;
  float kA = uClap * (1.0 - lanza), kC = 0.0;
  // brazo arriba (lanzar): sube 0,35 s antes de soltar
  float tl = uHatT0 + hsh(sem * 5.1) * 0.6;
  kC = lanza * smoothstep(tl - 0.35, tl, t) * (1.0 - 0.6 * smoothstep(tl + 0.25, tl + 0.9, t));
  vec3 q = p + kA * ((pA - p) + (1.0 - c) * (pB - pA)) + kC * (pC - p);
  if (conN) {
    vec3 nA = octDec(nAB.xy), nB = octDec(nAB.zw), nC = octDec(nCs.xy);
    n = normalize(n + kA * ((nA - n) + (1.0 - c) * (nB - nA)) + kC * (nC - n));
  }
  // cabeza: giro y cabeceo alrededor del cuello
  float hw = aInfo.x;
  if (hw > 0.0) {
    float yaw = uHead * (0.35 * sin(t * (0.45 + 0.3 * hsh(sem * 2.1)) + fase * 6.28) + 0.25 * (hsh(sem * 9.3) - 0.5));
    float pit = uLook * 0.08 * sin(t * 0.8 + fase * 3.0) + uHead * 0.12 * (hsh(sem * 4.4) - 0.5);
    mat3 Rh = rotY(yaw * hw) * rotX(pit * hw);
    q = uNeck + Rh * (q - uNeck);
    if (conN) n = Rh * n;
  }
  // piernas (andar): giran alrededor de la cadera
  float lw = aInfo.y;
  if (lw != 0.0 && uWalk > 0.0) {
    float a = uWalk * 0.42 * sin(6.2832 * (uWalkD / 1.45 + fase)) * lw;
    mat3 Rl = rotX(-a);
    q = uHip + Rl * (q - uHip);
    if (conN) n = Rl * n;
  }
  q.z -= uWalkD;
  // sombrero que vuela: se esconde el de la cabeza
  if (aInfo.z > 0.5 && lanza > 0.5 && t > tl) q = uNeck + (q - uNeck) * 0.0;
  p = q;
}`;
function materialMultitud(depth = false) {
  const U = { uT: { value: 0 }, uClap: { value: 0 }, uRaise: { value: 0 }, uHead: { value: 1 }, uLook: { value: 1 }, uWalk: { value: 0 }, uWalkD: { value: 0 }, uHat: { value: 0 }, uHatT0: { value: 0 }, uFrz: { value: 0 }, uNeck: { value: V(0, 1.55, 0) }, uHip: { value: V(0, 0.95, 0) } };
  const m = depth ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_COMUN);
    if (!depth) {
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal); vec3 gP = vec3(position); animar(gP, objectNormal, true);
        { float sl = nCs.z; vec3 c0 = unpackC(iCol.x), c1 = unpackC(iCol.y), c2 = unpackC(iCol.z), c3 = unpackC(iCol.w), c4 = unpackC(iVar.x), c5 = unpackC(iVar.y);
          vCol = sl < 0.5 ? c0 : sl < 1.5 ? c1 : sl < 2.5 ? c2 : sl < 3.5 ? c3 : sl < 4.5 ? c4 : sl < 5.5 ? c5 : sl < 6.5 ? vec3(0.74, 0.71, 0.66) : sl < 7.5 ? vec3(0.009) : sl < 8.5 ? vec3(0.02) : vec3(0.006);
          vRough = sl < 1.5 ? 0.93 : sl < 2.5 ? 0.62 : sl < 3.5 ? 0.5 : sl < 4.5 ? 0.88 : sl < 5.5 ? 0.78 : sl < 6.5 ? 0.82 : sl < 7.5 ? 0.5 : 0.6; }`)
        .replace('#include <begin_vertex>', 'vec3 transformed = gP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying float vRough;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vCol;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vRough;');
    } else {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); vec3 nn = vec3(0.0, 1.0, 0.0); animar(transformed, nn, false);');
    }
  };
  m.customProgramCacheKey = () => 'multitud' + (depth ? 'D' : 'C');
  m.userData.U = U;
  return m;
}
const packC = c => { const C = new THREE.Color(c); return Math.round(cl(C.r) * 255) * 65536 + Math.round(cl(C.g) * 255) * 256 + Math.round(cl(C.b) * 255); };
// colores sRGB (sin pasar a lineal) de una persona de la multitud según su tipo
function coloresInst(tipo, s) {
  const sr = c => { const C = new THREE.Color(variar(c, s, 11, 0.08)); C.convertLinearToSRGB(); return C; };
  const piel = sr(elegir(PAL.piel, s, 3)), pelo = sr(elegir(PAL.pelo, s, 4));
  if (tipo === 'dama') { const v = sr(elegir(PAL.vestido, s, 1)); return [v, v.clone().multiplyScalar(0.96), piel, sr(elegir(PAL.capota, s, 6)), sr(elegir(PAL.chal, s, 2)), pelo]; }
  if (tipo === 'obrero') return [sr(elegir(PAL.camisaObrero, s, 1)), sr(elegir(PAL.pantObrero, s, 5)), piel, sr(elegir(PAL.gorra, s, 6)), sr(elegir(PAL.chalecoObrero, s, 2)), pelo];
  return [sr(elegir(PAL.levita, s, 1)), sr(elegir(PAL.pantalon, s, 5)), piel, sr(rnd(s * 4.1) < 0.85 ? 0x0e0e10 : 0x3a3632), sr(elegir(PAL.chaleco, s, 2)), pelo];
}
// modelos de lejos: [tipo, opciones de la persona, brazos en reposo]
const MODELOS = [
  ['caballero', { cuerpo: 'hombre', sombrero: 'copa', seed: 11 }, 'abajo'],
  ['caballero', { cuerpo: 'hombre_alto', sombrero: 'copa', seed: 12 }, 'cruzados'],
  ['caballero', { cuerpo: 'hombre_ancho', sombrero: 'copa', seed: 13 }, 'abajo'],
  ['caballero', { cuerpo: 'hombre', sombrero: 'bombin', seed: 14 }, 'abajo'],
  ['caballero', { cuerpo: 'hombre_ancho', sombrero: 'bombin', seed: 15 }, 'abajo'],
  ['dama', { seed: 21, chal: true }, 'juntas'],
  ['dama', { seed: 22, chal: false }, 'abajo'],
  ['dama', { seed: 23, chal: true, volantes: 0 }, 'pecho'],
  ['obrero', { cuerpo: 'hombre', gorra: true, chaleco: true, delantal: false, seed: 31 }, 'abajo'],
];
const HORNEADOS = new Map();
function modeloHorneado(S, mi) {
  if (HORNEADOS.has(mi)) return HORNEADOS.get(mi);
  const [tipo, op, brazos] = MODELOS[mi];
  LOD = 1;
  const P = tipo === 'dama' ? dama(S, op) : tipo === 'obrero' ? obrero(S, op) : caballero(S, op);
  LOD = 0;
  // slots por instancia: la persona del modelo ya los lleva en sus materiales
  const poses = [['mirar_arriba', { k: 0.85, brazos }], ['aplaudir', { fase: 0, kMirar: 0.8 }], ['aplaudir', { fase: 0.5, kMirar: 0.8 }], ['sombrero_en_alto', { k: 1, fase: 0.25 }]];
  // en la pose de brazo arriba, el sombrero va en la mano (así viaja de la cabeza a la mano al mezclar)
  P._despues = (n) => { if (n === 'sombrero_en_alto' && P.sombrero && P.sombrero.userData.tipo !== 'capota') { const rel = new THREE.Matrix4().compose(V(0.05, 0.11, 0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, 0.3)), V(1, 1, 1)); ponerSombrero(P, 'mano', rel); } };
  const H = hornearPoses(P, poses);
  P._despues = null;
  // atributos extra por vértice: peso de la cabeza (para girarla), pierna (±1) y sombrero (1)
  const sk = P.mesh.skeleton, iHead = ['head', 'neck03', 'neck02'].map(n => sk.bones.indexOf(P.bone[n]));
  const iLL = ['upperleg01.L', 'upperleg02.L', 'lowerleg01.L', 'lowerleg02.L', 'foot.L'].map(n => sk.bones.indexOf(P.bone[n]));
  const iLR = ['upperleg01.R', 'upperleg02.R', 'lowerleg01.R', 'lowerleg02.R', 'foot.R'].map(n => sk.bones.indexOf(P.bone[n]));
  const extra = m => {
    if (P.sombrero && (m.parent === P.sombrero || m === P.sombrero)) return () => [1, 0, 1, 0];
    if (!m.isSkinnedMesh) return () => [0, 0, 0, 0];
    const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    return v => {
      let h = 0, l = 0;
      for (let c = 0; c < 4; c++) { const b = si.getComponent(v, c), w = sw.getComponent(v, c); if (iHead.includes(b)) h += w * (b === iHead[2] ? 0.5 : 1); if (iLL.includes(b)) l += w; if (iLR.includes(b)) l -= w; }
      return [h, l, 0, 0];
    };
  };
  const D = reducir(H, 0.07, extra, 0.05);        // celdas grandes: ≈ 2 mil triángulos por persona (se ven a ≥ 6–9 m)
  const g = new THREE.BufferGeometry(), nc = D.nc;
  g.setAttribute('position', new THREE.BufferAttribute(D.P[0], 3));
  g.setAttribute('normal', new THREE.BufferAttribute(D.N[0], 3));
  g.setAttribute('pA', new THREE.BufferAttribute(D.P[1], 3));
  g.setAttribute('pB', new THREE.BufferAttribute(D.P[2], 3));
  g.setAttribute('pC', new THREE.BufferAttribute(D.P[3], 3));
  const nAB = new Float32Array(nc * 4), nCs = new Float32Array(nc * 4);
  for (let c = 0; c < nc; c++) {
    const a = oct(D.N[1][c * 3], D.N[1][c * 3 + 1], D.N[1][c * 3 + 2]), b = oct(D.N[2][c * 3], D.N[2][c * 3 + 1], D.N[2][c * 3 + 2]), cc = oct(D.N[3][c * 3], D.N[3][c * 3 + 1], D.N[3][c * 3 + 2]);
    nAB.set([a[0], a[1], b[0], b[1]], c * 4); nCs.set([cc[0], cc[1], D.slot[c], 0], c * 4);
  }
  g.setAttribute('nAB', new THREE.BufferAttribute(nAB, 4));
  g.setAttribute('nCs', new THREE.BufferAttribute(nCs, 4));
  g.setAttribute('aInfo', new THREE.BufferAttribute(D.ex, 4));
  g.setIndex(D.idx);
  g.computeBoundingSphere(); g.boundingSphere.radius += 1.2;
  // pivotes (cuello y cadera) en la pose de reposo
  P.posar('mirar_arriba', { k: 0.85, brazos }); P.G.updateMatrixWorld(true);
  const cuello = enCuerpo(P, 'neck01'), cadera = enCuerpo(P, 'upperleg01.L').setX(0);
  // el sombrero en la mano (pose de brazo arriba): de ahí sale volando
  let somMano = null, somTipo = P.sombrero ? P.sombrero.userData.tipo : null;
  if (P.sombrero && somTipo !== 'capota') {
    P._despues = (n) => { if (n === 'sombrero_en_alto') { const rel = new THREE.Matrix4().compose(V(0.05, 0.11, 0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, 0.3)), V(1, 1, 1)); ponerSombrero(P, 'mano', rel); } };
    P.posar('sombrero_en_alto', { k: 1, fase: 0.25 }); P._despues = null;
    P.sombrero.updateMatrix(); somMano = P.sombrero.matrix.clone();
  }
  const out = { g, tipo, cuello, cadera, somMano, somTipo, somGeo: P.sombrero && somTipo !== 'capota' ? P.sombrero : null, tris: D.idx.length / 3, verts: nc };
  HORNEADOS.set(mi, out);
  // la persona de muestra ya no hace falta en escena (no se añade)
  return out;
}
function multitudLejos(S, G, pts, mira, seed, o) {
  const porModelo = MODELOS.map(() => []);
  pts.forEach((p, i) => {
    const s = seed * 1000 + i * 7 + 3, r = rnd(s * 1.7);
    // reparto: 55 % caballeros (copa sobre todo), 35 % damas, 10 % obreros
    let mi;
    if (r < 0.55) mi = [0, 1, 2, 0, 3, 1, 4][Math.floor(rnd(s * 2.9) * 7)];
    else if (r < 0.9) mi = [5, 6, 7][Math.floor(rnd(s * 3.3) * 3)];
    else mi = 8;
    porModelo[mi].push([p, s]);
  });
  const matC = materialMultitud(false), matD = materialMultitud(true);
  const U = matC.userData.U, UD = matD.userData.U;
  const grupos = [];
  porModelo.forEach((L, mi) => {
    if (!L.length) return;
    const M = modeloHorneado(S, mi);
    const g = M.g.clone();
    const iCol = new Float32Array(L.length * 4), iVar = new Float32Array(L.length * 4);
    const mesh = new THREE.InstancedMesh(g, matC, L.length);
    mesh.customDepthMaterial = matD;
    const mats = [];
    L.forEach(([p, s], k) => {
      const a = Math.atan2(mira.x - p.x, mira.z - p.z) + (rnd(s * 2.7) - 0.5) * 0.8, sc = 0.94 + rnd(s * 5.1) * 0.09;
      const m4 = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), V(sc, sc, sc));
      mesh.setMatrixAt(k, m4); mats.push(m4);
      const c = coloresInst(M.tipo, s);
      iCol.set([packC(c[0]), packC(c[1]), packC(c[2]), packC(c[3])], k * 4);
      iVar.set([packC(c[4]), packC(c[5]), rnd(s * 7.7), rnd(s * 9.1) * 100], k * 4);
    });
    g.setAttribute('iCol', new THREE.InstancedBufferAttribute(iCol, 4));
    g.setAttribute('iVar', new THREE.InstancedBufferAttribute(iVar, 4));
    // sin sombra propia por defecto (cuesta otra pasada entera de la multitud): la asientan las manchas de contacto; o.sombras = true la pone
    mesh.castShadow = o.sombras === true; mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // cada modelo tiene sus pivotes: el material se comparte, así que los pivotes van por modelo con onBeforeRender
    mesh.onBeforeRender = () => { U.uNeck.value.copy(M.cuello); U.uHip.value.copy(M.cadera); UD.uNeck.value.copy(M.cuello); UD.uHip.value.copy(M.cadera); };
    G.add(mesh);
    grupos.push({ mesh, M, L, mats });
  });
  // sombras de contacto (manchas suaves bajo los pies)
  const sh = manchas(pts); if (sh) G.add(sh);
  // sombreros que vuelan (modo 'sombreros'): una InstancedMesh por tipo de sombrero
  const vuelan = [];
  for (const gr of grupos) {
    if (!gr.M.somGeo) continue;
    const parts = []; gr.M.somGeo.traverse(m => { if (m.isMesh) parts.push(m); });
    const ims = parts.map(pm => { const im = new THREE.InstancedMesh(pm.geometry, pm.material, gr.L.length); im.castShadow = true; im.frustumCulled = false; im.visible = false; G.add(im); return { im, local: pm.matrix.clone() }; });
    vuelan.push({ gr, ims });
  }
  return { grupos, U, UD, vuelan, matC, matD };
}
function manchas(pts) {
  if (!pts.length) return null;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 0.75).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2 }), pts.length);
  pts.forEach((p, i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y + 0.004, p.z)));
  m.renderOrder = 1; m.frustumCulled = false; m.receiveShadow = false;
  return m;
}
// ---- animación de la multitud entera
function animarMultitud(G, t, modo, op) {
  const k = op.k ?? 1;
  const I = G.userData.inst;
  const congelado = modo === 'congelado';
  const tt = congelado ? (op.tc ?? t) : t;
  const m = congelado ? (op.de || 'mirar') : modo;
  // de lejos: uniformes del sombreador
  if (I) {
    for (const U of [I.U, I.UD]) {
      U.uT.value = tt; U.uFrz.value = 0;
      U.uClap.value = (m === 'aplaudir' || m === 'sombreros') ? k : 0;
      U.uHead.value = m === 'murmullo' ? 1.6 : m === 'mirar' ? 0.6 : m === 'susto' ? 0.3 : 0.4;
      U.uLook.value = 1;
      U.uHat.value = m === 'sombreros' ? 1 : 0; U.uHatT0.value = op.t0 ?? 0;
      U.uWalk.value = m === 'andar' ? 1 : 0; U.uWalkD.value = m === 'andar' ? (op.d ?? 0) : 0;
    }
    // sombreros en el aire
    for (const v of I.vuelan) {
      const vis = m === 'sombreros';
      v.ims.forEach(x => { x.im.visible = vis; });
      if (!vis) continue;
      const M = v.gr.M;
      v.gr.L.forEach(([p, s], i) => {
        const sem = rnd(s * 9.1) * 100, lanza = hshJS(sem * 3.7) <= 0.55;
        const tl = (op.t0 ?? 0) + hshJS(sem * 5.1) * 0.6, dt = tt - tl;
        let M4;
        if (!lanza || dt <= 0) M4 = new THREE.Matrix4().makeScale(0, 0, 0);
        else {
          const v0 = 4.2 + hshJS(sem * 6.1) * 1.6, sp = (hshJS(sem * 7.3) - 0.5) * 14, g = 9.8;
          const up = v0 * dt - 0.5 * g * dt * dt, drift = V((hshJS(sem * 8.7) - 0.5) * 0.8 * dt, up, (hshJS(sem * 2.2) - 0.2) * 0.6 * dt);
          const base = v.gr.mats[i].clone().multiply(M.somMano);
          const rot = new THREE.Matrix4().makeRotationAxis(n3(hshJS(sem) - 0.5, 0.3, hshJS(sem * 1.1) - 0.5), sp * dt);
          M4 = new THREE.Matrix4().makeTranslation(drift.x, drift.y, drift.z).multiply(base).multiply(rot);
        }
        v.ims.forEach(x => x.im.setMatrixAt(i, M4.clone().multiply(x.local)));
      });
      v.ims.forEach(x => { x.im.instanceMatrix.needsUpdate = true; });
    }
  }
  // de cerca: personas de verdad
  for (const P of G.userData.personas || []) {
    const v = P._var, f = v.fase;
    const giro = v.giro + (m === 'murmullo' ? 0.45 * Math.sin(tt * 0.6 + f * 9) : 0.12 * Math.sin(tt * 0.4 + f * 7));
    if (m === 'aplaudir' || (m === 'sombreros' && !(P.sombrero && P.sombrero.userData.tipo !== 'capota' && hshJS(f * 37) < 0.6))) {
      P.posar('aplaudir', { fase: tt * v.vel + f, alto: P.tipo === 'dama' ? 0 : 0.25 * hshJS(f * 3), giro });
    } else if (m === 'sombreros') {
      const tl = (op.t0 ?? 0) + hshJS(f * 5.1) * 0.6;
      P.posar('sombrero_en_alto', { k: sm(tt, tl - 0.35, tl), fase: (tt - tl) * 1.6 });
    } else if (m === 'susto') P.posar('manos_boca', { k: k * sm(tt, 0, 0.35) });
    else P.posar('mirar_arriba', { k: 0.75 + 0.2 * f, brazos: v.brazos, giro });
  }
}
function hshJS(x) { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
