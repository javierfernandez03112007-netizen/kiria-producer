# «El ascensor de Otis»: cómo se hace una pieza de la escena (instrucciones para quien construye una)

Reel vertical 1080 × 1920, **52,94 s a 60 fps (3.176 fotogramas)**, para el canal kiria.ai. **La voz de Javi ya está grabada: los tiempos de
`historia.js` son los definitivos** (salen de `../tiempos.json` con `../marcas.py`). Guion (cada frase se ve cuando se oye; `../guion.txt` dice
qué se ve en cada frase, segundo a segundo, y `../FUENTES.md` de dónde sale cada dato):

1. «Este hombre ha pedido que le corten la cuerda.»
2. «Si sale mal, se mata delante de todos.»
3. «Dos años antes, en una fábrica de camas, Elisha Otis tenía que subir máquinas colgadas de una cuerda.»
4. «Y si la cuerda se rompía, todo caía.»
5. «Así que inventó un freno: mientras la cuerda tira, un muelle se curva… y esconde dos garras.»
6. «Si la cuerda se rompe, el muelle se estira de golpe… y las garras se clavan en los dientes de las guías.»
7. «1854. Ahora sí: cortan la cuerda… la plataforma cae unos centímetros… y se para.»
8. «“Todo a salvo, caballeros. Todo a salvo”.»
9. «Hoy tu ascensor cuelga de varios cables, y cada uno podría sostenerlo él solo.»
10. «Y si se rompieran todos… lleva la idea de Otis: unas cuñas que muerden las guías. Se llama paracaídas.»
11. «Mándaselo a quien sube andando por miedo al ascensor.»

**Lo que pide Javi** (7-12): «que sea de enganche, que no puedas parar de verlo; vamos a cambiar los inicios». **El vídeo empieza por el
segundo más peligroso de la historia, ya en marcha** (un hombre a ≈ 9 m de altura sobre una plataforma colgada de una sola cuerda y un
ayudante con un hacha a punto de cortarla, delante de una multitud), **se congela justo cuando el hacha toca la cuerda y se rebobina** dos
años atrás; el desenlace se ve en la frase 7. Y la regla 4 de `engine/REGLAS.md`, que manda en todo: **lo poco importante, muy poco tiempo
(planos de ≈ 1 s, 1,5 s como mucho); lo importante, grande, claro, bien explicado y visualmente correcto** (que funcione como de verdad).
Realismo de documental o de anuncio de producto: nada de dibujos ni de plástico de colores. Las referencias de cámara y de cómo se cuenta
están en `engine/REFERENCIAS.md` (léelo): cámara tranquila con un solo acento por idea, transiciones por oscuridad o por montaje de piezas,
etiquetas «• NOMBRE» pegadas a lo que importa, estudio blanco para explicar el aparato.

## Cómo encaja tu pieza
- `projects/ascensor/web/main.js` monta la escena (three.js r170, renderizado por software con SwiftShader vía Playwright), carga los entornos
  de luz HDRI y las piezas, y en cada fotograma llama a la pieza del plano que toca. **No lo toques** (ni `historia.js`, ni `util.js`, ni las
  piezas de otros). Si necesitas algo de ellos, dilo en tu informe final.
- `historia.js` es la lista de planos con sus tiempos y las **marcas** (segundo en el que suena cada palabra clave). **Todo lo que pase en tu
  plano debe ir colgado de `o.dur` y de las marcas `o.m`** (en segundos desde el inicio del plano), nunca de segundos fijos.
- Tu pieza es **un solo archivo** `projects/ascensor/web/<pieza>.js` que exporta:
  - `export async function build(S)`: crea TODO dentro de un `THREE.Group` propio, `S.scene.add(G)`, y devuelve `{ G }`. Tus luces también
    van dentro de `G` (main.js oculta el grupo cuando no es tu plano, y así tus luces no alumbran otros planos).
  - `export function plano(S, nombre, tl, o)`: deja la pieza y la cámara (`S.cam`, PerspectiveCamera; si cambias near/far/fov, ponlos siempre)
    como deben estar en el segundo `tl` contado desde que empieza el plano. Devuelve `{ entorno, entornoOpc, rotulos, fundido, exposicion, sat, mb }`:
    - `entorno`: `'palacio'` (mercado victoriano de hierro y cristal con luz de día por el techo: el palacio de 1854), `'taller'` (nave de
      ladrillo con ventanas de arco y columnas de hierro: la fábrica de 1852), `'desvan'` (planta alta de un molino con vigas de madera),
      `'blanco'` (estudio blanco con una caja de luz grande; fondo gris muy claro 0xf0f0ee), `'gris'` (estudio claro algo más contrastado),
      `'tunel'` (pasillo de obra con focos: el hueco de un ascensor de hoy), `'softbox'`, `'mono'`, `'estudio'`, `'nave'` (comodines de estudio
      y de taller). Todos con fondo de color (negro salvo los estudios): el escenario lo construyes tú; el HDRI da la luz y los reflejos.
      `entornoOpc`: `{ int, rot, fondo, fondoInt }` (fondo: un color, o `'hdri'` para ver la foto). Si necesitas otro HDRI de Poly Haven, dilo.
    - `rotulos`: lista (máx. 6) de `{ txt, sub, pos (Vector3 mundo), w (ancho en m), op (0–1), punto: true → «• TEXTO», linea: Vector3 (punto
      de la pieza al que va la línea fina), lineaDesde: Vector3, grande: true (número grande de contador), alin, epoca: true (letra de la
      época, Cormorant Garamond), color: '#1b1c1e' (texto oscuro sin sombra, para el estudio blanco) }`. Texto limpio siempre mirando a cámara.
      Los subtítulos van a la altura y ≈ 1.430 de 1.920 (NDC y ≈ −0,49): **ningún rótulo por debajo de la mitad de la pantalla**.
      En tus propios canvas puedes usar las fuentes ya cargadas `'InterK'` (600/700/900) y `'EpocaK'` (500 normal, 300 cursiva).
    - `fundido` (0–1): negro encima de todo (transiciones por oscuridad). `exposicion`: exposición del render (1 por defecto).
    - `sat` (0–1): saturación del color (1 normal, 0 blanco y negro): para el instante congelado y el rebobinado. Cuesta una pasada más.
    - `mb: n` (opcional): desenfoque de movimiento real con n subfotogramas. **Solo para cosas que giran deprisa** (la polea del limitador):
      en la Luna, `mb: 3` sobre cosas que caían dejó **fantasmas** translúcidos y Javi lo vio. Nada de `mb` en caídas.
