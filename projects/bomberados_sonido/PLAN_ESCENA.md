# «¡Ya ha explotado!» (la velocidad del sonido) — contrato de la escena

Reel de Bomberados (1080 × 1920, 60 fps, 34,3 s). Ficha de Adrián, VIERNES 1, vídeo 1. Guion: `script.txt`; datos y por qué: `FUENTES.md`. La voz de Javi ya está puesta (`tiempos.json` es el definitivo).
**El molde** (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES»): el fenómeno entero de un vistazo, UNA sola escena que se transforma, un dron que no para, poquísimo texto pegado a las cosas.
Tiene que parecer VÍDEO REAL grabado por un dron, de día y con sol, no un catálogo 3D ni un videojuego.
**La idea** (una sola): revienta un depósito a su espalda y él sigue silbando, porque el sonido aún viene de camino. Por la tubería de acero le llega 15 veces antes; por el vacío, nunca.

## 0. CAMBIO DE DIRECCIÓN (27 dic, 19:05 UTC) — lo ha pedido Javi: «como antes, con personajes reales, y que sea cinematográfico»
**Manda sobre lo de abajo.** Dos cambios para todos:

**A · LUZ DE CINE.** `luz.js` ya está cambiada: última hora de la tarde, sol BAJO y dorado (19°) que entra por la derecha y un poco por detrás del dron, sombras larguísimas, sombra azulada, y un acabado de colorista metido en el mapeo de tonos.
- **La dirección del sol se lee de `E.dir` y su color de `E.sol.color`. Nadie la escribe a mano.** Ahora es [−0,496, 0,327, 0,804]: 1 m de alto echa 2,9 m de sombra hacia (+0,53, −0,85). Lo que esté COCIDO con el sol de antes (−0,498, 0,742, 0,449) se vuelve a cocer: árboles, sombras del mapa, sierras, luz del humo.
- Todo ShaderMaterial propio que pinte algo opaco o luminoso acaba con `#include <tonemapping_fragment>` y `#include <colorspace_fragment>`: así lleva el mismo acabado que lo demás.
- Colores: luces doradas, sombras hacia el azul verdoso. Nada blanco puro al sol salvo el fuego, el cielo no es azul de mediodía.
- **campo**: hora dorada de verdad: cielo que va de crema y melocotón en el horizonte a un azul profundo arriba, cúmulos con el lado derecho encendido en oro y la panza malva; calima dorada que separa los planos del fondo; sombras largas de árboles, lindes, casas y lomas cruzando los campos (es lo que hace espectacular el plano desde 410 m), y sombras de nubes grandes. · **terraza**: hierba con el filo al sol y motas de pelusa flotando a contraluz cerca del dron. · **planta/bola**: humo con el lado derecho dorado y el izquierdo azul oscuro. · **onda**: el polvo se enciende con el sol bajo. · **letras**: el sol les da de lado (cos ≈ 0,5 en la cara): que la cara siga siendo lo más vivo del cuadro, con sombra larguísima. · **tubo**: reflejo dorado a lo largo del lomo; la tira de sombra pintada, hacia donde cae ahora. · **vacío**: luz dura de lado, como en el espacio.

**B · MÁS PERSONAS: ÉL YA NO ESTÁ SOLO.** Son tres bomberos y actúan:
- **ÉL** (`heroe.js`, `SIT.HEROE`): silba y no se entera.
- **LA COMPAÑERA** (`companera.js`, `SIT.COMPA`): está al borde, al otro lado de la tubería, y LO VE. En el fotograma 0 está a la derecha del cuadro (x 834–1.082 px, cabeza en y ≈ 690–800), más pequeña que él, de espaldas, con las manos subiendo a la cabeza delante de la bola de fuego. Se queda sin habla, le mira a él, señala la explosión, y en `T.el2` echa a correr hacia él junto a la tubería. Le toca el hombro izquierdo (el de la derecha de la imagen) por encima de la tubería en `TB.bum − 0,55`; él empieza a volverse hacia ella, aún silbando… y ¡BUM! Los dos se llevan el susto de su vida.
- **EL CONDUCTOR** (`conductor.js`, `SIT.CONDUCTOR`): veterano, junto a la boca de llenado del camión. Se le ve en la subida (6,3–7,3 s) y en la pregunta (20,3–26,9 s).
- En el vacío flotan los dos: él delante, a la izquierda, grande, gritando a cámara; ella detrás y a la derecha, más pequeña, dando vueltas y gritándole a él con las manos de bocina. No se oye nada. Su silueta puede pasar por delante del fogonazo.
- En la pregunta, ella se ha quedado junto a él (`SIT.COMPA.llega`): miran el hongo, se miran, miran al dron.
- El tiempo de la gente es **`S.cuento(t)`** (segundos que «lleva pasado»: hacia atrás al rebobinar, lento a cámara lenta).
- **heroe**: cambios: (1) `TB.bum − 0,55`: nota los toques en el hombro izquierdo y gira la cabeza hacia ella (a su izquierda), con los morros aún silbando; el ¡BUM! le pilla así. (2) En la pregunta, comparte miradas con ella (está a su izquierda, al otro lado de la tubería). · **rotulos**: anclas nuevas `P('amiga', t)` (encima de su casco) y `P('amigaCara', t)`: ningún rótulo encima de ella. · **terraza**: nada donde pisan: `SIT.COMPA`, su pasillo de carrera (z 0,2–0,75, x 0,3–5,3) y `SIT.CONDUCTOR` (radio 0,6 m). · **tubo**: soportes que no pisen ese pasillo (nada más allá de |z| 0,2).

