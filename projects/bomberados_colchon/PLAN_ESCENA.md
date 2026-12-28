# «¡Sale el primero… y se deja a la víctima dentro!» (anuncio de BOMBERADOS) — contrato de la escena

Reel de Bomberados (1080 × 1920, 60 fps, ≈ 33–36 s). Ficha de Adrián, LUNES 28, vídeo 2: «No basta con pensar que estás preparado». Guion: `script.txt`; datos: `FUENTES.md`. Tiempos PROVISIONALES hasta que llegue la voz.
**El molde** (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES») y lo que pide Javi: personajes REALES que ACTÚAN y aire de CINE. Un dron que no para, sin cortes, UN solo sitio que se transforma, poquísimo
texto pegado a las cosas. Tiene que parecer VÍDEO REAL grabado a última hora de la tarde, no un catálogo 3D.
**La idea** (una sola): repetir siempre lo mismo no te prepara: te aprendes el SITIO. En el simulacro, el maniquí estaba siempre en la misma esquina; hoy no, y él ha «rescatado» un colchón. Con los test pasa igual. Ponte a prueba.
**El gag tiene que entenderse en un segundo y sin sonido**: un bombero feliz con un colchón en brazos; detrás, por la puerta, la «víctima» naranja sentada en el suelo.

## 1. Qué se ve (los tiempos cuelgan de la voz: `S.T` y `S.TB`)
| Frase | Lo que pasa |
|---|---|
| 1 «¡Sale el primero… y se deja a la víctima dentro!» | **Fotograma 0**: patio de maniobras de un parque de bomberos, sol bajo y dorado. ÉL (casco amarillo, en prácticas) acaba de cruzar la meta: de cara a nosotros, sonrisa enorme, PUÑO ARRIBA y, en el otro brazo, abrazado como a una persona, un COLCHÓN ENROLLADO. Detrás, por la puerta abierta de su sala, el MANIQUÍ naranja sentado en el suelo, a pleno sol; y la VETERANA (casco rojo), de pie detrás del maniquí, señalándolo con el brazo: «¿y este?». |
| 2 «¡Ha rescatado un colchón!» | Baja la vista (`TB.mira`), coge el rollo por el canto con las dos manos (`coge`) y se le DESENROLLA hasta el suelo (`abre` → `abierto`). Mira el colchón, nos mira: «ay». La veterana se lleva la mano a la frente. |
| 3 «El maniquí siempre estaba en esa esquina. Hoy, no.» | El dron sube por encima de la sala, sin techo: se ve el serrín del suelo y UNA SENDA gastada, de la puerta a la esquina del fondo; en la esquina, un FANTASMA dorado del maniquí, sentado (`S.fantasma`), que se borra con «Hoy, no». El de verdad está junto a la puerta, con el serrín intacto alrededor. Él, abajo, tira el colchón a un lado, se baja las gafas CEGADAS (negras) y va a la puerta. |
| 4 «No sabía buscar: se sabía el sitio.» | Entra otra vez, a ciegas, por la senda de siempre (`S.andaSenda`), con las manos por delante, y pasa a medio metro del maniquí sin enterarse. |
| 5 «¿Y tú? Mismos test, mismos temas, misma rutina… ¿y te crees preparado?» | El dron baja detrás de él siguiendo la senda. Tres cápsulas caen sobre el camino gastado. Llega a la esquina, se agacha, palpa: no hay NADIE. Se vuelve hacia nosotros, con las gafas negras puestas, y se encoge de hombros con las palmas arriba (`encoge`). |
| 6 «No te conformes: ponte a prueba.» | Se sube las gafas, se levanta y sale trotando hacia nosotros; el dron sale volando hacia atrás, por delante de él, y baja detrás de un arcón rojo: encima, un móvil de pie que se ENCIENDE (`enciende`). |
| 7 «En Bomberados practicas solo, retas a otro opositor… o compites contra cinco más.» | El móvil entero (52 % del alto). Cada pantalla entra deslizándose DENTRO del aparato: modo estudio → 1 VS 1 (ruleta y 60 s) → Battle Royale (seis, en directo). Y detrás, de verdad: él solo, con una bota en su caja y su móvil; llega la veterana y planta la suya en la de enfrente: 1 contra 1; y llegan otros cuatro: seis. |
| 8 «Ahí descubres qué dominas… y dónde solo te sabías el sitio.» | En el móvil, dos preguntas. En la primera toca la A y acierta (✓ verde). En la segunda, un aro dorado marca la C, el mismo que en la sala («siempre aquí»): toca la C… ✗ rojo; se enciende en verde la B: «hoy, aquí». Detrás, él celebra el acierto y se lleva la mano a la cabeza con el fallo; los demás se ríen. |
| 9 «¿A quién retarías? Comenta.» | El dron se aparta: los SEIS levantan la vista del móvil, nos miran y nos SEÑALAN. |
| 10 «¡Bomberados! Que estudiar sea tu mayor adicción. Por 11,90 al mes.» | El dron sube por la torre de prácticas y una LONA gigante cae desenrollándose (`S.lona`): BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € · AL MES, a pleno sol. El momento más importante de la venta: se lee entera ≥ 2 s. |
| 11 «¡Mándaselo a quien se lo sabe todo!» | El dron baja a la sala: él coge el rollo en la esquina (`corre`), sale a la carrera pasando al lado del maniquí (`sale2`), la veterana lo señala… puño arriba. El último fotograma es el primero. |

