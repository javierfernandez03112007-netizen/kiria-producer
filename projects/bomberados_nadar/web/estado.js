// EL TIEMPO de «¡Que se ahoga!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const S = makeEstado(T);  S.TB.toca, S.tu(t), S.rival(i, t), S.hombre(t), S.barco(t), S.app(t)…
import { EL, CALLE, BANCO, BOYAS, HOMBRE, KAYAK, CORRO, VIA, VELA, OLAS } from './sitios.js';
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const bk = (x, c = 1.70158) => { x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// claves [[t, valor (número o lista)], …]: kf, con arranque y frenada en cada una; hz, sin parar (Hermite)
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, u] = K[i - 1], [b, v] = K[i], k = sm(a, b, t); return Array.isArray(u) ? u.map((x, j) => mx(x, v[j], k)) : mx(u, v, k); } return K[K.length - 1][1]; };
export const hz = (t, K) => { const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice(); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, s = (j, c) => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1), m = (K[b][1][c] - K[a][1][c]) / (K[b][0] - K[a][0]); if (!j || j === n - 1) return m; const p = (K[j][1][c] - K[j - 1][1][c]) / (K[j][0] - K[j - 1][0]), q = (K[j + 1][1][c] - K[j][1][c]) / (K[j + 1][0] - K[j][0]); return p * q <= 0 ? 0 : Math.sign(p) * Math.min(Math.abs(m), 3 * Math.abs(p), 3 * Math.abs(q)); };      // sin pasarse nunca de largo
  return K[i][1].map((_, c) => K[i][1][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * s(i, c) + K[i + 1][1][c] * (-2 * u3 + 3 * u2) + h * (u3 - u2) * s(i + 1, c)); };

const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + cola
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = Math.floor((L[L.length - 1].end + (Q.cola ?? 1.2)) * 60) / 60; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

