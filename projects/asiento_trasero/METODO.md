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

## CAPÍTULO 2: cómo está hecho (fuera del coche, 26-12)
Empieza dentro (montaje del capítulo 1 con otra línea de tiempo), te bajas, rodeas el coche bajo la lluvia, abres la puerta de atrás, tocas el asiento, ves las huellas, portazo, y miras la
pantalla por la ventanilla mojada. Una sola toma. **Truco: solo se calculan fotograma a fotograma los MOVIMIENTOS (salir, tocar, retro, cerrar, paso: ≈ 320 fotogramas a 768–864 px de alto); donde te
quedas quieto mirando (asiento, alfombra, huellas, ventanilla a y b) basta UNA vista buena con su distancia (`z`)**, que se vuelve a mirar desde los ojos que respiran. Todo con cada luz por separado.
1. **Voz**: MP3 → `asr_parakeet.py` (16 kHz, 4 s de silencio al final) → `CAP=2 python3 ajustar_voz.py` → `tiempos_cap2.json`. Los silencios entre frases están en `PAUSAS[2]` de `ajustar_voz.py`.
2. **`linea2.py`** (`--prueba` = tiempos inventados para ir montando sin la voz) → `out/linea2.json`: todo sale de ahí. **`camino2.py`**: por dónde van los ojos (`VISTAS` y `MOV`).
3. **Coche por fuera** (`/opt/bpy/bin/python`): `blender/coche2.py` (puertas que se abren, interior de la puerta, cristales, matrícula lisa) → `out/coche2.blend`; `huellas.py` (pies descalzos de barro, todas hacia
   dentro); `blender/tocar.py` (la mano mojada); `blender/datos2.py` (medidas del cristal y de la correa). `blender/cap2.py vista NOMBRE escala muestras` y `blender/cap2.py mov NOMBRE paso p/n alto muestras`
   (`RANGO=a-b`, `HILOS`). Primeros planos aparte: `barro` (las dos pisadas de la alfombrilla), `broche` y `b_vuelta` (el reflejo final). Orden de la cola: movimientos (864 px, 10–12 muestras) en una
   línea y vistas quietas (.6–1.1, 14–20 muestras) en otra: ≈ 1 h 30 min con 4 núcleos; `cap2.py prueba VISTA .3 8` enseña cualquier vista en 15 s. **Si cambia la voz no hay que repetir nada de esto**: los movimientos duran lo mismo y las vistas quietas se estiran.
4. **La pantalla que dibuja a las personas**: `blender/ui2.py` (coche, árboles, líneas y dos maniquíes sin cara, por capas) + `pantallas2.py` (`ve`, `pregunta2`). El marco del coche tapa el canto derecho
   desde fuera: `SCR(y)` la estrecha (.885–.95) para que quepa.
5. **`montar2.py`** (`--fotos`, `--trozos`): `luces` (intermitentes a 1,45 por segundo, luz de techo), `bruma` (lo que encienden los pilotos en el aire, integral de verdad), `lluvia` (gotas en 3D, goteo del techo, aros en
   el suelo), `cristal` (gotas y regueros, enfoque del cristal a la pantalla con `focof`), `reflejo` (tu silueta y ella). `EXPO` = brillo por tramos.
6. **`sonido2.py`** (`--mudo` sin la voz) y **`entrega2.py`** (une, subtítulos, sonido). **`portada2.py`**.
7. **Sonidos típicos de miedo: `terror.py`** (Javi, 26-12: «pon sonidos de terror de vez en cuando, algo que dé intriga, sonidos típicos»; norma para toda la serie). Hechos en código: puerta que chirría, viento, trueno
   (rayo quebrado: cada trozo llega a su hora), dos teclas de piano pegadas, caja de música sin cuerda (el vals que sonaba en la radio del capítulo 1), subida al revés + violines, golpe grave, susurro que no se entiende,
   tarareo. **Unos once por vídeo, cada uno pegado a lo que pasa y en el hueco entre frases** (`terror()` en `sonido2.py`); en la frase susurrada del final, nada. Como la máquina no oye, cada sonido se eligió
   entre 5–12 versiones preguntando a CLAP «¿a qué suena?» (puerta .57, golpe .63, piano .52, violines .44, susurro .43, caja .39, tarareo .36, trueno .33, viento .32); el reloj de pared no se reconocía y se quitó.
   Para que no tapen la voz se mira, frase a frase, la energía entre 300 y 4000 Hz de cada pista contra la voz: por lo menos 5 dB por debajo (10 en el susurro).
