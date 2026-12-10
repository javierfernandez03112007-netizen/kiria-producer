// «El motor de 13 kilos»: LA HISTORIA EN EL TIEMPO. Las frases y las palabras clave salen de la voz de Javi (../tiempos.json, que
// escribe ajustar_voz.py): si la voz se vuelve a ajustar, todo lo que pasa en la imagen se mueve con ella. Los valores de aquí abajo
// son los de la voz del 10-12 (41,3 s) y solo se usan si no se puede leer el JSON.
//   F[n] = [inicio, fin] de la frase n (1–8)        M.<palabra> = segundo en que empieza esa palabra (M.<palabra>Fin = en que acaba)
export const F = [null, [0.0, 4.5], [5.3, 9.3], [11.1, 13.22], [14.32, 19.14], [20.74, 25.42], [26.82, 30.63], [33.03, 36.84], [38.638, 41.019]];
export const M = {
  mercedes: 0.0, motor: 1.12, menos: 1.52, trece: 1.92, kilos: 2.32, kilosFin: 2.88, con: 2.88, mas: 3.12, mil: 3.44, caballos: 3.92, caballosFin: 4.5,
  v16: 6.0, bugatti: 6.8, veinte: 8.32, puerta: 12.96, puertaFin: 13.22,
  dentro: 14.32, bobinas: 15.13, cobre: 15.69, cobreFin: 16.01, encienden: 16.17, una: 16.73, tras: 17.05, otra: 17.21, otraFin: 17.80,
  imanes: 18.01, imanesFin: 18.49, persiguen: 18.65, persiguenFin: 19.14,
  normal: 21.09,
};
export const FIN = 41.9;                      // fin del vídeo: voz hasta 41,02 s + cola; el último fotograma enlaza con el 0 (bucle)

// palabras que se buscan en la voz: [clave, frase, palabra, cuál (1 = la primera)]
const CLAVES = [
  ['mercedes', 1, 'mercedes'], ['motor', 1, 'motor'], ['menos', 1, 'menos'], ['trece', 1, 'trece'], ['kilos', 1, 'kilos'], ['con', 1, 'con'],
  ['mas', 1, 'más'], ['mil', 1, 'mil'], ['caballos', 1, 'caballos'],
  ['v16', 2, 'v16'], ['bugatti', 2, 'bugatti'], ['veinte', 2, 'veinte'], ['puerta', 3, 'puerta'],
  ['dentro', 4, 'dentro'], ['bobinas', 4, 'bobinas'], ['cobre', 4, 'cobre'], ['encienden', 4, 'encienden'], ['una', 4, 'una'], ['tras', 4, 'tras'],
  ['otra', 4, 'otra'], ['imanes', 4, 'imanes'], ['persiguen', 4, 'persiguen'], ['normal', 5, 'normal'],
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
  } catch (e) { console.error('ERROR tiempos.json (uso los de historia.js)', e); }
}
// en qué frase está t (0 = antes de la primera o en un silencio entre frases: devuelve la anterior)
export function fraseEn(t) { let n = 0; for (let i = 1; i < F.length; i++) if (F[i] && t >= F[i][0] - 0.25) n = i; return n; }
