# «El ABS»: cómo se hace una pieza de la escena (instrucciones para quien construye una)

Reel vertical 1080 × 1920 de ~49 s para el canal kiria.ai (voz de Javi ya grabada). Explica el ABS: frenas de golpe, el pedal vibra porque
el coche suelta y aprieta el freno hasta 15 veces por segundo; una rueda bloqueada no obedece al volante; en la F1 está prohibido desde 1994;
cada rueda lleva una corona dentada y un sensor; el ordenador abre una válvula, quita presión, la deja girar y vuelve a apretar; el temblor es
la bomba devolviendo el líquido de frenos hacia tu pie; así que pisa a fondo, no sueltes y esquiva.

**Lo que pide Javi: que sea LITERALMENTE REAL, perfecto y profesional** (como un anuncio o una animación de producto de Bosch o Continental).
Nada de dibujos, nada que parezca un juguete o de plástico de colores. Pocas cosas en pantalla y la importante, grande y clara.

## Cómo encaja tu pieza
- `projects/abs/web/main.js` monta la escena (three.js r170, renderizado por software con SwiftShader vía Playwright), carga los entornos de luz
  HDRI y las piezas, y en cada fotograma llama a la pieza del plano que toca. **No lo toques** (ni `historia.js`, ni `rueda.js`, ni otras piezas).
  Si necesitas algo de ellos, dilo en tu informe final.
- `projects/abs/web/historia.js` es la lista de planos con sus tiempos y las **marcas** (segundo en el que suena cada palabra clave).
- Tu pieza es **un solo archivo** `projects/abs/web/<pieza>.js` que exporta:
  - `export async function build(S)`: crea TODO dentro de un `THREE.Group` propio, `S.scene.add(G)`, y devuelve `{ G }`. Tus luces también
    van dentro de `G` (main.js oculta el grupo cuando no es tu plano, y así tus luces no alumbran otros planos).
  - `export function plano(S, nombre, tl, o)`: deja la pieza y la cámara (`S.cam`, PerspectiveCamera, fov que quieras) como deben estar en el
    segundo `tl` contado desde que empieza el plano. `o.dur` = duración del plano; `o.m` = marcas en segundos **desde el inicio del plano**.
    Devuelve `{ entorno, entornoOpc, rotulos, fundido, exposicion }`:
    - `entorno`: `'softbox'` (estudio con cajas de luz neutras, fondo negro; usar con `entornoOpc: { int: 0.8, rot: Math.PI }`, es el de los
      planos de la rueda), `'mono'` (otro estudio neutro), `'estudio'` (estudio cálido), `'noche'` (plaza con suelo mojado de noche, fondo =
      la foto HDRI), `'circuito'` (curva de un circuito a media tarde con sol que da sombras, fondo = la foto). `entornoOpc`: `{ int, rot, fondo, fondoInt, sol }`.
    - `rotulos`: lista (máx. 6) de `{ txt, sub, pos (Vector3 mundo), w (ancho en m), op (0–1), punto: true → «• TEXTO», linea: Vector3 (punto de
      la pieza al que va la línea fina), lineaDesde: Vector3 (de dónde sale la línea), grande: true (número grande de contador), alin }`.
      Son texto blanco limpio con sombra suave, siempre mirando a cámara. Úsalos como en los reels de referencia: «• NOMBRE» con su línea a la pieza,
      y contadores grandes que suben en directo.
    - `fundido` (0–1): negro encima de todo (para transiciones por oscuridad). `exposicion`: exposición del render (1 por defecto).
- `S = { scene, cam, renderer, R, V, THREE, P }`. `S.R` es el kit de realismo (`bomberados/plantillas/realismo/realismo.js`):
  `R.pbr('nombre', { rep, color, rough, metal, normal })` (texturas reales de Poly Haven ya bajadas: asfalto, asfalto_fino, asfalto_limpio, acera,
  baldosa, hormigon, metal, chapa, moqueta, cuero, tela_traje, vaquero, tierra, hierba…), `R.uvMundo(geo, metros)`, `await R.objeto(nombre)`
  (modelos escaneados: concrete_road_barrier, street_lamp_01, fire_hydrant, utility_box_01…).
