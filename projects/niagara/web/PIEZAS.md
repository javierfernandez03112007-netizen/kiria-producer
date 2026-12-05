# «La central del Niágara»: cómo se hace una pieza de la escena (instrucciones para quien construye una)

Reel vertical 1080 × 1920 de ≈ 53 s para el canal kiria.ai (la voz de Javi llega después; los tiempos de `historia.js` son provisionales).
Guion (cada frase se ve cuando se oye):

1. «De niño, Nikola Tesla imaginó una rueda gigante movida por las cataratas del Niágara.»
2. «Y le dijo a su tío que iría a América a construirla.»
3. «En 1895 se inauguró allí una central gigante con su sistema de corriente alterna.»
4. «Dentro, el agua del río cae por un pozo de más de 40 metros y empuja las palas de una turbina.»
5. «La turbina mueve un eje larguísimo, y el eje, unos imanes enormes junto a cables de cobre.»
6. «Cada vez que un imán pasa junto al cobre, empuja sus electrones: eso es la corriente.»
7. «Al año siguiente, esa corriente llegó hasta Buffalo, a unos 40 kilómetros.»
8. «Tesla escribió: “Treinta años después, vi mis ideas hechas realidad en el Niágara”.»
9. «Hoy, la mayor parte de la electricidad de tu casa sale de lo mismo: imanes que giran junto a cables de cobre.»
10. «Mándaselo a quien todavía tiene un sueño de niño.»

**Lo que pide Javi**: que sea **REAL, perfecto y profesional** (como una animación de una compañía eléctrica o de un documental), y sobre
todo **ver cómo funciona por dentro** («una central hidráulica: al pasar el agua, cómo transmite ese movimiento a energía»). En el vídeo del
ABS lo que más le gustó fue el módulo cortado por la mitad con el líquido corriendo por los canales, las válvulas y la bomba: aquí lo mismo
con el agua bajando por la tubería, la turbina girando, el eje y el generador abierto. Nada de dibujos ni de plástico de colores. Pocas
cosas en pantalla y la importante, grande y clara. La historia es real (Tesla, 1895–1896): ver `../guion.txt` (qué se ve en cada frase) y
`../FUENTES.md`.

## Cómo encaja tu pieza
- `projects/niagara/web/main.js` monta la escena (three.js r170, renderizado por software con SwiftShader vía Playwright), carga los entornos de
  luz HDRI y las piezas, y en cada fotograma llama a la pieza del plano que toca. **No lo toques** (ni `historia.js`, ni `util.js`, ni las piezas
  de otros). Si necesitas algo de ellos, dilo en tu informe final.
- `projects/niagara/web/historia.js` es la lista de planos con sus tiempos y las **marcas** (segundo en el que suena cada palabra clave). Los
  tiempos cambiarán cuando llegue la voz: **todo lo que pase en tu plano debe ir colgado de `o.dur` y de las marcas `o.m`**, nunca de segundos fijos.
