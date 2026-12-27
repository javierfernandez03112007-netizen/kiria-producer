# «Le cortan el agua» (el PTT de la emisora) — contrato de la escena

Reel de Bomberados (1080 × 1920, 60 fps, ≈ 38 s). Ficha de Adrián, JUEVES 31, vídeo 1. Guion: `script.txt`; datos y por qué: `FUENTES.md`. Tiempos PROVISIONALES hasta que llegue la voz.
**El molde** (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES»): plano abierto de dron con todo el fenómeno, fuego y agua grandes, UNA sola escena que se transforma, un dron que no
para, poquísimo texto pegado a las cosas. Tiene que parecer VÍDEO REAL grabado por un dron, de día y con sol, no un catálogo 3D.
**La idea** (una sola): el último «no» de «¡Ahora no!» se pierde porque soltó el botón antes de acabar. Mantén pulsado mientras dure la transmisión.

## 1. Qué se ve (los tiempos cuelgan de la voz: `S.T` y `S.TB`; los segundos son provisionales)
| Frase | Lo que pasa |
|---|---|
| 1 · 0,0 «¡Le cortan el agua a este bombero justo cuando grita que no!» | Todo de un vistazo, a 22 m de altura: el bombero SOLO en la cesta de la autoescala, el chorro contra el piso que arde (izquierda), 20 m de vacío, la escala que baja hasta los camiones y, abajo, el de la bomba. Dos bocadillos a la vez: «¿CORTO EL AGUA?» (abajo) y «¡AHORA NO!» (él). Con «cortan» (`TB.corta` → `TB.seca`) el chorro se muere: la parábola se acorta, cae y gotea; las llamas crecen hacia la cesta (`S.fuego`), él se echa atrás y se tapa la cara. |
| 2 · 4,6 «Le preguntan: "¿Corto el agua?" Grita: "¡Ahora no!" Y abajo oyen: "¡Ahora!"» | «5 SEGUNDOS ANTES» (hay agua otra vez, `TB.atras`). El dron se tira en picado por debajo de la cesta y de la escala hasta el de la bomba: emisora en la boca, mirando arriba, la mano en la palanca. «¡AHORA NO!» en letras 3D baja del cielo (`TB.sale`); el NO rojo se desprende (`TB.parte`) y se estrella en el asfalto (`TB.golpe`, en `SIT.NOCAE`); «¡AHORA!» entra en su emisora (`TB.llega`) y él BAJA la palanca (`TB.baja`). |
| 3 · 8,6 «El "no" se perdió en este botón: el PTT.» | El NO roto en el suelo mientras el dron ya sube junto a la escala hasta el bombero: retrato con la emisora delante de la boca, las llamas detrás, y el botón que se enciende (`TB.boton`); placa «PTT» (`TB.ptt`). |
| 4 · 10,9 «Push to talk: pulsador de inicio de transmisión.» | Primerísimo plano (3 m, fov 12) de la mano y la emisora. El pulgar HUNDE el botón (`TB.pulsa1`): piloto ROJO y primeras ondas. |
| 5 · 13,3 «Sirve para comunicar: sin pulsarlo, tu voz no sale.» | Pulsado: los anillos de la voz salen de la antena y viajan (`TB.ondas`). Levanta el pulgar (`TB.suelta`): piloto apagado y los anillos se rompen y se caen (`TB.tira`). |
| 6 · 16,3 «Mantenlo pulsado mientras dure la transmisión: "¡Ahora no!" ¡Y vuelve el agua!» | Pulsa y NO suelta (`TB.pulsa2`). El dron vuelve al encuadre del principio; «¡AHORA NO!» baja ENTERO (`TB.sale2` → `TB.llega2`), el de la bomba sube la palanca (`TB.abre`), la ola sube por la manguera de la escala (`S.sube`) y REVIENTA el chorro (`TB.vuelve`) con una nube de vapor. |
| 7 · 21,7 «En semidúplex, tu voz pasa por un repetidor.» | El dron mira por encima de la ciudad: la voz sale de la antena de la cesta y vuela por la avenida hasta la torre del cerro (`TB.alza`); la torre la repite y la reparte (`TB.repite`) a otro camión lejano (`SIT.OTRO`). Placa «SEMIDÚPLEX». |
| 8 · 24,2 «Mientras pulsas, le envías los subtonos: la llave que lo abre.» | Zoom a la torre: en ella, un candado enorme rojo. Por la voz viaja una onda fina DORADA (`TB.tono`) que toma forma de LLAVE (`TB.llave`), entra, GIRA (`TB.gira`) y el candado se abre y se pone verde (`TB.abierto`). La llave sigue puesta y girada: solo dura mientras pulsas. |
| 9 · 27,4 «Y el bombero… ¿pulsó tarde o soltó pronto? Comenta.» | De vuelta con él, chorro a tope: dos bocadillos «¿PULSÓ TARDE?» / «¿SOLTÓ PRONTO?». NADA en la imagen da la respuesta (el pulgar no se distingue). |
| 10 · 30,5 «Élite Bomberos: todo el temario por 75 euros.» | En la medianera de al lado se DESENROLLA una lona gigante (`S.lona`) y el «75 €» entra de golpe (`TB.precio`). Es el momento más importante de la venta. |
| 11 · 34,4 «¡Mándaselo a quien oposite contigo!» | La lona se recoge, el fuego se reaviva y el dron vuelve: el último fotograma ES el primero. |