## 1. Qué se ve (los tiempos cuelgan de la voz: `S.T` y `S.TB`)
| Frase | Lo que pasa |
|---|---|
| 1 · 0,0 «¡Que alguien avise a este bombero: el depósito ya ha explotado!» | **Fotograma 0**: el bombero, de medio cuerpo, de cara a nosotros, SILBANDO tan tranquilo con la mano izquierda en una tubería de acero que va recta hasta una planta de gas, 2 km más allá, en la llanura; y allí, justo al final de la tubería y al lado de su cabeza, un depósito que ACABA de reventar: bola blanca y naranja que ya mide 180 m y crece muchísimo. EN SILENCIO: solo silbido, pájaros y brisa. A los 0,41 s (`TB.noto1`) la tubería le tiembla en la mano, saltan unas gotas, él la mira un instante y sigue silbando (el secreto que se descubre al volver a verlo). El dron se aparta según crece la bola. |
| 2 · 3,6 «El sonido aún viene de camino.» | Más alto: por los campos avanza hacia nosotros EL SONIDO (`S.frente`): un frente bajo de polvo que tumba los cultivos y sacude los árboles, con su rótulo encima. Él, silbando. **¡BUM! a los 6,0 s** (`TB.bum`), en un hueco sin voz: respingo, polvo, casco, manos a la cabeza, se gira. La sacudida lanza al dron hacia arriba. |
| 3 · 6,6 «Por el aire va a 340 metros por segundo.» | A 410 m de altura: el hongo, los campos y SEIS anillos en el suelo con centro en el depósito, uno cada 340 m; se encienden de uno en uno (`S.barrido`, `S.marcas`), del depósito a los pies del bombero (que se ve diminuto, abajo, junto a su camión rojo). |
| 4 · 9,6 «Pero su mano lo notó antes.» | El tiempo se REBOBINA (hongo y anillos vuelven al depósito) mientras el dron cae hasta su mano. Vuelve a reventar, en silencio y a tiempo real (`TB.flash2`): a los 0,41 s la tubería tiembla (`TB.noto2`), él deja de silbar y se mira la mano. |
| 5 · 11,5 «La tubería es de acero: ahí va a 5.000.» | Otra vez, a cámara lenta: la tubería entera desde la planta hasta su mano. Un pulso NARANJA corre por el acero (`S.pulso`) y la va dejando encendida; cuando llega a la mano (`TB.llega3`) el anillo del aire solo ha andado 139 m. |
| 6 · 14,2 «Si fuera de vidrio, a 4.800.» | La tubería se vuelve de VIDRIO de la mano hacia allá (`S.vidrio`): transparente, con agua dentro. Pulso VERDE: llega casi igual, un pelo más tarde (`TB.llega4`). |
| 7 · 16,8 «Y en el vacío, el sonido no se transmite.» | El MUNDO entero se cae bajo sus pies (`S.mundo`), el cielo se vuelve negro con estrellas y él se queda flotando sin tocar NADA, con máscara y botella. A lo lejos, el depósito revienta: un fogonazo redondo y MUDO (`S.edadV`). Él grita y no se oye nada. |
| 8 · 20,2 «Del fogonazo al ¡bum!, seis segundos: ¿a qué distancia ha explotado? ¿A, B o C? Comenta.» | El mundo vuelve de golpe (`TB.golpe`). Plano abierto: él a un lado y la explosión al otro; con «fogonazo» revienta, seis segundos a toda prisa, y con «bum» le llega (`TB.bum5`). Cronómetro: 6 s. Tres respuestas grandes: 600 M · 2 KM · 6 KM. NADA en la imagen da la solución (ni anillos ni metros). |
| 9 · 27,1 «¡Bomberados! Que estudiar sea tu mayor adicción. Por 11,90 al mes.» | De la llanura salen LETRAS GIGANTES (`S.letras`), con el hongo detrás: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 €/MES. Es el momento más importante de la venta. |
| 10 · 31,4 «¡Mándaselo a quien oposite contigo!» | Las letras se hunden, el hongo se rebobina hasta el depósito ENTERO y el dron vuelve a su sitio: él silba. En los últimos 0,2 s nace el fogonazo: el final enlaza con el principio. |

