// «El programa de la Luna»: LA HISTORIA. Lista de planos sobre la voz de Javi (tiempos.json: cada palabra con su segundo).
// Tiempos PROVISIONALES (6-12): calculados a ≈ 3 palabras por segundo hasta que llegue el MP3 de Javi; entonces se cambian por los reales
// (asr_parakeet.py → ajustar_voz.py → tiempos.json). Cada plano: [inicio, fin) en segundos del vídeo, la pieza que lo pinta, el nombre del
// plano dentro de la pieza y las marcas: los segundos (absolutos) de las palabras en las que la imagen tiene que cambiar (la imagen cambia en
// la palabra que la nombra). Regla 4 (REGLAS.md): los planos RELLENO son varios planos cortos (≈ 1 s) y los CLAVE se llevan el tiempo.
// planoEn(t) devuelve el plano con las marcas pasadas a segundos DESDE EL INICIO DEL PLANO.
export const FIN = 54.40;   // provisional: la voz acabaría en ≈ 53,2 s; ≈ 1,2 s de cola

export const PLANOS = [
  // 1 «El programa que llevó al hombre a la Luna se tejió a mano.» — CLAVE (gancho). PRIMER FOTOGRAMA: manos que pasan una aguja con hilo
  // de cobre por una fila de anillos diminutos; detrás, enorme por la ventana del taller, la Luna; en «tejió a mano» la cámara se aparta
  { a: 0.00, b: 4.40, pieza: 'taller', nombre: 'gancho', m: { programa: 0.20, luna: 1.90, tejio: 2.90, mano: 3.60 } },
  // 2 «En 1961, Kennedy se propuso llegar a la Luna antes de que acabara la década.» — RELLENO: 4 planos de ≈ 1 s («1961» y el atril con
  // micrófonos, la Luna, el cohete en la plataforma de noche, el calendario que salta de 1961 a 1969)
  { a: 4.40, b: 10.70, pieza: 'rellenos', nombre: 'kennedy', m: { anio: 4.60, kennedy: 6.20, luna: 7.90, decada: 9.60 } },
  // 3 «El equipo de Margaret Hamilton escribió las instrucciones para guiar la nave.» — RELLENO: 2–3 planos de ≈ 1 s (hojas de código que
  // caen y se apilan; la pila de listados tan alta como una persona, «• MARGARET HAMILTON Y SU EQUIPO»)
  { a: 10.70, b: 14.80, pieza: 'rellenos', nombre: 'hamilton', m: { equipo: 10.90, hamilton: 12.00, instrucciones: 13.00, nave: 14.20 } },
  // 4 «Para guardarlas, las tejieron: unas mujeres pasaban hilo de cobre por miles de anillos diminutos.» — CLAVE: el taller (≈ 1 s), la aguja
  // que entra en un anillo y el hilo que la sigue, y todas las filas de anillos del módulo
  { a: 14.80, b: 19.90, pieza: 'taller', nombre: 'tejer', m: { guardarlas: 15.00, tejieron: 15.80, mujeres: 16.70, hilo: 17.60, cobre: 18.00, miles: 18.60, anillos: 19.20 } },
  // 5 «Si el hilo cruzaba el anillo, era un uno; si lo rodeaba, un cero. Y así, nada podía borrarlas.» — CLAVE (el mecanismo): un anillo grande,
  // el hilo por dentro → «1», otro por fuera → «0», la fila «1 0 1 1 0 1…»; en «nada podía borrarlas» el módulo se cierra con su tapa
  { a: 19.90, b: 26.30, pieza: 'taller', nombre: 'anillo', m: { cruzaba: 20.60, uno: 21.60, rodeaba: 22.40, cero: 23.20, nada: 24.60, borrarlas: 25.60 } },
  // 6 «El 20 de julio de 1969, a minutos de posarse en la Luna, saltó una alarma: 1202.» — CLAVE: «1969»; el módulo lunar baja sobre la Luna con
  // el motor encendido; en «alarma», dentro, el teclado del ordenador con la pantalla que parpadea «1202»
  { a: 26.30, b: 34.10, pieza: 'luna', nombre: 'alarma', m: { veinte: 26.50, anio: 28.00, minutos: 30.00, posarse: 30.90, luna: 31.60, alarma: 32.40, codigo: 33.00 } },
  // 7 «El ordenador iba sobrecargado. Pero el programa sabía qué hacer: soltó lo menos importante y se quedó con lo justo para posarse.» —
  // CLAVE: dentro del ordenador, la caja de tareas que se llena y se pone roja; caen las de abajo; queda «GUIAR LA NAVE»; el módulo sigue bajando
  { a: 34.10, b: 41.30, pieza: 'ordenador', nombre: 'tareas', m: { ordenador: 34.30, sobrecargado: 35.30, programa: 36.40, solto: 38.00, importante: 38.90, justo: 40.00, posarse: 40.70 } },
  // 8 «Siete minutos después: “Houston, aquí Base Tranquilidad. El Águila ha aterrizado”.» — CLAVE (emoción): «+7 MIN»; las patas tocan el
  // polvo, el polvo se asienta; la Tierra sobre el horizonte
  { a: 41.30, b: 45.40, pieza: 'luna', nombre: 'aterriza', m: { siete: 41.50, houston: 42.60, base: 43.20, aguila: 44.20, aterrizado: 44.80 } },
  // 9 «Todo ese programa ocupaba menos que una sola foto de tu móvil.» — CLAVE (el «tú»): un móvil con una foto y, al lado, el módulo tejido;
  // «UNA FOTO: ≈ 3 MB» y «TODO EL PROGRAMA: ≈ 72 KB»; el módulo encoge hasta caber en una esquina de la foto
  { a: 45.40, b: 49.40, pieza: 'rellenos', nombre: 'movil', m: { programa: 45.80, menos: 46.60, foto: 47.80, movil: 48.60 } },
  // 10 «Mándaselo a quien dice que lo de la Luna fue mentira.» — cierre y bucle: vuelta a las manos que tejen con la Luna detrás (el último
  // fotograma enlaza con el primero)
  { a: 49.40, b: FIN, pieza: 'taller', nombre: 'final', m: { mandaselo: 49.60, luna: 51.60, mentira: 52.40 } },
];

export function planoEn(t) {
  const p = PLANOS.find(p => t >= p.a && t < p.b) || PLANOS[PLANOS.length - 1];
  const m = {}; for (const k in p.m) m[k] = p.m[k] - p.a;
  return { ...p, o: { ...(p.o || {}), m } };
}
