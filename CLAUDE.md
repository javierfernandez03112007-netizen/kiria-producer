# kiria-producer

**Al empezar cualquier sesión, lee `MEMORIA.md`**: decisiones, forma de trabajar, render en varias máquinas, resultados del canal,
ideas pendientes, accesos (ElevenLabs, dominios) y el negocio de la web.

Productor de reels para el canal kiria.ai (economía, España). Antes de hacer o tocar cualquier vídeo, lee y
cumple `engine/REGLAS.md` (retención: primer segundo rarísimo, cada frase visible al oírla con objetos que se
transforman, respuesta al final; honestidad y estilo) y usa `engine/GUION.md` para el guion y `engine/HOOKS.md` para la primera frase (hook).
Aplica también **`projects/canal/RECETA.md`** (o Notion «🏆 La receta de kiria.ai»): lo que mejor funciona según los datos del canal
(tema, gancho, cierre, duración, primer segundo, letra, voz, efectos, hora de subida); la actualiza cada día el chat de análisis.

Motor: `engine/` (Python: audio, subtítulos, marioneta, dibujo 2D) y `engine/web/` (three.js: `morph.js`,
`cues.js`). Cada vídeo vive en `projects/<nombre>/` con `web/` (escena 3D renderizada con Playwright),
`compose_*.py` (subtítulos, marioneta, voz), `FUENTES.md` y `DESCRIPCION.txt`.

**A partir del vídeo siguiente al del chip** (Javi, 1-12-2026): aplicar `engine/REFERENCIAS.md` (cómo están hechos los reels de referencia: cámara tranquila con un acento por idea,
transiciones por oscuridad o montaje de piezas, el mensaje dentro de la imagen con texto 3D, etiquetas y contadores, realismo de producto).

Formatos guardados: `engine/FORMATO_CODIGO.md` (algoritmos: monitor con código arriba + barras 3D de plástico abajo,
sonido sintetizado con `engine/sfx.py`; plantilla `projects/burbuja/`) y `engine/FORMATO_METAFORA.md` (vídeo corto SIN voz: una metáfora visual que se
entiende sola, frase corta arriba, efectos de sonido; 8–12 s; plantilla `projects/empieza_torcido/`). `engine/FORMATO_DOS_VIDAS.md` quedó descartado (Javi, 28-11).
**Formato nuevo (en prueba, 28-11): `engine/FORMATO_HISTORIA.md`** — historia con personas, cálida, con un plano cada ≈ 1 s y la cámara siempre en movimiento (plantilla `projects/intento_200/`); es lo que pidió Javi tras rechazar las metáforas «frías».
**Línea principal desde el 6-12 (Javi: «esta dinámica me gusta mucho, ya tenemos casi el punto»): `engine/FORMATO_HISTORIA_REAL.md`** — una historia real
contada en orden con la máquina por dentro (plantilla `projects/niagara/`) y la regla 4 de `engine/REGLAS.md`: lo poco importante ≈ 1 s por plano, lo
importante claro, bien explicado y visualmente correcto; nada de planos monótonos de dron.

**Formato IA de cine (24-12): `engine/FORMATO_IA_CINE.md`** — personas reales con calidad de película (Higgsfield, de pago por uso: decirle el precio a Javi antes de cada
tanda); plantilla `projects/armadura/ia/`.

**Serie de miedo en primera persona (25-12): `projects/asiento_trasero/METODO.md`** — una sola toma con los ojos del que conduce, interior calculado una vez con cada luz por separado (Blender) y
carretera de noche en three.js; guiones de los 5 capítulos en `projects/asiento_trasero/guion.txt`. **Personaje propio dibujado** (Lucía, anime de terror con la luz real del coche): sección «Lucía» del mismo METODO.md.

**Pesqueros al poder (26-12): `projects/pesqueros/METODO.md`** — serie animada propia (un mar que crece con los seguidores): motor 3D de dibujo animado, letras, música y registro de barcos; antes de un episodio nuevo, leerlo junto con `ENCARGO.md`.

**Acabado de cine (27-12): `engine/ACABADO.md`** — las 12 técnicas de Javi (malla esculpida, pelo, reflejos, niebla, resplandor, mapeo tonal…) hechas herramienta: `engine/blender/plato.py`,
`engine/blender/pelo.py` y `engine/revelado.py`; plantilla de vídeo en Blender sin cortes: `projects/peluche/`. Usar cada una donde haga falta.

**Despiece con sonidos satisfactorios (29-12): `engine/FORMATO_DESPIECE.md`** — un objeto cotidiano se abre pieza a pieza sobre fondo liso oscuro, cada pieza con su golpe grabado (`engine/satisfactorio.py`), y se vuelve a cerrar; plantilla `projects/auricular/`.

**Dron por dentro de una noticia (2-1-2027): `engine/FORMATO_DRON_POR_DENTRO.md`** — un suceso real contado paso a paso en una sola toma de dron, cada paso un sitio distinto; todos los rótulos son un mismo objeto (matrículas); plantilla `projects/dgt/`.

**Música original** (sin derechos, compuesta en código y encajada en los golpes): `engine/MUSICA.md`; `engine/oidos.py` puntúa versiones, porque la máquina no oye.

Sección **Bomberados** (vídeos para la marca, estructuras propias): antes de cualquier vídeo de Bomberados lee
`bomberados/MARCA.md` (qué cambia respecto a kiria.ai), `bomberados/FORMATOS.md` e `bomberados/IDEAS.md`.

Web del estudio (venta de vídeos hechos con IA a empresas): `web_estudio/`. Antes de tocarla lee `web_estudio/README.md`
(idea base aprobada, datos reales que usa y lo que falta). Las versiones nuevas parten de la rama `web-estudio-v1`.