8. **Todo de una vez: `bash hacer2.sh voz.mp3`** (o `--ensayo`, sin voz): tiempos de cada palabra, línea de tiempo, carretera, sonido, imagen y unión; ≈ 18 min con 4 núcleos. **No tocar el guion `.sh` mientras corre**
   (bash lo va leyendo: se saltó el último paso). Después, `comprobar2.py saltos | voz | huecos | hoja`.
9. **Vistas quietas en capas** (`VISTAS` en `montar2.py`): la primera es la base y las siguientes, más finas, se ponen encima. Si un movimiento entra o sale mirando a otro lado, la vista se queda corta y salen rayas:
   se arregla con una vista más para esa parte (`suelo` y `arriba` para las huellas), no con una de ángulo enorme. La distancia que cuenta es la del punto que se pinta (`zf` en `mapa`), o el borde del cristal sale dentado.
10. **Lo que se oye, a la vez que se ve**: la mano aprieta el cuero en «asiento» y se levanta mojada en «empapado» (`TOCA` sale de la frase 11); la luz del techo aguanta mientras miras por el cristal, para que se entienda
   que la pantalla está dentro del coche, y se apaga sola en «cristal».
- **Ella, tres veces, medio segundo**: `cuneta` (de pie junto a los faros mientras rodeas el coche), `sentada` (por la ventanilla de atrás, justo al dar el portazo) y `ella_ref` (en el reflejo, detrás de tu hombro, lo que dura
  un golpe de luz naranja). Lo que no funcionó: detrás de la luneta (la tapa el reposacabezas) y como silueta oscura (no se veía).
- **El cristal inclinado reflejaría el cielo, no a quien está detrás**: licencia, se refleja como si estuviera casi derecho (`n` en `reflejo`), y con los ojos en el cristal lo de dentro se apaga (.86).
- **La distancia de los movimientos se guarda con pocos decimales** (escalones de 3 cm): comparar siempre con margen (`ss(.045, .075, z − cristal)`) o salen dientes en los bordes.
- La cabeza ladeada para ver la pantalla derecha: el ladeo va en negativo (`ROL_A` −30, `ROL_B` −22); con el signo cambiado se torcía el doble.

## CAPÍTULO 2 BUENO (ganó la A): «El túnel», todo dentro del coche en marcha (26-12)
Los ficheros llevan `2A` para no pisar los de la B. **Todo de una vez: `bash hacer2A.sh voz.mp3`** (o `--ensayo`, sin voz). Orden de lo que se calcula una sola vez (no depende de la voz):
1. **`blender/tunel.py`**: las siete vistas del interior alumbradas por UNA lámpara de sodio puesta en 16 sitios a lo largo del coche (`FASES`, de −17 a +11 m). En el montaje se mezclan según lo lejos que está cada lámpara
   de verdad (`lamparas(f)`): por eso la luz barre los asientos al pasar. Las vistas nuevas `cristal`, `dentro` y `luneta` están hechas desde el punto del espejo (−.07, 0, 1.31): dentro del túnel el espejo es una cámara que gira.
2. **`vaho.py`**: la ventanilla empañada con las dos huellas (dedos gordos hacia dentro, talón abajo, piel con sus rayas) y las gotas quietas de la luneta como lentes. **`blender/cojin.py`**: alturas del asiento (para que las gotas
   salpiquen donde toca). **`blender/ui3.py`**: el coche por piezas y tres figuras sin cara para el dibujo de la pantalla.
3. **`web/tunel.js`** (dentro de `carretera.js`, solo con `TUNEL=1`): túnel de paneles sucios, focos a mano derecha, boca de hormigón. `ATRAS_=1 CAMPO=luneta` = lo que se ve por la luneta, en una banda de 1440×336.
4. **`web/pantalla.js`** (`PAGINA=pantalla.html`): el dibujo de la pantalla en 3D de verdad, con rótulos. La revelación es geometría: al subir la cámara, ella resbala por el rayo de la cámara hasta quedar DENTRO del coche, así
   que desde detrás parecía estar fuera y desde arriba está en el asiento.
5. **`linea2A.py`** → `out/linea2A.json` (todos los tiempos) · **`montar2A.py`** (`--cajas`, `--atras`, `--fotos f…`, `--ensayo 3`, `--trozos`) · **`sonido2A.py`** · **`entrega2A.py`** · **`portada2A.py`** · **`comprobar2A.py`**.
- **La correa respira** (`respira` en `montar2A.py`, `resp` en la línea de tiempo): la correa abrochada sin nadie sube y baja como si hubiera un pecho debajo, con el cuero crujiendo a la vez. Es deformar la imagen 15 px alrededor de
  la correa: barato y da más miedo que cualquier susto. Sirve para todos los capítulos.
