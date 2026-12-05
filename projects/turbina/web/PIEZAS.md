# «La turbina»: cómo se hace una pieza de la escena (instrucciones para quien construye una)

Reel vertical 1080 × 1920 de ≈ 57 s para el canal kiria.ai (la voz de Javi llega después; los tiempos de `historia.js` son provisionales).
Guion (cada frase se ve cuando se oye):

1. «Cuando vuelas, dentro del motor hay unas palas girando en un fuego que debería derretirlas.»
2. «Doscientos grados por encima de su punto de fusión. ¿Y por qué no se funden? Al final te lo digo.»
3. «El compresor aprieta el aire, se quema con queroseno… y ese chorro de fuego hace girar la turbina.»
4. «Sesenta y ocho palas como esta, cada una con la potencia de un Fórmula 1.»
5. «Giran doce mil quinientas veces por minuto: es como si de cada una colgara un autobús de dos pisos.»
6. «Y cada pala es un solo cristal de metal: crece en un horno al vacío, por un tubo en espiral que deja pasar uno solo.»
7. «Pero el secreto está dentro: la pala está hueca.»
8. «Por dentro corre aire del compresor, y sale por agujeros de menos de un milímetro.»
9. «Ese aire la envuelve en una capa invisible, y debajo hay cerámica: el fuego nunca toca el metal.»
10. «Mándaselo a quien le da miedo volar.»

**Lo que pide Javi**: que sea **LITERALMENTE REAL, perfecto y profesional** (como una animación de producto de Rolls-Royce, GE o Safran), y
sobre todo **ver cómo funciona por dentro**: en el vídeo anterior (el ABS) lo que más le gustó fue el módulo cortado por la mitad con el
líquido corriendo por los canales, las válvulas y la bomba. Aquí casi todo el vídeo es eso: piezas en corte y lo que pasa dentro.
Nada de dibujos, nada que parezca un juguete o de plástico de colores. Pocas cosas en pantalla y la importante, grande y clara.

## Cómo encaja tu pieza
- `projects/turbina/web/main.js` monta la escena (three.js r170, renderizado por software con SwiftShader vía Playwright), carga los entornos de
  luz HDRI y las piezas, y en cada fotograma llama a la pieza del plano que toca. **No lo toques** (ni `historia.js`, ni `util.js`, ni las piezas
  de otros). Si necesitas algo de ellos, dilo en tu informe final.
- `projects/turbina/web/historia.js` es la lista de planos con sus tiempos y las **marcas** (segundo en el que suena cada palabra clave). Los
  tiempos cambiarán cuando llegue la voz: **todo lo que pase en tu plano debe ir colgado de `o.dur` y de las marcas `o.m`**, nunca de segundos fijos.
- Tu pieza es **un solo archivo** `projects/turbina/web/<pieza>.js` que exporta:
  - `export async function build(S)`: crea TODO dentro de un `THREE.Group` propio, `S.scene.add(G)`, y devuelve `{ G }`. Tus luces también
    van dentro de `G` (main.js oculta el grupo cuando no es tu plano, y así tus luces no alumbran otros planos).
  - `export function plano(S, nombre, tl, o)`: deja la pieza y la cámara (`S.cam`, PerspectiveCamera, el fov que quieras) como deben estar en el
    segundo `tl` contado desde que empieza el plano. `o.dur` = duración del plano; `o.m` = marcas en segundos **desde el inicio del plano**.
    Devuelve `{ entorno, entornoOpc, rotulos, fundido, exposicion, mb }`:
    - `entorno`: `'softbox'` (estudio con cajas de luz neutras, fondo negro; `entornoOpc: { int: 0.8, rot: Math.PI }`), `'mono'` (otro estudio
      neutro), `'estudio'` (tubos y caja de luz, algo más cálido), `'cielo'` (cielo con capas de nubes, fondo = la foto), `'cielo2'` (cielo con
      nubes y sol que da sombras, fondo = la foto). `entornoOpc`: `{ int, rot, fondo, fondoInt, sol }`.
    - `rotulos`: lista (máx. 6) de `{ txt, sub, pos (Vector3 mundo), w (ancho en m), op (0–1), punto: true → «• TEXTO», linea: Vector3 (punto de
      la pieza al que va la línea fina), lineaDesde: Vector3 (de dónde sale la línea), grande: true (número grande de contador), alin }`.
      Texto blanco limpio con sombra suave, siempre mirando a cámara: «• NOMBRE» con su línea a la pieza y contadores grandes que suben en
      directo. Los subtítulos van a la altura y ≈ 1.430 de 1.920 (NDC y ≈ −0,49): **ningún rótulo por debajo de la mitad de la pantalla**.
    - `fundido` (0–1): negro encima de todo (transiciones por oscuridad). `exposicion`: exposición del render (1 por defecto).
    - `mb: n` (opcional): desenfoque de movimiento real con n subfotogramas (solo donde algo gira deprisa; multiplica el coste por n).
