// «El ascensor de Otis»: LA HISTORIA. Lista de planos sobre la voz de Javi (ElevenLabs, 7-12; tiempos.json: cada palabra con su segundo).
// ESCRITO POR marcas.py (no editar a mano los tiempos: cambiar marcas.py y volver a ejecutarlo).
// Cada plano: [a, b) en segundos del vídeo, la pieza que lo pinta, el nombre del plano dentro de la pieza y las marcas: los segundos
// (absolutos) de las palabras en las que la imagen tiene que cambiar. Regla 4 (REGLAS.md): RELLENO = planos cortos (≈ 1 s); CLAVE = el tiempo.
// planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.
export const FIN = 52.94;   // la voz acaba en 51,74 s; 1,20 s de cola (igual que el montaje: compose_ascensor.py)

export const PLANOS = [
  // 1–2 «Este hombre ha pedido que le corten la cuerda.» + «Si sale mal, se mata delante de todos.» — CLAVE (el INICIO NUEVO: el clímax
  // primero). Primer fotograma ya en marcha: Otis de pie en la plataforma a ≈ 9 m dentro del palacio de hierro y cristal, el ayudante con
  // el hacha levantada junto a la cuerda, la multitud abajo. «corten»: el hacha coge impulso. Frase 2: efecto vértigo hacia el suelo.
  // «todos»: el hacha toca la cuerda, saltan las fibras… y TODO SE CONGELA (la cámara sigue moviéndose despacio dentro del instante)
  { a: 0.00, b: 5.48, pieza: 'palacio', nombre: 'gancho', m: { hombre: 0.40, pedido: 0.80, corten: 1.36, cuerda: 1.92, sale: 2.69, mal: 3.09, mata: 3.62, delante: 4.02, todos: 4.58 } },
  // 3a «Dos años antes,» — RELLENO: REBOBINADO (todo hacia atrás muy deprisa y un contador en el aire 1854 → 1853 → 1852) y fundido
  // a la fábrica
  { a: 5.48, b: 7.01, pieza: 'palacio', nombre: 'rebobina', m: { dos: 5.63, anos: 5.86, antes: 6.18 } },
  // 3b «…en una fábrica de camas, Elisha Otis tenía que subir máquinas colgadas de una cuerda.» — RELLENO: 3 planos (la nave con
  // cabeceros de hierro apilados; Otis mirando arriba por el hueco, «• ELISHA OTIS»; la plataforma con una máquina que sube colgada)
  { a: 7.01, b: 11.52, pieza: 'fabrica', nombre: 'fabrica', m: { fabrica: 7.06, camas: 7.54, elisha: 8.17, otis: 8.47, subir: 9.43, maquinas: 9.75, colgadas: 10.15, cuerda: 11.03 } },
  // 4 «Y si la cuerda se rompía, todo caía.» — CLAVE corta (el problema): la cuerda se deshilacha y se parte; la plataforma cae y se estrella
  { a: 11.52, b: 14.12, pieza: 'fabrica', nombre: 'cae', m: { cuerda: 11.96, rompia: 12.44, todo: 13.19, caia: 13.39 } },
  // 5 «Así que inventó un freno: mientras la cuerda tira, un muelle se curva… y esconde dos garras.» — CLAVE (el mecanismo, paso a paso,
  // en estudio blanco): la plataforma se monta sola entre las guías dentadas; la cuerda tira del centro del muelle de carro, el muelle se
  // arquea y sus puntas recogen las dos garras, lejos de los dientes
  { a: 14.12, b: 20.13, pieza: 'freno', nombre: 'muelle', m: { invento: 14.69, freno: 15.25, mientras: 15.91, cuerda: 16.34, tira: 16.74, muelle: 17.38, curva: 17.94, esconde: 18.66, garras: 19.54 } },
  // 6 «Si la cuerda se rompe, el muelle se estira de golpe… y las garras se clavan en los dientes de las guías.» — CLAVE (el momento): la
  // cuerda se parte, el muelle se aplana de golpe y empuja las garras hacia fuera; muy cerca, la garra entra en un diente y la plataforma para
  { a: 20.13, b: 26.37, pieza: 'freno', nombre: 'garras', m: { cuerda: 20.49, rompe: 21.05, muelle: 21.77, estira: 22.25, golpe: 22.89, garras: 23.69, clavan: 24.25, dientes: 24.97, guias: 25.61 } },
  // 7 «1854. Ahora sí: cortan la cuerda… la plataforma cae unos centímetros… y se para.» — CLAVE (vuelta al primer fotograma: el desenlace):
  // «NUEVA YORK · 1854»; esta vez el hacha corta; cámara lenta: la plataforma baja un palmo, las garras saltan y se para de golpe
  { a: 26.37, b: 33.94, pieza: 'palacio', nombre: 'desenlace', m: { anio: 26.52, ahora: 28.61, cortan: 29.47, cuerda: 29.90, plataforma: 30.70, cae: 31.26, centimetros: 31.90, para: 33.26 } },
  // 8 «“Todo a salvo, caballeros. Todo a salvo”.» — CLAVE (emoción): Otis se quita el sombrero; la frase escrita en el aire palabra a
  // palabra con letra de la época (SIN subtítulo abajo); la gente aplaude y lanza sombreros
  { a: 33.94, b: 36.79, pieza: 'palacio', nombre: 'salvo', m: { todo: 34.09, salvo: 34.39, caballeros: 34.79, todo2: 35.64, salvo2: 36.07 } },
  // 9 «Hoy tu ascensor cuelga de varios cables, y cada uno podría sostenerlo él solo.» — CLAVE (el «tú»): el hueco de un ascensor de hoy
  // en corte; la cabina cuelga de seis cables; cinco se desvanecen y sigue colgada de uno
  { a: 36.79, b: 41.51, pieza: 'ascensor', nombre: 'cables', m: { hoy: 36.94, ascensor: 37.31, cuelga: 37.79, varios: 38.35, cables: 38.67, cada: 39.37, solo: 41.13 } },
  // 10 «Y si se rompieran todos… lleva la idea de Otis: unas cuñas que muerden las guías. Se llama paracaídas.» — CLAVE: se rompen los seis,
  // la cabina cae, el limitador de velocidad se bloquea y tira de la palanca; las cuñas aprietan la guía y la cabina se para; «• PARACAÍDAS»
  { a: 41.51, b: 49.09, pieza: 'ascensor', nombre: 'paracaidas', m: { rompieran: 42.04, todos: 42.76, lleva: 43.57, idea: 43.96, otis: 44.36, cunas: 45.41, muerden: 45.97, guias: 46.61, llama: 47.49, paracaidas: 47.98 } },
  // 11a «Mándaselo a quien sube andando…» — RELLENO: la cabina, ya a salvo, vuelve a subir y la cámara sube con ella hasta la oscuridad
  { a: 49.09, b: 50.82, pieza: 'ascensor', nombre: 'cierre', m: { mandaselo: 49.24, sube: 50.05, andando: 50.37 } },
  // 11b «…por miedo al ascensor.» — RELLENO (bucle): corte en la oscuridad al palacio; la cámara llega al encuadre del primer fotograma,
  // con el hacha levantada: el último fotograma es el primero
  { a: 50.82, b: FIN, pieza: 'palacio', nombre: 'final', m: { miedo: 50.92, ascensor: 51.31 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