- `S = { scene, cam, renderer, R, V, THREE, P }`. `S.R` es el kit de realismo (`bomberados/plantillas/realismo/realismo.js` y su `README.md`):
  `R.pbr('nombre', { rep, color, rough, metal, normal })` con texturas reales de Poly Haven ya bajadas: del kit `metal`, `chapa`, `hormigon`,
  `asfalto`, `tierra`, `ladrillo`, `fachada`, `tela_traje`, `cuero`, `vaquero`, `madera`, `hierro`, `caoba`, `paneles`, `piedra`, `muro`…; y de
  `../preparar.py`: `tarima` (suelo de tablas viejas), `hierro_pintado`, `roble`, `ladrillo_fabrica`, `viga` (madera basta), `tablas`,
  `madera_fina` (madera limpia de catálogo), `hierro_forjado`, `hormigon_hueco`, `chapa_lisa`. `R.uvMundo(geo, metros)`. Personas:
  `R.cargarCuerpos()`, `R.curioso()`, y para ropa propia `R.persona`, `R.tela`, `R.RG`, `R.limbS` (ver `curioso()` y `bombero()` en el kit).
  Si necesitas otra textura de Poly Haven, añádela al diccionario `TEXTURES` de `projects/ascensor/preparar.py` **con un comentario con el
  nombre de tu pieza** (otras personas lo tocan a la vez: edita solo tu línea, con una edición pequeña) y ejecútalo
  (`python3 projects/ascensor/preparar.py`); dilo en tu informe.
- Utilidades en `util.js` (`import { torno, ext, sector, contorno, aShape, barrido, tubo, normalMap, ruido, texDe, blur, cl, sm, eo, eio, lerp,
  rnd, camara, orbita } from './util.js'`). Ejemplos del nivel de detalle que buscamos: `projects/niagara/web/central.js` y `generador.js`,
  `projects/abs/web/modulo.js` (el módulo del ABS en corte, lo que más le gustó a Javi), `projects/luna/web/taller.js` (manos y personas del kit).

## Piezas y planos (cada pieza la hace una persona distinta, a la vez)
Tiempos definitivos (segundos del vídeo). Las marcas, en segundos **desde el inicio del plano** (lo que recibe tu `plano()` en `o.m`).

| Pieza | Plano | Tramo | Marcas (desde el inicio del plano) |
|---|---|---|---|
| `palacio.js` | `gancho` | 0,00–5,48 (5,48 s) CLAVE | hombre 0,40 · pedido 0,80 · corten 1,36 · cuerda 1,92 · sale 2,69 · mal 3,09 · mata 3,62 · delante 4,02 · todos 4,58 |
| `palacio.js` | `rebobina` | 5,48–7,01 (1,53 s) RELLENO | dos 0,15 · anos 0,38 · antes 0,70 |
| `fabrica.js` | `fabrica` | 7,01–11,52 (4,51 s) RELLENO | fabrica 0,05 · camas 0,53 · elisha 1,16 · otis 1,46 · subir 2,42 · maquinas 2,74 · colgadas 3,14 · cuerda 4,02 |
| `fabrica.js` | `cae` | 11,52–14,12 (2,60 s) CLAVE corta | cuerda 0,44 · rompia 0,92 · todo 1,67 · caia 1,87 |
| `freno.js` | `muelle` | 14,12–20,13 (6,01 s) CLAVE | invento 0,57 · freno 1,13 · mientras 1,79 · cuerda 2,22 · tira 2,62 · muelle 3,26 · curva 3,82 · esconde 4,54 · garras 5,42 |
| `freno.js` | `garras` | 20,13–26,37 (6,24 s) CLAVE | cuerda 0,36 · rompe 0,92 · muelle 1,64 · estira 2,12 · golpe 2,76 · garras 3,56 · clavan 4,12 · dientes 4,84 · guias 5,48 |
| `palacio.js` | `desenlace` | 26,37–33,94 (7,57 s) CLAVE | anio 0,15 · ahora 2,24 · cortan 3,10 · cuerda 3,53 · plataforma 4,33 · cae 4,89 · centimetros 5,53 · para 6,89 |
| `palacio.js` | `salvo` | 33,94–36,79 (2,85 s) CLAVE | todo 0,15 · salvo 0,45 · caballeros 0,85 · todo2 1,70 · salvo2 2,13 |
| `ascensor.js` | `cables` | 36,79–41,51 (4,72 s) CLAVE | hoy 0,15 · ascensor 0,52 · cuelga 1,00 · varios 1,56 · cables 1,88 · cada 2,58 · solo 4,34 |
| `ascensor.js` | `paracaidas` | 41,51–49,09 (7,58 s) CLAVE | rompieran 0,53 · todos 1,25 · lleva 2,06 · idea 2,45 · otis 2,85 · cunas 3,90 · muerden 4,46 · guias 5,10 · llama 5,98 · paracaidas 6,47 |
| `ascensor.js` | `cierre` | 49,09–50,82 (1,73 s) RELLENO | mandaselo 0,15 · sube 0,96 · andando 1,28 |
| `palacio.js` | `final` | 50,82–52,94 (2,12 s) RELLENO (bucle) | miedo 0,10 · ascensor 0,49 |

