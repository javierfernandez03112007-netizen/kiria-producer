// «El motor de 13 kilos»: LA BÁSCULA GIGANTE de la frase 2 («Los mismos que el V16 del Bugatti… que pesa como veinte de estos»).
// Una balanza de Roberval de precisión a escala gigante, de pie sobre el suelo de espejo del estudio negro: zócalo de aluminio anodizado
// negro sobre cuatro patas niveladoras, columna torneada con su horquilla arriba, brazo de acero cepillado (con sus ventanas de
// aligerar) que bascula sobre el eje de la horquilla, dos bielas negras paralelas por debajo (el paralelogramo de Roberval: los platos
// suben y bajan sin inclinarse, por eso aguantan un motor de un lado y una torre de discos del otro) y, en cada punta, un poste de acero
// pulido con su plato torneado. Bajo cada poste, un tope de goma: ahí golpea el brazo. En el eje, una aguja fina y su escala de trazos
// luminosos; el cero se enciende cuando el brazo queda recto. Nada de marcas ni letras de marca.
// Encima: el V16 del Tourbillon (`projects/tourbillon/web/motor.js`, solo se importa; sin la caja de cambios ni la bomba de aceite de
// debajo del cárter, ver `sinCaja`) en el plato izquierdo y los discos (copias instanciadas del motor de `disco.js`) en el derecho.
//
// COORDENADAS: metros; origen en el suelo bajo el eje del brazo; +Y arriba; el brazo a lo largo de X (plato izquierdo, el del V16, en −X);
// delante = +Z (el lado de la cámara). El director cuelga B.G donde quiera.
//
// API (el director solo llama a set con lo que devuelve estadoFrase2):
//   const B = await build(S, { calidad: 0.5 })    calidad de los discos (disco.js); 0,5 no se distingue del 1 al tamaño de la torre
//   B.set(estadoFrase2(t, M))                       M = marcas de historia.js (las de la voz)
//   estadoFrase2(t, M, o) → e = {
//     incl      ángulo del brazo (rad; > 0 = baja el plato izquierdo, el del V16; tope ±DIMB.incMax)
//     v16       { vis, x, y, z, rx, ry, rz }   el V16 (en el marco de la báscula; y = cara de abajo del cárter)
//     discos    20 × { vis, x, y, z, rx, ry, rz }   el 0 = el disco que ya está en el plato; 1–19 = los que llueven
//     n         discos en el plato (0–20)        contador  { n, op }   (el 1 se enciende en el primer clic: «este»)
//     cero      0–1 brillo del cero de la escala (alineado)   marca  0–1 aro de luz del disco 0 («este»)   giro0  rad del disco 0 al llegar
//     rotulos   [{ txt, sub, op, ancla: 'v16' | 'pila' }]  «252 KG» del V16 (aparece con «Bugatti»)
//     t         el tiempo pedido }
//   B.ancla: pivote(), platoIzq(), platoDer(), cimaPila(), v16() (centro), sobreV16() (encima de la tapa: ahí va «252 KG» en el
//            laboratorio), bajoV16(), aguja() (la punta), disco(k)   → Vector3 en el MUNDO (con el último set)
//   B.partes = { fijo, zocalo, columna, brazo (con la aguja: aguja === brazo), bielas, postes[2], platos[2], dial, v16, motor (lo de
//                motor.js), pila[] (InstancedMesh), marca, halo, mCero, sombraSuelo, mats }
//   OJO: E.ocultarEnReflejo(B.partes.sombraSuelo) (estudio.js): es la sombra de contacto del zócalo, no debe salir en el espejo del suelo.
//   B.luz({ giro, k, kV16 })  la báscula lleva su propia luz de reflejos (un entorno de estudio de producto: caja cenital, horizonte detrás, dos
//                       cajas delante y dos contras), puesta como envMap en SUS materiales (el entorno de la escena no se toca);
//                       giro = rad alrededor de Y (como giroLuz de estudio.js), k = intensidad, kV16 = extra del V16 (1,45).
//                       build(S, { luzPropia: false }) = sin ella (usa el entorno de la escena).
//   B.verDisco0(false)  esconde el disco 0 (si el director pone ahí su disco de calidad 1: B.matrizDisco0() da su matriz en el mundo)
//   B.TIEMPOS = tiempos(M)   los instantes (los mismos que suenan en compose_motor.py → tramos(); ver abajo)
//
// SONIDO (compose_motor.py, ya hecho): `at()` resta 0,03 s a cada palabra; golpe = V16 − 0,03 + 0,15; discos desde «veinte» − 0,03 + 0,08,
// 20 clics en 1,45 s (a + d·(i/19)^0,85); el disco que salta vuelve a caer en golpe + 0,70 («clunk»); «252 KG» en «Bugatti» − 0,01
// («cifra»); el brazo queda recto en el último clic y el cero se enciende 0,04 s después («alineado»). Aquí se usan esos mismos instantes.
// LOS 20: 252 kg ÷ 12,7 kg = 19,8 → «veinte de estos» = el disco que ya está en el plato (el primer clic lo cuenta: «1») + 19 que llueven.
// Con 21 el brazo no quedaría recto.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from './util.js';
import * as DISCO from './disco.js';
import * as MOTOR from '../../tourbillon/web/motor.js';
import { LAYOUT } from '../../tourbillon/web/layout.js';

const { cl, sm, lerp, rnd } = U;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ================================================================== MEDIDAS
export const DIMB = {
  zocalo: { largo: 2.56, fondo: 0.84, alto: 0.10, y0: 0.064 },   // y0: cara de abajo (sobre las patas)
  yP: 0.86,                 // eje del brazo
  yQ: 0.58,                 // eje de las bielas (yP − yQ = 0,28: el paralelogramo)
  L: 0.86,                  // del eje del brazo a cada punta
  sobre: 0.30,              // de la punta del brazo a la cara de arriba del plato
  rPlato: 0.50,
  incMax: 0.19,             // tope (rad ≈ 10,9°): los pies de los postes golpean sus topes
  pie: 0.36,                // de la punta del brazo al pie del poste (hacia abajo)
  zBiela: 0.105,            // las dos bielas, delante y detrás de la columna
  rAguja: 0.765,            // largo de la aguja (desde el eje): grande, que se vea moverse desde lejos
  dial: [0.62, 0.78, 0.235],     // escala: radio de dentro, de fuera y medio ángulo
  paso: 0.1052,             // paso de la torre de discos (cubo con cubo, cabezas de tornillo con holgura)
  h0: 0.0524,               // del plato al centro del primer disco (cabezas de los tornillos de abajo)
  v16Giro: 0,               // el cigüeñal del V16 de delante atrás, la distribución hacia delante: desde las dos diagonales se ve el
                            // motor de tres cuartos (la V, los colectores de un lado y la tapa de distribución)
};
DIMB.yPlato = DIMB.yP + DIMB.sobre;                 // 1,16: cara de arriba de los platos con el brazo recto
const D_ = DIMB;
export const MASA = { disco: 12.6, v16: 252 };      // kg (el disco «de cálculo»: 252 / 20, para que quede recto justo con 20)

// punta k (−1 izquierda, +1 derecha) del brazo con inclinación a: centro del plato
function punta(k, a) { return { x: k * D_.L * Math.cos(a), y: D_.yP + k * D_.L * Math.sin(a) }; }

// ================================================================== LOS INSTANTES (los mismos que suenan)
const ADEL = 0.03;                                   // compose_motor.py → at(): cada palabra 0,03 s antes
export function tiempos(M, o = {}) {
  const n = 20, lluvia = M.veinte - ADEL + 0.08, dura = 1.45;
  const golpe = M.v16 - ADEL + 0.15;
  const T = {
    llega0: o.llega0 ?? M.v16 - 0.74,               // el disco baja al plato derecho (≈ «Los mismos»)…
    llega1: o.llega1 ?? M.v16 - 0.40,               // …y se posa (el zumbido ya se ha parado: «a la báscula, parado»)
    golpe,                                           // el V16 toca el plato
    vuelve: golpe + 0.70,                            // el disco que salta vuelve a caer («clunk»)
    cifra: M.bugatti - ADEL + 0.02,                  // «252 KG»
    lluvia, dura, n,
    disco: i => lluvia + dura * Math.pow(i / (n - 1), 0.85),   // clic i (0–19)
    recto: lluvia + dura,                            // el último clic: el brazo, recto
    alineado: lluvia + dura + 0.04,                  // el cero se enciende
  };
  return T;
}

