// EL TIEMPO de «¡Ya ha explotado!»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena. Lo usan la escena, los módulos y sus pruebas;
// sfx_track.py repite los mismos instantes. TODO es función pura de t. Nunca se escriben segundos a mano (menos los de la física: 2.040 m a 340, 5.000 y 4.800 m/s).
//   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.bum, S.edad(t), S.frente(t), S.pulso(t), S.vacio(t)…
import { D } from './sitios.js';
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const bk = (x, c = 1.70158) => { x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// claves [[t, valor (número o lista)], …]: kf, con arranque y frenada en cada una; hz, sin parar (Hermite)
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, u] = K[i - 1], [b, v] = K[i], k = sm(a, b, t); return Array.isArray(u) ? u.map((x, j) => mx(x, v[j], k)) : mx(u, v, k); } return K[K.length - 1][1]; };
export const hz = (t, K) => { const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice(); let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u, s = (j, c) => { const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (K[b][1][c] - K[a][1][c]) / (K[b][0] - K[a][0]); };
  return K[i][1].map((_, c) => K[i][1][c] * (2 * u3 - 3 * u2 + 1) + h * (u3 - 2 * u2 + u) * s(i, c) + K[i + 1][1][c] * (-2 * u3 + 3 * u2) + h * (u3 - u2) * s(i + 1, c)); };

const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export function tiemposDe(L, Q) {                                  // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + 1,2
  const T = {}; for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = Math.floor((L[L.length - 1].end + 1.2) * 60) / 60; T.L = L; return T;
}
export const leeTiempos = async () => tiemposDe(await (await fetch('../tiempos.json')).json(), await (await fetch('../video.json')).json());

