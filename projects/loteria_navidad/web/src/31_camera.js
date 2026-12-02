// ---------------------------------------------------------------- «Lotería de Navidad»: LA CÁMARA (engine/REFERENCIAS.md)
// Tranquila por defecto (quieta o a la deriva lenta) y UN solo acento por idea (un empujón o un giro que frena despacio). Claves:
// [t, [posición], [a dónde mira], fov]. Los cortes (c1, c2, c3) van bajo un fundido a negro corto (fillAt) y llevan dos claves seguidas.
let CK = [], DOFK = [], CUTS = [];
function buildCam() { const T = TT; buildBeats();
  CK = [
    // B1 la montaña: empuje lento
    [0, [0, 2.4, 8.5], [0, 1.9, -2.2], 40], [7.6, [0, 2.3, 7.45], [0, 1.92, -2.2], 40],
    // B2 tu décimo viene hacia ti (la cámara baja un poco y lo recibe a medio metro)
    [8.05, [0, 2.27, 7.3], [0, 1.92, -2.0], 40], [9.3, [0.03, 2.05, 6.9], [0, 2.0, 6.4], 35], [9.95, [0.03, 2.05, 6.87], [0, 2.0, 6.4], 35],
    // B3 el bombo (la cámara sigue al polvo de oro)
    [11.1, [0, 1.72, 4.4], [0, 1.45, -1.6], 38], [12.55, [0, 1.66, 3.75], [0, 1.43, -1.6], 38],
    // B4 la bola sale (empuje hasta la copa) · corte c1 · las copias en lo oscuro
    [13.62, [0.06, 1.07, -0.02], [0, 1.0, -0.6], 35], [T.c1, [0.055, 1.065, -0.06], [0, 1.0, -0.6], 35],
    [T.c1 + 0.001, [0.12, 1.3, 0.1], [-0.08, 0.8, -2.6], 35], [T.c2, [0.17, 1.37, 0.32], [-0.08, 0.8, -2.6], 35],
    // B5 la mesita de las monedas
    [T.c2 + 0.001, [0, 1.1, 1.72], [0, 1.04, 1.0], 34], [16.9, [0, 1.09, 1.68], [0, 1.03, 1.0], 34], [18.3, [-0.34, 1.08, 1.36], [0, 0.98, 1.0], 34], [T.c5, [-0.38, 1.085, 1.32], [0, 0.975, 1.0], 34],
    // B6 el Gordo sube; empuje en «pero Hacienda»
    [T.c5 + 0.001, [0, 1.32, 1.85], [0, 0.96, -0.4], 40], [23.0, [0, 1.3, 1.72], [0, 1.0, -0.4], 40], [25.3, [0, 1.25, 1.1], [0, 1.12, -0.4], 38], [26.1, [0, 1.2, 0.75], [0, 1.13, -0.4], 36], [27.5, [0, 1.19, 0.7], [0, 1.13, -0.4], 36],
    // B7 el mar: baja hacia la bola de oro y luego sube a verlo entero (los años)
    [29.05, [0.45, 1.3, 2.2], [0.3, 0, 0.79], 40], [29.8, [0.43, 1.05, 1.9], [0.3, 0, 0.79], 40], [31.2, [0.3, 2.6, 3.2], [0.3, 0, 0.79], 40], [32.85, [0.3, 2.68, 3.3], [0.3, 0, 0.79], 40],
    // B8 la cuadrícula, desde abajo
    [34.1, [0, 1.5, 2.3], [0, 0.35, -0.5], 38], [T.c4, [0, 1.42, 2.0], [0, 0.35, -0.5], 38],
    // B9 tu décimo sube a la mesita; las monedas vuelan al público y la cámara se aleja por encima de la sala hasta el elegido
    [T.c4 + 0.001, [0.12, 1.16, 0.36], [0, 1.06, 1.0], 34], [40.35, [0.11, 1.14, 0.4], [0, 1.05, 1.0], 34], [T.pero8, [0.09, 1.1, 0.46], [0, 1.0, 1.0], 34],
    [43.95, [-0.02, 1.75, 2.1], [-0.5, 0.6, 7.0], 38], [44.75, [-0.1, 1.6, 3.6], [-0.8, 0.3, 9.9], 40], [T.c3, [-0.13, 1.58, 3.72], [-0.8, 0.3, 9.9], 40],
    // B10 corte c3: la montaña, hasta el mismo plano del principio
    [T.c3 + 0.001, [0, 2.55, 9.4], [0, 1.9, -2.2], 40], [END, [0, 2.4, 8.5], [0, 1.9, -2.2], 40]];
  DOFK = [[0, 0], [8.5, 0], [9.3, 0.8], [9.85, 0.8], [10.35, 0], [13.0, 0], [13.6, 0.9], [T.c1, 0.9], [T.c1 + 0.001, 0], [T.c2, 0], [T.c2 + 0.001, 0.4], [T.c5, 0.45], [T.c5 + 0.001, 0.12], [27.5, 0.15],
    [28.5, 0], [29.1, 0.3], [29.8, 0.35], [30.7, 0], [T.c4, 0], [T.c4 + 0.001, 0.4], [43.2, 0.4], [43.9, 0], [44.8, 0.1], [T.c3, 0.1], [T.c3 + 0.001, 0], [END, 0]];
  CUTS = [T.c1, T.c2, T.c5, T.c4, T.c3];
  for (const L of [CK, DOFK]) for (let i = 1; i < L.length; i++) if (L[i][0] <= L[i - 1][0]) console.error('ERROR claves desordenadas: ' + L[i - 1][0].toFixed(2) + ' → ' + L[i][0].toFixed(2)); }
function camAt(t) { const L = window.LAB ? labOf(t) : null; if (L && L.cam) { const C = L.cam; return { p: _v(C[0], C[1], C[2]), l: _v(C[3], C[4], C[5]), f: C[6] || 30, roll: 0 }; }
  t = clamp(t, 0, END); return camKeys(t, CK); }
// el fotograma «anterior» para el desenfoque de movimiento: nunca al otro lado de un corte
function prevT(t, dt) { for (const c of CUTS) if (t >= c && t - dt < c + 0.001) return Math.min(t, c + 0.0011); return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
function dofAt(t, st) { const f = st.p.distanceTo(st.l), L = window.LAB ? labOf(t) : null; if (L && L.dof !== undefined) return { focus: f, scale: L.dof };
  return { focus: f, scale: keyed(t, DOFK) }; }
