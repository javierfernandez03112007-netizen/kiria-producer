# Plantilla «Pregunta del día» (Bomberados, formato 3)

Vídeo 2D de 20–30 s: intro propia de cada pregunta → enunciado + 4 opciones a la vez → cuenta atrás de 5 s →
«¿A, B, C o D?» → «La respuesta, en la descripción» → placa BOMBERADOS + «Pruébala gratis 5 días».
Chispas de fuego realistas por detrás, subtítulos Impact palabra a palabra, 1080x1920 a 60 fps.

## Pasos (≈ 20–30 min por vídeo)

1. `projects/bomberados_<nombre>/` con `pregunta.json` (enunciado, opciones, correcta, fuente, cues, voz, subs_key,
   portada), `script.txt` (guion), `script_tts.txt` (para ElevenLabs, números y letras escritos como se dicen),
   `web/index.html` (copia de otro proyecto) y `web/node_modules` → `../../fp_carrera/web/node_modules`.
2. La voz (Danny) en `assets/voz_original.mp3`: la manda Javi o se genera con la API
   (`python3 bomberados/plantillas/pregunta/elevenlabs.py voz projects/<p>`, que además deja `asr_original.json` con los
   tiempos exactos de ElevenLabs; luego comprobar con `asr.py` que dijo todas las palabras y con el acento bien).
3. `python3 bomberados/plantillas/pregunta/asr.py projects/<p>/assets/voz_original.mp3 projects/<p>/asr_original.json`
   (solo si la voz la manda Javi)
4. `python3 bomberados/plantillas/pregunta/ajustar_voz.py projects/<p>` → `assets/voz.mp3` + `tiempos.json`
   **De una vez (10 s), cuando llega la voz de Javi: `bomberados/plantillas/pregunta/voz.sh projects/<p> <su mp3> --tempo auto`**: pasos 3 y 4, elige el
   tempo, mide la venta, iguala las frases bajas y pasa `revisar_cues.py` y el `comprueba_voz.mjs` del proyecto si lo tiene.
   **Si el final va justo** (la última frase muy deprisa: la oferta dura poco o la bajada del dron marea), en `video.json`: `"counts": { "9": 0.2 }` mete un respiro
   de 0,2 s antes de la frase 11 (se cuenta desde 0), y `"cola": 1.7` alarga lo que dura el vídeo después de la voz (1,2 si no se dice). Probar varios a la vez
   con `comprueba_voz.mjs` (`COLA=1.7 node …`) y quedarse con el más corto que aguante.
5. `bomberados/plantillas/pregunta/render.sh projects/<p>` → `out/frames` (≈ 8 min, 4 procesos)
6. `python3 bomberados/plantillas/pregunta/compose.py projects/<p>` → `out/<p>.mp4`
7. `python3 bomberados/plantillas/pregunta/portada.py projects/<p>` → `out/portada.jpg`, `out/portada_grid.jpg`
   Si el titular tapa una cara o algo que hay que leer: `bomberados/plantillas/pregunta/foto_portada.sh projects/<p> 0.87 42` hace otra foto con la cámara más abierta y el cuadro más bajo
   (`out/foto_portada.jpg`; en `video.json`, `"portada": { "foto": "out/foto_portada.jpg", "tam_etiqueta": 80, … }`). Se puede hacer ANTES de tener la voz. Mirarla también a 180 px de ancho: es como se ve en el perfil.

**Con el mp4 terminado:** `final.sh <proyecto>` (tamaño, volumen, pico, huecos de audio) y `cortes.py <mp4>` (saltos entre fotogramas, tramos quietos y enlace). No montar con el navegador abierto: `compose.py` guarda fotogramas en memoria (5–10 GB).

**Borrador en movimiento sin gastar en las máquinas de render:** `bomberados/plantillas/pregunta/borrador.sh projects/<p> <carpeta>` (540p, 30 fps, 2 procesos: ≈ 7 min para 35 s; `VOZ=1` le pone la voz).
Deja el mp4, tiras cada 0,1 s y el movimiento por segundo (por debajo de 2,5 el dron parece parado) y dice si el final enlaza con el principio. Hacerlo SIEMPRE antes de pedir la voz o el render final (30 dic).

