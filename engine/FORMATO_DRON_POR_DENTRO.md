# Formato «dron por dentro de una noticia» (2-1-2027)

Lo pidió Javi: «explicamos el proceso y todos los pasos, explicado técnicamente, con sonidos enganchantes, movimiento de cámara tipo dron y mostrando las cosas por dentro», y que el arranque sea un mensaje impactante.
Plantilla: `projects/dgt/` («El hacker de la DGT», 57,2 s, español). Sirve para contar un suceso real que nadie vio: un ataque, un fallo, una estafa, un apagón.

## Qué es
Una sola toma con la cámara como un dron de carreras que entra en las cosas y sale por el otro lado. Cada paso del suceso es un SITIO distinto y cada sitio cambia de escala: la prensa → el cañón de matrículas → la placa de un
ordenador como una ciudad de noche → el cilindro de puertas → dentro de una cerradura → la escotilla del chat → el archivo → los coches a oscuras → el enchufe → la calle → el móvil. Nunca hay corte: el dron pasa por un agujero
(el ojo de la cerradura, el agujero de la matrícula, la «O» de un letrero, la mirilla) y ese agujero es la unión entre dos escenas.

## Lo que lo hace enganchar
- **El dato del gancho, estampado en el primer fotograma** (una prensa que clava «21 AÑOS» al rojo, con chispas). Ni título ni saludo.
- **Un solo objeto para todos los rótulos**: aquí, matrículas. Caen, se clavan con su golpe, las letras se enfrían y se quedan en el sitio como señales de tráfico. En otro tema será otro objeto (tickets, sellos, pantallas de andén).
- **Un color por personaje** y siempre el mismo: ámbar la IA, azul la máquina, rojo el fallo y la alarma, verde cuando encaja. Se entiende sin leer.
- **Lo técnico se ve hacer, no se dice**: «lee el error, lo corrige y repite» es una llave que no entra, un láser que mide qué pin falla, dos cortadores que la tallan otra vez y 27 clics cada vez más rápidos.
- **La promesa al principio y la respuesta al final** («su error… tú también lo cometerías»), y el cierre con algo útil para mandar a una persona concreta.

## Sucesos reales: reglas
Presunto hasta que haya sentencia; sin nombre, nacionalidad ni familia; sin el nombre de la herramienta; nada que sirva para repetirlo (puertas y llaves, no instrucciones); sin logos reales; lo que no es oficial se dice «según la
investigación»; si un número viene de otro caso, que la frase lo diga («con una IA así»). Datos inventados que no puedan ser de nadie: matrículas con vocales, IP 203.0.113.x, dominios `.example`. Mirar la noticia otra vez antes de publicar.

## Cómo se hace (todo gratis, en la máquina del chat)
1. Voz → `out/voz/palabras.json` → `blender/plan.py`: el reloj. Cada escena tiene el suyo y `Reloj` lo estira para que cada suceso caiga en su palabra.
2. Una escena por archivo en `blender/` (`monta()` y `pon(O, t)`, siempre función del instante). `prueba.sh escena nombre t1,t2…` enseña una hoja en segundos.
3. `cruza.py escena` mira si algo se atraviesa **sin decirle las piezas**: lo que se mueve igual es una pieza. Antes de dibujar.
4. `cola.py` (dibuja) + `piloto.py` (mide, pide lo que falta y monta). ≈ 6 s por fotograma si no hay nada más en marcha; con pruebas a la vez, el doble: **mientras dibuja, probar lo justo**.
5. `sonido/musica.py` y `sonido/sonido.py`, con las horas que salen de la escena (`blender/horas.py`), no a ojo.
6. `compose_dgt.py`: tres tablas por instantes, sin volver a dibujar nada: `OBT` (obturador), `LUZ` (exposición) y `TOPE` (largo de estela).

## Aprendido
- **Volar pegado a una pared con dibujos la convierte en rayas.** Dos causas: (1) lo que roza la cámara la cruza antes del fotograma siguiente y su movimiento salía disparado (arreglado en `engine/intermedios.py`, `_roza`: la ley exacta
  de lo que avanza recto); (2) con el obturador normal (.5) la estela mide 150 píxeles. En el tramo del vuelo, obturador .08: se leen las matrículas al pasar y da más sensación de velocidad.
- **El enjambre, con obturador .2:** con .5 las estelas tapan lo que hacen los agentes.
- **Un rótulo que se ve menos de medio segundo** (una matrícula en el suelo al entrar volando): obturador .14 y media exposición menos en ese instante; con .5 y luz plena era una mancha blanca. Las hojas sueltas, con .22.
- **Los subtítulos se apartan** si detrás hay un contador o un rótulo que hay que leer: tabla `APARTA` de `compose_dgt.py` (hora de entrada del trozo y altura).
- **Lo muy desenfocado que pasa cerca salía con los bordes desmigados** en los fotogramas construidos: arreglado en `engine/intermedios.py` (`_calma`, puesto por defecto). Al acabar, `engine/dientes.py out/partes out/pel` señala en 40 s
  los pocos que haya que dibujar; se piden en `cola.txt` y `compose --parche` solo rehace esos.
- **Adelantar en la cola los fotogramas que bloquean una escena larga** (con uno solo pendiente no se puede montar) y mirar cada escena montada en una hoja de miniaturas: se ve todo de un vistazo, también lo oscuro.
- **Lo que no se puede inventar entre dos dibujos** (pedirlo a mano en `out/pel/cola.txt`): chispas desenfocadas (salen comidas y a medio brillo), un láser o un haz que barre, y el primer fotograma de algo que arranca de golpe (una
  palanca). Las chispas nítidas sí salen bien. Y bajando pegado a un cable que se ilumina, sin desenfoque (`OBT` .02): si no, aparece una rejilla.
- **Una bandada no va en círculos al azar**: se pisan unos a otros y atraviesan lo que sobresale. Repartirla en filas con su sitio fijo y un vaivén pequeño; comprobar con `cruza.py`.
- **De noche hay que subir la luz** en el montaje (+0,45) donde no haya nada claro en el cuadro: a pleno día, en un móvil, se pierde.
- **Sonido:** lo que lleva el peso son golpes grabados (`engine/sonidos/`). Un grave calculado fuerte convierte una prensa en un bombo; un zumbador, un zumbido o una gota sintética suenan a videojuego barato. Cada sonido suelto se
  puntúa con CLAP antes de ponerlo.
- **El escalón de 0,2 s en negro** entre dos mundos (pasar por el agujero y que se enciendan las luces) funciona como pestañeo; más largo ya es un parón.
