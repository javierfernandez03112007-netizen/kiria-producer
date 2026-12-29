# Formato «despiece con sonidos que dan gusto» (29-12-2026)

Lo pidió Javi: «otro igual, pero con un fondo liso, a poder ser oscuro, y que se vea descomponiéndose pieza por pieza y colocándose con un sonido satisfactorio: que durante el vídeo los movimientos
sean con sonidos satisfactorios». Plantillas: `projects/auricular/` (fondo liso, el sonido manda) y `projects/despiece_movil/` (con más mundos y más datos). En inglés, voz «Danny», 54–57 s.

## Qué es
Un objeto que has usado hoy se abre en el aire, cada pieza se coloca en su sitio con SU sonido, una de ellas explica algo que no sabías, y al final todo vuelve a encajar y se cierra (bucle).
- **Fondo liso de principio a fin** (azul casi negro, sin suelo a la vista, sin halos, sin humo): lo único que brilla son las piezas.
- **Una sola toma.** La cámara acompaña a la pieza de la que se habla; nada entra ni sale sin que se vea de dónde.
- **Un sonido por movimiento, en el fotograma del contacto**, y en el lado de la pantalla donde cae la pieza.
- **Un momento de silencio de verdad** en el punto más importante (cero, no bajito): medio segundo con la pantalla vacía hace que el sonido siguiente (un alfiler) se oiga enorme.

## Orden de trabajo
1. **Voz** → `assets/asr.json` (reconocedor) → `blender/plan.py`: el reloj del que salen movimiento, sonido y subtítulos.
2. **Piezas** en `blender/auricular.py`: cada una con su sitio montada, su altura en la mesa y su cara buena. `blender/escena.py`: `pon(O, t)` lo coloca todo en el segundo t.
3. **Que nada se atraviese**: `cruza.py de a` lo comprueba triángulo a triángulo, y `busca.py` prueba recorridos hasta encontrar, para cada pieza, uno que no roce con ninguna. Antes de dibujar.
4. `sitios.py` → dónde está cada pieza en la pantalla cuando suena.
5. `cola.py` dibuja y `piloto.py` pide los que hacen falta y monta. **Pedir ENTEROS desde el principio** (si no, salen mordidos y hay que dar otra vuelta de dibujo y de cosido): el primer segundo, la primera pieza que salta hacia
   la cámara, todo lo que se vuelve transparente, las bolitas que pasan por delante de otra cosa, los anillos de bolitas, el alfiler que gira y el estuche que sube. En este vídeo acabaron dibujados unos 1.000 de los 1.620. Los tramos
   tranquilos (piezas quietas, cámara lenta) sí se construyen bien con 1 de cada 4.
6. `sonido/sonido.py` con el kit de abajo; `sonido/mira.py` dibuja los niveles con las palabras encima.
7. `compose_auricular.py --foto 3.2` enseña un fotograma terminado en 3 s; `--parche` cambia solo lo redibujado; `comprobar.py`, `engine/dientes.py`, portada.

## El kit de sonidos: `engine/satisfactorio.py` + `engine/sonidos/`
`toca` (golpe), `asienta` (cae en la mesa, con rebote), `iman` (encaja con imán), `clac` (cierre grande), `pop` (silicona), `desliza`, `aire`, `rueda` (contador), `nota`, `situa` (izquierda-derecha).
Materiales: plástico, silicona, metal, fino, cobre, acero, lata, circuito, membrana, cristal, goma, madera.
- **La grabación de verdad manda.** `engine/sonidos/` son 52 golpes grabados (fichas, pestillos, interruptores, botes) de dominio público (CC0: Kenney y Ben Burnes, ver `LICENCIAS.md`). Medido con CLAP: un clic grabado se
  parece a «clic satisfactorio» 0,50–0,63; uno calculado con fórmulas, 0,28.
- **Ojo con las notas.** Con una kalimba o una marimba debajo de cada golpe, el conjunto deja de sonar a piezas que encajan y suena a «melodía de videojuego barato» (0,45–0,6). Lo mismo si el golpe lleva un grave calculado que dura
  más de una onda y media, o una «gotita» sintética. **Notas solo en los tres o cuatro cierres grandes** (un acorde de casa) y, si acaso, muy bajita cuando el sonido dibuja algo (la onda del chip).
- **Se mide por tramos, no sonido a sonido:** sueltos sonaban todos bien; juntos, no. Cortar la pista de piezas por escenas y puntuarla con frases («satisfying ASMR clicks», «a kalimba melody», «a cheap video game»).
- Dos golpes nunca iguales: `grab()` va rotando grabaciones y las afina un 2 % distinto cada vez.
- El eco se pone una vez por pista, corto (dos décimas). Nada de zumbido de fondo: si hay colchón, a −40 dB.
- La voz baja un poco las piezas, nunca las tapa: los golpes son cortos y sobresalen solos. −15 LUFS y el pico por debajo de −1.

## Imagen
- Revelado de anuncio: `EXPO, CONTRASTE, SAT = .95, 1.25, 1.14` y la `CURVA` de `compose_auricular.py`: los blancos llegan a 240–245 y el fondo se queda en RGB (17, 21, 33). Sin la curva, el plástico blanco se veía gris.
- El rótulo de los subtítulos (y ≈ 280–385) no puede tapar la pieza: medir el alto de lo que se ve por fotograma. Con fondo liso se puede corregir al montar, sin redibujar: `encuadre(t)` aleja un poco la imagen y la baja unos fotogramas.
- El suelo invisible también corta: si algo grande cae o sube por él se ve rebanado. `D.objects['mesa'].location.z` baja con el objeto, y este sigue cayendo hasta salir del cuadro (nunca se queda parado abajo ni desaparece a la vista).
- `engine/dientes.py out/partes out/pel` en cuanto se monta cada escena, no al final: mientras se corrige una se dibuja la siguiente.
- Portada: el objeto abierto en DIAGONAL deja dos huecos (arriba a la izquierda y abajo a la derecha) para la frase; `blender/portada3d.py` y `portada.py`.