// ================================================================== LA FÍSICA (determinista: tabla a 2 kHz, la misma en cualquier máquina)
// El brazo es un péndulo de balanza: el par de las cargas lo inclina y un contrapeso lo endereza; la inclinación de equilibrio es
// proporcional a la diferencia de peso: V16 + 1 disco → justo en el tope; cada disco que cae la baja 1/19; con 20, recto.
// θ'' = −ω0²(θ − θeq) − 2ζω0·θ' + golpes; topes con rebote (e). El V16 llega con la velocidad que hace falta para que el disco
// despedido vuelva a caer justo en «vuelve» (se busca con el método de la secante).
const G = 9.81, HZ = 2000, E_TOPE = 0.18;
let CACHE = null;
function simular(T, o) {
  const clave = JSON.stringify([T.llega1, T.golpe, T.vuelve, T.lluvia, T.dura, o.llegada !== false]);
  if (CACHE && CACHE.clave === clave) return CACHE;
  const primero = 1, tk = Array.from({ length: 20 }, (_, k) => (k < 1 ? -1 : T.disco(k)));   // el disco k cae en el clic k (el 0 ya está)
  const t0 = Math.min(T.llega0, T.golpe - 1.2) - 0.3, t1 = T.alineado + 4.0, N = Math.ceil((t1 - t0) * HZ) + 2, dt = 1 / HZ;
  const th = new Float32Array(N);
  const teq = (mL, mR) => D_.incMax * (mL - mR) / (MASA.v16 - MASA.disco);
  // una pasada desde el golpe hasta que el brazo toca el tope: devuelve [instante, velocidad angular] del portazo
  const portazo = (thc, wh) => {
    let a = thc, w = wh, t = T.golpe;
    for (let i = 0; i < 4000; i++) {
      const ac = -14 * 14 * (a - teq(MASA.v16, MASA.disco)) - 2 * 0.25 * 14 * w;
      w += ac * dt; a += w * dt; t += dt;
      if (a >= D_.incMax) return [t - (a - D_.incMax) / Math.max(w, 1e-6), w];
    }
    return [t, w];
  };
  const llega = o.llegada !== false;
  let a = 0, w = 0, i = 0, t = t0;
  // antes del golpe
  const enPlato0 = tt => (llega ? tt >= T.llega1 : true);
  for (; t < T.golpe && i < N; i++, t += dt) {
    th[i] = a;
    const mR = enPlato0(t) ? MASA.disco : 0, q = teq(0, mR);
    if (llega && Math.abs(t - T.llega1) < dt / 2 + 1e-9) w -= 0.06;            // el disco se posa
    const ac = -14 * 14 * (a - q) - 2 * 0.35 * 14 * w;
    w += ac * dt; a += w * dt;
  }
  // el golpe: velocidad del V16 → ω (secante: el disco despedido vuelve a caer en T.vuelve)
  const thc = a;
  const err = wh => { const [ts, ws] = portazo(thc, wh), v0 = ws * D_.L * Math.cos(D_.incMax); return ts + 2 * v0 / G - T.vuelve; };
  let x0 = 3.0, x1 = 3.6, f0 = err(x0), f1 = err(x1);
  for (let k = 0; k < 12 && Math.abs(f1) > 1e-6; k++) { const x2 = x1 - f1 * (x1 - x0) / (f1 - f0 || 1e-9); x0 = x1; f0 = f1; x1 = Math.min(8, Math.max(1, x2)); f1 = err(x1); }
  const wh = x1, [tSlam, wSlam] = portazo(thc, wh), v0 = wSlam * D_.L * Math.cos(D_.incMax);
  w = wh;
  let enVuelo = true, tAterr = tSlam + 2 * v0 / G;
  const iAterr = Math.round((tAterr - t0) * HZ);
  for (; i < N; i++, t += dt) {
    th[i] = a;
    // cargas: V16 siempre; disco 0 en el plato salvo en el vuelo; los que ya han caído
    if (enVuelo && i >= iAterr) { enVuelo = false; w -= 0.08; }                   // vuelve a caer: un respingo
    let nR = (t < tSlam || !enVuelo) ? 1 : 0;
    for (let k = primero; k < 20; k++) if (t >= tk[k]) nR++;
    const q = teq(MASA.v16, nR * MASA.disco);
    const lluvia = t >= T.lluvia - 0.2;
    const w0 = lluvia ? 26 : 14, z = lluvia ? 0.85 : 0.25;
    for (let k = primero; k < 20; k++) if (Math.abs(t - tk[k]) < dt / 2 + 1e-9) w -= 0.10;   // cada disco: un golpecito
    const ac = -w0 * w0 * (a - q) - 2 * z * w0 * w;
    w += ac * dt; a += w * dt;
    if (a > D_.incMax) { a = D_.incMax; if (w > 0) w = -E_TOPE * w; }
    if (a < -D_.incMax) { a = -D_.incMax; if (w < 0) w = -E_TOPE * w; }
  }
  // el cierre: al caer el último el brazo queda recto (lo que quedaba de retraso se lo come un amortiguador que se cierra), y quieto del
  // todo cuando suena «alineado»
  for (let j = 0; j < N; j++) { const tt = t0 + j * dt; th[j] *= 1 - sm(tt, T.recto - 0.16, T.alineado); }
  CACHE = { clave, t0, th, N, tk, primero, tSlam, v0, tAterr, wh };
  return CACHE;
}
function thEn(C, t) {
  const f = (t - C.t0) * HZ, i = Math.floor(f);
  if (i < 0) return C.th[0]; if (i >= C.N - 1) return C.th[C.N - 1];
  return lerp(C.th[i], C.th[i + 1], f - i);
}

