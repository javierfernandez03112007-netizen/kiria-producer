# «Asiento trasero» · cómo se hace un capítulo (leer antes del 2)

Una sola toma en primera persona, casi foto real, gratis y sin máquinas de fuera. La clave: **la cámara no se mueve del sitio de los ojos, así que el interior del
coche se calcula UNA vez** (Blender, luz de verdad) y se monta encima de la carretera (three.js), que es lo único que cambia en cada fotograma.

## Orden (todo sale de `linea.py`: si cambia un tiempo, se cambia ahí y en ningún otro sitio)
1. `voz_cap1.mp3` → `asr_parakeet.py` (tiempos de cada palabra) → **`linea.py`** → `out/linea.json`: por fotograma, mirada, zoom, curva, volante, alarma, radio, correa, asiento, párpados, rayos.
2. **Interior** (`blender/escena.py`, `blender/atras.py`; `/opt/bpy/bin/python`): panorama `general` + vistas de cerca (`pantalla`, `retrovisor`, `volante` con manos, `dentro` = lo que se ve
   por el espejo, `lado` = giro final). **Cada luz se guarda por separado** (pantalla, cuadro, fuera, cielo, piloto, botones, aviso): el montaje las sube y las baja, y el pulso rojo, el
   relámpago o el verde del clic salen sin volver a calcular nada.
3. **Carretera** (`web/`): `montar.py --cajas` (qué parte se ve por el cristal: solo se calcula esa) → `node web/capturar.mjs out/carretera --turno 0 1651`, 4 procesos (se pueden sumar en
   cualquier momento). Todo en unidades reales (candelas, lux, retrorreflexión), por eso los faros, las señales y el asfalto mojado parecen de verdad.
4. **Montaje**: `montar.py --trozos`, 4 a la vez → `out/trozos/`. Fotos sueltas: `montar.py --fotos 9 29.7 49.1`.
5. **Sonido**: `sonido.py` (≈ 30 s). **Entrega**: `entrega.py` (subtítulos y sonido; ≈ 2 min; sin cartela: acaba en la pregunta A/B). **Portada**: `portada.py`.

## Lo que costó y ya está resuelto
- **Correa**: es una cinta tirante de verdad (cuerda más corta que rodea el asiento; la de la cintura, media elipse de la lengüeta al anclaje). Estados cada 2 fotogramas y flujo óptico entre medias;
  donde el flujo no cuadra, el estado más cercano (si no, sale transparente).
- **Asiento que se hunde**: 15 estados con formas de baja frecuencia + el detalle del cuero de la foto buena; así no se ve ningún salto.
- **Cristales**: la máscara de las ventanas se calcula en Blender (`ventana`); por brillo salen bordes rotos. Las gotas y el relámpago van en el montaje.
- **Reflejo de las pantallas en el parabrisas**: casi nada (`REF` en `montar.py`); entero parecía un fallo.
- **Manos**: cuerpo de MakeHuman; cada dedo se cierra hasta tocar el aro (contacto calculado), así no lo atraviesan.
- **Mirar atrás o de lado**: todo pasa más deprisa: 14 pasos de estela en vez de 8.
- **Voz por encima de todo**: cada frase nivelada; la alarma baja 13 dB cuando habla, la radio 9, los sucesos 8. Comprobar con `asr_parakeet.py` sobre la mezcla final.

## Lucía: un personaje de anime dentro de un coche casi real
Es geometría de verdad sentada en el asiento de verdad, con las mismas luces separadas que el coche, y al final se «entinta». Por eso el cinturón, la sombra y el relámpago le caen bien.
1. **Cara** a tinta: `lucia/cara.py` (SVG en milímetros; gestos `mira` y `grito`) + `lucia/foto.mjs` → textura proyectada de frente. Los iris van 4,6 mm altos: para que mire a los ojos, la
   cabeza tiene que ir ≈ 17–20° más baja que la línea hacia la cámara.
