# «¿Un pavo real?» — plan de la escena (contrato de los módulos)

> **Las posiciones que valen son las de `web/sitios.js` y los tiempos los de `web/estado.js`**: las de este plan son las del primer borrador (el camión, TÚ y las letras se han movido después).

Ficha de Adrián (LUNES 28, VIDEO 1): «¿Sabes lo que es? Pavo real. También llamado formador de cortina, hidroshield o acortinador. Se emplea
como protección, se coloca en el suelo y forma un abanico de protección 180º». Guion en `script.txt`. **Nada que no esté en la ficha se dice ni se rotula.**

Historia (un solo vuelo de dron, sin cortes, mañana de verano con sol): un pinar arde de lado a lado; en medio de la explanada de una
gasolinera, solo en el suelo, el pavo real con su cola de agua ABIERTA entre las llamas y los surtidores. → El dron baja y se queda detrás de un
bombero agachado: TÚ. → El tiempo se rebobina: la cola se pliega en una pieza pequeñísima. → El guante la apoya, la manguera se hincha y… abre la
cola: el golpe visual del vídeo. → La cola entera, 180º. → Los tres alias se encienden como «ojos» de las plumas y resbalan hasta el tubo. → Se corta
el agua, el pinar ya se ha consumido y una pavesa prende el matorral DE DETRÁS: ¿A, B o C? → El poste de precios: TEMARIO 75 €. → Se aleja.

Estilo: el de los dos virales (planos ABIERTOS, fuego y agua grandes, una escena que se transforma) con el realismo de los últimos vídeos (la
bomba centrífuga le encantó a Javi). Tiene que parecer una FOTO: nada de plástico, ni borroso, ni figuras planas.

## Coordenadas y archivos comunes (NO se tocan: si algo no cuadra, se avisa en el informe)

Metros, Y arriba. La cámara está SIEMPRE en +Z mirando hacia −Z. El aparato en el origen, eje a lo largo de Z: placa hacia el fuego (−Z), manguera hacia +Z.

- `web/sitios.js`: el mapa (carretera, explanada, marquesina, tienda, poste, camión, manguera, fuegos, pinos, personas) y `hT(x, z)`, la altura del suelo.
- `web/estado.js`: `makeEstado(T)` → `S`: qué pasa en cada instante, colgado de las palabras (`S.T`) y de los sucesos (`S.TB`). Lo más usado:
  `S.agua(t)` presión 0–1 · `S.abre(t)` apertura 0–1 · `S.historia(t, edad)` → [presión, apertura] al nacer la gota · `S.reloj(t)` **el tiempo de todo lo
  que se mueve solo** (en el rebobinado corre hacia atrás: fuego, humo, gotas, hierba) · `S.llena(t)` · `S.alza(t)`, `S.aparato(t)` → { p, g } · `S.mojado(t)` ·
  `S.ojos(t)` (los tres ojos con nombre) · `S.plumas(t)` → { k, cae } (la cola entera llena de ojos: en «pavo real» y en «es el mismo pavo») · `S.fuego1/quemado/fuego2/pavesa(t)` · `S.brillo/brilloX(t)` · `S.poste/cifra(t)` · `S.letra(t, 'a'|'b'|'c')`.
- `web/luz.js` (sol por detrás y a la izquierda de la cámara, ACES 1,0), `web/camara.js` (la toma), `web/pavoreal_real.js` (monta todo), `web/index.html`.

Cues provisionales (s): fuego 0,68 · gasolina 1,60 · pavo 3,66 · está 6,57 · protegerte 7,64 · rebobinado 8,03–8,96 · suelo 9,79 · agua 10,64 · abre 11,50 ·
cola 12,06 · abanico 12,97 · 180 14,54 · grados 15,06 · ojo 15,78 · alias 16,79 · formador 17,33 · hidroshield 18,66 · acortinador 19,27 · es 20,41 · mismo 20,80 · pavo 21,16 ·
corta 21,43 · fuego2 21,88 · espalda 22,63 · dónde 23,25 · A 24,90 · B 25,20 · C 25,60 · comenta 25,89 · élite 26,77 · temario 28,91 · 75 29,79 · euros 30,23 ·
mándaselo 31,03 · fin 34,49. La voz real llegará con otros tiempos (≈ 30 s): **nunca escribir segundos a mano, siempre `S.T.*` / `S.TB.*`.**

## Reglas de todos los módulos

1. `export async function makeX(THREE, R, { scene, E, renderer, S, T, cam, M })` añade lo suyo a `scene` y devuelve `{ G, set(t, cam), … }`. `set` se llama en
   cada fotograma con la cámara ya puesta. `M` son los demás módulos ya montados (orden: paisaje, gasolinera, equipo, agua, fuego, gente): usarlos solo si existen.
2. **Función pura de t**: nada de `Math.random`, `Date`, ni estado que dependa del fotograma anterior (cada máquina empieza en un fotograma distinto; se puede pedir t en
   cualquier orden). Azar siempre con una función de semilla. Lo que se anima solo usa `S.reloj(t)`.
3. Orden de pintado de lo transparente (`renderOrder`): cielo −10 · manchas del suelo 1–3 · humo del pinar 10–13 · llamas del pinar 14–16 · pavesas del pinar 18 · **agua 26–30** ·
   humo, llamas y pavesas del matorral 40–46. Lo transparente no escribe profundidad (`depthWrite: false`) pero sí la respeta (`depthTest`).