Y `gente.js` (no es una pieza con planos: es el módulo de las **personas de 1854** que usan `palacio.js` y `fabrica.js`).

### ⚠️ CAMBIO (Javi, 7-12, 11:30): «que se vea el vídeo muy fluido, que no haya cortes de cámara al cambio de plano»
**Cero cortes de cámara en todo el vídeo.** Manda sobre todo lo de abajo que hable de «tres planos», «cortes secos» o «plano muy cerca»:
- **Dentro de cada pieza, UNA sola cámara continua**: los «planos» A/B/C de un plano y los planos seguidos de la misma pieza (gancho →
  rebobina, fabrica → cae, muelle → garras, desenlace → salvo, cables → paracaidas → cierre) son **un único recorrido de cámara**: la cámara en
  el último fotograma de un plano = la del primero del siguiente (posición, mirada, FOV) y **la misma velocidad** (sin parones ni arranques
  bruscos). Lo que antes era un corte a «muy cerca» es ahora un **empujón** o un **vuelo** de la cámara hasta allí (rápido si es RELLENO, con
  aceleración y frenada suaves). Cerca de algo, la cámara puede pasar rozando (sin atravesar nada).
- **Entre piezas, cortes escondidos en movimiento**: el plano que sale acaba con **el cuadro entero tapado por algo de su escena** (una columna
  oscura que cruza, el hueco oscuro, la nube de polvo) **con la cámara moviéndose**; el que entra empieza **tapado por algo de la suya** y lo
  destapa **siguiendo el mismo movimiento** (misma dirección en pantalla y velocidad parecida). `fundido` solo para dejar el cuadro tapado del
  todo en 1–3 fotogramas justo en el límite; nunca un fundido a negro sobre una imagen quieta.
- **60 fps y movimientos suaves**: curvas sin esquinas (Catmull-Rom o similar con `smoothstep` en los tramos), sin tirones de un fotograma a
  otro; en los movimientos rápidos de cámara, **sin `mb`** (con 3 subfotogramas saldrían fantasmas).
- El **bucle** sigue igual: último fotograma = primero.

| Límite | Sale (acaba tapado por…) | Entra (empieza tapado por… y lo destapa) | Movimiento común |
|---|---|---|---|
| 7,01 rebobina → fabrica | `palacio`: la cámara, yéndose hacia atrás y a la derecha, pasa por detrás de una **columna de hierro oscura** que cruza el cuadro desde el borde derecho hasta taparlo entero | `fabrica`: un **pie derecho de madera oscura / pilar de ladrillo en sombra** tapa el cuadro y sale por el borde izquierdo | la cámara hacia la **derecha** (todo se desliza a la izquierda) |
| 14,12 cae → muelle | `fabrica`: la cámara **avanza** hacia el golpe y la nube de polvo claro llena el cuadro | `freno`: polvo claro que se despeja mientras la cámara **sigue avanzando** | **hacia delante** |
| 20,13 muelle → garras | `freno`: la misma cámara, sin corte (garras empieza donde acaba muelle y vuela hasta la cuerda) | — | continuo |
| 26,37 garras → desenlace | `freno`: la cámara **se mete** en el hueco oscuro entre la garra y el diente | `palacio`: la cámara **sale del mismo hueco** de la plataforma de verdad (1854) — o avanza rozando una columna oscura — y abre a la composición del primer fotograma | el hueco (mismo objeto) |
| 36,79 salvo → cables | `palacio`: la cámara **baja** pegada a la guía de la torre hasta lo oscuro | `ascensor`: desde lo oscuro, la cámara **sigue bajando** por el hueco | **hacia abajo** |
| 50,82 cierre → final | `ascensor`: la cámara **sube** con la cabina hasta lo oscuro de arriba | `palacio`: la cámara **sigue subiendo** desde lo oscuro (entre los sombreros y levitas oscuras de la multitud) hasta el encuadre del primer fotograma | **hacia arriba** |

### Transiciones entre piezas (versión anterior; donde choque con lo de arriba, manda lo de arriba)
- **5,48** `gancho` → `rebobina`: mismo sitio, sin corte (el congelado sigue y empieza a ir hacia atrás).
- **7,01** `rebobina` → `fabrica`: el rebobinado acaba en negro (`fundido` 1 en sus últimos 0,2 s) y `fabrica` empieza en negro y aparece
  (`fundido` de 1 a 0 en sus primeros 0,12 s), justo en «fábrica».
- **14,12** `cae` → `muelle`: **por polvo**: la plataforma se estrella y la nube de polvo claro llena el cuadro en los últimos ≈ 0,3 s de `cae`
  (casi blanco, `exposicion` alta si hace falta); `muelle` empieza en el estudio blanco con el cuadro aún lleno de polvo que se despeja en ≈ 0,3 s
  mientras las piezas del freno vuelan a su sitio.
- **26,37** `garras` → `desenlace`: **por oscuridad**: la cámara se mete en el hueco oscuro entre la garra y el diente (o la guía tapa el cuadro)
  y se funde a negro en los últimos ≈ 0,25 s; `desenlace` aparece desde negro en «1854».
- **36,79** `salvo` → `cables`: **por oscuridad**: la cámara baja deprisa pegada a la guía de la torre hacia lo oscuro (`fundido` 1 en los
  últimos ≈ 0,25 s); `cables` aparece desde negro (≈ 0,15 s) dentro del hueco de un ascensor de hoy, bajando la cámara igual (continuidad).
