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

## @speedy_devv (Javi, 3-12-2026: «mira cómo hacen ellos las cosas»)
Instagram no deja ver nada sin iniciar sesión (ni con navegador). Lo que sigue sale de lo que escribe el propio autor (Hugues, @speedy_devv) en
medium.com y getkeyframes.com (leído el 3-12; él vende su carpeta de instrucciones, así que sus cifras son suyas) y del resumen de postiz.com.
- **Formato desde el 28-9**: sin presentador; **una voz explica UNA cosa**, el subtítulo la sigue palabra a palabra y debajo todo es dibujo animado
  **del objeto, la interfaz y los números de verdad**, sin cortes. Hecho con Claude Code + Remotion. Mediana de vistas: de 3.075 a ≈ 70.000.
- **Tema**: algo que el que mira **toca cada día** y cuya **explicación obvia es falsa**. Sus éxitos: la pantalla táctil (por qué nota un dedo y no
  un bolígrafo: 13,5–18 M), el teclado del móvil (cómo aciertas teclas más pequeñas que tu pulgar: 10 M), la batería del portátil (1,7 M). Un
  vídeo de Cloudflare Workers, igual de bien hecho, se quedó en 244: «la materia pone el techo».
- **Primer fotograma (0,3 s)**: el objeto ya en pantalla y moviéndose, con un contraste que se nota en la propia mano («un roce del dedo funciona;
  un bolígrafo apretando, no»). Nada de título, logo ni fondo vacío.
- **Ritmo antes que aspecto**: la imagen cambia **en la palabra que nombra la idea** (ni antes ni después): una frase del vídeo de la pantalla lleva
  seis imágenes («cristal», «rejilla», «filas», «cruces», «carga», «comprueba»). Nada se queda quieto mientras habla la voz. **Primero la voz** y
  luego todo encajado en ella.
- **Lo de verdad, redibujado** (la página, la pieza, la interfaz real), no iconos ni rectángulos con brillo. Fuente para cada dato y revisión de
  cada fotograma («un dibujo puede estar mal y parecer bien»).
- **Duración**: 78–127 s; la gente se queda 30–47 s de media (el de 13,5 M: 30,5 s de 84).
- Otras cuentas del mismo tipo (postiz.com, 16-11): neuronvisuals (monigotes blancos sobre negro, 8–16 s sin voz, dos etiquetas tipo
  «PERFECTIONIST / ACTION TAKER», el que gana se vuelve amarillo al final: 265 M de vistas), charles.zhengg (explicaciones en 3D: cómo funciona
  internet, cómo sabe tu móvil dónde estás), scroll.engineer (tecnología de cada día, 1–3 al día), zackdfilms (3D «cómo funciona»).
- @alyxianews: solo conocemos el reel del Porsche (arriba, referencia 3). Para estudiar más, Javi puede mandar grabaciones de pantalla.

