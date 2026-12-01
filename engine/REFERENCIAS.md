# Referencias de estilo (Javi, 1-12-2026): cómo están hechos los vídeos que funcionan y cómo lo aplicamos

Javi mandó tres grabaciones de reels que se ven mucho y pidió estudiar «cómo se generan, la fluidez, el movimiento de cámara, lo realistas que son
las piezas y objetos, cómo muestra el mensaje» para aplicarlo **a partir del vídeo siguiente al del chip** (`projects/chip_euv/`).
Medidas sacadas de los propios vídeos (fotogramas a 30 por segundo, puntos de imagen seguidos de un fotograma al siguiente).

## Las tres referencias
1. **«Disciplina contra talento»** (olidark01, 283 mil me gusta). Muñecos blancos planos, muy simples (cabeza redonda, brazos gruesos), dentro de un
   escenario casi real (estadio de noche, focos, gradas con público, desenfoque de fondo). Etiquetas pequeñas pegadas a los personajes
   («• DISCIPLINE», «• TALENT»): la idea se entiende sin leer subtítulos. Cámara **casi quieta** (acercamiento/alejamiento ≤ 3 % por segundo, desplazamiento
   ≈ 0,02 anchos de pantalla por segundo): lo que se mueve son los personajes. Dos cortes secos en 6,6 s, siempre en un cambio de idea (estadio → habitación
   oscura con lámpara cálida, el mismo muñeco estudiando solo).
2. **«Si te secuestran, grita fuego»** (inframundo3d, 706 mil me gusta, 62 mil envíos). 3D sencillo y limpio, de noche. La cámara se acerca a la puerta
   abierta de la furgoneta hasta que **el cuadro queda negro** (0,4 s de oscuridad con un brillo rojo mientras acaba la frase) y **corta en la oscuridad**
   a la fachada de un edificio justo cuando empieza la frase siguiente («Primero,»): no se nota el corte. Las palabras clave son **objetos 3D dentro de la
   escena** que hacen la acción («¡AYUDA!» azul con ondas que nadie atiende; «¡FUEGO!» naranja y se encienden las ventanas). Cámara quieta o a la deriva
   (≤ 2 %/s) y **un solo empujón fuerte por idea** (≈ +50 % por segundo durante ≈ 1 s) que luego frena despacio (−10 → −3 %/s). Subtítulos arriba, letra
   fina, frase en gris claro y **la palabra que suena en blanco con un recuadro**.
3. **Porsche 911 GT3** (alyxianews y danibons). **Estudio blanco** (todo en blancos y grises, sombras suaves de contacto, modelos realistas tipo catálogo).
   La cámara vuela a través del motor despiezado (rótulo fino con línea: «CIGÜEÑAL»), las piezas **se montan solas** hasta formar el coche (transformación
   continua, sin corte), el título se **escribe letra a letra** en letra de máquina de escribir («PORSCHE 911 GT3») y la cámara rodea el coche (giro
   ≈ 15–30 ° por segundo) hasta frenar; luego un **contador grande** sube en directo («148 → 150 VUELTAS / SEGUNDO») con el motor girando despiezado.

## Lo que tienen en común (las reglas que aplicamos)
1. **Cámara tranquila por defecto**: quieta o a la deriva lenta (≤ 3 %/s de zoom, ≤ 0,03 anchos/s). El movimiento lo ponen los objetos que cambian.
2. **Un acento por idea**: un empujón decidido (≈ 1 s, ≈ +50 %/s) o un giro alrededor del objeto, con **frenada suave** al final; nunca varios a la vez.
3. **Transiciones que no se notan**: (a) la cámara entra en algo oscuro (una puerta, un tubo, una ventanilla) y se corta **en la oscuridad**, en el límite
   entre dos frases; (b) **montaje/despiece**: las piezas vuelan a su sitio y forman el objeto siguiente; (c) corte seco solo en un cambio de idea.
4. **Un protagonista grande y claro**, pocas cosas en pantalla, fondo que se entiende al instante (un sitio real reconocible o un estudio liso).
5. **El mensaje dentro de la imagen**: la palabra clave como objeto 3D con luz propia que hace algo (no solo en el subtítulo), etiquetas «• NOMBRE» pegadas
   a lo que importa, títulos que se escriben letra a letra, números grandes que suben en directo (contadores).
6. **Realismo de producto**: materiales creíbles, sombras de contacto suaves, desenfoque de fondo; o, si los personajes son simples, el escenario realista.
7. **Cada frase con su imagen estable**: lo que se dice se ve mientras se dice; la imagen no cambia a mitad de frase salvo para enseñar lo que se nombra.

## Cómo lo aplicamos en nuestro motor (para el vídeo siguiente al del chip)
- **Cámara**: claves con tramos de «quieto/deriva» y un único acento por frase (empujón con `eo` al llegar, sin rebote). Velocidad máxima: comprobarla
  midiendo la vista previa con el mismo método (ver abajo) antes del render bueno.
- **Transición por oscuridad**: el objeto oscuro tapa el cuadro ≥ 0,25 s y el cambio de zona va justo ahí (como ya hacemos con `prevT` para que el
  desenfoque de movimiento no cruce el corte).
- **Montaje/despiece reutilizable**: generalizar `machineAssembly` (`projects/chip_euv/web/src/27_crates.js`) a cualquier grupo (piezas con dirección
  de despiece y retraso propio) para «se monta / se desmonta / se convierte en».
- **Texto 3D con luz** (palabras clave que actúan), **etiquetas «• NOMBRE»** con línea a la pieza, **título letra a letra** (máquina de escribir) y
  **contadores** (ya hay `neonSign`/`neonDraw` en `projects/chip_euv/web/src/22_machine.js`).
- **Ambiente «estudio blanco»** para explicar aparatos (fondo claro, sombras de contacto, luz de caja grande) además de los fondos oscuros.
- **Subtítulos**: probar la variante de la referencia 2 (frase en gris claro, palabra que suena en blanco con recuadro) frente a la Impact actual;
  decide Javi.
- **Medir antes de entregar**: el mismo análisis (cortes y velocidad de cámara por medio segundo) sobre nuestra vista previa, comparado con estas cifras.

Medición (para repetirla sobre cualquier vídeo): fotogramas a 30 fps recortando la interfaz de la app, puntos ORB entre fotogramas seguidos y
`cv2.estimateAffinePartial2D` → zoom (% por segundo), desplazamiento (anchos por segundo) y giro (° por segundo); cortes = diferencia media > 4 × mediana.