**Qué mirar en las tiras del borrador** (lo que ha salido hasta ahora):
- *El final no enlaza con el principio*: pon juntos el último fotograma y el primero y mira las CABEZAS, no solo la cámara (2 ene, polipasto: ella miraba abajo y, un fotograma después, a cámara). A los cuerpos se les pasa siempre `C.pon(P, q, c)` con `c = S.cuento(t)`, nunca `t`.
- *Subtítulo encima de una cara que actúa*: pon los subtítulos sobre las fotos (`compose.py … --test`) y, donde la tape, baja el encuadre (el ancla de esa clave, 170 px más abajo) y sube esas frases con `"subs_y": { "2": 244 }`. Si solo la tapa en media frase, una lista: `"2": [[0, 244], ["y2", 345]]` (segundos o nombres de `cues`: desde ahí, esa altura).
- *El dron cabecea justo antes de un giro fuerte* (en «saltos mayores» sale un ×2 donde no pasa nada): la curva se pasa de largo hacia el otro lado. Se quita con `calma` 0,15 en la clave de antes del giro o, si el tramo va a paso constante, con la penúltima clave pegada a la última (0,25 s antes) y `calma` 0,25–0,3 en la última (2 ene, `projects/bomberados_nadar/web/camara.js`).
- *La oferta parece una foto* (movimiento por segundo < 2,5): que el dron se acerque un 8 % sin parar mientras se lee el precio, y más viento en la lona.
- *Rayitas claras en la frente* con el sol bajo: se cuela por la rendija del ala del casco. Un casco invisible que solo da sombra (`tapaluz` en `projects/bomberados_nudos/web/persona.js`).
- *Lo que se nombra se sale del cuadro* (la punta de la cuerda): proyéctalo con la cámara en cada fotograma y acorta su camino; mover el dron para perseguirlo marea.

Pruebas rápidas: `PROJ=projects/<p> FPS=60 node bomberados/plantillas/pregunta/capture.mjs projects/<p>/out/test 1,5,9`
y `python3 bomberados/plantillas/pregunta/compose.py projects/<p> --test 1 5 9` (con subtítulos) o `--sfx`.
Si el vídeo ya está montado y solo cambia el SONIDO (voz retocada, un efecto, la mezcla) con los mismos tiempos: `compose.py projects/<p> --audio`
rehace voz y efectos sobre el mp4 en ≈ 10 s y la imagen queda idéntica bit a bit (26 dic, «Pavo real»).
Cámara que no roce a nadie (escenas 3D, antes de renderizar): `node bomberados/plantillas/pregunta/camcheck.mjs projects/<p>` → los tramos en que algo a menos de 1,4 m tapa más del 12 % de la pantalla (necesita `window.DBG` con scene, cam, THREE y update).

## Intros que hay (`"intro"` en pregunta.json)

- `reduccion`: manguera estrangulada con chorro → reducción en corte con cotas Ø y manómetro con «?» (cues `manometro`, `d1`, `d2`).
- `respiracion`: pulmones de brasa que respiran → sello «EXAMEN OFICIAL» (cues `sello`, `albacete`, `anio`) →
  monitor «FR ? rpm» con la onda (cue `fr`).

Cues comunes: `enunciado`, `opciones`, `cuenta` (empieza la cuenta atrás), `letras` (A, B, C, D), `descripcion`,
`marca`, `prueba`. Cada cue es `[palabra, nº de aparición, nº de frase]`.
Opcionales: `"examen"` (rótulo rojo bajo la marca en el HUD), `"resaltar"` (palabras del enunciado en oro).

## Fondo «carretera» e intro «pas» (`carretera.js`, Nº 4)

`"fondo": "carretera"` + `"intro": "pas"` en pregunta.json y, en `web/index.html`, cargar `carretera.js` DESPUÉS de
`scene.js`. Escena 2D con perspectiva real (focal 1.400 px): POV de noche bajo la lluvia a 72 km/h, relámpago en el primer
fotograma, aviso ⚠ con la distancia, frenazo con cabeceo y ABS (cue `accidente`), coche accidentado (malla de caras
proyectadas, luna rota, piloto roto, vapor, cristales), chip «1 HERIDO» con ECG y la grúa de cámara que sube (cue
`herido`), pulso rojo en `instinto`, intermitentes al ritmo de la cuenta atrás y la lluvia que se convierte en brasas en
`marca`. Render ≈ 1 fotograma/s con 4 procesos (25 s → ≈ 25 min).
Sonido: `compose.py` usa `assets/sfx/*.mp3` (efectos de ElevenLabs) y `sfx_track_pas`; `"mezcla": {"sfx": 1.0, "ganancia": 1.1}`
(«ganancia»: dB sobre la mezcla final, para quedar en ≈ −15,5 LUFS con una voz muy dinámica).

