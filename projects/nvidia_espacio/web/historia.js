// «IA en el espacio»: LA HISTORIA EN EL TIEMPO. Las frases y las palabras clave salen de la voz de Javi (../tiempos.json, que escribe
// ajustar_voz.py): si la voz se vuelve a ajustar, todo lo que pasa en la imagen se mueve con ella. Mientras no hay voz, valen los tiempos
// aproximados de guion.txt (≈ 45 s).
//   F[n] = [inicio, fin] de la frase n (1–9)        M.<palabra> = segundo en que empieza esa palabra (M.<palabra>Fin = en que acaba)
export const F = [null, [0.0, 3.2], [3.5, 7.6], [7.9, 10.8], [11.3, 17.2], [17.7, 21.3], [21.7, 28.1], [28.6, 33.7], [34.3, 40.1], [40.5, 43.4]];
export const M = {
  nvidia: 0.0, superordenador: 0.75, ia: 1.75, espacio: 2.55, espacioFin: 3.2,
  setenta: 3.5, chips: 4.35, caja: 5.55, media: 6.45, tonelada: 6.85, toneladaFin: 7.6,
  problema: 8.6, termo: 10.2, termoFin: 10.8,
  arriba: 11.8, sol: 12.75, pone: 13.9, panel: 14.55, ocho: 15.75, veces: 16.2, mas: 16.7, masFin: 17.2,
  spacex: 18.0, millon: 19.85, satelites: 20.4, satelitesFin: 21.3,
  vacio: 22.55, aire: 23.4, calor: 24.35, chips2: 25.25, cafe: 26.45, termo2: 27.5, termo2Fin: 28.1,
  despliega: 29.05, radiadores: 29.6, alas: 30.6, sueltan: 31.15, luz: 32.55, invisible: 32.95, invisibleFin: 33.7,
  primero: 34.5, sube: 35.0, anio: 35.35, anioFin: 36.6, preguntas: 37.35, ia2: 38.3, arriba2: 39.55, arriba2Fin: 40.1,
  mandaselo: 40.5, chatgpt: 42.55, chatgptFin: 43.4,
};
export let FIN = 44.6;                        // fin del vídeo: voz + COLA; el último fotograma enlaza con el 0 (bucle)
const COLA = 1.2;                             // tras «ChatGPT»: la vuelta al armario del principio

// palabras que se buscan en la voz: [clave, frase, palabra, cuál (1 = la primera)] (se repasan cuando llegue tiempos.json)
const CLAVES = [
  ['nvidia', 1, 'nvidia'], ['superordenador', 1, 'superordenador'], ['ia', 1, 'ia'], ['espacio', 1, 'espacio'],
  ['setenta', 2, 'setenta'], ['chips', 2, 'chips'], ['caja', 2, 'caja'], ['media', 2, 'media'], ['tonelada', 2, 'tonelada'],
  ['problema', 3, 'problema'], ['termo', 3, 'termo'],
  ['arriba', 4, 'arriba'], ['sol', 4, 'sol'], ['pone', 4, 'pone'], ['panel', 4, 'panel'], ['ocho', 4, 'ocho'], ['veces', 4, 'veces'], ['mas', 4, 'más'],
  ['spacex', 5, 'spacex'], ['millon', 5, 'millón'], ['satelites', 5, 'satélites'],
  ['vacio', 6, 'vacío'], ['aire', 6, 'aire'], ['calor', 6, 'calor'], ['chips2', 6, 'chips'], ['cafe', 6, 'café'], ['termo2', 6, 'termo'],
  ['despliega', 7, 'despliega'], ['radiadores', 7, 'radiadores'], ['alas', 7, 'alas'], ['sueltan', 7, 'sueltan'], ['luz', 7, 'luz'], ['invisible', 7, 'invisible'],
  ['primero', 8, 'primero'], ['sube', 8, 'sube'], ['anio', 8, '2027'], ['preguntas', 8, 'preguntas'], ['ia2', 8, 'ia'], ['arriba2', 8, 'arriba'],
  ['mandaselo', 9, 'mándaselo'], ['chatgpt', 9, 'chatgpt'],
];
const limpia = s => s.toLowerCase().replace(/[…,.:;¿?¡!«»"]/g, '').trim();

export async function cargarTiempos() {
  try {
    const r = await fetch(new URL('../tiempos.json', import.meta.url)); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    d.forEach((f, i) => { F[i + 1] = [f.start, f.end]; });
    FIN = d[d.length - 1].end + COLA;
    for (const [k, fi, w, nth = 1] of CLAVES) {
      const fr = d[fi - 1]; if (!fr) continue;
      const hits = fr.words.filter(x => limpia(x.w) === limpia(w));
      const h = hits[nth - 1]; if (!h) { console.error(`ERROR tiempos: no encuentro «${w}» en la frase ${fi}`); continue; }
      M[k] = h.start; M[k + 'Fin'] = h.end;
    }
  } catch (e) { console.log('sin tiempos.json todavía: uso los tiempos aproximados del guion'); }
}
// en qué frase está t (0 = antes de la primera o en un silencio entre frases: devuelve la anterior)
export function fraseEn(t) { let n = 0; for (let i = 1; i < F.length; i++) if (F[i] && t >= F[i][0] - 0.25) n = i; return n; }