export function makeEstado(T) {
  const E = EL, COGE = Math.min(T.lanzamos + 0.50, T.reto - 0.06), DESPEGA = Math.max(T.al5 + 0.10, COGE + 0.72), AGUA = DESPEGA + 0.44, SOLO = T.solo - 0.12, DUELO = T.uno1 - 0.06, BATALLA = T.o6 - 0.02, LLEGA = T.llegas + 0.06, PRE = T.por9 - 0.02;
  const TB = {
    // 1 · LA PORTADA: el hombre se ahoga; ÉL, en la punta, lee «CÓMO SE NADA» y da brazadas perfectas en el aire. Con «leyendo» pasa la página, tan tranquilo
    pasa: T.leyendo - 0.10,
    // 2 · SE LO SABE DE MEMORIA (ojos cerrados, recita, brazada perfecta)… Y NUNCA SE HA MOJADO: va al filo, baja la punta del pie, la toca… y la quita con un escalofrío
    recita: T.se2 - 0.12, veces: T.memoria - 0.06, borde: T.pero - 0.16, baja: T.nunca - 0.05, toca: T.agua2 - 0.02, cero: T.metido - 0.05,
    // 3 · NADIE APRENDE A NADAR LEYENDO: se agacha y le enseña la página al que se ahoga; el otro deja de chapotear un segundo: «¿en serio?»
    agacha: T.nadie - 0.16, ensena: T.aprende + 0.10, para: T.aprende + 0.28, senala: T.leyendo3 - 0.10, placa: T.nadar - 0.05,
    // 4 · ¿Y TÚ? Los dos se giran y nos miran. El dron vuela hacia los cinco que estudian desde la orilla: levantan la vista uno detrás de otro
    mira: T.ytu - 0.16, letras: T.ytu - 0.03, vuela4: T.cuanto - 0.02, levanta: T.llevas + 0.10, orilla: T.desde - 0.05,
    // 5 · TE LANZAMOS UN RETO: del dron sale el aro; suelta el libro (vuela por encima del hombro), lo coge al vuelo, nos mira… dos zancadas ¡y al agua!
    lanza: COGE - 0.56, libro: COGE - 0.30, coge: COGE, corre: DESPEGA - 0.50, despega: DESPEGA, agua: AGUA, asoma: AGUA + 0.78,
    // 6 · EN BOMBERADOS ELIGES: el móvil del arcón se enciende; detrás, de verdad, nada uno… dos… seis
    enciende: Math.max(T.en6 + 0.16, AGUA + 0.42), solo: SOLO, duelo: DUELO, salta1: DUELO + 0.04, batalla: BATALLA, saltan: BATALLA + 0.14,
    // 7 · HASTA DÓNDE LLEGAS: desde arriba, las seis calles y tres boyas; la meta, el hombre
    sube7: T.cinco + 0.02, boya: [T.ahi, mx(T.compruebas, T.hasta, 0.22), T.hasta + 0.05], llega: LLEGA,
    // 8 · ¿CON CUÁL EMPIEZAS?
    baja8: LLEGA + 0.25, op: [T.con8 - 0.02, T.con8 + 0.16, T.con8 + 0.34], comenta: T.comenta - 0.04, saludan: T.y8 - 0.10,
    // 9 · EL VELERO: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € AL MES. Mientras el dron solo ve la vela, abajo todo vuelve a su sitio del principio
    marca: T.marca, cambio: T.que9 + 0.10, precio: PRE, mes: PRE + 0.40,                 // el precio cae con «Por», y AL MES, detrás: la oferta entera se queda más rato puesta
    // 10 · y a casa, DESPUÉS de «¡Mándaselo!»
    casa: Math.min(T.mandaselo + 0.92, T.end - 3.30), manda: T.mandaselo - 0.04,
  };
  for (const k of ['ytu', 'reto']) void k;
  const S = { T, TB };
  // EL CUENTO del principio: segundos seguidos a través del bucle, o null cuando ya no toca (de que se tira al agua a «cambio»)
  S.cuento = t => (t < TB.agua ? t : t > TB.cambio ? t - T.end : null);
  // ---------------------------------------------------------------- EL AGUA: la altura de la ola en (x, z). La misma cuenta que hace el dibujo del agua (agua.js): los cuerpos suben y bajan con ella. Vaivenes ENTEROS en todo el vídeo: el final enlaza con el principio
  S.olas = OLAS.map(([l, r, a, f]) => { const k = 2 * Math.PI / l, n = Math.max(1, Math.round(Math.sqrt(9.81 * k) * T.end / (2 * Math.PI))); return { kx: k * Math.sin(r * Math.PI / 180), kz: k * Math.cos(r * Math.PI / 180), a, w: 2 * Math.PI * n / T.end, f }; });
  S.ola = (x, z, t) => { let y = 0; for (const o of S.olas) y += o.a * Math.sin(o.kx * x + o.kz * z - o.w * t + o.f); return y; };
  S.olaG = (x, z, t) => { let gx = 0, gz = 0; for (const o of S.olas) { const c = o.a * Math.cos(o.kx * x + o.kz * z - o.w * t + o.f); gx += o.kx * c; gz += o.kz * c; } return [gx, gz]; };
  // ---------------------------------------------------------------- ÉL en el agua: { x, z, k } desde que asoma hasta que llega al hombre y se queda a su lado
  const F = HOMBRE.fin, sitio = i => ({ x: F.x + CORRO[i][0], z: F.z + CORRO[i][1] });
  const TU = [[TB.agua, [E.entra.x, E.entra.z]], [TB.asoma, [E.sale.x, E.sale.z]], [TB.asoma + 0.8, [CALLE.tu, E.sale.z - 1.05]], ...BOYAS.map((b, i) => [TB.boya[i], [CALLE.tu, b.z]]), [TB.llega, [CALLE.tu - 0.12, F.z + 1.32]], [TB.llega + 0.85, [sitio(0).x, sitio(0).z]]];
  S.tu = t => { const [x, z] = hz(t, TU); return { x, z }; };
  // ---------------------------------------------------------------- LOS CINCO RIVALES: sentados → salta → agua → asoma → su calle → el corro. fase: 'sentado' | 'salta' | 'agua'
  const SALTA = [TB.salta1, TB.saltan + 0.36, TB.saltan, TB.saltan + 0.18, TB.saltan + 0.50], CAE = 0.50, VIAJE = [1.92, 2.05, 2.50, 2.30, 2.05];
  S.salta = i => SALTA[i]; S.cae = i => SALTA[i] + CAE;
  const RV = SALTA.map((s, i) => { const z0 = BANCO.r[i], x1 = CALLE.r[i], v = VIAJE[i], q = sitio(i + 1), L = []; let t = s + CAE, p = [[-0.80, -1.00, -1.25, -1.30, -0.58][i], z0 - 0.42]; const va = (x, z, w = v) => { t += Math.hypot(x - p[0], z - p[1]) / w; p = [x, z]; L.push([t, p]); };
    L.push([t, p]); va(mx(p[0], x1, i === 1 ? 0.15 : 0.35), p[1] - 0.80, i === 1 ? 1.0 : 1.45); va(x1, Math.max(p[1] - 0.8 - 0.55 * Math.abs(x1 - p[0]) - (i === 1 ? 2.0 : 0), -10.9)); if (p[1] > Math.max(q.z + 1.4, -11.5)) va(x1, Math.max(q.z + 1.3, -11.6)); for (const w of VIA[i]) va(...w); va(q.x, q.z, v * 0.85); return L; });
  S.rival = (i, t) => { const [x, z] = hz(t, RV[i]); return { x, z, fase: t < SALTA[i] || t > TB.cambio ? 'sentado' : t < SALTA[i] + CAE ? 'salta' : 'agua', llega: RV[i][RV[i].length - 1][0] }; };
  // dónde está ÉL más o menos (para la cámara, los rótulos y las pruebas; el.js afina los pasos): { x, z, yaw, y (altura del suelo que pisa) }
  S.dondeEl = t => { const q = S.cuento(t), L = [[TB.borde - 0.1, E.punta], [TB.baja, E.borde], [TB.agacha - 0.05, E.borde], [TB.agacha + 0.45, E.agacha], [TB.levanta, E.agacha], [TB.lanza - 0.25, E.coge], [TB.corre, E.coge], [TB.despega, E.salta]], v = o => [o.x, o.z, o.yaw];
    if (q !== null && q < TB.despega) { const [x, z, yaw] = kf(q, L.map(([a, o]) => [a, v(o)])); return { x, z, yaw, y: 0.5 }; }
    if (q !== null) { const k = pr(q, TB.despega, TB.agua - TB.despega); return { x: mx(E.salta.x, E.entra.x, k), z: mx(E.salta.z, E.entra.z, k), yaw: E.salta.yaw, y: 0.5 * (1 - k) }; }
    const s = S.tu(t); return { ...s, yaw: 180, y: 0 }; };
  // rumbo de nado (en el agua): hacia dónde va
  S.rumbo = (f, t, d = 0.12) => { const a = f(t - d), b = f(t + d); return Math.hypot(b.x - a.x, b.z - a.z) < 0.02 ? null : Math.atan2(b.x - a.x, b.z - a.z); };
  // ---------------------------------------------------------------- EL HOMBRE y su kayak
  const C = HOMBRE.camino, K1 = TB.vuela4 + 0.35, K2 = TB.duelo + 1.9, HB = [[0, [HOMBRE.ini.x, HOMBRE.ini.z]], [TB.pasa + 0.5, [HOMBRE.ini.x + 0.10, HOMBRE.ini.z - 0.08]], [TB.baja + 0.10, [HOMBRE.pie.x, HOMBRE.pie.z]], [TB.toca + 0.30, [HOMBRE.pie.x - 0.02, HOMBRE.pie.z + 0.01]], [TB.para + 0.10, [HOMBRE.lado.x, HOMBRE.lado.z]], [K1, [HOMBRE.lado.x, HOMBRE.lado.z]], ...C.map((p, i) => [mx(K1, K2, [0.13, 0.30, 0.44, 0.62][i]), p]), [K2, [F.x, F.z]]];
  S.hombre = t => { const q = S.cuento(t); if (t > TB.cambio) { const [x, z] = hz(Math.max(0, q), HB); return { x: x - 0.10 * sm(0, -3, q), z: z + 0.12 * sm(0, -3, q) }; } const [x, z] = hz(t, HB); return { x, z }; };
  S.kayak = t => { const q = t > TB.cambio ? t - T.end : t, [x, z, yaw] = kf(q, [[-3, [KAYAK.ini.x - 0.10, KAYAK.ini.z - 0.04, KAYAK.ini.yaw - 3]], [TB.pasa - 1.0, [KAYAK.ini.x, KAYAK.ini.z, KAYAK.ini.yaw]], [TB.baja, [KAYAK.lado.x, KAYAK.lado.z, KAYAK.lado.yaw]], [TB.boya[0], [KAYAK.fin.x, KAYAK.fin.z, KAYAK.fin.yaw]]]); return { x, z, yaw }; };
  // ---------------------------------------------------------------- EL VELERO: muy lejos al principio, cada vez más cerca; pasa por detrás y se va por la izquierda
  const VB = [[0, [62, -128]], [TB.vuela4, [38, -92]], [TB.agua, [24, -66]], [TB.llega, [10.5, -42]], [TB.comenta, [6.4, -32]], [TB.marca - 0.35, [VELA.x + 1.7, VELA.z - 1.5]], [TB.marca + 0.55, [VELA.x + 0.35, VELA.z - 0.15]], [TB.casa, [VELA.x - 0.75, VELA.z + 0.1]], [TB.casa + 1.3, [VELA.x - 5.6, VELA.z - 0.4]], [T.end, [VELA.x - 19, VELA.z - 4]]];
  S.barco = t => { const [x, z] = hz(t, VB), a = hz(t - 0.2, VB), b = hz(t + 0.2, VB); return { x, z, rumbo: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
  // ---------------------------------------------------------------- EL MÓVIL del arcón. S.app(t) → { a: pantalla de la que se viene, b: la que está o entra, k: 0–1 del deslizamiento, t0: cuándo entró b }
  S.pantallas = [['negro', -1e3], ['inicio', TB.enciende], ['solo', TB.solo], ['duelo', TB.duelo], ['batalla', TB.batalla]];
  S.app = t => { if (t > TB.cambio) return { a: 'negro', b: 'negro', k: 1, t0: -1e3 }; let i = 0; while (i < S.pantallas.length - 1 && t >= S.pantallas[i + 1][1]) i++; const [b, t0] = S.pantallas[i], a = i ? S.pantallas[i - 1][0] : b; return { a, b, k: i ? e3(pr(t, t0, 0.30)) : 1, t0 }; };
  S.jugadores = t => { let n = t >= TB.duelo + 0.12 ? 2 : 1; for (let i = 0; i < 4; i++) if (t >= TB.batalla + 0.16 + i * 0.11) n++; return n; };      // cuántos hay ya en la partida: 1, 2 … 6
  // ---------------------------------------------------------------- lo que se mueve solo (ropa, hojas, banderas): n vaivenes ENTEROS en todo el vídeo
  const Wn = n => 2 * Math.PI * n / T.end; S.brisa = (t, f = 0) => 0.6 * Math.sin(t * Wn(9) + f) + 0.4 * Math.sin(t * Wn(17) + 1.7 * f + 1);      // −1 a 1
  S.ciclo = (t, seg) => t * Math.max(1, Math.round(T.end / seg)) / T.end;                          // vueltas de algo que se repite cada ≈ seg segundos (enteras en todo el vídeo)
  return S;
}
