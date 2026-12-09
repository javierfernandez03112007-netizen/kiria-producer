# «El Bugatti Tourbillon por dentro»: cómo se hace una pieza de la escena (instrucciones para quien construye una)

Reel vertical 1080 × 1920, **55,96 s a 60 fps (3.358 fotogramas)**, canal kiria.ai. **La voz de Javi ya está grabada**: los tiempos de
`historia.js` (`M` = segundo en que empieza cada palabra; `F` = inicio y fin de cada frase) son los definitivos. Lo que se ve en cada frase:
`../guion.txt`; de dónde sale cada dato: `../FUENTES.md`. Lo grabado (11 frases):

1. «El nuevo Bugatti tiene dieciséis cilindros y necesita tres motores eléctricos.» (0,00–4,91)
2. «Sus relojes los montan relojeros suizos: más de seiscientas piezas, con zafiros y rubíes.» (5,51–11,34)
3. «Detrás de ti va el motor. Vamos a sacarlo.» (11,69–14,25)
4. «En cada cilindro, una chispa hace explotar aire y gasolina… y la explosión empuja el pistón, que hace girar el cigüeñal.» (14,95–21,77)
5. «A nueve mil vueltas, el motor hace mil doscientas explosiones por segundo.» (22,07–26,12)
6. «Su antecesor llevaba cuatro turbos: meten aire a presión… más aire, más explosión.» (26,46–31,73)
7. «Pero un turbo tarda en soplar: necesita que el motor ya vaya rápido.» (32,03–35,84)
8. «Este no lleva ni uno: pesa ciento cincuenta kilos menos… pero le falta ese empujón.» (36,19–41,50)
9. «Por eso lleva los eléctricos: hacen lo que hacían los turbos… pero desde parado.» (41,81–46,02)
10. «Mil de gasolina, ochocientos eléctricos: mil ochocientos caballos.» (46,37–50,87) — luego 1,6 s sin voz: el coche ruge y arranca
11. «Mándaselo a quien dice que la gasolina está muerta.» (52,47–54,76)

**Lo que pidió Javi (8-12), y manda sobre todo**: «primero cámara dron y luego se mete dentro del coche, motor, etc., bien degradado, flujo
óptico de verdad. **Realismo, con fondo blanco**, y el coche se ve el Bugatti exacto al milímetro de detalle, que se diferencia en
**tonalidades grises, más oscuras o más claras**. Luego el motor lo sacamos del coche y lo explicamos cómo funciona, pero fuera del coche.
Luego se vuelve a meter y se escucha el coche rugir y moviéndose, y ese es el final.» Y la regla 4 de `engine/REGLAS.md`: **lo importante,
grande, claro, bien explicado y visualmente correcto: que funcione como de verdad** (lo que más le gustó del vídeo del ABS fue «cuando se
muestra el motor y se ve cómo funciona por dentro»). Realismo de anuncio de producto o de animación de ingeniería del fabricante: nada de
dibujos ni de plástico de colores. Referencias de cómo se cuenta: `engine/REFERENCIAS.md` (la 3, «estudio blanco»: el coche que se monta solo).

## El mundo: un solo estudio blanco y una sola cámara continua
- `main.js` (el director) monta un **estudio blanco infinito** (suelo de hormigón pulido muy claro que se funde con el fondo, luz de fotos
  HDRI de estudio `white_studio_05` para la luz y los reflejos, una luz cenital con sombra suave, manchas de contacto) y mueve **una sola
  cámara sin cortes** por toda la historia. **No hay planos**: tu pieza no mueve la cámara en el vídeo (solo en sus pruebas, `demo`).
- Lo que pasa en el tiempo lo decide `main.js`: el coche llega a 100 km/h visto por un dron (frase 1), la cámara entra en la cabina por el
  techo hasta el cuadro de relojes (2), se da la vuelta y el conjunto del motor (V16 + caja + motor eléctrico trasero) **sube 1,30 m y sale
  del coche**; el coche se va hacia delante (3). El motor se explica **flotando en el estudio**, sin coche (4–8). En la 9 llegan volando el
  eje delantero eléctrico y la batería a su sitio junto al motor (el sistema entero, sin carrocería). En la 10 el coche vuelve marcha atrás
  por debajo y todo baja y entra; ruge y arranca (0–100 en 2,0 s); y el dron lo sigue hasta el encuadre del primer fotograma (bucle).