- **50,82** `cierre` → `final`: la cabina sube hacia la oscuridad de arriba del hueco (`fundido` 1 al final); `final` aparece desde negro en
  el palacio.
- **Bucle**: el **último fotograma de `final` (tl = o.dur) es idéntico al primero de `gancho` (tl = 0)**: misma cámara, mismas poses, misma
  luz. Al volver a empezar el reel no se nota el salto.

## Lo que hace cada pieza

### `gente.js` — las personas de 1854 (módulo compartido; quien lo hace: **exporta pronto una primera versión** y mejórala después)
Con el kit de realismo (malla MakeHuman con esqueleto, ropa hinchando la piel por zonas con corte geométrico de los bordes, telas con trama de
Poly Haven: ver `curioso()` y `bombero()` en `realismo.js`, y `R.persona`, `R.tela`, `R.RG`, `R.limbS`, que ya se exportan). Exporta:
- `export async function cargarGente(S)` → `await S.R.cargarCuerpos([...])` (lo que haga falta). Las piezas la llaman en su `build`.
- `export function caballero(S, o = {})` → `Persona` (la del kit: `.G`, `.posar()`, `.ik()`, `.pegar()`…): **levita** oscura hasta la
  rodilla (negra, gris marengo, marrón muy oscuro, azul noche), chaleco, camisa blanca de cuello alto con corbatín o pañuelo negro, pantalón
  oscuro, botas negras; **sombrero de copa** (malla aparte pegada al hueso de la cabeza: copa alta y ala estrecha curvada, fieltro o seda
  negra con algo de brillo) o bombín bajo (`o.sombrero: 'copa'|'bombin'|false`); a veces barba o patillas (`o.barba`). `o.seed` varía cuerpo,
  colores y detalles.
- `export function dama(S, o = {})` → vestido largo hasta el suelo con **falda ancha de miriñaque** (malla aparte: campana de tela con
  pliegues, pegada a la cadera; que no la atraviesen las piernas), corpiño ajustado de manga larga, chal o capa corta a veces, **capota** (bonnet)
  atada bajo la barbilla. Colores apagados de la época (granate, verde oscuro, azul pizarra, marrón, gris perla, a cuadros discretos).
- `export function obrero(S, o = {})` → mangas de camisa (blanca o de color crudo, arremangadas a veces), chaleco, pantalón de lona con
  tirantes, botas; gorra de visera o de paño, delantal de cuero a veces. Para la fábrica de 1852.
- `export function otis(S, o = {})` → **Elisha Otis** (42 años en 1853–54; hombre corpulento, barba oscura recortada alrededor de la mandíbula
  y sin bigote o con bigote fino, pelo oscuro): `o.levita: true` = en el palacio (levita negra, chaleco, sombrero de copa) · `o.levita: false` =
  en la fábrica (mangas de camisa, chaleco, sin sombrero).
- `export function ayudante(S, o = {})` → un obrero joven con un **hacha de mango largo** (≈ 90 cm, hoja de hierro gris oscuro con filo
  más claro, mango de fresno) en las manos. Pose `hacha(k)`: `k = 0` hacha levantada sobre el hombro derecho con las dos manos (preparado),
  `k = 1` hoja abajo delante del cuerpo (golpe terminado); entre medias, el arco del golpe. Y `p.userData.filo()` → posición en el mundo del
  filo (para que la pieza sepa dónde toca la cuerda).
- Poses que hacen falta (además de las del kit; todas en función de una fase o un `k` para animarlas sin saltos):
  `mirar_arriba` (cabeza y vista hacia arriba, ligera inclinación del cuerpo hacia atrás), `aplaudir` (`fase`), `sombrero_en_alto` (brazo
  levantado con el sombrero en la mano, para lanzar o agitar), `quitarse_sombrero` (`k` 0 → 1: la mano sube al ala, levanta el sombrero y lo
  baja a un lado del pecho o lo alza para saludar: Otis), `tirar_cuerda` (dos manos en una cuerda vertical, el cuerpo hacia atrás: el que maneja
  el torno de la fábrica), `señalar_arriba`, `manos_boca` (susto). El sombrero de copa se puede quitar: `p.sombrero` es la malla.
- `export function multitud(S, o = {})` → `THREE.Group` con una multitud **barata** para el palacio: `o.n` personas en una zona
  (`o.centro`, `o.radio` o una lista de puntos), mirando hacia `o.mira` (un punto: la plataforma). Cerca, personas de verdad (con esqueleto,
  ≈ 27.000 triángulos cada una: **no más de ≈ 24 en todo el palacio**); lejos, **cuerpos posados y horneados sin esqueleto en InstancedMesh**
  (pocos modelos distintos, color por instancia, sombreros incluidos) para que quepan cientos. `G.userData.animar(t, modo)` con modo
  `'mirar'` (cabezas que se mueven un poco), `'murmullo'`, `'aplaudir'`, `'sombreros'` (lanzan sombreros al aire), `'congelado'` (quietos).
  Cuidado con la de lejos: vista desde arriba (≈ 9 m) se ven **copas de sombreros, capotas y hombros**; que no parezcan clones en fila.
- Hoja de pruebas: todos los personajes en fila en el palacio (`entorno 'palacio'`) a 4–6 m, de frente, de espaldas y desde arriba, y las
  poses animadas. Caras: **de cerca son de maniquí**: las piezas las verán a ≥ 3 m o de espaldas; que la barba, el pelo y los sombreros salven
  la silueta.

