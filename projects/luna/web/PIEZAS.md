# «El programa de la Luna»: cómo se hace una pieza de la escena (instrucciones para quien construye una)

Reel vertical 1080 × 1920 de ≈ 54 s para el canal kiria.ai (la voz de Javi llega después; los tiempos de `historia.js` son provisionales).
Guion (cada frase se ve cuando se oye; `../guion.txt` dice qué se ve en cada frase y `../FUENTES.md` de dónde sale cada dato):

1. «El programa que llevó al hombre a la Luna se tejió a mano.»
2. «En 1961, Kennedy se propuso llegar a la Luna antes de que acabara la década.»
3. «El equipo de Margaret Hamilton escribió las instrucciones para guiar la nave.»
4. «Para guardarlas, las tejieron: unas mujeres pasaban hilo de cobre por miles de anillos diminutos.»
5. «Si el hilo cruzaba el anillo, era un uno; si lo rodeaba, un cero. Y así, nada podía borrarlas.»
6. «El 20 de julio de 1969, a minutos de posarse en la Luna, saltó una alarma: 1202.»
7. «El ordenador iba sobrecargado. Pero el programa sabía qué hacer: soltó lo menos importante y se quedó con lo justo para posarse.»
8. «Siete minutos después: “Houston, aquí Base Tranquilidad. El Águila ha aterrizado”.»
9. «Todo ese programa ocupaba menos que una sola foto de tu móvil.»
10. «Mándaselo a quien dice que lo de la Luna fue mentira.»

**Lo que pide Javi** (6-12, después del vídeo del Niágara, que le gustó mucho): **nada de escenas monótonas** (la cámara de dron mirando un
edificio por fuera durante segundos). **Lo poco importante, muy poco tiempo (planos de ≈ 1 s, 1,5 s como mucho); lo importante, claro, bien
explicado y visualmente correcto.** Es la regla 4 de `engine/REGLAS.md` y manda en todo: cada plano de `historia.js` está marcado CLAVE o
RELLENO. Un RELLENO es una serie de planos cortos distintos (cortes secos), nunca uno largo. Un CLAVE se toma su tiempo: lo que explica el
vídeo grande en pantalla, paso a paso, y que funcione como de verdad. Realismo de documental o de anuncio de producto: nada de dibujos ni de
plástico de colores.

## Cómo encaja tu pieza
- `projects/luna/web/main.js` monta la escena (three.js r170, renderizado por software con SwiftShader vía Playwright), carga los entornos de
  luz HDRI y las piezas, y en cada fotograma llama a la pieza del plano que toca. **No lo toques** (ni `historia.js`, ni `util.js`, ni las
  piezas de otros). Si necesitas algo de ellos, dilo en tu informe final.
- `historia.js` es la lista de planos con sus tiempos y las **marcas** (segundo en el que suena cada palabra clave). Los tiempos cambiarán
  cuando llegue la voz: **todo lo que pase en tu plano debe ir colgado de `o.dur` y de las marcas `o.m`**, nunca de segundos fijos.
- Tu pieza es **un solo archivo** `projects/luna/web/<pieza>.js` que exporta:
  - `export async function build(S)`: crea TODO dentro de un `THREE.Group` propio, `S.scene.add(G)`, y devuelve `{ G }`. Tus luces también
    van dentro de `G` (main.js oculta el grupo cuando no es tu plano, y así tus luces no alumbran otros planos).
  - `export function plano(S, nombre, tl, o)`: deja la pieza y la cámara (`S.cam`, PerspectiveCamera, el fov que quieras; si cambias near/far/fov,
    déjalos como estaban al acabar o ponlos siempre) como deben estar en el segundo `tl` contado desde que empieza el plano. `o.dur` = duración
    del plano; `o.m` = marcas en segundos **desde el inicio del plano**. Devuelve `{ entorno, entornoOpc, rotulos, fundido, exposicion, mb }`:
    - `entorno`: `'softbox'` (estudio con cajas de luz neutras, fondo negro), `'mono'` (estudio neutro), `'estudio'` (tubos y caja de luz,
      algo más cálido), `'nublado'`, `'cielo2'` (cielo con sol que da sombras), `'alba'`, `'noche'` (cielo de noche; fondo = la foto), `'nave'`
      (nave de taller antiguo: reflejos de ventanales y vigas; fondo negro). `entornoOpc`: `{ int, rot, fondo, fondoInt, sol }` (fondo: un
      color, o `'hdri'`). Si necesitas otro HDRI de Poly Haven, dilo en el informe y mientras usa el más parecido de estos.
    - `rotulos`: lista (máx. 6) de `{ txt, sub, pos (Vector3 mundo), w (ancho en m), op (0–1), punto: true → «• TEXTO», linea: Vector3 (punto de
      la pieza al que va la línea fina), lineaDesde: Vector3, grande: true (número grande de contador), alin }`. Texto blanco limpio con sombra
      suave, siempre mirando a cámara (Inter). Los subtítulos van a la altura y ≈ 1.430 de 1.920 (NDC y ≈ −0,49): **ningún rótulo por debajo de
      la mitad de la pantalla**.
    - `fundido` (0–1): negro encima de todo (transiciones por oscuridad). `exposicion`: exposición del render (1 por defecto).
    - `mb: n` (opcional): desenfoque de movimiento real con n subfotogramas (solo donde algo se mueve muy deprisa; multiplica el coste por n).
