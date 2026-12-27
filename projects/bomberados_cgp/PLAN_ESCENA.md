# «¡Abajo cortan la luz… y arriba revientan las bombillas!» (el neutro en la CGP) — contrato de la escena

Reel de Bomberados (1080 × 1920, 60 fps, ≈ 34 s). Ficha de Adrián, SÁBADO 2, vídeo 1. Guion: `script.txt`; datos: `FUENTES.md`. Tiempos PROVISIONALES hasta que llegue la voz.
**El molde** (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES») y lo que pide Javi: personajes REALES que actúan y aire de CINE. Un dron que no para, sin cortes, UNA sola calle que se transforma, poquísimo
texto pegado a las cosas. Tiene que parecer VÍDEO REAL grabado al anochecer (el cielo aún claro y con color, las luces de las casas ya encendidas), no un catálogo 3D.
**La idea** (una sola): el neutro es el ÚLTIMO que se quita. Si lo quitas el primero, a unos pisos les entra casi el doble.

## 1. Qué se ve (los tiempos cuelgan de la voz: `S.T` y `S.TB`)
| Frase | Lo que pasa |
|---|---|
| 1 «¡Abajo cortan la luz… y arriba revientan las bombillas!» | **Fotograma 0**, contrapicado: el NOVATO, de cara a nosotros, encogido, con el NEUTRO (pieza con asa AZUL) recién sacado en la mano y la caja abierta detrás; encima, la CASA A entera desmadrada: dos columnas de ventanas BLANCAS a rabiar, la del centro floja y temblando, y las guirnaldas de los balcones REVENTANDO bombilla a bombilla (`S.estallidos`), con chispas que llueven a la acera. |
| 2 «Han quitado primero el neutro.» | El dron se acerca: él mira la pieza que tiene en la mano, mira arriba: «¿qué he hecho?». |
| 3 «Sin él, a un piso de 230 voltios le pueden entrar hasta 400.» | El dron sube por la fachada hasta un balcón abierto (`SIT.PISO`): un salón de verdad con su vecino. La lámpara de techo pasa de cálida a blanca (`S.volt('A', 2, 2, t)`: 230 → 400), la tele echa humo, y ¡PUM! (`TB.pum`) revienta la lámpara; detrás, la guirnalda de ese balcón. |
| 4 «Pregunta de examen: primero se quitan las fases: R, S y T.» | El dron cruza la placita, con la puesta de sol entre las dos casas, y baja a la CASA B. La VETERANA, en su caja, con todo en calma: saca R, S y T (`TB.qR`, `qS`, `qT`), y cada una APAGA su columna de pisos (izquierda, centro, derecha). |
| 5 «Y el neutro, siempre el último.» | Con la casa ya a oscuras, saca el neutro (`TB.qN`): no pasa NADA. Se vuelve y nos lo enseña (`TB.ensena`), tranquila. |
| 6 «En esta caja, la CGP, va a la izquierda de las fases.» | La caja de frente, llena el cuadro: el hueco azul del N a la IZQUIERDA; R, S y T a su derecha. |
| 7 «Y nace aquí: en el centro de transformación.» | Un pulso de luz azul sale del hueco del neutro, baja y corre por el cable, bajo la acera (`S.pulso`, `SIT.ruta`): las losetas se levantan a su paso y dejan ver la zanja con los cuatro cables. Llega a la caseta de la placita, se abren las puertas (`S.puertas`) y se enciende el borne del transformador donde NACE el neutro (`S.estrella`). |
| 8 «Y para volver a dar la luz, ¿cuál pones primero? Comenta.» | La veterana y el novato detrás de un arcón rojo con las cuatro piezas de pie (N, R, S, T); detrás, la casa a oscuras y los vecinos con la linterna del móvil. Ella pregunta; él duda. NADIE toca ni señala una pieza concreta: la respuesta no se da. |
| 9 «¡Bomberados! Que estudiar sea tu mayor adicción. Por 11,90 al mes.» | Vuelve la luz: sube por la fachada planta a planta, los vecinos lo celebran y el dron sube con ella hasta la azotea, donde se enciende un LETRERO LUMINOSO gigante: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € · AL MES, contra el cielo del anochecer. El momento más importante de la venta. |
| 10 «¡Mándaselo a quien oposite contigo!» | Una chispa corre por la guirnalda que cruza la placita (`S.cruza`) y el dron baja con ella hasta la casa A: el novato saca el neutro (`TB.tirada`), se vuelve… y todo empieza a reventar. El último fotograma es el primero. |

