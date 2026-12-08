// «Sentadilla: ¿cuál de los dos?» — la línea de tiempo del vídeo: la cámara (una sola, siempre en movimiento, con un acento por idea),
// las repeticiones de A y B, qué músculo se abre en cada momento y los rótulos. Los instantes salen de la voz (../tiempos.json, los mismos
// que usa compose_sentadilla.py): marca(línea, palabra).
//
//   A (a medias, 90°) está a la IZQUIERDA de la imagen al principio (x = +0,84: visto por detrás, su izquierda cae a nuestra izquierda)
//   y medio paso por detrás (z = +0,4: así la manga de cada barra nunca atraviesa el disco del otro cuando bajan a distinta altura);
//   B (hasta abajo, 138°) a la DERECHA (x = −0,84). Las vistas de B solo de su lado derecho, delante y detrás.
//   Tres planos: los dos (hasta «cadera»), B solo (corte: A deja de estar, sin verse cómo desaparece) y los dos otra vez (corte en «¿Cuántas»).
//   Bucle: el último fotograma es el primero (misma cámara y misma fase de las repeticiones).
export const FIN = 39.8;
export const XA = 0.84, XB = -0.84, ZA = 0.4;
export const C1 = 9.8, C2 = 35.0;      // cortes de plano (caen justo en un fotograma a 30 y a 60 fps)
// la tapa de los cortes (REGLAS, regla 4: sin cortes de cámara a la vista): un disco de 20 kg cruza por delante del objetivo, de derecha a
// izquierda, a 0,65 m y en 0,3 s; tapa el cuadro entero ≈ 3 fotogramas (a 60 fps) y el cambio de plano cae justo en medio
export const TAPA = { d: 0.65, dur: 0.3, x0: 0.34 };
export function tapa(t) {
  for (const c of [C1, C2]) {
    const p = (t - (c - TAPA.dur / 2)) / TAPA.dur;
    if (p >= 0 && p <= 1) return { x: TAPA.x0 * (1 - 2 * p), y: -0.012, giro: 0.35 * p };
  }
  return null;
}

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, k) => a + (b - a) * k;
export { cl, ss };

// ---------------------------------------------------------------- marcas de la voz
let PAL = null;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
export async function cargarMarcas(url) {
  const L = await (await fetch(url)).json();
  PAL = []; L.forEach((l, i) => l.words.forEach(w => PAL.push({ ...w, line: i + 1, n: norm(w.w) })));
  preparar();
}
export function marca(linea, palabra, k = 1) {
  let c = 0;
  for (const w of PAL) if (w.line === linea && w.n === norm(palabra) && ++c === k) return w.start;
  throw new Error(`marca ${linea} ${palabra}`);
}
export const finLinea = linea => { let e = 0; for (const w of PAL) if (w.line === linea) e = Math.max(e, w.end); return e; };

// ---------------------------------------------------------------- interpolación suave sin pasarse (Fritsch–Carlson)
export function curva(keys, extremos = 'quieto') {
  const n = keys.length, x = keys.map(k => k[0]), y = keys.map(k => k[1]);
  if (n === 1) return () => y[0];
  const h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  if (extremos === 'sigue') { m[0] = d[0]; m[n - 1] = d[n - 2]; }
  return t => {
    if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1];
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (x[c] <= t) lo = c; else hi = c; }
    const i = lo, s = (t - x[i]) / h[i], s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h[i] * m[i + 1];
  };
}
// subida 0→1 entre a y b (suave)
export const sube = (t, a, b) => ss(a, b, t);
// encendido de a a a+da, apagado de b a b+db
export const ventana = (t, a, da, b, db) => ss(a, a + da, t) * (1 - ss(b, b + db, t));

// ---------------------------------------------------------------- repeticiones
// Reloj común de A y B al principio y al final (bucle): fase f (0 = arriba); bajada 42 %, abajo 8 %, subida 36 %, arriba 14 %.
export const PER = 2.438, F0 = 0.35;
export function perfil(f) {
  f -= Math.floor(f);
  if (f < 0.08) return 0;
  if (f < 0.5) return ss(0, 1, (f - 0.08) / 0.42);
  if (f < 0.58) return 1;
  if (f < 0.94) return 1 - ss(0, 1, (f - 0.58) / 0.36);
  return 0;
}
const fase = t => (t < FIN / 2 ? F0 + t / PER : F0 + (t - FIN) / PER);
// inclinación del tronco según la flexión de rodilla (sentadilla libre, barra alta: tronco ≈ paralelo a la tibia abajo)
const troncoDe = curva([[0, 3], [45, 15], [90, 30], [110, 33], [125, 35], [140, 37]]);