### `freno.js` — el freno de Otis por dentro, en estudio blanco (planos `muelle` y `garras`) y las piezas que comparte
**Cómo funciona de verdad** (FUENTES.md, frases 5 y 6): la plataforma cuelga de un bastidor (travesaño superior); encima del travesaño, un
**muelle de carro** (ballesta de varias hojas de acero, más gruesa en el centro, abrazada con una brida). La cuerda de subir se ata al
**centro del muelle**. Los extremos del muelle van unidos con bielas cortas a **dos garras** de hierro (trinquetes, «safety dogs») que giran
en un pasador cerca de cada guía. A los lados, **dos guías de madera** (roble, ≈ 15 × 15 cm) verticales con **dientes de sierra** en su cara
interior (paso ≈ 7–8 cm: la plataforma cae «unos centímetros», como mucho un diente). **Mientras la cuerda tira**, sostiene el peso por el
centro del muelle: el muelle **se curva** (arco hacia arriba), sus extremos se acercan al centro y tiran de las garras **hacia dentro**,
lejos de los dientes: la plataforma sube y baja libre. **Si la cuerda se rompe**, nada tira del centro: el muelle **se endereza de golpe**,
sus extremos se separan, **empujan las garras hacia fuera** y la punta de cada garra **entra en el diente** de su guía: la plataforma baja como
mucho hasta el diente siguiente y se queda apoyada en su **cara plana** (el diente es horizontal arriba e inclinado abajo: deja subir, no
bajar). Que funcione así de verdad: la garra apoya en la cara plana del diente, nada atraviesa nada, y en el estado final la plataforma ha
bajado lo que toca y está quieta.
- `muelle` (6,01 s, CLAVE): «Así que inventó un freno» → estudio blanco (`entorno 'blanco'`, suelo blanco infinito con sombra de contacto
  suave, referencia 3 de `engine/REFERENCIAS.md`: el Porsche que se monta solo). Empieza con el cuadro lleno de polvo claro que se despeja
  (viene de la caída de la fábrica). **Las piezas vuelan a su sitio y se monta sola** (las dos guías dentadas, la plataforma de tablas, el
  travesaño, el muelle, las garras, las bielas) entre 0 y ≈ 1,8 s. «la cuerda» (2,22) → baja la cuerda y se ata al centro del muelle,
  rótulo «• CUERDA»; «tira» (2,62) → la cuerda se tensa y la plataforma sube un poco; «un muelle» (3,26) → rótulo «• MUELLE DE CARRO»;
  «se curva» (3,82) → el muelle se arquea (cámara hacia él: un empujón que frena); «esconde dos garras» (4,54–5,42) → las garras giran hacia
  dentro, lejos de los dientes; rótulo «• GARRA». Rótulos en texto oscuro (`color: '#1b1c1e'`) sobre el blanco.
- `garras` (6,24 s, CLAVE): «Si la cuerda se rompe» (0,92) → la cuerda se parte por encima del muelle (fibras que saltan; el trozo de arriba
  sube y sale del cuadro); «el muelle se estira de golpe» (2,12–2,76) → el muelle se aplana de golpe (con un pequeño rebote de las hojas) y empuja
  las garras hacia fuera; la plataforma empieza a caer; «las garras se clavan» (3,56–4,12) → **muy cerca**: la punta de la garra entra en el
  diente y se para, con un tirón; «dientes de las guías» (4,84–5,48) → rótulo «• GUÍA DENTADA»; la plataforma, quieta tras bajar un poco.
  Al final, la cámara se mete en el hueco oscuro entre la garra y el diente y se funde a negro (≈ 0,25 s).
- **Exporta (pronto, aunque sea provisional, y mejóralo después; la usa `palacio.js`)**:
  - `export function plataformaOtis(S, o = {})` → `THREE.Group` en metros (y arriba, el suelo de la plataforma en y = 0, centrada en x = z = 0,
    las guías NO incluidas) con: tablas del suelo (≈ 1,8 × 1,8 m), bastidor y travesaño superior (≈ 2,3 m por encima del suelo), muelle,
    bielas y garras. `G.userData.set(curva)`: `curva = 1` → muelle curvado y garras dentro (cuerda tirando); `curva = 0` → muelle recto y
    garras fuera; los valores intermedios, continuos. `G.userData.enganche` (Vector3 local: el ojo del centro del muelle donde se ata la
    cuerda), `G.userData.separacion` (distancia entre las caras dentadas de las dos guías), `G.userData.garras` (las dos mallas de garra, para
    planos cerca), `o.carga: true` → cajas de madera, barriles y sacos encima (como en el grabado de 1854).
  - `export function guiaDentada(S, alto, o = {})` → una guía de roble de `alto` metros con los dientes en su cara `o.lado` (+1/−1 en x),
    y `export const PASO` (paso de los dientes en m). Para la torre del palacio (≈ 14 m) y para el estudio.
  - `export function materialCuerda(S)` y `export function tuboCuerda(S, puntos, radio = 0.018)` → la **cuerda de cáñamo** (3 cabos
    retorcidos, fibras sueltas, color paja grisáceo) como `Mesh` a lo largo de una curva, con la textura del trenzado que se repite bien a lo
    largo (UV en metros). La usan `palacio.js` y `fabrica.js` para que la cuerda sea la misma en todo el vídeo. Y, si puedes,
    `export function fibras(S, n)` → `InstancedMesh` de fibras sueltas para el corte y el deshilachado (cada pieza las anima a su manera).

