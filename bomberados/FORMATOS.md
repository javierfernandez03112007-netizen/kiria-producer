# Bomberados — formatos (salir de la estructura de kiria.ai)

Cada formato dice duración, estructura, coste de render y plantilla. Rotar formatos: no repetir el mismo dos
vídeos seguidos. Los que tienen ⚡ son los baratos para publicar a diario.

## ★ EL MOLDE DE LOS VIRALES (Javi, 24 dic: el de TODOS desde el siguiente a los manómetros)
Javi, 24 dic: «a partir del siguiente vamos a hacer los videos como el de la doble manguera de camiones que se hizo viral y el
del fuego en el campo que son los más potentes, mismo estilo de texto contarlo etc pero con las actualizaciones que tenemos».
Son `projects/bomberados_acoplamiento/` (106.000 vistas; 55 me gusta y 12,8 compartidos por 1.000) y
`projects/bomberados_forestal/` (150.000 vistas). Antes de escribir, lee sus `script.txt` y `GUION_PARA_GRABAR.txt`.

**Cómo se cuenta**
1. Gancho: UNA frase, una contradicción o una rareza sobre algo que se ve ENTERO en el primer fotograma. No pregunta ni pide
   comentar: «Si juntas dos camiones de bomberos, no consigues el doble de todo…», «Este incendio tiene cabeza, cola… ¡y dedos!».
2. Segunda frase: la idea entera («el doble de presión… o el doble de agua. Depende de cómo los conectes») o lo que hay en
   juego («Y cae siempre en el examen»).
3. Explicación señalando: frases muy cortas, primero PASA y luego se nombra («Nace aquí: el origen», «A los lados, los
   flancos»). Causa → consecuencia, con números redondos que se suman a la vista si la ficha los da («ocho más ocho: dieciséis»).
4. La trampa del examen, si la ficha da para una.
5. La pregunta, AL FINAL, aplicada y ABIERTA: «para subir agua a un piso veinte… ¿serie o paralelo? Comenta». La respuesta va
   en el comentario fijado, no en el vídeo. (Se acaba el «comenta sí o no: la respuesta, al final» del principio.)
6. Cierre: la venta en una o dos frases y «¡Mándaselo a quien…!». **Desde el siguiente al PTT la venta es de BOMBERADOS, no del temario
   de Élite** (Javi, 27 dic): «Bomberados: que estudiar sea tu mayor adicción. Por once noventa al mes.» (frase y precio de Adrián).

**El texto en pantalla**: pocas palabras y pegadas a la cosa.
- Etiqueta: cápsula negra con borde de color y un punto o icono, 1–3 palabras en Bebas, encima del objeto justo al decirlo
  (CABEZA, FLANCO, BOMBA 1, 8 BAR).
- Una placa grande de color por concepto (EN SERIE naranja, EN PARALELO azul) con un subtítulo de ≤ 6 palabras.
- Una tarjeta para la cuenta (1.000 + 1.000 = 2.000 L/MIN) y una roja «⚠ TRAMPA DEL EXAMEN» con ✓ y ✗.
- La pregunta: dos bocadillos grandes (SERIE / PARALELO) o las letras sobre la escena, y «💬 COMENTA».
- Nada de paneles que van escribiendo la frase entera que ya dice la voz.

**La imagen**: planos de dron ABIERTOS con el fenómeno entero (los dos camiones y el edificio; el incendio completo), fuego y
agua grandes, una sola escena que se transforma y un dron que no para. No primeros planos de piezas sobre un panel oscuro.
- El protagonista enseña la CARA en el primer segundo (su reacción se retrasa medio segundo si hace falta).
- Cuando el dron sube, baja o vuelve deprisa, que siga algo (la escala, la manguera, la calle): medio segundo de pared vacía es tiempo muerto.
- Primero la causa y luego el efecto: el vapor sale cuando el chorro llega al fuego, no cuando se abre la llave.
- La oferta se ve entera y a todo el ancho al menos 1,4 s; la vuelta al primer fotograma empieza después de «¡Mándaselo!», no con él.

**Fuego grande ya hecho**: `projects/bomberados_pavoreal/web/fuego.js` (muro de llamas, árboles que arden enteros, pavesas, suelo que se
quema) con las llamas simuladas de `hornear_fuego/`. Es el más real que tenemos: partir de él, no de tarjetas nuevas.

**Las actualizaciones que se mantienen**: kit de realismo (cielo y materiales reales, personas con pelo y ojos que se mueven),
la cámara Hermite de los álabes sin cortes, imagen nítida, nada atraviesa nada, subtítulos en y = 330 y rótulos fuera de
y 250–420, 40 s como mucho (mejor menos). La voz, por su RITMO y no por un número fijo: 4,9–5,4 sílabas por segundo contando pausas
(`ajustar_voz.py` lo dice al acabar). Suele salir con tempo ≈ 1,09; la toma del «Pavo real» ya venía así de rápida y se dejó al 1,0.