## 2. Lo que ya está hecho y no se toca (lo cambia solo quien dirige)
`sitios.js` (EL MAPA; `hT(x, z)` = la altura del suelo, la verdad para todos; `yTubo(x)`), `estado.js` (EL TIEMPO: S y TB), `camara.js`, `luz.js` (sol por detrás y a la derecha del dron: [−0,498, 0,742, 0,449]),
`sonido_real.js` (montaje: anclas `P(nombre, t)`, decorado de cajas, `comprueba()`), `index.html`, `video.json`, `tiempos.json`. Léelos ENTEROS antes de escribir. Si algo del contrato no puede ser, dilo en «avisos» con el cambio exacto que propones.
Ejes: Y arriba; el dron mira SIEMPRE hacia +X; izquierda de la imagen = −Z, derecha = +Z. Él está en el origen (y = 0, el borde de un páramo); la llanura, a y = −38; el depósito, en x = 2.040, z = 0. yaw 0 mira a +Z, 90° a +X, −90° a −X (al dron).
**El fov va de 20 a 60**: con fov 20, un objeto de 5 m a 500 m mide 54 px. Lo lejano se ve con teleobjetivo: tiene que aguantar.
Todo lo que se cae en el vacío va en el grupo MUNDO (lo mete ahí el montador). El bombero, las estrellas y el cielo (`campo.cielo`) van en la escena.

## 3. Módulos: `export async function makeX(THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P, MUNDO }) → { G, set(t, cam), … }`
- **campo.js** `makeCampo` → `{ G, cielo, set }`: TODO el suelo (de los pies del bombero al horizonte: páramo, borde, ladera, llanura de cultivos), árboles, caminos, setos, casas de labor, las sierras del fondo y el cielo con nubes.
- **terraza.js** `makeTerraza` → `{ G, set }`: lo que hay ENCIMA del suelo cerca de él (r < 60 m): hierba, matas, piedras, y la autobomba (SIT.CAMION, en `camion.js`).
- **planta.js** `makePlanta`: la planta de gas (esferas, depósitos, tuberías, valla), el depósito entero (`S.edad(t) < 0`) o reventado. **bola.js** `makeBola` → `{ G, set, listo(t) }`: la explosión, pintada con el libro de fotogramas de `web/bola/`.
- **onda.js** `makeOnda`: el frente del sonido (polvo) y su golpe en la terraza; y lo de dentro de **onda_suelo.js** (la función `ondaSuelo` que llaman todos los suelos: cultivos que se tumban, luz del fuego, los seis anillos).
- **tubo.js** `makeTubo`: la tubería, sus soportes, la columna del hidrante, la manguera al camión; acero ↔ vidrio; los pulsos y el temblor.
- **heroe.js** `makeHeroe`: el bombero. Da `ancla('cabeza' | 'boca' | 'mano' | 'cuerpo', t)` → [x, y, z].
- **letras.js** `makeLetras`: la oferta gigante. **vacio.js** `makeVacio`: las estrellas, el fogonazo mudo y el paso al vacío.
- **rotulos.js** `makeRotulos(RH) → { dibujar(t) }`: los textos sobre la imagen (2D).
- **../sfx_track.py**: el sonido, que aquí es el protagonista.
Cada módulo añade lo suyo a su G.

