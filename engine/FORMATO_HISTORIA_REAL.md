# Formato «Historia real + por dentro» (línea principal desde el 6-12-2026)

Javi, 6-12-2026, después de «La central del Niágara»: «Esta dinámica me gusta mucho, ya tenemos casi el punto». Plantilla: `projects/niagara/`.
Nació al descartar la turbina (5-12): después de tres guiones seguidos con «¿…? Al final te lo digo» + lista de datos, Javi pidió otra forma
de contar.

## Qué es
1. **Una historia real contada en orden** (persona, fecha, lugar) que lleva a un invento o una máquina. Sin «¿…? Al final te lo digo» ni
   lista de datos: la intriga es la propia historia (un niño promete algo imposible… ¿lo cumple?).
2. **Cuando la historia llega a la máquina, la cámara entra y la explica por dentro, paso a paso** (agua → pozo → turbina → eje → imanes →
   cobre → electrones), cada paso visto cuando se oye (regla 2 de `REGLAS.md`).
3. **«Hoy» con el «tú»**: lo mismo pasa en tu casa, en tu móvil… y un final emocional («vi mis ideas hechas realidad») o útil.
4. **Cierre «Mándaselo a quien…»** y bucle al primer fotograma.
5. **El tiempo en pantalla va según la importancia (regla 4 de `REGLAS.md`)**: lo poco importante (una fecha, un lugar, pasar de una idea a
   otra) ≈ 1 s por plano, 1,5 s como mucho; lo importante, grande, claro, bien explicado y visualmente correcto. Nada de cámara de dron
   dando vueltas a un edificio.

## Guion
- **Inicio (desde el 7-12, Javi: «vamos a cambiar los inicios»): la historia empieza por su segundo más peligroso, ya en marcha, se congela
  y se rebobina** (`engine/HOOKS.md`, «Inicios nuevos»; primer caso `projects/ascensor/`). El Niágara empezaba por el principio («De niño…»)
  y el 34,5 % deslizó antes de 3 s.
- ≈ 10 frases, ≈ 150 palabras, ≈ 52 s con la voz de Javi. El primer fotograma es la imagen más rara de la historia (la rueda gigante bajo
  las cataratas). Cada dato con fuente en `FUENTES.md`, junto con lo que el guion NO dice a propósito (que Tesla construyera la central).
- Plan de imagen frase a frase en `guion.txt`, cada frase marcada **CLAVE** o **RELLENO**.

## Cómo se hace (plantilla `projects/niagara/`)
- `web/historia.js`: tramos `[a, b]` con su pieza, su nombre y las marcas de las palabras (de `tiempos.json`, tras `ajustar_voz.py`);
  `main.js` carga las piezas y pinta el plano de cada fotograma.
- Una pieza por escenario (`cataratas.js`, `central.js`, `generador.js`, `buffalo.js`), hecha por subagentes en paralelo con su banco de
  pruebas y su hoja de fotogramas. Revisar cada hoja antes de renderizar: `capture.mjs` esconde los errores de los shaders y una pieza rota
  se salta sin avisar.
- Realismo: HDRI y texturas de Poly Haven (`preparar.py`), sin profundidad de campo, sin brillo, tono neutro. Rótulos dentro de la imagen
  (fechas, contadores, etiquetas «IMÁN», «COBRE»); un texto escrito en la escena no lleva además subtítulo abajo.
- Render a 60 fps; con máquinas de ayuda solo si Javi lo aprueba en ese vídeo (`render_chunk.sh`, `fetch_all.sh`): ≈ 10 min con 6.
- `compose_niagara.py`: subtítulos Impact, voz, efectos de la biblioteca del canal (uno por suceso), −15 LUFS. `engine/saltos.py` antes de
  entregar. Portada con `portada.py`.

## Lo que hay que mejorar (Javi, 6-12)
- Planos monótonos en el Niágara: el edificio de la central por fuera durante 6,2 s con cámara de dron y el paisaje de Buffalo durante 4,6 s.
  Tocaba ≈ 1 s por fuera y entrar; el tiempo, para lo que explica cómo funciona.
