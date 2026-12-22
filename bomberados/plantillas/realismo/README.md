# Kit de REALISMO de Bomberados

Para que los vídeos tengan personas y calles «casi indistinguibles» de las reales, como el incendio forestal y el de los
dos camiones (Javi, 2 dic): luz y cielo de una foto HDRI real, materiales PBR escaneados, objetos de calle escaneados y
personas con proporciones reales (MakeHuman), vestidas y con poses. Todo CC0. Módulo three.js r170: `realismo.js`.

## Preparar (una vez por máquina)
```bash
bash bomberados/plantillas/realismo/preparar.sh        # ≈ 30 s, ≈ 90 MB en bomberados/plantillas/realismo/cache/ (no va al repo)
```
Baja con caché (no repite lo ya bajado):
- **Poly Haven** (CC0, api.polyhaven.com y dl.polyhaven.org): HDRI de calle de día a 2k (`wide_street_01` mediodía,
  `wide_street_02` tarde, `german_town_street` parcialmente nublado), texturas PBR a 1k (color, normal, rugosidad, AO) y
  objetos glTF a 1k.
- **MakeHuman** (assets CC0 desde 2020; github.com/makehumancommunity/makehuman, `makehuman/data`): malla base, esqueleto,
  pesos y targets de forma. `bake_mh.py` hornea 4 cuerpos (`hombre` 1,79 m, `hombre_ancho` 1,74 m, `hombre_alto` 1,86 m,
  `mujer` 1,65 m): ≈ 14.700 vértices, 27.000 triángulos y 74 huesos con dedos cada uno.

En las máquinas de render: añadir `bash bomberados/plantillas/realismo/preparar.sh` al `preparar.sh` del proyecto.

## Uso en una escena
```js
import * as R from '../../../bomberados/plantillas/realismo/realismo.js';   // desde projects/<p>/web/

R.prepararRenderer(renderer, { exposicion: 0.9 });          // tono neutro (Khronos PBR Neutral), sombras suaves
const E = await R.entorno(renderer, scene, { hdri: 'wide_street_01', rotacion: 2.2, sombraTam: 34 });
E.seguir(V(-5, 0, 2));                                        // centra la sombra del sol en la acción
await R.cargarCuerpos();

const asfalto = R.pbr('asfalto');                             // asfalto, acera, baldosa, fachada, fachada2, ladrillo, hierba,
plano.geometry = R.uvMundo(geo, 3.5);                         // tierra, metal, chapa, tela_traje, vaquero, cuero, hormigon
const hidrante = await R.objeto('fire_hydrant');              // fire_hydrant, street_lamp_01, concrete_road_barrier, metal_trash_can,
                                                              // utility_box_01, modular_street_seating, power_box_01, potted_plant_02
const b = R.bombero({ era: true, traje: 'marino', cuerpo: 'hombre_alto' });   // traje: marino | arena | negro | rojo; casco: color
b.G.position.set(x, 0, z); b.posar('agachado', { manos: V(0, 0.42, 0.52) }); scene.add(b.G);
const c = R.curioso({ seed: 3 }); c.posar('movil'); scene.add(c.G);           // seed cambia cuerpo, ropa, piel y pelo
scene.add(R.autobomba());                                     // 8,5 m, chapa roja con laca, persianas, 3 ejes
await R.listo();                                              // antes de window.ready: que estén cargadas las texturas
```
Ejemplo completo: `prueba/web/prueba.js` (calle de día, autobomba, 2 bomberos y 8 curiosos + muestrario de poses).

### Lo que trae
- **Entorno**: `entorno()` pone la foto HDRI como cielo, luz ambiente y reflejos; **recorta el sol del HDRI y lo convierte en
  una `DirectionalLight` con su intensidad física** (la energía recortada; el sol de `wide_street_01` da ≈ 7 veces la luz del
  cielo) y con sombras en la misma dirección que en la foto. Sin esto la escena sale apagada. `hdri_sol.py` mide el sol de
  cualquier HDRI (elevación, irradiancia, color).
