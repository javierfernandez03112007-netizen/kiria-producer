// «El ABS»: LA HISTORIA. Lista de planos sobre la voz de Javi (tiempos.json: cada palabra con su segundo, tras quitar las pausas largas).
// Cada plano: [inicio, fin) en segundos del vídeo, la pieza que lo pinta, el nombre del plano dentro de la pieza y las marcas: los segundos
// (absolutos) de las palabras en las que la imagen tiene que cambiar (método de @speedy_devv: la imagen cambia en la palabra que la nombra).
// planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO (o.m.golpe = 0.62 − inicio).
export const FIN = 49.4;   // la voz acaba en 48,2 s; ≈ 1,2 s de cola (como en los vídeos anteriores)

export const PLANOS = [
  // 0 «Frenas de golpe,» — rueda de noche, a cámara superlenta (las gotas de lluvia casi quietas): la pinza muerde el disco en «golpe»
  { a: 0.0, b: 1.12, pieza: 'carretera', nombre: 'frenazo', m: { golpe: 0.62 } },
  // «el pedal vibra…» — la zapatilla pisando el freno; el pedal empieza a temblar en «vibra»
  { a: 1.12, b: 2.48, pieza: 'pie', nombre: 'vibra', m: { pedal: 1.21, vibra: 1.69 } },
  // «y es tu coche soltando el freno.» — la pinza suelta y la rueda vuelve a girar en «soltando»
  { a: 2.48, b: 4.40, pieza: 'carretera', nombre: 'suelta', m: { coche: 2.92, soltando: 3.32, freno: 3.88 } },
  // «Hasta 15 veces por segundo.» — la pinza aprieta y suelta, y un contador sube de 1 a 15 en un segundo
  { a: 4.40, b: 6.40, pieza: 'carretera', nombre: 'pulsos', m: { quince: 4.69, segundo: 5.73 } },
  // «¿Y qué tienes que hacer tú cuando vibra? Al final te lo digo.» — el pie, con el pedal temblando; el pie duda (se levanta un poco)
  { a: 6.40, b: 9.55, pieza: 'pie', nombre: 'duda', m: { tu: 7.37, vibra: 7.85, final: 8.45 } },
  // «Una rueda bloqueada se arrastra…» — la rueda quieta y el asfalto pasando por debajo: patina sobre el agua
  { a: 9.55, b: 11.85, pieza: 'carretera', nombre: 'bloqueo', m: { bloqueada: 10.18, arrastra: 10.98 } },
  // «y una rueda que se arrastra no obedece al volante.» — detrás de la rueda: por delante, una valla; la rueda gira en «no» y el coche sigue recto
  { a: 11.85, b: 14.95, pieza: 'carretera', nombre: 'recto', m: { arrastra: 12.82, no: 13.38, volante: 14.26 } },
  // «El ABS lo evita.» — la rueda vuelve a girar a golpecitos, el coche gira y la valla se aparta; rótulo «ABS»
  { a: 14.95, b: 16.80, pieza: 'carretera', nombre: 'abs', m: { abs: 15.23, evita: 16.27 } },
  // «Tan bien, que en la Fórmula 1 está prohibido desde 1994.» — rueda delantera de un fórmula en el circuito: se bloquea y humea; «1994»
  { a: 16.80, b: 21.40, pieza: 'f1', nombre: 'bloqueo', m: { formula: 17.82, prohibido: 18.78, ano: 19.66 } },
  // «Cada rueda lleva una corona dentada y un sensor que cuenta sus dientes al pasar.» — estudio: la rueda se desmonta y queda el buje
  { a: 21.40, b: 26.05, pieza: 'rueda', nombre: 'corona', m: { rueda: 21.71, corona: 22.59, sensor: 23.87, cuenta: 24.35, dientes: 24.99, pasar: 25.47 } },
  // «Si una se frena de golpe, el ordenador sabe que va a bloquearse.» — las cuatro ruedas con su velocidad; una cae de golpe; la centralita
  { a: 26.05, b: 29.95, pieza: 'modulo', nombre: 'sistema', m: { frena: 26.71, golpe: 27.19, ordenador: 27.83, bloquearse: 29.11 } },
  // «Y abre una válvula: le quita presión a esa rueda,» — el bloque del ABS en corte: se abre una válvula y baja la presión
  { a: 29.95, b: 33.05, pieza: 'modulo', nombre: 'valvula', m: { abre: 30.22, valvula: 30.68, quita: 31.41, presion: 31.81, rueda: 32.45 } },
  // «la deja girar… y vuelve a apretar.» — estudio: el disco vuelve a girar y la pinza vuelve a morder en «apretar»
  { a: 33.05, b: 35.55, pieza: 'rueda', nombre: 'gira', m: { girar: 33.51, vuelve: 34.40, apretar: 34.87 } },
  // «Y ese temblor es su bomba devolviendo el líquido de frenos…» — la bomba empuja el líquido de vuelta por el tubo
  { a: 35.55, b: 39.10, pieza: 'modulo', nombre: 'bomba', m: { temblor: 35.99, bomba: 36.95, devolviendo: 37.27, liquido: 37.99 } },
  // «hacia tu pie.» — el pedal golpea la suela
  { a: 39.10, b: 40.15, pieza: 'pie', nombre: 'patada', m: { pie: 39.67 } },
  // «Así que, cuando vibre: pisa a fondo, no sueltes…» — el pie pisa hasta el fondo y se queda, aunque tiemble
  { a: 40.15, b: 43.95, pieza: 'pie', nombre: 'afondo', m: { vibre: 41.26, pisa: 41.95, fondo: 42.44, sueltes: 43.20 } },
  // «y esquiva con el volante.» — detrás de la rueda: gira, frena a golpecitos y la valla se aparta del camino
  { a: 43.95, b: 45.60, pieza: 'carretera', nombre: 'esquiva', m: { esquiva: 44.17, volante: 44.86 } },
  // «Mándaselo a quien levanta el pie cuando el pedal vibra.» — la rueda de noche girando a golpecitos; acaba como el primer fotograma
  { a: 45.60, b: FIN, pieza: 'carretera', nombre: 'final', m: { pie: 47.07, vibra: 47.85 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
