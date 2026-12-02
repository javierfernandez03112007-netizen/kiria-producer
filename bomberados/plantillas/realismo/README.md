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
    pierna), guantes de cuero, botas, ERA opcional (espaldera, botella de composite, grifo).
  - `curioso()`: camiseta o jersey (manga corta o larga), a veces chaqueta, vaqueros o pantalón, zapatillas blancas o zapatos
    negros, pelo corto o largo, 6 tonos de piel; móvil en la mano en la pose `movil`.
  - **Poses** (`p.posar(nombre, opciones)`): `depie`, `andando` (`fase` 0–1), `rodilla`, `agachado` (`manos`: punto donde
    trabaja), `sujetar` (`manos`), `brazos_cruzados`, `señalando` (`hacia`), `movil`, `manos_boca`, `manos_bolsillos`.
    Opciones comunes: `cabeza: [giro, inclinación]`, `suelo` (altura del suelo). Siempre apoya lo más bajo (suela o rodilla)
    en el suelo. Para animar: llamar a `posar` en cada fotograma (p. ej. `andando` con la fase). Herramientas:
    `p.ik('R', punto)` (IK del brazo), `p.apuntar(huesos, dirección)`, `p.puño('L', k)`, `p.pegar(obj, hueso)`, `p.mundo(hueso)`.
- **Autobomba**: `autobomba({ color, luces })`.

### Reglas de imagen (Javi) que ya cumple
Nada borroso (sin profundidad de campo), sin estelas ni brillos (sin bloom), tono neutro, todo normal. Las escenas que usen
su propio compositor: quitar `dof`, `bloom` y el desenfoque de movimiento, y usar `neutral()` como en `flashcards.js`.
Caras: con la visera bajada no se ve la del bombero; los curiosos, a media distancia (de cerca la cara es de maniquí).

## Tiempo de render (SwiftShader, 1080×1920, una máquina, `medir.mjs`)
| Escena | Por fotograma | Notas |
|---|---|---|
| Prueba del kit (calle, autobomba, 2 bomberos, 8 curiosos, 8 objetos escaneados, sombras 2048) | **≈ 1,5 s** (el 1.º, 5 s: compila los shaders) | antialias del navegador, sin postproceso |
| `projects/bomberados_atrapamiento` (escena actual, coche y personas de cápsulas) | ≈ 1,3 s (el 1.º, 3,6 s) | con su capa 2D |

Es decir, ≈ 15 % más por fotograma: un vídeo de 36 s a 60 fps (2.160 fotogramas) pasa de ≈ 47 a ≈ 54 min en una máquina.
Muestras: `muestras/` (`planos.jpg`, los 6 planos; `poses.jpg`, todas las poses; `comparacion.jpg`, antes y ahora).

Carga de la página: ≈ 3,5 s (texturas, glTF y cuerpos). Cada persona añade ≈ 27.000 triángulos con esqueleto; con 20 personas
en plano sigue por debajo de 2 s. Medir: `node bomberados/plantillas/realismo/medir.mjs <carpeta> <t1,t2,…> [fps]`.

## Pendiente / ideas
- Caras de cerca: no (son de maniquí). Mantener la visera bajada y los curiosos a más de ≈ 3 m.
- Pelo: casquete con relieve; para pelo largo de cerca haría falta otra malla.
- La autobomba es procedural (sin logos); para planos muy cerrados de la autobomba, mejor la de `bomberados_acoplamiento`.