- Tu pieza es **un solo archivo** `projects/niagara/web/<pieza>.js` que exporta:
  - `export async function build(S)`: crea TODO dentro de un `THREE.Group` propio, `S.scene.add(G)`, y devuelve `{ G }`. Tus luces también
    van dentro de `G` (main.js oculta el grupo cuando no es tu plano, y así tus luces no alumbran otros planos).
  - `export function plano(S, nombre, tl, o)`: deja la pieza y la cámara (`S.cam`, PerspectiveCamera, el fov que quieras) como deben estar en el
    segundo `tl` contado desde que empieza el plano. `o.dur` = duración del plano; `o.m` = marcas en segundos **desde el inicio del plano**.
    Devuelve `{ entorno, entornoOpc, rotulos, fundido, exposicion, mb }`:
    - `entorno`: `'softbox'` (estudio con cajas de luz neutras, fondo negro), `'mono'` (estudio neutro), `'estudio'` (tubos y caja de luz,
      algo más cálido), `'nublado'` (cielo cubierto, luz suave; fondo = la foto), `'cielo2'` (cielo con nubes y sol que da sombras; fondo = la
      foto), `'alba'` (sol bajo y cálido; fondo = la foto), `'noche'` (cielo de noche; fondo = la foto), `'nave'` (nave de taller antiguo:
      reflejos de ventanales y vigas; fondo negro). `entornoOpc`: `{ int, rot, fondo, fondoInt, sol }` (fondo: un color, o `'hdri'`).
    - `rotulos`: lista (máx. 6) de `{ txt, sub, pos (Vector3 mundo), w (ancho en m), op (0–1), punto: true → «• TEXTO», linea: Vector3 (punto de
      la pieza al que va la línea fina), lineaDesde: Vector3, grande: true (número grande de contador), alin }`. Texto blanco limpio con sombra
      suave, siempre mirando a cámara. Los subtítulos van a la altura y ≈ 1.430 de 1.920 (NDC y ≈ −0,49): **ningún rótulo por debajo de la mitad
      de la pantalla**.
    - `fundido` (0–1): negro encima de todo (transiciones por oscuridad). `exposicion`: exposición del render (1 por defecto).
    - `mb: n` (opcional): desenfoque de movimiento real con n subfotogramas (solo donde algo gira deprisa; multiplica el coste por n).
- `S = { scene, cam, renderer, R, V, THREE, P }`. `S.R` es el kit de realismo (`bomberados/plantillas/realismo/realismo.js`):
  `R.pbr('nombre', { rep, color, rough, metal, normal })` con texturas reales de Poly Haven ya bajadas: del kit `metal`, `chapa`, `hormigon`,
  `asfalto`, `tierra`, `hierba`, `ladrillo`, `fachada`…; y para este vídeo (`../preparar.py`) `roca` (rock_face), `roca_musgo` (mossy_rock),
  `piedra` (castle_brick_07: sillares), `muro` (stone_wall), `hierro` (rusty_metal_02), `madera` (weathered_planks), `corteza` (bark_willow),
  `nieve` (snow_02). `R.uvMundo(geo, metros)`. Si necesitas otra textura o HDRI de Poly Haven, añádelo a `projects/niagara/preparar.py` y
  ejecútalo; **dilo en tu informe**.
- Utilidades en `util.js` (`import { torno, ext, sector, contorno, aShape, barrido, tubo, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp,
  rnd, camara, orbita } from './util.js'`): superficies de revolución alrededor de z (`torno`), extrusiones con bisel (`ext`), contornos con
  esquinas redondeadas (`contorno`), barridos de sección redondeada (`barrido`), tubos (`tubo`), mapas de normales y ruido procedurales. Para ver
  el nivel de detalle que buscamos, mira `projects/abs/web/rueda.js` y `projects/abs/web/modulo.js` (el módulo del ABS en corte con el líquido
  en los canales, lo que le gustó a Javi).

## Piezas y planos (cada pieza la hace una persona distinta, a la vez)
| Pieza | Planos | Qué es |
|---|---|---|
| `cataratas.js` | `rueda` (0–4,7 s), `plano` (4,7–8,4), `sueno` (36,8–41,4), `final` (48,6–52,8) | Las cataratas del Niágara (la de Herradura: ≈ 50 m de alto, borde curvo de cientos de metros, agua verde oscura arriba que se vuelve blanca al caer, una nube de agua pulverizada abajo), el río y **la rueda gigante que imaginó el niño** (rueda de agua de madera y hierro, del tamaño de un edificio, bajo la cortina de agua). |
| `central.js` | `central` (8,4–14,4), `dentro` (14,4–21,6), `eje` (21,6–27,1) | La central de 1895 junto al río (edificio de sillares con ventanales de arco, canal de entrada) y **por dentro, en corte**: el pozo de más de 40 m con la tubería forzada de hierro remachado por la que baja el agua, la turbina en el fondo, el eje vertical larguísimo y, arriba, la sala con los generadores. |
| `generador.js` | `electrones` (27,1–32,5), `hoy` (41,4–48,6) | Muy de cerca: un imán pasa junto a una bobina de cobre y dentro del hilo los electrones se empujan y salen en fila (la corriente). Hoy: una lámpara de casa que se enciende, la cámara entra por el enchufe y el cable hasta un generador moderno abierto (rotor de imanes girando dentro del estator de cobre). |
| `buffalo.js` | `buffalo` (32,5–36,8) | 1896, de noche, invierno: la línea de postes de madera con aisladores de vidrio y cables de cobre sale de la central y cruza los campos nevados hasta las luces de Buffalo a lo lejos; contador «40 km». |