Otras opciones nuevas de pregunta.json: `"ey"` (altura de la tarjeta del enunciado), `"iconos"` (phone, cross, shield,
exit: icono tras la letra), cue `"comenta"` (las letras se vuelven bocadillos), `"portada": {"desfase": 2.1}` (fotograma
de la portada, en s tras las opciones).

## Momentos de venta (regla de Javi): lo más destacado del vídeo

La llamada a compartir («mándaselo / compártelo con tu compañero de oposición»), «¡Bomberados!» y «¡Pruébala gratis cinco
días!» tienen que sonar más fuertes, con más ímpetu y más claras que todo lo demás (gancho incluido) y algo más pausadas:
- Voz: indicaciones de ímpetu en `script_tts.txt` (eleven_v3), pausa «…» antes de «¡Bomberados!», mayúsculas en la palabra
  clave. Comprobar cada toma con `python3 bomberados/plantillas/pregunta/medir_voz.py projects/<p> [--toma <dir>]` → «OK».
- Mezcla: `"realce": ["compartir", "marca", "prueba"]` en pregunta.json → `compose.py` sube la voz +3 dB y baja los
  efectos −8 dB en esas frases (rampas de 80 ms).
- Imagen: el golpe más grande del vídeo en esos momentos (zoom, destello), sin nada que compita.

## Fondo «escritorio» e intro «leyes» (`leyes.js`, Nº 5)

`"fondo": "escritorio"` + `"intro": "leyes"` y, en `web/index.html`, `leyes.js` DESPUÉS de `scene.js`. Escritorio de opositor
de noche con flexo: caen cuatro libros (`"libros": [["LEY", "2/1985"], …]`, con la letra de cada opción), un cepo de acero se
cierra en el cue `trampa`, un rotativo se enciende en `civil0`, la cámara sube en `enunciado`, un sello DEROGADA baja en
`derogada` y flota de libro en libro con la cuenta atrás sin posarse (no da la respuesta), y los libros arden en `marca`.
`"cuenta_pos": [x, y, r]` coloca la cuenta atrás (aquí a la derecha, para que se vea el sello). Sonido: `sfx_track_leyes`
con `_tramo()`: cada efecto se recorta o se repite para que acabe justo cuando acaba su imagen.
Otras opciones: `"compartir_a"` (a quién va el avión de papel) y el golpe visual de los momentos de venta (`"realce"`).

## Formato 9 «Explicado en 30 s»: escena «tetraedro» (`tetraedro.js`, vídeo medio del 5 nov)

`video.json` con `"formato": "tetraedro"` y, en `web/index.html`, `tetraedro.js` DESPUÉS de `scene.js` (sustituye `renderAt`).
Pizarra de clase pintada una vez (`makeBoard`): triángulo de tiza que arde como una mecha en el primer fotograma (rastro de
llamitas, chispas, cámara que se abre), llama central (`flame`), el triángulo se despega en 3D (`proj`, giro yaw/pitch) con
una cuarta esquina «?», insignias con icono (`badge`: tronco, O₂, termómetro, cadena), extintor con nube de polvo
(`extinguisher`, `powder`), anillo de eslabones de fuego que se encienden unos a otros y se parte (`ringScene`),
tetraedro 3D con caras de cristal que gira, encuesta TRIÁNGULO / TETRAEDRO que se vuelve bocadillos y estallido en brasas
antes de la placa. Cues: ver `projects/bomberados_tetraedro/video.json`. La línea de tiempo `TT` (en `ttInit`) es la que
tiene que repetir `compose.py` para los efectos.

## Tiempos provisionales (para hacer la escena mientras Javi graba)

`python3 bomberados/plantillas/pregunta/tiempos_prov.py projects/<p>` → `tiempos.json` repartido por sílabas (≈ 6,3 sílabas/s;
las frases de venta a ≈ 5). Con la voz de verdad, `asr.py` + `ajustar_voz.py` lo sustituyen.