## 2. Lo que ya está hecho y no se toca (lo cambia solo quien dirige)
`sitios.js` (EL MAPA, con todas las medidas y posiciones), `estado.js` (EL TIEMPO: `S`, `S.TB`, dónde está él, el colchón, el fantasma, la línea dorada, la pantalla del móvil, la lona), `camara.js`, `luz.js` (sol a 19°: `E.dir`, `E.sol`, `E.hdr`, `E.env`,
acabado de cine), `colchon_real.js` (montaje, anclas `P(nombre, t)`, decorado de cajas, el foco de obra), `index.html`, `video.json`, `tiempos.json`. Y las personas del kit, que ya funcionan: `persona.js`, `nov_*`, `vet_*`, `base.js`, `aligera.js`, `epi_electrico.js`, `movil_mano.js` (el móvil que se lleva en la mano).
Léelos ENTEROS antes de escribir (los que toquen a tu módulo). Si algo del contrato no puede ser, dilo en «avisos» con el cambio exacto que propones.
Ejes: Y arriba; las salas y la torre miran a +Z y el dron mira SIEMPRE hacia −Z (izquierda de la imagen = −X). yaw 0 mira a +Z (al dron), 90 a +X, 180 a las salas.
El dron nunca enseña lo que hay detrás de él (z > 7,2). Lo más cerca que pasa: 2,7 m de la gente, 0,25 m del móvil (se ve entero), 1,2 m de los paneles.
La luz: el sol entra por detrás del dron y por la izquierda; dentro de las salas solo da por la puerta, justo sobre el maniquí. El resto del suelo de la sala está a la sombra y lo ilumina UN foco de obra (`SIT.FOCO`; la luz la pone el montaje, el aparato lo modela `salas.js`).
**El bucle**: el principio y el final son el mismo momento. Lo que actúa al principio usa `S.cuento(t)` (… −2,8 coge el rollo … 0 primer fotograma … ; null mientras no toca), no t. De `TB.cambio` en adelante el dron solo ve la lona: ahí todo vuelve a su sitio del principio.

## 3. Módulos: `export async function makeX(THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P }) → { G, set(t, cam), … }` (se llama a `set` en este orden)
- **patio.js** `makePatio`: el suelo del patio (hormigón/asfalto gastado, con sus juntas, manchas, rodadas y la raya de META), las dos cajas de plástico (`SIT.CAJAS`), conos, una manguera enrollada, un extintor, un par de escaleras… (nada delante de él en el fotograma 0 ni en la ruta de nadie); al fondo, la nave del parque (`SIT.PARQUE`: portones rojos, BOMBEROS),
  un camión rojo asomando, valla, árboles, horizonte y CIELO (el del HDRI). Todo lo que se ve en cualquier toma, y nada más.
