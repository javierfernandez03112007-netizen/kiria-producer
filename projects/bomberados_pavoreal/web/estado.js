// EL TIEMPO de «¿Un pavo real?»: las cues de la voz (video.json + tiempos.json) y, colgado de ellas, todo lo que pasa en la escena.
// Lo usan la escena, los módulos y sus pruebas; sfx_track.py repite los mismos instantes. TODO es función pura de t.
//   const T = await leeTiempos();  const S = makeEstado(T);  S.TB.abre, S.agua(t), S.abre(t), S.fuego1(t), S.quemado(t), S.fuego2(t)…
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const pr = (t, t0, d) => cl((t - t0) / d);
export const e3 = x => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eO = x => 1 - Math.pow(1 - cl(x), 3);
export const bk = (x, c = 1.70158) => { x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

const nrm = w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zñ]/g, '');
export async function leeTiempos() {                               // igual que scene.js: cada cue empieza 0,03 s antes de su palabra; end = fin de la voz + 1,2
  const L = await (await fetch('../tiempos.json')).json(), Q = await (await fetch('../video.json')).json(), T = {};
  for (const [k, [w, n, l]] of Object.entries(Q.cues)) { const v = L[l - 1].words.filter(x => nrm(x.w) === nrm(w)); if (v.length < n) throw new Error('sin cue ' + k); T[k] = v[n - 1].start - 0.03; }
  T.end = L[L.length - 1].end + 1.2; T.L = L; return T;
}

