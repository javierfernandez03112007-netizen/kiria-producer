# «Faltan tres piezas» — contrato de la escena

> **26 dic, 19:15 — YA ESTÁ LA VOZ DE VERDAD.** `tiempos.json` tiene los tiempos reales de cada palabra (el vídeo dura 38,1 s) y `camara.js` y `gestos.js`
> están reajustados a ellos (B1 levanta la manguera fina con «otra»; las manos van más despacio; la bajada a la vertical y la subida a la pregunta empiezan
> antes). Si tenías segundos apuntados, vuelve a sacarlos de S.T y S.TB. Nada más cambia: mapa, interfaces y reglas son los mismos.

Reel de Bomberados (1080 × 1920, 60 fps, ≈ 38 s). Ficha de Adrián, MARTES 29, vídeo 1: reducciones, adaptadores y bifurcaciones. Guion: `script.txt`; datos: `FUENTES.md`.
**El molde** (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES»): planos abiertos de dron, fuego y agua grandes, UNA sola escena que se transforma, un dron que
no para, poquísimo texto pegado a las cosas. Tiene que parecer VÍDEO REAL grabado por un dron, no un catálogo 3D.

## 1. Qué se ve (los tiempos cuelgan de la voz: `S.T` y `S.TB`; los segundos son provisionales)
| Frase | Lo que pasa |
|---|---|
| 1 · 0,0 «¡Arde un piso! Pero a esta manguera le faltan tres piezas.» | Todo de un vistazo: el piso de la 2.ª planta ardiendo por dos ventanas, un contenedor ardiendo en la calle, la manguera SECA que viene del camión en eses, con tres huecos, y los lanceros sin agua. B1, B2 y B3 llegan andando deprisa, cada uno con su pieza en la mano. El dron baja. |
| 2 · 4,7 «Sin ellas, el agua no llega.» | Los tres se arrodillan DETRÁS de su hueco, de cara a la cámara, y dejan la pieza en el suelo. |
| 3 · 6,7 «Primer hueco: una manguera gorda y otra fina.» | B1 levanta la punta de 70 (mano derecha) y la de 45 (izquierda) y las enfrenta: una boca no casa con la otra. |
| 4 · 9,6 «Distinto diámetro: reducción.» | Coge la reducción: CLAC en la de 70 (`TB.a1`), CLAC en la de 45 (`TB.b1`). La posa, se levanta y se aparta hacia el camión. |
| 5 · 11,4 «Segundo: igual de gordas… ¡y no enganchan!» | B2 enfrenta la 45 roja (Barcelona) y la 45 amarilla (Storz): mismo grosor, chocan dos veces (`choca1`, `choca2`) y no entran. |
| 6 · 14,1 «Distinto racor: adaptador.» | Coge el adaptador: CLAC (`a2`), CLAC (`b2`). Lo posa y anda al hueco 3, lado derecho. |
| 7 · 15,9 «Tercero: una manguera y dos fuegos.» | El dron sube: la 45 amarilla, las dos de 25 sin unir y los dos fuegos. B3 coge la punta de 45. |
| 8 · 18,2 «Entra una, salen dos: bifurcación.» | CLAC de la entrada (`a3`) y CLAC-CLAC de las dos salidas (`b3`, `b3d`). |
| 9 · 20,5 «Las tres puestas. ¡Agua!» | El dron se va atrás y arriba: otra vez todo, sin huecos. El mando baja el brazo, el de la bomba gira el maneral, la ola recorre la línea hinchando las mangueras (`h1` `h2` `h3` `lanza`) y salen los dos chorros A LA VEZ. |
| 10 · 23,3 «¡Apagados! Pero la manguera vertical… ¡no se suelta!» | Cae la llama, vapor blanco. Se cierran las lanzas (`corta`), se para la bomba y B2 cierra la llave DERECHA (`cierra`); la izquierda sigue abierta. B3 tira dos veces del racor de la salida izquierda y B2 sujeta el cuerpo: no cede. |
| 11 · 26,5 «Llena hasta arriba: la presión bloquea el racor.» | Rayos X: la columna de agua de la vertical; la presión baja y aprieta el racor, que se pone rojo. |
| 12 · 29,4 «¿Con cuál de las tres la vacías? Comenta.» | El dron sube: las tres en fila, con A, B y C y tres lupas. NADIE toca, mira ni señala la bifurcación (es la respuesta: tiene la válvula de descarga). |
| 13 · 32,0 «Élite Bomberos: todo el temario por 75 euros.» | El mupi de la isleta: el rollo trae el cartel (`cartel`) y el 75 € se enciende (`clava`). |
| 14 · 36,2 «¡Mándaselo a quien oposite contigo!» | El dron se aleja: la calle entera, apagada y con vapor (parecida al primer fotograma: el vídeo vuelve a empezar). |

## 2. Lo que ya está hecho y no se toca (lo cambia solo quien dirige)
`sitios.js` (EL MAPA: ninguna medida a mano), `estado.js` (EL TIEMPO: S y TB), `gestos.js` (racores, piezas y manos), `camara.js`, `luz.js`, `piezas_real.js` (montaje), `cuerpo.js`
(esqueleto y trajes), `piezas.js`, `mangueras.js`. Léelos ENTEROS antes de escribir. Si algo del contrato no puede ser, dilo en «pendiente» con el cambio exacto que propones.