- **Materiales**: `pbr(nombre, { rep, color, rough, metal, normal, sinColor })`; `uvMundo(geo, m)` pone las UV en metros.
  `chapa` es chapa ondulada (con `sinColor: true` se usa solo su relieve, para persianas de aluminio).
- **Personas** (`Persona`): malla de MakeHuman con su esqueleto; la ropa se hace hinchando la piel por zonas (chaquetón
  6 cm, cubrepantalón 3 cm, vaqueros 1–2 cm…), con **corte geométrico** de los triángulos en cada borde (cintura, mangas,
  cuello, tobillo: bordes rectos) y pies redondeados en forma de zapato o bota. Telas con la trama de Poly Haven + arrugas
  grandes en el mapa de normales.
  - `bombero()`: casco blanco con laca, cresta, cubrenucas y banda reflectante, **visera dorada bajada (no se ve la cara)**,
    verdugo, chaquetón y cubrepantalón con **bandas amarillas con franja plateada** (pecho, bajo del chaquetón, antebrazos y
    pierna), guantes de cuero, botas, ERA opcional (espaldera, botella de composite, grifo). Con `visera: false` la visera
    va subida y el verdugo deja al aire un óvalo con la cara (ojos, cejas, labios); opciones `piel`, `cejas`, `barba` (0–1), `ojos`.
  - `curioso()`: camiseta o jersey (manga corta o larga), a veces chaqueta, vaqueros o pantalón, zapatillas blancas o zapatos
    negros, 6 tonos de piel; móvil en la mano en la pose `movil`. **Cara y pelo** (desde el 22 dic):
    - **Pelo** con el nacimiento sacado de los ojos y las orejas de cada cuerpo: frente ≈ 5 cm por encima de los ojos, entradas
      en las sienes, patilla delante de la oreja hasta media oreja, **la oreja siempre de piel** en el pelo corto, nuca por detrás.
      El largo va del nacimiento hacia atrás, por detrás de las orejas y por la espalda hasta los hombros; **nunca por la cara**.
      Textura de mechones finos (color + normal) con brillo de pelo y la raíz más oscura; flequillo en algunas semillas.
    - **Ojos**: esclerótica blanca rota, iris por semilla (marrón, avellana, verde, azul) con detalle radial, pupila y brillo
      húmedo (clearcoat); en el sitio de los ojos de la malla, miran al frente y giran con la cabeza.
    - **Cejas** del color del pelo, **labios** algo más rojizos, color en mejillas y nariz, barba de pocos días en algunos.
    - Opciones: `pelo` (color), `pelo_largo`, `flequillo`, `grosorPelo` (m), `piel`, `ojos` (color del iris), `barba` (0–1).
    Con la cara así, los curiosos aguantan a **2,5 m** (antes, a más de 3 m). Muestra: `muestras/caras_antes_despues.jpg`.
  - **Poses** (`p.posar(nombre, opciones)`): `depie`, `andando` (`fase` 0–1), `correr` (`fase`), `rodilla`, `agachado`
    (`manos`: punto donde trabaja), `sujetar` (`manos`), `brazos_cruzados`, `señalando` (`hacia`), `movil`, `manos_boca`,
    `manos_bolsillos`, y las de manguera: `tirar` (`manos`), `lanza` (`hacia`), `hombro` (`radio`, `ancho`) y `arrastrar`
    (`fase`); ver **Movimiento**. Opciones comunes: `cabeza: [giro, inclinación]`, `suelo` (altura del suelo). Siempre apoya
    lo más bajo (suela o rodilla) en el suelo. Herramientas: `p.ik('R', punto)` (IK del brazo), `p.apuntar(huesos, dirección)`,
    `p.puño('L', k)`, `p.pegar(obj, hueso)`, `p.mundo(hueso)`, `p.aMundo(v)` (punto del espacio del cuerpo → mundo).
- **Autobomba**: `autobomba({ color, luces })`.