- `S = { scene, cam, renderer, R, V, THREE, P }`. `S.R` es el kit de realismo (`bomberados/plantillas/realismo/realismo.js`):
  `R.pbr('nombre', { rep, color, rough, metal, normal })` (texturas reales de Poly Haven ya bajadas: metal, chapa, hormigon, asfalto…),
  `R.uvMundo(geo, metros)`. Si necesitas una textura o un HDRI nuevo de Poly Haven, añádelo a `projects/turbina/preparar.py` (mira cómo
  está hecho) y ejecútalo; **dilo en tu informe**.
- Utilidades en `util.js` (impórtalas: `import { torno, ext, sector, contorno, aShape, barrido, tubo, normalMap, ruido, texDe, blur, cl, sm,
  eo, eio, lerp, rnd, camara, orbita } from './util.js'`): superficies de revolución alrededor de z (`torno`), extrusiones con bisel (`ext`),
  contornos con esquinas redondeadas (`contorno`), barridos de sección redondeada (`barrido`), tubos (`tubo`), mapas de normales y ruido
  procedurales. Para ver el nivel de detalle que buscamos, mira `projects/abs/web/rueda.js` y `projects/abs/web/modulo.js` (el módulo del ABS en
  corte que le gustó a Javi).

## El álabe (la pala) es el protagonista y es EL MISMO en todos los planos
`projects/turbina/web/alabe.js` (lo hace la pieza «pala») exporta la geometría compartida del álabe de turbina de alta presión:
```js
import { alabeGeo, ALABE } from './alabe.js';
// alabeGeo(detalle = 'alto' | 'medio' | 'bajo') → THREE.BufferGeometry del álabe entero por fuera (pie en abeto, cuello, plataforma, perfil
//   con torsión, punta con su reborde), con normales y uv. Coordenadas del álabe: radial = +y (y = 0: el centro del disco queda a
//   ALABE.rPie por debajo del pie), eje del motor = x (el gas viaja hacia +x), tangencial = z. Metros.
// ALABE = { rPie, rPlataforma, rPunta, cuerda, envergadura, paso, n: 68, … } medidas para colocarlos en el disco.
```
Medidas de referencia (un motor grande de avión de pasajeros, aproximadas): perfil de ≈ 55 mm de alto y ≈ 38 mm de cuerda, muy curvado
(desvía el gas ≈ 70°), borde de ataque grueso y redondo, de salida fino; plataforma de ≈ 32 mm de ancho; pie en abeto de ≈ 30 mm; 68 álabes en
un disco con la plataforma a ≈ 0,345 m del eje y la punta a ≈ 0,40 m. Hasta que exista `alabe.js`, usa un álabe provisional sencillo con la
misma colocación y cámbialo en cuanto aparezca (comprueba si el archivo existe).

## Fuego, calor y aire (cómo se ven sin trucos de dibujo)
- El gas de la turbina está a más temperatura que el punto de fusión del metal: el metal del álabe a ≈ 1.000 °C brilla **naranja apagado**
  (color de cuerpo negro, emisivo suave por dentro del material, más en el borde de ataque); el gas caliente se ve como estelas anaranjadas
  y semitransparentes que corren hacia +x (shader aditivo con ruido que se desplaza), nada de bolas de luz, halos ni bloom.