## Los demás formatos
| # | Formato | Duración | Estructura | Render | Plantilla |
|---|---|---|---|---|---|
| 1 | **V o F con trampa** | 35–50 s | Afirmación-test → «piénsalo» → situación del opositor → demo de la app → respuesta → «¿qué habías puesto?» | 3D, caro | `projects/bomberados_ia/` |
| 2 | **Dato a pelo** | 45–60 s | Cifra real de una convocatoria → por qué pasa (3 motivos) → la app como solución → marca | 3D/HUD | `projects/bomberos/` |
| 3 | ⚡ **Pregunta del día** (serie) | 8–15 s | Pregunta tipo test con 4 opciones en pantalla, cuenta atrás 5 s, la respuesta se ilumina, «¿la has acertado?». Voz opcional (solo leer la pregunta) | 2D, < 10 min | crear `bomberados/plantillas/pregunta/` |
| 4 | ⚡ **Test relámpago** | 20–25 s | 3 preguntas seguidas, marcador «0/3 → 3/3», la última es la trampa; «comenta tu nota» | 2D | igual que 3, encadenado |
| 5 | **Tú contra la IA** | 25–40 s | Partida en directo recreada: marcador opositor vs IA, pregunta, tiempo, quién acierta; cierre «¿le ganas tú?» (función real de la app: CONFIRMAR) | 2D + pantalla de app | pantalla de `bomberados_ia` (`15_ui.js`) |
| 6 | **Mito o realidad** | 25–40 s | Creencia común («el agua apaga cualquier fuego») → se rompe con imagen → explicación con norma → marca | 3D medio | — |
| 7 | **POV del opositor** | 15–30 s | Texto «POV: te quedan 30 días para el examen…» + escena del personaje (`makePerson`) en bucle; humor; app como alivio | 3D medio | personaje de `bomberados_ia` |
| 8 | **Error típico del examen** | 25–40 s | «El 90 % confunde X con Y» (solo con dato de la marca) o «Esta pregunta tiene trampa» → las dos opciones lado a lado → la diferencia en una imagen | 2D/3D | — |
| 9 | **Explicado en 30 s** | 30–45 s | Un concepto del temario con objetos que se transforman (triángulo → tetraedro del fuego, métodos de extinción…); gancho que sirva a cualquiera («te enseñaron…») y pregunta de una palabra para comentar | 2D con 3D proyectado | `projects/bomberados_tetraedro/` (`tetraedro.js`) |
| 10 | **Convocatoria al día** | 15–30 s | Plazas abiertas / fechas / requisitos de una convocatoria real (BOE / boletín autonómico, con fecha) → «prepárala con Bomberados» | 2D, rápido | HUD de `projects/bomberos/` |
| 11 | **Prueba física** | 25–45 s | Marcas exigidas en una convocatoria concreta (bases oficiales) con el cronómetro y el atleta-maniquí | 3D | — |
| 13 | **¿Qué nota sacarías? (prueba física)** | 30–40 s | Para TODO el mundo, no solo opositores: «Si haces X… suspendes» → el muñeco de bombero hace la prueba sin voz (contador + nota que sube en cada umbral del baremo oficial, tabla H/M) → cómo hacerla bien para que no te la anulen → «¿cuántas haces tú? comenta tu número» → marca | 2D, fondo claro | `projects/bomberados_dominadas/` |
| 14 | **Salva a tu madre (videojuego)** — el formato de TODOS desde el 26 nov (Javi) | 30–40 s | Alguien a quien quieres en peligro, en segunda persona («Es tu madre…») + capa de juego (MISIÓN, corazón, barra de vida) → «¿Qué haces? ¿A…? ¿B…? ¿O C…?» → **5 s de cuenta atrás (5→1, tic-tac y bocina) para que elija el que mira** → el vídeo elige la correcta (las otras, tachadas) → la explicación, ENTERA (todo lo de la ficha, no de pasada; pedido del cliente), se hace mientras la salvas → «¡MISIÓN CUMPLIDA!» → «¿Tú qué habrías elegido? Comenta tu letra» → venta | 3D de día con vida real | `projects/bomberados_puntal/` |
| 12 | **Carrusel / foto** | — | 5–8 láminas 1080x1350 (miniaturas con preguntas, «guarda esto») desde `portada.py` | imagen | `projects/bomberados_ia/portada.py` |

## Reglas propias de las series ⚡
- Mismo diseño fijo (fondo de fuego en bucle prerenderizado una vez + tarjetas 2D), solo cambia el texto:
  se generan en lote desde un JSON de preguntas (`pregunta`, `opciones`, `correcta`, `fuente`).
- Cada pregunta con su fuente (norma, ley, manual oficial) en el JSON; nada de preguntas inventadas.
- Cierre fijo de 1,5 s: placa BOMBERADOS + «Pruébala gratis 5 días».
- La llamada a compartir, «¡Bomberados!» y «¡Pruébala gratis!» son los momentos más destacados del vídeo (voz más fuerte y
  clara que el gancho, mezcla con `"realce"`, golpe visual más grande). Ver «Voz y momentos de venta» en `MARCA.md`.
- Portada automática con la pregunta.

## Calendario orientativo (para escalar)
- 1 pieza ⚡ al día (formatos 3–4), 2–3 piezas medias a la semana (5–9), 1 pieza estrella al mes (1–2, 11).
- Medir: retención a los 3 s, % que ve entero, comentarios (las preguntas V/F y «¿qué nota sacas?» los provocan).