- **Todo en grises** (Javi): cada pieza se distingue por su tono (más claro o más oscuro) y su acabado (mate, satinado, metal pulido,
  fundición, cristal ahumado). La única luz «viva» del vídeo son **los destellos de las explosiones** (cálidos, naranja-blanco, muy breves).
  Los rubíes del cuadro pueden llevar un rojo muy apagado (solo ellos).

## Coordenadas: TODAS las piezas se construyen en COORDENADAS DEL COCHE leyendo `layout.js`
- Metros; **+Y arriba; el coche mira a +Z**; origen en el suelo, en el centro de la batalla, en el eje del coche; **+X = lado izquierdo**
  (el del conductor: el volante va a la izquierda). Suelo en y = 0.
- `import { LAYOUT } from './layout.js'` y **nunca números sueltos para las posiciones** (cuando llegue el modelo 3D del coche de verdad se
  moverán unos centímetros cambiando solo `layout.js`). Los tamaños de tus piezas (diámetros, grosores) sí son tuyos.
- Lo que hay en `layout.js`: ruedas (`del.z = 1,37`, `tras.z = −1,37`, radios 0,354 y 0,370), cabina (ojo del conductor, punto H, respaldos
  en z = −0,12, mampara en z = −0,30, túnel central ±0,13), volante (centro, inclinación, diámetro), **motor** (cigüeñal en y = 0,30, a lo
  largo de z, de la cara delantera z0 = −0,36 a la trasera z1 = −1,30; V a 90°), **caja** (z −1,30 → −1,95), **motor eléctrico trasero**
  (centro, radio, largo), **eje delantero** (centro) y **batería en T** (cajas del palo y del travesaño).

## Cómo encaja tu pieza (el contrato)
Un solo archivo `projects/tourbillon/web/<pieza>.js` que exporta:
- `export async function build(S)` → crea tus mallas en **grupos propios SIN añadirlos a la escena** (main.js los cuelga del coche o del
  conjunto que sale) y devuelve `{ G (o los grupos que diga tu pieza), anc, set }`:
  - `anc`: los **puntos de interés** en coordenadas del coche (Vector3 o funciones que devuelven Vector3 si se mueven) para que main.js
    apunte la cámara y ponga los rótulos con su línea.
  - `set(e)`: deja la pieza en el estado `e` (objeto con los campos que dice tu pieza; **todos opcionales**, con valores por defecto
    sensatos). Se llama en cada fotograma, a veces varias veces (subfotogramas del desenfoque de movimiento): **rápido** (nada de crear
    geometrías ni materiales en `set`) y **sin memoria** (el mismo `e` → la misma imagen, en cualquier orden de tiempos).
- `export function demo(S, nombre, t)` → **tus pruebas** (laboratorio): llama a tu `set` con lo que quieras, coloca la cámara (`S.cam`;
  `S.U.camara(S, pos, mira, fov)`) y devuelve `{ rotulos?, mb?, exposicion?, foco? }` (`foco`: Vector3 al que sigue la luz con sombra).
- Sombras: pon tú `castShadow`/`receiveShadow` en tus mallas (main.js no los toca). Si una malla es casi invisible (fantasma), que no haga
  sombra.
- `S = { scene, cam, renderer, R, V, THREE, U, L, M, F, FIN, P }`: `S.R` = kit de realismo (`bomberados/plantillas/realismo/realismo.js`):
  `R.pbr('nombre', { rep, color, rough, metal, normal, sinColor, aoInt })` con texturas reales de Poly Haven ya bajadas (`metal`, `chapa`,
  `chapa_lisa`, `hierro`, `hierro_pintado`, `hormigon`, `cuero`, `tela_traje`, `moqueta`, `madera_fina`…; las tienes en
  `bomberados/plantillas/realismo/cache/ph/tex/`); `R.uvMundo(geo, metros)`. `S.U` = `util.js` (`torno, ext, sector, contorno, aShape,
  barrido, tubo, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp, rnd, camara, orbita`). `S.L` = LAYOUT. `S.M` = las marcas.
  Mira cómo se hicieron piezas de este nivel: `projects/abs/web/modulo.js` (el módulo del ABS en corte), `projects/niagara/web/central.js`
  y `generador.js`, `projects/ascensor/web/freno.js` (mecanismo en estudio blanco).