## 2. Lo que ya está hecho y no se toca (lo cambia solo quien dirige)
`sitios.js` (EL MAPA, con todas las medidas y posiciones), `estado.js` (EL TIEMPO: `S`, `S.TB`, la tensión de cada piso, los estallidos, las piezas, el pulso, el letrero), `camara.js`, `luz.js` (el cielo de Belfast al anochecer, el
resplandor detrás de las casas y a la izquierda: `E.dir`, `E.rot`, `E.cielo`, `E.amb`, `E.hdr`, `E.brillo(m, k)`), `rotulos.js`, `cgp_real.js` (montaje, anclas `P(nombre, t)`, decorado de cajas), `index.html`, `video.json`, `tiempos.json`.
Léelos ENTEROS antes de escribir. Si algo del contrato no puede ser, dilo en «avisos» con el cambio exacto que propones.
Ejes: Y arriba; las casas miran a +Z y el dron mira SIEMPRE hacia −Z (izquierda de la imagen = −X). yaw 0 mira a +Z (al dron), 90 a +X, 180 a las casas.
El dron nunca enseña lo que hay detrás de él (z > 9). Lo más cerca que pasa: 2,1 m de la caja B, 2,5 m de la gente, 3,3 m del balcón del PISO, 5,6 m de la caseta.
La casa A pasa por su historia a través del bucle: **usa `S.cuentoA(t)`** (…−0,95 saca el neutro … 0 primer fotograma … null cuando ya no se ve), no t.
La luz de las ventanas sobre la calle y la gente la pone el montaje (`luz_ventanas`, una DirectionalLight sin sombra que sale de las casas): cada módulo solo pinta la suya.

## 3. Módulos: `export async function makeX(THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P }) → { G, set(t, cam), … }` (se llama a `set` en este orden)
- **edificio.js** `makeEdificio`: las dos casas: fachadas, terrazas, barandillas, ventanas con interior y su luz, medianeras (se ven de cerca al cruzar la placita), azoteas. Deja VACÍO el hueco de la puerta del PISO.
- **jardin.js** `makeJardin`: la tapia con su reja (deja el hueco de cada hornacina: caja.x ± 0,51), los pilares, la cancela, el seto y el jardín hasta la fachada.
- **piso.js** `makePiso`: el salón del PISO por dentro (con geometría de verdad), su lámpara, su tele y su vecino (`SIT.PISO_VECINO`), que actúa.
- **calle.js** `makeCalle` + **acera.js**: acera de losas de 0,40 (deja el hueco de `SIT.ZANJA`), bordillo, calzada, la placita, árboles, farolas, bancos, coches, casas vecinas a los lados y el horizonte del fondo. acera.js exporta `matAcera(THREE, R, ctx)` y
  `uvAcera(geo)` (uv por la posición x, z del MUNDO): la zanja usa el MISMO material para sus losas.
- **zanja.js** `makeZanja`: las losas que se levantan al paso del pulso (`S.zanja(p, t)`), la zanja con su arena y sus cuatro cables (tres de fase y el AZUL), y el pulso de luz por el cable azul, del hueco del neutro de la caja B al borne de la caseta.
- **ct.js** `makeCT`: la caseta del centro de transformación, sus puertas (`S.puertas`), el transformador por dentro y el borne donde NACE el neutro (`S.estrella`).
- **bombillas.js** `makeBombillas`: las guirnaldas de los 24 balcones y la que cruza la placita; los estallidos: fogonazo, chispas que caen y rebotan en la acera, cristalitos, humo.
- **novato.js** `makeNovato` · **veterana.js** `makeVeterana` · **vecinos.js** `makeVecinos`: la gente, que ACTÚA.
- **letrero.js** `makeLetrero`: el letrero luminoso de la azotea.
- **caja.js** `makeCaja`: las dos hornacinas con su CGP y su puerta, las ocho piezas (en la caja, en la mano, en el cubo de la veterana o en el arcón) y el arcón. Va la ÚLTIMA porque pregunta a cada persona dónde tiene la pieza.
- **contacto.js** (sombras de contacto) y **../sfx_track.py** (el sonido): después.
Contratos entre módulos: `novato.agarre('N', t)` y `veterana.agarre(n, t)` → `THREE.Matrix4` del mundo con los ejes de la pieza n mientras la tienen en la mano o en el cubo, o `null` (entonces está en su hueco o, desde `T.y8 − 0.6`, en el arcón). Ejes de la pieza:
origen en su centro, +Z hacia fuera (la cara con la letra), +Y arriba; el asa, en `SIT.ASA`. `novato.ancla('cabeza' | 'pieza', t)`, `veterana.ancla('cabeza' | 'pieza', t)`, `caja.ancla('pieza_N' …, t)` → [x, y, z] del mundo. `cabeza` = 0,12 m por encima del casco.
Mientras el módulo de otro no exista, sale su caja de pruebas: no lo esperes.

