# Dormitorio (máquina «Almohada · dormitorio», rama `alm-dormitorio`)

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

## Falta
- Persona de verdad (rama `alm-persona`: de momento solo `mh_blender.py`, sin poses): cambiar el maniquí y volver a
  simular el edredón sobre ella (`construir_dormitorio(..., edredon_sobre=[cuerpo])`).
- Poses del plano C (incorporado): con la persona.