- El aire de refrigeración, más frío: estelas o partículas **azul pálido** semitransparentes (como el líquido de frenos dorado del ABS en sus
  canales): se tiene que ver que corre por dentro y sale por los agujeros.
- Cifras que se pueden enseñar (son las del guion y sus fuentes): «200 °C» por encima del «PUNTO DE FUSIÓN», «68», «≈ 900 CV» (un Fórmula 1),
  «12.500» vueltas por minuto, un autobús de dos pisos (≈ 10 toneladas), agujeros de «< 1 mm». **Ninguna otra cifra** (ni temperaturas absolutas).

## Probar tu pieza (modo laboratorio)
```bash
cd /home/user/kiria-producer
LABINIT='window.LAB={pieza:"pala",plano:"hueca",cargar:["pala"],entornos:["softbox"],o:{dur:3.4,m:{secreto:0.7,dentro:1.4,hueca:2.6}}}' PR=0.5 node projects/turbina/web/capture.mjs out/lab_pala "0,1,2,3"
```
Saca JPG en `out/lab_<pieza>/` (t en segundos del plano). `PR=0.5` = 540 × 960 (rápido); para ver detalle, `PR=1`. Junta varios fotogramas en
una hoja con PIL y **míralos de verdad** (herramienta Read sobre la imagen) después de cada cambio; repite hasta que parezca una foto.
Mide cuánto tarda un fotograma a `PR=1`: **no más de ~3 s por fotograma** (son ≈ 3.400 fotogramas a 60 fps y el render se hace en esta máquina
de 4 núcleos que comparten otras tres piezas mientras pruebas). Lo caro en SwiftShader: materiales con `transmission`, sombras de más de
2048 px, más de 1–2 luces con sombra, miles de objetos sueltos (usa InstancedMesh o fusiona), posprocesos, `mb` alto. Los errores de la página
salen por consola como `[page] ...`.

## Reglas de realismo (obligatorias)
- Medidas reales en metros. Materiales PBR creíbles (superaleación de níquel: metal gris claro algo cálido, `metalness` 1, rugosidad
  0,3–0,45; cerámica del revestimiento: blanco hueso mate, rugosidad 0,8; titanio del ventilador; pintura del avión con `clearcoat`), aristas
  con bisel (nada de cantos perfectos), pequeñas imperfecciones (grano, marcas de mecanizado, variación de rugosidad), colores apagados y reales.
- **Prohibido**: desenfoque de profundidad, brillos/halos (bloom, glow), colores saturados de juguete, texto o logotipos de marcas reales
  (ni Rolls-Royce, ni aerolíneas), personas en primer plano, efectos «de dibujo».
- Luz: el HDRI da los reflejos (lo que hace que el metal parezca metal); añade 1–3 focos (`SpotLight`) para modelar y una sombra de contacto si
  hay suelo. El fondo de los planos de estudio es negro; el suelo, si lo hay, mate y casi negro.
- Cámara (método de los reels de referencia): tranquila, una sola idea por movimiento (un empujón o un giro que frena suave, con `eio`/`eo`);
  **la imagen cambia en la palabra que la nombra** (usa las marcas `o.m`). Transiciones: corte en lo oscuro (la cámara entra en algo negro) o
  corte seco en un cambio de idea.
- Cuadro vertical 9:16: el protagonista en el centro, sitio arriba para rótulos y abajo para subtítulos.

## No hagas
- No toques archivos de otros ni hagas commits (los hace quien coordina). No instales nada. No bajes cosas de fuera salvo Poly Haven con el kit.

## Informe final (corto)
Qué has construido (por plano), cuánto tarda un fotograma a PR=1, la ruta de la hoja de fotogramas final (`out/lab_<pieza>/hoja.jpg`),
qué assets nuevos usas y qué no te convence todavía.