- **Nada de tres segundos quietos**: en el arranque los ojos van al broche, bajan a la correa que respira y suben por ella hasta el reposacabezas vacío (relámpago justo en «vas solo»).
- **Ensayo rápido**: `montar2A.py --ensayo 3` + capturas con `PASO=3 SUB=2` = el capítulo entero a 10 imágenes por segundo en ≈ 9 min; ahí se ven los parones y los encuadres antes de gastar el render bueno (≈ 25 min).
- **Lo que da miedo ocurre delante de ti, cuando la voz lo nombra**: el cristal se empaña solo de los bordes al centro (`fr` en `vaho.npz`), el primer pie se marca en el silencio de después de «Por dentro» y el segundo en «dos»
  (`pie1`, `pie2`), cada uno con su golpe mojado y un temblor del espejo. Antes las huellas ya estaban ahí y no impresionaban.
- **La pantalla dibuja cuando la voz dice «dibuja»**: una onda azul de sensor va pintando el suelo y las líneas (`uDib`), y los arcos del túnel salen en «alrededor».
- **Dentro del túnel, el ojo se acostumbra** (`expo` en `montar2A.py`, `EXPO=1.50,1.12`): entre foco y foco la imagen se quedaba en 20 de 255 y en el móvil no se veía nada; ahora no baja de 24–35.
- **Nada importante donde va el subtítulo** (centro ≈ .745 del alto): en la pantalla del coche el contador de personas va ARRIBA, y los pies de la figura y la trasera del coche quedan por encima del texto.
  Se comprueba con un fotograma por frase con su subtítulo puesto.
- **La mejor aparición es la que se cruza**: al apartar la vista de las huellas, la mirada barre el asiento (punto `CRUZA`, 0,66 s) y ella está sentada ahí, transparente y con el pelo por la cara; cuando la mirada llega, la luz de un foco
  enseña el asiento vacío. Medio segundo, siempre en movimiento, nunca de frente. Tres fotogramas (como estaba antes) no los ve nadie.
- **Ángulos del espejo, de 0 a 360** (`hacia` en `linea2A.py`): al pasar de 170° a −177° la mirada daba la vuelta larga, cruzaba las huellas y el espejo se quedaba negro cuatro fotogramas. El control de saltos no lo cantó:
  ahora `comprobar2A.py negro` busca trozos de imagen que se quedan en negro y vuelven.
- **Voz sin pausas**: si Javi enlaza dos frases, `ajustar_voz.py` saca el final de cada una del silencio de verdad (antes lo apuntaba medio segundo tarde y los golpes llegaban a destiempo). Probado con ruido y con su voz del capítulo B.
- **Las gotas respetan la voz** (`goteo` en `sonido2A.py`): la que cae mientras se dice una palabra suena a la mitad; con el ritmo de Javi una tapaba el segundo «Nadie» (4 dB de margen; ahora, 7 o más en las 33 frases).
  Por eso `comprobar2A.py voz` se pasa SIEMPRE con la voz de verdad: con los tiempos de ensayo no salía.
- **Con la voz de Javi (27-12)**: 54,2 s de voz, 59,65 s de vídeo (1790 fotogramas). Tiempos de `hacer2A.sh`: voz y ventanas 43 s · capturas 535 s · montaje 950 s · grabación ≈ 140 s. Mientras se monta se revisan los trozos ya hechos
  (`comprobar2A.py saltos|negro f0 f1`, con `nice`), así al acabar solo queda mirar los subtítulos y entregar.
- **Memoria**: cada `montar2A.py` ocupa ≈ 2,8 GB: nunca más de cuatro a la vez (con siete, el sistema mató uno).
- **Esperas sin fin (dos veces)**: el montaje esperaba fotogramas de la luneta y dibujos de la pantalla que nunca se calculan, y se quedó una hora y cuarto parado sin decir nada. Ahora solo espera lo que de verdad se calcula, se rinde a los
  dos minutos con «FALTA …», `hacer2A.sh` cuenta los trozos y siempre acaba escribiendo «FIN 0» o «FIN 1». Si se corta: `SEGUIR=1 bash hacer2A.sh [--ensayo]` sigue con lo que falte.
- Para tirar una salida se escribe `> /dev/null`; **nunca `mv algo /dev/null`** (como administrador, sustituye el dispositivo por un archivo; se arregla con `mknod -m 666 /dev/null c 1 3`).

## Qué sirve tal cual para los capítulos 2–5
El coche entero con sus luces, las manos, la correa abrochada (última vista `dentro_c`), la carretera (1.330 m con sus curvas), la lluvia, el limpia, la pantalla y todos los sonidos.
Nuevo en cada uno: 2 = exterior del coche, puerta, huellas y pantalla con siluetas · 3 = mapa y navegador (voz de mujer) · 4 = cinturón del copiloto y vaho con letras · 5 = curva cortada, flores y el hombre.