## Render con el grupo fijo de máquinas de ayuda (Javi, 3 nov: abrir las necesarias, pero SIEMPRE las mismas)
- Máquinas: sesiones «Bomberados · render 1/2/3» (etiqueta `bomberados-render`, modelo Sonnet), creadas una vez y
  reutilizadas en todos los vídeos (identificadores en `bomberados/MEMORIA_BOMBERADOS.md`). Cada una sube a su rama
  `render-bomberados-m1/m2/m3` (un solo commit huérfano que se sobrescribe en cada vídeo: las ramas no crecen).
- Antes de mandar trabajo: el proyecto tiene que estar subido a master (las máquinas renderizan ESE commit). Lo que no
  está en el repositorio lo genera `projects/<p>/preparar.sh` (fotogramas de una grabación, `npm install three`…);
  la fuente Impact la copia o la baja el propio `render_trozo.sh`.
- Reparto: N = fotogramas totales (60 fps); esta máquina hace un trozo con capture.mjs --range y a cada máquina se le manda
  por `send_message`: «render projects/<p> A B <commit>». Ellas ejecutan, siempre con la versión de master del script y
  sin tocar su copia (renderizan en `~/render-wt`):
  `git fetch -q origin master && bash <(git show origin/master:bomberados/plantillas/pregunta/render_trozo.sh) projects/<p> A B 4 render-bomberados-mX <commit>`
  y contestan «hecho …».
- Aquí: `ESPERA=<nº de trozos> REV=<commit> recoger_trozos.sh projects/<p>` (en segundo plano: espera a que estén todos
  los trozos de ese commit) → fotogramas en out/frames → `compose.py`.
- Calidad: el trozo (crf 12) vuelve a fotogramas con ≈ 46 dB de PSNR y desvío de color < 0,1 niveles: no se nota el corte.

## Calidad máxima y comprobaciones (desde el 25 dic, «¡Ni una gota!»)
- **Cues**: `python3 bomberados/plantillas/pregunta/revisar_cues.py projects/<p>` (cada cue con su instante; sale con 1 si falta una palabra).
- **Rótulos**: `node bomberados/plantillas/pregunta/revisar_rotulos.mjs projects/<p>` (≈ 1 min, sin pintar el 3D): zona de subtítulos,
  márgenes y solapes de todo el vídeo. La escena tiene que exponer `DBG.RH` y los rótulos apuntarse en `RH.registro` (ver
  `projects/bomberados_centrifuga/web/rotulos.js`).
- **Un rótulo quieto delante de gente que se mueve** tapa caras a mitad de su tiempo, no al entrar (2 ene, «COMENTA» en `projects/bomberados_nadar`): mira el trozo cada 0,25 s en calidad final y, si una cara llega hasta él, que el rótulo se aparte al mismo paso que el dron (`462 - 98 * u`).
- **Subtítulos sobre la escena**: van a y = 330. Nada con letras claras (el letrero del camión, un cartel) puede pasar por y 250–420: en esta
  escena BOMBEROS estaba en el cajón rojo y chocaba con ellos de 10,9 a 21 s; ahora va en la persiana y sube con ella. Se comprueba pintando los
  subtítulos sobre fotogramas de prueba: `compose.py projects/<p> --test t1 t2 …` (usa out/test/fNNNNN.jpg).
- **Parpadeos**: `python3 bomberados/plantillas/pregunta/parpadeo.py <trozo.mp4> <primer fotograma> <salida.jpg>`: enciende las piezas quietas
  que tiemblan (dos caras en el mismo plano). Se mira con los trozos de la primera pasada, antes de la definitiva.
- **Papeles que se ordenan en un tomo**: cada folio llega ya PLANO (si aún está curvado al posarse, cruza a los demás y se ven medias páginas) y
  la cara del bloque enseña la misma página que el último folio, 1,5 mm por detrás (`projects/bomberados_centrifuga/web/folios.js`).
- **Pico real**: se mide con `ebur128=peak=true` sobre el mp4 (el AAC sube el pico). Si pasa de −1,2, `"mezcla": {"limite": 0.794}` en
  video.json (por defecto 0,841): aquí pasó de −1,0 a −1,6 dBTP con la misma sonoridad.
