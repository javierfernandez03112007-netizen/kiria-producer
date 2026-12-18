# Dormitorio (máquina «Almohada · dormitorio», rama `alm-dormitorio`)

**LISTO (18-12, 23:50): render repartido de A–C preparado → `LISTO_RENDER.txt` y `render_rango.sh A B`.** Cambios de la última
pasada: anatomía translúcida (alm-anatomia 76cdcf4) dentro de la persona; A en 3/4 lateral; C empieza incorporándose en 3/4 con
el sol y gira a la espalda; camiseta de C simulada (limitada a 1,5 cm de lo que deja el esqueleto); zona de la nuca corrida
a la izquierda para que la mano no la tape; 32 muestras (prueba de velocidad en LISTO_RENDER.txt).

Planos A, B, C y J; también el fondo de D, E y G. Ejes y medidas de `../CONTRATO.md`.

## Cómo se usa
```python
import sys; sys.path.insert(0, 'projects/almohada/blender/dormitorio')
import dormitorio as D
D.escena_base(pct=50, muestras=128)          # Cycles CPU + OIDN, AgX, sin DOF, sin motion blur, sin bloom/glare
R = D.construir_dormitorio('noche')         # o 'manana'; edredon_sobre=[persona] simula el edredón sobre ella
A = D.almohada_alta()                       # genérica alta (19 cm); A['hundir'](t): marca de 2 cm de la cabeza
B = D.almohada_blanda()                     # de plumas (14 cm); B['hundir'](t) / B['hundir'](t, frame) → se hunde 8 cm
P = D.almohada_provisional()                # la del cliente (forma provisional) en ANCLA_ALMOHADA
cams = D.camaras()                          # CAM_A, CAM_B, CAM_C, CAM_J (+ CAM_MUESTRA, CAM_ALMOHADA, CAM_VISTA para revisar)
D.render('salida.jpg', cams['CAM_A'])
```
- Muestras: `./muestras.sh [muestras]` (o `muestra.py <luz> <almohada> <cámaras,separadas> <salida.jpg> [pct] [spp] [hundido] [maniquí]`).
- La primera vez baja los assets de Poly Haven a `cache/` (≈ 170 MB, fuera de git) y simula el edredón y las almohadas
  (≈ 15–30 s); los resultados de las simulaciones quedan en `cache/sim/` y las siguientes veces la escena se monta en < 1 s.
- `ANCLA_ALMOHADA` (empty) en (0, 0,70, 0,54). Las genéricas van en el mismo sitio (y = 0,73, 70 × 45 cm).
- Luces: `noche` = luna fría (sol de 1,5°) y cielo por la ventana a través del visillo cerrado + lámpara de la mesilla
  derecha (2700 K, 7 W); exposición +0,9. `manana` = sol rasante cálido (0,55°, nítido) por la ventana con el visillo
  recogido: la ventana y su parteluz se dibujan en la pared del cabecero y en la cama; exposición +0,6. Sin volumetría.
- `CAM_J` lleva el alejamiento animado (fotogramas 1–79 = 2,63 s a 30 fps); `camaras(plano_J=(f0, f1))` lo cambia.

## Muestras (`muestras/`, 540×960)
- `luz_noche.jpg`, `luz_manana.jpg`: el cuarto con la almohada provisional del cliente.
- `almohada_alta.jpg`, `almohada_blanda_suelta.jpg`, `almohada_blanda_hundida.jpg`.
- `plano_A/B/C/J_maniqui.jpg`: encuadres con el maniquí provisional (se cambia por la persona de `alm-persona`).

## Tiempo de render (máquina de 4 núcleos, CPU, sin GPU)
- **1080×1920, 128 muestras (adaptativo 0,02) + OIDN: ≈ 12 min por fotograma** (medido: luz de noche, cámara general,
  711 s). Sin ruido visible a tamaño real (`prueba/` local). Montar la escena con los assets y simulaciones ya en caché: < 1 min.
- 540×960, 128 muestras: ≈ 2,5–3 min. 540×960, 64 muestras: ≈ 1,5 min.
- Para animar: un plano de 3 s a 30 fps son 90 fotogramas ≈ 18 h en una sola máquina → repartir entre varias, o probar
  64 muestras (≈ 6–7 min) si el ruido sigue limpio con la persona en cuadro.

