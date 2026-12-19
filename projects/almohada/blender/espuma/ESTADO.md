LISTO_RENDER 49d01f4 — ./render_rango.sh A B (682–831) · 1080×1920 a 32 muestras, 4 núcleos sin GPU: macro 358 s/fotograma (704–750), apretar 74 s (751–792); corte 42–55 s (medido en 682–703); recuperar como apretar o menos. Hecho: 682–705 en la rama render-alm-h

# Espuma y tejido (máquina «Almohada · espuma», rama alm-espuma) — planos H e I

Todo en esta carpeta. Blender 5.3.1 (`/opt/bpy/bin/python`, ver `../CONTRATO.md`). La forma de la almohada se lee SIEMPRE
del JSON que se pase (`--forma F.json` o `FORMA=F.json`; por defecto `../forma_provisional.json`): para la definitiva basta
con `--forma ../forma_ajustada.json`. Las simulaciones de tela se guardan en `_cache/` (fuera de git) con la huella de la
forma: si cambia la forma, se repiten solas (≈ 12 min la funda, ≈ 1 min la lavadora).

## Plano H del vídeo (rama alm-h): `planos_h.py` + `render_rango.sh`
- `planos_h.py`: `plano(E, f)` para f = 682…831 (30 fps; 22,72–27,64 s). **Sin estado**: cada fotograma depende solo de f
  (la huella del final de apretar se calcula aparte con `Escena.pico()`; semilla fija) → se puede repartir en máquinas.
  Siempre con la forma definitiva `../forma_ajustada.json` (de cf57684; `FORMA=` para otra).
- Tramos (tiempos.json): 682–703 **corte** («Por dentro», la almohada entera se abre) · 704–750 **macro** (corte seco en
  «espuma» 23,44: empuje suave sobre los poros) · 751–792 **apretar** (corte seco en «se adapta» 25,04: la mano baja y
  aprieta) · 793–831 **recuperar** (corte seco en «recupera» 26,44: la mano se va y la huella se borra despacio hasta 27,64).
  Siempre se mueve algo: empuje de la macro, la mano, la deriva lenta de la cámara en apretar/recuperar.
- Look: fondo beige claro y cálido con luz de mañana (ventana cálida arriba a la izquierda, recorte dorado), AgX sin look,
  sin profundidad de campo, sin bloom (sin compositor), sin desenfoque de movimiento. En el plano de la mano la media
  almohada cabe entera a lo ancho (encuadre automático); la mano y el antebrazo entran por arriba.
- La mano: `persona.mano_derecha(k=0.35)` de alm-persona (commit fijo en `render_rango.sh`), horneada a malla fija con el
  antebrazo entero y la muñeca extendida 48° (`mano.mano_persona`), para que el corte del brazo quede fuera del cuadro.
- `render_rango.sh A B` → `frames/h/NNNN.png` y `chunks/hi_A_B.mp4` (1080×1920, 30 fps, crf 14, slow, yuv420p); 32 muestras +
  OIDN, persistent data, salta lo hecho. Instala bpy/ffmpeg si faltan y baja alm-persona en /tmp/alm-persona.
- `marcas_H.json`: punto de la espuma del corte (0, −0,06, 0,035 sin deformar, sigue al hundimiento) en píxeles 1080×1920
  (origen arriba a la izquierda), fotogramas 704–831. `planos_h.py marcas` lo rehace.
- Muestras: `muestras/planos/H_NNNN.jpg` (540×960).

## Archivos
- `espuma.py` — plano H. `Escena(forma)` con `corte(t)`, `macro(t)`, `apretar(t)`, `recuperar(t)` (t de 0 a 1).
- `tejido.py` — plano I. `Tejido(forma)` con `acariciar(t)`, `malla(t)`, `quitar_funda(t)`, `lavadora(t)`, `doblada(t)`.
- `funda.py` — la funda que se quita (cremallera + tela simulada), la lavadora genérica y la funda doblada (lo usa tejido.py).
- `mano.py` — la mano: `mano_derecha()` de `../persona/persona.py` en cuanto exista (rama alm-persona); mientras, una
  provisional del cuerpo de MakeHuman (CC0) de `mh_blender.py` (de alm-persona; se copia sola en `_ext/`). `MANO_PROVISIONAL=1`
  obliga a usar la provisional.
- `comun.py` — escena de Cycles (AgX, OIDN, sin DOF, sin desenfoque de movimiento, sin bloom), estudio, cámara, encuadre.
- `muestras/` — `H_*.jpg` e `I_*.jpg` a 540×960.

## Uso
```
cd projects/almohada/blender/espuma
/opt/bpy/bin/python espuma.py --forma ../forma_ajustada.json muestras                 # todas las muestras del plano H
/opt/bpy/bin/python espuma.py --forma F frame apretar 0.6 salida.jpg                  # un momento
/opt/bpy/bin/python espuma.py --forma F anim recuperar 0 1 36 carpeta/                # 36 fotogramas de t=0 a t=1
/opt/bpy/bin/python tejido.py --forma F muestras [acariciar05 malla0 malla1 funda0 funda03 funda06 funda1 lavadora doblada]
/opt/bpy/bin/python tejido.py --forma F anim quitar_funda 0 1 40 carpeta/
W=1080 H=1920 SPP=64 /opt/bpy/bin/python …                                             # resolución y muestras
```

## Plano H (espuma.py)
- **corte(t)**: la almohada entera (t=0); la mitad x<0 se separa y sale por la izquierda (t 0–0,8) y la cámara se acerca
  a la mitad que queda, con la cara del corte de frente. Encuadre automático: la almohada siempre entera en el cuadro.
  Plano de corte x = 0 (`CORTE_X=…` para otro paralelo).
