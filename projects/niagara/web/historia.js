// «La central del Niágara»: LA HISTORIA. Lista de planos sobre la voz de Javi (tiempos.json: cada palabra con su segundo).
// PROVISIONAL (5-12): los tiempos salen de una estimación (≈ 3 palabras por segundo) hasta que llegue el MP3 de Javi; entonces se ponen
// los segundos de verdad de cada palabra. Cada plano: [inicio, fin) en segundos del vídeo, la pieza que lo pinta, el nombre del plano dentro
// de la pieza y las marcas: los segundos (absolutos) de las palabras en las que la imagen tiene que cambiar (la imagen cambia en la palabra
// que la nombra). planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.
export const FIN = 52.8;   // provisional: la voz acabaría hacia 51,6 s + ≈ 1,2 s de cola

export const PLANOS = [
  // 1 «De niño, Nikola Tesla imaginó una rueda gigante movida por las cataratas del Niágara.» — PRIMER FOTOGRAMA (lo raro): una rueda de agua
  // del tamaño de un edificio girando bajo la cortina de agua, entre la niebla; en «cataratas» la cámara se aparta y se ve la catarata entera
  { a: 0.0, b: 4.7, pieza: 'cataratas', nombre: 'rueda', m: { imagino: 1.2, rueda: 1.9, gigante: 2.3, cataratas: 3.4, niagara: 4.1 } },
  // 2 «Y le dijo a su tío que iría a América a construirla.» — la rueda se para y se vuelve dibujo de líneas (plano de ingeniería); en
  // «construirla» el dibujo se arma pieza a pieza
  { a: 4.7, b: 8.4, pieza: 'cataratas', nombre: 'plano', m: { tio: 5.6, america: 6.8, construirla: 7.5 } },
  // 3 «En 1895 se inauguró allí una central gigante con su sistema de corriente alterna.» — «1895» en 3D sobre el río; el edificio de piedra
  // de la central junto al río; «• CORRIENTE ALTERNA»
  { a: 8.4, b: 14.4, pieza: 'central', nombre: 'central', m: { anio: 8.6, inauguro: 10.2, central: 11.6, gigante: 12.0, alterna: 13.6 } },
  // 4 «Dentro, el agua del río cae por un pozo de más de 40 metros y empuja las palas de una turbina.» — el edificio se corta: el pozo, la
  // tubería con el agua que baja (la cámara baja con ella, contador «40 m»), y en el fondo la turbina que empieza a girar
  { a: 14.4, b: 21.6, pieza: 'central', nombre: 'dentro', m: { dentro: 14.5, agua: 15.0, cae: 15.7, pozo: 16.2, metros: 17.6, empuja: 18.3, palas: 19.0, turbina: 20.3 } },
  // 5 «La turbina mueve un eje larguísimo, y el eje, unos imanes enormes junto a cables de cobre.» — la cámara sube por el eje que gira hasta
  // la sala de arriba; el generador abierto: la corona de imanes girando alrededor de las bobinas de cobre quietas
  { a: 21.6, b: 27.1, pieza: 'central', nombre: 'eje', m: { eje: 22.6, larguisimo: 23.0, imanes: 24.7, enormes: 25.1, cobre: 26.4 } },
  // 6 «Cada vez que un imán pasa junto al cobre, empuja sus electrones: eso es la corriente.» — muy cerca: un imán pasa junto a una bobina;
  // dentro del hilo de cobre, los electrones se empujan; en «corriente» salen en fila por el cable
  { a: 27.1, b: 32.5, pieza: 'generador', nombre: 'electrones', m: { iman: 28.0, cobre: 28.9, empuja: 29.4, electrones: 30.2, corriente: 31.6 } },
  // 7 «Al año siguiente, esa corriente llegó hasta Buffalo, a unos 40 kilómetros.» — «1896»; la línea de postes de madera sobre la nieve, de
  // noche; contador «40 km»; la ciudad a lo lejos
  { a: 32.5, b: 36.8, pieza: 'buffalo', nombre: 'buffalo', m: { anio: 32.6, corriente: 33.6, buffalo: 34.5, kilometros: 35.9 } },
  // 8 «Tesla escribió: “Treinta años después, vi mis ideas hechas realidad en el Niágara”.» — las cataratas al amanecer: la rueda soñada
  // aparece encima, transparente, y se convierte en la turbina de verdad; la frase en 3D junto a la catarata
  { a: 36.8, b: 41.4, pieza: 'cataratas', nombre: 'sueno', m: { escribio: 37.3, treinta: 37.9, ideas: 39.0, realidad: 39.7, niagara: 40.6 } },
  // 9 «Hoy, la mayor parte de la electricidad de tu casa sale de lo mismo: imanes que giran junto a cables de cobre.» — una lámpara de casa
  // se enciende; la cámara entra por el enchufe y el cable hasta un generador de hoy abierto: los imanes girando y las bobinas de cobre
  { a: 41.4, b: 48.6, pieza: 'generador', nombre: 'hoy', m: { hoy: 41.5, casa: 43.4, mismo: 44.5, imanes: 45.3, giran: 45.8, cobre: 47.5 } },
  // 10 «Mándaselo a quien todavía tiene un sueño de niño.» — la cámara se aleja hasta las cataratas con la rueda gigante debajo: el último
  // fotograma enlaza con el primero (bucle)
  { a: 48.6, b: FIN, pieza: 'cataratas', nombre: 'final', m: { mandaselo: 48.7, sueno: 50.8, nino: 51.2 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