- `S = { scene, cam, renderer, R, V, THREE, P }`. `S.R` es el kit de realismo (`bomberados/plantillas/realismo/realismo.js`):
  `R.pbr('nombre', { rep, color, rough, metal, normal })` con texturas reales de Poly Haven ya bajadas: del kit `metal`, `chapa`, `hormigon`,
  `asfalto`, `tierra`, `hierba`, `ladrillo`, `fachada`…; y de `../preparar.py` `roca`, `roca_musgo`, `piedra`, `muro`, `hierro`, `madera`,
  `corteza`, `nieve`, `sillar`, `pizarra`, `cantera`, `pradera`. `R.uvMundo(geo, metros)`. Si necesitas otra textura de Poly Haven, añádela al
  diccionario `TEXTURES` de `projects/luna/preparar.py` **con un comentario con el nombre de tu pieza** (otras personas lo tocan a la vez: edita
  solo tu línea) y ejecútalo (`python3 projects/luna/preparar.py`); dilo en tu informe.
- Utilidades en `util.js` (`import { torno, ext, sector, contorno, aShape, barrido, tubo, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp,
  rnd, camara, orbita } from './util.js'`). Ejemplos del nivel de detalle que buscamos: `projects/niagara/web/central.js` y `generador.js`
  (turbina, generador abierto, bobinas de cobre), `projects/abs/web/modulo.js` (el módulo del ABS en corte, lo que más le gustó a Javi).
  **Manos de verdad**: el canal ya tiene piel y manos realistas en `projects/dedos/` y `projects/microondas/web/src/13_skin.js` (mano en primera
  persona): aprovéchalas.

## Piezas y planos (cada pieza la hace una persona distinta, a la vez)
| Pieza | Planos (tiempos provisionales) | Qué es |
|---|---|---|
| `taller.js` | `gancho` (0–4,4 s, CLAVE), `tejer` (14,8–19,9, CLAVE), `anillo` (19,9–26,3, CLAVE), `final` (49,4–54,4) | El taller de 1965–69 donde se tejía la memoria: una mesa de trabajo con el **módulo de memoria de cuerdas** (bastidor con filas de anillos de ferrita diminutos y cientos de hilos de cobre esmaltado), **dos manos de mujer** (manga de bata o blusa de los sesenta) que pasan una aguja hueca con el hilo por dentro de los anillos o por fuera; una ventana con la Luna grande en el cielo de noche (el primer fotograma). En `anillo`, un solo anillo muy grande en pantalla: un hilo pasa por dentro → «1»; otro por fuera → «0»; la fila se lee «1 0 1 1 0 1…»; en «nada podía borrarlas», el módulo se cierra con su tapa. `final` vuelve al encuadre del primer fotograma (bucle). |
| `rellenos.js` | `kennedy` (4,4–10,7, RELLENO), `hamilton` (10,7–14,8, RELLENO), `movil` (45,4–49,4, CLAVE) | `kennedy`: 4 planos de ≈ 1 s con corte seco: «1961» grande sobre un atril con micrófonos de la época (sin cara ni persona), la Luna llena, un cohete alto en su torre de lanzamiento de noche con focos, un calendario de pared que salta de 1961 a 1969. `hamilton`: 2–3 planos de ≈ 1 s: hojas de papel continuo con líneas de código que caen y se apilan en una oficina de los sesenta; la pila de listados tan alta como una persona (silueta de espaldas o solo la pila junto a una mesa), rótulo «• MARGARET HAMILTON Y SU EQUIPO». `movil`: una mano con un móvil actual (sin marca) que enseña una foto; al lado, el módulo de memoria tejido (impórtalo de `taller.js`, ver abajo); rótulos «UNA FOTO: ≈ 3 MB» y «TODO EL PROGRAMA: ≈ 72 KB»; el módulo encoge hasta caber en una esquina de la foto. |
| `luna.js` | `alarma` (26,3–34,1, CLAVE), `aterriza` (41,3–45,4, CLAVE) | La Luna y el **módulo lunar** (el «Águila»): el módulo baja sobre la superficie gris con el motor de descenso encendido, su sombra dura en el suelo, cielo negro; «1969» grande. En «alarma», dentro de la cabina: el **teclado del ordenador** (DSKY: caja gris con teclas y la pantalla de dígitos verdes de siete segmentos) con la pantalla que parpadea «1202» y la luz de aviso. En `aterriza`: «+7 MIN»; las patas con sus platos tocan el polvo, el motor se apaga, el polvo se asienta; la Tierra sobre el horizonte. |
| `ordenador.js` | `tareas` (34,1–41,3, CLAVE) | **Dentro del ordenador, claro y sencillo**: el ordenador del Apolo (caja metálica dorada con hileras de módulos) se abre o la cámara entra; las tareas son bloques que entran en una caja pequeña (lo que le cabe al ordenador) hasta llenarla y rebosar («sobrecargado»: se tiñe de rojo apagado, sin brillos); en «soltó lo menos importante» los bloques de abajo se caen fuera; en «lo justo para posarse» solo queda el bloque «GUIAR LA NAVE» y, para acabar, el módulo lunar sigue bajando tranquilo (impórtalo de `luna.js`). |