// ================================================================== LA COREOGRAFÍA DE LA FRASE 2 (función pura del tiempo)
// o = { llegada: false (el disco ya está en el plato) | { desde: [x, y, z] (marco de la báscula), t0, t1 }, caida: s (0,75) }
export function estadoFrase2(t, M, o = {}) {
  const T = tiempos(M, typeof o.llegada === 'object' ? { llega0: o.llegada.t0, llega1: o.llegada.t1 } : {});
  const C = simular(T, o);
  const incl = thEn(C, t);
  const e = { t, incl, discos: [], rotulos: [] };
  const pD = punta(1, incl), pI = punta(-1, incl);
  const yD = pD.y + D_.sobre, yI = pI.y + D_.sobre;   // caras de arriba de los platos
  // ---- el V16: cae desde arriba (caída libre) y se queda en el plato; al tocar, se mece un poco sobre su cárter estrecho
  {
    const tc = T.golpe, tf = o.caida ?? 0.75;                      // 0,75 s de caída libre: 2,8 m (entra por arriba con el «whoosh»)
    const vis = t >= tc - tf;
    let dy = 0;
    if (t < tc) { const tau = Math.min(tc - t, tf); dy = G * tf * tau - 0.5 * G * tau * tau; }
    const dt = t - tc;
    const meceo = dt > 0 ? 0.011 * Math.exp(-dt / 0.22) * Math.sin(TAU * 3.1 * dt + 0.4) : 0.006 * (1 - cl((tc - t) / Math.max(tf, 1e-3)));
    const cabeceo = dt > 0 ? 0.004 * Math.exp(-dt / 0.18) * Math.sin(TAU * 4.3 * dt) : 0;
    e.v16 = { vis, x: pI.x, y: yI + dy, z: 0, rx: cabeceo, ry: 0, rz: meceo };
  }
  // ---- los discos
  const ang0 = 0.35;                                                  // giro del disco 0 en el plato
  for (let k = 0; k < 20; k++) {
    const hk = D_.h0 + k * D_.paso;
    const jx = (rnd(k * 7.1 + 3) - 0.5) * 0.005, jz = (rnd(k * 3.7 + 9) - 0.5) * 0.005;   // como monedas: un poco descolocados
    const giro = k === 0 ? ang0 : ang0 + (k * 0.39269908) + rnd(k * 1.9 + 4) * TAU * 0;   // cabezas de tornillo entre las del de abajo
    const d = { vis: true, x: pD.x + jx, y: yD + hk, z: jz, rx: 0, ry: giro, rz: 0 };
    if (k === 0) {
      // llega bajando (y girando, cada vez más despacio) y se posa
      if (o.llegada !== false) {
        const desde = (typeof o.llegada === 'object' && o.llegada.desde) || null;
        const u = sm(t, T.llega0, T.llega1), ue = 1 - Math.pow(1 - u, 2.2);
        const p0 = desde ? V(...desde) : V(pD.x, yD + hk + 0.55, 0);
        if (t < T.llega1) {
          d.x = lerp(p0.x, d.x, ue); d.y = lerp(p0.y, d.y, ue); d.z = lerp(p0.z, d.z, ue);
          const r = Math.max(0, T.llega1 - t);
          d.ry = giro + 2.2 * r * r;                                  // gira cada vez más despacio hasta pararse al posarse
          e.giro0 = 2.2 * r * r;
        }
      }
      // despedido por el portazo: vuelo libre (en el marco de la báscula) y vuelve a caer; un saltito y quieto
      if (t >= C.tSlam && t < C.tAterr) {
        const tau = t - C.tSlam, y0 = punta(1, D_.incMax).y + D_.sobre + hk;
        d.y = y0 + C.v0 * tau - 0.5 * G * tau * tau;
        d.x = punta(1, D_.incMax).x + jx;
        const s = tau / (C.tAterr - C.tSlam);
        d.rz = 0.07 * Math.sin(Math.PI * s); d.rx = -0.045 * Math.sin(Math.PI * s); d.ry = giro + 0.30 * s * s * (3 - 2 * s);
      } else if (t >= C.tAterr) {
        d.ry = giro + 0.30;
        const tau = t - C.tAterr, v1 = 0.42, T1 = 2 * v1 / G;
        if (tau < T1) d.y += v1 * tau - 0.5 * G * tau * tau;
      }
    } else if (k >= C.primero) {
      // llueve: cae recto desde arriba (caída libre de 0,55 s), un poco ladeado, y se queda en la torre
      const tl = C.tk[k], tf = 0.55, tau = tl - t;
      if (tau > tf) d.vis = false;
      else if (tau > 0) {
        // dónde se posa: el plato en el instante de posarse
        const pp = punta(1, thEn(C, tl));
        d.x = pp.x + jx; d.y = pp.y + D_.sobre + hk + G * tf * tau - 0.5 * G * tau * tau;
        const s = tau / tf, ax = rnd(k * 5.3) * TAU;
        d.rx = 0.05 * s * Math.cos(ax); d.rz = 0.05 * s * Math.sin(ax); d.ry = giro - 0.8 * s * (rnd(k * 2.3) - 0.5);
      }
    } else d.vis = false;
    e.discos.push(d);
  }
  // ---- cuántos hay en el plato, el contador y el cero
  let n = 0;
  for (let k = 0; k < 20; k++) if (k === 0 ? (t >= T.llega1 && !(t >= C.tSlam && t < C.tAterr)) : (k >= C.primero && t >= C.tk[k])) n++;
  e.n = n;
  const cuenta = t < T.lluvia ? 0 : 1 + C.tk.filter((x, k) => k >= 1 && t >= x).length;
  e.contador = { n: cuenta, op: sm(t, T.lluvia - 0.02, T.lluvia + 0.06) };
  e.cero = sm(t, T.alineado - 0.01, T.alineado + 0.12);
  e.marca = sm(t, T.lluvia - 0.02, T.lluvia + 0.05) * (1 - sm(t, T.lluvia + 0.12, T.lluvia + 0.45));   // «este»: brillo en el disco 0
  e.rotulos.push({ txt: '252 KG', sub: 'V16', op: sm(t, T.cifra - 0.02, T.cifra + 0.12), ancla: 'v16' });
  e.T = T;
  return e;
}

// ================================================================== TEXTURAS Y MATERIALES
let TX = null;
function texturas() {
  if (TX) return TX;
  TX = {};
  // cepillado: rayas finas a lo largo de u (la altura solo cambia con v); 1024 px a lo largo de v
  {
    const w = 4, H = 1024, h = new Float32Array(w * H);
    const banda = (v, n, s) => { const f = v * n, k = Math.floor(f), u = f - k, a = rnd(k + s), b = rnd(((k + 1) % n) + s); return lerp(a, b, u * u * (3 - 2 * u)); };
    for (let y = 0; y < H; y++) {
      const v = y / H, s = 0.45 * banda(v, 97, 5) + 0.35 * banda(v, 311, 13) + 0.2 * banda(v, 701, 29);
      for (let x = 0; x < w; x++) h[y * w + x] = s;
    }
    TX.cepillo = U.normalMap(h, w, H, 0.9, true);
  }
  // torneado (los platos): marcas concéntricas finas con algún surco más marcado
  {
    const w = 4, H = 1024, h = new Float32Array(w * H);
    const banda = (v, n, s) => { const f = v * n, k = Math.floor(f), u = f - k, a = rnd(k + s), b = rnd(((k + 1) % n) + s); return lerp(a, b, u * u * (3 - 2 * u)); };
    for (let y = 0; y < H; y++) {
      const v = y / H, s = 0.22 * Math.sin(v * TAU * 220) + 0.5 * banda(v, 37, 3) + 0.3 * banda(v, 149, 17);
      for (let x = 0; x < w; x++) h[y * w + x] = s;
    }
    TX.torno = U.normalMap(U.blur(h, w, H, 1, true), w, H, 1.0, true);
  }
  // granallado del anodizado: grano muy fino
  { const w = 256, H = 256, h = U.ruido(w, H, 2, 3, 41); TX.grano = U.normalMap(h, w, H, 1.4, true); TX.grano.repeat.set(6, 6); }
  // punto de luz (el cero encendido)
  {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); TX.halo = new THREE.CanvasTexture(c);
  }
  return TX;
}
function materiales() {
  const T = texturas();
  const k2 = v => new THREE.Vector2(v, v);
  // acero cepillado a lo largo del brazo (las rayas en el mapa de normales; sin anisotropía: con el marco tangente por derivadas los
  // platos de disco.js salían negros como un vinilo)
  const cepillado = new THREE.MeshStandardMaterial({ color: 0xa7abb0, metalness: 1, roughness: 0.27, normalMap: T.cepillo, normalScale: k2(0.18) });
  T.cepillo.repeat.set(1, 6);
  // platos: acero torneado (marcas concéntricas, como los platos del disco)
  const torneado = new THREE.MeshStandardMaterial({ color: 0xb4b8bd, metalness: 1, roughness: 0.22, normalMap: T.torno, normalScale: k2(0.22) });
  const pulido = new THREE.MeshStandardMaterial({ color: 0xd9dbdd, metalness: 1, roughness: 0.09 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1e1f22, metalness: 0.45, roughness: 0.36, normalMap: T.grano, normalScale: k2(0.10) });
  const negroBrillo = new THREE.MeshStandardMaterial({ color: 0x141517, metalness: 0.9, roughness: 0.18 });   // cantos pulidos del anodizado
  const goma = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, metalness: 0, roughness: 0.72 });
  const trazo = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 1.0, 1.0) });                         // trazos luminosos de la escala
  const cero = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), toneMapped: true });
  const aguja = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.95, 0.93) });
  return { cepillado, torneado, pulido, negro, negroBrillo, goma, trazo, cero, aguja };
}

