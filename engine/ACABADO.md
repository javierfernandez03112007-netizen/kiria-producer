# Acabado de cine: las 12 técnicas de Javi (27-12-2026)

Javi: «son habilidades para que las incluyas y lo mejoremos»; «utilízala cuando sea necesario». No son una lista para meter entera en cada vídeo: cada
escena elige las suyas. Nacen en «El peluche» (`projects/peluche/blender/`), que sirve de ejemplo.

**Motor recomendado para realismo: Blender (Cycles) con `engine/blender/plato.py` + `engine/blender/pelo.py`, y el acabado aparte en `engine/revelado.py`.** Blender
dibuja la luz en crudo; el tono, el resplandor y el color se ponen al montar, así que se cambian sin volver a dibujar.

| # | Técnica | Para qué | Cómo se hace aquí |
|---|---|---|---|
| 1 | **Malla esculpida** | formas blandas y orgánicas sin cortes | `pelo.radial(F, c, rmax)`: la forma se escribe con funciones (`ell` elipsoides unidos con `smin`); `barrido` para brazos y patas; `torno` y `lamina` para lo mecánico |
| 2 | **Esqueleto** | que las piezas se muevan como un cuerpo | piezas colgadas de `vacio()` con padre; una función `poner(O, …)` por personaje (`panda.py`) y otra por mecanismo (el ojo de cuchillos) |
| 3 | **Ruido procedural** | que nada sea liso ni repetido | `Nodos.ruido` en cada material (rugosidad y bulto); `pelo.ruido`/`mechones` para el pelo; `madera`, `tela`, `acero` ya lo llevan |
| 4 | **Oclusión ambiental** | que los objetos pesen y toquen el suelo | la da el trazado de luz; se nota si la luz de relleno es baja (`ambiente` ≤ .03 de noche) |
| 5 | **Sombras suaves** | luz de verdad, no de vídeo casero | `area()` y `panel()` grandes; `foco(r=…)` con radio. Nunca luces de tamaño cero |
| 6 | **Contorno de tinta** | dibujos que se hacen solos dentro de la escena | `dentro.pinta_hoja(G, trazo, sellos)`: textura que se redibuja en cada fotograma (la hoja de normas) |
| 7 | **Dispersión interna** | pelo, cera, orejas, cortinas, papel, nube | `material_pelo`, `tela(traslucido=…)`, papel con luz detrás |
| 8 | **Reflejo plano** | ojos, globo, mesa barnizada, cristal | `cristal`, `acero(rug bajo)`, `madera(barniz=…)`; hay que poner algo que reflejar: ventana (`panel(ventana=1)`), luces del árbol |
| 9 | **Luz de borde** | separar el objeto del fondo oscuro | una `area` fría detrás y arriba (la luna), 2–4 veces más fuerte que el relleno; en pelo hace el halo |
| 10 | **Niebla volumétrica** | haces de luz visibles | `halo` + `cono` (haz barato, sin volumen real); `revelado.niebla` con la distancia de cada píxel |
| 11 | **Resplandor** | que la luz «queme» como en un objetivo | `revelado.resplandor` y `revelado.destello` (raya de cine) sobre todo lo que pase de 1 |
| 12 | **Mapeo tonal** | brillos que se van a blanco sin cortarse | `revelado.agx(x, expo)`; la exposición de cada escena se ajusta al montar |

Y además: viñeta, grano, orillas del objetivo (`lente` en `compose_peluche.py`) y **desenfoque de movimiento** (`dibuja.py --mov 1`: claves en f−1, f, f+1).