### Lo que comparten
- **`taller.js` exporta `export function moduloCuerdas(S, detalle = 'alto')`** → `THREE.Group` con el módulo de memoria tejido (metros, frente
  de los anillos hacia +z). Quien hace `rellenos.js` lo importa (`import { moduloCuerdas } from './taller.js'`) para el plano `movil`; hasta que
  exista, usa una caja provisional y cámbiala en cuanto aparezca. Quien hace `taller.js`: **exporta esa función pronto**.
- **`luna.js` exporta `export function moduloLunar(S, detalle = 'alto')`** → `THREE.Group` con el módulo lunar (metros, +y arriba,
  `grupo.userData.motor(k)` enciende el chorro del motor con 0–1) y **`export function sueloLunar(S)`** → el suelo de la Luna. Quien hace
  `ordenador.js` los importa para el final de su plano; hasta que existan, provisional. Quien hace `luna.js`: **expórtalos pronto**.
- La Luna del cielo (ventana del taller en `gancho`/`final` y el plano corto de `kennedy`) debe parecer la misma: mares oscuros y cráteres,
  gris neutro (sin color). Si `taller.js` la hace primero, que exporte `export function lunaCielo(S)` y `rellenos.js` la usa.

## Cómo eran las cosas (referencias reales; nada de rótulos ni marcas de la época)
- **Memoria de cuerdas** (core rope, fábrica de Raytheon en Waltham, 1965–69): un bastidor rectangular con muchas filas de **anillos de ferrita
  negros de pocos milímetros**; por ellos pasan cientos de hilos finos de cobre esmaltado (naranja/cobre) que forman un tejido denso. Un hilo que
  pasa **por dentro** de un anillo es un **1**; uno que pasa **por fuera** (lo rodea) es un **0**. Lo tejían a mano, sobre todo mujeres, con una
  aguja hueca larga por la que salía el hilo; luego el tejido se cerraba en un módulo compacto (una caja con resina), y ya no se podía borrar.
- **El ordenador del Apolo (AGC)**: una caja de ≈ 61 × 32 × 17 cm de metal dorado/latón mate, con hileras de módulos enchufados y conectores.
  El **DSKY** (teclado y pantalla): caja gris con 19 teclas grandes (dígitos, VERB, NOUN, +, −, CLR, PRO, KEY REL, ENTR, RSET) y una pantalla de
  segmentos verdes (luminiscentes) con los campos PROG, VERB, NOUN y tres filas de números; a su izquierda, luces de aviso (PROG, OPR ERR, etc.).
  La alarma: luz «PROG» encendida y el código **1202** en la pantalla.