- **salas.js** `makeSalas`: las cinco salas de búsqueda: paneles de tablero OSB/contrachapado con su bastidor de madera, gastados, sin techo, puertas con cortina de lona (la suya, abierta), número y «BÚSQUEDA A CIEGAS» en plantilla; muebles de prácticas pegados a las paredes (un somier, una mesa volcada, una silla, una estantería) que dejan LIBRES la senda, la esquina, el maniquí, la veterana y las vistas;
  el suelo de serrín con LA SENDA gastada (miles de pisadas de bota, siempre por el mismo sitio), el hueco limpio en la esquina, y serrín intacto alrededor del maniquí; la línea dorada (`S.linea`) pintada sobre la senda; el foco de obra encendido.
- **torre.js** `makeTorre`: la torre de prácticas (hormigón y ladrillo, huecos de ventana sin cristal, barandillas, una escalera de garfios, una cuerda) y **lona.js**: la tela gigante de la oferta, que cae desenrollándose y ondea.
- **maniqui.js** `makeManiqui`: el maniquí de rescate (lona naranja gastada, cabeza lisa SIN CARA, botas, bandas, «VÍCTIMA» en el pecho), sentado contra el panel; y su FANTASMA dorado en la esquina (`S.fantasma`).
- **novato.js** `makeNovato` · **veterana.js** `makeVeterana` · **companeros.js** `makeCompaneros`: la gente, que ACTÚA.
- **colchon.js** `makeColchon`: el colchón de rayas: el rollo con sus dos cinchas, cómo se desenrolla en sus manos, cómo vuela y cae, y tirado en el suelo hasta el final.
- **movil.js** `makeMovil`: el arcón rojo, el móvil de pie y TODAS sus pantallas (la app).
- **rotulos.js** `makeRotulos(h) → { dibujar(t) }`: los rótulos (capa 2D).
- **contacto.js** (sombras de contacto; ya está) y **../sfx_track.py** (el sonido): después.
**Contratos entre módulos**: `novato.manos(t)` → { L: Vector3, R: Vector3 } del mundo (el centro de cada palma) y `novato.rollo(t)` → `THREE.Matrix4` del mundo con los ejes del rollo mientras lo lleva en brazos (origen en su centro, +X a lo largo del eje), o `null`. `novato.ancla('cabeza' | 'puno', t)`, `veterana.ancla('cabeza' | 'mano', t)`,
`maniqui.ancla('maniqui' | 'maniquiCabeza', t)`, `companeros.ancla('compa_0'…'compa_3', t)`, `companeros.uno(i)` → { G } de cada uno, `colchon.ancla('colchon', t)`, `movil.ancla('opcion_A'…'opcion_D', t)` → [x, y, z] del mundo. `cabeza` = 0,12 m por encima del casco.
Mientras el módulo de otro no exista, sale su caja de pruebas: no lo esperes.

## 4. Reglas
1. **Función pura de t.** Ni Math.random, ni Date, ni estado que dependa del fotograma anterior: cada máquina empieza en un fotograma distinto. Azar con `SIT.h1`/`h2`. Lo que se mueve solo (hojas, tela, cuerda), con `S.brisa(t, f)`: así el último fotograma es igual que el primero.
2. **Nunca segundos a mano**: todo de `S.T`, `S.TB` y las funciones de S. La voz de verdad cambiará los tiempos (será un 5–12 % más corta).
3. **Nada atraviesa nada.** Pies clavados; manos que agarran de verdad; nadie pisa el colchón ni al maniquí.
4. **Coste**: el fotograma entero ≤ 2,2 s a PR 1 en esta máquina (la GPU es la CPU). InstancedMesh para lo repetido, geometrías fundidas por material, texturas ≤ 2048 (lo cocido de cada módulo, ≤ 6 MB en webp); lo que no se ve en un tramo, `visible = false`. Nada de reconstruir geometría pesada por fotograma. castShadow solo lo que echa sombra visible. NADA de luces de three nuevas.
5. Sin desenfoque, estelas, brillos (bloom) ni niebla. Sin marcas reales: solo BOMBERADOS y BOMBEROS / 112 genéricos. Matrículas en blanco. Sin humo ni fuego: es una práctica en seco.
6. Nada «de juguete»: cantos redondeados, suciedad, desgaste, variación, escala correcta. NARANJA vivo solo en el maniquí (y la marca): es lo que el ojo tiene que encontrar. DORADO solo en lo de «siempre» (el fantasma, la senda, el aro de la C).
7. renderOrder: cielo −10 · línea de la senda y fantasma 5–9 · lona 10–11.
8. Subtítulos en y ≈ 330 (franja 250–420 px sin nada importante); nada útil por debajo de y 1660 ni en x > 940 entre y 900 y 1600. Nunca un rótulo encima de una cara.
9. Texturas de fotos solo del kit (Poly Haven, CC0): `R.pbr` / `R.objeto` (mira `bomberados/plantillas/realismo/README.md`).