let K = null;     // curvas de B y de la cámara (se hacen al cargar las marcas)
function preparar() {
  const m = marca;
  // ---- B: flexión de rodilla (°) a lo largo del vídeo (fuera del reloj común)
  const L3 = { baja: m(3, 'baja'), pasa: m(3, 'pasa'), rod: m(3, 'rodilla') };
  const tSeg = m(4, 'Segunda'), tMeten = m(5, 'meten'), tEmp = m(5, 'Empújalas'), tPies = m(5, 'pies');
  const tTer = m(6, 'Tercera'), tSi = m(7, 'Sí'), tFren = m(7, 'frenas'), tEsp = m(7, 'espalda');
  const tPerf = m(8, 'perfecta'), tBarra = m(8, 'barra'), tAbd = m(8, 'abdomen'), tAbajo = m(8, 'abajo'), tSin = m(8, 'sin');
  const tCuant = m(9, 'Cuántas');
  const T = { L3, tSeg, tMeten, tEmp, tPies, tTer, tSi, tFren, tEsp, tPerf, tBarra, tAbd, tAbajo, tSin, tCuant };
  // unión con el reloj del final: B arriba y quieto cuando el reloj está en su pausa de arriba
  const tUnion = FIN - (F0 + 1) * PER;                       // fase = 0 → 36,51 s
  T.tUnion = tUnion;
  const flexB = curva([
    [8.9, 4], [9.05, 5], [L3.pasa + 0.05, 127], [L3.rod + 0.05, 138], [11.3, 138], [12.0, 5], [12.1, 6],
    [12.95, 115], [13.15, 113], [13.6, 82], [16.2, 80], [tPies + 0.25, 80], [tPies + 1.0, 5],
    [tTer + 0.65, 6], [tTer + 2.3, 40], [tSi - 0.02, 40], [tSi + 0.58, 118], [tSi + 0.78, 118], [tFren + 0.65, 110],
    [tEsp + 0.15, 110], [tPerf - 0.1, 5],
    [tBarra, 6], [tAbd + 0.05, 70], [tAbajo + 0.25, 138], [tSin + 1.05, 138], [tCuant + 0.3, 5], [tUnion, 4],
  ]);
  const rodB = curva([[12.95, 4], [13.6, -22], [tEmp, -22], [tEmp + 0.62, 6], [tPies + 0.3, 6], [tPies + 1.0, 4]]);
  const frB = curva([[tSi + 0.78, 0], [tFren + 0.65, 1], [tEsp + 0.15, 1], [tPerf - 0.45, 0]]);
  // ---- cámara: objetivo (x, y, z), acimut (0 = detrás, + hacia la izquierda del atleta), elevación, distancia, campo de visión
  // (cada clave: [t, Tx, Ty, Tz, az, el, d, fov])
  const tCad7 = m(7, 'cadera'), tPies8 = m(8, 'pies');
  // plano 1: los dos (al oír «El B» la cámara se acerca un poco a B)
  const P1 = [
    [0.0, 0.0, 0.97, 0.0, -10, 3, 8.4, 30],
    [4.2, 0.0, 0.97, 0.0, -11, 3, 8.1, 30],
    [8.2, -0.02, 0.96, 0.0, -12, 3, 7.85, 30],
    [C1, -0.22, 0.93, 0.05, -13, 3, 7.25, 30],
  ];
  // plano 2: B solo
  const P2 = [
    [C1, XB, 0.5, 0.0, -58, 4, 2.85, 30],
    [11.3, XB, 0.5, 0.0, -66, 4, 2.65, 30],
    // mientras gira al frente, B está de pie: la cámara se aleja y sube para que se vea entero (no solo las piernas)
    [tSeg + 0.35, XB, 0.86, 0.02, -122, 5, 4.25, 30],
    [tSeg + 0.95, XB, 0.55, 0.04, -170, 5, 3.0, 30],
    [tMeten, XB, 0.5, 0.06, -174, 5, 2.8, 30],
    [tPies + 0.4, XB, 0.48, 0.08, -178, 5, 2.62, 30],
    // «Tercera»: B de pie mientras gira; la cámara se aleja (se ve entero) y se acerca a las piernas cuando sale la pared
    [tTer + 0.25, XB, 0.88, 0.06, -148, 5, 4.1, 30],
    [tTer + 0.9, XB, 0.6, 0.06, -112, 4, 2.95, 30],
    [tSi, XB, 0.58, 0.08, -108, 4, 2.8, 30],
    [tFren + 0.3, XB, 0.6, 0.02, -100, 5, 2.85, 30],
    [tCad7, XB, 0.65, -0.02, -62, 8, 2.95, 30],
    [tEsp + 0.4, XB, 0.68, -0.04, -50, 10, 3.0, 30],
    // la perfecta: el cuerpo entero siempre por encima de la lista (que crece hacia arriba desde 1.540 px)
    [tPerf + 0.1, XB, 0.78, 0.0, -115, 6, 5.4, 30],
    [tPies8, XB, 0.72, 0.0, -178, 4, 5.85, 30],
    [tBarra - 0.1, XB, 0.72, 0.0, -176, 4, 5.85, 30],
    [tBarra + 0.6, XB, 0.66, 0.02, -100, 4, 6.15, 30],
    [tAbd, XB, 0.55, 0.02, -104, 5, 5.86, 30],
    [tAbajo + 0.25, XB, 0.33, -0.02, -62, 8, 4.35, 30],
    [tSin + 1.0, XB, 0.27, -0.04, -52, 9, 4.45, 30],
    [C2, XB, 0.36, -0.04, -49, 8, 6.3, 30],
  ];
  // plano 3: los dos otra vez; acaba donde empieza el plano 1 (misma posición y casi la misma velocidad: el bucle no se nota)
  const P3 = [
    [C2, -0.02, 0.97, 0.0, -9, 3, 8.75, 30],
    [FIN, 0.0, 0.97, 0.0, -10, 3, 8.4, 30],
  ];
  const cam = [P1, P2, P3].map(C => [1, 2, 3, 4, 5, 6, 7].map(j => curva(C.map(k => [k[0], k[j]]), 'sigue')));
  K = { T, flexB, rodB, frB, cam };
}
export const tiempos = () => K.T;