- **No toques** `main.js`, `historia.js`, `layout.js`, `util.js` ni las piezas de otros (hay otras personas trabajando a la vez en el mismo
  repositorio). Si necesitas algo de ellos, dilo en tu informe. **No hagas commits** (los hace quien coordina).
- Renderizado por software (SwiftShader, 4 núcleos): **cuida el coste**. Piezas repetidas → `InstancedMesh` o geometrías fusionadas;
  nada de miles de mallas sueltas; nada de luces con sombra propias (hay una para todo el estudio); como mucho 1–2 `PointLight` sin sombra
  (los destellos). Apunta en tu informe cuántos triángulos y draw calls hace tu pieza y cuánto tarda un fotograma de prueba.
- Materiales: `MeshStandardMaterial`/`MeshPhysicalMaterial` con texturas del kit o procedurales (`normalMap`, `ruido`, `texDe`). El blanco
  del estudio ilumina mucho: el aluminio fundido gris claro, el acero pulido oscuro con reflejos, la fibra de carbono gris muy oscuro con su
  trama, el titanio gris medio satinado. **Fantasma** (cuando se pide): material transparente gris claro tipo cristal esmerilado o vidrio
  ahumado con borde más visible (Fresnel), `depthWrite: false`, que deje ver lo de dentro **sin ensuciar** (que no se vea un amasijo).

### Cómo probar
```
cd projects/tourbillon/web
LABINIT="window.LAB={cargar:['motor'],pieza:'motor',demo:'corte'}" FPS=60 node capture.mjs /tmp/pr_motor 0,1.5,3
```
(los fotogramas salen en `/tmp/pr_motor/f00000.jpg`…; ábrelos con la herramienta de leer archivos para verlos). `t` es el segundo que
recibe tu `demo`. En el laboratorio el estudio blanco está montado y tu pieza aparece en coordenadas del coche (sin coche). Haz una
**hoja de pruebas** (los fotogramas que demuestran cada estado) y revísala tú mismo con ojo crítico antes de entregar: proporciones de
verdad, nada atravesando nada, que se entienda a la primera, que parezca una foto.

## Lo que hace cada pieza (cada una la hace una persona distinta, a la vez)

### `motor.js` — el V16 de 8,3 l sin turbo, la caja de cambios y los cuatro turbos fantasma
**Lo más importante del vídeo** (frases 1 y 3–9, ≈ 35 s). Exporta `build(S)` → `{ G, anc, set }` (G = todo, en coordenadas del coche, montado
como va en el coche: cigüeñal a lo largo de z en y = `L.motor.eje`, x = 0, bloque de `L.motor.z0` a `L.motor.z1`).
- **Cómo es** (lo que se sabe y lo razonable): V16 a 90° atmosférico (sin turbos), desarrollado con Cosworth, 8,3 l, corta a 9.000 rpm,
  1.000 CV, **252 kg**, cigüeñal de casi un metro. Banco A a la izquierda (+X) con los cilindros 1–8 de delante (z0) a atrás; banco B a la
  derecha (−X) con los 9–16, desplazado hacia atrás el grueso de una biela (dos bielas por muñequilla, lado a lado). Diámetro × carrera
  ≈ `L.motor.diametro` × `L.motor.carrera`. Cuatro árboles de levas (dos por banco), **cuatro válvulas por cilindro** y una bujía en el centro
  de cada cámara (con su bobina encima). Admisión en la V (entre los bancos: colector/caja de aire con 16 trompetas o mariposas) y
  **escapes por fuera** de cada banco (colectores de tubos finos que se juntan, hacia atrás). Cárter seco (cárter plano y bombas de
  aceite). Cara delantera (z0, la que da a la cabina): tapa de la distribución. Cara trasera (z1): campana y **caja de cambios de doble
  embrague de 8 marchas** hasta `L.caja.z1`, con el diferencial a la altura del eje trasero (z = `L.ruedas.tras.z`) y sus dos salidas a los
  lados; **una cara de montaje** para el motor eléctrico trasero (lo hace `electrico.js`; va en `L.motorTrasero.c`: deja el hueco y dame el
  punto en `anc.montajeMotorTrasero`). El conjunto se ve muy de cerca y desde todos los lados: que sea bonito y verosímil de verdad
  (nervios de fundición, tornillos, tapas mecanizadas, tubos de aceite y agua, mazos de cables, soportes).