## 5. Cómo se prueba (4 núcleos compartidos: usa SIEMPRE el turno)
```bash
F=<scratchpad>/colchon/foto.sh          # foto.sh <carpeta de salida> <PR> '<json>'
INI='window.SOLO="salas,novato";' $F <salida> 0.5 '[{"n":"a","t":0},{"n":"b","t":4.6}]'
INI='window.SOLO="novato";window.CAM_OVR=()=>[0.3,1.6,4.6, -0.15,1.5,1.95, 30];' $F <salida> 1 '[{"n":"z","t":0.5}]'      # cámara propia [x,y,z, mira x,y,z, fov]
INI='window.SOLO="…";' <scratchpad>/colchon/vista.sh <salida> 0.5 1 5 360 0 1.2 2.4 …       # varios instantes y su hoja <salida>.jpg
node <scratchpad>/colchon/cuadro.mjs t0 t1 paso nombre=x,y,z …                               # dónde cae un punto del mundo en el cuadro (sin navegador)
```
- `window.SOLO` = lista de módulos (el resto, cajas); `"todo"` = todos los que ya existan. PR 0,5 para poses y encuadre; PR 1 para juzgar materiales (≤ 5 fotos por tanda).
- `window.DBG` da scene, cam, S, T, M, P(nombre, t), proj, SIT… en `js` de cada foto.
- **Mira tus imágenes con Read** y corrige: como mucho 4 vueltas de foto → lista de defectos → arreglo. Mira el movimiento con tiras de fotogramas seguidos (cada 0,1 s) en lo que se mueva.
- No hagas git. No toques archivos de otros. Páginas de prueba propias: `web/_prueba_<módulo>.html/.js` (no se suben).

## 6. Lo que cambió en la segunda revisión (28 dic) y manda sobre lo de arriba
- **Gancho:** la cápsula dice «LA VÍCTIMA / SIGUE DENTRO» desde el fotograma 0; la veterana sube el brazo y golpea hacia el maniquí en el primer segundo; el dron se acerca menos (puño y rollo no se salen).
- **«¿Y tú?»:** la veterana levanta la cara y señala al dron; el dron se acerca y deja a la víctima dentro del cuadro mientras se lee SE SABÍA EL SITIO.
- **La búsqueda:** tantea a la altura del pecho y de perfil, donde el maniquí estaba siempre sentado: abraza el aire. En FALSA SEGURIDAD niega con la cabeza.
- **Battle Royale:** TÚ empieza segundo y adelanta al RIVAL 1 al decir «cinco». (Pantalla recreada: si llega la captura real, se cambia en `movil_app.js`.)
- **Pregunta:** RETARÍAS? sale ya por encima de los cascos.
- **Oferta:** 11,90 € y AL MES corridos a la izquierda, fuera de los botones de Instagram; AL MES baja 0,54 s después del precio.
- **Final:** al llegarle el avión le sale SE LO SABE TODO; el cartel se queda a la izquierda y solo el pico lo sigue.
- **La voz:** `W=<ruta del proyecto>/ node comprueba_voz.mjs` dice en un segundo si los tiempos nuevos rompen algo (orden, rótulos cortos, oferta, dron). Pasarlo SIEMPRE antes de renderizar.