- Utilidades ya hechas en `rueda.js` (impórtalas: `import { torno, ext, sector, contorno, aShape, barrido, tubo, normalMap, ruido, texDe, blur,
  cl, sm, eo, eio, lerp, rnd } from './rueda.js'`): superficies de revolución (`torno`), extrusiones con bisel y normales suaves (`ext`),
  contornos con esquinas redondeadas (`contorno`), barridos de sección redondeada (`barrido`), tubos (`tubo`), mapas de normales y ruido
  procedurales. Mira cómo están hechas la llanta, el disco y la pinza en `rueda.js`: es el nivel de detalle que buscamos.

## Probar tu pieza (modo laboratorio)
```bash
cd /home/user/kiria-producer
LABINIT='window.LAB={pieza:"modulo",plano:"valvula",cargar:["modulo"],entornos:["softbox"],o:{dur:3.1,m:{abre:0.27,valvula:0.73}}}' PR=0.5 node projects/abs/web/capture.mjs out/lab_modulo "0,1,2"
```
Saca JPG en `out/lab_modulo/` (t en segundos del plano). `PR=0.5` = 540 × 960 (rápido); para ver detalle, `PR=1`. Junta varios fotogramas en una
hoja con PIL y **míralos de verdad** (herramienta Read sobre la imagen) después de cada cambio; repite hasta que parezca una foto.
Mide cuánto tarda un fotograma a `PR=1`: **no más de ~4 s por fotograma** (son miles de fotogramas a 60 fps). Lo caro en SwiftShader:
materiales con `transmission`, sombras de más de 2048 px, más de 1–2 luces con sombra, miles de objetos sueltos (usa InstancedMesh o fusiona),
posprocesos. Los errores de la página salen por consola como `[page] ...`.

## Reglas de realismo (obligatorias)
- Medidas reales en metros. Materiales PBR creíbles (metal: `metalness` 1 y su rugosidad; pintura con `clearcoat`; goma y plástico mate),
  aristas con bisel (nada de cantos perfectos), pequeñas imperfecciones (grano, polvo, variación de rugosidad), colores apagados y reales.
- **Prohibido**: desenfoque de profundidad, brillos/halos (bloom, glow), colores saturados de juguete, texto o logotipos de marcas reales,
  caras o pelo en primer plano, efectos «de dibujo».
- Luz: el HDRI da los reflejos (lo que hace que el metal parezca metal); añade 1–3 focos (`SpotLight`) para modelar y una sombra de contacto.
  El fondo de los planos de estudio es negro; el suelo, si lo hay, mate y casi negro (`MeshLambertMaterial`).
- Cámara (método de los reels de referencia): tranquila, una sola idea por movimiento (un empujón o un giro que frena suave, con `eio`/`eo`);
  **la imagen cambia en la palabra que la nombra** (usa las marcas `o.m`). Nada de sacudidas salvo cuando algo vibra de verdad.
- Sin números inventados: si muestras una cifra, que sea de las del guion (15 veces por segundo, 1994) o claramente un contador ilustrativo.
- Cuadro vertical 9:16: el protagonista en el centro, sitio arriba y abajo para rótulos y subtítulos (los subtítulos irán en el tercio de abajo).

## No hagas
- No toques otros archivos ni hagas commits (los hace quien coordina). No instales nada. No bajes cosas de fuera salvo con el kit (Poly Haven):
  si necesitas una textura o modelo de Poly Haven nuevo, bájalo con `bomberados/plantillas/realismo/fetch_assets.py` (mira cómo lo usa
  `projects/abs/preparar.py`) y **dilo en tu informe** para añadirlo a `preparar.py`.

## Informe final (corto)
Qué has construido (por plano), cuánto tarda un fotograma a PR=1, la ruta de la hoja de fotogramas final (`out/lab_<pieza>/hoja.jpg`),
qué assets nuevos usas y qué no te convence todavía.