// ================================================================== GEOMETRÍA
// superficie de revolución alrededor de Y desde un perfil (r, y) antihorario (cara de abajo hacia fuera, pared de fuera hacia arriba,
// cara de arriba hacia dentro: normales hacia fuera). Tercer valor 1 = arista viva (el perfil se corta ahí). v = longitud / escV.
function revol(pts, n, escV = 0.03) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const geos = []; let a = 0;
  for (let i = 1; i < pts.length; i++) {
    if (!(pts[i][2] || i === pts.length - 1)) continue;
    const seg = pts.slice(a, i + 1).map(p => [p[0], p[1]]);
    if (L[i] - L[a] > 1e-7) { const g = U.torno(seg, n, { v0: L[a] / escV, v1: L[i] / escV }); g.rotateX(-Math.PI / 2); geos.push(g); }
    a = i;
  }
  return mergeGeometries(geos);
}
// polígono con las esquinas redondeadas (radio r), antihorario
function redondear(P, r, n = 6) {
  const out = [], N = P.length;
  for (let i = 0; i < N; i++) {
    const p = P[(i - 1 + N) % N], v = P[i], q = P[(i + 1) % N], rr0 = Array.isArray(r) ? r[i] : r;
    const l1 = Math.hypot(p[0] - v[0], p[1] - v[1]), l2 = Math.hypot(q[0] - v[0], q[1] - v[1]);
    const u1 = [(p[0] - v[0]) / l1, (p[1] - v[1]) / l1], u2 = [(q[0] - v[0]) / l2, (q[1] - v[1]) / l2], ang = Math.acos(cl(u1[0] * u2[0] + u1[1] * u2[1], -1, 1));
    if (ang > Math.PI * 0.97 || !(rr0 > 0)) { out.push(v); continue; }
    const t = Math.min(rr0 / Math.tan(ang / 2), l1 * 0.48, l2 * 0.48), rr = t * Math.tan(ang / 2);
    const a = [v[0] + u1[0] * t, v[1] + u1[1] * t], b = [v[0] + u2[0] * t, v[1] + u2[1] * t];
    const bx = u1[0] + u2[0], by = u1[1] + u2[1], lb = Math.hypot(bx, by), dc = rr / Math.sin(ang / 2), c = [v[0] + bx / lb * dc, v[1] + by / lb * dc];
    const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let da = Math.atan2(b[1] - c[1], b[0] - c[0]) - a0;
    while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    for (let k = 0; k <= n; k++) out.push([c[0] + Math.cos(a0 + da * k / n) * rr, c[1] + Math.sin(a0 + da * k / n) * rr]);
  }
  return out;
}
const rrect = (x0, y0, x1, y1, r, n = 6) => redondear([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
const circ = (cx, cy, r, m = 40, a0 = 0) => Array.from({ length: m }, (_, i) => [cx + Math.cos(a0 + i / m * TAU) * r, cy + Math.sin(a0 + i / m * TAU) * r]);
// casco convexo 2D
function casco(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
const aShape = (P, agujeros = []) => { const s = U.aShape(P); for (const h of agujeros) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); return s; };
// placa extruida en z (grueso e, centrada en z = zc) desde un contorno (x, y) con agujeros; bisel b; UV en metros (x, y)
function placa(P, agujeros, e, b, zc = 0, cs = 8) {
  const g = new THREE.ExtrudeGeometry(aShape(P, agujeros), { depth: Math.max(1e-5, e - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 2, curveSegments: cs });
  g.translate(0, 0, zc - e / 2 + b);
  return toCreasedNormals(g, 0.6);
}
// prisma vertical (extrusión en y) de un contorno en (x, z), de y0 a y1
function prismaY(P, y0, y1, b) {
  const g = new THREE.ExtrudeGeometry(aShape(P.map(([x, z]) => [x, -z])), { depth: Math.max(1e-5, y1 - y0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0);
  return toCreasedNormals(g, 0.6);
}
// cilindro a lo largo de z (pernos y tapas de los ejes): de z0 a z1, radio r, con chaflanes
function perno(r, z0, z1, ch = 0.002, n = 32) {
  const g = revol([[0, z0, 1], [r - ch, z0, 1], [r, z0 + ch, 1], [r, z1 - ch, 1], [r - ch, z1, 1], [0, z1, 1]], n, 0.01);
  g.rotateX(Math.PI / 2);   // eje Y → eje Z (y → z)
  return g;
}
const sinIndice = g => (g.index ? g.toNonIndexed() : g);
function fundir(L) {
  const gs = L.filter(Boolean).map(sinIndice);
  for (const g of gs) for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n);
  for (const g of gs) if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return mergeGeometries(gs);
}
const malla = (g, m, padre) => { const me = new THREE.Mesh(g, m); padre && padre.add(me); return me; };

// ---- piezas
function geoZocalo() {
  const Z = D_.zocalo, P = rrect(-Z.largo / 2, -Z.fondo / 2, Z.largo / 2, Z.fondo / 2, 0.07, 10);
  const cuerpo = prismaY(P, Z.y0, Z.y0 + Z.alto - 0.004, 0.006);
  // canto de arriba pulido (el «diamantado» de las piezas buenas): una banda fina con chaflán
  const Pc = rrect(-Z.largo / 2 + 0.002, -Z.fondo / 2 + 0.002, Z.largo / 2 - 0.002, Z.fondo / 2 - 0.002, 0.068, 10);
  const canto = prismaY(Pc, Z.y0 + Z.alto - 0.006, Z.y0 + Z.alto, 0.0025);
  return { cuerpo, canto };
}
const PATAS = [[-1.13, -0.31], [1.13, -0.31], [-1.13, 0.31], [1.13, 0.31]];
function geoPata() {   // pata niveladora: disco de goma abajo, cuerpo de acero torneado
  const y0 = 0.0, y1 = D_.zocalo.y0;
  const acero = revol([[0.004, y0 + 0.008, 1], [0.050, y0 + 0.008, 1], [0.054, y0 + 0.012, 1], [0.054, y0 + 0.030, 1], [0.050, y0 + 0.034, 1],
    [0.036, y0 + 0.038, 1], [0.030, y0 + 0.044, 1], [0.030, y1, 1]], 48, 0.01);
  const goma = revol([[0.0, y0, 1], [0.052, y0, 1], [0.054, y0 + 0.002, 1], [0.054, y0 + 0.008, 1], [0.004, y0 + 0.008, 1]], 48, 0.01);
  return { acero, goma };
}
function geoColumna() {
  const y0 = D_.zocalo.y0 + D_.zocalo.alto, yQ = D_.yQ;
  // fuste torneado negro: brida abajo, fuste que se estrecha, collarín bajo la horquilla
  const fuste = revol([[0.0, y0, 1], [0.165, y0, 1], [0.165, y0 + 0.022, 1], [0.150, y0 + 0.030, 1], [0.098, y0 + 0.036, 1], [0.090, y0 + 0.050, 0],
    [0.082, yQ - 0.10, 0], [0.080, 0.70, 1], [0.092, 0.705, 1], [0.092, 0.745, 1], [0.0, 0.745, 1]], 96, 0.03);
  // aros pulidos: en la brida y bajo el collarín
  const aros = mergeGeometries([revol([[0.150, y0 + 0.030, 1], [0.166, y0 + 0.0235, 1], [0.166, y0 + 0.0215, 1], [0.150, y0 + 0.029, 1]], 96, 0.01),
    revol([[0.0925, 0.7035, 1], [0.0925, 0.7065, 1], [0.0805, 0.7065, 1], [0.0805, 0.7035, 1]], 96, 0.01)].map(sinIndice));
  // horquilla: un bloque redondeado y dos orejas (delante y detrás del brazo) con el eje
  const bloque = prismaY(rrect(-0.10, -0.075, 0.10, 0.075, 0.03, 6), 0.745, 0.775, 0.006);
  const oreja = (zc) => {
    const pts = casco([...circ(0, D_.yP, 0.060, 48), [-0.085, 0.772], [0.085, 0.772]]);
    return placa(redondear(pts, 0.008, 3), [], 0.028, 0.004, zc, 6);
  };
  const orejas = mergeGeometries([oreja(0.049), oreja(-0.049)].map(sinIndice));
  // perno de las bielas (atraviesa la columna)
  const ejeQ = perno(0.018, -0.128, 0.128, 0.002); ejeQ.translate(0, yQ, 0);
  // soporte de la escala: una barra fina detrás del brazo que sube de la horquilla y se dobla hacia delante, por encima del brazo, hasta
  // la escala (que va delante del plano del brazo, pegada a la aguja)
  const yDial = D_.yP + D_.dial[0];
  const sube = prismaY(rrect(-0.013, -0.011, 0.013, 0.011, 0.004, 3).map(([x, z]) => [x, z - 0.0855]), 0.750, yDial + 0.012, 0.002);
  const codo = prismaY(rrect(-0.013, -0.097, 0.013, 0.064, 0.006, 3), yDial - 0.024, yDial + 0.012, 0.003);
  return { fuste, aros, bloque, orejas, ejeQ, soporte: fundir([sube, codo]) };
}
// brazo: casco de un círculo en el centro y uno en cada punta, con ventanas de aligerar (en el marco del brazo: eje en el origen)
function geoBrazo() {
  const L = D_.L, rc = 0.078, rp = 0.044;
  const P = casco([...circ(0, 0, rc, 64), ...circ(-L, 0, rp, 40), ...circ(L, 0, rp, 40)]);
  const alto = x => lerp(rc, rp, Math.abs(x) / L);
  const ventana = (x0, x1) => { const h0 = alto(x0) * 0.42, h1 = alto(x1) * 0.42, r = Math.min(h0, h1) * 0.95;
    return redondear([[x0, -h0], [x1, -h1], [x1, h1], [x0, h0]], r, 6); };
  const ag = [];
  for (const s of [1, -1]) for (const [a, b] of [[0.17, 0.40], [0.47, 0.66], [0.72, 0.83]]) {
    const v = ventana(s * a, s * b); ag.push(s > 0 ? v : v.slice().reverse());
  }
  // los agujeros de THREE.Shape: sentido horario (contrario al contorno)
  const agH = ag.map(h => { let ar = 0; for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; ar += p[0] * q[1] - q[0] * p[1]; } return ar > 0 ? h.slice().reverse() : h; });
  const cuerpo = placa(P, agH, 0.046, 0.004, 0, 10);
  // caras del eje y de las puntas: tapas pulidas
  const tapas = [];
  for (const z of [0.023, -0.023]) {
    const s = Math.sign(z), [a0, a1] = s > 0 ? [0, 0.004] : [-0.004, 0];
    const c0 = perno(0.046, a0, a1, 0.0012, 48); c0.translate(0, 0, z); tapas.push(c0);
    for (const k of [-1, 1]) { const c = perno(0.024, a0, a1, 0.001, 32); c.translate(k * L, 0, z); tapas.push(c); }
  }
  // el eje (gira con el brazo y apoya en las orejas de la horquilla): asoma por delante, donde va la aguja
  tapas.push(perno(0.022, -0.068, 0.074, 0.002));
  return { cuerpo, tapas: fundir(tapas) };
}
function geoBiela() {
  const L = D_.L, P = casco([...circ(0, 0, 0.040, 48), ...circ(-L, 0, 0.030, 32), ...circ(L, 0, 0.030, 32)]);
  const cuerpo = mergeGeometries([placa(P, [], 0.024, 0.003, D_.zBiela, 8), placa(P, [], 0.024, 0.003, -D_.zBiela, 8)].map(sinIndice));
  return { cuerpo };
}
// poste (en el marco de la punta del brazo: el perno de la punta en el origen)
function geoPoste() {
  const s = D_.sobre, yQ = -(D_.yP - D_.yQ), pie = -D_.pie;
  const barra = revol([[0.0, pie, 1], [0.018, pie, 1], [0.026, pie + 0.008, 1], [0.026, s - 0.100, 1], [0.0, s - 0.100, 1]], 40, 0.03);
  // horquilla de la punta (bloque negro con el brazo dentro) y el perno de las bielas (cruza el poste delante y detrás)
  const yugo = prismaY(rrect(-0.052, -0.050, 0.052, 0.050, 0.014, 4), -0.062, 0.062, 0.006);
  const ejeQ = perno(0.015, -0.122, 0.122, 0.0015); ejeQ.translate(0, yQ, 0);
  const tapasYugo = [perno(0.020, 0.050, 0.054, 0.0012), perno(0.020, -0.054, -0.050, 0.0012)];
  const casquillo = revol([[0.026, yQ - 0.030, 1], [0.034, yQ - 0.024, 1], [0.034, yQ + 0.024, 1], [0.026, yQ + 0.030, 1]], 40, 0.01);
  return { barra, yugo, ejeQ, pulidas: fundir([...tapasYugo, casquillo]) };
}
// plato (en su marco: cara de arriba en y = 0, centro en el origen): plato torneado con su agujero de centrar, cubo y seis radios
function geoPlato() {
  const R = D_.rPlato;
  const perfil = [
    [0.072, -0.015, 1], [0.450, -0.015, 0], [0.475, -0.0135, 0], [0.490, -0.011, 0], [0.4985, -0.0075, 0], [0.500, -0.004, 0],
    [0.4988, -0.0012, 0], [0.4960, 0.0, 0], [0.490, 0.0, 1], [0.026, 0.0, 1], [0.0215, -0.0045, 1], [0.0215, -0.052, 1], [0.0, -0.052, 1],
  ];
  const plato = revol(perfil, 128, 0.05);
  const cubo = revol([[0.026, -0.112, 1], [0.050, -0.098, 0], [0.062, -0.080, 1], [0.064, -0.030, 1], [0.072, -0.015, 1]], 64, 0.02);
  const radios = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU + Math.PI / 6, r0 = 0.060, r1 = 0.40, y0 = -0.070, y1 = -0.016, Lr = Math.hypot(r1 - r0, y1 - y0);
    const b = new THREE.BoxGeometry(Lr, 0.026, 0.012, 1, 1, 1); b.translate(0, -0.013, 0);
    const el = Math.atan2(y1 - y0, r1 - r0); b.rotateZ(el); b.translate((r0 + r1) / 2, (y0 + y1) / 2, 0); b.rotateY(-a);
    radios.push(b);
  }
  return { plato, cubo, radios: fundir(radios) };
}
function geoTope() {   // tope de goma sobre su columnita (bajo cada poste); su cara de arriba a la altura del pie con el brazo en el tope
  const y0 = D_.zocalo.y0 + D_.zocalo.alto, y1 = D_.yP - D_.L * Math.sin(D_.incMax) - D_.pie;
  const pie = revol([[0.0, y0, 1], [0.060, y0, 1], [0.060, y0 + 0.010, 1], [0.034, y0 + 0.016, 1], [0.030, y1 - 0.024, 1], [0.0, y1 - 0.024, 1]], 48, 0.02);
  const goma = revol([[0.0, y1 - 0.024, 1], [0.040, y1 - 0.024, 1], [0.042, y1 - 0.020, 0], [0.042, y1 - 0.004, 0], [0.038, y1, 1], [0.0, y1, 1]], 48, 0.01);
  return { pie, goma, y1 };
}
const Z_DIAL = 0.074, Z_AGUJA = 0.0865;   // cara de la escala y plano de la aguja (1 cm por delante: casi sin paralaje)
// la escala: un sector de corona negro con trazos luminosos; cero más largo (en el marco del eje del brazo, que no gira)
function geoDial() {
  const [r0, r1, a] = D_.dial, n = 64, P = [];
  for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; P.push([-Math.sin(t) * r1, Math.cos(t) * r1]); }
  for (let i = n; i >= 0; i--) { const t = -a + 2 * a * i / n; P.push([-Math.sin(t) * r0, Math.cos(t) * r0]); }
  const placaD = placa(redondear(P, 0.006, 3), [], 0.016, 0.003, Z_DIAL - 0.008, 6);
  // canto de fuera pulido (un filo de luz que dibuja el arco contra el negro)
  const B_ = [];
  for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; B_.push([-Math.sin(t) * (r1 + 0.004), Math.cos(t) * (r1 + 0.004)]); }
  for (let i = n; i >= 0; i--) { const t = -a + 2 * a * i / n; B_.push([-Math.sin(t) * (r1 - 0.003), Math.cos(t) * (r1 - 0.003)]); }
  const canto = placa(B_, [], 0.019, 0.0012, Z_DIAL - 0.0085, 6);
  const trazos = [];
  const tr = (t, ra, rb, w) => { const b = new THREE.BoxGeometry(w, rb - ra, 0.002); b.translate(0, (ra + rb) / 2, 0); b.rotateZ(t); b.translate(0, 0, Z_DIAL + 0.0005); return b; };
  for (let i = -7; i <= 7; i++) {   // un trazo cada 0,03 rad (≈ 2,3 cm en el canto), largos en ±0,15
    if (i === 0) continue;
    const t = i * 0.03, mayor = Math.abs(i) === 5;
    trazos.push(tr(t, mayor ? 0.672 : 0.712, 0.762, mayor ? 0.011 : 0.0075));
  }
  const cero = tr(0, 0.645, 0.768, 0.015);
  return { placa: placaD, canto, trazos: fundir(trazos), cero };
}
function geoAguja() {   // aguja en el marco del brazo (gira con él), en la punta del eje, delante de las orejas y pegada a la escala
  const r = D_.rAguja, P = [[-0.0090, 0.0], [0.0090, 0.0], [0.0022, r - 0.006], [0.0, r], [-0.0022, r - 0.006]];
  const hoja = placa(P, [], 0.003, 0.0, 0.0, 2);
  hoja.translate(0, 0, Z_AGUJA);
  const buje = perno(0.028, 0.074, 0.085, 0.0015, 48);
  const tapa = perno(0.011, 0.087, 0.0905, 0.0012, 32);
  const contrapeso = perno(0.040, 0.075, 0.084, 0.0015, 48); contrapeso.translate(0, -0.105, 0);
  const vara = new THREE.BoxGeometry(0.014, 0.110, 0.006); vara.translate(0, -0.055, 0.079);
  return { hoja, pulidas: fundir([buje, tapa, contrapeso, vara]) };
}