## 4. Reglas
1. **Función pura de t.** Ni Math.random, ni Date, ni estado que dependa del fotograma anterior: cada máquina empieza en un fotograma distinto. Azar con `SIT.h1`/`h2`. Lo que se mueve solo (hojas, cortinas, ropa), con `S.brisa(t, f)`: así el último fotograma es igual que el primero.
2. **Nunca segundos a mano**: todo de `S.T`, `S.TB` y las funciones de S. La voz de verdad cambiará los tiempos.
3. **Nada atraviesa nada.** Pies clavados; manos que agarran de verdad.
4. **Coste**: el fotograma entero ≤ 2,2 s a PR 1 en esta máquina (la GPU es la CPU). InstancedMesh para lo repetido, geometrías fundidas por material, texturas ≤ 2048 (lo cocido de cada módulo, ≤ 6 MB en webp); lo que no se ve en un tramo, `visible = false`. Nada de reconstruir geometría pesada
   por fotograma. castShadow solo lo que echa sombra visible. NADA de luces de three nuevas (solo piso.js puede tener UNA PointLight, visible únicamente mientras se ve por dentro): la luz de las ventanas se pinta.
5. Sin desenfoque, estelas, brillos (bloom) ni niebla. Sin marcas reales: solo BOMBERADOS y BOMBEROS / 112 genéricos. Matrículas en blanco. Ni una pista de la respuesta (nadie repone el neutro).
6. Nada «de juguete»: cantos redondeados, suciedad, desgaste, variación, escala correcta. El NEUTRO es AZUL (azul claro, #2E8BE6) en todas partes, y nada más en la escena lleva ese azul.
7. renderOrder: cielo −10 · cristales y luz de ventanas 5–9 · chispas y humo 20–24 · pulso y zanja 12–16 · letrero 10–11.
8. Subtítulos en y ≈ 330 (franja 250–420 px sin nada importante); nada útil por debajo de y 1660 ni en x > 940 entre y 900 y 1600.

## 5. Cómo se prueba (4 núcleos compartidos: usa SIEMPRE el turno)
```bash
F=<scratchpad>/cgp/foto.sh          # foto.sh <carpeta de salida> <PR> '<json>'
INI='window.SOLO="edificio,novato";' $F <salida> 0.5 '[{"n":"a","t":0},{"n":"b","t":4.6}]'
INI='window.SOLO="novato";window.CAM_OVR=()=>[-9.6,1.5,6.0, -10,1.5,3.4, 30];' $F <salida> 1 '[{"n":"z","t":0.5}]'      # cámara propia [x,y,z, mira x,y,z, fov]
INI='window.SOLO="…";' <scratchpad>/cgp/vista.sh <salida> 0.5 1 5 360 0 1.2 2.4 …       # varios instantes y su hoja <salida>.jpg
```
- `window.SOLO` = lista de módulos (el resto, cajas); `"todo"` = todos los que ya existan. PR 0,5 para poses y encuadre; PR 1 para juzgar materiales (≤ 5 fotos por tanda).
- `window.DBG` da scene, cam, S, T, M, P(nombre, t), proj, SIT… en `js` de cada foto.
- **Mira tus imágenes con Read** y corrige: como mucho 4 vueltas de foto → lista de defectos → arreglo. Mira el movimiento con tiras de fotogramas seguidos (cada 0,1 s) en lo que se mueva.
- No hagas git. No toques archivos de otros. Páginas de prueba propias: `web/_prueba_<módulo>.html/.js` (no se suben).