## 2. Lo que ya está hecho y no se toca (lo cambia solo quien dirige)
`sitios.js` (EL MAPA: ninguna medida a mano), `estado.js` (EL TIEMPO: S y TB), `camara.js`, `luz.js` (sol por detrás y a la derecha del dron: [−0,498, 0,742, 0,449]), `ptt_real.js` (montaje: anclas `P(nombre, t)`,
decorado de cajas, `comprueba()`), `index.html`, `video.json`, `tiempos.json`. Léelos ENTEROS antes de escribir. Si algo del contrato no puede ser, dilo en «avisos» con el cambio exacto que propones.
Ejes: Y arriba; la avenida corre a lo largo de X y el dron mira casi siempre hacia +X; la torre que arde queda a su izquierda (z ≤ 0, fachada en z = 0 mirando a +Z, al sol). yaw 0 mira a +Z, 90° a +X, 180° a la fachada, 270° a −X (al dron).

## 3. Módulos: `export async function makeX(THREE, R, { scene, E, renderer, S, T, cam, M, SIT, KEYS, P }) → { G, set(t, cam), … }`
- **torre.js** `makeTorre`: la torre de oficinas de vidrio (SIT.TORRE, SIT.HUECOS): muro cortina con reflejos, plantas y oficinas detrás, el piso quemado con sus tres roturas, hollín.
- **ciudad.js** `makeCiudad`: avenida, aceras, árboles, coches, el solar, las casas de los dos lados, las azoteas y la medianera (SIT.CASA; la lona la pone lona.js), y el otro camión lejano (SIT.OTRO).
- **cerro.js** `makeCerro`: el cerro del repetidor, la torre de celosía (SIT.REPE), la ciudad y los montes del fondo y el cielo.
- **escala.js** `makeEscala`: la autoescala entera: camión, torreta, tramos de celosía, cesta (SIT.CESTA) con BOMBEROS, cañón y manguera de la escala. Da `boca(t)` → { p: [x,y,z], d: [x,y,z] } (punta del cañón y hacia dónde apunta) y `agarre(t)` → [x,y,z] (la empuñadura del cañón, para la mano derecha del bombero). El vaivén de la cesta es `SIT.matrizCesta(THREE, S, t)`: todo lo que va dentro usa esa matriz.
- **heroe.js** `makeHeroe`: el bombero de la cesta. Da `ancla(nombre, t)` con 'cabeza', 'boca', 'radio', 'ptt', 'antena'.
- **emisora.js** `export async function makeEmisora(THREE, R, { renderer, E, detalle: 1 })` → `{ G, set({ dedo: 0–1, led: 0 | 1 (rojo, transmite) | 2 (verde, recibe) }), muneca: { p, q }, ptt, antena, altavoz }`: la emisora portátil de primer plano y la MANO IZQUIERDA enguantada que la agarra, con el pulgar en el PTT. La usan heroe.js y abajo.js. Marco propio: origen en el centro del cuerpo de la emisora; +Y hacia la antena; +Z la cara del altavoz (la que mira a la boca de quien habla); el PTT, en el canto −X. La palma va por detrás (−Z), el pulgar por el canto −X y los otros cuatro dedos abrazan el canto +X. `muneca` = la muñeca (posición y cuaternión: su +Y sigue hacia los dedos, −Y hacia el codo) en ese marco: ahí empieza el puño de la manga. ptt, antena (la punta) y altavoz: [x,y,z] en ese marco.
- **abajo.js** `makeAbajo`: la autobomba con su panel y la palanca, el de la bomba, el resto de la dotación, mangueras y curiosos. Da `ancla('operador' | 'radioAbajo' | 'palanca', t)`.
- **fuego.js** `makeFuego`: llamas por las tres roturas (S.fuego), humo (SIT.VIENTO), pavesas y su luz.
- **agua.js** `makeAgua`: el chorro del cañón (nace en `M.escala.boca(t)`, pega en SIT.BLANCO; S.chorro, S.muere), su muerte y su vuelta, vapor (S.vapor), agua que cae por la fachada, charcos.
- **voces.js** `makeVoces`: lo que se «ve» de la radio: letras 3D «¡AHORA NO!», el NO que se estrella, anillos de la voz, onda dorada, llave y candado, la repetición.
- **lona.js** `makeLona`: la lona gigante de la oferta en la medianera (SIT.LONA, S.lona, TB.precio).
- **rotulos.js** `makeRotulos(RH) → { dibujar(t) }`: los textos sobre la imagen (2D).
Cada módulo añade lo suyo a su G (el montador lo mete en la escena).