### Movimiento (desde el 22 dic)
Todo es **función pura de t** (sin estado que se acumule): cada máquina de render puede empezar en cualquier fotograma y sale
igual. En cada fotograma: `posar(...)` → (si hace falta) `vivo(t)`; o solo `recorrido(...)`, que ya hace las dos cosas.
```js
// de pie y vivo: respira, pasa el peso de un pie a otro (los pies no se mueven), mira alrededor o a un punto, manos sueltas
c.posar('depie'); c.vivo(t, { k: 1, seed: 3, mirar: V(2, 1.6, 8), kMirar: 1 });   // mirar: punto del MUNDO; kMirar 0–1 (entrar/salir suave)

// mezclar dos poses (slerp de cada hueso y de la altura) y apoyar en el suelo; o.apoyar = false para no apoyar
b.mezclar(k, () => b.posar('depie'), () => b.posar('lanza', { hacia: V(0.3, -0.1, 1) }), { apoyar: true });

// recorrido: claves [{ t, x, z }, …] en segundos y metros; coloca a la persona, la gira hacia donde va y elige la pose
const e = R.recorrido(b, [{ t: 0, x: -3, z: 14 }, { t: 1.2, x: -2.5, z: 14 }, { t: 4, x: 0.6, z: 14.4 }, { t: 6, x: 2.2, z: 16 }], t,
  { suelo: 0, mirar: V(0.5, 1.6, 18.5), kMirar: 1, seed: 2, vivo: 1, paso: 1, pose: est => est.parado ? null : ['arrastrar'] });
// e = { x, z, dir (rumbo, rad), vel (m/s), d (m recorridos) }
```
- **`p.vivo(t, { k = 1, seed, mirar, kMirar = 1 })`**, después de `posar()`: respiración (≈ 4 s), el peso de un pie a otro
  (en las poses de pie: `depie`, `sujetar`, `lanza`, `hombro`, `movil`, `señalando`, `manos_boca`, `manos_bolsillos`,
  `brazos_cruzados`), la cabeza que fija la vista unos segundos y gira (o mira a `mirar`; si pasa de ≈ 45° gira también el
  tronco), y los brazos y dedos que no sujetan nada se mueven un poco. Las manos que agarran algo se quedan en su sitio.
- **`p.mezclar(k, fa, fb, { apoyar = true })`**: k = 0 → la pose de `fa`, 1 → la de `fb`.
- **`R.recorrido(p, claves, t, o)`**: curva suave por las claves (si dos claves seguidas están en el mismo sitio, está parado);
  rumbo suave hacia donde va (parado, conserva el rumbo o se vuelve hacia `o.mirar`, pivotando los pies). Por la velocidad:
  parado `depie` + `vivo`; andando (zancada ≈ 1,35 m por ciclo × altura/1,79) con la fase por la **distancia recorrida**;
  corriendo (≈ 2,4 m por ciclo) por encima de ≈ 2,2 m/s; transiciones suaves. Las pisadas se clavan en el suelo del mundo
  (talón al apoyar, despegue de punta, nada patina: < 1 mm de media). Opciones: `suelo`, `mirar`, `kMirar`, `seed`, `vivo`
  (cuánto vivo, 1), `paso` (escala de la zancada, 1) y `pose(est)` → `[nombre, opciones]` o `null` (pose propia mientras anda:
  `arrastrar` u `hombro` llevan los pies del recorrido; `est` = `{ x, z, dir, vel, d, t, fase, km, kr, parado }`).
