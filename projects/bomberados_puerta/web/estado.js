// EL TIEMPO de «¡Pone TIRAR!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas; sfx_track.py lee de aquí los mismos instantes.
// TODO es función pura de t. Nunca se escriben segundos a mano.   const S = makeEstado(T);  S.TB.tira, S.hoja(t), S.fuego(t), S.cuento(t)…
import { cl, mx, sm, ELLA, VECINO, MANGUERA, TOTEMS, filaV } from './sitios.js';
export { cl, mx, sm };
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
  const TIRA = T.tira + 0.02, MARCA = T.marca;
  const TB = {
    // 1 · LA PORTADA: hay fuego dentro, el vecino golpea el cristal… y ellos empujan una puerta que pone TIRAR
    fuego: T.fuego, empujan: T.empujan, pone: T.pone, tirar: T.tirar,
    // 2 · el dron sube: la cola entera, todos empujando igual
    sube2: T.miles - 0.25, plaza: T.su - 0.05, todos: T.todos, mismo: T.mismo - 0.05,
    // 3 · ELLA deja de empujar (se endereza), lee la placa, coge el tirador… y TIRA
    baja3: T.mismo + 0.15, para: T.una3 + 0.05, lee: T.deja + 0.05, coge: Math.max(T.empujar + 0.05, TIRA - 0.62), tira: TIRA, abierta: TIRA + 0.62, sale: TIRA + 0.20,
    // 4 · el agua entra, el fuego se va en blanco; ella nos mira; se encienden los tótems y la cola se deshace
    avanza: TIRA + 0.92, agua: TIRA + 1.66, mira4: T.no4 - 0.10, fuerza: T.fuerza - 0.05, otra: T.otra - 0.05, enciende: T.otra, corre: T.forma + 0.05,
    // 5 · solo · uno contra uno · contra cinco, en directo
    solo: T.solo - 0.12, duelo: T.reta - 0.05, otro: T.otro, batalla: T.compite - 0.05, cinco: T.cinco, directo: T.en5,
    // 6 · el tótem de ella, entero: falla, aprende y sube
    prueba: T.te6 - 0.10, toca1: T.descubres - 0.05, mal: T.errores - 0.04, buena: T.errores + 0.39, toca: [T.mejoras - 0.09, T.cada - 0.14, T.dia - 0.15], dia: T.dia,
    // 7 · el vecino y la puerta de la farmacia, que también pone TIRAR
    sale7: T.cuantas - 0.55, sube7: T.directo + 0.9, empuja7: T.tirar7, golpe: T.empujado, mira7: T.tu7 - 0.10, comenta: T.comenta - 0.04,
    // 8 y 9 · la lona
    marca: MARCA, lema: T.que8, precio: T.por8 - 0.02, mes: T.por8 + 0.38, cambio: T.que8 + 0.35, ano: T.ano - 0.04, juega: T.tu9 - 0.05,
    // 10 · y a casa, DESPUÉS de «¡Mándaselo!»
    casa: Math.min(T.mandaselo + 0.92, T.end - 3.30), manda: T.mandaselo - 0.04,
  };
  const S = { T, TB };
  // EL CUENTO del principio: segundos seguidos a través del bucle, o null cuando ya no toca (de que ella tira a «cambio»)
  S.cuento = t => (t > TB.cambio ? t - T.end : t);
  S.antes = t => t < TB.tira || t > TB.cambio;                        // ¿sigue la puerta cerrada y la gente empujando?
  // ---------------------------------------------------------------- LA PUERTA: cuánto está abierta la hoja derecha (radianes). Cerrada, tiembla con los empujones
  const AB = 1.62; S.AB = AB;
  S.hoja = t => (S.antes(t) ? 0 : AB * (t < TB.abierta ? Math.pow(sm(TB.tira - 0.25, TB.abierta + 0.10, t), 1.0) : 1) - 0.05 * Math.sin(cl((t - TB.abierta) / 0.5) * Math.PI) * (t > TB.abierta ? 1 : 0));
  S.tiembla = t => { const c = S.cuento(t); return S.antes(t) ? Math.pow(0.5 + 0.5 * Math.sin(c * Math.PI * 2 * 1.35), 2) : 0; };
  // ---------------------------------------------------------------- EL FUEGO: k (0–1) y v (vapor)
  S.fuego = t => (t > TB.cambio ? 1 : 1 - sm(TB.agua + 0.15, TB.agua + 1.9, t));
  S.vapor = t => (t > TB.cambio ? 0 : sm(TB.agua + 0.10, TB.agua + 1.3, t) * (1 - sm(TB.prueba + 1.0, TB.prueba + 3.5, t)));
  S.quemado = t => (t > TB.cambio ? 0.6 : 0.6);
  S.agua = t => sm(TB.agua, TB.agua + 0.15, t) * (1 - sm(TB.agua + 2.6, TB.agua + 2.8, t));
  // ---------------------------------------------------------------- ELLA corre de la puerta a su tótem: claves [t, x, z] con arranque y frenada (las usan su módulo y los que la esquivan)
  TB.llega = Math.min(TB.directo + 0.10, TB.corre + 4.6);
  S.rutaElla = (() => { const p = ELLA.ruta, D = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) * (i === 0 ? 1.5 : i === p.length - 2 ? 1.45 : 1)), L = D.reduce((a, b) => a + b, 0); let s = 0; return p.map((q, i) => { if (i) s += D[i - 1]; return [mx(TB.corre, TB.llega, s / L), q[0], q[1]]; }); })();
  S.ellaEn = t => { const K = S.rutaElla; if (t <= K[0][0]) return [K[0][1], K[0][2]]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const k = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [mx(K[i - 1][1], K[i][1], k), mx(K[i - 1][2], K[i][2], k)]; } const u = K[K.length - 1]; return [u[1], u[2]]; };
  // el vecino, al salir: lo mismo
  TB.respira = TB.sale + 3.35;
  const reparte = (p, t0, t1, a, b) => { const D = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) * (i === 0 ? a : i === p.length - 2 ? b : 1)), L = D.reduce((x, y) => x + y, 0); let s = 0; return p.map((q, i) => { if (i) s += D[i - 1]; return [mx(t0, t1, s / L), q[0], q[1]]; }); }, enRuta = (K, t) => { if (t <= K[0][0]) return [K[0][1], K[0][2]]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const k = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [mx(K[i - 1][1], K[i][1], k), mx(K[i - 1][2], K[i][2], k)]; } const u = K[K.length - 1]; return [u[1], u[2]]; };
  S.rutaVecino = reparte(VECINO.sale, TB.sale, TB.respira, 1.25, 1.6); S.vecinoEn = t => enRuta(S.rutaVecino, t); S.rutaFarmacia = reparte(VECINO.llega, TB.sale7 - 0.35, TB.empuja7 - 0.16, 1.0, 1.5);
  // los de la manguera (i = 0, 1): { x, z, yaw, k: 0 agachado … 1 en la puerta, s: metros corridos }
  S.mangueraEn = (i, t) => { const q = MANGUERA[i], t0 = TB.avanza + 0.16 * i, k = t > TB.cambio ? 0 : sm(t0, t0 + 0.72, t), L = Math.hypot(q.entra[0] - q.espera[0], q.entra[1] - q.espera[1]); return { x: mx(q.espera[0], q.entra[0], k), z: mx(q.espera[1], q.entra[1], k), yaw: mx(q.espera[2], q.entra[2], sm(0.3, 1, k)) * Math.PI / 180, k, s: L * k, t0 }; };
  // ---------------------------------------------------------------- LOS TÓTEMS: encendidos desde «otra forma» hasta el cambio
  // lo que toca ELLA en su pantalla: [t, u, v] (u, v: 0–1 desde arriba a la izquierda). Falla la 2.ª (Clase B), y luego acierta la 1.ª, la 2.ª y la 4.ª: la que había fallado
  S.TOQUES = [[TB.toca1, 0.80, filaV(1)], [TB.toca[0], 0.80, filaV(0)], [TB.toca[1], 0.80, filaV(1)], [TB.toca[2], 0.80, filaV(3)]];
  S.jugadores = t => 1 + [0, 1, 2, 3, 4, 5].reduce((n, i) => n + (t > TB.batalla + 0.05 + 0.12 * i ? 1 : 0), 0);
  // ---------------------------------------------------------------- LA LONA cae por renglones: la marca · para qué es · el precio · «tu oposición también se juega». S.lona(t) 0 → 1: cuánta tela hay fuera; PARA: cuándo para cada vez
  TB.cae = [T.marca + 0.16, T.que8 + 0.06, T.por8 - 0.30, T.tu9 - 0.22]; TB.paraL = [TB.cae[0] + 0.50, TB.cae[1] + 0.40, TB.cae[2] + 0.50, TB.cae[3] + 0.26]; const TR = [0, 0.274, 0.486, 0.902, 1];
  S.lona = t => { if (t < TB.cae[0]) return 0; let i = 3; while (i > 0 && t < TB.cae[i]) i--; const k = cl((t - TB.cae[i]) / (TB.paraL[i] - TB.cae[i])); return mx(TR[i], TR[i + 1], k < 0.72 ? 0.80 * Math.pow(k / 0.72, 1.7) : 1 - 0.20 * Math.pow((1 - k) / 0.28, 2)); };
  // las ventanas de arriba arden como el portal… menos mientras está puesta la lona: vuelven a arder cuando ya no se ven
  S.ventanas = t => (t < TB.cambio ? S.fuego(t) : sm(T.end - 0.42, T.end - 0.10, t));
  // suben del suelo (antes, en el suelo solo hay una trampilla de acero): cada grupo, cuando el dron llega a él; el de ella, al llegar ella. S.arriba(i, t): 0 escondido … 1 arriba
  S.SUBE = TOTEMS.map((q, i) => (q.n === 'solo' ? [TB.corre + 0.40, 0.74] : q.n === 'duelo' ? [TB.duelo - 0.38 + 0.12 * (i - 1), 0.60] : q.n === 'batalla' ? [TB.batalla - 0.16 + 0.07 * (i - 3), 0.60] : [TB.llega + 0.04, 0.60]));
  S.arriba = (i, t) => (t > TB.cambio ? 0 : sm(0, 1, Math.pow(cl((t - S.SUBE[i][0]) / S.SUBE[i][1]), 0.85)));
  S.enciende = (t, d = 0) => (t > TB.cambio ? 0 : sm(TB.enciende + d, TB.enciende + d + 0.25, t));
  return S;
}