### Lo que comparten
- **La turbina de 1895 es la misma en `central.js` y en `cataratas.js` (plano `sueno`)**: `central.js` exporta
  `export function turbina1895(S, detalle = 'alto')` → `THREE.Group` con el rodete y su caja, eje vertical = +y, metros, y
  `grupo.userData.girar(angulo)` para moverlo. Quien haga `cataratas.js` la importa (`import { turbina1895 } from './central.js'`) para que, en
  `sueno`, la rueda soñada se convierta en ella; hasta que exista, usa una provisional sencilla y cámbiala en cuanto aparezca (mira si el archivo
  la exporta ya). Quien haga `central.js`: **exporta esa función pronto** (aunque sea una primera versión) para no bloquear a la otra pieza.
- El generador de 1895 (`central.js`, plano `eje`) y el imán y la bobina de `generador.js` (plano `electrones`) deben parecer de la misma
  máquina: polos de hierro oscuro con su bobinado de cobre, bobinas de cobre del inducido con aislante de tela barnizada marrón.

## Cómo era la central de 1895 (referencias reales; nada de rótulos ni marcas de la época)
- Edificio: de piedra (sillares grises claros), largo, con ventanales altos de arco y tejado a dos aguas; al lado, el canal que trae el agua del
  río de arriba. Dentro, la sala de generadores: suelo de baldosa, una fila de generadores grandes de eje vertical.
- Debajo del edificio, el **pozo de las turbinas** («wheel pit»): estrecho (≈ 5 m), largo y de **más de 40 m** de hondo (las fuentes dan 41–54 m),
  con las paredes de roca y de sillería. Por él bajan las **tuberías forzadas** (hierro remachado, ≈ 2 m de diámetro) hasta las turbinas del
  fondo. El agua sale por un túnel hacia el río de abajo.
- **Turbina** (diseño suizo, Faesch & Piccard): rueda de hierro fundido de eje vertical con muchas palas curvas; el agua entra por el centro desde
  la tubería, pasa entre las palas fijas que la orientan y empuja las palas curvas del rodete, que gira; sale por fuera con mucha espuma.
- **Eje**: vertical y larguísimo (sube todo el pozo, decenas de metros), con cojinetes cada cierto tramo.
- **Generador**: de eje vertical y **campo giratorio exterior**: lo que gira es una gran corona de electroimanes (polos de hierro con bobinas)
  **por fuera** del inducido quieto, que lleva las bobinas de cobre; parece una campana gigante girando. Unos 3–4 m de ancho.
- Línea de 1896 hasta Buffalo: postes de madera con crucetas, aisladores de vidrio, cables de cobre desnudos.

## Agua, electrones y movimiento (cómo se ven sin trucos de dibujo)
- **Agua real**: verde azulada oscura donde es profunda, blanca donde rompe; transparente y con reflejos en la tubería cortada (como el líquido
  del ABS en sus canales, pero corriendo deprisa y con espuma); gotas y niebla mates, nada de brillos ni halos. En la cascada: lámina que cae
  con rayas que se desplazan (sombreador con ruido que se mueve hacia abajo) y una nube de agua pulverizada abajo (capas suaves, sin glow).
- **Electrones**: puntos pequeños mates (gris azulado claro), muchos; quietos y temblando hasta que pasa el imán, y entonces se empujan en una
  dirección; en «corriente», fila ordenada por el hilo. Sin estelas brillantes.
