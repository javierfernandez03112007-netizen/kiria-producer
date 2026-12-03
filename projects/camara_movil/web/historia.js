// «Cámara del móvil»: LA HISTORIA, con los tiempos de la voz de Javi (tiempos.json). Casi todo en primera persona: tú sujetas el móvil en
// la calle al atardecer, la pantalla enseña lo que ve la cámara y, por encima del móvil, van saliendo las fotos que hace (de verdad: son lo
// que veía la lente en cada instante). La imagen cambia en la palabra que la nombra (como @speedy_devv). Cortes solo por fundido a negro
// corto entre frases (al sensor y de vuelta). Nada de desenfoque ni brillos.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const sm = (t, a, b) => ss(seg(t, a, b));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const lerpA = (A, B, k) => A.map((a, i) => lerp(a, B[i], k));

export let T = {};      // palabra → segundo en que empieza (− 0,03 s)
export function buildTiempos(lines) {
  const W = lines.flatMap((l, li) => l.words.map(w => ({ ...w, li: li + 1 })));
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const at = (li, w, n = 1) => { let c = 0; for (const x of W) if (x.li === li && norm(x.w) === norm(w) && ++c === n) return x.start - 0.03; console.error('ERROR sin palabra ' + li + ' ' + w); return 0; };
  T = { foto: at(1, 'foto'), antes: at(1, 'antes'), pulses: at(1, 'pulses'), boton: at(1, 'botón'), cual: at(2, 'cuál'), final: at(2, 'final'),
    sensor: at(3, 'sensor'), una3: at(3, 'una'), una: at(3, 'uña'), n12: at(3, '12'), camara: at(3, 'cámara'), profesional: at(3, 'profesional'),
    con4: at(4, 'Con'), poca: at(4, 'poca'), sola: at(4, 'sola'), grano: at(4, 'grano'), movida4: at(4, 'movida'),
    mientras: at(5, 'mientras'), apuntas: at(5, 'apuntas'), fotos5: at(5, 'fotos'), parar: at(5, 'parar'), tirando: at(5, 'tirando'),
    pulsar: at(6, 'pulsar'), ultimas: at(6, 'últimas'), iphone: at(6, 'iPhone'), n8: at(6, '8'), larga6: at(6, 'larga'), despues: at(6, 'después'),
    cortas: at(7, 'cortas'), nitidas: at(7, 'nítidas'), oscuras: at(7, 'oscuras'), larga7: at(7, 'larga'), clara: at(7, 'clara'), movida7: at(7, 'movida'),
    coloca: at(8, 'coloca'), encima: at(8, 'encima'), pulso: at(8, 'pulso'), movido: at(8, 'movido'), compara: at(8, 'compara'), pixel: at(8, 'píxel'),
    n24: at(8, '24'), millones: at(8, 'millones'), segundo: at(8, 'segundo'),
    guardas: at(9, 'guardas'), ninguna: at(9, 'Ninguna'), n9: at(9, '9'), foto9: at(9, 'foto'), nueva: at(9, 'nueva'), mejor: at(9, 'mejor'),
    manda: at(10, 'Mándaselo'), end: lines[lines.length - 1].end + 1.2 };
  T.d1 = (lines[1].end + lines[2].start) / 2 + 0.06;     // fundido al sensor (entre la frase 2 y la 3)
  T.d2 = (lines[2].end + lines[3].start) / 2;            // y de vuelta a la calle (entre la 3 y la 4)
}

// ---- la vuelta al móvil hasta la lente (posiciones y puntos a los que mira, en el marco del móvil)
// (la isla va arriba a la izquierda vista por detrás: x > 0 en el marco del móvil; la lente principal es la de arriba)
const LENTE = V(0.0244, 0.0617, -0.0067);
// (rodea por el lado de la fachada, x < 0: así detrás del móvil se ve la calle con el sol y no la persiana de la tienda)
const ORB = new THREE.CatmullRomCurve3([V(0.016, 0.095, 0.34), V(-0.3, 0.085, 0.1), V(-0.1, 0.075, -0.22), V(0.0244, 0.0617, -0.02)]);
const ORBL = new THREE.CatmullRomCurve3([V(0, 0.06, 0), V(0, 0.04, 0), V(0.0, 0.06, -0.004), LENTE.clone()]);
// ---- dónde va cada tarjeta (en el marco del móvil: x a la derecha, y arriba, z hacia ti)
const queue = j => V(0.006 * Math.sin(j * 2.1), 0.128 + 0.02 * j, -0.03 - 0.05 * j);          // la cola de la ráfaga: de la más nueva (j = 0) hacia el fondo
const grid = (i, cols, cx, cy, h, z = -0.02) => { const c = i % cols, r = Math.floor(i / cols), w = h * 0.75; return V(cx + (c - (cols - 1) / 2) * (w + 0.006), cy - r * (h + 0.006), z); };
const OUT = V(0, 0.07, -0.004);                    // la boca: el borde de arriba del móvil (por donde «salen»)