## Lo que se ha aprendido
- **Exterior o interior de noche:** una fuente fría (luna), una cálida pequeña (árbol, lámpara) y casi nada de relleno. Si se ve gris, sobra relleno o niebla.
- **Los haces cansan enseguida:** `halo` por encima de .02 lava la escena; en la mesa del interrogatorio bajó de .055 a .011.
- **Raya de cine (`destello`):** solo en luces finas. En una luz gorda (dos ojos enormes a oscuras) salía una franja recta de lado a lado; ahora se apaga sola cuando la luz mide más de ≈ 35 px de alto.
- **Muestras:** 12 por píxel a 720×1280 con desenfoque de movimiento quedan limpias (≈ 29 s por fotograma en 4 núcleos); se amplía a 1080×1920 al montar.
- **Pantallas y dibujos:** se pintan con números (matriz → `imagen`), sin letras dentro, para que el mismo render valga en cualquier idioma.
- **Copias:** `pueblo.clona` repite un objeto pesado sin gastar memoria (100 casas, 15 pandas); el color de cada copia sale de `o.color` (`por_objeto`).
- **Que nada se atraviese:** los papeles que caen descansan sobre un mapa de alturas (`mesa.bocadillos`), no en posiciones a ojo.
- **Que nada se atraviese, comprobado por la máquina:** `engine/blender/cruces.py` mira triángulo a triángulo qué piezas se cruzan en cada instante (31 instantes de un móvil de 40 piezas: 4 s). Pasarlo a toda escena de montar o
  desmontar ANTES de dibujarla. En «La pieza más cara» encontró 21 pares cruzándose en el cierre del gancho: la tapa llegaba antes que el marco. **Se monta de dentro hacia fuera**: lo de dentro, el marco, lo que va encima, la tapa.
- **Unir dos escenas sin corte:** el objeto que pasa de una a otra debe verse igual a los dos lados. Si en la segunda mide k veces lo que medía, la distancia se multiplica por k y el número f se divide entre k; la luz y el brillo, iguales.
  Lo demás tiene que haber salido ya del plano por su propio movimiento: apagar las luces no basta (el latón refleja cualquier resto) y se nota el salto. Comprobar con los 5 fotogramas de antes y los 5 de después.
- **Guardar el crudo:** vídeo de 10 bits en logaritmo (`maquina.sh`): ≈ 50 KB por fotograma y el error no se ve (0,002 sobre 1).

## Dibujar rápido y gratis (27-12, Javi: «No gastes nada»)
**No hace falta dibujar todos los fotogramas.** La escena 3D sabe hacia dónde va cada píxel, así que se dibuja 1 de cada 4 (4 muestras, sin desenfoque: ≈ 7–15 s; el gancho, entero y con 6: ≈ 17 s) y
los demás se construyen con ese movimiento exacto. No es IA ni un intermedio «adivinado»: el error frente al dibujado de verdad es del 0,4 % de media.
1. `engine/blender/vectores.py` (dentro de Blender): `prepara(); uno(pon, O, f, FPS, cam, ruta)` → `.pel` con color, distancia y movimiento. Detecta solo qué objetos se mueven; el zoom de la cámara lo corrige.
   Lo que se **deforma** (un papel que se dobla, nieve hecha en una sola malla) no es un movimiento rígido: marcar el objeto con `o['deforma'] = 1`.
2. `engine/intermedios.py`: `Toma({f: ruta}).final(t)` → fotograma terminado con desenfoque de cámara (media de instantes) y con el grano repartido entre vecinos; `falta(a, b)` dice dónde hay que dibujar más.
3. `projects/peluche/cola.py` (dibuja; se le puede añadir trabajo mientras corre) y a la vez `projects/peluche/piloto.py` (mide los huecos, pide los fotogramas que hacen falta y monta cada escena). Los dos siguen por
   donde iban si se paran (aquí un trabajo de fondo dura 2 h como mucho). ≈ 3,5 MB por fotograma dibujado: 1 min de vídeo pide ≈ 3 GB libres.
Reglas que ha costado descubrir:
- **Bordes:** cada píxel toma el movimiento de lo más cercano a la cámara que tenga a 3 píxeles; si no, el pelo y las luces desenfocadas salen dentados.
- **Quién tapa a quién:** si los dos vecinos no coinciden en la distancia, manda el que ve algo más cerca… salvo que eso, en el otro fotograma, ya no esté donde debería (`Toma.sigue`): un resplandor visto por una rendija
  se colaba por delante de la puerta en forma de motitas, porque el pase de niebla de Blender da distancias falsas en los materiales que suman luz.
- **Luces y desenfoque:** por lo mismo, lo que pasa deprisa por delante de un ojo encendido salía con garabatos negros. `_luces()` da a cada luz fuerte la distancia de lo que la rodea y se mueve igual, y en los fotogramas
  dibujados lo quieto que solo se ve un instante por una rendija pasa detrás de lo que lo tapa.