// ================================================================== EL V16 SIN LA CAJA DE CAMBIOS
// motor.js monta el V16 con la caja de doble embrague, el diferencial y la cara del motor eléctrico trasero detrás del bloque, todo en
// las mismas mallas (fundidas por material). Los 252 kg son del motor solo: se quitan aquí, desde fuera, los triángulos que quedan
// ENTEROS detrás de la brida de la campana (z < Z1 − 0,0135, |x| < 0,30, y < 0,56: los escapes, más anchos, se quedan) y los de la bomba
// de aceite de debajo del cárter (así el V16 se apoya en su cárter plano). La brida de la campana queda como tapa trasera del bloque.
function sinCaja(G) {
  const Z1 = LAYOUT.motor.z1, EJE = LAYOUT.motor.eje, Z0 = LAYOUT.motor.z0, zc = LAYOUT.caja.z0 - 0.0135;
  const fuera = (x, y, z) => (z < zc && Math.abs(x) < 0.30 && y < 0.56) ||
    ((x + 0.080) ** 2 + (y - (EJE - 0.142)) ** 2 < 0.034 ** 2 && z > Z1 + 0.08 && z < Z0 - 0.05);
  G.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(), hecho = new Map(), m = new THREE.Matrix4(), p = new THREE.Vector3();
  let quitados = 0;
  G.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const g = o.geometry;
    if (hecho.has(g)) { o.geometry = hecho.get(g); return; }
    m.multiplyMatrices(inv, o.matrixWorld);
    const pos = g.attributes.position, idx = g.index, nT = (idx ? idx.count : pos.count) / 3, keep = [];
    const v = i => p.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
    for (let tIdx = 0; tIdx < nT; tIdx++) {
      let todos = true;
      for (let c = 0; c < 3; c++) { const q = v(tIdx * 3 + c); if (!fuera(q.x, q.y, q.z)) { todos = false; break; } }
      if (!todos) keep.push(tIdx);
    }
    if (keep.length === nT) { hecho.set(g, g); return; }
    quitados += nT - keep.length;
    const ng = g.clone(), I = [];
    for (const tIdx of keep) for (let c = 0; c < 3; c++) I.push(idx ? idx.getX(tIdx * 3 + c) : tIdx * 3 + c);
    ng.setIndex(I); ng.clearGroups(); ng.computeBoundingSphere(); ng.computeBoundingBox();
    hecho.set(g, ng); o.geometry = ng;
  });
  return quitados;
}