// la k-ésima foto de la ráfaga sale en este segundo (k = 0…23): unas pocas antes de pulsar, luego sin parar mientras apuntas
function salida(k) { const A = [-0.12, 0.5, T.foto, T.antes, T.pulses, T.boton];   // la primera ya va saliendo en el fotograma 0 (el gancho)
  if (k < A.length) return A[k];
  return T.fotos5 + (k - A.length) * 0.26; }
// «edad» de la foto k en la cola: cuántas más nuevas han salido ya, contando a medias la que está saliendo (así la cola se corre poco a poco
// al salir cada foto nueva; antes contaba enteras y la cola daba un salto en cada foto). ok(q) dice cuáles cuentan.
function edad(k, n, t, ok = () => true) { let c = 0; for (let q = k + 1; q < n; q++) if (ok(q)) c += eo(seg(t, salida(q), salida(q) + 0.28)); return c; }

// ---- el estado en el segundo t
export function historiaAt(S, t) {
  const st = { cards: [], pov: null, cam: null, press: 0, labels: [], fill: 0, sensor: null, thumbT: -1, hud: null, zoom: null };
  // fundidos a negro (corte al sensor y vuelta)
  st.fill = Math.max(cl(1 - Math.abs(t - T.d1) / 0.16) * 1.15, cl(1 - Math.abs(t - T.d2) / 0.16) * 1.15); st.fill = Math.min(1, st.fill);
  const enSensor = t >= T.d1 && t < T.d2;
  if (enSensor) { st.sensor = { show: 1, t: t - T.d1 }; return st; }

  // ---- la cámara en primera persona (pov: [delante, arriba, lado, mira delante, mira arriba, fov])
  // (en el marco del móvil: detrás de la pantalla, algo por encima; el móvil abajo y las fotos arriba)
  const P0 = [0.012, 0.1, 0.33, 0, 0.065, 0, 52], PC = [0.01, 0.12, 0.3, 0, 0.12, 0, 50], PS = [0.016, 0.095, 0.34, 0, 0.06, 0, 52];
  let pov = P0;
  if (t < T.d1) { pov = lerpA(P0, PS, sm(t, T.cual, T.final));            // B1–B2: deriva lenta hacia abajo
    // «…al final te lo digo»: la cámara rodea el móvil hasta su cara de atrás y entra en la lente principal (oscuridad → corte al sensor)
    const t0 = T.final - 0.1; if (t > t0) { const u = ss(seg(t, t0, T.d1)), K = ORB.getPoint(u), Lk = ORBL.getPoint(u); pov = [K.x, K.y, K.z, Lk.x, Lk.y, Lk.z, lerp(52, 40, u)]; } }
  else if (t < T.cortas - 0.3) pov = P0;
  else if (t < T.coloca) pov = lerpA(P0, PC, sm(t, T.cortas - 0.3, T.cortas + 0.4));     // B7: más cerca de las dos fotos
  else pov = lerpA(PC, P0, sm(t, T.coloca, T.coloca + 0.8));
  st.pov = pov;

  // ---- el botón: el pulgar baja en «pulsar»
  st.press = sm(t, T.pulsar - 0.12, T.pulsar + 0.02) * (1 - sm(t, T.pulsar + 0.25, T.pulsar + 0.45));

  // ---- las fotos
  const fin = T.pulsar;                                        // al pulsar se para la ráfaga
  const nOut = k => salida(k) <= t && salida(k) < fin + 0.01;
  const ult = (() => { let n = 0; for (let k = 0; k < 24; k++) if (salida(k) < fin) n = k + 1; return n; })();   // cuántas había al pulsar
  if (t < T.d1) {
    // B1: salen las primeras, a la cola, sin haber pulsado. B2: se ponen en dos filas y una marca amarilla las recorre («¿cuál?»)
    const g = sm(t, T.cual - 0.1, T.cual + 0.45), n = 6;
    for (let k = 0; k < n; k++) { const t0 = salida(k); if (t < t0) continue; const e = eo(seg(t, t0, t0 + 0.28)), j = 0;
      const age = edad(k, n, t);
      const pq = OUT.clone().lerp(queue(age), e), pg = grid(k, 3, 0, 0.17, 0.048);
      const sel = Math.floor(seg(t, T.cual + 0.3, T.final - 0.1) * 6.999);
      st.cards.push({ k, rel: pq.lerp(pg, g), h: lerp(0.045, 0.062, e), borde: (t > T.cual + 0.3 && t < T.final && sel === k) ? 1 : 0, op: 1 - sm(t, T.final - 0.1, T.final + 0.35) }); }   // (se van al empezar la vuelta al móvil)
  } else if (t < T.mientras) {
    // B4: una sola foto: oscura y con grano (corta) y, al lado, movida (larga)
    const a = sm(t, T.con4 - 0.1, T.sola), b = sm(t, T.movida4 - 0.1, T.movida4 + 0.2), fo = 1 - sm(t, T.mientras - 0.3, T.mientras);
    st.cards.push({ k: 3, rel: V(lerp(0, -0.04, b), 0.17, -0.02), h: 0.085, gain: lerp(1, 0.42, sm(t, T.poca, T.poca + 0.5)), grano: 0.32 * sm(t, T.grano - 0.05, T.grano + 0.25), op: a * fo });
    st.cards.push({ k: 24, rel: V(0.04, 0.17, -0.02), h: 0.085, gain: 0.55, op: b * fo });
  } else if (t < T.cortas - 0.3) {
    // B5–B6: la ráfaga sin parar (las viejas se van tirando) y, al pulsar, se quedan las 8 últimas en dos filas de 4 y sale la larga
    for (let k = 6; k < 24; k++) { const t0 = salida(k); if (t < t0 || t0 >= fin) continue;
      const age = edad(k, 24, t, q => salida(q) < fin);
      const e = eo(seg(t, t0, t0 + 0.28)), drop = sm(age, 7, 8);
      const keep = k >= ult - 8, gk = sm(t, T.ultimas - 0.1, T.ultimas + 0.5) * (keep ? 1 : 0);
      const pq = OUT.clone().lerp(queue(Math.min(age, 9)), e).add(V(0, -0.12 * drop * drop, 0));
      const idx = k - (ult - 8), pg = grid(Math.max(0, idx), 3, 0, 0.18, 0.038);
      const op = keep ? 1 : 1 - Math.max(drop, sm(t, T.ultimas - 0.1, T.ultimas + 0.3));
      st.cards.push({ k, rel: pq.lerp(pg, gk), h: lerp(0.045, lerp(0.062, 0.038, gk), e), gain: 0.5, grano: 0.22, op }); }
    // la larga, después de pulsar
    if (t > T.larga6 - 0.05) { const e = eo(seg(t, T.larga6 - 0.05, T.larga6 + 0.3)); st.cards.push({ k: 24, rel: OUT.clone().lerp(grid(8, 3, 0, 0.18, 0.038), e), h: lerp(0.03, 0.038, e), gain: 1.0, borde: sm(t, T.larga6, T.larga6 + 0.2) * (1 - sm(t, T.despues + 0.3, T.despues + 0.6)) }); }
  } else if (t < T.coloca) {
    // B7: una corta (nítida pero oscura) junto a la larga (clara pero movida). Entrada sin saltos: la larga sale de su hueco en la rejilla y
    // crece hasta su sitio, la corta aparece creciendo un poco y las ocho cortas de la rejilla se desvanecen (en los mismos huecos de la lista
    // que en B6, para que no les cambie el grano)
    const m = eo(seg(t, T.cortas - 0.3, T.cortas + 0.05)), a = eo(seg(t, T.cortas - 0.22, T.cortas + 0.04)), fo = sm(t, T.cortas - 0.3, T.cortas - 0.17);
    st.cards.push({ k: 20, rel: V(-0.042, 0.165, -0.02), h: 0.1 * lerp(0.85, 1, a), gain: 0.5, grano: 0.22, op: sm(t, T.cortas - 0.22, T.cortas - 0.06), borde: sm(t, T.cortas, T.cortas + 0.2) * (1 - sm(t, T.larga7 - 0.2, T.larga7)) });
    st.cards.push({ k: 24, rel: grid(8, 3, 0, 0.18, 0.038).lerp(V(0.042, 0.165, -0.02), m), h: lerp(0.038, 0.1, m), gain: 1.0, borde: sm(t, T.larga7, T.larga7 + 0.2) });
    if (fo < 1) { st.cards.push({ k: 8, rel: OUT.clone(), op: 0 });
      for (let k = ult - 8; k < ult; k++) st.cards.push({ k, rel: grid(k - (ult - 8), 3, 0, 0.18, 0.038), h: 0.038 * (1 - 0.15 * fo), gain: 0.5, grano: 0.22, op: 1 - fo }); }
  } else if (t < T.ninguna + 0.6) {
    // B8: las nueve se ponen una encima de otra, descolocadas por el pulso, se alinean y se comparan píxel a píxel. Las dos grandes de B7 (la
    // corta 20 y la larga) se deslizan juntas al centro; las otras siete vuelven a salir del móvil, una detrás de otra, y caen encima
    const g = sm(t, T.coloca, T.encima + 0.4), mis = sm(t, T.pulso - 0.1, T.pulso + 0.2) * (1 - sm(t, T.movido, T.movido + 0.4));
    for (let i = 0; i < 9; i++) { const k = i < 8 ? 16 + i : 24, grande = i === 4 || i === 8;
      const t0 = T.coloca + (i < 4 ? i : i - 1) * 0.08, gi = grande ? g : eo(seg(t, t0, t0 + 0.4));
      const from = grande ? V(i === 4 ? -0.042 : 0.042, 0.165, -0.02) : OUT.clone(), h0 = grande ? 0.1 : 0.045;
      const off = V(Math.sin(i * 2.3) * 0.006, Math.cos(i * 1.7) * 0.005, 0).multiplyScalar(mis);
      const dissolve = sm(t, T.ninguna - 0.05 + i * 0.03, T.ninguna + 0.35 + i * 0.03);
      st.cards.push({ k, rel: from.lerp(V(0, 0.165, -0.02 - i * 0.002), gi).add(off), h: lerp(h0, 0.1, gi), gain: k === 24 ? 1.0 : 0.5, grano: k === 24 ? 0 : 0.22,
        op: (grande || t >= t0 ? 1 : 0) * (1 - dissolve) * lerp(1, i === 8 ? 1 : 0.55, g), borde: i === 8 ? 1 - sm(t, T.coloca, T.coloca + 0.25) : 0 }); }
    if (t > T.n24 - 0.1) { const u = seg(t, T.n24, T.segundo + 0.1), n = Math.round(24e6 * eo(u)); st.hud = { txt: String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), sub: 'PÍXELES, UNO A UNO', y: 0.36, op: sm(t, T.n24 - 0.1, T.n24 + 0.1) * (1 - sm(t, T.guardas - 0.2, T.guardas)) }; }
    // «compara píxel a píxel»: la cámara se acerca a la pila hasta ver los píxeles y vuelve
    st.zoom = { rel: V(0.0053, 0.163, -0.02),   // (en la persona que cruza: se ven sus píxeles contra la acera clara)
      k: sm(t, T.compara - 0.1, T.pixel + 0.5) * (1 - sm(t, T.millones + 0.3, T.segundo + 0.4)) };
  }
  if (t >= T.ninguna) {
    // B9: la foto nueva (clara, nítida y limpia) aparece donde estaban las nueve y baja a la miniatura de la app
    const a = sm(t, T.foto9 - 0.1, T.foto9 + 0.3), down = sm(t, T.mejor, T.mejor + 0.8);
    st.cards.push({ k: 25, rel: V(0, 0.165, -0.02).lerp(V(-0.0225, -0.0565, 0.006), down), h: lerp(0.1, 0.009, down), gain: 1.0, op: a * (1 - sm(down, 0.92, 1)) });
    st.thumbT = sm(t, T.mejor + 0.7, T.mejor + 0.8);
  }
  return st;
}
