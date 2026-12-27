# «Piden un kilo» — contrato de la escena

Reel de Bomberados (1080 × 1920, 60 fps, 34,2 s). Ficha de Adrián, MIÉRCOLES 30, vídeo 1: el código ICAO. Guion: `script.txt`; lo que se ve en cada frase:
`GUION_PARA_GRABAR.txt`; datos: `FUENTES.md`. **La voz de Javi ya está puesta** (`tiempos.json`: tiempos reales de cada palabra).
**El molde** (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES»): planos abiertos de dron, fuego y agua grandes, UNA sola escena que se transforma, un dron que no
para, poquísimo texto pegado a las cosas. Tiene que parecer VÍDEO REAL grabado por un dron, no un catálogo 3D.

## 1. Qué se ve (los tiempos cuelgan de la voz: `S.T` y `S.TB`; los segundos son para orientarse)
| Frase | Lo que pasa |
|---|---|
| 1 · 0,0 «Piden un kilo… ¡y caen tres toneladas!» | Todo de un vistazo: un helicóptero grande (con una K enorme en el costado) lleva colgada una pesa de hierro GIGANTE de «1 KG»; debajo, el pinar arde; en el borde del cortado, cuatro bomberos forestales con su manguera y la autobomba. Con «caen» (1,4) el hierro se vuelve agua y cae a plomo sobre las llamas (rompe en `TB.golpe`, 2,6). El dron se lanza detrás del agua. |
| 2 · 2,9 «Y no es un error.» | Vapor blanco; las llamas mueren. Queda el cubo naranja goteando. |
| 3 · 4,4 «Kilo es la letra K: este helicóptero.» | El dron se le acerca. Con «K» (5,2) la K del costado se abre en KILO. |
| 4 · 7,2 «Con este ruido, una letra se pierde. Una palabra, no.» | El dron baja al hombro de Iker, que habla por la emisora con las palas encima. De la emisora sale una K suelta (8,1) y el viento la rompe (8,7). Sale KILO entera (9,5) y llega al helicóptero (10,2). |
| 5 · 10,9 «Es el código ICAO.» | El dron sale por encima del cortado; en la ladera quemada se levantan I C A O, gigantes (11,2). El helicóptero cruza por delante y se va. |
| 6 · 12,4 «Léelo al revés: Organización de Aviación Civil Internacional.» | La fila se tumba en columna y de cada letra sale su palabra, de abajo arriba: O 13,5 · A 14,3 · C 14,8 · I 15,2. |
| 7 · 16,3 «Cada letra del alfabeto, una palabra.» | Las 26 palabras se levantan en ola, de ALFA a ZULU (hasta 18,1). |
| 8 · 18,6 «Y es el código fonético más extendido a nivel internacional.» | El dron sube; las mismas palabras siguen monte tras monte hasta el horizonte, cada monte con la bandera de un país. |
| 9 · 22,0 «Iker es India, Kilo, Echo, Romeo.» | Baja otra vez detrás de Iker; las cuatro palabras se colocan y sus iniciales, en amarillo, dicen IKER. |
| 10 · 24,6 «Y tú, por radio… ¿cómo te llamas? Comenta.» | La tabla entera detrás de Iker, que se vuelve y ofrece la emisora a cámara. |
| 11 · 28,0 «Élite Bomberos: todo el temario por 75 euros.» | Las letras forman ÉLITE BOMBEROS · TODO EL TEMARIO · 75 € (30,2). |
| 12 · 31,4 «¡Mándaselo a quien oposite contigo!» | El dron vuelve a su sitio y el helicóptero vuelve con la pesa: el primer fotograma (el vídeo vuelve a empezar). |

## 2. Lo que ya está hecho y no se toca (lo cambia solo quien dirige). Léelo ENTERO antes de escribir
`web/sitios.js` (EL MAPA: `hT(x,z)`, `borde`, `medio`, `enPagina`, GENTE, CAMION, PINOS, FOCOS, MONTES…: ninguna medida a mano) · `web/estado.js` (EL TIEMPO: `S`, `S.T`, `S.TB`) ·
`web/camara.js` (la toma) · `web/pagina.js` (dónde va cada letra) · `web/luz.js` · `web/aire.js` (mojado, luz del fuego y bruma: `aire.U`, `aire.glsl`, `mas(w,c,alb,alt)`) ·
`web/icao_real.js` (montador; `P(nombre,t)` = anclas) · `helicoptero.js`, `descarga.js`, `fuego.js`, `letras.js`, `pinos.js`, `pinos_lejos.js` (los hacen otros) · `bosque.js` · `coreo.js`.
Si algo del contrato no puede ser, dilo en «avisos» con el cambio exacto que propones.