## Notas
- El edredón con alguien debajo arranca ya pegado a su silueta (por raycast) y se simula 60 fotogramas: si cae desde
  arriba resbala hacia los pies. Con alguien debajo cubre hasta el pecho (borde en y = 0,36); sin nadie, hasta y = 0,28.
- La simulación se cachea por la forma de los colisionadores: con la persona definitiva se rehace sola la primera vez (≈ 1 min).
- Las arrugas finas son desplazamiento de ruido suave (0,25 cm); más fuerte parecía agua, no tela.

## Planos A, B y C animados (`planos_abc.py`)
```python
E = planos_abc.montar('AB')      # o 'C'. ≈ 35–75 s (persona + anatomía + dormitorio + edredón sobre la persona)
planos_abc.plano('A', f, E)      # f = fotograma del vídeo a 30 fps (A 0–91, B 91–190, C 190–271)
D.render('sal.jpg', E['cam'])
```
- Por línea de órdenes: `/opt/bpy/bin/python planos_abc.py AB 20,75,140 salida/plano [pct] [spp]`; las muestras, con `./planos_muestras.sh`.
- Lee la persona y la anatomía de sus ramas en `/tmp/alm-persona` y `/tmp/alm-anatomia` (worktrees; o las variables PERSONA
  y ANATOMIA). Nada de esas ramas está copiado en esta. La anatomía necesita su caché (`fetch_bp3d.py`) y `mh_hombre.json`
  del kit (`bomberados/plantillas/realismo/bake_mh.py`, con `cache/mh` enlazado al de la persona).
- **A** (0–3,04 s, noche): boca arriba en la almohada alta, cuello flexionado 39,5°. Cámara a 3/4 casi quieta; a «doblado»
  (2,08) se abre la piel del cuello del lado de la cámara (`revelar(..., 'lado_i')` + `vista_lateral('i')`), los músculos se
  tensan y la cámara se acerca al cuello (un acento, frenada suave).
- **B** (3,04–6,32): la cámara sigue sin corte hasta el perfil; a «alta» (4,64), acento corto. Con «o» (5,20) **la almohada alta
  se transforma en la blanda** (misma malla, shape keys) y a «se hunde» (5,44) se hunde: la pose pasa de flexión 39,5° a
  extensión −11° (mezcla de las dos poses resueltas) y la cámara baja con la cabeza.
- **C** (6,32–9,04, mañana): la almohada ya es la blanda aplastada; se incorpora (`incorporarse_nuca`) y se lleva la mano
  derecha a la nuca; cámara por detrás a la izquierda, que se acerca a la nuca; a «nuca» (8,56) `marcar_nuca`. El edredón está
  apartado hasta la cintura (simularlo en movimiento explotaba en picos; así es estable y barato).
- Almohadas genéricas: la alta pasa a **17 cm** (con 19 cm la cabeza no llega aunque el cuello se doble al máximo que admite
  el solucionador de la persona: 50°) y las dos van junto al cabecero (y = 0,775), donde las espera ese solucionador.
- Muestras (`muestras/planos/`, 540×960, 48 muestras): A 20, 62, 75, 88 · B 120, 139, 163, 180 · C 195, 225, 250, 268.
- **Tiempo a 1080×1920, 64 muestras + OIDN: A/B ≈ 7 min (418 s) por fotograma, C ≈ 6 min (350 s).** Limpio a tamaño real.
  Los tres planos son 272 fotogramas: ≈ 30 h de una máquina de 4 núcleos → repartir (p. ej. 6 máquinas ≈ 5 h).
- Aviso para `alm-persona`: con la ropa puesta antes de la primera pose, `poses.resolver` falla (error ≈ 273.000, flexión en el
  límite) también con su almohada genérica. Aquí se esquiva preparando el solucionador antes de vestirla (`construir_persona()`
  de `planos_abc.py`).

## Falta
- Render final de A, B y C (cuando lo diga la sesión principal).
- En A el brazo de la persona, destapado, ocupa la esquina de abajo a la izquierda (la camiseta, no molesta).