- **Por dentro** (se ve en el corte y con el bloque fantasma): cigüeñal de 8 muñequillas con contrapesos, 16 bielas, 16 pistones con sus
  segmentos, 16 camisas, válvulas con muelles, levas, bujías. **Que funcione como de verdad**: todo sale de `e.cig` (ángulo del cigüeñal):
  posición de cada pistón y de cada biela con la geometría real de una V a 90° (biela-manivela), válvulas que abren con su leva en su
  tiempo (admisión al bajar en admisión, escape al subir en escape; ciclo de 720°) y **orden de encendido** de un V16 de encendido
  regular (cada 45° explota un cilindro; elige uno verosímil y escríbelo en el archivo). `cig = 0` → **el cilindro 1 en el punto muerto
  superior justo al empezar su explosión** (fin de la compresión).
- **`set(e)`** (todos opcionales):
  - `cig` (rad): ángulo del cigüeñal (main.js lo integra; a veces va muy despacio — cámara lenta — y a veces muy deprisa con desenfoque).
  - `fantasma` (0–1): la carcasa (bloque, culatas, tapas, colectores, caja) se vuelve de cristal gris y se ve el mecanismo de dentro, opaco.
  - `corte` (0–1): **corte transversal por el par de cilindros 1 y 9** (el de delante): con `corte = 1` falta todo lo que queda por delante
    del plano que pasa por el eje del cilindro 1, y la cara cortada es **maciza** (gris claro mate, como una pieza de exposición seccionada:
    se ven las paredes de las camisas, los conductos de agua y de aceite, los conductos de admisión y escape con sus válvulas, la bujía en
    el centro de la cámara). Los pistones, bielas, cigüeñal, válvulas y bujía NO se cortan: se ven enteros dentro. Entre 0 y 1, el plano de
    corte avanza desde la cara delantera hasta su sitio (se ve cómo se abre). Es la vista clásica en V de los libros: dos cilindros, dos
    pistones, dos bielas a la misma muñequilla, el cigüeñal abajo.
  - `mezcla` (0–1): neblina gris clara (aire + gasolina) dentro de la cámara del cilindro 1 (solo se ve en el corte).
  - `chispa` (0–1): la chispa entre los electrodos de la bujía 1 (pequeña, azul-blanca, muy brillante) con un destello mínimo.
  - `llama` (0–1): la explosión del cilindro 1 a cámara lenta: un frente de llama que nace en la bujía y llena la cámara (naranja-blanco
    dentro, más oscuro en el borde), con una `PointLight` cálida que ilumina las paredes de la cámara y la cabeza del pistón.
  - `destellos` (0–1): los destellos de **todos** los cilindros según `cig` y el orden de encendido (cada uno brilla ≈ 30–40° de cigüeñal
    después de su punto muerto superior de explosión). Se ven a través del bloque fantasma o de la carrocería. Con `cig` girando muy deprisa
    (14 vueltas por segundo con 5 subfotogramas de desenfoque), que parpadeen de forma creíble.
  - `destelloEsc` (≥ 1): destellos más grandes (con los turbos: «más aire, más explosión»).
  - `turbos` (0–1): **cuatro turbos fantasma** (los del antecesor; gris muy claro translúcido, como de cristal esmerilado, para que se lea
    que «no están de verdad»): dos por banco, por fuera, con el tubo del escape a su turbina y el del compresor a la admisión. Entre 0 y 1
    se acercan y se enganchan (o se sueltan y se desvanecen al bajar).
  - `turboGiro` (rad): giro de los ejes de los turbos (turbina y compresor). `aireTurbo` (0–1): estelas blancas de aire a presión del
    compresor a la admisión. `escapeTurbo` (0–1): gases de escape (gris más oscuro, humo fino) del colector a la turbina.