## 4. Reglas
1. **Función pura de t.** Ni Math.random, ni Date, ni estado que dependa del fotograma anterior: cada máquina empieza en un fotograma distinto. Ruido con senos o hash propio. Lo que se mueve solo (brisa, nubes, pájaros) va con `S.reloj(t)`, que salta hacia atrás en `S.salto` (en pleno vacío, cuando el mundo no se ve): así el último fotograma es igual que el primero. OJO: el tiempo de la explosión va adelante, ATRÁS y a cámara lenta: todo lo que dependa de ella sale de `S.edad(t)` y `S.frente(t)`, nunca de t.
2. **Nunca segundos a mano**: todo de `S.T` / `S.TB` y funciones de S.
3. **Nada atraviesa nada.** Pies clavados; manos que agarran de verdad.
4. **Coste**: el fotograma entero ≤ 2,2 s a PR 1 en esta máquina (la GPU es la CPU). InstancedMesh para lo repetido, geometrías fundidas por material, texturas ≤ 4096 y en webp (todo lo cocido de un módulo, ≤ 8 MB); lo que no se ve en un tramo, `visible = false`. Nada de reconstruir geometría pesada por fotograma. castShadow solo lo que echa sombra visible (la sombra buena cubre 18 m alrededor de él; en la oferta, 270 m alrededor de las letras). Lo lejano lleva su sombra pintada o cocida.
5. Sin desenfoque, estelas, brillos (bloom) ni niebla que lave la imagen (una bruma leve y azulada de lejos, sí: da la distancia). Colores de luz de día. Sin marcas reales: solo BOMBERADOS, y BOMBEROS / 112 genéricos. Matrículas en blanco.
6. Nada «de juguete»: cantos redondeados, suciedad, desgaste, variación, escala correcta. De lejos, siluetas y detalles que delatan lo real; de cerca, materiales PBR.
7. renderOrder: cielo −10 · explosión 10–14 · polvo del frente 16–18 · pulsos y vidrio 20–23 · polvo del golpe en la terraza 24–25 · fogonazo del vacío y estrellas −9 … −5.
8. Subtítulos en y ≈ 330 (franja 250–420 px sin nada importante); nada útil por debajo de y 1660 ni en x > 940 entre y 900 y 1600.
9. **En ninguna parte** se dice ni se escribe la distancia total (2.040 m / 2 km) salvo en las tres opciones, ni que más rápido sea más fuerte, ni consejos de seguridad.

## 5. Cómo se prueba (4 núcleos compartidos: usa SIEMPRE el turno)
```bash
F=<scratchpad>/sonido/foto.sh        # foto.sh <carpeta de salida> <PR> '<json>'
INI='window.SOLO="campo,tubo";' $F <salida> 0.5 '[{"n":"a","t":0},{"n":"b","t":4.6}]'
INI='window.SOLO="heroe";window.CAM_OVR=()=>[-2.6,1.7,-0.4, 0,1.6,-0.5, 20];' $F <salida> 1 '[{"n":"z","t":2}]'      # cámara propia [x,y,z, mira x,y,z, fov]
python3 bomberados/plantillas/pregunta/hoja.py <salida> <hoja.jpg> 5 360                    # hoja de contactos (desde la raíz del repositorio)
```
- `window.SOLO` = lista de módulos (el resto, cajas); `"todo"` = todos los que ya existan. PR 0,5 para poses y encuadre; PR 1 para juzgar materiales (≤ 5 fotos por tanda).
- `js` en una foto ejecuta código antes de pintar. `window.DBG` da scene, cam, S, T, M, P(nombre, t), proj, SIT… Dónde cae cada cosa en el cuadro: `node <scratchpad>/sonido/cam.mjs <t0> <t1> <paso>`.
- Instantes que hay que mirar siempre: 0 · 0,45 · 2 · 4,6 · 5,9 · 6,1 · 6,4 · 7,2 · 8,4 · 9,3 · 10,3 · 12,6 · 13,5 · 15 · 16,8 · 17,6 · 18,8 · 20,3 · 22 · 25 · 28 · 31 · 32,2 · 34.
- **Mira tus imágenes con Read** y corrige: mínimo 3 vueltas de foto → lista de defectos → arreglo. Mira el movimiento con tiras de fotogramas seguidos (cada 0,1 s) en lo que se mueva.
- No hagas git. No toques archivos de otros. Páginas de prueba propias: `web/_prueba_<módulo>.html/.js` (no se suben).