- **Módulo lunar**: etapa de descenso octogonal envuelta en lámina dorada y negra arrugada (aislante), cuatro patas con platos redondos y una
  sonda bajo los platos; encima, la etapa de ascenso gris clara angulosa con dos ventanas triangulares, antenas y grupos de toberas pequeñas
  en las esquinas. El motor de descenso apenas se ve en el vacío (chorro casi transparente; lo que se ve es el polvo que levanta al acercarse).
- **La Luna**: suelo de polvo gris fino con piedras y cráteres pequeños, luz del Sol dura y baja (sombras largas y negras), cielo negro sin
  estrellas visibles (la exposición del día las borra), la Tierra azul y blanca pequeña en el cielo.
- Cifras que se pueden enseñar: «1961», «1969», «1202», «+7 MIN», «1», «0», «UNA FOTO: ≈ 3 MB», «TODO EL PROGRAMA: ≈ 72 KB», «• MARGARET HAMILTON Y
  SU EQUIPO», «GUIAR LA NAVE». **Ninguna otra cifra ni nombre de empresa** (nada de NASA, Raytheon, MIT, banderas o letreros en el módulo).

## Probar tu pieza (modo laboratorio)
```bash
cd /home/user/kiria-producer
LABINIT='window.LAB={pieza:"taller",plano:"anillo",cargar:["taller"],entornos:["estudio","noche"],o:{dur:6.4,m:{cruzaba:0.7,uno:1.7,rodeaba:2.5,cero:3.3,nada:4.7,borrarlas:5.7}}}' PR=0.5 node projects/luna/web/capture.mjs out/lab_taller "0,2,4,6"
```
Saca JPG en `out/lab_<pieza>/` (t en segundos del plano). `PR=0.5` = 540 × 960 (rápido); para ver detalle, `PR=1`. Junta varios fotogramas en
una hoja con PIL y **míralos de verdad** (herramienta Read sobre la imagen) después de cada cambio; repite hasta que parezca una foto.
Mide cuánto tarda un fotograma a `PR=1`: **no más de ~3 s por fotograma** (son ≈ 3.260 fotogramas a 60 fps). Lo caro en SwiftShader: materiales
con `transmission`, sombras de más de 2048 px, más de 1–2 luces con sombra, miles de objetos sueltos (usa InstancedMesh o fusiona), posprocesos,
`mb` alto. **`capture.mjs` esconde los errores de compilación de los sombreadores** (filtra «VALIDATE_STATUS false»): si algo sale negro o no
sale, sospecha de tu sombreador. Los errores de la página salen por consola como `[page] ...`. El disco va justo: borra tus fotogramas de prueba
viejos de `out/lab_<pieza>`.

## Reglas de realismo (obligatorias)
- Medidas reales en metros. Materiales PBR creíbles (ferrita: negro mate con algo de brillo; cobre esmaltado: naranja cobrizo con barniz
  brillante, rugosidad 0,25–0,35; metal dorado del AGC: latón mate; lámina dorada arrugada del módulo lunar: muy reflectante con arrugas en el
  mapa de normales; polvo lunar: gris neutro muy mate), aristas con bisel, pequeñas imperfecciones, colores apagados y reales.
- **Prohibido**: desenfoque de profundidad, brillos/halos (bloom, glow), colores saturados de juguete, texto o logotipos de marcas reales,
  caras de personas (manos sí; personas solo de espaldas o lejos), efectos «de dibujo».
- Luz: el HDRI da los reflejos (lo que hace que el metal parezca metal); añade 1–3 focos para modelar y una sombra de contacto si hay suelo.
  En la Luna, una sola luz dura (el Sol) y el entorno muy bajo.
- Cámara (método de los reels de referencia): tranquila, una sola idea por movimiento (un empujón o un giro que frena suave, con `eio`/`eo`);
  **la imagen cambia en la palabra que la nombra** (usa las marcas `o.m`). Transiciones: corte en lo oscuro o corte seco en un cambio de idea.
  **Nada de órbitas largas alrededor de un objeto** (regla 4).
- Cuadro vertical 9:16: el protagonista en el centro, sitio arriba para rótulos y abajo para subtítulos.

## No hagas
- No toques archivos de otros ni hagas commits (los hace quien coordina). No instales nada. No bajes cosas de fuera salvo Poly Haven con
  `preparar.py`.

## Informe final (corto)
Qué has construido (por plano), cuánto tarda un fotograma a PR=1, la ruta de la hoja de fotogramas final (`out/lab_<pieza>/hoja.jpg`),
qué assets nuevos usas y qué no te convence todavía.
