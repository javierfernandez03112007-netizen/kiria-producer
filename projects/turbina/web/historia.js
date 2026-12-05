// «La turbina»: LA HISTORIA. Lista de planos sobre la voz de Javi (tiempos.json: cada palabra con su segundo).
// PROVISIONAL (5-12): los tiempos salen de una estimación (≈ 2,9 palabras por segundo) hasta que llegue el MP3 de Javi; entonces se ponen
// los segundos de verdad de cada palabra. Cada plano: [inicio, fin) en segundos del vídeo, la pieza que lo pinta, el nombre del plano dentro
// de la pieza y las marcas: los segundos (absolutos) de las palabras en las que la imagen tiene que cambiar (método de @speedy_devv: la imagen
// cambia en la palabra que la nombra). planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.
export const FIN = 57.1;   // provisional: la voz acabaría hacia 55,9 s + ≈ 1,2 s de cola

export const PLANOS = [
  // 0 «Cuando vuelas,» — PRIMER FOTOGRAMA, la imagen imposible: las palas de la turbina girando dentro del fuego, de cerca
  { a: 0.0, b: 1.25, pieza: 'turbina', nombre: 'fuego', m: {} },
  // «dentro del motor» — desde la ventanilla: el ala y el motor en pleno vuelo; la cámara se mete por la boca del motor (corte en lo oscuro)
  { a: 1.25, b: 2.35, pieza: 'motor', nombre: 'ventanilla', m: { motor: 1.35 } },
  // «hay unas palas girando en un fuego que debería derretirlas.» — dentro: las palas pasando por el fuego; en «derretirlas», el calor aprieta
  { a: 2.35, b: 5.2, pieza: 'turbina', nombre: 'palas', m: { palas: 2.3, fuego: 3.3, derretirlas: 4.25 } },
  // «Doscientos grados por encima de su punto de fusión. ¿Y por qué no se funden? Al final te lo digo.» — una pala sola en el fuego y una
  // escala de temperatura: la raya «PUNTO DE FUSIÓN» y el fuego 200 °C más arriba; la pala sigue entera
  { a: 5.2, b: 11.5, pieza: 'turbina', nombre: 'fusion', m: { doscientos: 5.3, fusion: 7.25, funden: 9.0, final: 9.9 } },
  // «El compresor aprieta el aire, se quema con queroseno… y ese chorro de fuego hace girar la turbina.» — el motor entero cortado por la
  // mitad (estudio): el compresor aprieta el aire, los inyectores echan queroseno y prende el fuego, y el chorro hace girar la turbina
  { a: 11.5, b: 17.9, pieza: 'motor', nombre: 'corte', m: { compresor: 11.8, aprieta: 12.4, quema: 13.6, queroseno: 14.2, chorro: 15.6, girar: 16.7, turbina: 17.1 } },
  // «Sesenta y ocho palas como esta, cada una con la potencia de un Fórmula 1.» — el disco de la turbina con sus 68 palas; contador «68»;
  // «≈ 900 CV» en una pala
  { a: 17.9, b: 23.0, pieza: 'turbina', nombre: 'disco', m: { sesenta: 18.1, palas: 18.9, esta: 19.5, potencia: 21.0, formula: 21.8 } },
  // «Giran doce mil quinientas veces por minuto: es como si de cada una colgara un autobús de dos pisos.» — el disco acelera y el contador
  // sube hasta 12.500 vueltas por minuto; de una pala cuelga un autobús de dos pisos
  { a: 23.0, b: 29.7, pieza: 'turbina', nombre: 'autobus', m: { giran: 23.2, doce: 23.6, minuto: 25.0, colgara: 27.3, autobus: 27.9 } },
  // «Y cada pala es un solo cristal de metal: crece en un horno al vacío, por un tubo en espiral que deja pasar uno solo.» — la fábrica:
  // el horno al vacío, el molde de cerámica que baja despacio y la espiral donde compiten los cristales y solo pasa uno
  { a: 29.7, b: 38.2, pieza: 'horno', nombre: 'cristal', m: { cristal: 31.2, metal: 31.8, crece: 32.5, horno: 33.3, vacio: 33.9, tubo: 34.9, espiral: 35.4, pasar: 36.6, uno: 37.1 } },
  // «Pero el secreto está dentro: la pala está hueca.» — la pala se corta por la mitad y se abre: canales por dentro
  { a: 38.2, b: 41.6, pieza: 'pala', nombre: 'hueca', m: { secreto: 38.9, dentro: 39.6, hueca: 40.8 } },
  // «Por dentro corre aire del compresor, y sale por agujeros de menos de un milímetro.» — el aire sube por los canales y sale por los
  // agujeros; «< 1 mm»
  { a: 41.6, b: 47.0, pieza: 'pala', nombre: 'aire', m: { corre: 42.3, aire: 42.6, compresor: 43.1, sale: 44.0, agujeros: 44.6, milimetro: 46.0 } },
  // «Ese aire la envuelve en una capa invisible, y debajo hay cerámica: el fuego nunca toca el metal.» — la pala en el fuego con la capa de
  // aire pegada; corte: metal, cerámica; el fuego se aparta
  { a: 47.0, b: 53.4, pieza: 'pala', nombre: 'capa', m: { envuelve: 47.7, capa: 48.4, invisible: 48.8, debajo: 49.8, ceramica: 50.6, fuego: 51.5, nunca: 51.9, metal: 52.7 } },
  // «Mándaselo a quien le da miedo volar.» — otra vez la ventanilla, el motor en vuelo; al final la cámara entra por la boca del motor hasta
  // el negro y el vídeo vuelve a empezar (bucle con el primer fotograma: las palas en el fuego)
  { a: 53.4, b: FIN, pieza: 'motor', nombre: 'final', m: { miedo: 55.0, volar: 55.5 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