export function makeEstado(T) {
  const TB = {
    copa: T.fuego - 0.02,                                          // revienta en llamas la copa de un pino
    brillo: T.gasolina - 0.05,                                     // el resplandor barre el letrero GASOLINA
    reb0: T.lo - 0.78, reb1: T.colocas + 0.12,                     // REBOBINADO: la cola se pliega y TÚ desanda hasta el aparato
    pon: T.suelo + 0.12, suelta: T.suelo + 0.34,                   // el aparato toca el suelo · el guante lo suelta
    llena: T.agua - 0.04, abre: T.abre + 0.05,                     // la manguera empieza a hincharse · el agua choca con la placa y sale
    corta: T.pavo2 + 0.3,                                          // se corta el agua (al primer fuego ya casi no le queda nada que quemar)
    f2: T.fuego2 - 0.05,                                           // prende el matorral de detrás
    gira: T.temario - 0.12, clava: T.precio + 0.08,                // el poste: GASOLINA → TEMARIO · los números se clavan en 75
  };
  const S = { T, TB };
  // EL RELOJ de todo lo que se mueve solo (fuego, humo, pavesas, gotas, hierba): en el rebobinado corre HACIA ATRÁS. Los sucesos (cuándo pasa algo) van con t.
  { const n = 240, a = TB.reb0, b = TB.reb1, w = [0]; for (let i = 1; i <= n; i++) { const x = a + (b - a) * (i - 0.5) / n; w.push(w[i - 1] + (b - a) / n * 2.6 * sm(a, a + 0.14, x) * (1 - sm(b - 0.18, b, x))); }
    S.reloj = t => { if (t <= a) return t; const u = Math.min(1, (t - a) / (b - a)) * n, i = Math.min(n - 1, Math.floor(u)); return t - (w[i] + (w[i + 1] - w[i]) * (u - i)); }; }
  // el agua: presión (0–1) y apertura de la cola (0 = plegada en un chorro vertical, 1 = 180º)
  S.agua = t => (t < TB.abre - 0.2 ? 1 - e3(pr(t, TB.reb0 + 0.08, 0.54)) : e3(pr(t, TB.abre, 0.3))) * (1 - e3(pr(t, TB.corta, 0.6)));
  S.abre = t => (t < TB.abre - 0.2 ? 1 - e3(pr(t, TB.reb0 + 0.02, 0.5)) : bk(pr(t, TB.abre + 0.08, 0.95), 1.1));
  // lo que valían presión y apertura cuando nació una gota de edad «a»: [k, abre]. En el rebobinado la cola se pliega entera a la vez (vale lo de ahora);
  // al abrir y al cortar, cada gota recuerda su nacimiento: el agua sale del aparato hacia fuera y, al cortar, lo que está en el aire sigue cayendo.
  S.historia = (t, a) => t < TB.abre - 0.2 ? [S.agua(t), S.abre(t)] : t - a < TB.abre - 0.2 ? [0, 0] : [S.agua(t - a), S.abre(t - a)];
  // dónde está el aparato: en el suelo (0, 0, 0) salvo cuando TÚ lo levanta (rebobinado) y lo vuelve a poner en «suelo». Lo usan el aparato, la manguera y la mano.
  S.alza = t => (t < TB.reb1 ? e3(pr(t, TB.reb0 + 0.62, TB.reb1 - TB.reb0 - 0.62)) : 1 - e3(pr(t, TB.reb1 + 0.04, TB.pon - TB.reb1 - 0.04)));
  S.aparato = t => { const u = S.alza(t); return { p: [0.2 * u, 0.44 * u, 0.3 * u], g: [0.34 * u, -0.22 * u, 0.1 * u] }; };   // g: giros x, y, z (orden XYZ) alrededor del punto del suelo bajo la placa
  S.llena = t => (t < TB.reb1 ? 1 - sm(TB.reb0 + 0.3, TB.reb0 + 0.82, t) : pr(t, TB.llena, Math.max(0.35, TB.abre - TB.llena)));   // 0–1: hasta dónde ha llegado el agua por la manguera, desde la toma al aparato
  // el suelo mojado: 1 mientras hay cola, se seca con el rebobinado y vuelve a crecer desde el aparato al abrir; después del corte, sigue mojado
  S.mojado = t => (t < TB.abre - 0.2 ? S.agua(t) : e3(pr(t, TB.abre + 0.1, 1.8)));
  S.recoge = t => e3(pr(t, T.mismo - 0.08, Math.max(0.5, T.pavo2 - T.mismo + 0.28)));      // 0 → 1: los ojos resbalan hasta el tubo
  // los «ojos» de las plumas: cada nombre enciende uno al oírlo y en «el mismo pavo» resbalan hasta el tubo
  S.ojos = t => [['formador', 'FORMADOR DE CORTINA', 2.32, 0.7], ['hidroshield', 'HIDROSHIELD', 1.571, 0.76], ['acortinador', 'ACORTINADOR', 0.82, 0.7]]
    .map(([c, nombre, ang, r]) => ({ nombre, ang, r, k: eO(pr(t, T[c] - 0.06, 0.4)) * (1 - sm(T.pavo2 + 0.1, T.pavo2 + 0.45, t)), cae: S.recoge(t) }));
  // la cola ENTERA está llena de ojos de pavo real desde el primer fotograma (lo más raro del vídeo) hasta «de verdad»: con la voz real no da tiempo a apagarlos y volver;
  // en «pavo real» LATEN en oleada del centro a los lados (S.late). Vuelven en «es el mismo pavo»: ahí la cola se queda abierta y llena de ojos hasta que se corta el agua y se pliega con ella
  S.plumas = t => ({ k: Math.max(1 - sm(T.verdad + 0.12, T.esta + 0.17, t), sm(T.es - 0.12, T.mismo - 0.05, t) * (1 - sm(TB.corta + 0.12, TB.corta + 0.55, t))), cae: e3(pr(t, TB.corta, 0.7)) });
  S.late = (t, w) => { const x = (t - T.pavo + 0.03 - 0.2 * w) / 0.52; return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * Math.pow(x, 0.72)) ** 2; };   // w: 0 en el centro de la cola, 1 en los lados
  // los fuegos
  // el pinar se consume SOLO, poco a poco, mientras se dicen los nombres (la cola protege, no apaga): a la mitad en «acortinador» y sin una llama cuando prende el matorral
  S.fuego1 = t => 1 - pr(t, T.alias, TB.f2 + 0.2 - T.alias);      // recta, sin escalones: si se apaga de golpe justo cuando la cola se llena de ojos, parece que la apaga el pavo real
  S.quemado = t => pr(t, T.alias, TB.f2 + 0.1 - T.alias);   // troncos y suelo negros, humo blanco
  S.fuego2 = t => eO(pr(t, TB.f2, 0.9)) * (1 + 0.25 * Math.exp(-Math.max(0, t - TB.f2 - 0.35) * 3) * (t > TB.f2 ? 1 : 0));   // el matorral: revienta y se queda
  S.pavesa = t => pr(t, T.acortinador + 0.3, Math.max(0.6, TB.f2 - T.acortinador - 0.3));   // la pavesa que cruza por encima de la marquesina hasta el matorral (se ve venir)
  // la gasolinera
  S.brillo = t => { const u = pr(t, TB.brillo, 0.95); return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI); };
  S.brilloX = t => pr(t, TB.brillo, 0.95);                          // 0–1: por dónde va el barrido, de izquierda a derecha
  S.poste = t => e3(pr(t, TB.gira, 0.55));                          // la lama GASOLINA se da la vuelta y pone TEMARIO
  S.cifra = t => pr(t, TB.gira + 0.15, Math.max(0.4, TB.clava - TB.gira - 0.15));   // los números giran y se clavan en 75
  S.letra = (t, l) => eO(pr(t, T[l] - 0.05, 0.32));                 // A, B, C (se quedan encendidas hasta el final)
  return S;
}