4. Realismo: materiales PBR del kit (`R.pbr`, `R.uvMundo`, `R.objeto`; README en `bomberados/plantillas/realismo/`), sombras, desgaste, bordes redondeados, nada repetido a
   cuadros. Metal con rugosidad ≥ 0,3. Sin caras en el mismo plano (parpadean). Sin humo ni agua con borde de disco ni cortados en recto contra el suelo.
   Sin desenfoque, brillos (bloom) ni estelas. Plantas de dos planos cruzados NO (desde arriba son una X). Sin marcas reales.
5. Coste: el total debe quedar en ≤ 2 s por fotograma a 1080 × 1920 en esta máquina (la tarjeta gráfica es la CPU). Presupuesto: paisaje 0,5 · fuego 0,5 · agua 0,35 ·
   gasolinera 0,2 · equipo 0,1 · gente 0,2. Instancias (`InstancedMesh`) para todo lo repetido; pocas llamadas; texturas ≤ 2048.
6. Rótulos: nada claro ni escrito entre y = 250 y 420 px en ningún momento (ahí van los subtítulos), ni texto por debajo de y = 1660.
7. Cada agente toca SOLO sus archivos (y sus `_prueba_*`, que no se suben). No se hace `git add/commit/push`. No se modifican carpetas de otros proyectos: si hace falta
   algo suyo, se copia. Nada de descargas.

## Cómo se prueba (varios a la vez en 4 núcleos: ser prudente)

Desde la raíz, con la cámara y la luz de verdad y solo tu módulo (lo que falte sale como decorado sencillo):

```bash
INI='window.SOLO="agua,equipo";' PROJ=projects/bomberados_pavoreal nice -n 5 timeout 280 node bomberados/plantillas/pregunta/laboratorio.mjs <carpeta de salida> 0.5 '[{"n":"a","t":0.0},{"n":"b","t":12.3}]'
```

- Nombres de `SOLO`: `paisaje, gasolinera, equipo, agua, fuego, gente, rotulos` (o `todo`: carga lo que haya y avisa de lo que falte). PR 0.5 para probar; PR 1 solo para el
  acabado final (2–4 fotogramas) y para medir. Un solo navegador por agente a la vez, ≤ 8 fotogramas por prueba.
- Otra cámara al vuelo: `"js":"window.CAM_OVR=()=>[x,y,z, mx,my,mz, fov]"` (y `"js":"window.CAM_OVR=null"` para volver). Vistas con nombre en `web/vistas.js`.
- Salidas en `/tmp/claude-0/-home-user-kiria-producer/ee500815-51d8-53ab-be32-bb2d2734b5d1/scratchpad/pavo/<módulo>/`. Hoja de contactos: `python3 …/pavo/hoja.py <carpeta> <salida.jpg> [columnas] [ancho]`.
- **Hay que MIRAR las imágenes (Read)** y compararlas con una foto real antes de darlas por buenas; dos o tres vueltas de mejora como mínimo.

## Los módulos

- **`abanico.js` — `makeAbanico`: la cola de agua** (el protagonista). Plano z = 0, de suelo a suelo, ≈ 8 m de radio y 7,8 de alto (`COLA`). Devuelve además
  `punto(ang, r)` (ang 0 = derecha, π = izquierda; r 0–1), `borde(u)` (u 0–1 de izquierda a derecha por arriba).
- **`equipo.js` — `makeEquipo`: el aparato de la foto de Adrián, la manguera de 45 y el camión** (`CAMION`, `MANGUERA`). Devuelve `ancla('tubo')`, `asa()` (centro del asa en el
  mundo, para la mano) y `asaEje()` (dirección del asa).
- **`gasolinera.js` — `makeGasolinera`**: explanada, marquesina con GASOLINA, surtidores, tienda, poste de precios que se transforma, cordón, coche.
- **`paisaje.js` — `makePaisaje`**: terreno, carretera, pinar (vivo → quemado), matorral, montes, cielo. Devuelve `quemar`: textura o función que el fuego puede consultar.
- **`fuego.js` — `makeFuegos`**: el pinar en llamas, la copa que revienta, humo, pavesas, la pavesa que cruza, el matorral que prende, luces.
- **`gente.js` — `makeGente`**: TÚ (B1), B2, B3 y los curiosos. Devuelve `ancla('tu')` (encima del casco) y `donde(t)` → [[nombre, x, z], …].
- **`rotulos.js` — `makeRotulos({ g, txt, rr, proj, W2, H2, T, S, P, borde, enCola, LIN, SIT })`** → `{ dibujar(t) }`: los textos 2D.
- **`../sfx_track.py`**: los efectos de sonido.

## Segunda vuelta (25 dic, tras ver el primer borrador entero en movimiento)

- La cola sale ya llena de ojos de pavo real en el PRIMER fotograma (`S.plumas`: k = 1 hasta 0,45 s y se apaga en 1,15 s); vuelven en «pavo real».
- Rebobinado más largo: `TB.reb0 = T.lo − 0,78` (dura ≈ 1,1 s). `S.mojado` empieza antes (abre + 0,1; 1,8 s).
- Cámara: TÚ entero en «protegerte»; el tirón hacia atrás se adelanta para que el fuego nuevo se vea en «¡Fuego a tu espalda!»; el poste, centrado de «temario» a «Mándaselo».
- `PAVESA` cae por la izquierda de la marquesina, sin cruzarse con surtidores ni bomberos. `huida` queda fuera del plano del poste.
- El suelo mojado de abanico.js se pinta en el orden 3; todo lo que deba verse a través del agua va por debajo de 26.
- Para medir tiempos: `laboratorio.mjs` ya espera a la tarjeta (pinta dos veces: el valor es el doble del real).
