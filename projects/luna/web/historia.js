// «El programa de la Luna»: LA HISTORIA. Lista de planos sobre la voz de Javi (tiempos.json: cada palabra con su segundo).
// Tiempos REALES (6-12): la voz de Javi (ElevenLabs, 52,6 s) reconocida palabra a palabra y sin pausas largas (asr_parakeet.py →
// ajustar_voz.py → tiempos.json), escritos aquí con marcas.py. La frase 10 («Mándaselo…») NO tiene voz (ElevenLabs la cortó; Javi: «trabaja
// sobre lo que hay»): va ESCRITA en pantalla en el plano final (compose_luna.py). Cada plano: [inicio, fin) en segundos del vídeo, la pieza que lo pinta, el nombre del
// plano dentro de la pieza y las marcas: los segundos (absolutos) de las palabras en las que la imagen tiene que cambiar (la imagen cambia en
// la palabra que la nombra). Regla 4 (REGLAS.md): los planos RELLENO son varios planos cortos (≈ 1 s) y los CLAVE se llevan el tiempo.
// planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.
export const FIN = 54.90;   // la voz acaba en 51,29 s; el plano final (sin voz: «Mándaselo…» escrito) dura 3,36 s (igual que el montaje: compose_luna.py)

export const PLANOS = [
  // 1 «El programa que llevó al hombre a la Luna se tejió a mano.» — CLAVE (gancho). PRIMER FOTOGRAMA: manos que pasan una aguja con hilo
  // de cobre por una fila de anillos diminutos; detrás, enorme por la ventana del taller, la Luna; en «tejió a mano» la cámara se aparta
  { a: 0.00, b: 3.48, pieza: 'taller', nombre: 'gancho', m: { programa: 0.32, luna: 1.76, tejio: 2.24, mano: 2.96 } },
  // 2 «En 1961, Kennedy se propuso llegar a la Luna antes de que acabara la década.» — RELLENO: 4 planos de ≈ 1 s («1961» y el atril con
  // micrófonos, la Luna, el cohete en la plataforma de noche, el calendario que salta de 1961 a 1969)
  { a: 3.48, b: 8.81, pieza: 'rellenos', nombre: 'kennedy', m: { anio: 3.73, kennedy: 5.44, luna: 6.85, decada: 8.29 } },
  // 3 «El equipo de Margaret Hamilton escribió las instrucciones para guiar la nave.» — RELLENO: 2–3 planos de ≈ 1 s (hojas de código que
  // caen y se apilan; la pila de listados tan alta como una persona, «• MARGARET HAMILTON Y SU EQUIPO»)
  { a: 8.81, b: 12.76, pieza: 'rellenos', nombre: 'hamilton', m: { equipo: 9.03, hamilton: 9.93, instrucciones: 11.13, nave: 12.41 } },
  // 4 «Para guardarlas, las tejieron: unas mujeres pasaban hilo de cobre por miles de anillos diminutos.» — CLAVE: el taller (≈ 1 s), la aguja
  // que entra en un anillo y el hilo que la sigue, y todas las filas de anillos del módulo
  { a: 12.76, b: 18.70, pieza: 'taller', nombre: 'tejer', m: { guardarlas: 13.02, tejieron: 14.06, mujeres: 15.24, hilo: 16.12, cobre: 16.52, miles: 17.08, anillos: 17.48 } },
  // 5 «Si el hilo cruzaba el anillo, era un uno; si lo rodeaba, un cero. Y así, nada podía borrarlas.» — CLAVE (el mecanismo): un anillo grande,
  // el hilo por dentro → «1», otro por fuera → «0», la fila «1 0 1 1 0 1…»; en «nada podía borrarlas» el módulo se cierra con su tapa
  { a: 18.70, b: 25.38, pieza: 'taller', nombre: 'anillo', m: { cruzaba: 19.31, uno: 20.75, rodeaba: 21.40, cero: 22.41, nada: 23.68, borrarlas: 24.48 } },
  // 6 «El 20 de julio de 1969, a minutos de posarse en la Luna, saltó una alarma: 1202.» — CLAVE: «1969»; el módulo lunar baja sobre la Luna con
  // el motor encendido; en «alarma», dentro, el teclado del ordenador con la pantalla que parpadea «1202»
  { a: 25.38, b: 34.28, pieza: 'luna', nombre: 'alarma', m: { veinte: 25.65, anio: 26.57, minutos: 28.47, posarse: 28.98, luna: 29.70, alarma: 31.06, codigo: 31.82 } },
  // 7 «El ordenador iba sobrecargado. Pero el programa sabía qué hacer: soltó lo menos importante y se quedó con lo justo para posarse.» —
  // CLAVE: dentro del ordenador, la caja de tareas que se llena y se pone roja; caen las de abajo; queda «GUIAR LA NAVE»; el módulo sigue bajando
  { a: 34.28, b: 41.91, pieza: 'ordenador', nombre: 'tareas', m: { ordenador: 34.54, sobrecargado: 35.28, programa: 36.63, solto: 38.23, importante: 39.12, justo: 40.56, posarse: 41.12 } },
  // 8 «Siete minutos después: “Houston, aquí Base Tranquilidad. El Águila ha aterrizado”.» — CLAVE (emoción): «+7 MIN»; las patas tocan el
  // polvo, el polvo se asienta; la Tierra sobre el horizonte
  { a: 41.91, b: 47.63, pieza: 'luna', nombre: 'aterriza', m: { siete: 42.06, houston: 43.61, base: 44.55, aguila: 46.04, aterrizado: 46.71 } },
  // 9 «Todo ese programa ocupaba menos que una sola foto de tu móvil.» — CLAVE (el «tú»): un móvil con una foto y, al lado, el módulo tejido;
  // «UNA FOTO: ≈ 3 MB» y «TODO EL PROGRAMA: ≈ 72 KB»; el módulo encoge hasta caber en una esquina de la foto
  { a: 47.63, b: 51.54, pieza: 'rellenos', nombre: 'movil', m: { programa: 48.30, menos: 49.34, foto: 50.37, movil: 50.93 } },
  // 10 «Mándaselo a quien dice que lo de la Luna fue mentira.» — SIN VOZ: el texto escrito en el tercio de abajo (las marcas: cuándo entra
  // cada palabra). Cierre y bucle: vuelta al macro de la aguja con la Luna detrás (el último fotograma enlaza con el primero)
  { a: 51.54, b: FIN, pieza: 'taller', nombre: 'final', m: { mandaselo: 51.69, luna: 52.01, mentira: 52.09 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