## 4. Reglas
1. **Función pura de t.** Ni Math.random, ni Date, ni estado que dependa del fotograma anterior: cada máquina empieza en un fotograma distinto. Ruido con senos o hash propio. Lo que se mueve solo (llamas, humo, gente, luces) va con `S.reloj(t)`, que salta hacia atrás en `S.salto` (cuando solo se ve la torre del cerro): así el último fotograma es igual que el primero.
2. **Nunca segundos a mano**: todo de `S.T` / `S.TB` y funciones de S. La voz real cambiará los tiempos.
3. **Nada atraviesa nada.** Pies clavados; manos que agarran de verdad.
4. **Coste**: el fotograma entero ≤ 2,2 s a PR 1 en esta máquina. InstancedMesh para lo repetido, geometrías fundidas por material, texturas ≤ 2048; lo que no se ve en un tramo, `visible = false`. Nada de reconstruir geometría pesada por fotograma. Mapa de sombras: solo castShadow lo que echa sombra visible.
5. Sin desenfoque, estelas, brillos (bloom) ni niebla que lave la imagen. Colores de luz de día. Sin marcas reales: solo ÉLITE BOMBEROS, y BOMBEROS / 112 genéricos. Matrículas en blanco.
6. Nada «de juguete»: cantos redondeados, suciedad, desgaste, variación, escala correcta. De lejos, siluetas y detalles que delatan lo real; de cerca, materiales PBR.
7. renderOrder: cielo −10 · hollín y agua en fachada 1–3 · humo 10–12 · llamas 14–16 · pavesas 18 · chorro 20–23 · vapor 24–25 · anillos y ondas 28–30.
8. Personas: se mueven SIEMPRE (peso, respiración, cabeza, manos); nunca una pose congelada. Casco, traje y equipo de bombero español urbano.
9. Subtítulos en y ≈ 330 (franja 250–420 px sin nada importante); nada útil por debajo de y 1660 ni en x > 940 entre y 900 y 1600.

## 5. Cómo se prueba (4 núcleos compartidos: usa SIEMPRE el turno)
```bash
F=<scratchpad>/ptt/foto.sh           # foto.sh <carpeta de salida> <PR> '<json>'
INI='window.SOLO="torre,fuego";' $F <salida> 0.5 '[{"n":"a","t":0},{"n":"b","t":2.6}]'
INI='window.SOLO="heroe";window.CAM_OVR=()=>[-2.6,19.6,7.2,-0.1,19.6,5.7,20];' $F <salida> 1 '[{"n":"z","t":12}]'      # cámara propia [x,y,z, mira x,y,z, fov]
python3 bomberados/plantillas/pregunta/hoja.py <salida> <hoja.jpg> 5 360                    # hoja de contactos (desde la raíz del repositorio)
```
- `window.SOLO` = lista de módulos (el resto, cajas); `"todo"` = todos los que ya existan. PR 0,5 para poses y encuadre; PR 1 para juzgar materiales (≤ 5 fotos por tanda).
- `js` en una foto ejecuta código antes de pintar. `window.DBG` da scene, cam, S, T, M, P(nombre, t), proj, SIT… Tiempos por palabra: `DBG.T`.
- **Mira tus imágenes con Read** y corrige: mínimo 3 vueltas de foto → lista de defectos → arreglo. Mira el movimiento con tiras de fotogramas seguidos (cada 0,1 s) en lo que se mueva.
- No hagas git. No toques archivos de otros. Páginas de prueba propias: `web/_prueba_<módulo>.html/.js` (no se suben).