### `palacio.js` — Nueva York, 1854 (planos `gancho`, `rebobina`, `desenlace`, `salvo`, `final`): el primer fotograma del vídeo
**El escenario**: el **Crystal Palace de Nueva York** (Exposición de la Industria de Todas las Naciones, 1853–54): un palacio enorme de **hierro
fundido y cristal** con planta de cruz griega y una **cúpula** central; columnas de hierro esbeltas con capiteles, arcos de hierro calado,
galerías altas con barandillas (con gente asomada), techo de cristal con nervios de hierro, suelo de tarima, luz de día que entra desde arriba
con **rayos visibles en el polvo** (sutiles, sin brillos); objetos de la exposición alrededor (estatuas, maquinaria, telas), colores apagados
(hierro pintado crema o gris claro con detalles rojos y azules muy desvaídos). En medio, la **torre de Otis**: dos guías dentadas de roble
de ≈ 14 m (las de `freno.js`), arriostradas con maderos en diagonal, con un travesaño arriba y una **polea** grande por la que pasa la cuerda
hacia un torno en el suelo; la **plataforma** (`plataformaOtis` con `carga: true`) a **≈ 9 m** del suelo; **Otis** de pie en ella (de
`gente.js`, con levita y sombrero de copa); a su lado, un **ayudante con el hacha** de pie en una **pasarela** estrecha (tablón con
barandilla) atornillada a la torre un poco por encima de la plataforma, con el hacha junto a la cuerda que sube del muelle a la polea; abajo,
la **multitud** con sombreros y capotas mirando hacia arriba (`multitud` de `gente.js`), y gente en las galerías. Hasta que `gente.js` y
`freno.js` tengan sus funciones, usa provisionales con la misma forma (y cámbialas en cuanto existan: impórtalas con `import()` dinámico
dentro de un try/catch para que tu pieza funcione aunque el otro archivo aún no exista).
- `gancho` (5,48 s, CLAVE, **el primer fotograma del vídeo**: es lo que decide si la gente se queda). **Todo a cámara lenta (≈ 1/8)**: el
  hacha baja despacísimo, el polvo flota, la cuerda se balancea un poco, la gente apenas se mueve. Tres planos:
  - **A (0–2,55, frase 1)**: el primer fotograma ya en marcha, sin plano de situación: encuadre vertical de abajo arriba que lo cuenta todo
    de un vistazo: la polea arriba, la cuerda tensa, **Otis en la plataforma** a 9 m, **el hacha levantada** junto a la cuerda, y abajo las
    cabezas de la multitud (o la multitud pequeña al pie de la torre). La cámara empuja despacio hacia arriba. En «corten» (1,36) el hacha
    empieza a bajar (cámara lenta).
  - **B (2,55–≈ 4,45, frase 2)**: **efecto vértigo**: la cámara junto al borde de la plataforma, al lado de las botas de Otis, mirando abajo
    a la multitud a 9 m; se aleja mientras cierra el encuadre (el borde y las botas quedan igual y el suelo se hunde). Las caras miran hacia
    arriba (de lejos: de cerca son de maniquí).
  - **C (≈ 4,45–5,48)**: cerca del hacha y la cuerda (sin la cara del ayudante: brazos, mango, hoja, cuerda): en «todos» (4,58) **el filo
    toca la cuerda, saltan las primeras fibras… y TODO SE CONGELA**: `sat` baja de 1 a ≈ 0,25 en 0,15 s; fibras, polvo y astillas quietos en
    el aire; la cámara **sigue moviéndose despacio** dentro del instante congelado (un giro lento de ≈ 10–15° alrededor del hacha).
- `rebobina` (1,53 s, RELLENO): sigue congelado; en «Dos» (0,15) **todo va hacia atrás muy deprisa**: el hacha sube, las fibras vuelven a la
  cuerda, la plataforma baja hasta el suelo (antes de subir a Otis), la gente camina de espaldas, la cámara se aleja hacia atrás; en el aire,
  un **contador grande** (`grande: true`) que baja **1854 → 1853** («años», 0,38) **→ 1852** («antes», 0,70). `sat` ≈ 0,2. Fundido a negro en
  los últimos 0,2 s (sin `mb`).
- `desenlace` (7,57 s, CLAVE): desde negro en «1854» (0,15), **la misma composición del primer fotograma** (plano A) con el rótulo
  «NUEVA YORK · 1854» (≈ 1,5 s; puede escribirse letra a letra); la cámara se acerca despacio; en «Ahora sí» (2,24) el ayudante coge
  impulso; «cortan» (3,10) → esta vez **sin congelar**: el hacha corta la cuerda; «cuerda» (3,53) → la cuerda se separa y el trozo de arriba
  **sale disparado hacia arriba** (latigazo); «la plataforma» (4,33) → **cámara lenta**: la plataforma empieza a bajar (la gente se tapa la
  boca); «cae» (4,89) → **plano muy cerca dentro de la guía**: el muelle se aplana y la garra salta hacia el diente; «centímetros» (5,53) → la
  garra entra en el diente; «y se para» (6,89) → **golpe seco**: la plataforma quieta, ha bajado un palmo; Otis ni se ha movido. Un instante
  de silencio.
- `salvo` (2,85 s, CLAVE): «Todo a salvo, caballeros. Todo a salvo» → **Otis se quita el sombrero y saluda** (mejor visto de espaldas o de
  tres cuartos desde detrás, con la multitud delante, o de lejos); la frase **escrita en el aire, palabra a palabra con la voz** (letra de la
  época `EpocaK`, blanca, limpia; puedes pintarla en tu propio canvas como la cita de Tesla de `projects/niagara/web/cataratas.js`,
  `crearCita`/`citaPintar`) sobre la multitud; **la gente aplaude y lanza sombreros** («todo2», 1,70). Al final, la cámara baja deprisa
  pegada a la guía hacia lo oscuro (`fundido` 1 en los últimos ≈ 0,25 s) → el ascensor de hoy.
- `final` (2,12 s, RELLENO, bucle): desde negro, la cámara llega al encuadre del primer fotograma (plano A) y **en tl = o.dur todo es idéntico
  a `gancho` en tl = 0** (cámara, poses, hacha levantada, plataforma arriba, luz, `sat` 1). Pruébalo comparando las dos imágenes.

