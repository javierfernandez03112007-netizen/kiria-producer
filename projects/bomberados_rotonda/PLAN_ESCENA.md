# Plan de la escena — «La rotonda» (anuncio: leer no es recordar)

Una plaza de barrio con una rotonda de un carril y cuatro salidas (A, B, C y D). Enfrente mismo de la C arde una casa, a la vista de todos, y el camión de bomberos lleva siete vueltas: se les ha apagado el GPS y solo sabían el camino **mirando la pantalla**. En una terraza de la misma plaza, una opositora estudia igual: lee, subraya, repasa… y cuando cierra el libro no le queda nada. De día, última hora de la tarde.

## El mapa (sitios.js manda)
Centro de la rotonda (0, 0), isleta de 4,5 m y rodera de 7 m; se circula al revés que el reloj (ángulos 0 = +X, 90 = −Z). Salidas: A −40°, B 42° (cortada con una valla), C 90° (la buena: acaba delante de la casa), D 180°. La casa que arde: fachada en z = −24, bajo y dos plantas, azotea con barandilla; dos ventanas con fuego (**la primera de VEN, siempre la de menos x**: fuego.js junta los dos humos contando con eso). La lona de la oferta cae por la medianera de la vecina alta (x = 5,5). La mesa de ella, al suroeste.

## Qué pasa (estado.js manda)
1. «¡Arde una CASA… y los bomberos, dando VUELTAS a la rotonda!» Un vecino grita y sacude una sábana en la azotea, entre dos llamaradas; debajo, el camión pasa de largo: VUELTA 7… VUELTA 8.
2. «Se les ha apagado el GPS.» El dron se tira a la cabina: la pantalla se va; el dedo; los manotazos.
3. «Han hecho ese camino CIEN veces… MIRANDO la pantalla.» La casa pasa ardiendo por detrás de sus cabezas y ni la ven: ¡ERA AQUÍ! (la conductora busca la salida por su ventanilla un segundo antes).
4. «Estudiar LEYENDO es eso…» La terraza: LEES, SUBRAYAS, REPASAS, TE SUENA TODO. Ella sonríe, segura.
5. «Ahora cierra el libro. ¿Cuánto RECUERDAS?» ¡PUM! EN BLANCO: las palmas arriba, «ni idea». Suena un reloj.
6. «No te limites a LEER: oblígate a RECORDAR.» Aparta el libro; se enciende el móvil (Modo estudio).
7. «Que te PREGUNTEN: fallas… corriges… ¡y encuentras la SALIDA!» Las dos cosas a la vez: toca CLASE B (mal) y, detrás del móvil, el camión se mete por la B, cortada. ¡CORREGIDA! (clase C, gas) y el camión da marcha atrás y sale por la C.
8. «¿Cuántas calles te sabes TÚ sin GPS? ¡Comenta!» El dron va con el camión hasta la casa y el agua la apaga.
9. La oferta: la lona cae a tramos por la pared de al lado. 10. «¡MÁNDASELO…!» El avión de papel vuela a la azotea: el vecino y las vueltas, otra vez.

## El dron: un solo vuelo, una vuelta entera (−360°)
180° (de cara al vecino) → cae con el camión y va pegado a la cabina → por encima del techo azul hasta la terraza → media órbita alrededor de ella (52° → −32°) → entra por encima de su brazo hasta el móvil (≈56 % de la altura, un poco a la izquierda: a la derecha se ve fallar al camión) → sale por encima del móvil detrás del camión → la casa → la pared de la oferta → la azotea. El último fotograma enlaza con el primero.

## Lo que ha costado (para la próxima)
- La curva del dron (Hermite) **retrocede antes de un acelerón**: en 22,9 se metía dentro de ella. Se arregla con poca `calma` (0,25) en la clave de antes del salto.
- El giro al soltar el camión iba a 225°/s: repartido en tres claves se queda en 125.
- La pintura roja al sol de frente se ponía rosa: más áspera y casi sin brillo. Las hojas de los árboles a contraluz, blancas: fuera el brillo (`luego` en ciudad_mat.js).
- La llama del primer fotograma depende del reloj del fuego (casa.js: `reloj: c + 41`): con otra fase se queda en nada.
- El cuello de la camiseta del vecino se pinta en la cabeza (`tela` en hombre_cara): tiene que ser el mismo color que la ropa.

## Módulos
ciudad.js (plaza, edificios, árboles, coches) · casa_muros.js y casa.js (la casa, el fuego) · camion_puesto.js y camion.js · agua.js (el cañón) · vecino.js · dotacion.js (las dos cabezas de la cabina) · mesa.js, libro.js, movil.js, movil_app.js · ella.js · gente.js · lona.js · rotulos.js · camara.js · contacto.js. Sonido: tiempos_sfx.mjs + sfx_track.py. `node comprueba_voz.mjs` tiene que decir AGUANTA con la voz de verdad.
