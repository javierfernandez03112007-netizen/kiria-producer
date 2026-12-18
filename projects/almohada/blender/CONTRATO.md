# Contrato común de las escenas de la almohada (todas las máquinas)

Para que las piezas de cada máquina encajen sin tocarse. Plan de planos: `../PLANOS.md`.

## Herramientas
- Blender 5.3.1 como módulo de Python, en `/opt/bpy` (si no está en la máquina, una vez):
  `uv venv /opt/bpy --python 3.13 && uv pip install --python /opt/bpy/bin/python bpy==5.3.1 numpy scipy pillow scikit-image`
  Uso: `/opt/bpy/bin/python script.py` (los avisos «CUEW» son normales: no hay GPU).
- Cycles en CPU con OIDN (denoise), AgX. Pruebas a 540×960 y pocas muestras; el render final, cuando lo diga la sesión principal.
- Sin profundidad de campo, sin bloom/glare, sin desenfoque de movimiento.
- Todo con scripts reproducibles: cada pieza se construye con una función de Python. Los assets que se bajan (Poly Haven,
  MakeHuman…) van a una caché fuera de git (`.gitignore`); en git solo scripts, muestras en JPG pequeñas y `ESTADO.md`.
  Solo assets CC0 (o con licencia que permita uso comercial con atribución, anotada en `FUENTES.md`). Sin logos ni marcas.

## Unidades y ejes
- Metros, Z hacia arriba. Cama de matrimonio 1,50 × 2,00 m centrada en x = 0: el cabecero en y = +1,00 (lado de la cabeza),
  los pies en y = −1,00. **Parte de arriba del colchón en z = 0,55**.
- La almohada del cliente: 62 × 37 × 12 cm (ancho × fondo × alto). Sus ejes locales: X = ancho, −Y = delante (el lado del
  cuello, el «contorno cervical»), Z arriba, base en z = 0. En la cama va centrada en x = 0, con su origen local en y = +0,70 y la base
  sobre el colchón (z = 0,55; se hunde ≈ 1 cm en él), con su −Y mirando a los pies de la cama.
- Hueco central (donde va la cabeza boca arriba): en local (0, 0,00), fondo a ≈ 5 cm de altura. Contorno cervical (bajo la
  nuca): franja delantera, local y ≈ −0,12 a −0,20, a ≈ 8–10 cm. Alas laterales (cabeza de lado): local x ≈ ±0,20, a ≈ 12 cm.
  Detrás, ≈ 9 cm. En planta va de y = −0,22 (delante) a +0,18 (detrás).
- Forma provisional para encajar (la definitiva llega después y no se mueve más de 1–2 cm):
  `import almohada2, json; A = almohada2.construir(json.load(open('forma_provisional.json')))` (sin la foto, la costura
  tela/malla sale aproximada; da igual para encajar).

## La persona
- Hombre de ≈ 35 años, 1,78 m, complexión normal, pelo corto oscuro, piel clara-media; camiseta gris lisa y pantalón de
  pijama oscuro (sin estampados ni marcas). Base: MakeHuman (CC0) con el horneado del kit
  (`bomberados/plantillas/realismo/fetch_assets.py` + `bake_mh.py`, cuerpo `hombre`) importado en Blender con su esqueleto.
- La máquina «persona» es dueña de `blender/persona/mh_blender.py` (importar el cuerpo con su esqueleto a Blender) y lo sube
  pronto; la de «anatomía» lo usa para que huesos y músculos queden alineados con el mismo esqueleto.
- Poses (función `posar(nombre, t)` con t de 0 a 1 para animar): `boca_arriba` (occipucio en el hueco central, cuello sobre el
  contorno, cuerpo hacia −Y), `de_lado` (cabeza sobre un ala, mirando a ±X), `girar` (de boca arriba a de lado),
  `cuello_doblado_alta` (almohada genérica alta: cuello flexionado ≈ 30°), `cuello_hundido` (almohada blanda: la cabeza se
  hunde, cuello en extensión), `incorporarse_nuca` (se sienta en la cama y se lleva una mano a la nuca).

## Entrega de cada máquina
- Rama propia (`alm-dormitorio`, `alm-persona`, `alm-anatomia`, `alm-espuma`) y carpeta propia `blender/<parte>/`; no se toca
  nada fuera de ella (salvo leer). `blender/<parte>/ESTADO.md`: qué hay, cómo se usa, tiempos de render por fotograma a
  1080×1920, y lo que falta.
- Muestras (`blender/<parte>/muestras/*.jpg`, 1080×1920 o 540×960) en cuanto haya algo que enseñar.
- Commit y push a menudo (la máquina se puede reiniciar y se pierde lo no subido).