// caja (en el marco de G) de los triángulos que se pintan (por el índice), de las mallas visibles; filtro(p) elige qué puntos cuentan
function cajaPintada(G, filtro) {
  G.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(), m = new THREE.Matrix4(), p = new THREE.Vector3(), caja = new THREE.Box3();
  G.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    m.multiplyMatrices(inv, o.matrixWorld);
    const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m); if (!filtro || filtro(p)) caja.expandByPoint(p); }
  });
  return caja;
}

// ================================================================== LA LUZ DE LA BÁSCULA
// Su propio entorno de reflejos (PMREM), como un estudio de producto alrededor de una pieza grande: caja cenital detrás (las caras de
// arriba: platos, cantos del brazo, tapas del V16, caras de los discos), una tira ancha en el horizonte de detrás (las caras planas
// vistas a ras), dos cajas altas delante a los lados (las caras que miran a la cámara: brazo, columna, costados del V16), dos contras
// finas detrás (siluetas de postes, platos y cilindros) y un rebote tenue abajo; debajo de todo, el HDRI del estudio muy apagado.
const HDRI = new URL('../../../bomberados/plantillas/realismo/cache/ph/hdri/studio_small_09_2k.hdr', import.meta.url).href;
// rectángulo de luz con los bordes suaves (bx, by: fracción del borde que se apaga) y, si grad > 0, un degradado de abajo (tenue) a
// arriba (fuerte), como las cajas de luz de verdad: en las caras planas de metal se ve el degradado y no un plato blanco
function texSuave(w, h, bx, by, grad = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = Math.abs(x / (w - 1) * 2 - 1), v = Math.abs(y / (h - 1) * 2 - 1), sube = 1 - y / (h - 1);
    const a = (1 - sm(u, 1 - bx, 1.0)) * (1 - sm(v, 1 - by, 1.0)) * lerp(1, 0.08 + 0.92 * Math.pow(sube, 2.2), grad), i = (y * w + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * a); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}
export const LUCES = [   // [az (°, 0 = delante, + = derecha), el (°), ancho, alto, intensidad, bordes, degradado]   (a 6 m de la pieza)
  [180, 50, 8.0, 4.0, 2.6, [0.45, 0.6], 0.8],    // caja cenital, detrás
  [180, 11, 10.0, 2.2, 1.8, [0.5, 0.6], 0.5],    // horizonte de detrás (las caras de arriba vistas desde poco más alto que ellas)
  [-50, 0, 5.4, 7.2, 2.0, [0.55, 0.45], 0.45],   // caja grande delante a la izquierda (baja: las caras verticales vistas desde arriba)
  [50, 0, 5.4, 7.2, 2.0, [0.55, 0.45], 0.45],    // caja grande delante a la derecha
  [0, 66, 4.0, 3.0, 0.7, [0.5, 0.5], 0.6],       // cenital de delante (las caras de arriba vistas desde arriba)
  [-140, 14, 0.6, 5.0, 4.0, [0.6, 0.3], 0.3],    // contra izquierda
  [140, 14, 0.6, 5.0, 4.0, [0.6, 0.3], 0.3],     // contra derecha
  [0, -24, 9.0, 2.2, 0.14, [0.5, 0.6], 0],       // rebote abajo, delante
];
async function luzBascula(renderer) {
  const env = new THREE.Scene();
  try {
    const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
    const hdr = await new RGBELoader().setDataType(THREE.HalfFloatType).loadAsync(HDRI);
    hdr.mapping = THREE.EquirectangularReflectionMapping; env.background = hdr; env.backgroundIntensity = 0.025;
  } catch (e) { console.error('ERROR hdri báscula', e); env.background = new THREE.Color(0x000000); }
  for (const [az, el, w, h, I, [bx, by], gr] of LUCES) {
    const a = THREE.MathUtils.degToRad(az), b = THREE.MathUtils.degToRad(el), d = 6;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texSuave(64, 128, bx, by, gr), color: new THREE.Color(I, I, I), side: THREE.DoubleSide }));
    m.position.set(d * Math.cos(b) * Math.sin(a), d * Math.sin(b), d * Math.cos(b) * Math.cos(a)); m.lookAt(0, 0, 0); env.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0, 0.1, 100); pm.dispose();
  env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); } });
  return rt.texture;
}