### `fabrica.js` — Yonkers, 1852: la fábrica de camas (planos `fabrica` y `cae`)
**El escenario**: la fábrica de somieres y camas de Maize & Burns (sin letreros ni nombres): nave de **ladrillo** de dos plantas con
ventanas altas de arco, pies derechos y vigas de madera, suelo de tablas gastadas con serrín y virutas; **cabeceros y bastidores de camas de
hierro** apilados (barras torneadas, perillas de latón), maquinaria pesada de hierro fundido de la época (un torno, una taladradora de
columna, poleas y correas de cuero colgando de un eje de transmisión en el techo); un **hueco abierto entre plantas** (montacargas) con una
**plataforma de madera colgada de una cuerda** que pasa por una polea arriba y baja a un **torno** de manivela que manejan obreros (de
`gente.js`); sin freno de ningún tipo (eso es lo que inventa Otis después). Luz de día por las ventanas (`entorno 'taller'` o `'desvan'`).
- `fabrica` (4,51 s, RELLENO: tres planos cortos, cortes secos, la cámara siempre algo en movimiento):
  - 0–1,16: «fábrica de camas» → la nave con los cabeceros de hierro apilados en primer término (camas, 0,53).
  - 1,16–2,42: «Elisha Otis» → Otis (`otis(S, { levita: false })`, mangas de camisa y chaleco) de pie junto al hueco **mirando hacia arriba**,
    visto de espaldas o de tres cuartos a ≥ 3 m; rótulo «• ELISHA OTIS» con línea fina.
  - 2,42–4,51: «subir máquinas colgadas de una cuerda» → la plataforma con una **máquina pesada** (un torno de hierro) sube por el hueco
    colgada de la cuerda (cámara desde abajo, o en la planta de arriba viéndola llegar); en «cuerda» (4,02), la cuerda tensa, cerca, crujiendo.
- `cae` (2,60 s, CLAVE corta): «se rompía» → **muy cerca**: los cabos de la cuerda se deshilachan uno a uno (0,44–0,92) y la cuerda **se
  parte** (0,92); «todo caía» (1,67–1,87) → la plataforma con la máquina **cae por el hueco** (vista desde abajo o desde arriba) y **se
  estrella** contra el suelo de abajo: tablas que se astillan, la máquina que rebota, polvo. En los últimos ≈ 0,3 s, la **nube de polvo claro
  llena el cuadro** (transición al estudio blanco del freno). Los obreros se apartan (de lejos). Nada atraviesa nada (la máquina no se hunde en
  el suelo).
Usa la cuerda de `freno.js` (`tuboCuerda`, `materialCuerda`, `fibras`) y las personas de `gente.js` (hasta que existan, provisionales).

### `ascensor.js` — el ascensor de hoy por dentro (planos `cables`, `paracaidas` y `cierre`)
**Un ascensor eléctrico de tracción de hoy, en corte** (genérico, sin marca ni logotipo): el **hueco** de hormigón (corte de una pared para
verlo por dentro), las **dos guías** de acero en T a los lados de la cabina, la **cabina** (acero inoxidable, puertas cerradas, luz dentro,
**dos personas** de `S.R.curioso()` dentro vistas por el corte, de lejos o de espaldas) con su **bastidor** (el «chasis» de perfiles que la
rodea) y las **rozaderas**; arriba, la **máquina** con la **polea de tracción** (motor), **seis cables de acero** que van del bastidor de la
cabina, por la polea, al **contrapeso** (bloques de hierro en su bastidor, con sus guías); el **limitador de velocidad**: una polea más pequeña
arriba, con contrapesos que se abren con la velocidad, por la que pasa un cable fino en bucle hasta una polea tensora en el foso; ese cable se
une a una **palanca** del bastidor de la cabina que tira de los **paracaídas**: dos cajas de acero abajo del bastidor, abrazadas a las guías,
con **cuñas** dentro que, al subir, aprietan la guía (FUENTES.md, frases 9 y 10). Luz de hueco: oscuro, con la luz de la cabina, algún foco de
obra y la luz que entra por el corte (`entorno 'tunel'` o `'mono'`).
- `cables` (4,72 s, CLAVE): desde negro, la cámara baja por el hueco (sigue el movimiento del final del palacio) y encuentra la cabina en corte
  («ascensor», 0,52); «cuelga de varios cables» (1,00–1,88) → se marcan los **seis cables** (rótulo «× 6» o los seis resaltados uno a uno, sin
  brillos: un tono más claro); «cada uno podría sostenerlo él solo» (2,58–4,34) → **cinco se desvanecen** y la cabina sigue colgada de uno.
- `paracaidas` (7,58 s, CLAVE): los cinco vuelven en un instante; «se rompieran» (0,53) → **los seis se parten** (latigazo hacia arriba) y la
  cabina **empieza a caer**; «la idea de Otis» (2,45–2,85) → arriba, la **polea del limitador** gira cada vez más deprisa (`mb` solo aquí)
  hasta que sus contrapesos se abren y la **bloquean**; rótulo pequeño «• LIMITADOR DE VELOCIDAD»; su cable tira de la palanca de la cabina;
  «unas cuñas que muerden las guías» (3,90–5,10) → **muy cerca**: las cuñas suben y aprietan la guía, saltan unas chispas pequeñas (sin
  halos), la cabina se para suave; «Se llama paracaídas» (6,47) → rótulo grande «• PARACAÍDAS» con línea a la caja de las cuñas.
- `cierre` (1,73 s, RELLENO): la cabina, ya a salvo, vuelve a subir por el hueco y la cámara sube con ella hasta la oscuridad de arriba
  (`fundido` 1 al final).

## Cómo eran las cosas (referencias reales; nada de rótulos ni marcas de la época)
- **La prueba de 1854** (grabados de la época y relatos de la empresa Otis, `FUENTES.md`): Otis, con levita y sombrero de copa, de pie en una
  plataforma abierta cargada de cajas y barriles, izada muy alto en una torre de dos guías dentro del Crystal Palace, delante del público; un
  ayudante corta la cuerda; la plataforma baja unos centímetros y se para; Otis saluda: «All safe, gentlemen, all safe».