- **Poses de manguera** (la escena pone el objeto; el kit dice dónde, en el espacio del cuerpo; `p.aMundo(v)` lo pasa al mundo):
  - `tirar` (`manos`: centro de las manos): tira hacia atrás de algo pesado, inclinado y con los pies escalonados, las dos manos
    delante a la altura de la cadera. `p.agarre = { a (puño izq.), b (puño der.), dir }`; `p.agarreMundo()` → lo mismo en el mundo.
  - `lanza` (`hacia`: dirección): la lanza con las dos manos a la cadera. `p.agarre = { a: mano izq. (delante), b: mano der.
    (atrás), dir }`: el eje de la lanza pasa por `a` y `b` (ejemplo: tubo de `b − dir·0,12` a `a + dir·0,22`).
  - `hombro` (`radio` 0,26, `ancho` 0,075): rollo de pie sobre el hombro derecho, la mano derecha por debajo del canto.
    `p.rollo = { c (centro), eje, r, ancho }` (sigue al hombro, también con `vivo` y andando). Con `fase`/`pies`, andando.
  - `arrastrar` (`fase`): andando inclinado hacia delante, tirando de una manguera por encima del hombro derecho.
    `p.arrastre = { manos: [der., izq.], hombro }`: la manguera va de las manos al hombro y de ahí a la espalda y al suelo.
- Prueba: `prueba_caras/` (t 0–11 caras; t ≥ 20 movimiento, en `web/movimiento.js`: τ = t − 20; τ 0–14 un recorrido con
  arranque, curva, parada mirando, carrera y frenada; τ 20–32 galería de poses; τ 32–39 y 45–51 andando con la manguera
  arrastrada y con el rollo; τ 39–45 curiosos con `vivo`). Muestra: `muestras/movimiento.jpg`.

### Reglas de imagen (Javi) que ya cumple
Nada borroso (sin profundidad de campo), sin estelas ni brillos (sin bloom), tono neutro, todo normal. Las escenas que usen
su propio compositor: quitar `dof`, `bloom` y el desenfoque de movimiento, y usar `neutral()` como en `flashcards.js`.
Caras: con la visera bajada no se ve la del bombero; los curiosos, a media distancia (de cerca la cara es de maniquí).

## Tiempo de render (SwiftShader, 1080×1920, una máquina, `medir.mjs`)
| Escena | Por fotograma | Notas |
|---|---|---|
| Prueba del kit (calle, autobomba, 2 bomberos, 8 curiosos, 8 objetos escaneados, sombras 2048) | **≈ 1,5 s** (el 1.º, 5 s: compila los shaders) | antialias del navegador, sin postproceso |
| `projects/bomberados_atrapamiento` (escena actual, coche y personas de cápsulas) | ≈ 1,3 s (el 1.º, 3,6 s) | con su capa 2D |
| Prueba del kit, **antes** de caras y movimiento (22 dic, t 0–5 dos veces, 1 fps) | 1,31 s (el 1.º, 5,0 s) | media con el 1.º: 1,62 s |
| La misma, **después** (pelo, ojos, cejas, labios; poses nuevas) | 1,27 s (el 1.º, 5,2 s) | media 1,59 s: igual (ruido ± 0,1 s) |
| Muestrario de personas (t 6,0–7,2 dos veces, 10 fps), antes → después | 1,05 → 0,85 s | sin el 1.º; igual o menos |
| `recorrido` + `vivo` (CPU, por persona y fotograma) | 0,3–0,5 ms | nada frente al render |

Es decir, ≈ 15 % más por fotograma: un vídeo de 36 s a 60 fps (2.160 fotogramas) pasa de ≈ 47 a ≈ 54 min en una máquina.
Muestras: `muestras/` (`planos.jpg`, los 6 planos; `poses.jpg`, todas las poses; `comparacion.jpg`, antes y ahora).

Carga de la página: ≈ 3,5 s (texturas, glTF y cuerpos). Cada persona añade ≈ 27.000 triángulos con esqueleto; con 20 personas
en plano sigue por debajo de 2 s. Medir: `node bomberados/plantillas/realismo/medir.mjs <carpeta> <t1,t2,…> [fps]`.

## Pendiente / ideas
- Caras: a 2,5 m pasan; más cerca siguen siendo de maniquí (sin pestañas ni poros). La visera del bombero, bajada salvo que
  haga falta verle la cara.
- Pelo: casquete desplazado con textura de mechones; sin mechones sueltos (de muy cerca se nota).
- La autobomba es procedural (sin logos); para planos muy cerrados de la autobomba, mejor la de `bomberados_acoplamiento`.