## 3. Módulos que faltan: `export async function makeX(THREE, R, { scene, E, renderer, S, T, cam, M, SIT, aire, KEYS })` → `{ G, set(t, cam), … }`
Ejes: Y arriba, la cámara casi siempre en +Z mirando a −Z (ladera de enfrente); yaw 0 mira a +Z, 90° a +X, 180° a −Z. Sol hacia [−0.649, 0.742, −0.168] (izquierda, algo por detrás).
- **monte.js** `makeMonte`: el terreno de `hT` (mirador, cortado, fondo, ladera, crestas) y lo que hay en él. · **lejos.js** `makeLejos`: montes hasta el horizonte con las palabras, banderas, cielo, nubes, estela de avión.
- **gente.js** `makeGente`: los cuatro bomberos forestales, la emisora, la manguera y su chorro. Da `ancla('cabeza'|'radio', t)` de Iker → [x,y,z] y `donde(t)`. · **rotulos.js** `makeRotulos(RH)`: lo plano (2D).
- **sfx_track.py**: el sonido.

## 4. Reglas
1. **Función pura de t.** Ni Math.random, ni Date, ni estado que dependa del fotograma anterior: cada máquina empieza en un fotograma distinto. Ruido con senos o hash propio.
2. **Nunca segundos a mano**: todo de `S.T` / `S.TB` y funciones de S.
3. **Nada atraviesa nada** (manos, piernas, manguera, ropa, suelo).
4. **Coste**: se pinta por CPU (SwiftShader). InstancedMesh para lo repetido, geometrías fundidas por material, texturas ≤ 2048. Lo que se mueve no reconstruye geometría pesada por fotograma. Cada módulo tiene su tope.
5. Sin desenfoque, estelas, brillos (bloom) ni niebla que lave la imagen: nitidez. Sin marcas reales ni matrículas: solo ÉLITE BOMBEROS, BOMBEROS, INCENDIOS FORESTALES y 112 genéricos.
6. Nada «de juguete»: suciedad, desgaste, variación. De lejos, siluetas y detalles que delatan lo real; de cerca, materiales PBR.
7. renderOrder: suelo 0 · hollín y sombras 1–2 · humo 10–12 · llamas 14–16 · palas 17 · pavesas 18 · agua 20–23 · vapor 24–25.
8. Personas: se mueven SIEMPRE (peso, respiración, cabeza, manos), con pasos clavados; nunca una pose congelada.
9. Subtítulos en y ≈ 330 (franja 250–420 px sin nada importante); nada útil por debajo de y 1660 ni en x > 940 entre y 900 y 1600.

## 5. Cómo se prueba (4 núcleos compartidos: usa SIEMPRE el turno, un navegador a la vez por persona)
```bash
F=<scratchpad>/icao/foto.sh        # foto.sh <carpeta de salida> <PR> '<json>'
INI='window.SOLO="monte";' PAG=index.html $F <salida> 0.5 '[{"n":"a","t":0},{"n":"b","t":8.4}]'          # tu módulo en la escena de verdad (lo que falte, cajas)
INI='window.SOLO="gente";window.CAM_OVR=()=>[6,3,12,1,1.2,4,40];' PAG=index.html $F <salida> 1 '[{"n":"z","t":9.0}]'   # cámara propia [x,y,z, mira x,y,z, fov]
python3 bomberados/plantillas/pregunta/hoja.py <salida> <hoja.jpg> 5 360                    # hoja de contactos
```
- `window.SOLO` = lista de módulos (`heli,fuego,agua,monte,bosque,lejos,letras,camion,gente,rotulos`); `"todo"` = todo lo que haya. PR 0,5 para poses y encuadre; PR 1 para juzgar materiales (≤ 4 fotos por tanda).
- **Mira tus imágenes con Read** y corrige: mínimo 3 vueltas de foto → lista de defectos → arreglo. Lo que se mueve, en tira de fotogramas seguidos (cada 0,05–0,2 s).
- No hagas git. No toques archivos de otros. Las páginas de prueba propias se llaman `_prueba_<módulo>.html/.js`.