// sombra de contacto: un rectángulo redondeado negro con el borde muy suave (r = redondeo relativo), plano y tumbado (en y = 0,0009)
function sombra(w, d, r, op) {
  const c = document.createElement('canvas'), N = 128; c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = Math.abs(x / (N - 1) * 2 - 1), v = Math.abs(y / (N - 1) * 2 - 1);
    // distancia a un rectángulo redondeado de semilados (1 − r) en un cuadrado [−1, 1]: 0 dentro, 1 en el borde de la textura
    const qx = Math.max(0, u - (1 - r)), qy = Math.max(0, v - (1 - r)), dd = Math.hypot(qx, qy) / r;
    const a = Math.pow(1 - sm(dd, 0.0, 1.0), 1.6) * (1 - sm(Math.max(u, v), 0.97, 1.0)), i = (y * N + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 0; im.data[i + 3] = Math.round(255 * a);
  }
  g.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.0009; m.renderOrder = 2; m.userData.op = op;
  return m;
}

// ================================================================== LOS DISCOS INSTANCIADOS
// un disco de disco.js (cerrado y quieto) fundido en una geometría por material, en el marco del disco: una InstancedMesh por material
function discoInstanciado(S, calidad, n) {
  const D = DISCO.build(S, { calidad });
  D.set({});
  D.G.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(D.G.matrixWorld).invert(), Mt = D.partes.mats, grupos = new Map();
  const bob = new Set(D.partes.bobinas.map(b => b.m));
  D.G.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const mat = bob.has(o) ? Mt.cobre : o.material;
    const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!grupos.has(mat)) grupos.set(mat, []);
    grupos.get(mat).push(sinIndice(g));
  });
  const mallas = [];
  let tri = 0;
  for (const [mat, L] of grupos) {
    const comunes = Object.keys(L[0].attributes).filter(a => L.every(g => g.attributes[a]));
    for (const g of L) for (const a of Object.keys(g.attributes)) if (!comunes.includes(a)) g.deleteAttribute(a);
    const geo = mergeGeometries(L);
    tri += geo.attributes.position.count / 3;
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mallas.push(im);
  }
  return { mallas, tri, D };
}