- **`anc`**: `bloque` (centro del motor), `bujia1` (punta de la bujía 1), `camara1` (centro de la cámara de combustión 1), `piston1()`
  (cabeza del pistón 1 ahora), `biela1()`, `muniequilla1()`, `ciguenal` (un punto del eje a la vista en el corte), `valvulasAdm1`,
  `valvulasEsc1`, `admision`, `escape` (un colector), `turbos` (los 4 centros), `caja`, `montajeMotorTrasero`.
- **`demo`** (hoja de pruebas mínima): `entero` (el conjunto girando despacio en tres cuartos, desde delante-arriba y desde atrás),
  `fantasma` (bloque de cristal con el mecanismo y los destellos a ralentí), `corte` (el plano de corte abriéndose y el ciclo del cilindro 1
  a cámara lenta: mezcla → chispa → llama → pistón abajo → cigüeñal girando; cámara frente a la cara cortada, a ≈ 0,7 m), `rapido`
  (fantasma girando a 14 vueltas/s con `mb: 5`), `turbos` (los cuatro turbos fantasma enganchados, con aire y escape). Pon tus cámaras de
  prueba donde las pondría el vídeo (el motor, en el vídeo, está **1,30 m más alto**: si quieres verlo así, súbelo en tu `demo`).

### `electrico.js` — los tres motores eléctricos y la batería en T
Exporta `build(S)` → `{ ejeDel, motorTras, bateria, anc, set }`: **tres grupos** en coordenadas del coche (main.js los mueve por separado: el
motor trasero sale con el V16; el eje delantero y la batería llegan volando en la frase 9).
- **`ejeDel`**: el eje delantero eléctrico: **dos motores eléctricos, uno para cada rueda delantera** (eje a lo largo de x, centrados en
  `L.ejeDelantero.c`, a los lados de una carcasa central con las reductoras de engranajes), inversores encima (cajas planas con aletas y
  conectores), tubos de aceite de refrigeración, cables de alta tensión (gruesos, con funda corrugada; grises), y **dos palieres** con sus
  juntas homocinéticas (fuelles) hasta el buje de cada rueda delantera (x = ±(`L.ruedas.del.x` − `L.ruedas.del.ancho`/2 − 0,02)).
- **`motorTras`**: el motor eléctrico trasero (250 kW, 24.000 rpm): cilindro de `L.motorTrasero.r` × `L.motorTrasero.largo` con tapas,
  aletas o camisa de refrigeración, conector de alta tensión y su carcasa de engranajes hacia la caja de cambios (que hace `motor.js`;
  su cara de montaje mira hacia el eje del coche, x = 0). Que los tres motores sean claramente **de la misma familia**.
- **`bateria`**: la **batería en T** (≈ 25 kWh, más de 1.500 celdas, refrigerada por aceite, estructural): el palo en el túnel central y el
  travesaño detrás de los asientos (`L.bateria.palo` y `L.bateria.travesano`: cajas x/y/z mín–máx). Carcasa de aluminio con nervios,
  tornillos en el borde de la tapa, conectores y cables de alta tensión que van hacia delante (al eje delantero) y hacia atrás (al motor
  trasero).