- **Portada**: "baja" (px), "tam" (tamaño del titular) y "oscurecer" de 0 a 1, en video.json → "portada".
- **Probar sin recargar**: `PROJ=projects/<p> node bomberados/plantillas/pregunta/laboratorio.mjs <salida> 1 '[{"n":"a","t":0.5,"js":""}]'`.
- **Taller** (lo más rápido para montar una escena): `PROJ=projects/<p> PR=0.4 node bomberados/plantillas/pregunta/taller.mjs 7801 <salida> &` deja la escena cargada y por `curl` saca fotos en ≈ 0,5 s, recambia solo el módulo que se toca y, con `"caras"`, dice cuándo queda una cara debajo de los subtítulos (necesita `DBG.recarga`, `DBG.update` y `DBG.P` en `<video>_real.js`: modelo, `projects/bomberados_polipasto/web/polipasto_real.js`).
- **Hojas de fotogramas** (desde el 26 dic, «Pavo real»): `PROJ=projects/<p> bash bomberados/plantillas/pregunta/tira.sh <carpeta> <salida.jpg> 0.35 8 236 t1 t2 …`
  pinta esos segundos con 3 navegadores a la vez (27 ≈ 1 min) y hace la hoja; `hoja.py <carpeta> <salida.jpg> [columnas] [ancho]` para otras fotos.
- **Borrador en movimiento**: con `"supermuestreo": 1` las 15 máquinas tardan ≈ 5 min en el vídeo entero. `recoger_vivo.sh projects/<p> <commit> 0 <N>`
  guarda los trozos según llegan y acaba con LISTO; `compose.py` con `VOZ=<un mp3 en silencio>` lo monta sin voz; `saltos.py projects/<p>` dice en qué
  segundos hay un corte, un destello o un fotograma repetido. Después se revisa con los ojos (gancho, movimiento, bomberos, rótulos y sonido) y
  se corrige ANTES del render bueno: en «Pavo real» salieron así 20 avisos que en fotos sueltas no se habían visto.
- **Cambiar la cámara con el render en marcha**: `node bomberados/plantillas/pregunta/difcam.mjs projects/<p> <commit del render>` dice qué fotogramas cambian; se piden solo esos con el commit nuevo y se ponen
  encima de los otros (`ffmpeg … -start_number A out/frames/f%05d.jpg`) cuando el primer recogedor haya dicho LISTO.
- **Tirones**: `tirones.py projects/<p>` (15 s, sobre out/frames) avisa de lo que da un salto suelto en UN fotograma aunque la cámara vaya suave.
  Pasarlo en el BORRADOR y antes de entregar: en «Le cortan el agua» el bombero estaba congelado y daba cuatro tirones, y ninguna revisión a ojo lo vio.
- **Supermuestreo**: `"supermuestreo": 2` en video.json. capture.mjs pone `window.SS` solo en el render final (`--range` a tamaño real) y en la
  portada; la escena hace `renderer.setPixelRatio(PRX * (window.SS || 1))`. Rejas, hojas, bandas y bordes salen limpios. Cuesta ≈ 2,5 veces más.
- **Codificación**: `"calidad": {"crf": 18, "maxrate": "10M", "bufsize": "20M"}` en video.json (por defecto, 20 y 8M).
- **Procesos por máquina** (`projects/<p>/procesos`), medido con el doble de resolución en 3 máquinas cruzadas, 12 fotogramas: 2 → 97 s, 3 → 86 s,
  4 → 86 s. Con trozos largos, 4.
- **Tono de película**: `renderer.toneMapping = THREE.ACESFilmicToneMapping` (exposición 1,0) quedó más de foto que Neutral y AgX; con él, la luz
  ambiente a 0,3 para que el fuego mande.
- **Lo rojo y lo verde a pleno sol** (2 ene, «La rotonda»): con ACES, un rojo muy iluminado se vuelve SALMÓN, y lo mate coge un velo blanco. Se arregla en el
  material, no en la luz: tope a la luz directa (a partir de ahí sube cuatro veces más despacio) y casi sin brillo directo (`polvo(m, k, clave, tope, esp)` en
  `projects/bomberados_rotonda/web/camion.js`; en las hojas, `luego` de `viste`, en ciudad_mat.js). Míralo en la hoja de fotos: el mismo camión a la sombra y al sol.
- **El dron** se escribe con curvas (Hermite) y **retrocede antes de un acelerón** o da un latigazo al girar: poca `calma` (0,25) en la clave de antes y el giro
  repartido en dos o tres claves. Más de 150°/s se ve como un corte; `comprueba_voz.mjs` lo mide tramo a tramo.
- **El fuego del primer fotograma** depende de su reloj: prueba varias fases con fotos y quédate con la que alarma (`reloj: c + 41`), y otra para la portada.