2. **Cuerpo**: `blender/lucia.py`: funciones de distancia → malla (cabeza, camisón con pliegues, mangas), manos de MakeHuman estiradas, y **pelo**: 330 guías con física (velocidad con tope:
   sin él, latigazos) y mechones en cinta acabados en punta. `abre` separa el pelo de la cara.
3. **Cálculo**: todo lo que no es ella se vuelve recorte; dos rebotes de luz y 6–8 muestras bastan (≈ 50 s por estado). `tinta.py compacta` guarda cada estado en 8 bits: 60 MB → 5.
4. **Tinta** (`tinta.py`): 3–4 tonos planos sacados de la luz real, líneas en siluetas y pliegues, pelo negro con brillos cortados. La piel nunca se apaga del todo (pálida).
5. **Fantasma** (Javi, 26-12: «en planos secundarios… que no se miren a los ojos… en modo fantasma, pero sutiles, no todo el rato»). **Si la miras de frente no hay nadie**: solo está mientras
   giras la cabeza. `montar.py`: listas `ESPEJO` (espejo pequeño) y `VIVO` (desde tus ojos) con (dibujo, empieza, entera, se va, ya no está, cuánto se ve); `espectro` la vuelve pálida, corrida,
   con el borde apenas encendido y deshecha hacia abajo. Con opacidad .45–.70 se la ve sin que sea un muñeco; `LUZ_ESP`/`LUZ_VIVO` = lo que brilla aunque el coche esté a oscuras (sin eso, no se veía).
   En el espejo pequeño se encoge (≈ .42–.60) para que quepan cabeza y hombros: a su tamaño real solo se veía una mancha de pelo.
   Dibujos: `lucia.py fantasma` (`g0` sentada vista desde tu sitio, `g1` tras el asiento de al lado) y `lucia.py rayo … d` (vuelta hacia su ventanilla).
- **Junto a la carretera**: primer segundo (`figura`, en el montaje) y arcén del 37 s (`ARCEN` en `web/carretera.js`: `pie0.png` translúcido, con luz de faros, niebla y reflejo en el asfalto). **El limpia
  hace de cortina**: pasa la escobilla (fotograma 1166) y ya no está.
- **La última mirada**: se la intuye al llegar la cabeza (≈ 10 fotogramas) y el relámpago enseña el asiento vacío con el cinturón cerrado. Es lo que más miedo da y no sale ella. Se probó otro
  destello al volver la cabeza y se quitó: corrido por el giro, solo se veía la manga blanca, como una mancha.
- **Pregunta A/B**: `pantallas.pregunta` (letras de 116 px en la pantalla del coche, dos botones que se encienden por turnos; `preg`, `op_a`, `op_b`, `brillo` en `linea.py`); la luz del coche va
  detrás (azul/rojo) y el sonido también (motor/intermitente). 3,6 s para leerla y contestar. Al cambiar de letrero, primero se apaga el de antes.
- **Repartir trozos**: máximo 4 procesos. El 25-12 se lanzaron miles por confundir «procesos» con «número de trozo» y la máquina se quedó bloqueada 6 minutos; `out/trozos_obrero.sh` ya no deja pasar de 4.
- La versión con la cara a la vista (relámpago, reflejos, mano, golpes de luz y grito) está en el historial (commit «Lucía en el arcén…», 26-12): Javi la quitó por poco sutil.
- **No tocar el ruido de `linea.py`** al alargar el vídeo: cambiaría la mirada y habría que recalcular toda la carretera (por eso `fin0` está fijo).

## Qué sirve tal cual para los capítulos 2–5
El coche entero con sus luces, las manos, la correa abrochada (última vista `dentro_c`), la carretera (1.330 m con sus curvas), la lluvia, el limpia, la pantalla y todos los sonidos.
Nuevo en cada uno: 2 = exterior del coche, puerta, huellas y pantalla con siluetas · 3 = mapa y navegador (voz de mujer) · 4 = cinturón del copiloto y vaho con letras · 5 = curva cortada, flores y el hombre.