- Por dentro: funda fina de 2,5 mm (la de almohada2.py cortada, con grosor y canto de tela) y el núcleo de **espuma
  viscoelástica de celda abierta**, crema (0,80, 0,775, 0,715): celdas de Voronoi 3D cortadas por el plano (copas con
  paredes finas, ventanas hondas a la celda de detrás, dos escalas), **desplazamiento de verdad** con subdivisión adaptativa
  (aguanta la macro). Nada más dentro (ni gel ni otras capas).
- **macro(t)**: cámara a 2–4 cm de la cara del corte, empuje suave (≈ 1 s), todo enfocado.
- **apretar(t)**: empujón de cámara (t 0–0,45) del plano del corte al plano corto de la mano mientras la mano baja; la mano
  aprieta ≈ 2,8 cm (`PROF`). Deformación procedural: campo con la forma de la mano (lo que se mete bajo la superficie,
  redondeado + una cubeta ancha), entera arriba y cero en la base; funda, ribete y cara del corte se hunden juntos y los
  poros se aplastan con ella (van pegados a la posición sin deformar). La mano entra con los dedos hacia el corte y el
  antebrazo sale por arriba del cuadro.
- **recuperar(t)**: la mano se retira deprisa (t 0–0,25) y la huella se queda y se borra despacio hasta t=1 (para 1–2 s,
  repartir t en ese tiempo).
- Fondo: beige claro y cálido con luz de mañana (desde alm-h; antes gris de estudio).

## Plano I (tejido.py / funda.py)
- **acariciar(t)**: macro de un trozo del acolchado (10 × 16 cm, algo curvado como la almohada): rombos de 1,1 cm
  hinchados 1,1 mm (como almohada2), surco de la costura, **hilo de la costura de verdad** (puntadas de 2,4 mm en el surco,
  gris (0,36, 0,38, 0,43)), tejido de punto en «V» de cerca y pelusa (fibras de 0,5 mm con nodos de geometría). Luz rasante
  desde la izquierda. Dos dedos entran (t 0–0,25), acarician hundiendo la tela ≈ 1,6 mm (t 0,25–0,85) y se van.
- **malla(t)**: malla 3D «spacer» con grosor real (3,2 mm): capa de arriba gris con agujeros redondos de rejilla 3,6 mm
  (marching cubes: bordes redondos) y los filamentos del hilo rodeando cada agujero; capa de abajo de punto fino más oscuro;
  entre las dos, los monofilamentos. Por los agujeros se ve la espuma. La cámara pasa de verla de canto a verla desde arriba.
  Aire: unas pocas motas de polvo muy pequeñas que suben (sutil; `AIRE=0` las quita).
- **quitar_funda(t)**: cremallera discreta del mismo gris en la banda de malla de atrás (a 3,5 cm de altura, por detrás y
  por los costados hasta cerca de delante; no sale en la foto). t 0–0,3: el cursor la recorre y la abre; t 0,3–1: se tira
  del borde de atrás hacia arriba y hacia delante y la tapa de la funda se desliza sobre la espuma y cae delante (tela
  simulada con colisión contra el núcleo y el suelo; la funda de verdad, con sus rombos y su malla, sigue a la simulación con
  Surface Deform). Al final se ve el núcleo de espuma por fuera.
- **lavadora(t)**: carga frontal genérica (blanca, sin marca, logos ni letras; un mando liso), puerta abierta, tambor de
  acero perforado y la funda arrugada dentro (tela simulada). Cámara que se acerca despacio.
- **doblada(t)**: alternativa sin lavadora: la funda doblada en zigzag sobre la cama (sábana blanca, cabecero), luz cálida.

## Tiempos (4 núcleos, sin GPU)
- 540×960, 32 muestras: corte/apretar/recuperar 12–23 s; macro de poros ≈ 80 s; acariciar ≈ 25 s; malla ≈ 20 s;
  funda 10–20 s; lavadora ≈ 17 s; doblada ≈ 17 s. Construir cada escena: 30–60 s (más la simulación la primera vez).
- **1080×1920 (medido)**: apretar 186 s (64 muestras) · macro de poros 368 s (32 muestras) · acariciar 188 s (64) ·
  malla 172 s (64) · funda quitada 139 s (64). Hoja con los cinco: `muestras/hoja_1080x1920.jpg`; a tamaño completo
  `muestras/H_macro_1080.jpg` e `I_acariciar_1080.jpg`. Por máquina de 4 núcleos ≈ 2–3 min por fotograma (≈ 6 la macro).

## Lo que falta / avisos
- La mano es provisional (piel provisional, pose hecha aquí); en cuanto alm-persona suba `mano_derecha()`, `mano.py` la usa.
- En la lavadora, la puerta abierta asoma por el borde izquierdo (para que se lea «lavadora»); si molesta, girarla más
  (`lav_bisagra`, −82°) o mover la cámara en `EscenaLavadora.estado`.
- En quitar_funda nadie tira de la funda (se mueve sola, como en un anuncio de producto). Si se quiere una mano que la
  agarre, hace falta una pose de pinza (la de persona cuando esté).
- Duraciones: la tapa de la funda está simulada a velocidad real en ≈ 1,8 s (t 0,3–1); para meterla en ≈ 1 s se toman
  los t más deprisa (se interpola entre fotogramas simulados).
- Los rótulos van en el montaje (aquí no hay texto en 3D).
