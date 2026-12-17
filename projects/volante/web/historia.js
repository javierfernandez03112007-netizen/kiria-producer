// «El volante sin barra»: LA HISTORIA EN EL TIEMPO DE LA ESCENA. Las frases y las palabras clave salen de la primera voz de Javi
// (tiempos_escena.json: la de la primera entrega, 45,7 s). Desde la versión 2 la voz tiene las pausas más cortas (../tiempos.json) y el
// vídeo pasa por la escena con su reloj (reloj.json, de reloj.py; main.js): aquí todo sigue en segundos de la escena. Los valores de aquí
// abajo son los de ese JSON y solo se usan si no se puede leer.
//   F[n] = [inicio, fin] de la frase n (1–10)       M.<clave> = segundo en que empieza esa palabra (M.<clave>Fin = en que acaba)
export const F = [null, [0.0, 2.48], [2.98, 3.61], [4.51, 8.32], [9.32, 11.41], [12.91, 17.1], [18.0, 21.46], [22.96, 27.61], [28.71, 33.43],
  [34.33, 40.29], [41.99, 45.451]];
export const M = {
  mercedes: 0.0, desconectado: 0.72, volante1: 1.44, ruedas1: 2.08, falla1: 3.30,
  coche: 4.77, volante3: 5.47, gira3: 5.87, barra3: 6.43, acero: 6.83, mueve: 7.39, ruedas3: 7.95,
  este: 9.53, esa: 10.00, barra4: 10.15, ya: 10.63, existe: 11.03,
  volante5: 13.03, mando: 14.01, consola: 14.65, solo: 15.48, dice: 15.77, cuanto: 16.21, giras: 16.73,
  ordenador: 18.12, lee: 18.93, motor: 19.65, junto: 20.05, ruedas6: 20.53, gira6: 21.17,
  aparcar: 23.08, cruzas: 23.96, manos: 24.60, tope1: 25.48, tope2: 25.96, menos: 26.51, media: 26.91, vuelta: 27.23,
  falla8: 28.94, lleva: 29.76, doble: 30.56, senal: 31.60, corta: 32.16, otra: 32.80, sigue: 33.12,
  fallara: 34.49, todo9: 35.13, puede: 35.91, girar: 36.15, ruedas9: 37.19, atras: 37.67, frenando: 38.39, cada: 39.11, rueda9: 39.27, separado: 39.83,
  fiarias: 42.22, mandaselo: 43.13, loco: 45.19,
};
export const FIN = 46.55;                     // fin de la escena: voz hasta 45,45 s + cola; el último fotograma enlaza con el 0 (bucle)

// palabras que se buscan en la voz: [clave, frase, palabra, cuál (1 = la primera)]
const CLAVES = [
  ['mercedes', 1, 'mercedes'], ['desconectado', 1, 'desconectado'], ['volante1', 1, 'volante'], ['ruedas1', 1, 'ruedas'], ['falla1', 2, 'falla'],
  ['coche', 3, 'coche'], ['volante3', 3, 'volante'], ['gira3', 3, 'gira'], ['barra3', 3, 'barra'], ['acero', 3, 'acero'], ['mueve', 3, 'mueve'],
  ['ruedas3', 3, 'ruedas'],
  ['este', 4, 'este'], ['esa', 4, 'esa'], ['barra4', 4, 'barra'], ['ya', 4, 'ya'], ['existe', 4, 'existe'],
  ['volante5', 5, 'volante'], ['mando', 5, 'mando'], ['consola', 5, 'consola'], ['solo', 5, 'solo'], ['dice', 5, 'dice'], ['cuanto', 5, 'cuánto'],
  ['giras', 5, 'giras'],
  ['ordenador', 6, 'ordenador'], ['lee', 6, 'lee'], ['motor', 6, 'motor'], ['junto', 6, 'junto'], ['ruedas6', 6, 'ruedas'], ['gira6', 6, 'gira'],
  ['aparcar', 7, 'aparcar'], ['cruzas', 7, 'cruzas'], ['manos', 7, 'manos'], ['tope1', 7, 'tope', 1], ['tope2', 7, 'tope', 2], ['menos', 7, 'menos'],
  ['media', 7, 'media'], ['vuelta', 7, 'vuelta'],
  ['falla8', 8, 'falla'], ['lleva', 8, 'lleva'], ['doble', 8, 'doble'], ['senal', 8, 'señal'], ['corta', 8, 'corta'], ['otra', 8, 'otra'],
  ['sigue', 8, 'sigue'],
  ['fallara', 9, 'fallara'], ['todo9', 9, 'todo'], ['puede', 9, 'puede'], ['girar', 9, 'girar'], ['ruedas9', 9, 'ruedas'], ['atras', 9, 'atrás'],
  ['frenando', 9, 'frenando'], ['cada', 9, 'cada'], ['rueda9', 9, 'rueda'], ['separado', 9, 'separado'],
  ['fiarias', 10, 'fiarías'], ['mandaselo', 10, 'mándaselo'], ['loco', 10, 'loco'],
];
const limpia = s => s.toLowerCase().replace(/[…,.:;¿?¡!«»"]/g, '').trim();

export async function cargarTiempos() {
  try {
    const r = await fetch(new URL('./tiempos_escena.json', import.meta.url)); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    d.forEach((f, i) => { F[i + 1] = [f.start, f.end]; });
    for (const [k, fi, w, nth = 1] of CLAVES) {
      const fr = d[fi - 1]; if (!fr) continue;
      const hits = fr.words.filter(x => limpia(x.w) === limpia(w));
      const h = hits[nth - 1]; if (!h) { console.error(`ERROR tiempos: no encuentro «${w}» en la frase ${fi}`); continue; }
      M[k] = h.start; M[k + 'Fin'] = h.end;
    }
  } catch (e) { console.error('ERROR tiempos_escena.json (uso los de historia.js)', e); }
}
// en qué frase está t (0 = antes de la primera o en un silencio entre frases: devuelve la anterior)
export function fraseEn(t) { let n = 0; for (let i = 1; i < F.length; i++) if (F[i] && t >= F[i][0] - 0.25) n = i; return n; }