// ---------------------------------------------------------------- estado de la escena en t
export function escena(t) {
  const T = K.T, E = {};
  // A: reloj común; solo en los planos 1 y 3 (en el 2 la cámara está con B)
  const visA = t < C1 || t >= C2;
  E.A = visA ? { flex: 4 + 86 * perfil(fase(t)) } : null;
  if (E.A) E.A.tronco = troncoDe(E.A.flex);
  // B: reloj común al principio y al final; en medio, sus curvas
  let fB;
  if (t < 8.9 || t >= T.tUnion) fB = 4 + 134 * perfil(fase(t));
  else fB = K.flexB(t);
  E.B = { flex: fB, tronco: troncoDe(fB), rodillas: K.rodB(t), fr: K.frB(t) * ss(30, 70, fB) };
  // músculos encendidos: [glúteo, cuádriceps, aductores, lumbar, abdomen, bóxer]
  E.musA = [1, 0, 0, 0, 0, 1];
  const vb = (a, da, b, db) => ventana(t, a, da, b, db);
  E.musB = [1, vb(T.tAbajo - 0.32, 0.4, T.tCuant + 0.5, 0.5), vb(T.tAbajo, 0.35, T.tCuant + 0.5, 0.5), vb(T.tEsp, 0.3, T.tPerf + 0.4, 0.4),
    vb(T.tAbd, 0.4, T.tCuant + 0.5, 0.5), 1];
  E.abdRojo = 1 - ss(T.tAbajo - 0.4, T.tAbajo, t);
  // cámara
  const c = K.cam[t < C1 ? 0 : t < C2 ? 1 : 2].map(f => f(t));
  const az = c[3] * Math.PI / 180, el = c[4] * Math.PI / 180, d = c[5];
  E.cam = { T: [c[0], c[1], c[2]], pos: [c[0] + d * Math.sin(az) * Math.cos(el), c[1] + d * Math.sin(el), c[2] - d * Math.cos(az) * Math.cos(el)], fov: c[6], az: c[3] };
  return E;
}