## 3. Módulos (cada uno: `export async function makeX(THREE, R, { scene, E, renderer, S, T, G, cam, M, SIT })` → `{ G, set(t, cam), … }`; añade lo suyo a `scene`)
Por ejes: Y arriba, la cámara SIEMPRE en +Z mirando a −Z; fachada en z = 0; yaw 0 mira a +Z (a la cámara), 90° a +X, 180° a la fachada.
- **calle.js** `makeCalle`: el bloque de los 70 (8 plantas, ocupa todo el fondo del vídeo), la acera y la plaza-aparcamiento de asfalto. Huecos de verdad en VENTANA y VENTANA2 (vacíos: el marco,
  la jamba, la persiana y el cuarto los pone fuego.js) y en la puerta del balcón de la 2.ª. Tres columnas de balcones (BALCONES). Vida real de barrio español.
- **camion.js** `makeCamion` (+ panel de bombeo con PALANCA y la boca de 70 en CAMION.boca, mirando a +X) y **mupi.js** `makeMupi` (el cartel con rollo).
- **linea.js** `makeLinea`: las cinco mangueras, sus racores, las tres piezas, las dos lanzas, los anillos de tiza de los huecos y la columna de rayos X. Lee `G.obj(n, t)`.
- **acopla.js** `makeAcopla`: B1, B2 y B3. Sus manos van a `G.mano(quien, lado, t)`. Da `pieza(n, t)` → { p, d } mientras la llevan andando (antes de `G.posada[n]`), o null.
- **dotacion.js** `makeDotacion`: mando, el de la bomba, el lancero de la calle y los dos del balcón. Las lanzas, en `S.lanza('calle' | 'balcon', t)` → { p: punta, d }.
- **vecinos.js** `makeVecinos`: cinco curiosos detrás de la cinta y tres vecinos en sus balcones.
- **agua.js** `makeAgua`: los dos chorros (`S.chorro`, `S.nace`), dónde golpean, goteo, charcos y asfalto mojado (`S.mojado`).
- **fuego.js** `makeFuegos`: hecho; se le añade la segunda ventana.
- **rotulos.js** `makeRotulos(RH)`: los textos y dibujos sobre la imagen (2D).
- `donde(t)` → [[nombre, x, z, yPiso?], …] en acopla, dotacion y vecinos (lo usa la comprobación de distancias).

## 4. Reglas
1. **Función pura de t.** Ni Math.random, ni Date, ni estado que dependa del fotograma anterior: cada máquina empieza en un fotograma distinto. Ruido con senos o hash propio.
2. **Nunca segundos a mano**: todo de `S.T` / `S.TB` y funciones de S. La voz real cambiará los tiempos.
3. **Nada atraviesa nada** (manos, piernas, mangueras, ropa, balcones, bordillo). Nadie pisa una manguera ni está dentro de un bucle.
4. **Coste**: el fotograma entero ≤ 2 s a PR 1 en esta máquina. InstancedMesh para lo repetido, geometrías fundidas por material, texturas ≤ 2048, nada fuera de cuadro que cueste.
   Los módulos que se mueven no reconstruyen geometría pesada por fotograma.
5. Sin desenfoque, estelas, brillos (bloom) ni niebla que lave la imagen. Colores de luz de día. Sin marcas reales: solo ÉLITE BOMBEROS, y BOMBEROS / 112 genéricos.
6. Nada de THREE.js «de juguete»: cantos redondeados, suciedad, desgaste, variación. De lejos, siluetas y detalles que delatan lo real; de cerca (≥ 1,4 m), materiales PBR.
7. renderOrder: hollín 1–2 · anillos del suelo 3 · humo 10–12 · hilos 13 · llamas 14–16 · pavesas 18 · chorros 20–23 · vapor 24–25 · rayos X 28–30.
8. Personas: se mueven SIEMPRE (peso, respiración, cabeza, manos), con pasos clavados; nunca una pose congelada. Cámara a ≥ 2,5 m de ellas.
9. Subtítulos en y ≈ 330 (franja 250–420 px sin nada importante); nada útil por debajo de y 1660 ni en x > 940 entre y 900 y 1600.

## 5. Cómo se prueba (4 núcleos compartidos: usa SIEMPRE el turno)
```bash
F=<scratchpad>/piezas/foto.sh        # foto.sh <carpeta de salida> <PR> '<json>'
INI='window.SOLO="linea,acopla";' $F <salida> 0.5 '[{"n":"a","t":8.9},{"n":"b","t":10.6}]'
INI='window.SOLO="acopla";window.CAM_OVR=()=>[1.5,1.2,24,0,0.4,21,40];' $F <salida> 1 '[{"n":"z","t":9.6}]'      # cámara propia [x,y,z, mira x,y,z, fov]
python3 bomberados/plantillas/pregunta/hoja.py <salida> <hoja.jpg> 5 360                    # hoja de contactos
```
- `window.SOLO` = lista de módulos (el resto, un decorado sencillo); `"todo"` = todos los que ya existan. PR 0,5 para poses y encuadre; PR 1 para juzgar materiales y texto (≤ 6 fotos por tanda).
- `js` en una foto ejecuta código antes de pintar. `window.DBG` da scene, cam, S, G, M, P(nombre), proj…  La página de prueba propia, si hace falta: `_prueba_<módulo>.html/.js` (no se sube).
- **Mira tus imágenes con Read** y corrige: mínimo 3 vueltas de foto → lista de defectos → arreglo. Mira movimiento con tiras de fotogramas seguidos (cada 0,1–0,2 s) en lo que se mueva.
- Un navegador a la vez por persona. No hagas git. No toques archivos de otros.
