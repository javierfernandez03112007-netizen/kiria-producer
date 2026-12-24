// «La carretera que carga»: LA HISTORIA EN EL TIEMPO. Las frases y las palabras clave salen de la voz de Javi (../tiempos.json, de
// ajustar_voz.py). Los valores de aquí abajo son los de ese JSON (24-12) y solo se usan si no se puede leer.
//   F[n] = [inicio, fin] de la frase n (1–14)       M.<clave> = segundo en que empieza esa palabra (M.<clave>Fin = en que acaba)
export const F = [null, [0.0, 4.93], [5.39, 8.31], [8.86, 11.935], [11.935, 16.315], [17.015, 19.685], [20.235, 25.145], [25.845, 31.685],
  [32.435, 35.885], [36.485, 40.835], [41.585, 47.335], [48.035, 52.795], [53.395, 59.845], [60.545, 63.565], [64.113, 67.276]];
export const M = {};
export const COLA = 1.0;                  // s de imagen después de la última palabra (el último fotograma enlaza con el 0: bucle)
export let FIN = 67.276 + COLA;

// palabras que se buscan en la voz: [clave, frase, palabra, cuál (1 = la primera)]
const CLAVES = [
  ['francia', 1, 'francia'], ['autopista1', 1, 'autopista'], ['carga', 1, 'carga'], ['electricos1', 1, 'eléctricos'], ['mientras', 1, 'mientras'], ['circulan', 1, 'circulan'],
  ['parar', 2, 'parar'], ['sin2', 2, 'sin', 2], ['enchufes', 2, 'enchufes'], ['sin3', 2, 'sin', 3], ['solo2', 2, 'solo'], ['cable2', 2, 'cable'],
  ['pero3', 3, 'pero'], ['mejor3', 3, 'mejor'], ['eso', 3, 'eso'], ['final3', 3, 'final'], ['digo', 3, 'digo'],
  ['justo', 4, 'justo'], ['debajo4', 4, 'debajo'], ['asfalto4', 4, 'asfalto'], ['fila', 4, 'fila'], ['bobinas4', 4, 'bobinas'], ['cobre', 4, 'cobre'],
  ['una4', 4, 'una', 2], ['detras4', 4, 'detrás'], ['otra4', 4, 'otra'],
  ['caja', 5, 'caja'], ['junto', 5, 'junto'], ['carretera5', 5, 'carretera'], ['manda', 5, 'manda'], ['corriente5', 5, 'corriente'],
  ['pasar', 6, 'pasar'], ['bobina6', 6, 'bobina'], ['corriente6', 6, 'corriente'], ['crea', 6, 'crea'], ['campo6', 6, 'campo'], ['magnetico', 6, 'magnético'],
  ['atraviesa', 6, 'atraviesa'], ['asfalto6', 6, 'asfalto'],
  ['debajo7', 7, 'debajo'], ['coche7', 7, 'coche'], ['otra7', 7, 'otra', 1], ['bobina7', 7, 'bobina'], ['atrapa', 7, 'atrapa'], ['campo7', 7, 'campo'],
  ['convierte', 7, 'convierte'], ['corriente7', 7, 'corriente'], ['bateria7', 7, 'batería'],
  ['cargador', 8, 'cargador'], ['movil', 8, 'móvil'], ['pero8', 8, 'pero'], ['plena', 8, 'plena'], ['autopista8', 8, 'autopista'],
  ['solo9', 9, 'solo'], ['enciende', 9, 'enciende'], ['bobina9', 9, 'bobina'], ['coche9', 9, 'coche'], ['encima', 9, 'encima'], ['detras9', 9, 'detrás'], ['apaga', 9, 'apaga'],
  ['pruebas', 10, 'pruebas'], ['llegado', 10, 'llegado'], ['dar', 10, 'dar'], ['trescientos', 10, 'trescientos'], ['kilovatios', 10, 'kilovatios'],
  ['mas10', 10, 'más', 2], ['mayoria', 10, 'mayoría'], ['cargadores', 10, 'cargadores'], ['rapidos', 10, 'rápidos'],
  ['mejor11', 11, 'mejor'], ['carreteras', 11, 'carreteras'], ['asi', 11, 'así'], ['coche11', 11, 'coche'], ['necesitaria', 11, 'necesitaría'],
  ['bateria11', 11, 'batería'], ['grande', 11, 'grande'],
  ['segun', 12, 'según'], ['estudio', 12, 'estudio'], ['sueco', 12, 'sueco'], ['setenta', 12, 'setenta'], ['pequena', 12, 'pequeña'],
  ['ligero', 12, 'ligero'], ['barato', 12, 'barato'],
  ['honda', 13, 'honda'], ['prepara', 13, 'prepara'], ['japon', 13, 'japón'], ['dos', 13, 'dos'], ['veintisiete', 13, 'veintisiete'],
  ['mandaselo', 14, 'mándaselo'], ['electricos14', 14, 'eléctricos'], ['viajar', 14, 'viajar'],
];
const limpia = s => s.toLowerCase().replace(/[…,.:;¿?¡!«»"]/g, '').trim();

export async function cargarTiempos() {
  try {
    const r = await fetch(new URL('../tiempos.json', import.meta.url)); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    d.forEach((f, i) => { F[i + 1] = [f.start, f.end]; });
    for (const [k, fi, w, nth = 1] of CLAVES) {
      const fr = d[fi - 1]; if (!fr) continue;
      const hits = fr.words.filter(x => limpia(x.w) === limpia(w));
      const h = hits[nth - 1]; if (!h) { console.error(`ERROR tiempos: no encuentro «${w}» en la frase ${fi}`); continue; }
      M[k] = h.start; M[k + 'Fin'] = h.end;
    }
    FIN = d[d.length - 1].end + COLA;
  } catch (e) { console.error('ERROR tiempos.json (uso los de historia.js)', e); }
  return FIN;
}
