// «El niño del molino»: LA HISTORIA EN EL TIEMPO. Las frases y las palabras clave salen de la voz de Javi (../tiempos.json, de
// ajustar_voz.py). Los valores de aquí abajo son los de ese JSON (20-12) y solo se usan si no se puede leer.
//   F[n] = [inicio, fin] de la frase n (1–11)       M.<clave> = segundo en que empieza esa palabra (M.<clave>Fin = en que acaba)
export const F = [null, [0.0, 3.68], [4.16, 7.47], [8.07, 13.03], [13.53, 17.12], [17.72, 23.72], [24.32, 29.48], [30.08, 35.73],
  [36.33, 38.64], [39.44, 45.28], [46.08, 49.07], [49.666, 52.085]];
export const M = {
  catorce: 0.64, saca: 1.44, luz: 1.84, viento1: 2.32, bici1: 2.96, rota: 3.44,
  colegio: 4.40, dinero: 5.52, hambruna: 6.92,
  malawi: 8.07, ano: 8.81, william: 9.92, estudiando: 10.71, biblioteca3: 11.87, pueblo: 12.75,
  encuentra: 13.90, libro: 14.54, molino: 15.39, hacer: 16.24, electricidad: 16.56,
  construye: 17.79, chatarra: 18.51, tubos: 19.43, plastico: 19.91, ventilador: 20.71, tractor: 21.43, troncos: 22.14, bici5: 23.37,
  viento6: 24.44, empuja: 24.71, aspas1: 25.43, aspas2: 26.26, giran: 26.66, pedales: 27.22, bici6: 28.16, pedalea: 28.64, sola: 29.28,
  cadena: 30.18, mueve: 30.54, rueda1: 31.02, rueda2: 31.73, dinamo: 32.53, dentro: 33.35, iman: 34.13, gira7: 34.45, cobre: 35.49,
  casa: 36.86, enciende: 37.34, bombilla: 38.14,
  cinco: 39.44, despues: 39.97, escenario: 41.25, ingles: 42.53, intente: 43.52, consegui: 44.79,
  hoy: 46.08, bolsillo: 46.84, mas: 47.48, biblioteca10: 48.44,
  mandaselo: 49.67, empezar: 51.64,
};
export const COLA = 1.0;                  // s de imagen después de la última palabra (el último fotograma enlaza con el 0: bucle)
export let FIN = 52.085 + COLA;

// palabras que se buscan en la voz: [clave, frase, palabra, cuál (1 = la primera)]
const CLAVES = [
  ['catorce', 1, 'catorce'], ['saca', 1, 'saca'], ['luz', 1, 'luz'], ['viento1', 1, 'viento'], ['bici1', 1, 'bici'], ['rota', 1, 'rota'],
  ['colegio', 2, 'colegio'], ['dinero', 2, 'dinero'], ['hambruna', 2, 'hambruna'],
  ['malawi', 3, 'malawi'], ['ano', 3, '2002'], ['william', 3, 'william'], ['estudiando', 3, 'estudiando'], ['biblioteca3', 3, 'biblioteca'],
  ['pueblo', 3, 'pueblo'],
  ['encuentra', 4, 'encuentra'], ['libro', 4, 'libro'], ['molino', 4, 'molino'], ['hacer', 4, 'hacer'], ['electricidad', 4, 'electricidad'],
  ['construye', 5, 'construye'], ['chatarra', 5, 'chatarra'], ['tubos', 5, 'tubos'], ['plastico', 5, 'plástico'], ['ventilador', 5, 'ventilador'],
  ['tractor', 5, 'tractor'], ['troncos', 5, 'troncos'], ['bici5', 5, 'bici'],
  ['viento6', 6, 'viento'], ['empuja', 6, 'empuja'], ['aspas1', 6, 'aspas', 1], ['aspas2', 6, 'aspas', 2], ['giran', 6, 'giran'],
  ['pedales', 6, 'pedales'], ['bici6', 6, 'bici'], ['pedalea', 6, 'pedalea'], ['sola', 6, 'sola'],
  ['cadena', 7, 'cadena'], ['mueve', 7, 'mueve'], ['rueda1', 7, 'rueda', 1], ['rueda2', 7, 'rueda', 2], ['dinamo', 7, 'dinamo'],
  ['dentro', 7, 'dentro'], ['iman', 7, 'imán'], ['gira7', 7, 'gira'], ['cobre', 7, 'cobre'],
  ['casa', 8, 'casa'], ['enciende', 8, 'enciende'], ['bombilla', 8, 'bombilla'],
  ['cinco', 9, 'cinco'], ['despues', 9, 'después'], ['escenario', 9, 'escenario'], ['ingles', 9, 'inglés'], ['intente', 9, 'intenté'],
  ['consegui', 9, 'conseguí'],
  ['hoy', 10, 'hoy'], ['bolsillo', 10, 'bolsillo'], ['mas', 10, 'más'], ['biblioteca10', 10, 'biblioteca'],
  ['mandaselo', 11, 'mándaselo'], ['empezar', 11, 'empezar'],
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