- **`set(e)`**: `giroDel`, `giroTras` (rad: giro de los rotores), `fantasma` (0–1: carcasas de cristal: se ven rotor con sus imanes,
  estator con el bobinado de cobre — en gris —, engranajes), `celdas` (0–1: la tapa de la batería se vuelve de cristal y se ven las celdas
  cilíndricas en filas: `InstancedMesh`), `resalte` (0–1: los tres motores se marcan — más claros, con un borde luminoso blanco suave — para
  el rótulo «• 3 MOTORES ELÉCTRICOS» visto a través de la carrocería), `flujo` (0–1: pulsos de luz blanca que corren por los cables de la
  batería a los motores: la energía saliendo «desde parado»), `empuje` (0–1: los tres motores «empujando»: el rotor gira deprisa con
  desenfoque y un brillo sutil en el estator).
- **`anc`**: `motorDelIzq`, `motorDelDer`, `ejeDel` (centro), `motorTras`, `bateria`, `bateriaPalo`, `bateriaTravesano`, `cables` (puntos
  medios).
- **`demo`**: `eje` (el eje delantero entero y en fantasma), `trasero`, `bateria` (con `celdas` 0 → 1), `sistema` (los tres grupos en su
  sitio, vistos desde arriba en tres cuartos, con `flujo` y `empuje`), `resalte`.

### `cuadro.js` — el volante de buje fijo, el cuadro de relojería y la cabina
Exporta `build(S)` → `{ G, cabina, anc, set }`:
- **`G`**: el **volante** y el **cuadro de instrumentos** del Tourbillon, en `L.volante.c` con su inclinación `L.volante.incl`. Lo que se
  sabe (FUENTES.md, frase 2): lo hizo la firma suiza de relojería Concepto, montado a mano; **más de 600 piezas** de titanio con **zafiros
  y rubíes** (los rubíes son los cojinetes que quitan rozamiento; el zafiro, el cristal que protege); tolerancias de 5 a 50 micras;
  ≈ 700 g. **El cuadro va en el buje del volante, que está FIJO**: al girar el volante gira solo el aro (con sus radios) alrededor del buje,
  y los relojes se quedan quietos. Cómo es: un **velocímetro grande en el centro con una segunda aguja central que es el cuentavueltas**;
  a la izquierda relojes pequeños (temperatura, gasolina, batería) y a la derecha otro (potencia); esferas **esqueletadas**: se ven por
  dentro los engranajes, puentes y tornillos azulados — aquí, en grises — con los rubíes en los ejes; biseles y aros de titanio cepillado;
  cristal de zafiro con reflejos. Es **joyería**: muchísimo detalle fino, que aguante un primerísimo plano a 15 cm.
- **`cabina`**: el interior mínimo para cuando no venga del modelo del coche: dos asientos baquet (carbono y piel en grises), salpicadero,
  consola central (en el Tourbillon es de cristal y aluminio, con mandos de palanca), túnel, suelo, paneles de puerta, pedales. Medidas
  de `L.cabina`. Que dé el pego en un plano de 3–4 s mirando el volante y otro mirando hacia atrás entre los asientos.
- **`set(e)`**: `giro` (rad: giro del aro del volante; el buje y el cuadro NO giran), `vel` (km/h: aguja del velocímetro), `rpm`
  (cuentavueltas), `despiece` (0–1: **vista despiezada**: las capas del cuadro se separan a lo largo del eje del volante hacia el
  conductor — cristal de zafiro, agujas, esferas, platinas esqueletadas con sus trenes de engranajes, puentes, tornillos y rubíes sueltos,
  base — como en un dibujo de relojería; a 1, separadas unos centímetros, sin taparse), `engranajes` (rad: giro de los engranajes visibles,
  cada uno con su relación), `zafiro` y `rubi` (0–1: se marcan un poco para su rótulo: el cristal con un reflejo que lo cruza; los rubíes
  más vivos).
- **`anc`**: `centro` (centro del cuadro), `cristal`, `rubi` (uno bien visible), `engranaje`, `aguja`, `buje`, `aro` (un punto del aro),
  `asiento` (centro del asiento del conductor), `consola`.
- **`demo`**: `volante` (desde el ojo del conductor `L.cabina.ojo`, el aro girando y el cuadro quieto), `cerca` (a 15–20 cm del cuadro:
  engranajes girando y rubíes), `despiece` (0 → 1 → 0), `cabina` (vista general de la cabina y mirando hacia atrás entre los asientos).