export const VA = 340, VS = 5000, VG = 4800, E0 = 0.2;             // aire · acero · vidrio (m/s) · la edad de la explosión en el primer fotograma (ya nacida y grande)
export function makeEstado(T) {
  const TB = {
    bum: D / VA,                                                   // 1–2 · 6,000 s: el sonido llega por el aire. En el fotograma 0 acaba de reventar
    noto1: D / VS,                                                 //       0,408 s: la tubería le tiembla en la mano (el secreto que se ve al volver a verlo)
    sube: D / VA + 0.30,                                           // 3 · el dron sale disparado hacia arriba
    barre: T.n340 - 0.12, barre2: T.metros + 0.05,                 //     una onda de luz vuelve a salir del depósito y va dejando las seis marcas, una cada 340 m
    reb1: T.segundo + 0.10, fin1: T.pero + 0.02,                   //     el tiempo se rebobina: hongo, polvo y marcas vuelven al depósito
    flash2: T.mano - 0.20, noto2: T.mano - 0.20 + D / VS,          // 4 · vuelve a reventar, en silencio, a tiempo real · y la mano lo nota
    reb2: T.la5 - 0.22, fin2: T.la5 + 0.16,                        //     rebobina
    flash3: T.tuberia + 0.30, llega3: T.n5000 + 0.16,              // 5 · tercera vez, a cámara lenta: el pulso naranja corre por el acero · llega a la mano
    reb3: T.si6 - 0.12, fin3: T.si6 + 0.16,                        //     rebobina
    vidrio: T.fuera - 0.02, vidrio2: T.vidrio + 0.10,              // 6 · la tubería se vuelve de vidrio, de la mano hacia allá
    flash4: T.vidrio + 0.06, llega4: T.n4800 + 0.50,               //     cuarta vez, a cámara lenta: el pulso verde corre por el vidrio · llega un pelo más tarde
    cae: T.vacio - 0.34, vacio: T.vacio + 0.12,                    // 7 · el mundo se cae bajo sus pies · ya no queda nada: vacío
    flashV: T.no7 - 0.16,                                          //     el depósito revienta en el vacío: un fogonazo redondo y mudo
    vuelve: T.del8 - 0.36, golpe: T.del8 - 0.04,                   //     el mundo vuelve de golpe
    flash5: T.fogonazo + 0.02, bum5: T.bum8 + 0.02,                // 8 · quinta vez, a toda prisa: seis segundos en medio
    opciones: T.segundos8 + 0.22,                                  //     salen las tres respuestas
    marca: T.marca - 0.10, precio: T.adiccion + 0.42, mes: T.adiccion + 0.62,   // 9 · las letras gigantes salen de la tierra
    movil: T.marca + 0.46,                                         //     mientras no salen en cuadro, los tres cambian de sitio: de pie, de cara al dron, enganchados al móvil, con las letras reventando a su espalda (S.movil)
    acierto: T.estudiar + 0.60, envia: T.mandaselo - 0.02,         //     ella acierta una (sube el puño sin dejar de mirar) · él le da a «enviar» y el avión sale de su móvil
    casa: T.mandaselo + 0.42, fin5: T.mandaselo + 1.26,            // 10 · letras abajo, el hongo se rebobina y el dron vuelve a donde empezó
  };
  const S = { T, TB }, W = n => 2 * Math.PI * n / T.end;           // n vaivenes enteros en todo el vídeo: el final enlaza con el principio
  // el reloj de lo que se mueve solo (brisa, nubes, pájaros, notas): salta hacia atrás cuando el mundo no se ve (el vacío); así el último fotograma es el primero
  S.salto = TB.flashV; S.reloj = t => (t > S.salto ? t - T.end : t);

  // ---------------------------------------------------------------- LA EXPLOSIÓN. S.edad(t): segundos desde el fogonazo; NEGATIVA = depósito entero, no ha pasado nada. Va hacia delante, hacia atrás y a cámara lenta
  // tramos [t0, t1, edad en t0, edad en t1, rebobina]; entre tramo y tramo, el depósito está entero
  const NO = -1, TR = [[0, TB.reb1, E0, TB.reb1 + E0], [TB.reb1, TB.fin1, TB.reb1 + E0, -0.02, 1], [TB.flash2, TB.reb2, 0, TB.reb2 - TB.flash2], [TB.reb2, TB.fin2, TB.reb2 - TB.flash2, -0.02, 1],
    [TB.flash3, TB.llega3, 0, D / VS], [TB.llega3, TB.reb3, D / VS, D / VS * (TB.reb3 - TB.flash3) / (TB.llega3 - TB.flash3)], [TB.reb3, TB.fin3, D / VS * (TB.reb3 - TB.flash3) / (TB.llega3 - TB.flash3), -0.02, 1],
    [TB.flash4, TB.llega4, 0, D / VG], [TB.llega4, TB.vacio, D / VG, D / VG * (TB.vacio - TB.flash4) / (TB.llega4 - TB.flash4)],
    [TB.flash5, TB.bum5, 0, TB.bum], [TB.bum5, TB.casa, TB.bum, 13.9], [TB.casa, TB.fin5, 13.9, -0.02, 1], [T.end - E0, T.end + 1, 0, E0 + 1]];
  S.edad = t => { for (const [a, b, u, v, r] of TR) if (t >= a && t < b) { const k = (t - a) / (b - a); return mx(u, v, r ? k * k * (3 - 2 * k) : k); } return NO; };
  S.vuelta = t => (t < TB.fin1 ? 1 : t < TB.fin2 ? 2 : t < TB.fin3 ? 3 : t < TB.vacio ? 4 : t < T.end - E0 ? 5 : 1);                                   // cuál de las veces es
  S.rebobina = t => { for (const [a, b, , , r] of TR) if (r && t >= a && t < b) return Math.sin(Math.PI * (t - a) / (b - a)); return 0; };             // 0–1: el tiempo va hacia atrás (para el rótulo «◀◀», el polvo que se recoge…)
  // EL CUENTO de la gente (la compañera, el conductor): cuántos segundos «lleva pasado» para ellos. En la primera vuelta, t; al rebobinar, hacia atrás; en cada vuelta vuelve a empezar (a cámara lenta, lento).
  // Así ella está en el borde, ve el fogonazo y reacciona igual cada vez que se repite. En la quinta (la pregunta) no sale de aquí: va con T y TB
  S.cuento = t => { const e = S.edad(t); return e < 0 ? 0 : Math.max(0, e - (S.vuelta(t) === 1 ? E0 : 0)); };
  // el SONIDO por el aire: radio del frente (m) con centro en el depósito; 2.040 = le llega. En la primera vuelta la edad lleva 0,2 s de ventaja y el sonido no
  S.frente = t => Math.max(0, VA * (S.edad(t) - (S.vuelta(t) === 1 ? E0 : 0)));
  S.frenteA = t => (S.frente(t) > 1 ? 1 : 0) * (1 - sm(D + 40, D + 420, S.frente(t)));                                                                   // cuánto se ve (se apaga después de pasarle por encima)
  // cuánto mide la bola a cada edad (m): lo que hace el libro de fotogramas de bola.js (para encuadrar, rótulos y pruebas)
  S.bola = { ancho: e => kf(e, [[0, 0], [0.05, 70], [0.2, 180], [1, 300], [3, 420], [6, 430], [10, 440], [14, 460]]), alto: e => kf(e, [[0, 0], [0.05, 60], [0.2, 120], [1, 210], [3, 330], [6, 480], [10, 560], [14, 680]]) };
  // la luz del fuego sobre el campo y las cosas (0–1)
  S.luz = t => { const e = S.edad(t); return e <= 0 ? 0 : sm(0, 0.07, e) * (0.55 + 0.45 * sm(0.1, 1.2, e)) * (1 - sm(3.5, 10.5, e)); };
  // ---------------------------------------------------------------- las seis marcas del suelo (frase 3)
  S.barrido = t => (t < TB.barre || t > TB.fin1 ? -1 : 6 * pr(t, TB.barre, TB.barre2 - TB.barre) * (1 - sm(TB.reb1, TB.fin1, t)) + 0.0);                  // −1 nada; si no, por qué anillo va la onda de luz (0 el depósito … 6 el bombero)
  S.marcas = t => Math.max(0, S.barrido(t));                                                                                                                // cuántas marcas hay ya (con decimales)
  // ---------------------------------------------------------------- la tubería: el temblor en la mano, el pulso y el vidrio
  const LL = [TB.noto1, TB.noto2, TB.llega3, TB.llega4], FU = [0.55, 1, 1, 1];
  S.temblor = t => { let v = 0; LL.forEach((q, i) => { if (t > q && t < q + 2.5) v += FU[i] * Math.exp(-(t - q) / (i === 1 ? 0.5 : 0.28)) * Math.min(1, (t - q) / 0.03); }); return Math.min(1, v); };     // 0–1: cuánto vibra
  S.vibra = t => S.temblor(t) * (0.7 * Math.sin(t * 2 * Math.PI * 15.3) + 0.3 * Math.sin(t * 2 * Math.PI * 23.7 + 1));                                      // −1 a 1: la vibración (multiplicar por ≈ 6 mm)
  // S.pulso(t): null, o { p: 0 en el depósito … 1 en la mano, m: 'acero' | 'vidrio', a: 0–1 }
  S.pulso = t => { const q = (a, b, m) => ({ p: cl((t - a) / (b - a)), m, a: sm(a - 0.02, a + 0.06, t) * (1 - sm(b + 0.02, b + 0.22, t)) }); return t > TB.flash3 - 0.02 && t < TB.llega3 + 0.25 ? q(TB.flash3, TB.llega3, 'acero') : t > TB.flash4 - 0.02 && t < TB.llega4 + 0.25 ? q(TB.flash4, TB.llega4, 'vidrio') : null; };
  S.vidrio = t => (t < TB.vacio + 0.4 ? sm(TB.vidrio, TB.vidrio2, t) : 0);                                                                                  // 0 toda de acero … 1 toda de vidrio (el cambio corre de la mano hacia la planta); vuelve a ser acero sin que se vea
  // ---------------------------------------------------------------- el vacío
  S.vacio = t => sm(TB.cae + 0.06, TB.vacio, t) * (1 - sm(TB.vuelve, TB.golpe, t));                                                                         // 0 en la Tierra … 1 en el vacío (cielo negro)
  S.mundo = t => (t < TB.cae || t > TB.golpe ? 0 : t < (TB.cae + TB.vuelve) / 2 ? -1500 * (t - TB.cae) * (t - TB.cae) : -2600 * (TB.golpe - t) * (TB.golpe - t));   // metros que ha caído el mundo (el grupo MUNDO entero)
  S.hayMundo = t => S.mundo(t) > -520;                                                                                                                      // más abajo ya no se pinta
  S.edadV = t => (t < TB.flashV || t > TB.vuelve + 0.2 ? -1 : t - TB.flashV);                                                                               // el fogonazo redondo y mudo
  // ---------------------------------------------------------------- él
  // SILBA una tonadilla nuestra. S.notas: [t, dura, nota MIDI]; las del final (32,4 s…) empalman con las del principio (el vídeo enlaza sin que se corte la melodía) y el ¡bum! le corta la última.
  // La usan los labios y la cabeza del bombero, las ♪ de los rótulos y sfx_track.py (que la lee de aquí con node)
  const CO = 0.21, MEL = [[-9, 1, 86], [-8, 2, 91], [-6, 1, 95], [-5, 1, 93], [-4, 2, 91], [-2, 1, 88], [-1, 1, 86], [0, 2, 91], [2, 1, 91], [3, 1, 93], [4, 3, 95], [8, 2, 96], [10, 1, 95], [11, 1, 93], [12, 1, 91], [13, 1, 93], [14, 1, 95], [15, 1, 91], [16, 3, 93], [20, 1, 86], [21, 1, 88], [22, 1, 90], [23, 1, 93], [24, 2, 91], [26, 1, 95], [27, 6, 98]];
  S.notas = [...MEL.map(([q, d, n]) => [q * CO, d * CO * 0.92, n]).filter(q => q[0] >= 0).map(([a, d, n]) => [a, Math.min(d, TB.bum - a), n]), ...[[0, 1, 86], [1, 1, 91], [2, 1, 95]].map(([q, d, n]) => [TB.fin1 - 0.04 + q * CO * 0.98, d * CO * 0.9, n]), ...MEL.filter(q => q[0] < 0).map(([q, d, n]) => [T.end + q * CO, d * CO * 0.92, n])];
  S.silba = t => { let v = 0; for (const [a, d] of S.notas) v = Math.max(v, sm(a - 0.09, a, t) * (1 - sm(a + d, a + d + 0.10, t))); return v; };              // 1 mientras suena una nota (morritos y soplido)
  S.nota = t => { for (const [a, d, n] of S.notas) if (t >= a - 0.01 && t < a + d + 0.02) return n; return 0; };                                              // qué nota suena (0, ninguna)
  S.susto = t => { const g = (a, b) => (t < a || t > b ? 0 : sm(a, a + 0.10, t) * (1 - sm(b - 0.3, b, t))); return Math.max(g(TB.bum, TB.fin1), g(TB.bum5, TB.casa + 0.5)); };   // 1 desde que le llega el ¡bum! hasta que se rebobina
  S.golpes = [TB.bum, TB.bum5];                                                                                                                            // cuándo le pega el sonido por el aire (respingo, polvo, cámara)
  S.pega = t => { let v = 0; S.golpes.forEach((q, i) => { if (t >= q) v += (i ? 0.55 : 1) * Math.exp(-(t - q) / 0.22); }); return v; };                     // el golpe y cómo se apaga
  S.flota = t => (t < TB.cae ? 0 : t > TB.golpe ? 0 : sm(TB.cae, TB.cae + 1.0, t) * (1 - sm(TB.vuelve - 0.1, TB.golpe, t)));                                  // flotando
  // ---------------------------------------------------------------- las letras de la oferta: cada una 0 (bajo tierra) … 1 (de pie, con un rebote corto)
  const sale = (t, t0, d = 0.62) => bk(pr(t, t0, d), 1.1) * (1 - sm(TB.casa, TB.casa + 0.6, t));
  S.letras = t => ({ marca: sale(t, TB.marca), lema: sale(t, T.que9 - 0.05, 0.5), precio: sale(t, TB.precio, 0.5), mes: sale(t, TB.mes, 0.42) });
  // EL MÓVIL (frase 9: «que estudiar sea tu mayor adicción»): 1 mientras los tres están delante de las letras sin levantar la vista de la pantalla; al rebobinar (TB.casa) vuelven a su sitio del principio
  S.movil = t => (t >= TB.movil && t < TB.casa ? 1 : 0);
  // el suelo retumba cuando sale cada renglón (0–1, se apaga); y el vaivén (−1 a 1): se tambalean con él, pero siguen mirando la pantalla
  S.retumba = t => { let v = 0; [[TB.marca, 1], [TB.precio, 1], [TB.mes, 0.6]].forEach(([q, f]) => { if (t > q) v = Math.max(v, f * sm(q, q + 0.10, t) * Math.exp(-Math.max(0, t - q - 0.35) / 0.30)); }); return v; };
  // ---------------------------------------------------------------- el cronómetro (s): 0 → 6 en la frase 1–2; otra vez en «del fogonazo al ¡bum!»
  S.crono = t => (t < TB.sube + 0.9 ? { v: Math.min(6, t), a: 1 - sm(TB.sube + 0.5, TB.sube + 0.9, t) } : t > TB.flash5 - 0.25 && t < T.marca ? { v: Math.min(6, 6 * pr(t, TB.flash5, TB.bum5 - TB.flash5)), a: sm(TB.flash5 - 0.25, TB.flash5 - 0.05, t) * (1 - sm(T.marca - 0.25, T.marca, t)) } : { v: 0, a: 0 });
  S.brisa = (t, f = 0) => 0.6 * Math.sin(S.reloj(t) * W(9) + f) + 0.4 * Math.sin(S.reloj(t) * W(17) + 1.7 * f + 1);                                         // −1 a 1
  return S;
}