- Cosas que giran: a velocidad creíble (la turbina y el generador de 1895, ≈ 4 vueltas por segundo; si emborrona, `mb`).
- Cifras que se pueden enseñar: «1895», «1896», «MÁS DE 40 m» (o un contador que sube hasta 40 m), «40 km», «• CORRIENTE ALTERNA», «• TURBINA»,
  «• EJE», «• IMANES», «• COBRE», «• ELECTRONES». **Ninguna otra cifra ni nombre de empresa.**

## Probar tu pieza (modo laboratorio)
```bash
cd /home/user/kiria-producer
LABINIT='window.LAB={pieza:"central",plano:"dentro",cargar:["central"],entornos:["cielo2","nave"],o:{dur:7.2,m:{dentro:0.1,agua:0.6,cae:1.3,pozo:1.8,metros:3.2,empuja:3.9,palas:4.6,turbina:5.9}}}' PR=0.5 node projects/niagara/web/capture.mjs out/lab_central "0,2,4,6"
```
Saca JPG en `out/lab_<pieza>/` (t en segundos del plano). `PR=0.5` = 540 × 960 (rápido); para ver detalle, `PR=1`. Junta varios fotogramas en
una hoja con PIL y **míralos de verdad** (herramienta Read sobre la imagen) después de cada cambio; repite hasta que parezca una foto.
Mide cuánto tarda un fotograma a `PR=1`: **no más de ~3 s por fotograma** (son ≈ 3.200 fotogramas a 60 fps y el render se hace en esta máquina
de 4 núcleos que comparten otras tres piezas mientras pruebas). Lo caro en SwiftShader: materiales con `transmission`, sombras de más de
2048 px, más de 1–2 luces con sombra, miles de objetos sueltos (usa InstancedMesh o fusiona), posprocesos, `mb` alto. Los errores de la página
salen por consola como `[page] ...`. El disco va justo: no dejes cientos de fotogramas de prueba (borra los tuyos viejos de `out/lab_<pieza>`).

## Reglas de realismo (obligatorias)
- Medidas reales en metros. Materiales PBR creíbles (hierro fundido y remachado: gris oscuro con óxido suave, `metalness` 1, rugosidad
  0,5–0,7; cobre: naranja apagado, rugosidad 0,3–0,4; piedra; madera mojada oscura), aristas con bisel (nada de cantos perfectos), pequeñas
  imperfecciones (grano, marcas, variación de rugosidad), colores apagados y reales.
- **Prohibido**: desenfoque de profundidad, brillos/halos (bloom, glow), colores saturados de juguete, texto o logotipos de marcas reales,
  personas en primer plano, efectos «de dibujo» (salvo el plano de ingeniería de líneas del plano `plano`, que es un dibujo técnico limpio).
- Luz: el HDRI da los reflejos (lo que hace que el metal parezca metal); añade 1–3 focos (`SpotLight`) para modelar y una sombra de contacto si
  hay suelo. En los planos de estudio el fondo es negro; el suelo, si lo hay, mate y casi negro.
- Cámara (método de los reels de referencia): tranquila, una sola idea por movimiento (un empujón o un giro que frena suave, con `eio`/`eo`);
  **la imagen cambia en la palabra que la nombra** (usa las marcas `o.m`). Transiciones: corte en lo oscuro (la cámara entra en algo negro) o
  corte seco en un cambio de idea.
- Cuadro vertical 9:16: el protagonista en el centro, sitio arriba para rótulos y abajo para subtítulos.

## No hagas
- No toques archivos de otros ni hagas commits (los hace quien coordina). No instales nada. No bajes cosas de fuera salvo Poly Haven con `preparar.py`.

## Informe final (corto)
Qué has construido (por plano), cuánto tarda un fotograma a PR=1, la ruta de la hoja de fotogramas final (`out/lab_<pieza>/hoja.jpg`),
qué assets nuevos usas y qué no te convence todavía.
