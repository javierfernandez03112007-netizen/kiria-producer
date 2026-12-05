// «La central del Niágara»: LA HISTORIA. Lista de planos sobre la voz de Javi (tiempos.json: cada palabra con su segundo).
// Tiempos REALES (5-12, 13:43): la voz de Javi reconocida palabra a palabra (asr_parakeet.py) y sin pausas largas (ajustar_voz.py →
// tiempos.json). Cada plano: [inicio, fin) en segundos del vídeo, la pieza que lo pinta, el nombre del plano dentro de la pieza y las marcas:
// los segundos (absolutos) de las palabras en las que la imagen tiene que cambiar (la imagen cambia en la palabra que la nombra). Cada plano
// empieza 0,15 s antes de la primera palabra de su frase (en la pausa). «metros» y «kilometros» marcan el «40» que se oye (el número en
// pantalla llega al 40 cuando se dice); «cobre» en las frases 5 y 9 marca «cables» («cables de cobre»).
// planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.
export const FIN = 52.33;   // la voz acaba en 51.13 s; ≈ 1,2 s de cola (igual que el montaje: compose_niagara.py)

export const PLANOS = [
  // 1 «De niño, Nikola Tesla imaginó una rueda gigante movida por las cataratas del Niágara.» — PRIMER FOTOGRAMA (lo raro): una rueda de agua
  // del tamaño de un edificio girando bajo la cortina de agua, entre la niebla; en «cataratas» la cámara se aparta y se ve la catarata entera
  { a: 0.00, b: 5.15, pieza: 'cataratas', nombre: 'rueda', m: { imagino: 1.66, rueda: 2.22, gigante: 2.62, cataratas: 3.74, niagara: 4.54 } },
  // 2 «Y le dijo a su tío que iría a América a construirla.» — la rueda se para y se vuelve dibujo de líneas (plano de ingeniería); en
  // «construirla» el dibujo se arma pieza a pieza
  { a: 5.15, b: 8.40, pieza: 'cataratas', nombre: 'plano', m: { tio: 5.89, america: 6.93, construirla: 7.49 } },
  // 3 «En 1895 se inauguró allí una central gigante con su sistema de corriente alterna.» — «1895» en 3D sobre el río; el edificio de piedra
  // de la central junto al río; «• CORRIENTE ALTERNA»
  { a: 8.40, b: 14.58, pieza: 'central', nombre: 'central', m: { anio: 8.64, inauguro: 10.40, central: 11.52, gigante: 12.00, alterna: 13.84 } },
  // 4 «Dentro, el agua del río cae por un pozo de más de 40 metros y empuja las palas de una turbina.» — el edificio se corta: el pozo, la
  // tubería con el agua que baja (la cámara baja con ella, contador «40 m»), y en el fondo la turbina que empieza a girar
  { a: 14.58, b: 20.73, pieza: 'central', nombre: 'dentro', m: { dentro: 14.73, agua: 15.52, cae: 16.21, pozo: 16.77, metros: 17.65, empuja: 18.84, palas: 19.48, turbina: 20.12 } },
  // 5 «La turbina mueve un eje larguísimo, y el eje, unos imanes enormes junto a cables de cobre.» — la cámara sube por el eje que gira hasta
  // la sala de arriba; el generador abierto: la corona de imanes girando alrededor de las bobinas de cobre quietas
  { a: 20.73, b: 26.44, pieza: 'central', nombre: 'eje', m: { eje: 21.94, larguisimo: 22.34, imanes: 24.05, enormes: 24.61, cobre: 25.41 } },
  // 6 «Cada vez que un imán pasa junto al cobre, empuja sus electrones: eso es la corriente.» — muy cerca: un imán pasa junto a una bobina;
  // dentro del hilo de cobre, los electrones se empujan; en «corriente» salen en fila por el cable
  { a: 26.44, b: 32.05, pieza: 'generador', nombre: 'electrones', m: { iman: 27.21, cobre: 28.25, empuja: 28.78, electrones: 29.53, corriente: 31.21 } },
  // 7 «Al año siguiente, esa corriente llegó hasta Buffalo, a unos 40 kilómetros.» — «1896»; la línea de postes de madera sobre la nieve, de
  // noche; contador «40 km»; la ciudad a lo lejos
  { a: 32.05, b: 36.67, pieza: 'buffalo', nombre: 'buffalo', m: { anio: 32.31, corriente: 33.46, buffalo: 34.42, kilometros: 35.39 } },
  // 8 «Tesla escribió: “Treinta años después, vi mis ideas hechas realidad en el Niágara”.» — las cataratas al amanecer: la rueda soñada
  // aparece encima, transparente, y se convierte en la turbina de verdad; la frase en 3D junto a la catarata
  { a: 36.67, b: 42.19, pieza: 'cataratas', nombre: 'sueno', m: { escribio: 37.22, treinta: 38.03, ideas: 39.84, realidad: 40.64, niagara: 41.28 } },
  // 9 «Hoy, la mayor parte de la electricidad de tu casa sale de lo mismo: imanes que giran junto a cables de cobre.» — una lámpara de casa
  // se enciende; la cámara entra por el enchufe y el cable hasta un generador de hoy abierto: los imanes girando y las bobinas de cobre
  { a: 42.19, b: 48.63, pieza: 'generador', nombre: 'hoy', m: { hoy: 42.34, casa: 44.69, mismo: 45.65, imanes: 46.19, giran: 46.77, cobre: 47.57 } },
  // 10 «Mándaselo a quien todavía tiene un sueño de niño.» — la cámara se aleja hasta las cataratas con la rueda gigante debajo: el último
  // fotograma enlaza con el primero (bucle)
  { a: 48.63, b: FIN, pieza: 'cataratas', nombre: 'final', m: { mandaselo: 48.78, sueno: 50.37, nino: 50.84 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