// ================================================================== MONTAJE
export async function build(S, o = {}) {
  const Mt = materiales(), T = texturas();
  const G = new THREE.Group(); G.name = 'BASCULA';
  const B = { G, DIM: DIMB, estado: {}, partes: { mats: Mt } };
  // ---- zócalo, patas, columna, topes, escala (lo que no se mueve)
  const fijo = new THREE.Group(); fijo.name = 'fijo'; G.add(fijo);
  const z = geoZocalo(); malla(z.cuerpo, Mt.negro, fijo); malla(z.canto, Mt.negroBrillo, fijo);
  const pa = geoPata(), patas = [];
  for (const [x, zz] of PATAS) {
    const a = pa.acero.clone(); a.translate(x, 0, zz); patas.push(a);
  }
  malla(mergeGeometries(patas.map(sinIndice)), Mt.pulido, fijo);
  malla(mergeGeometries(PATAS.map(([x, zz]) => sinIndice(pa.goma.clone().translate(x, 0, zz)))), Mt.goma, fijo);
  const c = geoColumna();
  malla(c.fuste, Mt.negro, fijo); malla(c.aros, Mt.pulido, fijo); malla(c.bloque, Mt.negro, fijo); malla(c.orejas, Mt.negro, fijo);
  malla(c.ejeQ, Mt.pulido, fijo); malla(c.soporte, Mt.negro, fijo);
  const tp = geoTope(), topes = [];
  for (const k of [-1, 1]) {
    const x = k * D_.L * Math.cos(D_.incMax * 0.5);
    topes.push({ pie: tp.pie.clone().translate(x, 0, 0), goma: tp.goma.clone().translate(x, 0, 0) });
  }
  malla(fundir(topes.map(q => q.pie)), Mt.pulido, fijo); malla(fundir(topes.map(q => q.goma)), Mt.goma, fijo);
  const dial = new THREE.Group(); dial.position.set(0, D_.yP, 0); fijo.add(dial);
  const gd = geoDial(); malla(gd.placa, Mt.negro, dial); malla(gd.canto, Mt.pulido, dial); malla(gd.trazos, Mt.trazo, dial);
  const mCero = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.9, 0.9) }); malla(gd.cero, mCero, dial);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo, color: 0xfff1dc, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
  halo.position.set(0, 0.71, Z_DIAL + 0.004); halo.scale.setScalar(0.24); halo.visible = false; dial.add(halo);
  // ---- brazo (gira en el eje), aguja, bielas
  const brazo = new THREE.Group(); brazo.name = 'brazo'; brazo.position.set(0, D_.yP, 0); G.add(brazo);
  const gb = geoBrazo(); malla(gb.cuerpo, Mt.cepillado, brazo); malla(gb.tapas, Mt.pulido, brazo);
  const ga = geoAguja(); malla(ga.hoja, Mt.aguja, brazo); malla(ga.pulidas, Mt.pulido, brazo);
  const bielas = new THREE.Group(); bielas.name = 'bielas'; bielas.position.set(0, D_.yQ, 0); G.add(bielas);
  malla(geoBiela().cuerpo, Mt.negro, bielas);
  // ---- postes y platos (se trasladan con las puntas, sin girar)
  const gp = geoPoste(), gpl = geoPlato(), postes = [], platos = [];
  for (const k of [-1, 1]) {
    const po = new THREE.Group(); po.name = k < 0 ? 'posteIzq' : 'posteDer'; G.add(po);
    malla(gp.barra, Mt.pulido, po); malla(gp.yugo, Mt.negro, po); malla(gp.ejeQ, Mt.pulido, po); malla(gp.pulidas, Mt.pulido, po);
    const pl = new THREE.Group(); pl.name = k < 0 ? 'platoIzq' : 'platoDer'; pl.position.set(0, D_.sobre, 0); po.add(pl);
    malla(gpl.plato, Mt.torneado, pl); malla(gpl.cubo, Mt.pulido, pl); malla(gpl.radios, Mt.cepillado, pl);
    postes.push(po); platos.push(pl);
  }
  // ---- el V16 (sin la caja de cambios), en su soporte: cara de abajo del cárter en y = 0, centrado
  const MO = await MOTOR.build(S);
  MO.set({});
  const quitados = sinCaja(MO.G);
  // centrado por lo que de verdad se pinta (sinCaja deja los vértices quitados en el atributo) y apoyado en la cara plana del cárter
  const caja = cajaPintada(MO.G, p => Math.abs(p.x) < 0.30), carter = cajaPintada(MO.G, p => Math.abs(p.x) < 0.16), todo = cajaPintada(MO.G);
  const pie = cajaPintada(MO.G, p => p.y < carter.min.y + 0.004);   // la huella del cárter en el plato
  const v16 = new THREE.Group(); v16.name = 'V16'; G.add(v16);
  const v16in = new THREE.Group(); v16.add(v16in);
  v16in.rotation.y = D_.v16Giro;
  const cx = (caja.min.x + caja.max.x) / 2, cz = (caja.min.z + caja.max.z) / 2;
  MO.G.position.set(-cx, -carter.min.y, -cz);
  v16in.add(MO.G);
  const r3 = v => v.toArray().map(x => +x.toFixed(3));
  B.v16Caja = { min: r3(todo.min), max: r3(todo.max), bloque: [r3(caja.min), r3(caja.max)], apoyo: +carter.min.y.toFixed(3), huella: [r3(pie.min), r3(pie.max)], quitados };
  // ---- los discos
  const nInst = 20, DI = discoInstanciado(S, o.calidad ?? 0.5, nInst);
  const pila = new THREE.Group(); pila.name = 'pila'; G.add(pila);
  for (const im of DI.mallas) pila.add(im);
  B.triDisco = DI.tri;
  // brillo de «este» (el disco 0 al empezar a contar): un aro de luz fino que recorre su canto
  const marca = new THREE.Mesh(new THREE.TorusGeometry(DISCO.DIM.R + 0.005, 0.0042, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.0, 2.8),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  marca.rotation.x = Math.PI / 2; marca.visible = false; marca.renderOrder = 7; G.add(marca);

  // ---- sombras de contacto (el entorno no sabe que el V16 o la torre tapan la luz de los platos: sin esto parecen pegados encima)
  const sV16 = [sombra(1.00, 1.08, 0.30, 0.62), sombra(0.34, 1.00, 0.12, 0.80)], sPila = [sombra(0.42, 0.42, 0.5, 0.70), sombra(0.30, 0.30, 0.5, 0.75)];
  for (const m of sV16) platos[0].add(m);
  for (const m of sPila) platos[1].add(m);
  const sSuelo = sombra(2.75, 1.10, 0.16, 0.75); sSuelo.position.y = 0.0008; sSuelo.renderOrder = -4; fijo.add(sSuelo);
  B.partes.sombraSuelo = sSuelo;   // el director la esconde del reflejo del suelo (E.ocultarEnReflejo)

  // ---- la luz propia
  const LUZ = new Map(), deV16 = new Set();
  MO.G.traverse(ob => { for (const m of ob.material ? [ob.material].flat() : []) deV16.add(m); });
  if (o.luzPropia !== false) {
    const tex = await luzBascula(S.renderer);
    G.traverse(ob => {
      for (const m of ob.material ? [ob.material].flat() : []) if (m && m.isMeshStandardMaterial && !LUZ.has(m)) { LUZ.set(m, m.envMapIntensity ?? 1); m.envMap = tex; m.needsUpdate = true; }
    });
    B.envMap = tex;
  }
  // kV16: el V16 lleva algo más de luz (es la estrella de la primera idea y sus grises de fundición se comen la luz)
  B.luz = ({ giro = 0, k = 1, kV16 = 1.45 } = {}) => { for (const [m, i0] of LUZ) { m.envMapRotation.set(0, giro, 0); m.envMapIntensity = i0 * k * (deV16.has(m) ? kV16 : 1); } };
  B.luz({});

  B.partes = { ...B.partes, fijo, zocalo: z, columna: c, brazo, bielas, postes, platos, aguja: brazo, dial, v16, motor: MO, pila: DI.mallas, marca, halo, mCero };
  let ver0 = true;
  B.verDisco0 = v => { ver0 = !!v; };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  const CERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const mDisco = d => { _e.set(d.rx || 0, d.ry || 0, d.rz || 0, 'YXZ'); _q.setFromEuler(_e); return _m.compose(_p.set(d.x, d.y, d.z), _q, _s); };

  B.set = (e = {}) => {
    B.estado = e;
    const a = e.incl ?? 0;
    brazo.rotation.z = a; bielas.rotation.z = a;
    for (let i = 0; i < 2; i++) { const k = i ? 1 : -1, p = punta(k, a); postes[i].position.set(p.x, p.y, 0); }
    // V16
    const v = e.v16 || { vis: true, x: -D_.L, y: D_.yPlato, z: 0, rx: 0, ry: 0, rz: 0 };
    v16.visible = v.vis !== false;
    v16.position.set(v.x, v.y, v.z || 0); v16.rotation.set(v.rx || 0, v.ry || 0, v.rz || 0);
    // discos
    const ds = e.discos;
    for (let k = 0; k < nInst; k++) {
      const d = ds && ds[k];
      const vis = d ? d.vis !== false && (k > 0 || ver0) : k === 0 && ver0;
      const M = vis ? mDisco(d || { x: D_.L, y: D_.yPlato + D_.h0, z: 0 }) : CERO;
      for (const im of DI.mallas) im.setMatrixAt(k, M);
    }
    for (const im of DI.mallas) im.instanceMatrix.needsUpdate = true;
    // el cero encendido y su halo
    const ce = cl(e.cero ?? 0);
    mCero.color.setRGB(0.9 + 2.6 * ce, 0.9 + 2.4 * ce, 0.9 + 2.0 * ce);
    halo.visible = ce > 0.01; halo.material.opacity = 0.55 * ce;
    // sombras de contacto: más oscuras y más ceñidas cuanto más cerca está lo que las hace
    const hV = v16.visible ? Math.max(0, v.y - (punta(-1, a).y + D_.sobre)) : 99;
    sV16[0].material.opacity = sV16[0].userData.op * Math.exp(-hV / 0.45); sV16[1].material.opacity = sV16[1].userData.op * Math.exp(-hV / 0.12);
    for (const m of sV16) { m.visible = m.material.opacity > 0.004; m.scale.set(1 + hV * 0.25, 1 + hV * 0.25, 1); }
    const d00 = ds && ds[0], pd = punta(1, a);
    const h0 = d00 && d00.vis !== false ? Math.max(0, d00.y - (pd.y + D_.sobre + D_.h0)) : 99;   // (también si el director pone ahí su disco)
    sPila[0].material.opacity = sPila[0].userData.op * Math.exp(-h0 / 0.30); sPila[1].material.opacity = sPila[1].userData.op * Math.exp(-h0 / 0.08);
    for (const m of sPila) { m.visible = m.material.opacity > 0.004; if (d00) m.position.set(d00.x - pd.x, 0.0009, d00.z || 0); }
    // «este»: aro en el canto del disco 0
    const mk = cl(e.marca ?? 0), d0 = ds && ds[0];
    marca.visible = mk > 0.005 && !!d0;
    if (marca.visible) { marca.position.set(d0.x, d0.y, d0.z); marca.material.opacity = mk; }
  };

  // ---- anclas (en el mundo, con el último set)
  const W = (x, y, z) => { G.updateMatrixWorld(); return V(x, y, z).applyMatrix4(G.matrixWorld); };
  B.ancla = {
    pivote: () => W(0, D_.yP, 0),
    platoIzq: () => { const p = punta(-1, B.estado.incl ?? 0); return W(p.x, p.y + D_.sobre, 0); },
    platoDer: () => { const p = punta(1, B.estado.incl ?? 0); return W(p.x, p.y + D_.sobre, 0); },
    disco: k => { const d = B.estado.discos && B.estado.discos[k]; return d ? W(d.x, d.y, d.z) : null; },
    cimaPila: () => {
      const ds = B.estado.discos || []; let y = -1, x = D_.L;
      const p = punta(1, B.estado.incl ?? 0), yp = p.y + D_.sobre;
      for (let k = 0; k < ds.length; k++) { const d = ds[k]; if (d && d.vis !== false && Math.abs(d.y - (yp + D_.h0 + k * D_.paso)) < 0.004) { y = Math.max(y, d.y + 0.0524); x = d.x; } }
      return W(x, Math.max(y, yp), 0);
    },
    v16: () => { const v = B.estado.v16 || { x: -D_.L, y: D_.yPlato }; return W(v.x, v.y + 0.35, v.z || 0); },
    sobreV16: () => { const v = B.estado.v16 || { x: -D_.L, y: D_.yPlato }; return W(v.x, v.y + 0.72, v.z || 0); },   // encima de la tapa
    bajoV16: () => { const p = punta(-1, B.estado.incl ?? 0); return W(p.x, p.y + D_.sobre - 0.02, D_.rPlato); },
    aguja: () => { const a = B.estado.incl ?? 0; return W(-Math.sin(a) * D_.rAguja, D_.yP + Math.cos(a) * D_.rAguja, Z_AGUJA); },   // la punta
  };
  B.matrizDisco0 = () => { const d = B.estado.discos && B.estado.discos[0]; if (!d) return null; G.updateMatrixWorld(); return mDisco(d).clone().premultiply(G.matrixWorld); };
  B.set({});
  return B;
}
