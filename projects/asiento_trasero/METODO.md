# «Asiento trasero» · cómo se hace un capítulo (leer antes del 2)

Una sola toma en primera persona, casi foto real, gratis y sin máquinas de fuera. La clave: **la cámara no se mueve del sitio de los ojos, así que el interior del
coche se calcula UNA vez** (Blender, luz de verdad) y se monta encima de la carretera (three.js), que es lo único que cambia en cada fotograma.

## Orden (todo sale de `linea.py`: si cambia un tiempo, se cambia ahí y en ningún otro sitio)
1. `voz_cap1.mp3` → `asr_parakeet.py` (tiempos de cada palabra) → **`linea.py`** → `out/linea.json`: por fotograma, mirada, zoom, curva, volante, alarma, radio, correa, asiento, párpados, rayos.
2. **Interior** (`blender/escena.py`, `blender/atras.py`; `/opt/bpy/bin/python`): panorama `general` + vistas de cerca (`pantalla`, `retrovisor`, `volante` con manos, `dentro` = lo que se ve
   por el espejo, `lado` = giro final). **Cada luz se guarda por separado** (pantalla, cuadro, fuera, cielo, piloto, botones, aviso): el montaje las sube y las baja, y el pulso rojo, el
   relámpago o el verde del clic salen sin volver a calcular nada.
3. **Carretera** (`web/`): `montar.py --cajas` (qué parte se ve por el cristal: solo se calcula esa) → `node web/capturar.mjs out/carretera --turno 0 1626`, 4 procesos (se pueden sumar en
   cualquier momento). Todo en unidades reales (candelas, lux, retrorreflexión), por eso los faros, las señales y el asfalto mojado parecen de verdad.
4. **Montaje**: `montar.py --trozos`, 4 a la vez → `out/trozos/`. Fotos sueltas: `montar.py --fotos 9 29.7 49.1`.
5. **Sonido**: `sonido.py` (≈ 30 s). **Entrega**: `entrega.py` (subtítulos, cartela y sonido; ≈ 2 min). **Portada**: `portada.py`.

## Lo que costó y ya está resuelto
- **Correa**: es una cinta tirante de verdad (cuerda más corta que rodea el asiento; la de la cintura, media elipse de la lengüeta al anclaje). Estados cada 2 fotogramas y flujo óptico entre medias;
  donde el flujo no cuadra, el estado más cercano (si no, sale transparente).
- **Asiento que se hunde**: 15 estados con formas de baja frecuencia + el detalle del cuero de la foto buena; así no se ve ningún salto.
- **Cristales**: la máscara de las ventanas se calcula en Blender (`ventana`); por brillo salen bordes rotos. Las gotas y el relámpago van en el montaje.
- **Reflejo de las pantallas en el parabrisas**: casi nada (`REF` en `montar.py`); entero parecía un fallo.
- **Manos**: cuerpo de MakeHuman; cada dedo se cierra hasta tocar el aro (contacto calculado), así no lo atraviesan.
- **Mirar atrás o de lado**: todo pasa más deprisa: 14 pasos de estela en vez de 8.
- **Voz por encima de todo**: cada frase nivelada; la alarma baja 13 dB cuando habla, la radio 9, los sucesos 8. Comprobar con `asr_parakeet.py` sobre la mezcla final.

## Qué sirve tal cual para los capítulos 2–5
El coche entero con sus luces, las manos, la correa abrochada (última vista `dentro_c`), la carretera (1.330 m con sus curvas), la lluvia, el limpia, la pantalla y todos los sonidos.
Nuevo en cada uno: 2 = exterior del coche, puerta, huellas y pantalla con siluetas · 3 = mapa y navegador (voz de mujer) · 4 = cinturón del copiloto y vaho con letras · 5 = curva cortada, flores y el hombre.