- **Dos piezas en el mismo plano parpadean** (las esquinas de las cajas de la tienda salían verdes o negras según el fotograma): separarlas unos milímetros. En una foto suelta no se nota: mirar 5 fotogramas seguidos.
- **Una tanda en marcha usa el código que cargó al empezar.** Si se cambia la escena a medias: cortar `dibuja.py` (la cola la relanza sola) y borrar SOLO los fotogramas afectados, por número. Nunca la carpeta entera: el 28-12 una
  orden así se ejecutó horas después, con la escena ya terminada, y se llevó 169 fotogramas (20 min).
- **Lo rápido, sin escaleras (28-12):** el desenfoque une los instantes en la dirección de lo que HA PASADO por cada píxel; antes, alrededor de lo que iba deprisa quedaban ecos y puntitos. Y `engine/intermedios.c` y `engine/revelado.c`
  hacen en C lo que tardaba con numpy: 1 fotograma terminado, de 12 s a 2,8 s, con el mismo resultado.
- **Vuelos rozando una pared (2-1-2027):** lo que pasa pegado a la cámara la cruza antes del fotograma siguiente y su movimiento salía disparado: la pared se convertía en pelo. `_roza()` lo calcula con la ley exacta de lo que avanza recto,
  sacando el avance de los píxeles que sí son de fiar. Y en esos tramos, `final(t, obturador=.08)`: con .5 la estela tapa los dibujos de la pared (tabla `OBT` de `projects/dgt/compose_dgt.py`).
- **Buscar bordes rotos sin mirar los 1.700 fotogramas:** `HOJA=hoja.jpg /opt/vis/bin/python engine/dientes.py out/partes out/pel` compara cada fotograma construido con los DIBUJADOS que lo rodean
  y da una hoja con los peores (40 s el vídeo entero). Pasarle siempre `out/pel`: sin él compara con el de al lado y no ve los fallos que duran varios seguidos. Donde más se rompe: **reflejos que barren un cristal** (se deshacen en puntitos),
  aros y bordes brillantes que giran, un chorro, y lo que cambia de velocidad entre dos dibujados. Eso se dibuja de verdad, sin más; pasar el buscador ANTES del montaje final. No mandarlo a `head` (se corta antes de escribir la hoja).
- **Cambiar unos pocos fotogramas de un vídeo ya montado:** dibujarlos (línea nueva al principio de `out/pel/cola.txt` y `cola.py`) y `compose_despiece.py --parche`: rehace solo los que dependen de dibujos más nuevos que su parte y une.
- **Repasar la lógica de lo que se ve, no solo el dibujo:** tras cambiar la batería, el móvil decía «100 %» y el iconito de la esquina seguía en rojo. Mirar a tamaño real los rótulos, relojes e iconos de cada pantalla.
- **Lo que se funde o se vuelve transparente (29-12):** dibujar TODOS los fotogramas de ese tramo. Con vecinos que ven distancias distintas en el mismo sitio, cada píxel elige a uno y salen motitas (la carcasa blanca que se vuelve cristal).
- **Bolitas y virutas muy rápidas:** ya no dejan una línea de puntos: `final()` mide también lo pequeño (`tope_chico`) y usa más instantes solo entonces. Y con fondo liso solo trabaja en el rectángulo donde hay algo (25 % menos de tiempo, misma imagen).
- **Orillas del dibujo:** el quitagranos deja el borde del cuadro un pelo más oscuro; si luego se desplaza o se reduce la imagen, se ven barras. `foto()` tira los 5 píxeles de fuera antes de revelar.
- **Vista rápida:** un `.pel` ya trae el color; reducirlo y revelarlo tarda 0,2 s. Hoja de 24 fotogramas por escena antes de montar.
- **Qué dibujar de más** (`pide()` del piloto): con hueco de 4, todo lo que falle; con hueco de 2, solo lo que va deprisa. Una luz que se enciende no hace falta: queda a medio encender un fotograma, que es natural.

## Con three.js
`engine/web/acabado.js` tiene las mismas 12 para vídeos web (media de N pasadas por fotograma). **Sin probar todavía**: probarlo con una escena pequeña antes de usarlo.