- **Ropa de 1850**: hombres con levita o chaqué oscuros, chaleco, cuello alto, corbatín, sombrero de copa o bombín, barbas y patillas; mujeres
  con vestido largo de falda muy ancha (miriñaque), corpiño, chal y capota; obreros en mangas de camisa, chaleco, tirantes y gorra. Colores
  apagados, telas mate.
- **Ascensor de hoy**: cables de acero de ≈ 10–13 mm (6 en la imagen; lo normal es de 4 a 8), guías en T de acero, paracaídas de cuñas, limitador
  arriba con su cable en bucle hasta el foso. Sin cifras ni marcas.
- **Textos que se pueden enseñar** (y ninguno más): «• ELISHA OTIS», «1854», «1853», «1852», «NUEVA YORK · 1854», «• CUERDA», «• MUELLE DE CARRO»,
  «• GARRA», «• GUÍA DENTADA», «Todo a salvo, caballeros. Todo a salvo», «× 6», «• LIMITADOR DE VELOCIDAD», «• PARACAÍDAS».

## Probar tu pieza (modo laboratorio)
```bash
cd /home/user/kiria-producer
LABINIT='window.LAB={pieza:"freno",plano:"muelle",cargar:["freno"],entornos:["blanco"],o:{dur:6.01,m:{invento:0.57,freno:1.13,mientras:1.79,cuerda:2.22,tira:2.62,muelle:3.26,curva:3.82,esconde:4.54,garras:5.42}}}' PR=0.5 node projects/ascensor/web/capture.mjs out/lab_freno "0,1,2,3,4,5,6"
```
Saca JPG en `out/lab_<pieza>/` (t en segundos del plano). `PR=0.5` = 540 × 960 (rápido); para ver detalle, `PR=1`. Con `--range a b w n` saca
n fotogramas seguidos (para ver el movimiento). Las marcas de cada plano están en la tabla de arriba (cópialas tal cual en `o.m`). Si tu pieza
importa otras (`gente.js`, `freno.js`), pon también sus nombres en `cargar` solo si son piezas con planos; los módulos se importan solos.
Junta varios fotogramas en una hoja con PIL y **míralos de verdad** (herramienta Read sobre la imagen) después de cada cambio; repite hasta que
parezca una foto. Mide cuánto tarda un fotograma a `PR=1`: **no más de ~3 s por fotograma**. Lo caro en SwiftShader: materiales con
`transmission`, sombras de más de 2048 px, más de 1–2 luces con sombra, miles de objetos sueltos (usa InstancedMesh o fusiona), muchas personas
con esqueleto, posprocesos, `mb` alto. **`capture.mjs` esconde los errores de compilación de los sombreadores** (filtra «VALIDATE_STATUS
false»): si algo sale negro o no sale, sospecha de tu sombreador. Los errores de la página salen por consola como `[page] ...`.
El disco va justo (≈ 4,5 GB libres para todos): borra tus fotogramas de prueba viejos de `out/lab_<pieza>`.

## Reglas de realismo (obligatorias)
- Medidas reales en metros. Materiales PBR creíbles (roble aceitado con veta; hierro forjado gris oscuro con marcas de martillo; acero de
  muelle pavonado casi negro con algo de brillo en los cantos; cáñamo mate; hierro fundido pintado; latón apagado; acero inoxidable cepillado;
  hormigón; fieltro de sombrero), aristas con bisel, pequeñas imperfecciones, colores apagados y reales.
- **Prohibido**: desenfoque de profundidad, brillos/halos (bloom, glow), colores saturados de juguete, texto o logotipos de marcas reales,
  **caras de personas de cerca** (las de MakeHuman son de maniquí: personas a ≥ 3 m, de espaldas o de tres cuartos desde detrás; manos sí),
  efectos «de dibujo».
- **Nada atraviesa nada** (Javi lo revisa: «comprueba que no haya cosas que atraviesen»): manos que agarran el mango de verdad, la garra que
  apoya en el diente sin hundirse, la máquina que no se mete en el suelo al caer, piernas dentro de la falda. Las capas de polvo o niebla a una
  altura fija cortan lo que está cerca de la cámara: cuidado.
- **Sin saltos**: una animación por ciclos tiene que empezar cada ciclo donde acabó el anterior; los cortes, solo en los límites de plano o de
  sub-plano (en un cambio de idea). `engine/saltos.py` revisa el vídeo entero y encuentra cualquier salto de un fotograma.
- Luz: el HDRI da los reflejos (lo que hace que el metal parezca metal); añade 1–3 focos para modelar y sombras de contacto en el suelo.
- Cámara (método de los reels de referencia): tranquila, una sola idea por movimiento (un empujón o un giro que frena suave, con `eio`/`eo`);
  **la imagen cambia en la palabra que la nombra** (usa las marcas `o.m`). **Nada de órbitas largas de dron** alrededor de nada (regla 4).
- Cuadro vertical 9:16: el protagonista en el centro, sitio arriba para rótulos y abajo para subtítulos (franja de y ≈ 1.330–1.530 libre de
  cosas importantes).

## No hagas
- No toques archivos de otros ni hagas commits (los hace quien coordina). No instales nada. No bajes cosas de fuera salvo Poly Haven con
  `preparar.py`. No uses máquinas de ayuda.

## Informe final (corto)
Qué has construido (por plano), cuánto tarda un fotograma a PR=1, la ruta de la hoja de fotogramas final (`out/lab_<pieza>/hoja.jpg`),
qué exportas para los demás, qué assets nuevos usas y qué no te convence todavía.
