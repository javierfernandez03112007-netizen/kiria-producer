# Memoria del proyecto (léela al empezar cualquier sesión)

Lo que se ha decidido y aprendido en las conversaciones con Javi (dueño del canal). Las sesiones nuevas no recuerdan el chat:
esto, `CLAUDE.md` y los `.md` de `engine/` son la memoria. Actualízala cuando cambie algo importante.

## Cómo trabajamos
- Respuestas en español, claras y con estimaciones de tiempo honestas.
- Cada cambio se hace commit y push a `master` (sin PR salvo que lo pida), con las líneas de atribución que indique el sistema y sin
  identificadores de modelo.
- **Orden de trabajo, SIEMPRE (Javi, 5-11-2026: «¿por qué nunca me das el guion primero para darte la voz y ya sigues editando?»)**:
  1) le doy el guion en un solo bloque para pegarlo en ElevenLabs, 2) **espero su MP3 (voz Danny)**, 3) monto y renderizo el vídeo con su
  voz (se sincroniza con el texto conocido). Mientras llega su audio se puede preparar la escena, pero no generar yo la voz ni renderizar
  el vídeo final con una voz provisional, salvo que él lo pida.
- **Duración y velocidad (Javi, 11-11-2026: «para los próximos vídeos ten en cuenta recortar el guion a un minuto y no variar la velocidad
  de reproducción»)**: el guion tiene que caber en 60 s con la voz de Danny **a su velocidad natural** (≈ 2,7 palabras/s: **máximo ≈ 145
  palabras**; Huelga: 169 palabras = 62,5 s sin pausas largas; Veterinaria: 174 = 66,2 s). En `ajustar_voz.py`, **`TEMPO = 1.0`**: solo se
  recortan los silencios largos, la voz nunca se acelera (nada de 112,5 % ni atempo). Si su MP3 pasa de ≈ 58,5 s, se recorta el guion, no la voz.
- Guion: lo escribo yo siguiendo `engine/REGLAS.md`, `engine/GUION.md` y `engine/HOOKS.md`; se lo doy **todo junto en un solo bloque**
  para pegarlo en ElevenLabs. Datos siempre reales y con fuente en `FUENTES.md` (lo dudoso, «CONFIRMAR»).
- Entrega de cada vídeo: `out/<nombre>.mp4` (1080x1920, 60 fps, 20–60 MB, ≈ −15/−16 LUFS), `out/portada.jpg` (9:16), `out/miniatura.jpg`
  (4:5) y `DESCRIPCION.txt` (versión larga + corta para TikTok + notas de entrega).
- Nada de aviones en vídeos que no sean de aeronáutica; nada cortado por los lados; sin logos reales; sin la marca kiria.ai en los vídeos.
- **La máquina en la nube se puede reiniciar sin avisar (15-11-2026: se perdieron ~8 h de trabajo de agentes)**: al reiniciarse, el repo se
  clona de nuevo y se pierde TODO lo no subido (archivos de los agentes, `out/`, `/tmp`, el scratchpad y las imágenes que mandó Javi).
  Por eso: con agentes trabajando, un guardado automático (commit + push cada pocos minutos) y las referencias de Javi dentro del repo
  (p. ej. `projects/<vídeo>/web/lab/ref/`). El entorno tiene un script de arranque que reinstala OpenCV, la letra Impact y three.js.

## Sistema de 3 chats (Javi, 6-11-2026)
1. **Producción** (este tipo de chat): guion → voz de Javi → vídeo, portada, descripción (y TikTok: `projects/canal/TIKTOK.md`).
2. **Métricas** (chat «Recopilación de métricas de vídeos en Notion», `session_014gBm8Nojm4JMj7MbLpxerp`): tarea programada «kiria.ai ·
   métricas de los vídeos a Notion» a las 08:33 y 20:33 (Metricool → «🕒 Historial de métricas» y «📊 Métricas por vídeo»). Se había
   parado el 6-11 por la mañana (el chat pasó a recoger noticias cada 8 h, que sigue); reactivada ese día.
3. **Análisis y plan** (chat «Análisis y plan · kiria.ai», `session_014gBm8SaSv1G456NUVzrJKf`): tarea programada diaria a las 09:47 que
   sigue `projects/canal/ANALISIS_DIARIO.md`: rellena las fichas de cada vídeo (formato, tema, gancho, duración, voz, letra, efectos,
   estilo visual), analiza qué funciona, escribe la página de Notion «📈 Análisis de contenido · kiria.ai» y `projects/canal/ANALISIS.md`
   y deja el siguiente vídeo con el guion listo en el Calendario (Estado «Guion»). Javi elige y el chat de producción lo hace.

## Render en varias máquinas (cuando Javi lo aprueba en ese vídeo)
- **Javi (1-12-2026): «cuando vuelva a pasar, al reiniciarse, cuando vuelva a haber espacio sigues».** Tras CUALQUIER reinicio de la sesión, lo primero:
  comprobar si había un render, un recolector (`fetch_all.sh`) o un montaje en marcha (`pgrep -fa capture.mjs`, número de fotogramas, `out/fetch.log`) y
  relanzarlo sin esperar a que pregunte (los guiones saltan los fotogramas ya hechos). El 1-12 un render se paró en el fotograma 117 con un reinicio y no
  se vio hasta 7 horas después.
- **Antes de entregar, `python3 engine/saltos.py projects/<p>/out/frames`** (saltos de un fotograma al siguiente que la vista previa pequeña esconde; en el
  chip había 8). Al rehacer tramos en las máquinas de ayuda, que no devuelvan fotogramas viejos: `render_chunk.sh` del chip ya los borra si cambió
  `web/src` (copiarlo así en los proyectos nuevos) y comprobar que los nuevos no son idénticos byte a byte a los apartados.
- Plantilla completa: `projects/derecho/` (escena en `web/src/*.js` → `web/build.sh` → `web/scene.js`; `render_local.sh`, `fetch_compose.sh`,
  `compose_der.py`, `portada.py`).
- Esta máquina hace un trozo con `WK=3 ./render_local.sh A B`; las de ayuda se crean con `create_session` (modelo Sonnet, etiqueta
  `kiria-render-<proj>`), cada una renderiza un rango, lo codifica (`chunks/chunk_A_B.mp4`, crf 14) y lo sube a la rama `render-<proj>-x`,
  y avisa con `send_message`. `fetch_compose.sh` recoge los trozos y compone solo al tener todos los fotogramas.
- Rendimiento: ≈ 0,6 fotogramas/s por máquina de 4 núcleos (3 procesos). Un vídeo de 72 s (4.352 fotogramas) con 6 máquinas: ≈ 35–45 min.
- Pendiente de permiso: borrar ramas `render-*` antiguas y archivar las sesiones de ayuda (no hacerlo sin que lo diga).
- **Lecciones del 10-12 (motor de 13 kilos):** (1) las órdenes a las máquinas, **de una en una** (`send_message` en paralelo: dos veces
  llegó la primera, se reinició el contenedor y las demás quedaron «did not run» aunque alguna sí había llegado); (2) **no mandar otra
  orden a una máquina hasta que avise «SUBIDO»** (`render_chunk.sh` borra los fotogramas si cambió la escena y pisaría el trozo en marcha);
  (3) «Lanzamiento · render 2–6» van rapidísimas (≈ 90–350 fotogramas a 60 fps en 3–15 min): el cuello de botella es revisar, no
  renderizar; (4) las máquinas nuevas «Motor 13 kg · render 1–7» se quedan paradas pidiendo permiso para `send_message` hasta que Javi
  lo da en la app (renderizan y suben, pero no avisan ni aceptan más órdenes); (5) los agentes Opus en paralelo agotaron el límite de 5 h
  (3,5 h perdidas): mejor 2 a la vez y pedirles que sean económicos; (6) escenas grandes por tramos de archivo (`web/dirN.js` con un
  contrato común en `main.js`): cada agente hace su tramo sin tocar los de los demás; (7) **revisar el vídeo YA MONTADO, con los
  subtítulos**, no solo los fotogramas: el «12,7 KG» escrito en el suelo caía detrás de «trece kilos» (franja de subtítulos ≈ y 1430–1540)
  y solo se vio en el montaje. Comprobación rápida: una hoja con la franja y 1180–1700 cada 0,5 s (`ffmpeg -vf fps=2,crop=1080:520:0:1180`)
  y, donde haya un rótulo cerca, fotograma a fotograma; los rótulos que se mueven con la cámara pueden cruzar la franja en las transiciones.
  Arreglar solo el tramo afectado: apartar esos fotogramas de `out/frames`, nuevo `out/base`, el recolector otra vez y uno o dos trozos.
  (8) **El ruido del motor** (Javi: «reduce el sonido del motor, úsalo pocas veces en momentos indicados y que suene a motor»): nada de
  camas continuas de tonos puros (un zumbido todo el vídeo cansa y no suena a motor). El motor solo donde se le ve trabajar (aquí 3 veces:
  se embala, el plano héroe, el coche que arranca y pasa), sintetizado **por órdenes del giro** con aspereza (órdenes vecinos que baten y
  el rotor que late una vez por vuelta), aire, carcasa y una sala corta (`motor_e()` y `motores()` en `projects/motor_disco/compose_motor.py`).
  Niveles medidos en la mezcla final (sonoridad momentánea): ≈ −24 LUFS en los huecos (el coche al pasar, −22) y ≈ −32 bajo la voz (la
  voz va a ≈ −13); la cama vieja iba a −18 y −27. Ojo al medir: `ffmpeg -ac 1` de un WAV estéreo a f32le SUMA los canales (+3 dB); a
  s16 los promedia. Y si solo cambia el sonido, montar el audio nuevo sobre el vídeo aprobado con `-c:v copy` (la imagen queda idéntica:
  x264 con VBV y varios hilos no da el mismo archivo dos veces).
  (9) **Los parones** (Javi, 11-12: «hay parones innecesarios, el ritmo es perfecto, solo evita los parones: que sea todo seguido y
  fluido»): huecos sin voz de 1,1–2,4 s entre frases con la imagen quieta o lenta se notan como paradas (venían de las pausas de
  `ajustar_voz.py`, puestas para «explicarlo lentamente»). Arreglo sin volver a renderizar, en el montaje (`DEPRISA` en
  `compose_motor.py`): medir el movimiento por fotograma en cada hueco y mirar una hoja de cada uno; lo quieto pasa a 6–8×, lo lento a
  1,5–3,5×, la acción y todo lo que se dice a su velocidad. La voz se copia muestra a muestra (cada tramo ahorra fotogramas ENTEROS),
  efectos y motor en el instante de su suceso (`a_salida()`), y en lo acelerado cada fotograma es la media en luz lineal de los de la
  escena que caen en el obturador alargado (sin saltos de 2 y 3 fotogramas). 41,9 → 38,1 s; los huecos quedan en 0,8–1,6 s, con acción.
  Para los próximos: entre frases ≤ 0,9 s de silencio, salvo que la imagen tenga acción que lo pida.
- **Lecciones del 18/19-12 (almohada: Blender en muchas máquinas):** (1) **la orden va en el prompt de `create_session`**: un
  `send_message` posterior lo tratan como dato de otra sesión y las Sonnet lo rechazan («pendiente de confirmación», «pedido de otra
  sesión»). En el prompt: «encargo de Javi, hazlo sin preguntar»; sin `send_message`; no acabar el turno mientras renderiza; vigilar con
  `sleep 540` (timeout 600000) y relanzar si muere (los guiones saltan los fotogramas hechos); subir con `git add -f` a `render-<proj>-NN`.
  Yo miro las ramas con `git ls-remote` (un `git fetch` de todas las ramas con trozos pasa de 2 min). (2) `send_message` con
  `priority: "now"` desbloquea una sesión parada en un aviso de permiso. (3) **Límite de sesiones a la vez**: con ≈ 16 máquinas en marcha,
  `create_session` crea la sesión pero rechaza su arranque (queda PENDING). No crear otra para lo mismo ni reenviar el prompt: cuando acaben
  otras, mandarle UN mensaje para que arranque; si se abandona, archivarla. Repartir en tandas de ≈ 16. (4) Los reinicios de esta sesión
  matan los renders locales y las llamadas en paralelo («did not run»): reenviar de una en una; render local con `setsid nohup` y un guion
  que salte lo hecho. (5) Una máquina que acaba su turno con un `run_in_background` esperando al render sigue viva: el aviso de fin la
  despierta y sube sola. (6) Cycles 1080×1920, 32 spp + OIDN, 4 núcleos: 3,5–4,5 min por fotograma con persona o dormitorio; 1.095
  fotogramas ≈ 70 h de máquina → con 16 máquinas ≈ 4,5 h. **Hacer esta cuenta ANTES de dar un plazo a Javi.**
  (7) **Lo que mejor funcionó (19-12): máquinas Haiku con `projects/almohada/maquina.sh`** (la sesión solo lanza
  `bash projects/almohada/maquina.sh render-alm-NN "PLANO A B" …` en segundo plano y termina el turno; el guion renderiza, sube cada
  trozo y acaba en «TERMINADO»): arrancan en 20 s y gastan ≈ 0,01 $ cada una. Trozos de 6–8 fotogramas por máquina; partir lo que quede
  al final para que nada espere en cola. (8) **Archivar cada máquina en cuanto sube su trozo** (después de comprobarlo con ffprobe o
  `juntar.py`): las terminadas siguen ocupando sitio; al archivar, la siguiente `create_session` arranca enseguida. Una PENDING no arranca
  aunque se le escriba: archivarla y crear otra. (9) No fiarse del resumen de una sesión («9 de 14»): mirar el trozo. (10) Las máquinas
  de la nube van ≈ 2 veces más rápidas que esta sesión (persona 2–2,5 min/fotograma; F ≈ 3; macro de espuma ≈ 6). (11) Una Haiku
  creó un recordatorio propio (`send_later`): repasar `list_triggers` al terminar y borrar los que dejen. (12) Un reinicio de esta sesión
  la paró 1 h 47 min: con todo repartido, el montaje (`juntar.py` + `compose_almohada.py`) tarda solo ≈ 5 min.
- Las máquinas «Bomberados · render N» solo aceptan órdenes de la sesión BOMBERADOS (rechazan las de otras sesiones): para los vídeos de
  kiria.ai se crean máquinas propias con `create_session` (4-11-2026: «Lanzamiento · render 1–6», etiqueta `kiria-render-lan`).

## Resultados del canal (datos que ha dado Javi)
| Vídeo | Datos |
|---|---|
| GTA 6 (TikTok) | 19.217 visitas, 306 me gusta, 28 compartidos (Metricool, 1-12-2026) |
| ADE (TikTok) | 31.738 visitas, 847 me gusta, 269 compartidos (Metricool, 1-12-2026) |
| Ingeniería Industrial | ≈ 500.000 visitas (1-11-2026; antes 460.000 visitas, 22.000 me gusta), muchos seguidores |
| Ingeniería Informática | 165.000 visitas y 9.400 me gusta (en su momento) |
| Derecho por dentro | **1.020.875 visitas en Instagram (dato de Javi, 1-12-2026)**; en TikTok, 2.163 visitas y 135 me gusta (Metricool, 1-12). Antes: ≈ 750.000 visitas y ≈ 60.000 me gusta (1-11-2026, noche); ≈ 720.000 y ≈ 50.000 a mediodía; 378.000 visitas en 15 h, 25.100 me gusta, 78 comentarios, 811 guardados, 4.285 envíos, 820 seguidores (ver `projects/derecho/METRICAS.md`; faltan los datos de 24 h y 48 h) |
| Nota (1-12-2026) | Metricool solo devuelve los datos de TikTok: las consultas de Instagram (reels y publicaciones) salen vacías; los de Instagram, de Javi o de capturas del panel |
| Total canal | **≈ 3,2 millones de visitas en 7 días** (Instagram, dato de Javi del 1-11-2026, noche); antes ≈ 800.000 entre todos; vídeos con 14.000, 10.000 y 6.000 me gusta |

Lo que funciona: carreras «por dentro» con un giro verdadero («acabas la carrera… y todavía no eres…», «menos de 3 de cada 100»),
datos oficiales, respuesta al final y pregunta de bando al cierre («¿abogado o juez?»). Los duelos generan comentarios.

## Plan para despegar (Javi lo aprobó el 11-11-2026: «hazlo»)
- **Diagnóstico (Metricool, 27 reels)**: las carreras «por dentro» hasta el 1-11 tuvieron una mediana de 344.000 visualizaciones; desde el 2-11
  (Economía, Medicina, ADE), 21.000, **con las mismas señales** (≈ 18 compartidos y 15 guardados por cada 1.000; 63–74 % pasa de 3 s): no es el vídeo,
  es el empujón inicial. Desde el 2-11: varios vídeos al día, temas muy distintos y 4 anuncios en el feed (37–43 % pasa de 3 s, 7 s de media).
  La huelga (11-11, 18:00) se frenó: Instagram, por defecto, no recomienda a quien no te sigue temas de «gobiernos, elecciones o temas sociales».
- **Plan**: (1) una carrera «por dentro» con giro al día, a las 10:00, y nada más ese día; (2) anuncios y el reto fuera del feed (historias, otra
  cuenta o anuncio pagado); venta con una frase suave al final + enlace de la bio; (3) lo experimental (actualidad, curiosidades, otro gancho) como
  **reel de prueba** (solo lo ven quienes no te siguen, 72 h, fuera del perfil); (4) cada vídeo también en TikTok y YouTube Shorts; (5) guiones de
  ≤ 145 palabras en lotes de 5 (Javi graba los 5 de una vez) y plantilla de escena reutilizable; (6) colaboraciones con cuentas de academias
  de selectividad y de estudiantes. Nada de política ni temas sociales en el feed.
- **Primer lote (11-11)**: Veterinaria (jue 12, 10:00, ya hecho), Odontología (vie 13), Enfermería (sáb 14), Farmacia (dom 15), Biología (lun 16),
  Periodismo (mar 17). Guiones y fuentes en `projects/<carrera>/` (`script.txt`, `script_tts.txt`, `FUENTES.md`) y en el Calendario de Notion (Estado «Guion»).

## Nueva dinámica: «Así funciona» (Javi, 14-11-2026)
- 👤 Javi: «Vamos a cambiar ahora mismo de dinámica de los vídeos: centrarnos en explicar cómo funcionan distintos aparatos, sistemas informáticos,
  eléctricos o avances de la sociedad… de manera muy cinematográfica: cómo se crea y funciona el dispositivo». **Sustituye a las carreras «por
  dentro» (plan del 11-11) como línea principal.** Lo demás del plan sigue: un vídeo al día, sin política, guiones de ≤ 145 palabras.
- Cómo se hace: gancho de creencia rota sobre el aparato («crees que… en realidad…»), la historia de cómo se inventó o se fabrica, el aparato que se
  abre (rayos X, vista explosionada, corte) y la cámara que entra hasta la escala de lo que pasa dentro; respuesta útil al final (un consejo que
  se guarda) y pregunta de bando sobre cómo lo usa cada uno. «Cinematográfico» = realista y de cine (estudio oscuro, materiales de verdad,
  cámara lenta, macro), **no** la maqueta de colores que Javi rechazó el 12-11.
- Primer vídeo: **el microondas** (`projects/microondas/`, guion 14-11). Lista de siguientes en «Próximas ideas».
  **Estado (16-11, tarde)**: versión con el gancho de Javi («cuidado cuando calientes agua…»: agua sobrecalentada), su MP3 (53,3 s; la frase
  que ElevenLabs se saltó se quitó). Escena realista en `web/src/`: HDRI **brown_photostudio_02** (Poly Haven, CC0; «blinds» teñía todo de
  naranja y el metal parecía cobre), rot 4,71 (detrás del micro, las estanterías de la cocina), luz de ventanales a la izquierda. Interior del
  horno gris oscuro y lámpara cálida (si no, el agua no se ve). Estallido = hervor de golpe: burbujas que revientan + rocío de gotas con
  material de «lente» (`dropMat`: centro claro, borde oscuro, destello) + vapor de nubecillas + bulto inicial con marching cubes. **Profundidad
  de campo** nueva en el motor (`dofM` en `00_head.js`, `dofAt` por plano en `30_camera.js`). Agua quieta con espejo (`Reflector`). Térmico
  tipo FLIR (`thermalMat`, paleta hierro). Planos A–U en `30_camera.js` (ver la cabecera). Mano en primera persona (piel de «los dedos»).
  Magnetrón y moléculas: los hacen dos agentes en `web/lab/magnetron.js` y `web/lab/molecules.js` (copiar a `src/` al terminar).
  Efectos: solo biblioteca del canal (`compose_microondas.py`); **la clave de ElevenLabs del entorno va con el encabezado «Elevenlabs» y la
  API la espera en «xi-api-key»** (Javi no quiso darla otra vez por el formulario el 16-11): `sfx_eleven.py` queda listo para cuando se arregle.
  A la cocina eléctrica escaneada se le borró la marca («AKIRA») de la textura. Render por trozos: `render_chunk.sh` (ramas `render-mic-*`).
  **ABANDONADO por Javi (16-11, 18:15: «dejamos el vídeo»)** tras ver la vista previa: «la cámara está pegada a los objetos, no se ve
  nada, solo cambios de escena que giran porque sí». Lo que pidió para los siguientes (vale para todos los «Así funciona»): **un solo plano
  continuo, sin cortes: la cámara entra en los sitios para cambiar de escena** (puertas, tubos, el agua…), siempre en movimiento, planos
  medios/generales donde se vea todo, fácil de distinguir; puede ser «de dibujos», no 100 % real, con algo de ficción; referencia de estilo
  (un vídeo del metro: 3D que parece real pero se nota que no, luces cálidas, rótulos de neón tipo «200 m») en `projects/microondas/ref/estilo/`.
  Quedó a medias la v2 de un solo plano (`web/src/30_camera.js`, `20_center.js`, `40_hudplan.js`; la v1 en `web/src_v1/`) y los módulos de
  los ayudantes en `web/lab/` (`xray.js`, `macro.js`, sin terminar). Pendiente de permiso: borrar ramas `render-mic-*` y archivar
  «Microondas · render 7–12».
  Estado anterior (17:53): **PARADO por orden de Javi («para de hacer lo que estés haciendo»)**. No retomar sin que lo pida. Estado: escena terminada (magnetrón
  y moléculas ya en `web/src/16_magnetron.js` y `17_molecules.js`); vista previa enviada (`out/preview.mp4`, 15 fps, media resolución; no está en
  git). Render final a medias en 12 máquinas: trozos hechos y subidos 0–267 (`render-mic-1`), 1066–1333 (`render-mic-3`) y 2132–2399
  (`render-mic-5`); faltan 267–1066, 1333–2132, 2399–3196 (máquinas 2, 4, 6 y las nuevas «Microondas · render 7–12», etiqueta
  `kiria-render-mic`, todas avisadas de parar). Los fotogramas 1232–1410 (el cazo visto desde arriba) hay que repetirlos con el código actual
  (se quitó el reflejo blanco). Para seguir: `render_chunk.sh A B X render-mic` en los rangos que faltan, `fetch_compose.sh` y, con todo,
  `touch out/SFX_READY` para que monte. Pendiente de permiso: borrar las ramas `render-mic-*` y archivar las máquinas «Microondas · render 7–12».
- **«Así funciona: el viaje del mensaje de tu madre» (`projects/whatsapp_mar/`, 16-11-2026)**: gancho con el método nuevo de `engine/HOOKS.md`
  («Hijo, ¿dónde estás?»… y tú en Brasil; el mensaje cruza el fondo del mar). Javi: «para de hacer lo del cerebro… estamos con lo de WhatsApp y
  punto» y «abre máquinas para hacerlo rápido». Todo el vídeo es **una maqueta de museo**: una franja del Atlántico en corte (acuario largo) sobre
  un mapa del mundo de noche con cables de luz; viñetas a escala humana en los extremos (playa de Brasil al atardecer con el móvil; pueblo de
  España de noche con la cocina de la madre y la antena; costa de Portugal), Tonga en otra maqueta pequeña y la fibra por dentro aparte.
  Contrato común en `projects/whatsapp_mar/MUNDO.md` + `web/src/05_world.js` (medidas, marcos, `moodSet` de luz por sitio en `11_env.js`).
  Las piezas las hicieron 6 máquinas (ramas `wa-beach`, `wa-iberia`, `wa-fiber`, `wa-tonga`, `wa-incidents`, `wa-map`, etiqueta `kiria-wa`);
  la franja, la cámara (`31_camera.js`, un solo plano; se entra en la fibra con un destello), los rótulos (`40_hudplan.js`) y el montaje los hice yo.
  Render final en 12 máquinas (las 6 de piezas + «Lanzamiento · render 1–6») → ramas `render-wa-1..12`; `fetch_compose.sh` recoge y monta.
  Mapa: Natural Earth (dominio público); cables ILUSTRATIVOS (A* sobre tierra/mar; los de TeleGeography no permiten uso comercial).
  **ENTREGADO a Javi el 16-11 a las 20:12** (`out/whatsapp_mar.mp4`, 57,6 s, −14,8 LUFS; portada `out/portada.jpg`; `DESCRIPCION.txt`).
  La cabecera y la portada dicen «6.000 km bajo el mar en 0,03 segundos» (no «de España a Brasil»: 0,03 s es solo el cruce del cable).
  Pendiente de permiso: borrar las ramas `render-wa-*` y `wa-*` y archivar las máquinas «WhatsApp · …» (etiqueta `kiria-wa`).
- **«GTA 6: la policía ya no te busca a ti» (`projects/gta6_policia/`, 17-11-2026)**: Javi descartó dos propuestas (el bulo del apagón mundial
  del 17-11 y «la llave de medianoche» de la precarga) y pidió «algo dentro del juego, alguna curiosidad respecto al GTA 5 o que debemos tener
  en cuenta para jugar» → el sistema de búsqueda: en GTA 6 la policía trabaja con una descripción (coche, ropa, aspecto, cámara, pareja) y hace
  falta un testigo o una alarma (Rob Nelson a IGN, vía Yahoo Tech/SVG/Beebom; `FUENTES.md`). Voz de Javi (Danny): 46,4 s; vídeo de 47,4 s
  (2.843 fotogramas). Escena nueva a escala 1 m: calle de Vice City al atardecer (`20_set.js`: edificios pastel con neón, callejón, joyería
  con alarma, pórtico con la cámara de seguridad, playa y mar), muñecos con la ropa aparte del cuerpo (`21_actors.js`: `gtaDoll`; la ropa
  se queda sola y un maniquí gris se escabulle = primer fotograma), coches (`carModel`: deportivo, berlina, patrulla), y **las estrellas y las
  pistas van en el HUD** (como en el juego: `40_hudplan.js`, con hilos de neón hasta cada cosa en 3D). Lección de encuadre en vertical:
  **la cámara mirando a lo largo de la calle** (hacia la puesta de sol) deja el cielo arriba para el HUD y la acción abajo; mirando de frente
  a las fachadas todo quedaba pequeño. Ojo con los brillos: faros hacia la cámara + focos aditivos + resplandor lo tapan todo (resplandor a 0,3,
  faros a 1,1, pintura de coche mate). En esta máquina (4 núcleos) 3 procesos de render no van más rápido que 1 (≈ 7,4 s por fotograma en total).
  Render final con las 12 máquinas (ramas `render-gp-1..12`), aprobado por Javi con la pregunta de la app.
  **ENTREGADO a Javi el 17-11 a las 11:15** (`out/gta6_policia.mp4`, 47,4 s, −15,0 LUFS; portada `out/portada.jpg`; `DESCRIPCION.txt`).
  Javi pidió «usa las máquinas ya abiertas, no crees más»: las 6 de «Microondas» no arrancaron (límite de uso de 5 h en esas sesiones);
  lo que aceleró fue pasar el trozo de esta máquina (la lenta) a dos máquinas que ya habían acabado (ramas `render-gp-19` y `-20`).
  Las máquinas de ayuda van a ≈ 22 fotogramas/min; esta, a ≈ 7,5: **no renderizar aquí si hay máquinas libres**.
  Pendiente de permiso: borrar las ramas `render-gp-*` y archivar máquinas. Aviso visto en una sesión: el límite semanal de uso está cerca.
- **Spot «La pausa universitaria» (`projects/pausa_universitaria/`, 17-11-2026) — trabajo de clase de Javi, NO es del canal**: Javi subió el
  documento «Guion y defensa spot desayunos» y pidió el vídeo tal cual el guion técnico (lo defiende ante el profesor): 40 s, **horizontal 16:9
  (1920×1080)**, subtítulos, cierre con el eslogan «Entre clase y clase, recarga.» más de 4 s; sin precio, sin logotipos de la UGR, sin música
  (no hay ninguna con licencia: solo ambiente y efectos de la biblioteca). Producto: café con leche y media tostada con tomate y aceite.
  Un solo MP3 de Javi con las 6 frases: `build_voz.py` corta cada frase (ASR) y la coloca en su segundo del guion (`AT`), pista de 40 s.
  «Otra clase más…» va como texto en pantalla (no se dice); el eslogan final es rótulo (no subtítulo). Motor en horizontal: `lib.js` W,H = 1920×1080,
  viñeta 16:9, `capture.mjs` 1920×1080, `Subs(..., W=1920, y=978, size=62)`. Escena: casa de muñecas con techo (aula, pasillo, cafetería),
  `22_food.js` (taza, tostada, tomate con plano de recorte, aceite, cafetera, tostadora: `prepAt`), muñecos sentados (`poseSit`), `sipAt`.
  Render con las 12 máquinas ya abiertas (ramas `render-pu-1..12`), aprobado por Javi con la pregunta de la app.
  **ENTREGADO a Javi el 17-11 a las 17:10 UTC** (`out/pausa_universitaria.mp4`, 40,0 s, 2.400 fotogramas, −14,9 LUFS). El render de 12 × 200
  fotogramas tardó ≈ 13 min. Ojo con el volumen: con la voz a trozos (silencios entre frases) la mezcla salía a −17,7 LUFS; se compensa con
  `volume=5.9dB` y limitador a 0,8. Pendiente de permiso: borrar las ramas `render-pu-*`. Avisado a Javi: no lleva música y la frase de ella
  suena con la misma voz (solo llegó un audio).

- **Anuncio del croissant relleno de Maison Berthillot, Granada (`projects/berthillot_croissant/`, 18-11-2026)**: Javi pasó UNA foto pequeña
  (806 × 460: croissants con Nutella, Biscoff o pistacho y un café) y pidió «un anuncio publicitario 100/10, rápido; si hace falta, con voz de
  publicidad profesional». Hecho sin render 3D: `anuncio.py` (Python, cv2 + PIL, ≈ 3 min): la foto en tarjeta sobre su propio desenfoque,
  titulares en Cormorant / Instrument Serif, los tres rellenos como bolas de crema, vapor sobre la taza y cierre crema con el nombre. 17,6 s,
  1080 × 1920, 60 fps, efectos de la biblioteca, sin música. **Entregada la versión sin locución el 18-11**; el texto de la voz está en
  `locucion.txt` (cuando Javi mande el MP3: guardarlo en `assets/voz.mp3`, ajustar `T` o `TIMES.json` a las palabras y volver a exportar).
  **ElevenLabs sigue sin funcionar desde aquí** (18-11: el proxy no inyecta la clave: 401 «Neither authorization header nor xi-api-key
  received»); no volver a pedir la clave a Javi: la voz la genera él. Avisos dados: la foto es pequeña (pedir la original o más fotos), en la
  foto se ve el precio (2,75 €) y la marca del café (La Malicia), y no lleva música. La foto no se sube al repo (`.gitignore`).

- **Spot de clase «El plan lo ponéis vosotros» — Booking.com para «La pandilla low-cost» (`projects/booking_pandilla/`, 19-11-2026)**: Javi pasó
  el guion técnico en PDF (40 s, 16:9, 1080p, **30 fps**, 6 planos: aviso del grupo «VERANO 🌴» en la biblioteca · responden B/C/D con bocadillos
  de chat · los cuatro en el sofá comparan con la app · votación cenital y «Reservar» · el viaje · cierre). Motor horizontal copiado de
  `pausa_universitaria`; aquí cada plano es un decorado propio (separados 40 m en x) y **entre planos hay corte** (`SHOTS` en `05_world.js`,
  cámara por plano en `31_camera.js`, `prevT` no cruza el corte). Novedades reutilizables: caras en los muñecos (`addFace`/`smile`, boca abierta),
  brazo a un punto (`armTo`, dos huesos), `holdPhone`, móvil con pantalla en lienzo (`drawLock`, `drawVote`), brazo suelto con dedos (`voteArm`),
  maletas (`dragCase`), pantalla de app dibujada en el HUD (`appPanel`). Los 3D llegan a 35 s; el **cierre (35–40 s) lo hace `compose_booking.py`**
  con el último fotograma (el selfi) como foto sobre el azul #003580, eslogan y «Booking.com · Descarga la app». Voz de Javi (ElevenLabs
  «Danny», un MP3 con seis frases, `script.txt`): `build_voz.py` las coloca en 12,0 / 14,2 / 17,3 / 18,85 / 19,7 / 35,5 s (el reconocedor
  escribió «3, 2, 1», «Uff» y «Booking.com»: se igualan al guion dentro de `build_voz.py`); la cuenta atrás dura 3,4 s, así que «¿Votamos?»
  empieza al final del plano del sofá y los cortes quedaron en 24,35 (abrazo) y 25,2 s (viaje). Los fotogramas 300–821 dependen de las
  palabras: si cambia la voz, se vuelven a renderizar. **Música**: Javi dijo «ponle música también, cualquiera que encaje» → `musica.py`
  la SINTETIZA (original, sin samples: punteo, bajo, palmas, rasgueo, bombo y campanas a 120 pulsos en do mayor; corte de 1 s antes del clic de
  «Reservar», vuelve fuerte con la reserva, golpe final en 39,0 s) y `compose_booking.py` mezcla voz + efectos + música y ajusta a −15 LUFS
  (`--audio` solo la mezcla; `MUSIC_GAIN` para subirla o bajarla). **Entregado el 19-11**: 40,0 s, 1920 × 1080, 30 fps, 1.200 fotogramas,
  −15,1 LUFS, 31 MB. Render: seis máquinas de ayuda «Lanzamiento · render 1–6» con permiso de Javi (ramas `render-bk-1…12`).
  Avisos dados a Javi: datos de la app inventados (rótulo «Pantalla simulada»), «Booking.com» va como texto (no el logo oficial; si manda el
  PNG se cambia), la música es sintetizada (no la puedo escuchar: que la revise; se puede exportar sin ella) y no hay en la biblioteca sonidos
  de playa, risas ni obturador.

- **«El domingo por la tarde» (`projects/domingo_tarde/`, 19-11-2026) — línea nueva pedida por Javi: vídeos que despierten «a mí me pasa, no soy
  el único»**. Javi (19-11): «los vídeos son caos total… no pasamos de las 2.000 visitas, vamos a mejorar la calidad»; quiere seguir con la ciudad
  de los seguidores y, además, vídeos de curiosidad con sentimiento. Eligió «la tarde del domingo» y pasó una **lámina de referencia** (9 viñetas
  de estilo anime: cuarto en penumbra violeta con la ventana al atardecer, chico con sudadera oscura, primer plano de cara y de ojos, mano en el
  pecho, vista desde la puerta; en `ref/referencia_javi.webp`) con la orden «básate en estas… ya solo es ir animando el personaje». Pidió **40–45 s**
  (el primer guion, de 60 s, lo recortó). Guion de 9 frases (`script.txt`; no grabó «Al final te digo cómo quitártelo»: quitado); voz Danny, 39,9 s →
  `ajustar_voz.py` con pausas largas (38,8 s; **arreglado un fallo del recorte de silencios: cortaba el doble de lo pedido**). Vídeo de 39,75 s.
  **Piezas nuevas reutilizables**: `web/src/21_boy.js` = personaje anime (`animeBoy`: cabeza con barbilla `headPt`, ojos y boca dibujados en lienzo
  sobre la piel con `drawEye` —parpadeo, mirada, cejas de preocupación, texto reflejado en el iris—, pelo de mechones `lockGeo`, manos con dedos
  `handModel`/`handCurl`/`handAim`, brazo de dos huesos `armTo`, piernas cruzadas `poseCross`, cabeza translúcida `boyGhost`); `20_room.js` = cuarto,
  ciudad de siluetas con el LUNES saliendo como la luna y fachada de 10 ventanas (`buildFacade`, `roomLit`); `22_props.js` = bloc que se escribe
  solo (`drawNote`, `handText`), cerebro con alarma, pulso al pecho. Ambiente `ocaso` en `11_env.js` (cielo de 4 tonos; **los colores escritos a mano
  en el sombreador van en lineal**). Sombreado de dibujo con `toonM` (05_world). Un solo plano continuo (`31_camera.js`): puerta → ventana → cara →
  cuarto → pecho → ojos → sale por la ventana (cerebro) → fachada (8 de 10) → entra y cenital del cuaderno → puerta (bucle).
  **Lecciones**: (1) la cámara, siempre por el lado iluminado de la cara y con la cabeza girada hacia ella (`kCam`), si no solo se ve pelo;
  (2) al escribir, plano cenital con las manos entrando por abajo (por encima del hombro el brazo tapa la hoja); (3) con cámara casi vertical, quitar
  el temblor de cámara (gira la imagen); (4) lo que se dibuja cerca del borde de un objeto girado se corta en vertical: dejar margen;
  (5) si se cambia algo con las máquinas ya renderizando, mensaje con `priority: now` + `pkill -f capture.mjs; rm -rf out/frames` y regla en
  `fetch_compose.sh` para aceptar solo los trozos hechos con el commit nuevo (`git merge-base --is-ancestor`).
  (6) **control de continuidad antes de entregar** (lo hice tarde: la primera entrega llevaba dos fallos): medir la diferencia entre fotogramas
  seguidos y buscar picos (script en la sesión: reducir a 135 × 240 y marcar d > 2,6 × mediana vecina + 1,5). Destapó que la punta del boli
  **saltaba** de un renglón al siguiente en un fotograma (arreglo: `noteTipPx` + media de la posición en ±0,12 s, sin estado, y el boli se levanta)
  y que la cámara **volteaba 180°** al pasar por la vertical encima del cuaderno (arreglo: llegar por un lado, nunca por encima del punto que mira);
  (7) para saber si una máquina de ayuda mezcló fotogramas viejos: renderizar aquí una muestra (los tres restos de 3) y comparar (≈ 0,7–0,9 de
  diferencia media = iguales); (8) al mandar un trozo a una máquina que ya estaba renderizando, pedirle por escrito que mate por PID los
  `render_chunk.sh` y `capture.mjs` anteriores (un `pkill -f capture.mjs` no para el bucle del script, que relanza capturas).
  Datos (FUENTES.md): LinkedIn 2021, EE. UU., 78 % de millennials y generación Z (rótulo en pantalla); Baylor 2018, 9 minutos (57 estudiantes).
  Render: las seis máquinas «Lanzamiento · render 1–6» (Javi: «abre las máquinas que sean necesarias»), ramas `render-dt-1…18` (≈ 31 fotogramas/min
  cada una en esta escena). **Entregado el 19-11 (21:15; versión corregida a las 21:35, la buena)**: 39,75 s, 2.385 fotogramas, 1080 × 1920, 60 fps, −14,8 LUFS, 28 MB, con portada,
  miniatura y `DESCRIPCION.txt`. Sin música (regla del canal). Pendiente de permiso: borrar las ramas `render-dt-*` y `render-bk-*`.

- **«Le devolvieron la voz» (`projects/voz_cerebro/`, 20-11-2026) — implante cerebral que convierte en voz lo que intenta decir un hombre con ELA**
  (BrainGate2, UC Davis; NEJM 2024 y Nature 2025). Javi pidió ideas de descubrimientos «de especial impacto», eligió esta y pidió «lo más profesional
  posible, nada de animación, que se vea despacio cómo funciona cada cosa»; luego mandó **4 láminas** (`ref/ref_33…36.png`) + su MP3 con **su propio
  texto** (distinto del mío: `script.txt`) y «básate en ellas… fondo negro o blanco, muy sintético… añade flujo óptico». A mitad: «ya estás cambiando
  bastante las imágenes… hazlas como las que te he pasado» → **cada escena copia una lámina**: cerebro dorado con borde azul (lámina 1), cabeza de
  cristal con el cerebro dentro (microchip), cerebro rosa brillante con herramientas cromadas de aros cian (implantación), neuronas azules con núcleo
  de oro y sinapsis (lámina 1b), cerebro azul eléctrico con la onda EEG cruzándolo (señales), cara de partículas con la onda de colores saliendo de la
  boca (una voz propia). **Cerebro real**: superficies Conte69 del HCP (paquete BrainSpace, BSD-3; `web/assets/brain_*.bin`), cabeza = escaneo de
  Lee Perry-Smith (CC BY 3.0: **crédito obligatorio en la descripción**). «Flujo óptico» = polvo de luz con estelas (`03_flow.js`) + vuelo recto del
  cerebro azul a la cara atravesando un túnel de polvo (la escena de la voz está en VOX = (−60, 0, 0) girada 90°) + 60 fps con desenfoque de movimiento.
  **Lecciones**: (1) `hash(i*k)` con índices seguidos dibuja **columnas y rayas** en las nubes de puntos: usar `rng(seed)` (mulberry32, en 00_head.js);
  (2) `x % 1` de un negativo es negativo en JS (la onda EEG pintaba columnas de puntos): `((x % 1) + 1) % 1`; (3) `Math.max(-0.2, x)` en una nube
  la aplasta en un muro visible; (4) la normal de un vértice puede ser la de la pared de un surco: para colocar algo en la corteza, media de 15 mm y
  el punto más saliente (cresta del giro); (5) en un plano general vertical, comprobar con números que el objeto entero cabe (caja proyectada).
  Dos palabras dudosas del ASR que Javi debe confirmar: «siguen **intactos**» y «**precisión cercana** al 97 %». «Hola, sigo aquí» va marcada
  «frase de ejemplo». Render con las seis máquinas «Lanzamiento · render 1–6» (Javi lo aprobó en el diálogo), ramas `render-vc-1…10` + local.
  (6) **manchas negras en la cabeza de cristal**: la pasada de profundidad (MeshBasic) y el brillo (ShaderMaterial) calculaban la posición con
  cuentas distintas y, con el búfer de profundidad logarítmico, el redondeo dejaba parches sin brillo → en `HOLO_VS` usar `modelViewMatrix` como
  three.js y restar 3e-6 a `gl_FragDepth` (05_world.js); (7) si se borran `out/frames`, borrar también los `out/chunk_*.done` (si no, el
  recolector no vuelve a sacar ese trozo). **Entregado el 20-11 (13:40)**: 62,3 s, 3.737 fotogramas, 1080 × 1920, 60 fps, −14,7 LUFS, 52 MB,
  con portada y miniatura. Pendiente de permiso: borrar las ramas `render-vc-*`.

- **«Kiria World, día 3» (`projects/ciudad_seguidores_ep3/`, 20-11-2026) — gráficos nuevos, mucho más realistas (Javi: «mejores gráficos, que
  se vea la fachada y dentro por los cristales las personas, coches, césped, personas con boca y ojos; que enganche; no empieces desde arriba»)**.
  Rey: sigue @iannyanezz_; su ley: «una vez a la semana, el mejor seguidor» (concretado en el guion: el comentario con más «me gusta» de la
  semana → se construye lo que pida + estatua de oro). Tiendas pedidas: sushi de @lydiaa.rc, pastelería de @salvadormatthias34, veterinario de
  @zamii.luu. Voz de Javi 47,4 s (no grabó «libre» en «ni una mesa»). Un solo plano: sello de oro sobre la «LEY Nº 1» (gancho) → cara del rey →
  la ley de cerca → el rey señala («cómo ser tú») → sale volando por la puerta → sushi lleno y cartel COMPLETO → pastelería y la cola hasta la
  esquina → el perro que salta de la camilla → pedestal vacío con foco → tarjeta del comentario → estatua de oro con «TU NOMBRE» → vuelta al
  pergamino (bucle). **Piezas nuevas reutilizables**: `21_folk.js` = personas articuladas con **cara en el sombreador** (ojos con iris, brillo y
  parpadeo, cejas, mejillas, boca que habla/sonríe; `faceMat`, `person`, `poseSit/Walk/Eat/Wave/Work`, `lookAtP`, `reachTo` = brazo con
  cinemática inversa); `22_cars.js` (carrocería tejida con lunas, faros, ruedas); `20_town.js` (texturas por código: ladrillo, baldosa, mármol,
  madera, asfalto, césped con 70.000 briznas, árboles, farolas, bancos, pedestal); `23_shops.js` (fachada + interior visto por el escaparate);
  `24_hall.js` (salón del trono). **Lecciones**: (1) `Object3D.add()` devuelve el PADRE: `g.add(x).position.set(…)` movía edificios enteros →
  helper `ad(p, c)`; (2) con `cam.far` bajo, la cúpula del cielo tiene que ser más pequeña que `far` (si no, cielo negro); (3) el sol de lado y
  la luz de relleno baja dan las sombras que hacen «real» la escena; (4) giros de cámara de 90° en 0,2 s y pasadas a 2 m de una fachada se ven
  como saltos: girar con claves cada 45° y separarse de la fachada; (5) al cambiar claves de cámara, el interpolador monótono cambia también los
  tramos vecinos: comparar `camAt` antes/después para saber qué fotogramas rehacer; (6) esta escena (≈ 5.000 mallas) va a ≈ 7–19 fotogramas/min
  por máquina: el render tarda mucho más que el de escenas sencillas (la próxima vez, juntar geometría estática); (7) la revisión de saltos
  pilló dos fallos tras montar: una pareja del sushi a 0,4 m del objetivo (su pelo llenaba el plano) y un giro de 180° del veterinario a la
  plaza que pasaba mirando al suelo (el punto al que mira cruzaba por debajo de la cámara). Ahora hay `web/check_people.mjs` (avisa si alguien
  queda a < 1,2 m dentro del encuadre, contando su tamaño): pasarlo SIEMPRE antes de renderizar; y un giro grande junto a una fachada o una
  fila de gente se hace subiendo primero (mirando hacia abajo por el cristal) y girando por el lado abierto, con claves cada ~45°.
  (8) Las etiquetas de nombre pueden tapar lo importante del plano (el cartel COMPLETO): `keepclear.json` = zonas protegidas por fotograma
  (la proyección del cartel), que `compose_ciudad.py` trata como ocupadas, así que el nombre se sube por encima. (9) El texto de los
  carteles pintados en lienzo tiene que caber: «COMPLETO» en 900 64px no cabe en 256 px y se lee «OMPLET» (medir con measureText y
  reducir la letra). **Entregado el 20-11-2026 a las 17:15**: `out/ciudad_seguidores_ep3.mp4` (48,3 s, 2.899 fotogramas, 1080×1920,
  60 fps, −14,5 LUFS, 40 MB) + `out/portada.jpg` + `out/miniatura.jpg` + DESCRIPCION.txt.
- **«Kiria World, día 4» (`projects/ciudad_seguidores_ep4/`, 21-11-2026) — DE NOCHE.** Javi: «la estatua será una estatua de kiria impuesta por
  el actual rey que vuelve a ser el rey; marcos13_08 quiere un cuartel militar, Iz.her_019 una ferretería con servicio de electricista, jossl53g un
  hotel con piscina arriba y un bar de copas; el día de hoy será de noche; mantenemos los gráficos, la cámara más lenta entre las personas para
  que se aprecien los nombres, y un 5 % más de personas; tenemos 6438 seguidores». (Lo llamó «día 3»; se tituló **día 4** y se le avisó.)
  Gancho: «Esta estatua de oro la ha pedido el rey… y no es para él.» + «Al final te digo de quién es.» → al final «Es Kiria, la que da nombre a
  la ciudad. Por orden del rey.»; cierre «Mándaselo a quien se haría una estatua a sí mismo». Voz de Javi 54,4 s (vídeo 55,3 s, 3.320 fotogramas).
  **Piezas nuevas**: `25_night.js` (la noche: luna y estrellas; **luces baratas** solo difusas en el sombreador de TODOS los materiales: las 16
  fuentes más cercanas a lo que mira la cámara, con fundido, en vez de cien PointLight; zonas de luz con `powerAt` para el apagón; ventanas
  encendidas `lightWindows`; farolas con halo `nightLamp`); `26_barracks.js` (cuartel: muro, portón «CUARTEL», garita morada y dorada, patio con
  focos, mástil, camión; gorra militar, medallas, casco con linterna, chaleco, pajarita para la gente); `27_hardware.js` (ferretería con
  `shopFrame` girado, furgoneta con luz naranja, armario de la luz con chispas); `28_hotel.js` (hotel de 8 plantas que se enciende planta a
  planta, piscina con cáusticas por sombreador, bar con neón «COPAS» y guirnaldas); `29_kiria.js` (estatua de Kiria de oro con reflejos
  propios `envMapFixed`; **tela que cuelga de los puntos altos de la figura** y cae al tirar; drones en **rejilla regular** que forman
  «6.438» y una lupa). 80 personas (el día 3 tenía 67). Los nombres no salen a través de paredes (cajas `OCC` en `40_hudplan.js`).
  **Lecciones**: (1) una constante con el mismo nombre que otra del motor (`HW`) rompe toda la página sin aviso en la consola de la sonda:
  la sonda debe escuchar `pageerror`; (2) el cristal no debe recibir las luces difusas (salía una pared rosa); (3) objeto que se mueve lejos de
  donde nace (la tela) → `frustumCulled = false` o desaparece; (4) puntos al azar para formar cifras dejan grumos: rejilla regular;
  (5) giros con gente o fachadas a menos de 1 m: subir primero y girar por el lado abierto; pasar `web/check_people.mjs` antes del render.
  (6) la cámara cruzó una hoja de la reja del portón y salió un fotograma negro (el escaneo de personas no mira objetos): se quitó la hoja
  cuando ya no se ve y se rehicieron 43 fotogramas. Render: 6 máquinas + esta, ≈ 40 min (esta va a ≈ 14 fotogramas/min con 4 procesos:
  darle a ella el trozo más corto). **Entregado el 21-11-2026 a las 16:12**: `out/ciudad_seguidores_ep4.mp4` (55,3 s, 3.319 fotogramas,
  1080×1920, 60 fps, −14,7 LUFS, 49 MB) + portada («LA PIDIÓ EL REY… y no es para él») + miniatura + DESCRIPCION.txt.
 Nombres en local con
  `web/labels.mjs` + `compose_ciudad.py` (los cuatro de la voz y el rey en dorado; el resto, sorteo fijo de la lista del 17-11; se apilan sin pisarse).
- **«Kiria World, día 5» (`projects/ciudad_seguidores_ep5/`, 23-11-2026) — AL ATARDECER.** Javi pasó 3 capturas de comentarios del día 4 y
  «Vamos a hacer el video de hoy». Regla de la serie: el comentario con más «me gusta» es el nuevo rey → **@yugo_gb (18 ❤, corazón del autor)**:
  no quiere corona convencional sino «una máscara de acero noble» que refleje el cielo (la parte religiosa de su comentario NO se usa). Se
  construye: club genérico (@ammmm_mal pidió el de un videojuego: no se copia), cine y restaurante chino (@god_nika0206), club de fútbol con el 7
  (@luquita.berna), soldado del rey (@victorelcrepeer_mc; @marcos13_08 le respondió «Adelante»), y con su nombre y oficio @rojas.esthe
  (electricista) y @danielxd22114 (mecánico). Gancho: «El nuevo rey de Kiria World ha dicho que no a la corona.» + «Al final te enseño lo que se
  pone en su lugar.»; cierre «Mándaselo a quien nunca se quitaría la corona». Voz de Javi 50,8 s (vídeo 51,8 s, 3.105 fotogramas).
  **Piezas nuevas** (`32_day5.js`): la corona que **rueda** por el mármol (cae del cojín, rebota, rueda y se acuesta girando como una moneda;
  `crownState(u)` y bucle: al final vuelve al cojín fuera de cámara y cae otra vez); **máscara de acero** como placa de cara (frente a barbilla,
  ojos almendrados oscuros, nariz y cejas en relieve, filo dorado, reflejos fijos del cielo del atardecer `envMapFixed`); fragua con chispas por
  golpe; fachadas con planta baja abierta (`frontShell(..., hollow)`), neón (`neonSign`), cordón dorado, marquesina con bombillas; campo de fútbol
  con red que se hincha, dorsales (`shirtNumber`), bocadillo de texto; cielo **«atardecer» con nubes** (fbm en el sombreador del cielo, también
  en los reflejos) y salón «salonT»; balcón real en el tejado del ayuntamiento; puerta sur del cuartel. 125 personas.
  **Lecciones**: (1) la pregunta de las máquinas (AskUserQuestion) se cerró 4 veces por reinicios de la sesión: si pasa, preguntar en el chat
  («contesta sí o no») y Javi contestó «si»; (2) una función con el mismo nombre que otra del motor (`hammer`) la sustituye EN SILENCIO
  (renombrar: `smithHammer`); (3) `burst()` de chispas usa coordenadas del padre de los puntos, no del mundo; (4) máscara como esfera cromada =
  parece una bola: hacerla con forma de cara y dejar ver el pelo; (5) en vertical, un rótulo de más de ~3,5 m no cabe entero: tablero corto;
  (6) para enseñar un dorsal, que el jugador se dé la vuelta y se aleje de la cámara; (7) salir de un edificio girando 180°: salir de espaldas
  y girar ya fuera (si no, una columna llena el plano); (8) recorrido de cámara por la calle: rodear las manzanas, no atravesarlas.
  (9) una máquina de ayuda puede quedarse con el código viejo aunque diga el commit nuevo: mandar `git checkout -q -f -B …` + `git log -1` y
  comparar 1 fotograma de cada trozo con uno hecho aquí (diferencia media ≈ 0,3 si es igual); (10) el PRIMER fotograma de cada proceso salía más
  claro (sin sombras): `capture.mjs` pinta ahora uno de calentamiento y lo tira; (11) ANTES del render, comprobar con `labelsAt` que cada nombre
  de la voz y de oficio sale (el mecánico quedaba tapado por el muro); (12) los nombres no deben tapar carteles clave (zonas `k` en `labelsAt`).
  Render: 6 máquinas + esta (que se reinició 3 veces); 3 rondas de arreglos (≈ 20 min cada una). **Entregado el 23-11-2026 a las 23:15**:
  `out/ciudad_seguidores_ep5.mp4` (51,75 s, 3.105 fotogramas, 1080×1920, 60 fps, −14,9 LUFS, 45 MB) + portada («DIJO NO A LA CORONA… y eligió
  esto») + miniatura + DESCRIPCION.txt.

- **«29N, capítulo 0: los cuatro en sus atriles» (`projects/elecciones_29n_ep1/`, 24-11-2026) — SERIE DE LAS ELECCIONES.** Javi pidió una serie
  explicativa y neutral sobre las generales del 29-11-2026, un vídeo por partido; el primero, los cuatro juntos en sus atriles (PP, PSOE, Vox y
  Frente Amplio) con intriga para el siguiente. Orden de la serie = escaños del Congreso saliente: cap. 1 PP, 2 PSOE, 3 Vox, 4 Frente Amplio; cada
  capítulo acaba con una intriga equivalente del siguiente. Gancho: «El domingo no eliges presidente.» + «Eliges 350 diputados… y ellos lo
  eligen»; intriga: «uno de los cuatro lleva cero IRPF en tu primer año de trabajo (18–35 años): ¿quién… y con qué letra pequeña? Mañana,
  capítulo uno» (es el PP: 100/75/50/25 % los cuatro primeros años; va en el cap. 1); cierre «Mándaselo a quien aún no sabe a quién votar».
  145 palabras; voz de Javi 54,0 s (vídeo 55,0 s, 3.300 fotogramas).
  **Javi rechazó los muñecos (24-11): «he dicho lo más realista posible… hazlos realistas».** Solución: los candidatos son sus **FOTOS REALES**
  (Wikimedia Commons con licencia libre: PP CC0, Moncloa con atribución, Vox CC0, Ajuntament de Barcelona CC BY 4.0; tabla en `FUENTES.md`)
  en una pantalla vertical con relieve detrás de cada atril. **No se generan caras ni vídeo con IA ni se les anima o hace hablar** (sería un
  deepfake en plena campaña). `retratos.py` las iguala (misma distancia entre ojos y misma altura) sobre el color de su partido; el fondo se quita
  con `@imgly/background-removal-node` (npm; trae el modelo dentro, funciona sin red: `npm i @imgly/background-removal-node@1.4.5
  --onnxruntime-node-install-cuda=skip`). Ojo: la foto libre y neutra más reciente de Colau es de 2022 (ahora lleva el pelo canoso).
  **Neutralidad (se mantiene en toda la serie)**: mismos segundos, misma distancia de cámara y mismo sitio y tamaño de rótulos para los cuatro;
  apellido y siglas en el color de cada partido y las medidas en los mismos dos colores; medidas con las palabras de su programa; sin sondeos
  (LOREG 69.7: prohibidos del 24 al 28-11) ni «quién va ganando»; se dice «hay más partidos»; aviso en pantalla «Plató virtual · fotos reales
  de archivo» y créditos de las fotos en la descripción. La serie debe acabar el viernes 27 (el 28 es jornada de reflexión).
  **Composición con los subtítulos arriba** (y=305): de arriba abajo, subtítulo → cara → medidas como objetos sobre el atril (objeto a la
  izquierda, rótulo a la derecha) → apellido → siglas (lo de más abajo lo tapa Instagram). Plantilla para los capítulos siguientes.
  **Lecciones**: (1) Wikimedia desde aquí: la API da 429; funcionan las páginas HTML de categorías y de cada fichero (autor y licencia) y los
  ORIGINALES que están en caché (los que usa Wikipedia); las miniaturas salen de `thumb.wikimedia.org`, que el entorno no permite, y los originales
  poco vistos dan 429. No intentar saltarse esos límites por otras vías; (2) los avisos de permiso (cambiar el entorno, preguntas) se cierran solos
  si la sesión se reinicia o Javi escribe: no depender de ellos; (3) SwiftShader ya usa los 4 núcleos: 4 procesos de render NO van más rápido
  que 2 (≈ 4 s por fotograma a tamaño real); (4) `window.dbgEval` puede sustituir funciones de la escena para una portada (p. ej. dejar la pantalla
  del fondo sin texto).
  **Entregado el 24-11-2026 (≈ 21:40)**: 55,0 s, 3.299 fotogramas a 60 fps, −14,9 LUFS, 28,7 MB + portada, miniatura 4:5 y `DESCRIPCION.txt`.
  Javi aprobó las 6 máquinas de apoyo («Abre máquinas para hacerlo»): cada una hace ≈ 1,3 s por fotograma (500 fotogramas en unos 12 minutos).
  **Más lecciones del render**: (5) los haces de foco (`lightCone`) dejaban algún píxel defectuoso que el brillo (bloom) convertía en un **disco
  blanco de un solo fotograma**: quitados. Detector: contar por fotograma los píxeles > 238 y buscar picos aislados (mayor que sus dos vecinos);
  (6) cruzar con la cámara una pared transparente (la urna) da un salto de brillo de un fotograma: la pared se desvanece con la distancia a la
  cámara; (7) **render 2,2 veces más rápido**: lo que solo emite luz (pantallas, frentes de atril) va con `MeshBasicMaterial` (sin reflejos ni
  luces) y el desenfoque de fondo solo donde se nota (era el 40 % del tiempo); (8) las máquinas de ayuda suben **JPG sueltos** (`ALL=1
  render_chunk.sh A B X` → `chunks/all_A_B/`, recoge `fetch_odd.sh`): salen idénticos píxel a píxel a los de aquí, sin recodificar; (9) NO subir
  commits nuevos a la rama después de decir a las máquinas «tiene que salir el commit X»: una se paró a preguntar. Decir «X o posterior» o no
  tocar la rama hasta que acaben; (10) `git archive` con ruta relativa falla desde una subcarpeta: usar `git -C <raíz>`; (11) antes del render
  final, medir con `window.renderAt` qué cuesta cada cosa (DOF, sombras, reflejos, MSAA): diez minutos de medida ahorraron horas.
  **Pendiente de la serie**: capítulos 1 (PP), 2 (PSOE), 3 (Vox) y 4 (Frente Amplio) con la misma plantilla (pantalla con la foto, medidas sobre
  el atril) y antes del viernes 27 a medianoche.
- **«29N: el PSOE» (`projects/elecciones_29n_psoe/`, 25-11-2026) — capítulo de un partido (plantilla para PP, Vox y Frente Amplio).** Javi:
  «vamos a hacer el vídeo del siguiente partido político, PSOE». **Estado (25-11, tarde): guion enviado, escena, subtítulos, efectos, portada y
  descripción hechos con tiempos PROVISIONALES (`provisional_tiempos.py`); falta la voz de Javi** (al llegar: copiarla a `assets/voz_original.mp3`,
  `asr_parakeet.py`, `ajustar_voz.py`, `env_voz.py`, `web/build.sh`, render y `compose_psoe.py`; `portada.py --render`).
  **Plantilla del capítulo de un partido** (10 frases, ≈ 156 palabras, ≈ 58 s): (1-2) gancho con una promesa del partido y un número comprobable
  (aquí: blindar las pensiones en la Constitución pide 210 diputados; el récord de un partido son 202) como objeto gigante delante del hemiciclo de
  la pantalla grande (candado de combinación: las cifras giran, se paran en 2-1-0, pasan a 2-0-2 y el arco no cierra); (3) «su programa trae N.
  Cuatro que te tocan»: la cámara baja a la pantalla del partido; (4-7) cuatro temas (pestaña ámbar «1 · VIVIENDA»… encima del rótulo), cada medida
  como objeto sobre el atril y rótulo que aparece cuando la voz lo dice; (8) «¿y con qué dinero?»; (9) intriga del siguiente partido sobre SU atril
  (mismo plano base); (10) «mándaselo a…» y vuelta al objeto del gancho (bucle).
  **Reglas nuevas de la plantilla**: los objetos de las medidas van en dorado y cian (los dos colores de la serie), NO en el color del partido
  (rojo sobre la pantalla roja no se veía): el color del partido solo va en su nombre, sus siglas y el borde de los rótulos. El metal dorado
  (`M.gold`) refleja el plató oscuro y sale marrón: monedas con material «encendido» (emissive). Con ≈ 38 s seguidos delante de la misma pantalla,
  la cámara tiene que moverse: `mid(n, th, k, dy)` rodea el atril ±0,2 rad alrededor de los rótulos, se acerca poco (los rótulos y objetos ocupan
  casi todo el ancho: más cerca se cortan) y sube mirando hacia abajo; un lado distinto en cada medida.
  **Orden de la serie (sin decidir)**: el capítulo 0 promete «mañana, capítulo uno» el cero IRPF, que es del PP, y Javi pidió el PSOE como
  «siguiente». El guion va escrito para publicarse DESPUÉS del PP (termina «en el próximo capítulo, Vox»). Si se publica antes que el PP, cambian dos
  frases: al principio, «El cero IRPF es del PP: lo verás en su capítulo.» (o se deja la intriga abierta) y al final «En el próximo capítulo, el PP:
  cero IRPF en tu primer año de trabajo… y su letra pequeña.» (y la escena: `CH.next = 'pp'` y la tabla del atril siguiente).
  **Datos por comprobar antes de publicar** (una sola fuente; las webs de los medios no se abren desde aquí): SMI por ley ≥ 60 % del salario medio,
  y que la paga por crianza no trae cuantía (esto último, confirmado el 25-11 por varios medios: compromiso 192). Portada: «PARA BLINDAR LAS PENSIONES
  HACEN FALTA 210» con el candado encima de la pantalla de Sánchez.
  **Render**: el suelo y la tarima del plató con `MeshBasicMaterial` (el barniz `MeshPhysicalMaterial` costaba el 25 % de cada fotograma y se veía igual
  con el gris 0x2f2e2e): ≈ 1,7–2,2 s por fotograma aquí (4 s con desenfoque, solo en el candado de cerca). Pasada de prueba completa a 1/4 de tamaño
  y 30 fps (`PR=0.25 … --range 0 N w 4`, 14 min): sin saltos fuera de los cambios de objeto. `page.screenshot` no es el cuello de botella: es el pintado.
  **Guiones adelantados el 25-11 (con `FUENTES.md` y versión para ElevenLabs), a falta de la voz**: Vox (`projects/elecciones_29n_vox/`: IRPF según los
  hijos, «no lo dice»; termina con la intriga del Frente Amplio: herencias de más de 10 millones) y PP (`projects/elecciones_29n_pp/`: resuelve el cero
  IRPF del capítulo 0; termina con la intriga del PSOE) y Frente Amplio (`projects/elecciones_29n_fa/`: herencias de más de 10 millones al 100 %; es el
  último y cierra la serie: «Ya has visto los cuatro programas. El domingo decides tú»). Los cuatro guiones se le dieron a Javi el 25-11 por la tarde.
  El de Vox se recortó (pasaba del minuto: los guiones se miden en SÍLABAS, ≈ 5,3 por segundo con pausas; 295 sílabas ≈ 56 s; la versión larga está en
  `script_largo.txt`).
  **Voz del PSOE recibida el 25-11 (15:32 UTC)**: 60,2 s → 55,6 s sin pausas largas; vídeo de 56,6 s (3.394 fotogramas). Javi no contestó a lo de las
  máquinas de apoyo: render solo aquí (≈ 0,67 fotogramas por segundo con 2 procesos; ≈ 1 h 25 min).
  **ENTREGADO a Javi el 25-11-2026 a las 17:35 UTC (18:35 en España)**: `out/elecciones_29n_psoe.mp4` (56,57 s, 3.394 fotogramas, 1080×1920, 60 fps,
  −15,0 LUFS, 30,9 MB) + portada + miniatura 4:5 + `DESCRIPCION.txt`. Controles: continuidad (solo picos en los cambios de objeto), sin destellos, voz y
  efectos en su sitio, fotogramas sacados del archivo final. **Lección del bucle**: el vaivén del objeto del gancho (`sin(t·1,3)`) no valía lo mismo en el
  último fotograma que en el primero y el candado saltaba ≈ 26 px al repetirse el vídeo (diferencia último↔primero 17,7 frente a 4,6 entre fotogramas
  seguidos). Arreglo: al final el vaivén se cuenta desde END (`ts = t > 30 ? t − END : t`; el objeto no se ve en medio) y solo hubo que repetir los últimos
  194 fotogramas (a otra carpeta y copiados encima; los que no cambian salen idénticos bit a bit). Ya está puesto en Vox y PP; el control del bucle
  (comparar el último fotograma con el primero) se hace SIEMPRE antes de montar. Ojo: `pgrep -f patrón` dentro de un `until` se encuentra a sí mismo y
  la espera no acaba nunca: esperar por número de ficheros o por un fichero testigo.
- **«29N: Vox» (`projects/elecciones_29n_vox/`, 25-11-2026). Javi: «ahora el de vox» (18:03 UTC) y su MP3 a las 19:31 UTC (el guion recortado; 59,2 s →
  56,1 s sin pausas largas). ENTREGADO el 25-11-2026 a las 21:00 UTC (22:00 en España)**: `out/elecciones_29n_vox.mp4` (57,0 s, 3.420 fotogramas,
  1080×1920, 60 fps, −15,2 LUFS, 30,9 MB) + portada («BAJAR EL IRPF SEGÚN LOS HIJOS: ¿CUÁNTO?») + miniatura 4:5 + `DESCRIPCION.txt`. Render solo aquí
  (1 h 19 min: Javi no dio permiso para las máquinas de apoyo). Controles: bucle 9,6 frente a 7,5 entre fotogramas seguidos (las hojas pasan deprisa),
  continuidad solo en los cambios de objeto, sin destellos. El reconocedor no oyó un «las» y entendió «gas» por «gasto»: el subtítulo lleva el guion.
  Lo que sigue es cómo está hecha la escena. Gancho: el libro gigante del programa pasando hojas solo encima de la pantalla de Abascal (`bigBook`, `bookAt`: seis hojas con bisagra en el lomo,
  tramos `flipSpans`; el último tramo empieza en END − 0,6 para que el bucle case con el principio, que empieza en −0,6); la página de la derecha es la tabla
  «IRPF más bajo según los hijos» con «−? %»; la pantalla grande cuenta «PÁGINA n DE 66» y da «66 PÁGINAS · NO LO DICE»; dos tarjetas «15 %» y «25 %» dan
  vueltas alrededor del libro y acaban pegadas en «OTRO DOCUMENTO · 2025». Objetos: casa con etiqueta de IVA 10 % → 0 %, papeles con señal de prohibido y
  avión, podio «1.º» con casa, cubo y moneda, tarjeta sanitaria y rótulo de urgencias, tijeras que cortan la barra del gasto («?»), y en el atril del Frente
  Amplio, lingotes con la raya del tope «10 M €». **Ojo**: `nightUpdate` pisa cada fotograma el `emissiveIntensity` de los materiales registrados con
  `nightMat`: lo que tenga que parpadear va con un material SIN registrar. La portada compone a tamaño real (no usar PR < 1 con `portada.py --render`).
- **«29N: el debate a cuatro» (`projects/elecciones_29n_debate/`, viernes 27-11-2026).** Javi (≈ 17:10 en España): «vamos a explicar qué fue lo que
  pasó ayer en el debate, los aspectos más importantes, y si quieres puedes comentar algunos de los ataques más destacados que tuvieron los 4».
  **Hay que publicarlo el mismo viernes antes de medianoche** (fin de campaña; el sábado es jornada de reflexión). Guion de 129 palabras (≈ 50 s): gancho
  con un dato raro y comprobable (los tiempos los controlaron oficiales de mesa de la Federación Madrileña de Baloncesto), audiencia (10,2 millones de
  media) y bloques, **un ataque de cada candidato** (literal solo cuando todos los medios coinciden; si no, estilo indirecto; el «calladita», con las dos
  lecturas), un dato de la dinámica (Sánchez y Colau se tutearon; Feijóo y Abascal apenas se hablaron) y cierre sin «quién ganó» (LOREG 69.7 prohíbe
  publicar sondeos, también los de «quién ganó el debate»). Escena: el plató de los cuatro atriles con un **marcador de pabellón** colgado encima (reloj
  del bloque, audiencia, bloques, la frase de cada ataque, «¿quién ganó?»), un **reloj de posesión** encima de cada pantalla (corre el del que habla) y
  **haces de luz** de la pantalla del que ataca a la del atacado (TubeGeometry con `setDrawRange` para que crezca; punta de cono). Lección: las cajas de
  las pantallas hay que calcularlas después de `updateMatrixWorld(true)` (si no, salen todas en el centro) y `g.add(x).position…` mueve el PADRE (usar
  `ad(g, x)`): el marcador se fue de sitio por eso.
  **Versión larga** (Javi: «puede durar más»): DOS ataques de cada candidato y el arranque (la petición de Colau de condenar los 49 asesinatos machistas;
  Sánchez y Feijóo se sumaron, Abascal no), 235 palabras. La versión corta quedó en `script_corto.txt`. Voz recibida a las 17:22 UTC (83,05 s).
  **ENTREGADO el 27-11-2026 a las 19:00 UTC (20:00 en España)**: `out/elecciones_29n_debate.mp4` (84,0 s, 5.040 fotogramas, 1080×1920, 60 fps,
  −15,1 LUFS, 38,9 MB) + portada («EL DEBATE EN 8 ATAQUES, DOS DE CADA UNO»; la primera que se envió aún decía «4 ATAQUES, UNO DE CADA UNO», de la
  versión corta, y se corrigió y reenvió enseguida) + miniatura + `DESCRIPCION.txt`. Javi aprobó las máquinas («Abre máquinas»): aquí 0–3.000 y las seis
  máquinas 3.000–5.040 en tramos de 340 (ramas `render-e6-1…6`): cada una tardó ≈ 5 minutos con la escena ligera del debate (≈ 1 fotograma por segundo
  aquí con 2 procesos). Un fotograma de cada máquina repetido aquí: idéntico (diferencia media 0,000). Lección: entre el arranque del render local y el
  envío de los mensajes pasaron ≈ 35 minutos sin que se hiciera nada: enviar los mensajes a las máquinas lo PRIMERO, en cuanto Javi dé permiso.
- **LECCIÓN GRANDE (Javi, 28-11-2026, tras ver la vista previa del dominó): «No me gusta nada esas cosas porque son muy frías, la gente se sale al momento;
  mándame ideas, cosas con cambios constantes de planos, movimiento de cámara, etc.».** Las metáforas abstractas (maniquíes sin cara, fichas, sombras, fondos
  negros) son FRÍAS y no retienen. Lo que quiere: historias con PERSONAS de verdad (caras, gestos, lugares reconocibles), calidez y emoción, y montaje de
  tráiler: **cambios de plano constantes (un plano cada ≈ 1 s) y la cámara moviéndose en cada plano**. Antes de construir nada, mandarle IDEAS y que elija.
- **«Intento 200» (`projects/intento_200/`, 28-11-2026): la idea número 2 de cinco que eligió Javi. NO LE GUSTÓ la vista previa: «Se ve muy mal, la cámara no apunta bien etc etc»; render final parado. Pidió a cambio un «¿Y si…?» «muy muy extraño pero que tenga que pensar mucho».** Lección: la animación de personajes de cuerpo entero (caídas, saltos) con nuestro motor no llega a su nivel y los encuadres que siguen a algo que se mueve deprisa fallan; volver a lo que funciona (escenario único con la imagen imposible, objetos que se transforman). Un chaval intenta un kickflip escaleras abajo
  en una plaza española; se cae una y otra vez (contador «INTENTO N» arriba) mientras pasan la tarde dorada, la noche, la lluvia y el amanecer; los
  amigos se aburren y se van; vuelven con un café y ven el 199 (casi); el 200 a cámara lenta con la cámara dando la vuelta entera, el número se pone
  dorado, gritan y se abrazan; frase final «EL INTENTO 200 / SOLO LO VE QUIEN HACE / LOS 199 ANTERIORES.». 26,3 s, 26 planos, sin voz, color cálido
  (se puede pasar a blanco y negro al montar sin repetir el render: `window.BW`, uniform `bw` del acabado). Le mandé tres fotogramas de estilo
  (`out/estilo/`) y luego la vista previa. Piezas nuevas: `30_plaza.js` (escalera de 8, bordillos inclinados, barandilla, plátanos de otoño hechos con
  «tarjetas» de hojas con transparencia y normales que salen del centro de la copa, hojas caídas, bloques de pisos con balcones, persianas, aire
  acondicionado y farmacia; `groundY` da la altura del suelo), `31_board.js` (monopatín de verdad), `21_folk.js` (sudadera con capucha, gorro de lana,
  gorra del revés, vaqueros anchos, zapatillas de patinar con perfil extruido), `35_anim.js` (`legTo`: pierna con cinemática inversa y pie con la
  orientación pedida), `37_skate.js` (kickflip con parábola real, empujar, siete caídas por claves de pelvis/columna/pecho + postura, `groundFix` para
  que nada atraviese el suelo), `38_shots.js` (los planos: cada uno con su `act`, su `cam`, su luz, lluvia y `tau`), `39_weather.js` (lluvia, salpicaduras,
  suelo mojado y estelas de las farolas). Lecciones: (1) la cámara que depende de la pose (cara, mano) necesita posar la escena ANTES de calcularla
  (`camAt` llama al `act` del plano); (2) el desenfoque de movimiento es solo de cámara: en los planos que siguen al chaval hay que bajarlo (`mb`), si no
  él sale borroso; (3) las farolas baratas con intensidad 46 queman la noche: 8 va bien; (4) **la clave de ElevenLabs del entorno sigue en el
  encabezado «Elevenlabs» y la API pide «xi-api-key» → 401**: los efectos del monopatín, la lluvia y la ciudad se sintetizaron en `compose_intento.py`.
- **«Tu móvil empieza a hacer la foto antes de que pulses el botón» (`projects/camara_movil/`, 3-12-2026): primer vídeo de la línea «era tecnológica»
  (automoción, informática y mentalidad).** Javi: «estos vídeos no están siendo nada realistas»; mirar cómo lo hacen @alyxianews y @speedy_devv (no lo que
  funcionó antes: otro nicho) y «hazlo realista» como el chat de Bomberados (su kit de realismo). Eligió «la cámara del móvil». Guion de 10 frases (≈ 48,7 s)
  con fuentes en `FUENTES.md` (Deep Fusion de Apple, HDR+ y Visión nocturna de Google, sensor de 71,5 mm² según DPReview; CÁLCULO 864 / 71,5 ≈ 12). Voz de
  Javi (ElevenLabs, Danny v4). Escena con `bomberados/plantillas/realismo` (HDRI con el sol recortado y pasado a luz con sombras, materiales de Poly Haven,
  sin desenfoque ni brillos, tono neutro): calle al atardecer, móvil genérico en un trípode de mesa y las fotos que salen de él, renderizadas de verdad desde
  la lente en su instante (las cortas oscuras y con grano, la larga = media de 10 instantes); el sensor, en un estudio negro (`web/sensor.js`, de un
  subagente: el módulo se desmonta, corte por coincidencia del chip a la uña de un pulgar, 12 sensores de móvil sobre uno de 36 × 24 mm). Revisión de Javi a
  los primeros fotogramas: «quítale el pelo de la cara… parece de miedo… céntrate en lo importante, la cámara, el teléfono… literalmente real, perfecto y
  profesional» → nadie de cerca (solo una persona que cruza lejos) y en la calle solo farolas. Vista previa a las 11:47 UTC; Javi: «Vamos». Render final aquí
  (≈ 17 fotogramas/min a 60 fps y PR 1: ≈ 2 h 50 min, más ≈ 1 h para rehacer los saltos de la lección 7). **Entregado el 3-12 a las 15:08 UTC**
  (`out/camara_movil.mp4`: 48,65 s, 1080 × 1920 a 60 fps, −15,4 LUFS, pico −2,0 dBTP; portada y miniatura con `portada.py`; texto en `DESCRIPCION.txt`). Lecciones: (1) **móvil de verdad** (`web/movil.js`): marco con canto (`placa`, ExtrudeGeometry con
  bisel), cristales metidos en el marco, bandas de antena a ras, isla de cristal con lentes (anillo de acero con perfil girado, aro negro, fondo del tubo con
  escalones, casquete con iridiscencia, tapa de zafiro aditiva), flash con anillos de Fresnel; la isla va arriba a la izquierda vista por detrás; un color
  claro (crema) al sol queda plano → titanio azul oscuro; (2) **`lineTo` + `absarc` deja puntos a 1e-18 que three.js no junta y el bisel de ExtrudeGeometry
  sale en cuña en las rectas** (un escalón en el canto de la isla en los primeros planos) → `rrShape` con las esquinas a mano y sin puntos casi repetidos;
  (3) borde de un rectángulo redondeado en un shader: `length(max(e, 0)) + min(max(e.x, e.y), 0) − r` (solo con el `max`, dentro valía −r y se pintaba toda
  la foto de amarillo); (4) **la clave de ElevenLabs sigue sin llegar a `xi-api-key`** (con una falsa: «Invalid API key»; sin ella: «needs_authorization»):
  efectos solo de la biblioteca; no hay obturador → `gafas/clic`; (5) la sombra del sol del kit (26 m en 4.096 px) son 6 mm por píxel: no dibuja detalles del
  móvil, solo el móvil entero sobre la mesa; (6) Javi, 3-12: «el de la lotería ya está hecho» → se paró su render final (abajo); (7) **`saltos.py`
  sobre el render final encontró 4 saltos que la vista previa (30 fps, pequeña) no dejaba ver**: la cola de fotos saltaba en cada foto nueva (la «edad»
  contaba entera → contar a medias la que está saliendo), el acercamiento del segundo 35 miraba al punto de golpe (`cam.lookAt` → girar con `slerp` mientras
  se acerca) y dos cambios de grupo de tarjetas eran de golpe (→ la larga crece desde su hueco y las otras se desvanecen; al apilar, las dos grandes se
  juntan y las otras siete vuelven a salir del móvil). **Para rehacer solo lo que cambia: comparar fotograma a fotograma el estado de `historiaAt` del código
  viejo (`git show HEAD:…` a un `.mjs`) y del nuevo con node** → 589 fotogramas exactos; se rehicieron en `out/redo` mientras se acababa el resto. Ojo: los
  `timeout` de `render_final.sh` van en su propio grupo de procesos (matar el grupo del script no los para: matar `-pgid` de cada `timeout`).
- **«El ABS» (`projects/abs/`, 3/4-12-2026): segundo vídeo de la línea «era tecnológica»** (Javi lo eligió: «El ABS (Recomendado)»). Gancho «Frenas de
  golpe, el pedal vibra… y es tu coche soltando el freno. Hasta 15 veces por segundo.» + «¿Y qué tienes que hacer tú cuando vibra? Al final te lo digo.»;
  respuesta «pisa a fondo, no sueltes… y esquiva con el volante»; cierre «Mándaselo a quien levanta el pie cuando el pedal vibra». Fuentes en `FUENTES.md`
  (Toyota/NHTSA, Lexus y BMW «hasta 15», Bosch, DGT, F1 1994, Saab, NHTSA). Voz de Javi (ElevenLabs), 49,4 s. Planos en `web/historia.js` (17), cada
  pieza en su archivo: `carretera.js` (calle mojada de noche: el coche quieto y el mundo se mueve; `cine()` integra velocidad, frenada, giro con modelo de
  bicicleta y los latidos de la pinza a 15 Hz reales con `relojReal`; valla que el coche no esquiva con la rueda bloqueada y sí con ABS), `rueda.js`
  (rueda 205/55 R16 de estudio: llanta, disco, pinza, buje con corona dentada y sensor), y de tres subagentes en paralelo: `pie.js` (zapatilla en el pedal
  de noche), `modulo.js` (módulo del ABS: velocidades de las 4 ruedas, válvula y bomba en corte) y `f1.js` (fórmula de 1994 bloqueando con humo en el
  circuito de Zwartkops, «1994» en 3D). Lecciones: (1) **la llanta plateada salía blanca como de plástico** bajo las farolas → gris grafito (metal 1,
  rugosidad 0,3); el disco del estudio en la calle brillaba como un plato (→ más oscuro solo en la calle); (2) el HDRI de la plaza tenía el suelo claro y
  amarillo y teñía todo de dorado → entorno propio con el suelo oscurecido, desaturado y enfriado; (3) **desenfoque de movimiento** (`mb: n` en el plano:
  n instantes en medio fotograma, obturador de 180°) con el reflejo del asfalto y las sombras solo en el primer instante; (4) planos del pie con media
  14–19 de 255 → exposición 2,2 (en el móvil se veían negros): **medir la media de cada plano** en la vista previa; (5) rótulos con `enPantalla`/`enCuadro`
  (posición en la pantalla) y nunca a la altura de los subtítulos (y ≈ 1.430); (6) **un render lanzado suelto (`nohup … &`) muere cuando la sesión se queda
  sin turno**: el 4-12 a las 09:00 se paró en el fotograma 55 y la máquina se reinició a las 10:30 → lanzarlo con la tarea de fondo de Bash
  (`run_in_background`, máximo 2 h, relanzar al acabar; `SKIP=1` salta lo hecho) y dejar una comprobación con `send_later`. Javi no ha aprobado máquinas
  de ayuda para este vídeo («Sigue»): render entero aquí. **Entregado el 4-12 a las ≈ 14:50 UTC** (`out/abs.mp4`: 49,4 s, 2.964 fotogramas a 60 fps,
  −14,9 LUFS, pico −2,3 dBFS; portada y miniatura del fotograma 48). Render final en esta máquina: ≈ 4 h 10 min en tres tandas de 2 h (3 procesos,
  ≈ 8 fotogramas/min en los planos con desenfoque de movimiento y ≈ 16 en el resto); el montaje, 2,5 min. `saltos.py`: 17 saltos, todos cortes de plano
  buscados (+ el latido del pedal a 15 Hz justo antes del plano quieto de «a fondo», que sale marcado porque los vecinos quietos bajan la mediana).
  Javi lo pidió con prisa («lo necesito casi ya»): con 4 núcleos, un vídeo así tarda medio día en renderizarse → para el siguiente, avisar de la hora
  de entrega al empezar el render.
- **«La turbina» (`projects/turbina/`, 5-12-2026): tercer vídeo de la línea «era tecnológica».** Javi, tras el ABS: «la parte que más me gusta es
  cuando se muestra el motor y se ve cómo funciona por dentro… vamos a hacer otra cosa centrándonos sobre todo en lo que hay por dentro» y «no tiene
  que ser de coche: cosas que usamos día a día, máquinas de fábricas, ingenieros, cohetes, motores… lo que quieras» → **elegí yo** el motor de avión
  por dentro: las palas de la turbina de alta presión giran en gases 200 °C por encima de su punto de fusión (paradoja + «tú»: «Cuando vuelas…»),
  re-hooks «la potencia de un Fórmula 1» y «un solo cristal de metal» (la máquina de fábrica: horno de vacío y selector en espiral), respuesta «la
  pala está hueca… el fuego nunca toca el metal», cierre «Mándaselo a quien le da miedo volar». Guion de 10 frases (157 palabras, ≈ 55 s) con fuentes
  en `FUENTES.md` (las webs no abren desde aquí: citas de los fragmentos del buscador). Escena: base copiada del ABS (`main.js`, `capture.mjs`,
  `util.js` = utilidades de `rueda.js`), cuatro piezas hechas a la vez por subagentes (`motor.js` ventanilla/corte/final, `turbina.js`
  fuego/palas/fusion/disco/autobus, `horno.js` cristal, `pala.js` hueca/aire/capa) y **un álabe compartido en `alabe.js`** para que sea el mismo
  en todos los planos. Tiempos provisionales en `historia.js` hasta la voz.
  **DESCARTADO por Javi el 5-12** antes de grabar: «No me gusta, algo distinto, con otro enfoque al contarlo, que no se cuente así». Le ofrecí
  cuatro enfoques (viaje en segunda persona, historia real en orden, la vida de una pala, un segundo a cámara lenta) y eligió **«Historia real en
  orden»** + **otro tema**; su ejemplo: «una central hidráulica: al pasar el agua, cómo transmite ese movimiento a energía». Se pararon las cuatro
  piezas a medias; quedan como borradores en `projects/turbina/web/` (`alabe.js`, `motor.js`, `turbina.js`, `horno.js`, `pala.js`) por si se
  aprovecha algo. **Lección: después de tres guiones seguidos con «¿…? Al final te lo digo» + lista de datos (cámara, ABS, turbina), Javi pidió otra
  forma de contar: una historia real en orden, con la máquina por dentro de fondo. Variar la estructura, no solo el tema.**
- **«La central del Niágara» (`projects/niagara/`, 5-12-2026): cuarto vídeo de la línea «era tecnológica», primera «historia real en orden» con
  la máquina por dentro.** Tema de Javi (central hidráulica: cómo el agua se vuelve electricidad) contado con la historia de Tesla: de niño imaginó
  una rueda gigante movida por las cataratas y le dijo a su tío que iría a América a construirla («My Inventions», 1919) → 1895, la central Adams
  con su sistema de corriente alterna → por dentro: el agua cae por un pozo de más de 40 m, la turbina, el eje larguísimo, los imanes que giran
  junto al cobre y empujan los electrones → 1896, la corriente llega a Buffalo (≈ 40 km) → «Treinta años después, vi mis ideas hechas realidad en
  el Niágara» → hoy la mayor parte de tu electricidad sale de lo mismo (REE 2025: todo menos la fotovoltaica, 18,4 %) → «Mándaselo a quien todavía
  tiene un sueño de niño». Sin «al final te lo digo». 10 frases, 154 palabras dichas, fuentes en `FUENTES.md` (lo que el guion NO dice a propósito:
  que Tesla inventara el generador o la alterna, o construyera la central). Plan de imagen frase a frase en `guion.txt`.
  Voz de Javi (ElevenLabs, 13:43 UTC) → 52,33 s, 3.140 fotogramas. Piezas: cataratas, central (exporta `turbina1895`), generador, buffalo, hechas
  por 4 subagentes en paralelo; **el límite de uso de 5 h de la cuenta las cortó ≈ 15:00 UTC** (se reanudan con SendMessage al agente, no de cero).
  **Javi (16:50): «Abre las máquinas, y hazlo antes»** → «Lanzamiento · render 1–6», ramas `render-nia-1…`, `render_chunk.sh` (PREP=1 prepara
  three.js y las texturas) y `fetch_all.sh`; sin vista previa a baja resolución: render bueno directo y revisión de sus fotogramas.
  **Las máquinas de ayuda son rapidísimas: 217–331 fotogramas a 60 fps en 1–3 min cada una (la central incluida)**; con las piezas listas, el
  render entero en ≈ 10 min con 6 máquinas (se reparten por tramos de la historia y las piezas acabadas se renderizan mientras se termina la
  última). `capture.mjs` esconde los errores de compilación de los shaders y en modo completo una pieza rota se salta sin avisar: revisar la hoja
  de cada pieza antes de mandar a renderizar. **Si una frase sale escrita en la escena (la cita de Tesla en el aire, palabra a palabra), quitar
  su subtítulo de abajo** (`compose_niagara.py`, filtro de `SUBS.chunks`): leer lo mismo dos veces a la vez sobra. `saltos.py`: 16 avisos, todos
  buscados (cortes entre planos, la lámpara que se enciende en «Hoy», la cámara que entra por el enchufe).
  **ENTREGADO el 5-12 a las 16:10 UTC** (52,3 s, 3.139 fotogramas a 60 fps, −15,0 LUFS; portada, miniatura 4:5, descripción).
  **Javi (6-12): «Esta dinámica me gusta mucho, ya tenemos casi el punto»** → pasa a ser la línea principal (`engine/FORMATO_HISTORIA_REAL.md`).
  Y una regla nueva: **evitar las escenas monótonas («cuando se queda la cámara modo dron mirando la casa desde fuera»): «cosas poco
  importantes, muy poco tiempo, como relleno; cosas importantes, claras, bien explicadas y visualmente correctas»** → regla 4 de
  `engine/REGLAS.md` (relleno ≈ 1 s por plano, 1,5 s como mucho; cada frase del plan de imagen marcada CLAVE o RELLENO). En el Niágara
  fallaron el edificio de la central por fuera (6,2 s) y el paisaje de Buffalo (4,6 s).
- **«El programa de la Luna» (`projects/luna/`, 6-12-2026): elegido por Javi** entre cuatro ideas (el ascensor de Otis, la Luna, la primera
  radiografía, el código de barras dibujado en la arena). Segundo vídeo del formato «Historia real + por dentro» y primero con la regla 4.
  Guion (147 palabras, 158 dichas): el programa del Apolo 11 se tejió a mano → 1961, Kennedy → el equipo de Margaret Hamilton → memoria de
  cuerdas (hilo por dentro del anillo = 1, por fuera = 0; nada podía borrarlo) → 20-7-1969, alarma 1202 a minutos de posarse → el
  programa suelta lo menos importante y se queda con lo justo para posarse → «El Águila ha aterrizado» (6 min 56 s después de la primera
  alarma) → todo el programa (36.864 palabras ≈ 72 KB) ocupaba menos que una foto de tu móvil → «Mándaselo a quien dice que lo de la Luna
  fue mentira». Plan de imagen con CLAVE/RELLENO en `guion.txt`; fuentes en `FUENTES.md`.
  **Voz (6-12, ElevenLabs «Danny», 52,6 s): ElevenLabs CORTÓ la última frase** («Mándaselo…»). Javi: «solo trabaja sobre lo que hay» → la frase va
  ESCRITA en pantalla en el plano final (3,36 s, letra de los subtítulos, palabra a palabra): `SIN_VOZ=1` en `ajustar_voz.py` (quita la última
  línea del guion), `marcas.py` (si falta una frase, añade el plano final con marcas sintéticas y escribe FIN) y `compose_luna.py` (CARD).
  **Antes de colocar una voz de ElevenLabs, comprobar que dice la última frase** (el reconocedor lo enseña: la última palabra oída).
  El reconocedor parte «1202.» en «1, 2, 0, 2.»: `ajustar_voz.py` usa el inicio del ÚLTIMO trozo para saber dónde acaba la frase (`stl`).
  Lecciones de escena (Javi: «comprueba que no haya cosas que atraviesen»): (1) **desenfoque de movimiento con 3 subfotogramas (`mb: 3`) =
  fantasmas** translúcidos de lo que cae deprisa (los cubos de «tareas»): sin `mb` en planos con caídas rápidas; (2) las **capas de polvo a
  altura fija cortan** lo que está cerca de la cámara (el plato de la pata): en el primer plano solo la de abajo y hundir el plato ≤ 1,2 cm;
  (3) trampillas que se abren hasta la vertical y cubos que caen alejándose de ellas (3 mm hacia dentro), y torres que caben en su celda.
  Máquinas de ayuda «Lanzamiento · render 2–6» (la 1 dijo «Denied by user»: no usarla). El límite de 5 h de uso paró máquinas y subagentes a
  la vez: reenviar la orden de preparar (`PREP=1`) y reanudar los subagentes con SendMessage (si ListAgents no los enseña, sus ids están en el
  JSONL de la conversación).
  **Etiquetas de emoción de ElevenLabs** (Javi lo pidió el 6-12: «ponle efectos de ElevenLabs… lo de [..]»): `script_elevenlabs_etiquetas.txt`
  = el mismo texto con una etiqueta en inglés al principio de casi cada frase ([intrigued], [serious], [tense], [relieved], [mischievously]…);
  no se leen, así que las palabras y la sincronización no cambian. Nada de etiquetas de sonido ([applause], [explosion]): los efectos van
  en el montaje, uno por suceso. Los «…» de la voz se ponen también en `script.txt` (ajustar_voz deja 0,45 s); el punto dentro de la
  frase deja 0,35 s (`INNER_DOT`). Montaje preparado antes de la voz: `compose_luna.py` (efectos provisionales) y `marcas.py`
  (escribe en `web/historia.js` los tiempos reales desde `tiempos.json`).
  Las otras tres ideas quedan para los siguientes (guiones en la respuesta del 6-12: ascensor, radiografía, código de barras).
  **Entregado el 6-12** (54,9 s, −14,9 LUFS, bucle exacto: el último fotograma es igual que el primero). Render en trozos de 392 fotogramas
  con las máquinas 2–6 (≈ 1,5–3 min por trozo) y `fetch_all.sh` lanzado con `setsid nohup` (un reinicio del contenedor mató el que iba con
  `&` y se perdió casi una hora). Lección: **una animación por ciclos (una hoja de papel cada 0,42 s) tiene que empezar cada ciclo donde acabó
  el anterior**: la hoja nueva empezaba vertical y la tira llegaba en diagonal → un salto de un fotograma que solo vio `saltos.py`
  (diferencia 24 con vecinos de 7, dentro de un plano). Portada: el texto en la franja oscura bajo los anillos, nunca encima de la Luna.
- **«La IA en la calle» (`projects/calle_ia/`, 6-12-2026): Javi sale a la calle (Granada) a preguntar a la gente qué opina de la
  inteligencia artificial, con varias preguntas, y manda los vídeos para editarlos.** Estructura que quiere: **corto con la pantalla en
  gris (el mejor momento del vídeo) → presentación → entrevistas**. Las grabaciones NO se suben al repo (`raw/` en `.gitignore`; se pierden
  con el contenedor: si hacen falta otra vez, pedírselas). Presentación (`IMG_9059.mov`, 4,2 s, iPhone a 60 fps, cámara que se acerca
  andando y estable, micro inalámbrico en la mano: la voz llega limpia, con silencio digital entre palabras) editada con
  `compose_presentacion.py`: corte de 0 a 4,00 s, subtítulos Impact palabra a palabra en y = 1430 («Granada» e «inteligencia artificial»
  en amarillo), voz a −15 LUFS (filtro de graves, compresión suave y loudnorm en dos pasadas) y el color de cámara sin tocar.
  **Javi, 6-12: «no pongas aquí nada gris»** (la presentación va JUSTO DESPUÉS del corto en gris: entra ya en color; el «whoosh» del
  cambio va en el montaje final, que encima de la presentación tapaba el «Hoy») **y «edítalo profesional, añade cosas»** → títulos
  enormes DETRÁS de él y pegados a la calle: «GRANADA» (Anton blanco, letras que suben una tras otra cuando lo dice, se van en «a la
  gente») e «IA» (Anton amarillo, entra de golpe en «inteligencia» con un golpe de cámara del 3 % y un golpe grave; el «whoosh» y el
  golpe, de la biblioteca, en `assets/sfx`). `mascara.py` hace la silueta y el seguimiento (≈ 20 min con 4 núcleos; lo lento se guarda
  por fotograma en `out/mask/u*`, `s*` y el refinado se repite solo con `--refinar`). Entregada la v2 el 6-12 (4,00 s, −15,1 LUFS).
  Las «miniaturas» que pidió (trocitos de las entrevistas en pequeño) van en «a preguntar a la gente» cuando lleguen las entrevistas.
  Lecciones: (1) el reconocedor oyó «hemos tenido la call» por «hemos salido a la calle» (acento andaluz, palabras pegadas): comprobarlo
  con el soplo de la «s» (energía por encima de 4 kHz) y con lo que escribe Javi; (2) con trozos de subtítulo de medio segundo,
  `Subs(..., seguido=True)` (nuevo en `engine/subs.py`): el trozo no se apaga antes del cambio y la primera palabra del siguiente entra ya
  entera (si no, 1–2 fotogramas sin texto: parpadeo); (3) color de las grabaciones: decodificar y codificar con la matriz BT.709, rango
  «tv» y `flags=accurate_rnd+full_chroma_int` (sin eso salía medio punto más oscuro). El iPhone graba blancos por encima de 235 y se
  recortan al pasar a RGB, igual que en cualquier reproductor; (4) **texto detrás de una persona grabada**: U²-Net de personas
  (`u2net_human_seg.onnx`) da el borde fino pero se pega a la gente que pasa por detrás cuando la toca en la imagen (hombro, cuello);
  SAM (vit_b cuantizado de rembg, con una caja y dos puntos sobre él) separa a cada persona → silueta = U²-Net dentro de SAM
  ensanchada 12 px en la cabeza (el pelo) y 4 px del mentón abajo. Ojo: el decodificador de SAM exportado devuelve la máscara a tamaño
  completo DESPLAZADA; usar la de ¼ (`low_res_masks`) y escalarla a mano (a 1024, quitar el relleno, a tamaño real). mediapipe no
  funciona aquí (falta libEGL); (5) **el filtro guiado de OpenCV con guía en color en 0–1 y eps pequeño degenera en un desenfoque**
  (el borde pasaba de 5 a más de 14 px: halo de calle alrededor del pelo y raya amarilla dentro del jersey): guía en 0–255, eps 10,
  radio 4. Y al componer, cambiar solo la parte de calle de cada píxel del borde (`detras()` estima la calle de alrededor), no el pelo;
  (6) **seguimiento por zona** (Lucas-Kanade con ida y vuelta + semejanza con RANSAC, solo con la calle de detrás de cada título): uno
  de toda la imagen se iba con el suelo (baldosas, muy cerca) y fallaba hasta 60 px en las fachadas en un segundo; (7) ffmpeg
  `alimiter` trae `level=1` (vuelve a subir la salida al límite): ponerle `level=0`.
  **Las entrevistas (15-12-2026), `montaje.py`.** Javi mandó 8 vídeos (IMG_9059 presentación, 9060–9067) y pidió «entorno a 1 minuto
  1,30… realmente perfecto, con efectos… que solo salga lo más importante y las frases clave… con ímpetu y marcándolo»; luego **«el vídeo
  de las dos niñas óbvialo»** (IMG_9063 fuera del todo: pieza, miniatura y mosaico). Montaje de ≈ 69 s: corto en gris (el cocinero, «lo que
  hacen las manos no lo hace la IA», frase grande palabra a palabra) → presentación (con seis miniaturas de caras detrás de Javi en «a la
  gente», que la «IA» echa fuera) → 3 preguntas (tarjeta blanca «PREGUNTA n/3» con la pregunta que se va oscureciendo al decirla, y luego
  rótulo arriba «PREGUNTA n · TEMA») con sus respuestas → mosaico de caras y «¿Y TÚ QUÉ DICES? ¿MEJORA O ATRASO? 👇» (pregunta de bando de la RECETA). **Entregado el 15-12-2026** (69,43 s; render ≈ 9 min con 4 procesos de un hilo cada uno) y **vuelto a entregar el mismo día desde los originales de 1080p** (ver (4); 149 MB, render ≈ 8 min, mismos saltos buscados, −15 LUFS). Lecciones: (1) **los tiempos del
  reconocedor no sirven para cortar**: Parakeet (sherpa-onnx, en `transcribir.py`; Scribe de ElevenLabs da 401 con la cabecera del
  entorno) adelanta hasta 0,5 s la primera palabra tras una pausa, da finales cortos y se salta palabras sueltas o frases enteras.
  Cortar en el hueco de voz de la energía, relativo al ruido de alrededor (percentiles 10 y 90 en ±1,5 s; la calle va de −90 dB con el
  micro cerrado a −28 dB con tráfico), y **volver a pasar cada tramo cortado por el reconocedor** (`--verifica`, con 0,25 s de silencio
  a los lados) hasta que no sobre ni falte una palabra; (2) palabras pegadas sin hueco («es decir hay», «la mano un…», «porque que
  realmente»): cortar dentro hace oír «y hay» o «de un»; o se deja la frase entera o se corta en una pausa de verdad; (3) caras: plantilla
  de la cabeza (de un fotograma de referencia) buscada cada 0,2 s en cada tramo y recta ajustada; este OpenCV no trae los Haar
  (`cv2.data` vacío) ni `ximgproc` (filtro guiado propio en numpy en `mascara.py`); (4) **la app comprime los vídeos de más de ≈ 30 MB**
  (llegaron a 720 × 1280 y 2,4 Mbps; los de menos, como su presentación, llegan originales) y en plano medio se veían borrosos; Javi
  preguntó «¿tiene muy mala resolución?» → **los originales, por una carpeta de Google Drive** («cualquier persona con el enlace»):
  `engine/baja_drive.py` (hosts drive.google.com y drive.usercontent.google.com en el entorno); 1080 × 1920 HEVC a ≈ 12 Mbps, sonido
  idéntico al milisegundo, así que los mismos cortes valen: mismos nombres en `raw/` (copias en `raw/comprimidos/`), borrar
  `out/cabezas.json`, volver a sacar la presentación (las miniaturas salen de las entrevistas) y el montaje. **En el próximo vídeo
  grabado, pedir los originales por Drive desde el principio**; (5) un efecto que pisa una palabra (el «whoosh» largo del gris al color sobre el «Hoy») se corta
  en `sfx_lista` con un cuarto valor «hasta» (bajada de 50 ms) en vez de adelantarlo mucho; (6) la palabra grande en pantalla esconde
  el subtítulo **hasta que entra el trozo siguiente**, no solo mientras está ella: si no, su propio subtítulo asoma 2 fotogramas al irse.
- **«Sentadilla: ¿cuál de los dos?» (`projects/sentadilla/`, 7/8-12-2026). Javi (7-12): «Siguiente video de kiria que no supere 45 segundos
  de otra cosa distinta… entrenamiento de gym… que se vea perfecto… el músculo enfocándolo con un tono distinto, el ejercicio viéndose y el
  nombre y la técnica perfecta»** y «el guion distinto… más centrado en retener». Formato nuevo: **reto de tres preguntas** («A o B»,
  cuenta atrás de 3 s, «¿Cuántas has acertado?»): Kubo 2019 (10 semanas, glúteo mayor +6,7 % hasta abajo frente a +2,2 % a medias = el
  triple), rodillas hacia dentro (Myer 2014), la rodilla que pasa la punta del pie (Fry 2003) y la sentadilla perfecta con su lista de 5
  puntos. 39,8 s, voz de Javi (ElevenLabs «Danny» v4), fuentes en `FUENTES.md`. Estilo de cuerpo humano que quiere Javi: ilustración médica
  (piel real, el músculo en rojo con fibras, fondo claro y suave, HUD en tinta oscura con halo blanco). Atleta en `bake_atleta.py`, dos
  atletas (A a medias, B hasta abajo) con un mismo reloj de repeticiones (2,438 s) y bucle exacto; tres planos (cambios a 9,8 y 35,0 s, escondidos).
  **Lecciones**:
  - **Dos barras de 2,2 m lado a lado se atraviesan** (el manguito de una dentro del disco de la otra): escalonar en profundidad (A 0,4 m
    más atrás) y medir la holgura entre las barras en todos los fotogramas.
  - **Para quitar algo que está en el borde del cuadro, cambiar de plano** en vez de hacerlo desaparecer: el disco, la sombra y la mano de A
    seguían en la imagen y cualquier momento para esconderlo «saltaba». **Y el cambio, escondido (regla 4 de `REGLAS.md`; primero salieron
    cortes secos y hubo que rehacerlos)**: un disco de 20 kg igual que los de las barras, colgado de la cámara a 0,65 m, cruza de derecha
    a izquierda en 0,3 s y el cambio cae en medio (`tapa()` en `historia.js`). El HUD borra sus rótulos dentro del círculo del disco
    (`destination-out` con las dos caras proyectadas) y pinta el título y la pastilla después, encima.
  - **Zona segura de Instagram**: abajo tapa ≈ 1.510–1.874 px. La lista de la técnica crece hacia arriba desde 1.540 y la cámara de ese
    tramo se ajustó midiendo la caja de B en pantalla (que no la pise); los rótulos entre ≈ 480 y 1.250.
  - **Girar alrededor de alguien que se levanta en mitad del giro**, con la cámara baja y cerca, deja solo las piernas en el cuadro (≈ 1 s
    de «pantalones»): en mitad del giro alejar la cámara y subir el punto al que mira (se ve entero, la cara pequeña) y volver a acercarse
    cuando baja. Del lado al frente se cruza el eje de la barra: el disco pasa por delante del objetivo (sirve de cortinilla).
  - `compose_*.py` con `HASTA=14` monta solo el principio mientras sigue el render: el gancho se revisa con voz, efectos y subtítulos
    20 minutos antes. Los trozos de `Subs` son copias de las palabras: filtrar por tiempos, no por identidad.
  - Ninguna máquina de ayuda sin el sí de Javi para este vídeo (preguntado el 7-12): render aquí, 3 procesos ≈ 0,6 fotogramas/s (≈ 5 s cada uno por
    proceso; con 4 núcleos, 4 procesos).
  - **Un resolvedor de pose (Newton) hay que comprobarlo en TODOS los fotogramas, no solo mirando saltos**: `web/barrido_poses.mjs`
    guarda la pose de cada fotograma (flexión pedida y medida, equilibrio). Con menos de ≈ 21° de rodilla el arranque dejaba la pierna
    estirada al límite del IK (3,6° pidieras lo que pidieras: ahí el error no cambia y Newton se para) con la cadera ≈ 1 cm por encima:
    **pies flotando** siempre que estaban de pie, la rodilla saltando de 3,6° a 21° en un fotograma al empezar cada bajada y tres
    fotogramas sueltos con el atleta en el aire o agachado (8,50, 8,53 y 35,37 s), todo ya en la vista previa. La búsqueda de saltos solo
    encontró uno (20,7 s, bajada lenta y plano cerrado); el barrido, 965 poses de A y B que no llegaban. Arreglo en `resolver()`: si no llega, continuación desde 30°
    bajando de 2 en 2 con freno y lo que «sobra» de pierna contando como flexión negativa (sin meseta). Los fotogramas que ya convergían
    quedan idénticos: comparar los dos barridos dice exactamente cuáles volver a renderizar (683 de 2.388).
  **Entregado el 8-12** (≈ 02:50): `out/sentadilla.mp4` (39,8 s, 1080×1920, 60 fps, −15,2 LUFS, 0 saltos en `engine/saltos.py`),
  `out/portada.jpg`, `out/miniatura.jpg` y `DESCRIPCION.txt`; render aquí (4 procesos: repartir los que faltan con `--range 0 2388 w 8`
  cuando solo quedan impares, o dos procesos se quedan sin trabajo). Hora propuesta: 10:00 (el 8-12 es festivo).
  👤 **Javi, 8-12, tras la entrega: «no me gusta nada esa forma de explicar, me gustaría coger una base ya establecida buena en la
  que centrarnos y no cambiar mucho»** → el formato reto («A o B», preguntas, lista) queda descartado. Le propuse historias (Mate Rimac
  y Bugatti, Koenigsegg) y contestó: **«no quiero explicar la historia de nadie, sino algo tecnológico de un coche, su motor, el coche en
  sí si es exclusivo… imagina que han sacado un motor nuevo o una pieza nueva revolucionaria, pues de eso»** → base fija = la del ABS
  («era tecnológica»: el coche por fuera, se entra y se ve la pieza por dentro paso a paso; lo que más le gustó del ABS fue «cuando se
  muestra el motor y se ve cómo funciona por dentro»), sin historia de personas. Propuestas del 8-12 (elige él): el V16 del Bugatti
  Tourbillon (8,3 l sin turbo, 9.000 rpm, 1.000 CV + 3 motores eléctricos = 1.800 CV, cuadro de relojeros suizos; entregas en 2026), el
  turbo eléctrico del Porsche 911 Turbo S (un motor eléctrico entre la turbina y el compresor; dos eTurbos, 711 CV) y los motores YASA de
  flujo axial del AMG GT 4 puertas (planos como una sartén; el de récord, 13 kg y > 1.000 CV; el coche lleva tres, 1.153 CV). Descartado
  el coche ventilador de McMurtry (es la idea que Musk vende para su Roadster).
- **«El Bugatti Tourbillon por dentro» (`projects/tourbillon/`, guion del 8-12-2026): vuelta a la base del ABS.** Javi eligió «la primera»
  (el V16 sin turbo + tres motores eléctricos). Guion de 12 frases (147 palabras, ≈ 54 s + ≈ 1,5 s de rugido sin voz): gancho «Este Bugatti
  tiene dieciséis cilindros… y aun así necesita tres motores eléctricos.» + «¿Para qué? Al final te lo digo.» → los relojes de Concepto (más
  de 600 piezas, zafiros y rubíes) → «Detrás de ti va el motor. Vamos a sacarlo.» → chispa, pistón y cigüeñal → re-hook «a nueve mil vueltas,
  mil doscientas explosiones por segundo» (cuenta propia: 16 × 9.000 ÷ 2 ÷ 60) → el Chiron llevaba cuatro turbos (más aire, más explosión),
  pero un turbo tarda en soplar → el V16 no lleva ninguno (252 kg frente a 400–436: −150 kg), pero le falta ese empujón → respuesta «Por eso
  lleva los eléctricos: hacen lo que hacían los turbos… pero desde parado» → «Mil de gasolina, ochocientos eléctricos: mil ochocientos
  caballos» → «Mándaselo a quien dice que la gasolina está muerta». Fuentes en `FUENTES.md` (Bugatti no abre desde aquí: fragmentos del
  buscador de Motor1, Top Gear, auto motor und sport, CAR, Wikipedia y Mazda). Archivos: `guion.txt` (plan de imagen), `script.txt`,
  `script_elevenlabs.txt` y `script_elevenlabs_etiquetas.txt`.
  👤 **Formato de imagen que pidió Javi (8-12)**: «primero cámara dron y luego se mete dentro del coche, motor, etc., bien degradado, flujo
  óptico de verdad. Realismo, con fondo blanco, y el coche se ve el Bugatti exacto al milímetro de detalle, que se diferencia en tonalidades
  grises, más oscuras o más claras; luego el motor lo sacamos del coche y lo explicamos cómo funciona, pero fuera del coche; luego se vuelve
  a meter y se escucha el coche rugir y moviéndose, y ese es el final; el comienzo, igual: el coche rugiendo en movimiento» → plan en
  `guion.txt`: estudio blanco en grises, sin logo ni letras, una sola cámara continua (dron → parabrisas → cabina → motor fuera de la frase
  4 a la 10 → todo vuelve a entrar → rugido y arrancada → bucle). **Modelo 3D del coche**: hay uno gratis con licencia CC BY en Sketchfab
  («Bugatti Tourbillon 2026», de vecarz), pero Sketchfab no responde desde aquí y la descarga pide cuenta → se le pide a Javi que lo baje en
  GLB (si no, los hay de pago en CGTrader, TurboSquid y RenderHub).
  **Voz recibida el 9-12** (ElevenLabs, Danny): grabó «El nuevo Bugatti tiene dieciséis cilindros y necesita tres motores eléctricos» y
  SIN «¿Para qué? Al final te lo digo» → se trabaja con lo grabado (11 frases, 139 palabras; `script.txt` al día). `ajustar_voz.py` deja
  55,0 s con 0,6 s tras el gancho (picado del dron), 0,7 s tras «Vamos a sacarlo» y 1,6 s de rugido sin voz antes del cierre (50,9–52,5 s).
  Desde aquí tampoco responden CGTrader, Polyhaven.com, free3d ni MakerWorld (solo GitHub): el modelo tiene que llegar de Javi.
  **En marcha (9-12)**: escena en `web/` (director `main.js` con una sola cámara continua; piezas encargadas a tres subagentes con
  `web/PIEZAS.md`: `motor.js` V16 + caja + turbos fantasma, `electrico.js` eje delantero + motor trasero + batería en T, `cuadro.js`
  volante de buje fijo + cuadro de relojería + cabina). Coche provisional propio en `coche.js` (carrocería por secciones, cristal con
  borde oscuro tipo Fresnel para que se lea sobre blanco) y **cargador del modelo de verdad ya probado** (`assets/coche.glb`: lo gira con
  el morro a +Z, lo escala a 4,671 m, lo pone en el suelo, pasa los colores a grises, esconde escudos/letras/matrículas por nombre y hace
  girar las ruedas). **Sonido sin ElevenLabs (sigue en 401) ni biblioteca de motores**: `sonido.py` sintetiza el V16 por órdenes
  (m·rpm/120: encendido 16/32/48, bancadas 8/24), escape, turbo, eléctrico (80 + 1.500·giro Hz: más alto chillaba), petardeos, rodadura
  y chirrido; `compose_tourbillon.py` lleva la tabla de vueltas y carga por frase (las vueltas que SE VEN en `main.js` cuentan lo mismo:
  se apaga al sacarlo, a tope en «nueve mil», despacio y luego deprisa en «necesita que el motor ya vaya rápido», parado en «desde
  parado») y el bucle del sonido cruza su final con su principio. Lecciones: un rótulo junto a su pieza se coloca proyectando en pantalla
  y se limita con SU ancho (medido como se pinta), no solo por su centro; las vueltas visibles se integran (ángulo = ∫ velocidad), nunca
  `t · velocidad(t)` (da saltos y giros locos al cambiar la velocidad). Portada: `portada.py --render [T]` («16 CILINDROS…» + «Y NECESITA
  3 MOTORES ELÉCTRICOS»). El GLB de Sketchfab no llegó: el coche es el propio (`coche.js`), sin crédito CC BY en la descripción.
  👤 Javi (9-12): «que el coche tenga la forma del Bugatti, no un coche liso normal» + 4 vistas del Tourbillon (3/4 delante, frente,
  detrás, 3/4 detrás) → `coche.js` rehecho a partir de ellas (línea en C de dos tonos, herradura sin escudo, faros de 4 tiras, tomas de
  malla con lama, espina central, barra de luz de lado a lado, dos salidas de escape, difusor con aletas, ruedas de turbina) y una segunda
  vuelta para la trasera, el techo y el morro. **Inicio y final nuevos**: empieza con la cara del Bugatti (delante a la izquierda, bajo) y
  UN giro de cámara alrededor del coche (≈ 45 °/s, frenando) hasta detrás y arriba para los tres motores; el final vuelve a la cara con
  el coche viniendo hacia ti (bucle casi quieto en el empalme). **Encuadre en vertical (lección)**: el coche entero (4,7 × 2,05 m) solo
  cabe mirado a lo largo (de frente, o desde delante/detrás y arriba); de lado o a 3/4 hay que irse a 13–19 m y queda diminuto → a 3/4 se
  corta a propósito (cara entera, cola fuera) y antes de renderizar se proyectan los puntos clave (faros, motores, ruedas) en cada clave y
  en la curva entera (la Catmull-Rom se pasa hacia atrás si la clave siguiente está lejos: mirar la distancia muestreada, no solo las claves).
  👤 **Javi (9-12, 17:05 h): «Abre máquinas y que no tarde tanto»** → sin vista previa: render bueno (60 fps, PR 1) directo en las máquinas
  «Lanzamiento · render 2–6» (`render_chunk.sh`, ramas `render-tourbillon-*`) y `fetch_all.sh`. **Truco: lo que no depende de la pieza
  que aún se está terminando se renderiza primero**: entre 17,30 y 45,9 s el coche no se ve (`COCHE.visible`), así que el tramo del motor
  (fotogramas 1038–2754, 5 trozos de ≈ 343) salió mientras se acababa la segunda vuelta del coche; luego el principio y el final con el
  coche definitivo (e49079b2). `fetch_all.sh` acepta cada trozo según su tramo: el del motor desde el commit de `out/base_motor`, el resto
  desde el de `out/base_coche` (se leen en cada vuelta). Tiempos: ≈ 5–10 min por trozo de ≈ 340 fotogramas (el principio con rayos X, 22
  min); de «abre máquinas» a todos los fotogramas, ≈ 50 min. Comprobación: 1 fotograma de cada trozo hecho aquí → diferencia 0,00–0,06.
  **Lecciones**: (1) **disco lleno al recoger el último trozo** (la cuota del contenedor: `.git` ocupa 16 GB con las ramas de render de
  todos los vídeos anteriores) → se liberó `projects/ascensor/out/frames` (1,2 GB, vídeo ya entregado) y la caché de npm; antes de un
  render grande, mirar `df -h /` y dejar ≥ 3 GB libres. (2) **`saltos.py` vio 5 saltos: la carrocería pasaba a rayos X de golpe** (al
  empezar el fundido cambiaba el material entero: pintura → cristal) → fundido de verdad en `main.js` (`renderFundido`): en los
  fotogramas de transición (0 < xray < 1) se pintan las dos imágenes enteras, el coche macizo y el de cristal, y se encadenan en
  pantalla (copia con `FramebufferTexture` + cuadro con alfa 1 − xray), como un encadenado de montaje; solo esos 100 fotogramas se
  rehicieron (≈ 5 min en las máquinas). (3) Portada con la cara del Bugatti (0 s): con los rayos X (4,40 s) el texto tapaba el coche.
  **Entregado el 9-12 a las 18:05**: `out/tourbillon.mp4` (55,97 s, 3.358 fotogramas, 1080 × 1920, 60 fps, −15,0 LUFS, 47 MB; 0 saltos;
  bucle sin costura: 3357 → 0 cambia 0,33, menos que 0 → 1) + `out/portada.jpg` + `out/miniatura.jpg` + `DESCRIPCION.txt`.
- **«El motor de 13 kilos» (`projects/motor_disco/`, guion del 10-12-2026)**. Datos de Metricool del 10-12: el ABS es el mejor del mes con
  mucho (74.063 visualizaciones, 121 guardados, 208 compartidos) → se sigue con su base (coches por dentro). Propuesta: el motor de flujo
  axial de YASA (prototipo de 12,7 kg y 750 kW de pico, récord no oficial del 22-10-2025; Mercedes compró YASA en 2021 y el AMG GT 4 puertas
  eléctrico lleva tres de serie, ≈ 24 kg cada uno, 1.169 CV en el GT 63). 👤 **Javi (10-12): «Lo de la automoción está muy bien pero hay que
  explicarlo lentamente y mejor porque hay momentos donde no llama la atención, quiero que todo lo que se vea sea perfecto y espectacular
  que nadie haya visto y le impresione ver»** → regla 5 de `engine/REGLAS.md`. Guion de 9 frases y 127 palabras con solo tres ideas (las
  bobinas que se encienden y los imanes detrás; el motor normal es una lata con los imanes cerca del eje; el truco = imanes en el borde de
  un plato = empujar una puerta desde el pomo). Bucle abierto «Y su truco lo usas tú cada vez que abres una puerta» y la respuesta en la
  frase 7 con el mejor plano (la puerta que gira sobre sus bisagras y se convierte en el disco). Plan de imagen con «LO NUNCA VISTO» por
  frase en `guion.txt`: estudio negro de anuncio de producto, cobre que se enciende y polvo de hierro que dibuja el campo magnético como
  hilo de todo el vídeo; báscula con el V16 del Tourbillon contra 20 discos; la cámara dentro del hueco del motor. Fuentes en `FUENTES.md`.
  👤 **Javi (10-12, tras leer el guion): «No des información de este motor este coche… empieza directo, Ferrari ha hecho…, Tesla, McLaren…»**
  → la primera frase pasa a «Mercedes ha hecho un motor de menos de trece kilos… con más de mil caballos» y la 8 a «Y ya va en un coche: el
  nuevo AMG eléctrico lleva tres» (123 palabras). Regla en `engine/HOOKS.md` («Empezar directo: quién lo ha hecho»).
  👤 **Javi (10-12): «45 segundos de vídeo»** (como la sentadilla) → 8 frases, ≈ 105 palabras y solo dos ideas: (1) las bobinas se encienden
  una tras otra y los imanes las persiguen; (2) la lata con los imanes cerca del eje = empujar junto a las bisagras, y este = desde el pomo
  (la lata y la puerta van en una sola frase). Bucle «Y su truco lo usas tú al abrir una puerta»; cierre «Mándaselo a quien cree que más
  grande es más potente». Voz a 0,9–0,95.
  Voz de Javi (ElevenLabs, 10-12, 34,2 s, igual que el guion palabra por palabra) → con pausas para la imagen, 41,3 s (`tiempos.json`).
  Montaje listo antes de la imagen (`compose_motor.py`): zumbido del motor SINTETIZADO que sube y baja con las vueltas y cierra en fase con
  el principio (bucle sin costura), clic de cada uno de los 20 discos, bobinas que se encienden una a una, la puerta que gira (un «vuuum» por
  vuelta, cada vez más seguido) y efectos de la biblioteca; `--audio` saca voz + efectos sin imagen (−15,0 LUFS medidos). Comprobado el
  10-12: ninguna fuente de Mercedes da el peso de cada motor del AMG (24 kg es de WardsAuto) → no sale en la imagen; «HASTA 1.169 CV» sí.
  Imagen por piezas, en paralelo en este contenedor (sin máquinas de ayuda: no están aprobadas para este vídeo): base, disco, polvo de
  hierro y frases 1 y 4 (`main.js`, `disco.js`, `campo.js`, `estudio.js`); báscula con el V16 y 20 discos (`bascula.js`); la puerta que se
  convierte en el disco (`puerta.js`); después, el motor normal en rayos X y el coche de cristal. Cada pieza con su página de laboratorio
  (`lab_*.html`).
- **«IA en el espacio» (`projects/nvidia_espacio/`, guion del 12-12-2026)**. 👤 Javi (11-12): «Vamos a hacer un vídeo perfecto
  explicándolo / Todo al detalle muy gráfico y dinámico de lo que ha sacado Nvidia» → entre las novedades de Nvidia eligió «IA en el
  espacio»: Kyber Galaxy, el Vera Rubin NVL72 para el espacio diseñado con SpaceX (GTC de Washington, 1-12-2026: 72 GPU Rubin + 36 CPU
  Vera, ≈ 500 kg según Ian Buck, un tercio del tamaño, refrigeración líquida y radiadores desplegables; Nvidia quiere lanzar el primero en
  2027 en un satélite de SpaceX). Guion de 9 frases y ≈ 118 palabras habladas (el motor: 106 palabras → 34,2 s de voz) con la base del
  motor (regla 5 y arranque directo con la marca) y dos ideas: (1) por qué arriba: allí el Sol casi nunca se pone y un panel da hasta 8
  veces más (Google, Project Suncatcher); (2) en el vacío no hay aire que se lleve el calor (los chips = el café de tu termo) → radiadores
  como alas que lo sueltan como luz invisible. Re-hook: la FCC deja a SpaceX subir hasta un millón de satélites así (25-11-2026; es un
  permiso). «Tú» en cuatro frases (lo que le faltó al Nvidia del 13-11). Hilo de la imagen: la luz que entra (el Sol, polvo de oro) y la
  que sale (el calor, ondas rojas con colores de cámara térmica). «2027» y no «el año que viene» (el vídeo se verá en enero). Para
  ElevenLabs: «Envidia», «Espéis Ex» (si no, lee la X como «equis») y «chat ge pe te». Fuentes en `FUENTES.md` (WebFetch no abre las
  webs de Nvidia ni de la prensa: datos cruzados con varias búsquedas; los 220 kW de consumo son una estimación de la prensa y no se usan).
  **Escena (13–14-12, a la espera de la voz de Javi: «la voz la genera él»)**: `web/nucleo.js` pinta dos mundos, LEJOS en km (la Tierra en
  el origen) y CERCA en metros (origen en el satélite, `r.P0`), con cuatro directores: `tramo1.js` (frases 1–3: armario, cuenta de 72 chips
  que la cámara sigue bandeja a bandeja, pliegue en la caja dorada, termo), `tramo4.js` (4–5: siempre al sol, paneles ×8, el millón),
  `tramo6.js` (6–7: vacío, termo en corte, radiadores en cámara térmica, luz infrarroja) y `tramo8.js` (8–9: cofia y «2027», Madrid, el hilo
  de la pregunta y la respuesta, vuelta al satélite por el hilo de oro y bucle con el fotograma 0). Tiempos provisionales en `historia.js`
  (M, F) hasta el MP3. Piezas con su laboratorio: `tierra.js` (texturas de Solar System Scope, CC BY 4.0; las luces de las ciudades se
  rompen en puntos de cerca), `armario.js`, `satelite.js` + `termico.js`, `termo.js`, `orbita.js`. Probar desde la raíz:
  `FPS=30 PR=0.5 node projects/nvidia_espacio/web/capture.mjs <carpeta> t1,t2,…` (PR=1 para los fotogramas de estilo).
  **Lecciones**: (1) a 6.900 km del centro de la Tierra un float32 solo distingue ≈ 0,5 m: lo que se mira de cerca en LEJOS se guarda
  desde el satélite (el hilo: vértices − P0 y el objeto en P0); (2) los puntos de LEJOS a menos de 1 km de la cámara los corta su plano
  cercano → `r.cercaL` (km); (3) un brillo del Sol en la manta plateada pasaba del máximo del half float y salía un punto negro con halo
  blanco que parpadeaba → la pasada `suma` lo deja en 64 y un NaN toma el color de sus vecinos; (4) `capture.mjs` no lee `MBMAX` del
  entorno: sin desenfoque se prueba con `LABINIT='window.MBMAX=1'`; (5) rótulos encima de fondos claros: contorno oscuro suave
  (`conSombra`); (6) un acercamiento en logaritmos de 830 km a 7 m pasa por varias decenas de km sin nada en pantalla: dejar algo que guíe la
  vista (el hilo de oro y el punto de luz). Con el MP3: tiempos → `historia.js`, vista previa con la comprobación de atención, render a
  60 fps, montaje como el del motor (subtítulos, efectos de la biblioteca, −15 LUFS, sin parones), `saltos.py`, portada (héroe de la
  frase 7 con «UN SUPERORDENADOR DE IA… EN EL ESPACIO») y entrega.
  **Voz, vista previa y render (14-12)**: voz de Javi (ElevenLabs «Danny», 39,28 s + cola 1,2 = 40,48 s; 2.429 fotogramas a 60 fps).
  Montaje `compose_espacio.py` (subtítulos, 37 efectos de la biblioteca, −15 LUFS). 👤 **Javi (14-12, 19:30): «que le queda, más
  rápido»** → aprobó las máquinas 2–6 y empezar el render final sin esperar a que viera la vista previa: trozos de 304 y luego de 152 y
  76 (ramas `render-espacio-e*`, `out/base` = f4f5bf18); cada trozo de 304 tardó ≈ 6 min → todo en ≈ 20 min. Los cambios que salieron de
  la revisión (cohete, final) se hicieron en los trozos que aún no se habían mandado: **mandar primero los trozos ya comprobados y
  guardar para el final los que tocan lo que se está revisando**. Portada: el satélite real con los radiadores al rojo (T = 30,2 s,
  `SIN_ROTULOS`); alternativa en vista térmica (`out/portada_termica.jpg`, T = 29,0).
  **Lecciones del montaje (14-12)**: (1) **rótulo cuyo ancla sale del cuadro**: `junto()` lo dejaba pegado al borde con la línea
  apuntando fuera («LUZ INFRARROJA» en el barrido al cohete) → `et()` lo apaga cuando el ancla sale (|ndc| de 1,02 a 1,3) o queda detrás
  de la cámara; **`projects/nvidia_espacio/rotulos_audit.mjs`** repasa en 1 min todos los rótulos SIN pintar (llama a la dirección de cada instante) y dice cuándo
  sale cada ancla («RADIADORES» aparecía 0,4 s antes de que entrara el radiador: ahora sale con él). (2) **Barridos de corte escondido**:
  medir el brillo de cada fotograma (`projects/nvidia_espacio/brillo.py`); el objeto sale del cuadro con ≈ 0,47 × la distancia, así que el barrido no debe pasar de
  ≈ 0,5 × la distancia (con 3,2 quedaban 0,37 s de negro; con 0,5 y 0,45, 2 fotogramas a 30 fps). (3) **Zambullida en el termo**: curva
  que acelera y no frena (rampa y recta) para cruzar la boca justo al final del tramo, negro 0,03 s y el tramo siguiente entra en 0,06 s
  (antes: 13 fotogramas negros y 0,33 s de fundido). (4) Títulos-frase que repiten la voz («VACÍO · ni una mota de aire», «EL CALOR SE QUEDA
  DENTRO») fuera: solo rótulos «• NOMBRE» y contadores. (5) La comprobación de atención marcó el principio (la ola de chips esperaba a
  «superordenador» → empieza a los 0,1 s) y el final (armario abierto quieto 1,6 s → la cámara lo rodea 16° y se frena justo en el
  encuadre del fotograma 0, sin velocidad propia: el bucle no se nota; y los chips se apagan 0,45 s antes del bucle). (6) El cartel de las
  barras caía en la franja de los subtítulos → arriba (y = +0,55). (7) **Repasar el brillo del vídeo ENTERO antes de entregar, no solo los
  cortes conocidos**: `RACHAS=1 python3 projects/nvidia_espacio/brillo.py out/frames 60 0 41` lista las rachas negras (< 1,5) y oscuras (< 6).
  Con el vídeo ya montado salió una que nadie había mirado: la caída del satélite a Madrid (32,9 s) tenía 10 fotogramas negros a 60 fps
  (la caja ya invisible y la cámara aún sin girar hacia la ciudad: en una caída con avance en logaritmos, un giro con `sm(g, …)` lineal en
  la distancia llega tarde) → giro con `sm(g, 0, 0,065)` en `tramo8.js`: 2 fotogramas. Se rehicieron solo esos 58 fotogramas y se volvió
  a montar (en esta máquina, 3 procesos a PR 1 van a ≈ 40 s por fotograma cada uno, ≈ 13 min para 58: una máquina de ayuda tarda menos;
  para un trozo nuevo, apartar antes sus fotogramas de `out/frames` y poner en `out/base` el commit nuevo). Las rachas largas de «oscuro» que quedan son planos de espacio con algo
  pequeño moviéndose (el satélite que llega desde lejos a los 13,9 s, el final), no negros.
  Publicado el 15-12 a las 10:09: 532 visualizaciones a las 10 h (el motor de 13 kilos tenía 3.109 a esa hora); 88 % pasa de 3 s, pero
  12 s de media (el motor, 22 s). El arreglo del satélite de los 13,9 s ya no se puede aplicar.
- **«La carretera que carga los eléctricos» (`projects/carretera/`, guion, voz y entrega del 24-12-2026).** Javi (23-12): «uno mejorado:
  buenos planos, vehículos reales y movimientos igual reales, sobre la nueva carretera para vehículos eléctricos, cómo funciona; de un
  minuto, que todo sea explicado y de forma gráfica, que no pase todo rápido… incluso 1,15 min si es necesario» (👤 en este vídeo manda
  sobre el tope de 60 s). Caso real: el tramo de 1,5 km de la A10 (Francia, «Charge as you drive», más de 300 kW de pico); respuesta:
  baterías hasta un 70 % más pequeñas (Chalmers); Honda en Japón para 2027. 14 frases, 191 palabras ≈ 67 s. Plan de imagen en `guion.txt`
  (los cuatro vehículos del ensayo, sin marcas, con suspensión y estela; el asfalto en corte con las bobinas y el campo dibujado).
  Desde aquí no abren VINCI, Electreon, Honda ni la universidad (DNS): datos de los fragmentos del buscador, lo dudoso con «CONFIRMAR».
  Coche realista: probar `Models/CarConcept` de Khronos glTF-Sample-Assets (repositorio público: se lee con git por el proxy) y mirar su licencia.
  **Voz (24-12):** Danny v4, 67,3 s; vídeo de 68,3 s. Escena three.js (kit de realismo: HDRI, PBR de Poly Haven, `utility_box_01` como caja
  de control) con el coche `CarConcept` (CC BY 4.0, va en el crédito de la descripción), furgoneta, autobús y camión eléctricos; el asfalto
  se vuelve de cristal para ver las bobinas; el coche, de cristal («gemelas» fantasma, `modoRayos`) para ver el receptor y la batería;
  Japón con el mundo en espejo (`MU.G.scale.z = −1`: conducen por la izquierda; la matrícula con la UV al revés). Montaje
  `compose_carretera.py`; portada `portada.py` (sobre el fotograma 0, sin render aparte); render `render_final.sh` (4 procesos aquí).
  Lecciones: (1) **letra 3D con `TTFLoader` y una OTF (CFF): `L.reversed = true`**, si no los huecos del 0, %, A, D salen rellenos o rotos.
  (2) **Render lento = coste por píxel**: a 38 s por fotograma (≈ 11 h) lo peor era la hierba (un plano enorme con `discard` y 7 muestras de
  estela); hierba en dos franjas sin `discard`, 5 muestras y la textura de detalle leída una vez, y subfotogramas por plano (3–5 según el
  movimiento, no 8) → ≈ 7 s por fotograma y proceso (≈ 3 h para 4.097 a 60 fps con 4 procesos). Las bobinas (1,3 M de triángulos) casi no
  pesan. (3) El acople bobina–receptor (19 cm) no se lee de lado (cuatro cámaras probadas): se lee **desde arriba en 3/4 a través del coche
  de cristal atenuado**, con la batería transparente y unos anillos de luz que suben de la bobina al receptor (`ondas` en `bobinas.js`).
  (4) Rótulos sobre un cielo rosa (Japón) no se leen: píldora oscura (`caja: true` en `cartel`). (5) El render real fue más lento que la
  prueba: ≈ 2 h 45 min (0,29–0,45 fotogramas/s con 4 procesos; el plano héroe del coche, ≈ 15 s por fotograma y proceso): medir el ritmo
  en los primeros minutos del render bueno antes de dar un plazo. Comprobaciones: `saltos.py` solo marcó los 12 cortes (cada uno con su
  fotograma oscuro de `oscuro()`) y `brillo.py` un único fotograma negro (7,35 s, el corte de «SIN ENCHUFE» a «SIN CABLE»); la franja de
  subtítulos, limpia en el vídeo montado.
  Entregado el 24-12-2026: `out/carretera.mp4` (68,3 s, 1080 × 1920, 60 fps, −15,1 LUFS), `out/portada.jpg`, `out/miniatura.jpg` y `DESCRIPCION.txt`.
- **«VÉRTEBRA», la armadura que llega volando (`projects/armadura/`, entregada el 24-12-2026, pendiente del visto bueno de Javi: `out/armadura.mp4`, 40,5 s, 24 fps, −14,9 LUFS, portada, miniatura y `DESCRIPCION.txt`).** Javi: 45 s, sin voz (solo sonidos), fondo negro, luz blanca
  desde arriba, él de pie; el traje llega volando pieza a pieza, se abre, le encaja y se cierra; el casco se cierra sobre su cara y sale volando.
  - **Música (24-12, pedida al ver el vídeo: «que vaya de menos a más esa épica como de avengers»):** original, compuesta para el vídeo (`musica/partitura.py` + `mezcla.py` → `assets/musica/vertebra.mp3`), nace del acorde de los
    primeros clips, calla dentro del casco y estalla en el despegue: `out/armadura_musica.mp4` (−15,3 LUFS). Método para otros vídeos: `engine/MUSICA.md`. Pendiente de que Javi la oiga.
  - **Versión 2, la buena (24-12; Javi puso otros 5 $: «quiero que quede espectacular… que hay mucho dinero invertido»):** `out/armadura2.mp4`, 41,7 s, 24 fps, con música, portada `out/portada2.jpg` y miniatura `out/miniatura2.jpg`.
    Pedido: él levitando, dron que persigue al guante hasta que choca y se monta, piezas que chocan con chispas, la música de antes, cara abierta en el casco que se cierra, vuelo con impulso en las manos y «algo de kiria.ai»
    (rótulo de acero que se enciende letra a letra; es la única excepción a «sin marca en los vídeos»). Su referencia fue el cartel de una película: de él solo salen la postura de aterrizaje, el humo, la luz y el suelo agrietado.
    13 planos nuevos (`ia/claves_e.py`, `ia/video.py`), montaje a 96 pulsos por minuto en `ia/montaje2.py` + `ia/planos2.py`, chispas y luces en `ia/capas.py`, música versión 2 (`musica/partitura.py`, `assets/musica/vertebra_2.mp3`).
    Lo aprendido: `engine/FORMATO_IA_CINE.md`, «Acción y choques». **Gastado en total 9,76 $ de los 10 $** (quedan ≈ 0,22 $). Pendiente del visto bueno de Javi.
  - **Versión 3, sin cortes (24-12, gratis, con los clips ya pagados):** Javi: «algo igual pero sin cortes y sin caras exageradas mías» y «que no haya tantos cortes de vídeo, y cuando se cierre la máscara esperamos 2 segundos y muestras ya
    en interior». `out/armadura3.mp4`, 43,5 s: una cámara virtual que no para recorre todos los planos (`ia/seguido.py` + `ia/planos3.py`), sus muecas quedan fuera de cuadro, la máscara se queda cerrada 2 s (música alargada un compás:
    `assets/musica/vertebra_3.mp3`) y los planos muy de cerca se rehacen al doble (`ia/nitido.py`). Lo aprendido: `engine/FORMATO_IA_CINE.md`, «Una sola toma, sin cortes». Comprobado: 0 cortes, 0 parones, −15,2 LUFS, golpes donde estaban; sirven la portada y la miniatura de la versión 2. Javi pidió uniones que no se noten (versión 4). **A Javi no le gustan los cortes ni sus muecas: tenerlo en cuenta
    en el próximo vídeo desde los textos de los planos.** Una toma única de verdad, grabada de nuevo con la IA, costaría ≈ 5 $ (otra recarga); quedan ≈ 0,22 $.
  - **Versión 4, toda seguida (25-12, gratis, con los mismos clips):** Javi: «necesito que no haya cortes entre sesiones y que sea fluido, cuando empieza a volar que desaparezca del plano y luego se muestre en la estratosfera del
    planeta, y cuando llega el guante a la persona le toque el dedo, haya una chispa grande y empiece a colocarse, pero en transición». `out/armadura4.mp4`, 46 s (`ia/seguido.py armadura4` + `ia/planos4.py` + `ia/enlaces.py`):
    el guante le toca el dedo (rayos, chispa, se deshace y se monta en el brazo), la cámara le da la vuelta entre piezas en vez de cambiar de plano, al despegar se va por arriba y la cámara sube sola por las nubes hasta el planeta
    (`ia/planeta.py`), él llega desde el horizonte, se lanza y aterriza. Recortes de persona gratis en local (`ia/mate.py`), sonidos propios (`ia/efectos.py`) y música un compás más larga (`assets/musica/vertebra_4.mp3`).
    Lo aprendido: `engine/FORMATO_IA_CINE.md`, «Que no se note ni una unión». Siguen valiendo la portada y la miniatura de la versión 2. Gasto nuevo: 0 $. Comprobado: 1105 fotogramas, 0 cortes,
    0 parones, −15,1 LUFS, sonido en su sitio (1,5 ms) y todas las uniones miradas fotograma a fotograma. Entregada el 25-12; pendiente de que Javi la vea.
  - **Rechazado: el muñeco 3D** («Eso no es real… que no sea un maniquí»). El modelo de Blender (`blender/`) queda solo como referencia del diseño del traje.
  - **Decidido por Javi: «IA con mis fotos, sin grabarme»**, con Higgsfield. Sus fotos y su vídeo de 360° se suben SOLO ahí y solo para este vídeo; nunca al repo ni a otras máquinas.
  - **Diseño propio** (rojo metalizado + grafito/acero, mecánica plateada debajo, líneas de luz blanca, visera en banda). Nada del traje de Marvel: ni rojo y
    dorado, ni su máscara, ni el círculo del pecho, ni el nombre en pantalla. En la descripción y con la etiqueta de la red: hecho con IA.
  - **Pago de Higgsfield (consultado el 24-12-2026):** Javi no tiene cuenta y quiere gastar poco. La membresía de la web NO da acceso a la API; hace falta saldo
    aparte en la API (open.higgsfield.ai), por uso, recarga mínima 5 $. Kling 4.0 imagen → vídeo a 1080p ≈ 0,16–0,24 $/s; Kling Image 4.0 (editar) desde 0,063 $/imagen.
    **Precios reales de su cuenta (24-12, `/estimate`):** Kling Image 4.0 editar 2K 0,045 $; Kling 4.0 1080p 0,188 $/s; Kling 3.0 Pro 1080p sin sonido 0,096 $/s.
    Cálculo propio: prueba ≈ 3–4 $, vídeo entero ≈ 9–20 $ en total. `POST /estimate/<modelo>` da el precio exacto sin cobrar: **decirle el precio a Javi antes de cada gasto.**
  - **Usar Kling, no Seedance:** Seedance rechaza fotos con caras reales; Kling 4.0 suele aceptarlas (pruebas de terceros, sin confirmar por Kling).
  - API: `https://api.higgsfield.ai`, cabecera `Authorization: Key …` (clave ya guardada como secreto del entorno el 24-12; cliente en `projects/armadura/ia/hf.py`, con tope de gasto `TOPE`). La clave guardada como `api.higgfield.ai` está mal escrita y no se usa.
  - **Saldo cargado por Javi el 24-12 (5 $).** Al terminar el vídeo: que borre esa clave en el panel de Higgsfield (la pegó una vez en el chat) y deje la recarga automática apagada.
    Hosts añadidos al entorno con su permiso: `d3u0tzju9qaucj.cloudfront.net` (resultados), el S3 de subidas `fnf-api-input-prod-…` y `docs.higgsfield.ai`.
  - **Método que funciona (24-12):** (1) dos fotos clave por plano, la segunda pedida como EDICIÓN de la primera («Edit image 1. Keep exactly the same photograph… Only change…»): el encuadre coincide exacto
    y el plano entre las dos sale limpio, sin deformarse; (2) borrador con **Kling 4.5 Preview** a 480p (0,049 $/s; 1–3 min, en cola); (3) revisarlo por fotogramas (`tira`) y solo el bueno pasa a final con
    `finalize-draft` a 1080p (0,197 $/s, mismo movimiento). **Los planos sin foto final cambian las piezas de forma a partir de ≈ 3,4 s** (el gancho se corta ahí). `ia/video.py` guarda los textos.
  - **Imágenes:** Muse Image 2.0 (0,010 $) para componer: luz de cine y proporciones reales; Kling Image 4.0 (0,045 $) para la cara exacta (cabeza grande y luz plana si compone él). Fotos clave en
    `out/ia/` (no están en el repo; los textos sí, `ia/claves_*.py`): `g0_m` gancho, `c2_a → c2_finm` antebrazo, `c3_m` brazo derecho, `c4_ini` bota, `c5_a → c5_z` pecho, `c6_k → c6_fin4` casco.
  - **Textos:** lo que sale `nsfw` o `failed` no se cobra (a veces el filtro se equivoca: se redacta de otra forma, «se pone una manga protectora»); decir «una sola visera», «una sola pieza de cada»; nada de
    suelo «satinado» (sale tela). Error 500 al pedir: repetir la misma petición con su `Idempotency-Key` (lo hace `hf.py`).
  - **Vídeo a mitad de precio: Kling 3.0 Pro directo a 1080p, sin sonido (0,096 $/s)**, con foto inicial y final (`video.py pro vN`): misma calidad a la vista que borrador + final de Kling 4.5 (0,246 $/s). Es lo que se usa por
    defecto; los de 4.5 traen su propio sonido sincronizado (zumbido y clics, sin música). Suelen ir parados el primer segundo: se corta o se acelera en `montaje.py`.
  - **Todos los planos hechos con los 5 $** (gastado: 4,983 $): gancho `v1_b`, antebrazo `v2_f`, brazo `v3_p`, bota `v4_p`, espalda `v9_p`, pecho `v5_b`, casco `v6_b`, dentro del casco (dos fotos, `dentro.py`), traje completo `v7_p`, despegue
    `v8_p` y vuelo `v10_p`. Fotos clave que faltaban en la lista: `c3_m → c3_fin`, `c4_ini → c4_fin2`, `c9_a → c9_z`, `c7_ini → c7_fin`, `c8_ini → c8_fin`, `c10_ini → c10_fin`, `c11_ini`/`c11_fin`.
  - **Nitidez gratis para los borradores a 480p (`detalle.py`):** el detalle fino (pelo, poros, tornillos) se saca de las fotos clave en 2K y se coloca en cada fotograma con flujo óptico, solo donde coinciden. Evita pagar el final (≈ 3 $).
  - **Plano casi gratis con dos fotos (`dentro.py`, 0,02 $):** misma foto con la luz apagada y encendida + parpadeo de luz + avance de cámara con profundidad. Sirve para caras quietas, objetos y encendidos.
  - **Montaje (`montaje.py`):** 24 fps (cine), sin texto (la frase tapaba el casco), un sonido de la biblioteca por encaje, sacudida de cámara en cada golpe, −15 LUFS; al final entra en la luz de la visera y vuelve a empezar.
- **«El niño del molino» (`projects/molino/`, 20-12-2026; William Kamkwamba, Malawi 2002), formato historia real (`FORMATO_HISTORIA_REAL`).**
  Javi eligió «el del niño» (historia que despierte sentimientos), aprobó el guion de 11 frases y mandó su MP3 (Danny v4): «Que sea guapo y
  súper realista pero tarde poco poco»; después: «que sea realista, y las figuras no se atraviesen entre sí». Escena three.js con el kit de
  realismo (HDRI `qwantani_dusk_2`, PBR y modelos de Poly Haven): torre de troncos, bici sin rueda delantera con las aspas de PVC en el plato,
  cadena, rueda, dinamo que se abre (imán dentro del cobre), electrones por el cable hasta la casa, la familia de espaldas bajo la bombilla,
  biblioteca con el libro que se despliega en un molino de papel, escenario de 2007 («I TRY... AND I MADE IT.» en 3D) y el libro que se
  encoge hasta un móvil. Planos y tiempos en `web/planos.js` (la escena va con el reloj de la voz); montaje `compose_molino.py`; portada
  `portada.py --render`; render `render_final.sh` (4 procesos aquí, ≈ 1,7 s por fotograma, ≈ 1,5 h para 3.185; sin máquinas de ayuda).
  Lecciones: (1) **nada de `scene.background` con la foto del cielo** (three r170 + SwiftShader): con la sombra de la luz puntual (bombilla)
  en el mismo fotograma, el fondo salía como una «caja» marrón o de madera (sin esa sombra, o sin fondo, desaparecía). Arreglo: **cielo propio**
  = esfera con `ShaderMaterial` que lee la foto por dirección (`gl_Position = p.xyww`, `BackSide`, `renderOrder −1000`), girada con Ry(−rot) como
  three (`backgroundRotation.y`); el horizonte del suelo, con el mismo giro. (2) **Con estela de movimiento, el plano se elige con el CENTRO
  del obturador** (`window.T_CENTRO` en `renderAt`, `dirige` en `planos.js`): si no, cada corte que cae justo en un fotograma mezcla los dos
  planos (22 en este vídeo) y el fotograma 0 mezclaba el último plano (subfotogramas en t < 0). (3) Que nada se atraviese: montón de chatarra
  colocado a mano con los contactos calculados (tangencias), lejos de las patas de la torre; los troncos, tumbados en el suelo antes de
  levantarse; la bobina en dos medias coronas (la de la cámara se desvanece para ver el imán); planos muy cerca de piezas pequeñas (biela,
  poste) se leen mal: mejor un movimiento de cerca a lejos. (4) Las comprobaciones de antes de entregar sirvieron: `saltos.py` encontró las
  aspas pasando por delante de la cámara en el plano de la rueda cada ≈ 0,3 s (arreglo: la cámara al otro lado, el de la dinamo, con las aspas
  por detrás) y `brillo.py` (de `projects/nvidia_espacio/`) 11 fotogramas negros al entrar en «2007» (el título y la etiqueta entran antes).
  Tras cambiar un plano, borrar solo sus fotogramas y lanzar `A=… B=… bash render_final.sh` por tramos (SKIP=1 salta los demás).
  Entregado el 20-12-2026: `out/molino.mp4` (53,1 s, 1080 × 1920, 60 fps, −15,2 LUFS), `out/portada.jpg`, `out/miniatura.jpg` y `DESCRIPCION.txt`.
- **«El volante sin barra» (`projects/volante/`, guion del 16-12-2026; «steer-by-wire» del nuevo Mercedes EQS).** Datos (Notion, captura
  del 15-12 a las 20:33): **el motor de 13 kilos es el mejor de diciembre con mucha diferencia: 231.988 visualizaciones en 83 h** (3.109 a las
  11 h → 211.261 a las 35 h; sigue sumando ≈ 4.900 cada 12 h; 79 % pasa de 3 s; 1.617 compartidos), frente al ABS 77.011, el Tourbillon
  17.961 y la Luna 10.371. Las carreras «por dentro» siguen sumando solas (Derecho 1,09 millones, +2.388 en 12 h; Industrial 728 mil,
  +3.329). Se le propusieron el turbo eléctrico, la batería de 36 s y el airbag; 👤 **Javi (16-12): «algo innovador, tecnológico»** →
  la dirección sin barra del EQS (opción desde 2026, de ZF): pieza nueva, por dentro, con «tú» y con miedo que resolver («¿y si falla?»).
  Guion de 10 frases y 123 palabras (≈ 52 s) con tres ideas: la barra de siempre → ya no existe; el volante es un mando, un ordenador y un
  motor en las ruedas; todo doble y, si fallara todo, gira con las ruedas de atrás y frenando cada rueda (Mercedes). Plan de imagen con
  «LO NUNCA VISTO» por frase en `guion.txt` (estudio negro del motor; la señal como pulsos de luz por un cable: el hilo del vídeo). Fuentes en
  `FUENTES.md` (las webs de Mercedes no abren desde aquí).
  **Voz (17-12):** Danny v4 de ElevenLabs, 45,7 s (Javi quitó «Al final te lo digo», como en los otros guiones de coches) →
  `ajustar_voz.py` + `tiempos.json`; FIN 46,55 s (2.793 fotogramas a 60 fps). Escena: `web/planos.js` (las claves de cámara, las marcas
  de cada suceso y la cola fundida con el fotograma 0), `web/piezas.js`, `web/coche.js`; la luz HDRI se baja con `preparar.py`. Render
  solo en esta máquina (`render_final.sh`, 3 procesos a PR 1): ≈ 1,1–1,2 s por fotograma, ≈ 55 min el vídeo entero; no hicieron falta
  máquinas de ayuda. Montaje: `compose_volante.py` (Impact 96 en y = 1430 con `seguido=True`; sin subtítulo para «menos de media vuelta»
  porque la escena ya escribe «MEDIA VUELTA» y «170°»; efectos solo de la biblioteca, uno por suceso). Portada: `portada.py --render`.
  Lecciones: (1) **cámara con cúbica monótona** (Fritsch–Butland por coordenada, `claveMono` en `planos.js`): la Catmull-Rom se pasaba
  de largo en los tramos quietos (entre dos claves casi iguales la cámara hacía una barriga de hasta 0,35 m). (2) Las ruedas «en penumbra» seguían
  brillando por el reflejo especular del neumático: `MeshPhysicalMaterial` con `specularIntensity` escalado como el color. (3) En el
  gancho, la rueda de enfrente se esconde (escala de `piv`) en vez de encuadrar alrededor de ella, y crece al pasar al coche. (4) Con
  esta cadena de audio la mezcla salía a −15,7 LUFS: `volume=1.6dB` → −15,0 (pico −2,2). (5) Portada con otra cámara: `CAMS` por
  `LABINIT` y las ruedas de atrás ocultas por `EVAL` (con la cámara más atrás asomaban cortadas por el borde). (6) `RACHAS=1 brillo.py`
  sobre el vídeo ENTERO sacó el apagón de la frase 9 («si fallara todo»): exposición −62 % → 58 fotogramas con media 2,4–6 (≈ 1 s casi
  negro). Con −20 % (media 6,4–9,1) el apagón se entiende igual porque se mueren las luces de los cables, los chips y la batería; se
  rehicieron solo esos 80 fotogramas (≈ 1,5 min). Calibrar el brillo a PR 1: a PR 0,25 la media sale mucho más alta. (7) **Dos palabras
  clave seguidas no se separan nunca** (`subs.py` no corta dentro de un grupo de claves, ni en un «?»): «fiarías?» + «Mándaselo» juntaba
  dos frases en un subtítulo de dos renglones → «fiarías» en blanco. Al elegir las claves, que no queden pegadas a ambos lados de un punto.
  **ENTREGADO el 17-12 a las 15:15 UTC** (`out/volante.mp4`: 46,55 s, 2.793 fotogramas, 1080 × 1920, 60 fps, −15,0 LUFS, pico −2,2 dBFS,
  32 MB) + portada («MERCEDES HA DESCONECTADO EL VOLANTE DE LAS RUEDAS · ¿Y SI FALLA?») + miniatura 4:5 + `DESCRIPCION.txt` (larga,
  TikTok y notas). Comprobaciones: 0 saltos en 2.792 pasos; una sola racha «oscura» (22,2 s, 14 fotogramas: el vuelo al asiento con el
  volante y el cable encendidos, no es negro); el bucle enlaza (último → primero 1,34, como un paso normal). Javi no llegó a contestar
  si abrir máquinas de ayuda: no hicieron falta.
  👤 **Javi (17-12, tras la v1): «Hay varios parones en el video, y cuando muestres el volante, pon dos ruedas y hazlo mas profesional, mas
  real, que se vea el volante perfecto».** **Versión 2:** (a) silencios entre frases de 0,45–0,8 s (`ajustar_voz.py`) y la escena con
  su reloj de antes: `reloj.py` → `web/reloj.json` lleva cada segundo del vídeo a su segundo de la escena por tramos (cúbica con la misma
  pendiente en los bordes: sin saltos; en los silencios la escena va hasta 3 veces más rápida); 42,05 s, 2.523 fotogramas. (b) **La cámara
  va con el reloj del VÍDEO** (las claves siguen en segundos de la escena y `aVideo()` las pasa al vídeo): con el reloj de la escena los
  vuelos dentro de un silencio acortado eran latigazos (la cola, 15,7 m/s). Aun así, las claves que caen en un silencio quedan pegadas en
  el vídeo: **repartirlas por igual en tiempo de VÍDEO** (de la 4 a la 5, la vuelta por encima del volante pasó de 350°/s a 112°/s; de la 6
  a la 7, de 161°/s a 105°/s). Antes de renderizar, medir la cámara fotograma a fotograma en tiempo de vídeo (m/s y °/s) y mirar los picos
  que no estaban en la v1. (c) Volante nuevo tipo «yoke» del EQS (aro de cuero con pespunte, banda de aluminio, airbag, botones táctiles
  en los radios); las levas parecían orejas: fuera. (d) Gancho con perspectiva forzada: el volante flota a 2,7 m de la cámara y el eje a
  7,5 m → el volante grande arriba y el eje ENTERO con las dos ruedas abajo; la cámara avanza por su propio eje (sin paralaje). (e) **Nunca
  cruzar la cámara con algo que vuela**: en el paso del gancho a la frase 3 la cámara atravesaba el volante; se arregló con una clave que
  se aparta y un solo suavizado (`eio` sobre `sm` llegaba a 4,5 veces la velocidad media). (f) El corte de la frase 8 (`corteMat`) con
  `>` y no `>=`: dejaba puntos de luz en la rueda. (g) En un plano abierto, las ruedas de atrás, o enteras o fuera (nunca a medias por el
  borde); en la frase 7 la cámara sigue un poco a la izquierda: más al centro asoma cortada la rueda izquierda. (h) Los planos que se
  quedaban quietos (frases 5, 7 y 8) se mueven despacio: empuje, alejarse o un giro de ≈ 12°.
  👤 **Javi (17-12, al ver las fotos de la v2): «Un poco mas vistoso todo».** **Versión 2b** (`LOOK` en `web/main.js`, `web/estudio.js`):
  luces de color (contraluz azul, clave cálida, la del suelo violeta; exposición ×1,15, florecido ×1,6), tiras del entorno de colores
  (los reflejos de las llantas salen violeta y azul), pinzas de freno rojas lacadas, la señal y las líneas del coche en cian y, sobre todo,
  **el fondo ya no es negro**: una cúpula con un halo azul/violeta justo en el horizonte (el color cambia despacio al girar la cámara) y el
  suelo que se tiñe del mismo color a lo lejos. Lecciones: (a) el halo va en la dirección vista DESDE LA CÁMARA (si no, en los planos bajos
  queda una franja negra entre el suelo y el halo); (b) el suelo muy grande (240 m) y con bruma a lo lejos, y la cúpula igual de clara por
  debajo del horizonte: el plano lejano (60 m) corta el suelo antes del horizonte y en los planos altos quedaba una raya oscura; (c) lo que
  tiene que ser oscuro (el apagón de la frase 9) apaga también el halo (`ambiente(t, r, giroLuz, fondo)`), si no el apagón no se lee.
  **ENTREGADA la versión 2 (con el look 2b) el 17-12 a las 19:50 UTC** (`out/volante.mp4`: 42,05 s, 2.523 fotogramas, −15,0 LUFS, pico
  −2,2 dBFS, 32,7 MB; render en esta máquina con 3 procesos, 57 min a 0,74 fotogramas/s) + portada y miniatura con el look nuevo.
  Comprobaciones: 0 saltos en 2.522 pasos; ninguna racha negra ni oscura (la v1 tenía una de 14 fotogramas); brillo medio 21 (mín 10);
  el bucle enlaza (último → primero 1,85, como un paso normal).
  Ojo: la captura de métricas de las 08:33 del 16-12 no llegó a Notion (la tarea se lanzó, pero no escribió filas).
- **«El ascensor de Otis» (`projects/ascensor/`, guion del 7-12-2026): Javi (6-12): «Vamos con el siguiente y por favor perfecto que sea
  de enganche que no puedas parar de verlo vamos a cambiar los inicios».** Tema: la idea recomendada que quedaba del 6-12 (quedan la primera
  radiografía y el código de barras). **Inicio nuevo** (`engine/HOOKS.md`, «Inicios nuevos»), sacado de Metricool del 7-12 («Reel Skip
  Rate», gente que desliza antes de 3 s): ABS 26,1 % (acción en marcha + «tú»), debate 30,3 %, Niágara 34,5 % (empezaba por el principio, «De
  niño…»), 29N cap. 0 35,5 %, elecciones 38,2 %, cámara 39,5 %, Lotería 46,5 %; la Luna aún no salía en Metricool. Media de reproducción: ABS 23 s,
  Niágara 24 s, cámara 19 s, Lotería 18 s. → la historia empieza por su segundo más peligroso, ya en marcha: «Este hombre ha pedido que le
  corten la cuerda.» + «Si sale mal, se mata delante de todos.» (Otis en la plataforma a ≈ 9 m, el hacha bajando, la multitud abajo); se
  congela cuando el hacha toca la cuerda y se rebobina a 1852 (fábrica de camas de Yonkers) → el freno por dentro (la cuerda tensa curva
  un muelle de carro que esconde dos garras; si se rompe, el muelle se estira y las garras se clavan en los dientes de las guías) → «1854.
  Ahora sí: cortan la cuerda… cae unos centímetros… y se para» → «Todo a salvo, caballeros» → hoy: varios cables, cada uno podría
  sostenerlo solo, y si se rompieran todos, el paracaídas (cuñas que muerden las guías, lo dispara el limitador de velocidad) → «Mándaselo
  a quien sube andando por miedo al ascensor». 11 frases, 149 palabras dichas, plan de imagen con CLAVE/RELLENO y el inicio segundo a
  segundo en `guion.txt`, fuentes en `FUENTES.md` (las webs no abren desde aquí: fragmentos del buscador).
  **En marcha (7-12)**: voz de Javi (ElevenLabs «Danny», 52,94 s con la cola, dice la última frase) → `tiempos.json`, `marcas.py` →
  `web/historia.js` (12 planos), encargo de las piezas en `web/PIEZAS.md` (palacio, fábrica, freno en estudio blanco, ascensor de hoy y el
  módulo `gente.js` de las personas de 1854; cinco subagentes a la vez; el límite de 5 h los paró a las ≈ 10:30 UTC y se reanudaron con
  SendMessage). Montaje `compose_ascensor.py`: biblioteca del canal + sintetizado lo que falta (multitud que murmura y aplaude, cuerda que
  cruje y se parte); el ambiente del palacio a cámara lenta es UNA tira continua (`cama_palacio`): el gancho usa su final y el plano final
  el trozo de antes → el bucle suena sin costura. La clave de ElevenLabs sigue sin llegar (401): sin efectos nuevos.
  **Javi (7-12): «Usa todas las máquinas que necesites»** (se usan las 2–6; la 1 sigue sin usarse) **y «que se vea el vídeo muy fluido, que
  no haya cortes de cámara al cambio de plano»** → regla nueva en `engine/REGLAS.md` (regla 4): una sola cámara continua por escenario y,
  entre escenarios, cortes escondidos en movimiento (tapado por algo oscuro o por polvo, misma dirección al destapar); tabla de límites en
  `web/PIEZAS.md`.
  **Piezas terminadas (7-12, ≈ 16:50)**: gente, fábrica, freno, ascensor de hoy y **el palacio (imagen definitiva = la de 734fc05e**; su
  subagente lo confirmó con la copia de trabajo igual y solo siguió midiendo velocidad). Render a 60 fps repartido en las máquinas 2–6
  (`render_chunk.sh`, ramas `render-ascensor-f1…f10` y `p1…p7`; tardan ≈ 2–5 min por trozo de 50–370 fotogramas) y recogido con
  `fetch_all.sh`. Límites revisados: 3–4 fotogramas oscuros en movimiento, salvo el final del ascensor de hoy (≈ 50,4–50,82 s), que se
  oscurecía 0,45 s con 14 fotogramas casi negros → se acorta a 4–6 (regla de Javi: nada de fundidos).
  **Lecciones del render y el montaje (7-12)**:
  - **Oscuro en movimiento ≠ corte escondido**: medir el brillo medio de cada fotograma en los límites. Subir hacia lo oscuro en 0,45 s se
    lee como un fundido aunque la cámara se mueva. Lo que funciona es una «tapa»: algo negro a ≈ 20 cm del objetivo, con el borde suave, que
    cruza el cuadro en 3–4 fotogramas (`ascensor.js`, plano «cierre»). Un objeto del decorado a 3–4 m tarda más de 1 s en cruzar.
  - **Máquinas de ayuda**: rapidísimas (2–5 min por trozo). Se niegan, con razón, a renderizar una pieza si el último commit no dice que
    está terminada: escribirlo en el mensaje del commit ANTES de mandarles el trozo. Un trozo por máquina, y la que acaba primero se lleva
    el siguiente (o dos encadenados con `&&`).
  - **`fetch_all.sh` solo añade los fotogramas que faltan**: para repetir un tramo, apartar antes sus fotogramas (`out/viejos/`) y volver a
    lanzar `fetch_all.sh` (monta solo cuando están todos).
  - **Texto escrito en la escena = sin subtítulo** también para fechas y lugares («NUEVA YORK · 1854» → fuera el subtítulo «1854.»).
  - **Pendiente para `gente.js`** (lo pidió el subagente del palacio): crinolinas que desde arriba parecen bolas lisas de colores vivos →
    campana con pliegues y colores apagados; botas de plástico brillante → cuero mate; la mano de maniquí del ayudante; mezclar 0,2–0,3 s al
    cambiar de modo («mirar» → «susto», «aplaudir» → «sombreros»); caras de máscara incluso a 3–6 m. Y en `main.js`, el camino `sat`
    (desaturar) cuesta ≈ 0,5 s por fotograma: podría ir en una pasada sin MSAA.
  **ENTREGADO (7-12, ≈ 17:30 UTC)**: `out/ascensor.mp4` (52,93 s, 1080 × 1920 a 60 fps, −15,0 LUFS, pico −2,2 dBFS, 0 saltos en `saltos.py`,
  bucle exacto: el plano «final» llega al primer fotograma), `out/portada.jpg` y `out/miniatura.jpg` (Otis grande en la plataforma a
  1,35 s con el hacha levantada encima; «HA PEDIDO QUE LE CORTEN» y «LA CUERDA» más grande, en amarillo) y `DESCRIPCION.txt`. Hora
  propuesta: martes 8-12 (festivo) a las 10:00. **Mirar en Metricool su «Reel Skip Rate»** (gente que desliza antes de 3 s) frente al
  26,1 % del ABS y el 34,5 % del Niágara: es la prueba del inicio nuevo (el clímax primero, congelado y rebobinado).
  **Resultado (Metricool, 10-12): no funcionó** → ascensor 37,8 % (3.032 visualizaciones, 22,8 s de media) frente a ABS 26,2 % (74.063
  visualizaciones, 121 guardados, 208 compartidos: el mejor del mes con mucho), Luna 25,5 % (5.906), Niágara 32,1 % (8.121), cámara
  40,1 % y Lotería 46,5 %. Apuntado en `engine/HOOKS.md`. El 10-12 aún no estaban subidos ni la sentadilla ni el Tourbillon.
  Idea para otro vídeo con este inicio: Betty Lou Oliver (28-7-1945), la ascensorista que cayó 75 pisos en el Empire State después de que
  un bombardero B-25 chocara contra el edificio, y sobrevivió (Guinness: la caída en ascensor más larga sobrevivida).
- **«Lotería de Navidad: ¿cuánto te devuelve de verdad tu décimo?» (`projects/loteria_navidad/`, 1-12-2026): elegida por Javi** entre cuatro ideas
  (coche que cae al agua, motor de avión, robo de Amberes, lotería). Guion de 9 frases (140 palabras, ≈ 48 s) con fuentes en `FUENTES.md`: 205 series
  y 4.100 millones de emisión en 2026, 70 % a premios (2.870 M€), el Gordo 400.000 € por décimo con 72.000 para Hacienda (20 % de lo que pasa de
  40.000), 15.304 premios por serie (85 de cada 100 décimos sin nada), y dos cálculos propios: comprarlo todo pierde 1.416,55 millones y cada décimo
  devuelve de media 13,09 € de 20. La parte que no va a premios se dice «se queda en Loterías, que es del Estado» (la comisión del vendedor, 4 o 4,5 %
  según la fuente, no se dice). Sin logotipo de Loterías ni el diseño real del décimo. Voz de Javi recibida (48,8 s; no dijo «Al final te lo digo»).
  Primer vídeo con `engine/REFERENCIAS.md`. Todo en un teatro (`21_stage.js`: telón, embocadura dorada, lucecitas, focos fijos y `stageLook(k, L)`, que
  con L baja apaga focos, reflejos y la luz «a mano» de los papelitos = transiciones por oscuridad). Piezas hechas con 3 subagentes en carpetas aparte
  (`web_bombo/`, `web_tickets/`, `web_coins/`, fuera de git): `22_bombo.js` (bombo, bola 07421 a la copa, mar de 100.000 bolas trazado por rayos con una
  de oro, el Gordo en su pedestal), `23_ticket.js` (décimo propio, montaña de 9.500, nieve, 2.050 copias, cuadrícula 10 × 10), `24_coins.js` (moneda de
  1 € de diseño propio, mesita, pila, 14/6, se deshacen 7, vuelan 13), `25_crowd.js` (patio de butacas con muñecos y el foco que elige a uno).
  Historia en `32_beats.js` (B1–B10) y cámara en `31_camera.js`, con 4 cortes bajo fundido a negro corto (`fillAt`, `prevT` no cruza cortes).
  Fotogramas de estilo enviados a las 23:22 UTC (`out/estilo/`). Lecciones: (1) **un subagente se quedó 40 min esperando un permiso** (un heredoc con
  `${…}`): pedirles editar con Write/Edit y no meter `$`/comillas raras en `bash -c`; (2) **el desenfoque (dof) emborrona los rótulos** porque no escriben
  profundidad: `depthOnly()` (copia que solo escribe profundidad donde la letra es opaca); (3) **el texto 3D con Inter-Black.otf salía roto**: las OTF
  (CFF) llevan los contornos al revés → `TTFLoader.reversed = true`; (4) `toLocaleString('es-ES')` no pone punto en 4 cifras («2050») → `euro()` con
  regex; (5) las etiquetas «• NOMBRE» cortaban textos largos: lienzo de 1,8 × 0,3; (6) `bump`, `rigAt` ya existían en el motor: comprobar nombres
  con `node --check` del scene.js unido; (7) letreros pegados a la cámara: `camSign(m, grados, dist, ancho)`. **3-12: Javi dijo «el de la lotería ya está
  hecho»** (ya tenía la descripción y la miniatura): el render final de 60 fps se paró con 2.529 de 2.927 fotogramas en `out/frames`; si algún día hace
  falta, `bash render_final.sh` (salta los que ya existen) → `compose_loteria.py` → `engine/saltos.py`.
- **«Así funciona: el chip» (`projects/chip_euv/`, 1-12-2026): la máquina EUV de 350 millones. ENTREGADO a las 19:12 UTC.** Javi lo eligió entre cinco ideas («algo muy
  demandado… lento y perfecto»), pidió 45 s y el precio en el gancho («Trescientos cincuenta millones de euros: eso es lo que cuesta esta máquina…»), y al
  mandar su voz: «paso a paso de forma progresiva… la distancia de cámara justa con la vista humana… las cosas se van transformando realmente, el móvil
  como uno de verdad… trabajar en tonalidades oscuras… puedes tardar mucho más con tal de que salga perfecto» y «despacio… la velocidad precisa para que
  las personas lo vayan entendiendo mientras ocurre». Una sola toma con transformaciones (máquina y contador del precio → ventanilla → gotas → las gotas
  forman el móvil → rayos X y chip → arena → crisol → lingote → hilos que lo cortan en obleas → láser y plasma a cámara lenta → espejos → Alemania y
  «0,1 mm» → capas → transistores → chip sobre la uña → la máquina se monta → 250 cajas → móvil). 46,5 s, 2.789 fotogramas a 60 fps. Piezas en `web/src/`
  (`21_phone.js` móvil real, `22_machine.js`, `23_silicon.js`, `24_euv.js`, `25_chip.js` y `26_mirrors.js` hechos con subagentes, `27_crates.js`,
  `30_story.js`, `31_camera.js`). Render: aquí y las 6 máquinas (`render-e14-*`). Lecciones: (1) **un reinicio de la sesión mató el render bueno y no lo
  vi en 7 horas** → regla en «Render en varias máquinas»; (2) **antes de entregar, buscar saltos en los fotogramas finales** (diferencia con el siguiente
  > 3 × la de los vecinos): la vista previa pequeña escondía 8 (cosas que aparecían o cambiaban de luz en un fotograma: la mesa del estudio dentro de la
  cámara de vacío, el cambio de juego de luces entre tramos, el crisol, el lingote cambiado por obleas, 3 fotogramas de la pared de la máquina porque
  `where` y `slow` cambiaban 0,05 s separados, la torre de espejos). Arreglos que sirven siempre: `rigMix` (mezcla dos juegos de luces), fundidos por
  opacidad con los materiales transparentes DESDE EL PRINCIPIO (cambiar `transparent` en marcha necesita `needsUpdate`), cambio de sitio en un momento
  oscuro (`dk`, en la pausa entre frases) y los mismos tiempos para lo que va junto. Se rehicieron solo esos tramos (6 máquinas + aquí, `render-e15-*`,
  ≈ 10 min); (3) **las máquinas de ayuda guardan sus fotogramas viejos y `render_chunk.sh` salta los que existen**: la 1 devolvió el tramo 422–463 sin
  rehacer (se vio porque eran idénticos byte a byte a los viejos) → ahora `render_chunk.sh` borra sus fotogramas si cambió `web/src`; (4) el subtítulo
  del primer segundo tapaba el contador del precio → el primer trozo va más abajo (`SUB_Y0`); (5) en los reemplazos con Python, un comentario `//` en
  medio de una línea se come el resto («Unexpected end of input»): pasó dos veces. Portada: «ESTA MÁQUINA / CUESTA» y debajo el letrero de neón
  «350.000.000 €» de la propia imagen.
- **«29N: ¿y ahora qué?» (`projects/elecciones_29n_ahora/`, 30-11-2026, el día después de las generales): ENTREGADO a las 23:05 UTC.** Javi: «el vídeo
  de hoy va a ser sobre las elecciones, ha ganado el PP, qué pasa ahora»; al ver el primer guion (los pasos de la investidura: 23-12, el Rey, 176 / mayoría
  simple, dos meses; guardado en `v1/`) pidió «más corto… no expliques eso, sino qué va a pasar cuando gobiernen PP y Vox, qué hará Pedro Sánchez».
  Guion de 8 frases (44,3 s): Sánchez dimite como líder del PSOE (gestora, no recoge el acta, sigue en funciones), PP 132 + Vox 52 = 184 (escrutinio
  provisional del Interior, 99,8 %), las promesas de cada uno con las palabras de su programa (de los capítulos del PP y de Vox), «qué se cumple dependerá
  del pacto» (Abascal aún no dice si quiere ministros). Escena hecha sobre la del capítulo de Vox (mismo plató y fotos): `35_chapter.js` nuevo (el rótulo
  «SECRETARIO GENERAL» cae con «dimite», hemiciclo de 350 escaños dibujado en la pantalla grande con la raya de 176 —`wallDraw` admite `hemi`, `maj`,
  `big`, `pillY`—, haz de luz de Vox al PP, nómina, cesta, niños, avión, podio, silla con «?», cartel de la gestora, acta y reloj de arena). Render: aquí
  y las 6 máquinas (`render-e13-*`; a las que acababan antes se les dio el final del trozo de aquí, que era el más lento: ≈ 0,24 fotogramas/s aquí frente a
  ≈ 0,6 por máquina de ayuda). Lecciones: (1) al copiar un proyecto, cambiar la página por defecto de `capture.mjs` (`PAGE`), que apunta al proyecto
  original: la primera prueba salió con la escena de Vox; (2) **el disco se llenó** (100 %) y el montaje se quedó colgado: borrar `out/frames` de vídeos
  ya entregados (se recuperaron 6 GB); (3) Javi pidió deshacer los tres archivos de la escena y luego eligió recuperarla: estaba en el último commit
  (`git checkout HEAD -- …`). Portada: «SÁNCHEZ DIMITE / PP + VOX: 184 / ¿QUÉ TE CAMBIA?» sobre las cuatro pantallas y el hemiciclo.
- **«¿Y si tu dinero caducara?» (`projects/dinero_caduca/`, 28-11-2026): la idea 1 de cinco «¿Y si…?».** Javi pidió el estilo: «mucho flujo óptico,
  muñecos blancos, fondo negro, tonalidades grises, que destaquen las cosas y la cámara siga la importancia, bien enfocada, a una distancia justa
  humana, ni tan cerca ni tan lejos»; luego «Corto 45 segundos» y mandó su voz (ElevenLabs, Danny v4). Historia real: Wörgl (Austria, 1932), billetes
  que perdían un 1 % al mes si no se les pegaba un sello; pasan de mano en mano, calles, alumbrado y puente, el paro baja un cuarto (en Austria sube un
  20 %), el banco central lo prohíbe en 1933; cierre con la inflación de hoy, «¿Ahorrar es bueno para ti… y malo para todos?» y «Mándaselo a quien lo
  guarda todo debajo del colchón». 43,6 s, 2.613 fotogramas a 60 fps, un solo corte (en «Hoy»). Piezas: `30_world.js` (vacío negro + pueblo tirolés
  con río, plaza, iglesia y montañas), `31_bill.js` (billete con sus 12 casillas, sombreador que lo deshace desde los bordes soltando polvo de luz,
  sello de goma, sello gigante «VERBOTEN 1933»), `32_bridge.js` (puente que se monta por piezas), `33_people.js` (blanco el que tiene el billete,
  grises los demás: `tone`), `34_story.js` (tiempos sacados de las palabras de la voz), `36_act.js` (cadena de mano en mano, banco, parados de
  Austria, colchón), `37_camera.js` (la cámara sigue un camino SUAVIZADO del billete —gaussiana de 0,22 s— más desplazamientos por claves; así no da
  tirones en los pases de mano). Montaje `compose_dinero.py`: subtítulos Impact con palabras clave en color y efectos solo de la biblioteca. Javi vio
  la vista previa y dijo «Rápido» → render en 7 máquinas (aquí 0–333; las seis de ayuda 333–2.613 en tramos de 380, ramas `render-e12-1…6`;
  `fetch_all.sh` recoge y monta solo). Lección: **el «VERBOTEN» del sello salía boca abajo** (la cámara lo mira desde abajo y desde el sur) y no lo vi
  en la vista previa pequeña: revisar a tamaño grande los textos de los planos clave ANTES del render bueno. Se arregló girando el lienzo 180° y se
  rehicieron solo las máquinas 4 y 5 (`fetch_all.sh` exige el commit del arreglo en esas dos ramas). Portada: `portada.py --render` con cámara propia
  (más atrás, para que muñeco y billete quepan en el 4:5) y el enfoque fijado redefiniendo `dofAt` con `EVAL`. **Entregado el 28-11 (19:30 UTC)**: 43,6 s, 2.613 fotogramas, 1080 × 1920, 60 fps,
  −15,0 LUFS, 17 MB. Render total ≈ 25 min (las máquinas de ayuda tardaron 17–21 min cada una con 380 fotogramas; el montaje, 2 min con el preajuste
  «medium»). Javi pidió «rápido» varias veces y avisó de que «no va a dar capacidad»: con prisa, mandar portada y descripción mientras se renderiza y
  dejar que `fetch_all.sh` monte solo, sin gastar turnos esperando.
- **«El efecto dominó» (`projects/domino/`, 28-11-2026), formato «Metáfora visual». NO LE GUSTÓ (frío); el render bueno se paró.** Javi, al ver «La sombra»: «No me gusta nada, de otra forma algo
  dinámico con mucho movimiento constante por favor no parado un video movido». 21,5 s sin voz, en blanco y negro: suelo negro brillante con reflejo
  (copia boca abajo de las fichas bajo un suelo algo transparente: el `Reflector` de three.js no va con el búfer de profundidad logarítmico), una mano
  de arcilla suelta para el primer plano (yema en el origen del grupo), 19 fichas de 1,5 cm a 12 m (×1,45; Whitehead 1983: una ficha tumba a otra
  ≈ 1,5 veces mayor) con **física simulada al arrancar** (`30_domino.js`: giro sobre el canto, empuje y apoyo en la siguiente; 1/2400 s) y **cámara lenta
  variable** (`WARP`: la cadena real dura 3 s; en el vídeo, 13,9 s hasta la última y 2,6 s su caída). Cámara: primer plano del dedo → corre con la ola a
  una distancia proporcional a la ficha que cae, cambiando de lado y de altura (`CB`), → la gigante cae vista desde abajo y de lado → sube y vuelve volando
  hasta detrás de la persona. Lecciones: (1) el bisel de `rboxM` agranda la caja: colocar por `boundingBox` y poner los puntos delante de ella (si no, la
  textura queda dentro y no se ve); (2) un suavizado con índices no enteros dio `NaN` y la cámara se quedó en negro; (3) `lightsAt` del proyecto acerca la luz
  según la escala (sombras bien de 1,5 cm a 12 m); (4) en la sombra del suelo, con fichas tan pequeñas, el `bias` va en −0,00002. Antes del render bueno se
  le mandó una vista previa a 30 fps (`out/vista_previa.mp4`).
- **«La sombra» (`projects/la_sombra/`, 28-11-2026), formato «Metáfora visual». NO LE GUSTÓ (muy quieto).** Javi, al ver «Empieza torcido» v2: «Cambia de tema no me gusta nada,
  más despacio más largo y mejor hecho». Se le propusieron tres temas (la sombra, las raíces, el círculo de luz) y eligió **la sombra**. 21 s sin voz, en
  blanco, negro y grises: habitación a oscuras, pared de yeso (textura con grietas), suelo de hormigón y un farol con vela en el suelo (foco con sombra
  en la llama, 2048, hacia la pared; luz puntual baja para el suelo; parpadeo de la llama que hace temblar la sombra). Él (maniquí gris claro) está entre
  el farol y la pared: su sombra mide ≈ 9 m (física real: escala = distancia farol–pared / distancia farol–él); se sobresalta, retrocede dos pasos (la
  sombra crece y se sale del plano), se encoge tapándose la cabeza y tiembla, se calma, respira, avanza (primer paso con duda) y la sombra encoge con
  cada paso; al llegar, gira hacia la pared y la toca: su mano y la de su sombra se juntan. Andar nuevo sin pies que patinen (`23_walk.js`: la fase sale
  de la distancia andada, zancada 1,05 m × amplitud) y posturas de miedo (`poseCower`, `poseStartle`, `shake`, `breath`). Frase en dos líneas:
  «DE CERCA, EL MIEDO / ES DE TU TAMAÑO.». Sonido: pasos calculados con la misma curva que la escena (`compose_sombra.py`), corazón rápido → lento,
  latido al tocar la pared. Lección: la cámara del principio tiene que enseñar a la vez al muñeco pequeño y la sombra entera (cámara baja que mira hacia
  arriba); con la cámara alta, el muñeco quedaba fuera del plano. **ENTREGADO el 28-11-2026 (≈ 10:45 UTC)**: `out/la_sombra.mp4` (21,0 s, 1.260
  fotogramas, 60 fps, −16,1 LUFS, 21 MB; render aquí ≈ 30 min con 2 procesos; continuidad sin picos) + portada y miniatura (la frase en tres líneas
  sobre la sombra gigante). Se probó una franja oscura detrás de la frase al final y quedaba peor (una barra gris): se dejó sin ella.
- **«Empieza torcido» VERSIÓN 2 (28-11-2026, en blanco, negro y grises). Tampoco le gustó («cambia de tema»).** Javi vio la versión 1 (abajo) y dijo: «No me gusta nada, en tonos blancos
  negros y grises y que sea de otra manera, eso no pega». **Lección: en estos vídeos sin voz, nada de colores cálidos ni escenarios recargados: fondo
  negro, una sola luz blanca que cuenta la historia y el personaje grande** (además, `engine/REGLAS.md` ya pedía monocromo). Rehecha en el mismo
  proyecto (`30_stage.js`): todo negro, suelo oscuro con un charco de luz, una puerta que flota arriba a la derecha (marco que brilla, hoja oscura con
  bisagra, plano de luz detrás que se ve por las rendijas, foco con sombra y haz visible); él (maniquí gris oscuro) arrodillado pule un cubo blanco de
  espejo junto a 10 bloques grises con una X de tiza; la puerta se entreabre (rayo), mira, deja el cubo como primer escalón, 7 bloques vuelan y forman
  la escalera en diagonal (polvo blanco al posarse), sube aclarándose hasta blanco, abre la puerta y se queda en el umbral a contraluz. 8 s. Antes del
  render completo se le mandaron 4 fotogramas de estilo (`out/estilo_v2.jpg`). **ENTREGADA el 28-11-2026 (≈ 08:55 UTC)**: `out/empieza_torcido.mp4`
  (8,0 s, 480 fotogramas, 60 fps, −15,6 LUFS, 4,4 MB; render aquí ≈ 13 min con 2 procesos; continuidad sin picos) + portada y miniatura («EMPIEZA /
  TORCIDO.» en blanco encima de la puerta). La versión 1 queda en `out/*_v1.*` (no se sube al repo).
- **«Empieza torcido» versión 1 (`projects/empieza_torcido/`, 28-11-2026), primer vídeo del formato «Metáfora visual» (`engine/FORMATO_METAFORA.md`). NO LE GUSTÓ (ver arriba).**
  Javi vio la versión con voz de «El escalón torcido» y la paró: «No entiendes, no quiero una comparación de eso, sino un mensaje inspiracional […] o
  sin mensaje que se muestre todo visualmente […] sin voz, solo con sonidos o alguna canción que le pegue» (con dos vídeos más de @neuronvisuals:
  el muro entre dos y la multitud vendada hacia el precipicio). **Lección: cuando Javi manda referencias de vídeos cortos sin voz, quiere eso, una
  metáfora que se entienda sola en 5–12 s, no un vídeo explicativo con voz y datos.** Vídeo de 10 s sin voz: isla que flota partida por la mitad, sótano
  frío dentro de la roca (tablas, flexo, bocetos tachados), él pule un bloque perfecto junto a un montón de 20 bloques torcidos con una X roja; entra un
  rayo de sol por la rendija de la trampilla; deja su bloque perfecto en el suelo (primer escalón) y los 20 bloques tachados vuelan uno a uno y forman la
  escalera (6 columnas: 1 + 2 + 3 + 4 + 5 + 6); sube, se va calentando de gris a blanco, empuja la trampilla, sale a la hierba de cara al sol y el árbol
  desnudo florece con pétalos. Frase fija arriba: «EMPIEZA TORCIDO.» (monoespaciada, oscura sobre el cielo claro). Sonido: solo efectos de la biblioteca,
  un golpe de madera por bloque (marcan el ritmo). Tiempos fijos en `32_story.js` (`TT`) y en `compose_empieza.py`; `tiempos.json` solo fija la duración.
  **ENTREGADO el 28-11-2026 (≈ 07:50 UTC)**: `out/empieza_torcido.mp4` (10,0 s, 600 fotogramas, 1080×1920, 60 fps, −15,6 LUFS, 7,3 MB; render solo aquí,
  ≈ 17 min con 2 procesos; continuidad sin picos) + portada y miniatura («EMPIEZA / TORCIDO.» en dos líneas sobre el último plano) + `DESCRIPCION.txt`.
  Lección técnica: la cinemática inversa (`reachTo`, `lookAtP`) trabaja en coordenadas del MUNDO; con el personaje dentro de un grupo desplazado (el sótano,
  `S.B` en y = −2,95) hay que sumar la posición del grupo a los objetivos (si no, los brazos apuntan al techo).
- **«El escalón torcido» (`projects/escalon_torcido/`, 28-11-2026), DESCARTADO por Javi (lo sustituye «Empieza torcido», arriba). Era el formato «Dos vidas» (`engine/FORMATO_DOS_VIDAS.md`).** Javi mandó un
  vídeo de @neuronvisuals («5 MINUTES» / «NO TIME») y pidió guardar el formato sin copiarlo, con el mensaje «el que actúa gana al perfeccionista», «muy muy
  sentimental y muy visual» y un recurso de la mente. Guion de 137 palabras (≈ 50 s) con el **efecto foco** (Gilovich, Medvec y Savitsky, 2000, Cornell: la
  camiseta; «creían la mitad, la vio uno de cada cuatro») y el 1 % diario (1,01³⁶⁵ = 37,8). Escena (tiempos provisionales mientras llega la voz): **casa cortada
  de dos plantas en una isla que flota** al amanecer; abajo, el perfeccionista (maniquí de arcilla gris azulada, `22_clay.js`: mismas articulaciones que
  `person()` de `21_folk.js`, así sirven sus poses y `reachTo`) pule el mismo bloque con flexo y papeles arrugados; arriba, **365 bloques torcidos** (uno por
  día, `InstancedMesh`; tramo recto dentro, sale por un agujero del tejado y sube en espiral hasta ≈ 70 m, hacia el sol); el contador «DÍA 365» va en el canto
  del forjado; rótulos de cada planta en el HUD («365 ESCALONES / UNO CADA DÍA · TORCIDOS» ×37,8 frente a «1 ESCALÓN / EL MISMO · PERFECTO» ×1,0). El efecto
  foco: cabeza transparente con el cerebro, foco de teatro que cae del techo, sala de 16 siluetas delante de la casa con **líneas de mirada** (de cada cabeza al
  pecho de A: se ven desde detrás de la sala, mejor que ojos), pupitres, la camiseta inventada (corazón y arcoíris; en el estudio era de Barry Manilow), la
  mitad → uno de cada cuatro. El año otra vez: la escalera se recoge al día 1 y vuelve a crecer con «1,01^día = …» y las estaciones en el árbol. Final: la
  trampilla del forjado se abre (foco cálido con sombra: la luz solo entra por el hueco), el de arriba se asoma boca abajo, se tocan las manos, sube y se
  vuelve cálido; se cierra la trampilla y, en «quien lleva meses esperando», **se enciende el flexo y abajo hay otra persona puliendo** (bucle exacto con el
  primer fotograma). Lecciones: `g.add(x).position…` volvió a mover el padre (taburete, flexo, asientos): usar siempre `ad(g, x)`; para que las manos se
  toquen por la trampilla, la planta baja tiene 2,4 m y el de arriba mete el pecho por el hueco (si no, quedan a 40 cm). Ramas de ayuda: `render-e7-*`.
- **«29N: el PP» (`projects/elecciones_29n_pp/`) y «29N: Frente Amplio» (`projects/elecciones_29n_fa/`), 25-11-2026: guion, fuentes, escena, subtítulos,
  efectos, portada y descripción hechos con tiempos PROVISIONALES; faltan las voces.** PP: nómina gigante encima de la pantalla de Feijóo (`payslip`,
  `wheelAt`: la rueda del IRPF se para en 0 al decir «cero» y al final gira hasta quedar como en el primer fotograma), sello «promesa del PP», lupa en la
  letra pequeña («de 18 a 35 años») y cuatro barras 100/75/50/25 % («rebaja del IRPF», año 1 a 4); medidas: casitas e IVA 10 → 4 %, cesta con IVA 0 %,
  escaleras IPC/pensión, cupo anual con cascos y barrera, libro de cuentas con lupa y «100 días»; intriga del PSOE: el candado pequeño con las cifras girando.
  Frente Amplio (`CH.next = null`): torre de 14 lingotes que se apila sola (uno cada 0,11 s desde −0,6 s; al volver empieza en END − 0,6), raya del tope
  «10 millones por heredero», «?» → «100 %», los cuatro de arriba vuelan a dos bloques («gasto en vivienda social», «×2»); medidas: barra de 40 a 32 horas
  con «sueldo =» y la marca del primer paso (37,5), salario mínimo al 60 %, bloques y etiqueta del alquiler con su tope, 200 € al mes por hijo, bandeja del
  comedor a 0 €, caja fuerte y oficinas con el 20 %; final: las cuatro pantallas encendidas y en la pantalla grande «29N · EL DOMINGO / DECIDES TÚ»
  (`wallDraw` acepta `t1` y `t2` para ese rótulo). Cada proyecto es copia del anterior (`web/`, guiones de voz y render) con su `35_chapter.js`, sus palabras
  en `32_story.js` y sus claves en `33_camera.js`; ramas de ayuda `render-e2` (PSOE), `-e3` (Vox), `-e4` (PP) y `-e5` (Frente Amplio).
  **Al llegar cada voz**: comprobar a qué guion corresponde (reconocedor y parecido con los `script.txt`: 0,91 frente a 0,09), copiarla a
  `assets/voz_original.mp3`, `asr_parakeet.py` → `ajustar_voz.py` → `env_voz.py` → `web/build.sh`, mirar con `probe.mjs` que no falte ninguna palabra y que las
  claves de cámara estén ordenadas, 36 fotogramas de prueba, render, `compose_*.py`, `portada.py --render`, controles y entrega.
  **Pasada de prueba de las tres escenas (25-11, 17:50 UTC; 1/4 de tamaño, 30 fps, ≈ 6 min cada una con el equipo libre)**: sin errores; los únicos picos
  de continuidad están en los cambios de objeto o de rótulo y el último fotograma casa con el primero en las tres (Vox 7,4 frente a 7,3; PP 3,8 frente a
  4,2; Frente Amplio 3,7 frente a 3,3).
## Pesqueros al poder (serie propia, desde el 26-12-2026)
Serie animada para TikTok e Instagram: un mar gigante que crece con los seguidores (encargo de Javi, literal, en `projects/pesqueros/ENCARGO.md`; método en `projects/pesqueros/METODO.md`). Reglas: 10 seguidores nuevos = 1 barco ·
100 likes en Instagram = +2 · 100 likes en TikTok = −2 · 10 tripulantes por barco; cifras siempre del registro (`registro/motor.js`), nunca a mano.
- **Episodio 001 hecho y entregado el 26-12** (47,5 s, sobre su voz): `out/5_episodio_001/pesqueros_al_poder_ep001.mp4`; se rehace con `bash hacer_ep001.sh <carpeta>`. Textos para publicar en `cuaderno/contenido.js` (`EPISODIOS[0]`).
- **Cuaderno privado** (mapa, barcos, registro, episodios, votos, textos): https://claude.ai/artifact/CbnBKxDGfnpptzyfRB59Uo — se actualiza desde `cuaderno/` con `arma.sh` y `publish_files`.
- **Tiene cuenta propia** (Javi, 27-12: «la nueva cuenta de pescadores») y el episodio 001 está publicado. Cifras del 27-12: Instagram 47, TikTok 5, 124 likes en Instagram → 7 barcos, faltan 8 seguidores para el octavo (`registro/oficial.js`).
- **Episodio 002 «Los primeros barcos» hecho y entregado el 27-12** (66 s, sobre su voz; guion de Javi; siete barcos elegidos por la comunidad, diseño propio: el Thousand Sunny NO se parece al de One Piece, para que no lo retiren): `out/6_episodio_002/pesqueros_al_poder_ep002.mp4`.
  Se rehace con `hacer_ep002.sh` (ver METODO.md): **11 minutos desde que llegó el MP3 hasta tener el vídeo**, con 14 máquinas ayudantes (autorizadas para este vídeo: «Rápido porfa abre maquinas»). Textos para publicar en `cuaderno/contenido.js` (`EPISODIOS[1]`).
  La voz la graba él (no quiere dar la clave de ElevenLabs). Aviso dado: los nombres de los seguidores salen en pantalla y los diez que faltaban en su lista llevan «¿eres tú?».
- La lista de seguidores es privada: nunca en el repositorio ni en las máquinas ayudantes.
- 👤 Javi: «no me mandes fotos para descargar sino lo típico que a veces me muestras fotos del proceso… quiero que lo hagas en un vídeo para hacer una serie».
- Miniatura del episodio 001: «10 SEGUIDORES = 1 BARCO», el barco huyendo de la Niebla (`web/laminas.sh`, `miniatura_episodio_001`; la parte 3:4 del centro es la que se ve en el perfil).

## Próximas ideas
- **2-1-2027 · siguiente vídeo, OTRA VEZ EN ESPAÑOL: «El hacker de la DGT»** (`projects/dgt/`: guion y fuentes). Javi: «Seguimos en español… súper enganchante… el hacker que hackeó la DGT… explicamos el proceso
  y todos los pasos, técnicamente, con sonidos enganchantes, cámara tipo dron y mostrando las cosas por dentro», y el arranque es suyo: «Empezamos con mensaje impactante, 21 años son los que tiene el nuevo hacker de la DGT...».
  Una sola toma con la cámara como un dron de carreras; todos los rótulos son matrículas que estampa una prensa; final: cayó por buscar su propio nombre → su IP, «la matrícula de su conexión». Se cuenta «según la investigación»
  (presunto, sin nombre ni nacionalidad, sin decir la herramienta ni nada que sirva para copiarlo). **HECHO y entregado el 2-1-2027 por la tarde** (voz de Javi a mediodía; gratis y en esta máquina; `projects/dgt/out/dgt.mp4`, portada, miniatura y
  `DESCRIPCION.txt`). Mejor hora para subirlo: lunes 4-1 a las 10:00, mirando antes si la noticia ha cambiado (caso abierto). Falta su opinión y las cifras. El método queda en `engine/FORMATO_DRON_POR_DENTRO.md`. Plan B ofrecido: el SMS de la multa falsa por dentro.
- **29-12-2026 · siguiente vídeo, EN INGLÉS, desmontar y colocar pieza a pieza CON SONIDOS SATISFACTORIOS** (Javi, tras recibir «La pieza más cara»: «Vamos a hacer otro igual pero con un fondo liso a poder ser
  oscuro y que se vea descomponiéndose pieza por pieza y colocándose con un sonido satisfactorio, es decir durante el video que los movimientos etc sean con sonidos satisfactorios»). Propuesto **«El silencio está
  hecho de ruido»** (`projects/auricular/`: guion y fuentes): un auricular con cancelación se abre en piezas; cada una suena (pop, imán, metal, clic); dos olas de bolitas encajan y queda silencio de verdad.
  Por qué este: objeto que has usado hoy y crees entender (regla de `HOOKS.md`), y el sonido es el tema. Otras ofrecidas: el teclado de imanes que no toca nada · el boli (China fabricaba 38.000 millones al año y
  no supo hacer la punta hasta 2017) · la articulación del robot con un engranaje de acero que se dobla.
  👤 Javi mandó la voz (Danny) = aprobado. **HECHO el 29-12** (54,0 s, una sola toma, fondo liso oscuro, bucle con el estuche; sin gastar nada ni abrir máquinas) y **ENTREGADO** esa noche (`projects/auricular/out/auricular.mp4`); falta su opinión y, cuando lo suba, los números. Receta completa en `engine/FORMATO_DESPIECE.md`.
  Aprendido: los golpes calculados con fórmulas y con una nota debajo sonaban a marimba de videojuego; se cambiaron por **grabaciones reales de dominio público** (`engine/sonidos/`, CC0) y las notas se quedaron solo en los
  cierres. Lo que cambia de sólido a transparente (la carcasa que se vuelve cristal) hay que dibujarlo ENTERO: los fotogramas construidos salen con motitas. `engine/intermedios.py` deja ya estela continua en bolitas rápidas.
- **28-12-2026 · siguiente vídeo, EN INGLÉS, «desmontando algo»** (Javi: «explicar algo en inglés despacio pero que sea de desarmar cosas o de ir juntando poco a poco como
  si se montara con un lego»). Propuesto **«La pieza más cara»** (`projects/despiece_movil/`: guion, plan y fuentes): en un móvil barato la memoria cuesta ya más que todas las demás
  piezas juntas (54 %, hace un año 20 %) porque se la queda la IA; final útil: batería nueva antes que móvil nuevo. Otras ofrecidas: el ordenador cuántico que es casi todo nevera ·
  la articulación del robot con un engranaje que se dobla · la batería (la lámina que separa tu bolsillo de un incendio) · los auriculares («no es silencio, es un segundo ruido»).
  👤 Javi mandó la voz (Danny) = aprobado. **HECHO Y ENTREGADO la noche del 28 al 29-12** (56,4 s, una sola toma, siete escenas en Blender; `blender/plan.py` = reloj), sin gastar nada ni abrir máquinas: 1.155
  fotogramas dibujados de 1.692 y el resto construidos (receta del peluche). Técnicas nuevas reutilizables: objetos a miles con geometría de vértices (14.000 cubos, 6.000 móviles que se abren y sus chips volando),
  números escritos con luces, fotos que se dibujan con puntos (`dibujo.py`), láminas que se levantan como papel, balanza con tubos de cifras y música de sintetizador + orquesta con los compases clavados en la imagen (`sonido/`).
  Aprendido (detalles en `engine/ACABADO.md`): comprobar con `engine/blender/cruces.py` que ninguna pieza atraviesa a otra ANTES de dibujar; montar de dentro hacia fuera; el objeto que une dos escenas, del mismo tamaño y con la misma
  luz a los dos lados; `engine/dientes.py out/partes out/pel` encuentra en 15 s los fotogramas rotos (pasó de 40 a 0 dibujando de verdad 75) y `compose_*.py --parche` los cambia en un minuto; el montaje va 4 veces más rápido. Repasar también la lógica
  de lo que se lee en cada pantalla (tras la batería nueva, el iconito seguía en rojo). **Se entregó unas 3 h y media tarde**: la sesión se quedó parada casi 6 h entre dos turnos y una orden de limpieza retrasada
  borró una escena ya dibujada. Prometer horas con margen y borrar siempre por nombre. Se rehace un trozo borrando su archivo de `out/partes/` y con `compose_despiece.py --pel`. Pendiente: su opinión y las cifras.
- **27-12-2026 · «El peluche» HECHO Y ENTREGADO, EN INGLÉS** (caso 2; `projects/peluche/`, 58,8 s): un panda de peluche con IA dice, con su cita real, dónde están los cuchillos. Una sola toma, diez escenas, dos voces (Toby
  narra, Timothy Pemberton es el peluche; las genera Javi), música y efectos propios, dentro de la imagen solo «18+» y «3». 👤 Javi: **«No gastes nada»** → se dibujó en la propia sesión, sin máquinas ni servicios: 1.027
  fotogramas dibujados de 1.764 y el resto construidos con el movimiento exacto (`engine/ACABADO.md`, «Dibujar rápido y gratis»): ≈ 4 h de dibujo y 40 min de montaje, en vez de 14 h. Se rehace un trozo borrando su
  archivo de `out/partes/` y con `compose_peluche.py --pel`. Pendiente: su opinión y las cifras. Los demás casos siguen libres.
  Aprendido: antes de dibujar una escena entera, mirar 5 fotogramas seguidos (unas cajas parpadeaban); lo que va entre comillas en la portada se copia entero, sin quitar palabras.
- **27-12-2026 · cómo se llegó a ese tema.** Javi rechazó «La boda de las IA» («Eso no me gusta, algo que llame la atención a día de hoy, cosas que
  estén pasando a nivel tecnológico, informático, ambiental, político, innovador, redes…») y pidió más casos. Lección: enseñar varios temas reales y
  esperar a que elija ANTES de escribir guion o modelar. El robot de porcelana y `engine/web/acabado.js` (kit de las 12 técnicas, sin probar) se guardan.
  Casos ofrecidos, ninguno usado antes en el canal (contrastar otra vez al escribir el guion):
  1. **El dedo** (17-12): la UE multa a TikTok con 1.910 M€ por diseño adictivo (scroll infinito); plan antes de acabar mayo de 2027; TikTok recurre.
     ec.europa.eu/commission/presscorner/detail/en/ip_26_2854 · xataka.com (multa TikTok 1.910)
  2. **El peluche** (18-12): un panda de peluche con IA explicó dónde hay cuchillos y cómo encender cerillas (pruebas de PIRG con adultos, no con niños de
     verdad; los filtros fallaban más en charlas de hasta 40 min). Amazon y Walmart lo retiran; eBay prohíbe. pirg.org/edfund/resources/trouble-in-toyland-2026
  3. **El camión** (9-12, contado el 17-12): robo de chips de Nvidia de unos 200 M$ (estimación de la policía) y persecución en California; 2 detenidos.
     aljazeera.com/news/2026/12/17/california-police-recover-200m-in-stolen-nvidia-chips-in-freeway-chase
  4. **El bigote**: un niño de 12 años se pintó un bigote y el control de edad le dio 15 (Internet Matters, Reino Unido, mayo de 2026) + Australia un año
     después (4,7 M de cuentas cerradas; el 81 % sigue dentro) + Italia (<13, Senado 16-12, aún sin aplicar) + Chile (<14, en el Senado).
     techcrunch.com/2026/05/06/… · aljazeera.com/news/2026/12/9/one-year-on-has-australias-social-media-ban-for-under-16s-worked
  5. **Voyager 1**: 24 días sin datos (14-11 a 8-12); arreglada reiniciando un ordenador de los 70 a un día luz; el 22-12 vuelve a mandar ciencia.
     science.nasa.gov/blogs/voyager/2026/12/22/…
  6. **El Niño**: el más fuerte desde 1950 (OMM); pico hacia enero de 2027; Ecuador, Paraguay, Bolivia y Argentina con inundaciones.
     wmo.int/media/news/exceptional-el-nino-nears-its-peak-impacts-will-persist-2027
  7. **La película en la cabeza** (10-12): Meta reconstruye vídeo, sonido y diálogo desde una resonancia (4 voluntarios; dato de Meta, sin comprobar fuera).
  8. **El coche sin volante ni pedales** (23-12): primer Cybercab entregado a un particular en Austin; solo circula en zonas aprobadas.
  9. **Adiós al móvil barato** (12-12): Samsung haría 26 M de móviles menos en 2027, casi todos Galaxy A (prensa coreana, sin confirmar por Samsung).
  10. **La medusa que vuelve a ser bebé** (10-12, revista Cell). También en la mesa: 50.000 robots que casi no trabajan (FT, 25-12), 255 coches ardiendo por
     una ola en Gijón (20-12; según el puerto eran híbridos, Maldita.es) y las gafas con cámara prohibidas en Países Bajos (24-12).
-3. **Serie de miedo e intriga por capítulos (Javi, 25-12-2026: «más temeroso, que dé miedo e intriga, mucha intriga… una serie de x capítulos que enganchen
   mucho mucho»)**. Tres propuestas (elige él); 5 capítulos de 35–45 s, uno por noche, cada uno acaba en el susto sin resolver y el siguiente empieza donde acabó
   (unidos = una película de ≈ 3 min sin cortes); cada capítulo se entiende solo y esconde una pista. Primero se hace el 1; si le gusta, los otros antes de subir.
   👤 **ELEGIDA (Javi, 25-12): «La del cinturón pero narrada de miedo una serie, y van sucediendo cosas para hacer unos 5 vídeos de 1 minuto».** Guiones, verdad de fondo, pistas y
   plan de imagen en `projects/asiento_trasero/guion.txt` (textos para ElevenLabs en `voz/`). Cambios sobre lo de abajo: Lucía iba dormida ATRÁS, descalza y **sin cinturón** (por eso
   es lo primero que se pone) y **el narrador es quien conducía aquella noche** («Y a mí no me despertó nadie»). Javi mandó la voz del cap. 1 el 25-12: **capítulo 1 hecho** (55 s, una toma,
   3D propio casi foto real; método, órdenes y lo que se reutiliza en `projects/asiento_trasero/METODO.md`). Al ver la idea pidió: «que dé miedo de verdad, que se vea tu personaje animado como
   anime o un personaje creado por ti ficticio» → **Lucía se ve** (dibujo de anime de terror sentado en el coche real, 9 apariciones; receta en METODO.md, sección «Lucía»). Los capítulos 2–5, solo si le convence el 1 (faltan sus MP3; voz de mujer desde el 3).
   👤 **Javi, 26-12, al verlo: «Está perfecto perfecto, solo una cosa…»** → Lucía pasa a ser un **fantasma sutil en segundo plano** (translúcida, medio segundo, solo al girar la cabeza; nunca se miran a los ojos
   ni se le ve la cara), **nada de publicidad** dentro del vídeo y **final con pregunta: A seguimos conduciendo · B paramos y nos bajamos**. Hecho (58 s). Regla para toda la serie en `guion.txt`; el cap. 2 está escrito para la B
   y hay apertura para la A.
   👤 **Javi, 26-12: «Vamos a hacer el video numero 2 habiendo ganado la B»** → capítulo 2 en marcha: texto final en `voz/cap2.txt` (falta su MP3), final con pregunta «¿Qué hacemos? A · Nos giramos · B · Nos metemos
   en el coche». Escenario nuevo **fuera del coche** (lluvia, luces de emergencia, puerta de atrás, huellas de pies descalzos, asiento empapado): `blender/coche2.py` (coche con puertas que se abren) → `blender/cap2.py`
   (vistas y movimientos, cada luz por separado), camino de la cámara en `camino2.py`, huellas en `huellas.py`, la pantalla que dibuja a las personas en `blender/ui2.py` + `pantallas2.py`.
   👤 **Javi, 26-12: «Pon sonidos de terror de vez en cuando algo que de intriga sonidos tipicos»** → norma para toda la serie: `projects/asiento_trasero/terror.py` (puerta que chirría, piano, caja de música, violines, susurro,
   tarareo, trueno, viento…), unos once por vídeo, cada uno pegado a lo que pasa y sin tapar la voz.
   👤 **Javi, 26-12 (noche): «La gente ha pedido hacer el capítulo 2 en base a la respuesta A»** → capítulo 2 nuevo, **«El túnel»**, todo dentro del coche y en marcha (`voz/cap2A.txt`, plan en `guion.txt`). **Hecho el 27-12 sobre su voz** (59,7 s, `out/asiento_trasero_2A.mp4`; se rehace con `bash hacer2A.sh voz.mp3`; unos 30 min) y acaba en
   «¿Qué hacemos? A · Nos giramos · B · Apagamos la pantalla». **El capítulo 3 ya está escrito para las dos respuestas** (`voz/cap3A.txt`, `voz/cap3B.txt`): falta que Javi diga cuál gana y mande su voz y la de mujer (`voz/mujer.txt`). El de la B
   (`asiento_trasero_2.mp4`) queda sin publicar, como extra del final. Luces del túnel: `blender/tunel.py`.
   - **«Asiento trasero» (recomendada)**: la chica de la curva, contada por los sensores de un coche. **Primera persona: la cámara son los ojos del que conduce**
     (sin actor, sin cortes, casi todo en 3D gratis; coche sin marca). Verdad de fondo: Lucía murió en esa curva en 2016 y esa noche intenta que pares. Reloj del coche 03:09 → 03:33.
     1 «Clic»: vas solo, llueve, la imagen se va a negro un segundo (PISTA: te duermes); pitido del cinturón, asiento trasero; no hay nadie; se calla solo: clic.
     2 «Dos»: paras y sales; el cinturón, abrochado; por la ventanilla, la pantalla dibuja a las personas que ve: dos; la otra está detrás de ti.
     3 «Dé la vuelta»: el navegador lo repite; lo apagas; se enciende: «Dé la vuelta… por favor».
     4 «Delante»: el dibujo del asiento ocupado se apaga atrás y se enciende a tu lado; aceleras; al oído: «Frena».
     5 «La curva»: frenas; la carretera se ha hundido; flores y una foto. «En esta curva me maté yo. Tú, no.» «No te perseguía. Te estaba despertando.» A lo lejos llega otro coche… clic.
     Real: hay vídeos virales de pantallas de Tesla que «ven» a gente en cementerios vacíos (fallos: p. ej. un jarrón con flores; Gizmodo, Carscoops). El `CarConcept.glb` es de
     dos plazas: hay que modelar un interior con asiento de atrás.
   - «¿Está dormida?»: a las 03:14 el altavoz inteligente de Clara dice «No. Está despierta» y nadie ha preguntado; en el historial, un susurro: «¿Está dormida?», 47 noches. Hay alguien
     escondido en la casa y el altavoz mentía para protegerla; ella lo desenchufa en el 4. Final: «¿Por qué?» «Porque siempre me das las buenas noches.»
   - «No le digas»: primera noche de un vigilante en un hospital cerrado; un café caliente y siete reglas en una hoja rota por la mitad; suena el teléfono a las 03:33: «Ha vuelto a
     cogerlo»; sale en la foto de los vigilantes de 1994. Al juntar las mitades, las reglas eran para los vivos: «No le digas… que está muerto. Cree que hoy es su primera noche.»
     Mitades: 1 «Si suena el teléfono a las 03:33, no lo cojas | lo coge él» · 2 «No busques la cámara 7 | delante de él» · 3 «Deja siempre un café caliente | para él» · 4 «Si llaman a la puerta,
     no abras | es él» · 5 «No uses el ascensor | ahí cayó en 1994» · 6 «Deja esta hoja en la mesa | si no la ve, te busca a ti» · 7. La serie entera se ve por la cámara 7.
-2. **Ficción propia (Javi, 25-12-2026)**: «una historia dramática que vaya transcurriendo con el tiempo» y, al verme buscar casos reales, «no historias
   reales… crear nosotros una historia como si fuéramos directores de cine… que haga trama y drama y genere entusiasmo». **Propuestas del 25-12 (elige él):**
   - **«Solo puedes bajarte una vez»** (la que recomiendo): un hombre mayor entra en el ascensor de un hospital con la foto de la boda de su hija y su silla
     vacía; los botones son años y solo puede bajarse una vez. 1998 (su triunfo, no se baja) → 1984 (su mujer, joven, casi) → 1966 (su madre viva: «¿Vienes a
     cenar?», ya con un pie fuera) → mira la foto y pulsa 2011: la silla vacía. Final: el ascensor vuelve vacío y en la foto del suelo ya sale él. «No eligió su
     mejor día. Eligió el que se perdió.» Las puertas tapan los cambios (sin cortes) y el dilema madre/hija parte los comentarios. (Nació en 1958.)
   - «Cámara 4» (suspense): una cámara va diez minutos adelantada y el vigilante se ve en el suelo; reloj en pantalla 03:50 → 04:00; sale a salvar a una niña y
     acaba en el suelo, riéndose. «La cámara no mentía: le faltaba un trozo.»
   - «Te quedan 12»: ve un número sobre cada persona; no son días, son las veces que verá a su madre; baja al despedirse. «Mamá, ¿me puedo quedar?»
   - «Feliz cumpleaños, hijo»: audios de un padre muerto cada cumpleaños, cámara que gira en la misma mesa; solo el primero era suyo, los demás los hizo la
     madre con IA. «¿Tú se lo habrías contado?»
   - «Espérame aquí» (gratis, en 3D y sin caras): el robot que espera 30 años en la misma habitación; la puerta nunca estuvo cerrada.
   Con actores inventados (formato `engine/FORMATO_IA_CINE.md`): cálculo ≈ 7–10 $ (45 s × 0,096 $/s, más fotos y repeticiones); quedan ≈ 0,23 $. Nada autorizado.
   Casos reales ya comprobados, por si algún día los quiere: el rover Opportunity (90 días previstos, casi 15 años; «mi batería está baja y oscurece» es de un
   periodista, no del robot), Harrison Okene (60 h en una burbuja de aire a 30 m), Petrov (26-9-1983), los 33 de Chile, y la Voyager 1 a un día luz (18-11-2026).
   **Metricool, 25-12 (Instagram: visualizaciones · se van antes de 3 s · media vista):** motor de disco 245.941 · 21,2 % · 28,5 s; volante 199.744 · 25,2 % ·
   27,6 s; ABS 81.968 · 26,3 % · 23,3 s; carretera (subida el 24-12) 74.348 · **17,7 %** · 39,5 s; Tourbillon 19.300 · 30,1 %; Luna 11.373 · 22,5 %; Niágara 8.121 ·
   32,1 %; Nvidia en el espacio 3.823 · 41,8 %; ascensor 3.032 · 37,8 %; entrevistas en la calle 2.428 · 64,2 %. → **Lo que funciona es la tecnología del coche por
   dentro; las historias reales, entre 3.000 y 11.400.** La ficción, como reel de prueba.
-1. **Serie «la ciudad de los seguidores» (idea de Javi, 17-11-2026; episodio 1 hecho el 18-11)**. Javi: «una serie
   donde creamos un universo, un país… donde cada seguidor es una persona; cuanto más seguidores, más grande es; cada personaje con su nombre de
   Instagram encima; el que tenga más likes en el comentario del vídeo anterior es el presidente o rey ese día» y «contamos una historia de la
   evolución de una ciudad poco a poco con los seguidores». Su esquema por episodio: plano aéreo de toda la población → la cámara recorre los
   grupos → 3–5 nombres en primer plano → ocurre un acontecimiento → se revela el ganador. Lo que le propuse (interpretación mía, no aprobado):
   se entra comentando (no puedo leer la lista de seguidores: los nombres me los pasa Javi con una captura de los comentarios ordenados por
   «me gusta»); el acontecimiento de cada día es económico (sequía, precios, impuestos) y el alcalde decide; crece por hitos de seguidores;
   2–3 episodios por semana como reel de prueba; filtrar nombres ofensivos. Pendiente: qué es el «ganador premium» (Javi no lo ha aclarado).
   Javi (17-11, después): «Perfecto, el rey puede decidir en el próximo vídeo qué hacer con temas concretos» → es REY (no alcalde) y cada
   episodio acaba con un dilema concreto que el rey resuelve en el siguiente (se ve la consecuencia). Dilemas de juego, sin política real.
   **Decisión de Javi (17-11): «cada seguidor es una persona y el comentario con más like, el rey».** Salen TODOS los seguidores con su nombre
   (no solo quien comenta). Los nombres llegan con la exportación de Instagram («Descargar tu información» → Seguidores y seguidos, JSON) que
   Javi sube al chat: **ese archivo NO se sube al repo** (datos de terceros). El rey sale de una captura de los comentarios. No hay conector que
   dé nombres (Metricool solo da cifras: 5.882 seguidores el 16-11, +50–110 al día). Filtrar nombres ofensivos y quitar a quien lo pida.
   **Episodio 1 hecho el 18-11 (`projects/ciudad_seguidores/`)**: Javi mandó la voz (35,8 s; no grabó «y en el centro hay un trono vacío»), la
   exportación de Instagram (5.997 seguidores) y una referencia de estilo: capturas de juegos de construir ciudades vistos en diagonal desde
   arriba («algo parecido») → diseño propio con esa vista, sin copiar ningún juego. Y dos reglas nuevas (18-11): **al acercarse, la gente
   levanta la mano y saluda a cámara con su nombre encima**, y **cada casa es de 5 personas y enseña sus 5 nombres al acercarse**.
   Cómo está hecho: ciudad en cuadrícula girada 45° (`05_world.js`: U/V de pantalla; rectángulo alto para el formato vertical), todo con
   instancias (`20_city.js`: 24 parcelas por manzana, 1.200 tiendas = hogares de 5; casas y edificios para «lo que crecerá»; mercado, banco,
   hacienda con «%», lago, trono gigante, corona), `21_people.js` (5.997 figuritas; la persona i es el seguidor i por orden de llegada: los
   primeros, más cerca del trono; brazo que saluda para los que están cerca), cámara por claves [t, U, V, altura, distancia, elevación, giro].
   **Privacidad: los nombres NO van en el repo ni a las máquinas de ayuda.** El render sale sin nombres; `web/labels.mjs` (local, 10 s, sin
   render) saca por fotograma qué personas y hogares se ven de cerca y dónde caen, y `compose_ciudad.py` pinta las etiquetas con
   `out/names.json` (carpeta ignorada por git). Del zip de Instagram solo se usó `followers_1.json` (traía también anuncios, accesos y
   ubicación: borrado al descomprimir). Filtro de nombres ofensivos: casi todo falsos positivos (Vergara, Analía…); ocultos 3.
   Lección: con la cámara a 60–80 m salían 150 etiquetas montadas unas sobre otras; a ≈ 42 m (≥ 70 px por metro) se leen ≈ 25 a la vez.
   En el episodio 1 se leen ≈ 90 nombres de personas y 10 hogares (50 nombres): avisar a Javi de que no salen todos en cada vídeo.
   Render: 2.205 fotogramas; esta máquina va a ≈ 5,4 s por fotograma (unas 3 h 20 min sola); 12 máquinas ya abiertas, ramas `render-cs-1..12`.
   **ENTREGADO a Javi el 18-11 a las 07:10 UTC** (`out/ciudad_seguidores_ep1.mp4`, 36,75 s, 2.205 fotogramas, −14,9 LUFS; `out/portada.jpg`;
   `DESCRIPCION.txt`; `FUENTES.md`). El render con las 12 máquinas tardó ≈ 20 min (aprobado por Javi con la pregunta de la app; esta máquina
   rellenó a la vez los primeros fotogramas). Para el episodio 2 hace falta: captura de los comentarios del episodio 1 (nombre de la ciudad y rey)
   y, si se quiere actualizar la población, una exportación nueva de seguidores (pedir SOLO «Seguidores y seguidos»: la primera traía de todo).
   Pendiente de permiso: borrar las ramas `render-cs-*`.
   **Episodio 2 (pedido por Javi el 18-11, «el de kiria de mañana»; guion propuesto, falta su MP3)**: la ciudad se llama **Kiria World** y el
   primer rey es **@iannyanezz_** (comentario con más «me gusta» del episodio 1; no está en la lista de seguidores del 17-11). Javi da 6.124
   seguidores (Metricool: 6.081 el 17-11; ojo: la exportación de Instagram del 17-11 traía 5.997 nombres, menos que el contador).
   **Regla nueva de Javi: la gente ya no está parada en la calle; cada persona hace algo como en la vida real** (con animales, esperando en el
   coche, charlando…) y cada capítulo enseña un poco de lo que pasa: la cámara se acerca a una peluquería y la voz dice quién se corta el pelo
   y quién es el peluquero (nombres de seguidores), el supermercado (un carro, la cola en caja, la cajera), el banco (los de seguridad sacando
   el dinero). Cierre: el comentario con más «me gusta» será el nuevo rey en el próximo vídeo y decide qué hacer o impone una ley; **todo
   realista**; ≈ 45 s. Los nombres que dice la voz los elijo al azar entre los fáciles de leer y Javi puede cambiarlos.
   **Hecho el 18-11 por la tarde (`projects/ciudad_seguidores_ep2/`)**. Javi añadió: los seguidores nuevos, sin nombre hasta que pase la
   exportación nueva («mañana»); «iannyanezz» tal cual suena; **inventar más oficios y colocar seguidores en ellos, y que la gente de alrededor
   también haga cosas y lleve su nombre aunque la cámara no vaya a por ellos**; y **árboles, pistas de fútbol y pádel, parques… «como si fuera
   real»**. Voz: 41,5 s (2.545 fotogramas). El campamento pasa a PUEBLO: 16 casas por manzana (1.225, una por cada 5) alrededor de un patio,
   carreteras con raya, aceras, árboles. `22_sites.js`: cada sitio abierto por arriba + sus puestos (`ROLES`: 221): peluquería, panadería, bar con
   terraza, supermercado (carros, dos cajas, cola), banco (furgón blindado, guardias con sacas), bomberos, taxis, colegio (profesora y corro),
   lago (pescadores, patos), obra (grúa), mercado, parque (fuente, columpios, corredores, yoga, helados), polideportivo (fútbol 7 y dos pistas de
   pádel con balones), policías, músico, el rey sentado en el trono. `21_people.js`: cada persona tiene una actividad (pasea por la acera de su
   manzana, con perro, en coche dando la vuelta a la manzana o aparcado, en un corrillo del patio o de la plaza, sentado, en la puerta de casa);
   los que nombra la voz llevan etiqueta dorada; las etiquetas llevan el oficio («@nombre · peluquera»). En el episodio 2 se leen ≈ 300 nombres.
   Lección de cámara: no cruzar el trono al salir de un plano corto del rey (ir a un sitio del lado de la cámara); en un recorrido rápido de
   varios sitios, llegar a cada uno con su palabra y QUEDARSE hasta la siguiente (dos claves por parada).
   **Máquinas de ayuda: el 18-11 por la tarde solo quedan 6** («Lanzamiento · render 1–6»); las de «WhatsApp» y «Microondas» ya no existen
   («resource not found» / inactivas). Se les manda un segundo trozo «cuando acabes el primero» (ramas `render-c2-7..18`).
   **ENTREGADO a Javi el 18-11 a las 19:40 UTC** (`out/ciudad_seguidores_ep2.mp4`, 42,4 s, 2.545 fotogramas, −14,9 LUFS; `out/portada.jpg`;
   `DESCRIPCION.txt`; `FUENTES.md`). Con 6 máquinas a dos trozos cada una + esta: ≈ 27 min de render (aprobado con la pregunta de la app).
   Avisado a Javi: el reconocedor oyó «Hugde» por «Hugo Alcaide» y «ley. Escríbeme» por «leyes. Escribe» (que lo escuche; los subtítulos
   ponen el guion). Para el episodio 3: captura de los comentarios (la ley más votada y su autor = nuevo rey) y la exportación nueva de
   seguidores (solo «Seguidores y seguidos»). Pendiente de permiso: borrar las ramas `render-c2-*`.
0. **«Así funciona» (nueva dinámica, 14-11)**. Guiones listos: el microondas y **qué pasa cuando te crujes los dedos** (`projects/dedos/`,
   pedido por Javi: «explicar qué pasa cuando nos crujimos los dedos»). Más ideas (cada dato, con fuente antes de grabar):
   - **Elegida por Javi (14-11): el cerebro congelado** (`projects/cerebro_congelado/`): «un muñeco realista comiéndose un helado que se
     congela en 2 segundos y luego, por dentro». Pidió «Homer Simpson o algo así»: se hace un **personaje propio** con ese aire (heladero
     rechoncho y calvo, uniforme blanco, gorra, pajarita), porque Homer es de Disney/Fox. MP3 de Javi (voz Nico; cambió la primera frase a
     «¿Por qué te duele el cerebro al comer helado?»): 42,5 s. Escena: el heladero hecho con campos de distancias (cabeza con gestos por morph:
     boca, sonrisa, mueca; ojos con párpados; bigote, cejas, gorra; puño de la mano realista con el polo) que se congela con un sombreador de
     escarcha (frente que sale de la boca y deshielo con el truco) y la cabeza en corte de perfil (`17_section.js`: contornos del campo en
     x = 0 con marching squares → láminas extruidas). Render en ramas `render-cc-*`. Lección (14): **para que un color brille en rojo con
     ACES, el color base también tiene que ser rojo oscuro** (si no, el rojo del emisivo se satura y queda salmón).
     **ESTADO (15-11): PARADO por orden de Javi («Para de hacerlo», «Déjalo todo guardado y para»). No retomar sin que lo pida.** Javi
     rechazó el heladero propio y también un Homer «de carne y hueso»: quiere a **Homer tal cual su hoja de modelo, sin inventar nada**
     («te he pasado la foto, no inventes nada más, solo utiliza esto»; la hoja está en `web/lab/ref/homer_modelo.jpg`), con materiales y luz
     de calidad. Pidió además: Homer de pie **en la puerta de su casa de Springfield**, plano de **dron** que se acerca, se come el polo y
     **no se congela él: la cámara entra en la cabeza y se congela el cerebro**, con cerebro de cristal y neuronas «superrealistas».
     Guardado en la rama: `19_house.js` (la casa, jardín, coches, cielo), `15_center.js`/`30_camera.js` (línea de tiempo y dron),
     `20_stations.js` (peanas en el césped), HUD claro/oscuro, efectos reajustados, `render_chunk.sh` a 1,5× (ramas `render-cc2-*`),
     banco de pruebas `web/lab/` (`lab.sh`) y el **Homer a medias según la hoja** (`web/lab/hero_v2.js`, `skin_v2.js`, `test_hero.js`:
     ya se reconoce; faltaban la boca en reposo, las orejas en C, los párpados de dolor y la revisión lado a lado). Sin integrar en `src/`.
     Se perdieron con el reinicio de la máquina (habría que rehacerlos): el cerebro de cristal, los nervios/arterias/paladar/lengua y el
     primer plano de neuronas. El escaneo de cabeza `web/assets/lps/` (CC BY 3.0) quedó sin usar. Homer es de Disney: el riesgo lo decide Javi.
   - Cuerpo («qué pasa cuando…»): las agujetas no son ácido láctico · los dedos arrugados en el agua (lo hace tu sistema nervioso) · se te
     duerme el pie · el «cerebro congelado» con el helado · estornudar al mirar al sol · la piel de gallina · el hipo · el bostezo contagioso.
   - Aparatos: el GPS (sin la relatividad de Einstein fallaría kilómetros cada día) · la pantalla táctil (siente la electricidad de tu dedo)
     · la tarjeta sin contacto (no tiene batería) · la nevera no fabrica frío · el airbag (se infla en una fracción de segundo).
   - Sistemas y avances: internet viaja bajo el mar · el chip, de la arena a tu móvil · cómo llega la luz a tu enchufe.
1. **Psicología** (elegida el 1-11-2026; plan y datos en `projects/psicologia/IDEA.md` y `FUENTES.md`): «Estudias cuatro años de Psicología… y la ley no te deja tratar ni a un solo paciente» → Máster en Psicología General
   Sanitaria o PIR. (Comprobar Ley 33/2011, créditos del máster, plazas PIR y nota de corte antes del guion.)
2. Medicina (6 años + MIR), duelos (ADE vs Economía, Matemáticas vs Física, Arquitectura vs Edificación, Informática vs Ciencia de Datos),
   «la nota de corte más alta no es Medicina», serie numerada «Carreras por dentro».
3. **Vídeos del lanzamiento: SIN PRECIOS (Javi, 4-11-2026: «no pongas ningún precio ni nada en los vídeos, solamente quiero mostrar resultados,
   visitas, seguidores etc.»).** Solo resultados reales (con fuente: panel de Instagram o Metricool) y «comenta KIRIA». Vídeo 1 «Ni una sola cámara» (`projects/lanzamiento/`,
   entregado el 4-11-2026: 23 s, 1380 fotogramas, −14,7 LUFS; voz de Danny con las frases de los precios recortadas). A Javi le
   encantó y pidió la **versión larga (v3, 33 s, 1980 fotogramas)**: «más de 2.500 seguidores nuevos en 6 días. ¿Cómo?», «puedes probar tu
   objeto en 3D… en redes… o en una página web» y el cierre «comenta KIRIA y te paso el enlace por privado». Voz: **la toma completa que
   mandó Javi** (11:41; antes había generado yo las frases nuevas con su voz y ajustes, `tts_extra.py` + `voz_con_extra.py`, ya sin usar);
   render por trozos en ramas `render-lan4-*`. **v3 entregada el 4-11-2026 (12:05): 33 s, 1980 fotogramas, −14,6 LUFS.** La v2 queda en
   `out/lanzamiento_v2_23s.mp4`. Pendiente antes de publicar: la captura de los 3,2 M en 7 días (Metricool da 1,93 M del 26 oct al
   1 nov) y la respuesta automática a «KIRIA» con el enlace.
3. **Lanzamiento de la web del estudio (plan de Javi, 4-11-2026)**: varios reels con «comenta KIRIA» → mensaje privado con el enlace a
   WhatsApp → allí la web con un 10 % extra. Propuesto: decir «tener un vídeo así», no «aprender» (no hay curso); Canal de WhatsApp
   en vez de grupo (en un grupo se ve su número, que no quiere enseñar, y el tope es 1.024); respuesta automática a «KIRIA» con
   una herramienta aprobada por Meta; vídeos: «tu negocio por dentro», cómo se hace un vídeo (proceso), antes/después con
   negocios reales en colaboración, el reto «comenta tu negocio», el precio (desde 6,99 €) y «tu producto en 3D»; 10 % con plazo
   real; publicar la web el día del lanzamiento (ahora sin publicar) y añadir un código de descuento.
   **Fecha: domingo 8-11-2026 a las 12:00** (Javi, 4-11-2026). **Web PUBLICADA el 4-11-2026** (provisional, GitHub Pages:
   https://javierfernandez03112007-netizen.github.io/kiria-producer/) porque Stripe pide la dirección de la web. **Dominio: kiriaai.com** (Javi lo
   pagó el 4-11-2026 en DonDominio) → Cloudflare Pages (proyecto `kiriaai`, rama `gh-pages`). **Web en https://kiriaai.com desde el
   4-11-2026** (www y github.io llevan ahí). Enlaces de pago de Stripe: los crea Javi, apuntados en `web_estudio/README.md`. Guía de cobros (Stripe con enlaces de pago, dominio, alta de autónomo) en Notion: «Cobrar con tarjeta, dominio y alta de autónomo».
   **Correo de la web (Javi, 4-11-2026): kiriaai2026@gmail.com** (contacto, formulario FormSubmit — hay que activarlo de nuevo con ese
   correo — y correo de atención de Stripe). Plan, calendario y textos (canal, mensaje automático, bienvenida,
   lanzamiento) en `projects/lanzamiento/whatsapp/PLAN_LANZAMIENTO.md`; foto = la de Instagram (`whatsapp/foto_canal.png`).
   **CAMBIO (Javi, 5-11-2026, 10:15): se deja lo de WhatsApp y la web ya está en la bio de Instagram** (la regla de abajo ya no vale).
   El reel L2 «Tu producto, en 3D» se publicó el 5-11 a las 08:56: a las 10:15, 433 visualizaciones, 115 de alcance, 24 me gusta, 7 comentarios,
   12 guardados (Metricool). Los anuncios llegan poco (Bomberados: 8,1 mil) frente a los reels informativos (10 mil–880 mil). Seguidores
   (Metricool, 5-11): ≈ 4.500; 31 % España, 69 % Latinoamérica (México 13 %); 25-34 años el 33 %, 25-54 el 64 %; 65 % hombres.
   **REGLA (Javi, 5-11-2026): nadie debe saber que la web ya está abierta.** Hasta el domingo 8 a las 12:00 no se enseña kiriaai.com en ningún
   sitio (ni el correo kiriaai2026@gmail.com, que la delata): solo «abrimos nuestra web el domingo», con adelantos, pistas y cuenta atrás
   (`cuenta_3/2/1/hoy.png`). El vídeo L2 ya tapa la dirección («••••••••.com»). Las tarjetas (QR a la web), a partir del domingo.
   **Guía profesional de la comunidad (5-11-2026):** `projects/lanzamiento/whatsapp/COMUNIDAD.md` + Notion «Comunidad de WhatsApp · qué poner en cada sitio»
   (ficha, ajustes, avisos día a día, normas, evento del domingo, respuesta a «KIRIA», Business) e imágenes `bienvenida.png`, `lanzamiento.png`, `historia_comunidad.png`.
   Javi creó una **comunidad** de WhatsApp (https://chat.whatsapp.com/ElEyf2TCRzt0nYZaW3mblE; no canal; «no importa que quede visible el número») y lo quiere **todo gratis** (si
   automatizar el enlace es de pago, lo manda él a mano). En Notion: «Lanzamiento · plan día a día hasta el domingo 8» + «Guía paso a
   paso del lanzamiento (todo gratis)» y cada vídeo con su hora en «Calendario de contenido» (columna «Subir el», vista «📅 Subidas»).
   Lanzamiento: L1 «Ni una sola cámara» jue 5 10:00 · L2 «Tu producto, en 3D» vie 6 10:00 · L3 «Tu negocio, por dentro» sáb 7 10:00 ·
   L4 «Ya está abierta» dom 8 12:00 (Claude entrega cada uno la víspera antes de las 21:00). Cuenta a las 18:00: La cerradura (mié 4),
   Gafas (jue 5), Medicina (vie 6, si se confirma el MIR), Economía (sáb 7, si se confirma SPIVA), Magisterio (lun 9).

## Vídeos recientes
- **«Qué pasa cuando te crujes los dedos»** (`projects/dedos/`, 14-11-2026): segundo de la nueva dinámica «Así funciona», idea de Javi. MP3 con
  la **voz «Nico, documental»** (otra voz distinta: Danny, Roger y ahora Nico): 46,2 s; vídeo de 47,1 s. Escena sobre el kit de Derecho/Nvidia:
  mano gigante en rayos X (`xrayHand` en `14_objects.js`: huesos de verdad con sus falanges y piel translúcida; cada dedo se dobla por el
  nudillo), la maqueta del nudillo en corte con la burbuja y el manómetro, la resonancia, las campanas del debate, el reloj de 20 min, las manos
  de Unger, la caja de luz con las radiografías, el Ig Nobel y las 215 figuritas. Lección (9): **el renderizador usa búfer de profundidad
  logarítmico: todo `ShaderMaterial` propio necesita los trozos `logdepthbuf_*`** (si no, el suelo tapa el objeto por debajo del horizonte; le
  pasaba a la mano en rayos X).
  **Versión 2 (la buena, Javi 14-11 con 3 imágenes de referencia)**: «muy muy visual, que se vea la mano, un dedo de verdad, luego por dentro…
  con un fondo suave, cosas así no tan perfectas». Se tiró la de rayos X y se rehízo como **ilustración médica sobre fondo claro**: mano de piel
  real con el índice que se abre con un corte, como en su lámina «¿Por qué crujen los dedos?»: músculo rojo con fibras (textura en la cara
  trasera de la piel) y, junto al borde del corte, la piel y la grasa amarilla (sombreador: distancia al plano del corte); hueso marfil,
  cartílago azul, ligamentos y cápsula blancos, líquido azul lleno de burbujitas de gas que crecen al caer la presión y se juntan en la
  burbuja (contorno azul). Una primera versión con tubos de colores (arteria, vena, nervio) sobre rosa plano parecía un esquema: fuera.
  Pasos numerados como en una lámina y textos en tinta oscura. **Entregado el 14-11 a las 20:10** (47,1 s, −14,9 LUFS; ramas
  `render-ddo3-*`; la v1 de rayos X queda en `render-ddo-*` y una prueba intermedia en `render-ddo2-*`). Ojo con `fetch_compose.sh`: si
  falta `out/frames`, marca el trozo como hecho sin meter los fotogramas (crear la carpeta antes). Render a ≈ 2 s por fotograma; 6 máquinas de ayuda (rama `render-ddo2-*`).
  Lecciones: (10) **mano realista = una sola superficie**: campo de distancias (cápsulas de falanges y metacarpos, elipsoides de la palma,
  pulgar, membrana del pulgar y antebrazo unidos con mínimo suave) → marching cubes (tablas `triTable` de three) → normales del gradiente →
  esqueleto y pesos calculados (`13_skin.js`, `realHand`). Montarla con piezas (tubos, cápsulas, bolas en los nudillos) parece un maniquí.
  (11) **Fondo claro**: destellos con mezcla normal (lo aditivo blanco no se ve), HUD en tinta oscura con halo blanco (`bigText` `halo`,
  `callout` `light`), y la burbuja como sombreador con borde azul (si es blanca y translúcida se pierde sobre el líquido claro).
  (12) **Ventana en la piel**: la piel lleva 5 planos de corte con `clipIntersection = true`; la carne de dentro (cara trasera, rosa) lleva 4
  planos «quedarse dentro» (unión) para que solo se vea en la franja del índice, y usa solo los triángulos de esa zona (mucho más rápido).
  (13) Las matrices de un `InstancedMesh` empiezan en la identidad: inicializarlas siempre (34 esferas de radio 1 taparon la mano entera).
- **«El jefe de Nvidia dimite»** (`projects/nvidia_dimision/`, guion 13-11-2026): Javi: «uno sobre la dimisión del dueño de NVIDIA, y al final
  que la pregunta no sea rara sino algo como: ¿crees que por una infidelidad tienen que obligarle a dimitir?». Actualidad → reel de prueba.
  Guion de 148 palabras con todo atribuido (`FUENTES.md`): carta del 8-11 («fui infiel a mi mujer»), investigación del consejo (si fue objetivo
  de espionaje extranjero), dimisión aceptada el 11-11 y anunciada el 12-11, «más de un 13 %» al abrir (la cifra que cumplen todas las fuentes;
  la de «601.000 millones» no se pudo confirmar y no se usa). Sin nombrar a las mujeres; sin Congreso ni Trump (tono político). Desde esta sesión
  WebFetch no abre los medios (la red no deja pasar esos dominios): los datos se cruzan con varias búsquedas. MP3 de Javi (13-11, **voz Roger v4**,
  no Danny): 51,1 s; vídeo de 52,0 s. Escena sobre el kit de GTA «el dinero» (`10_parts.js`, cámara y HUD): una alianza gigante cae como el mazo
  sobre un chip genérico y lo parte (`14_objects.js`: `ringObj`, `chipObj` en dos mitades), la silla de director vacía se va rodando con «ha
  dimitido» (`execChair`), vitrina con la carpeta de la investigación, y cinco pedestales (calendario de años y placa; la carta que se escribe a
  máquina, el sello «ABIERTA», la placa que cae; la campana y el panel con el −13 %; la lupa, el micrófono, las siluetas sin cara y el
  organigrama; la balanza vida privada / su cargo). Lección (8): **el suelo pulido refleja los paneles de luz del `RoomEnvironment`**: el pedestal
  a 178° salía lavado, casi blanco (en GTA también); se arregla girando el entorno (`scene.environmentRotation.y = Math.PI / 2`), no bajando su
  intensidad. Render en las 6 máquinas (`render-nvd-1…6`) + aquí (2676–3120).
- **«GTA 6: el dinero»** (`projects/gta6_dinero/`, 12-11-2026): Javi: «el de odontología ha sido un completo caos, vamos a hacer otro de GTA…
  con otro enfoque: lo que va a ser GTA 6, el dinero… cosas de mucho interés para la gran parte de la población». Guion de 141 palabras
  (gancho 16: «Ninguna película de la historia ha ganado tanto dinero como este videojuego»; respuesta: 3.200 M$ el primer año según los
  analistas, más que la película más taquillera; cierre «¿Pagarías 80 € por un videojuego?» + «mándaselo a quien dice que jugar es tirar el
  dinero»). Voz a su velocidad natural (51,2 s). Primera versión: un paseo marítimo de día con torres de billetes (en `web/src_playa/`); **Javi la
  rechazó: «no quiero este tipo de cinematográfica ya que no es muy realista o formal, lo hacemos como el de Derecho, que fue un arrollo de
  visitas»** → **regla: para los vídeos informativos, el estilo de Derecho** (sala oscura de museo, pedestales de madera con haz de luz, objetos
  reales de madera, latón, cristal y papel, HUD de Derecho), no la maqueta low-poly de colores. Versión 2 sobre el código de Derecho
  (`10_parts.js`, `03_flow.js`): la caja de GTA 5 cae como el mazo sobre cien bobinas (`15_center.js`), vitrina de GTA 6, pedestales con fajos y
  medalla, copias frente a Brasil, sello «NO» y maqueta del rascacielos, precio con tique y la balanza (`14_objects.js`, `20_stations.js`).
  Arreglado en `vitrine()` de Derecho: la peana y la tapa salían como bloques altos (`rbox` con los lados cambiados). Render en las 6 máquinas
  (`render-gtdd-1…6`; las ramas `render-gtd-*` son de la versión de la playa) + esta sesión (2820–3126). Arreglos tras el QC, con re-render
  solo de los trozos tocados (`render-gtdf-1…6` + 2905–2975 aquí; luego `render-gtdg-1…6` para 669–950): de la vitrina al primer pedestal
  salían un fogonazo blanco (al girar, el punto al que mira la cámara pasaba a 0,36 m de ella), luego 0,7 s de suelo vacío y un barrido borroso
  junto al pedestal → la cámara **retrocede en línea recta mirando siempre al centro**, sube, pasa por encima del pedestal y baja delante (la
  vitrina y el centro se alejan y el pedestal entra desde abajo); de la balanza al centro vuelve por el hueco de 205°; los haces de luz se apagan
  solo mientras la cámara los atraviesa (`coneFade` en `30_camera.js`); destellos de un fotograma en las bobinas al levantarse → `capGlint`
  (`14_objects.js`); en «más que cualquier película» la bobina de la película más cara quedaba justo detrás de la caja de GTA 6 y su rótulo
  parecía señalar la caja → la bobina, delante de su columna (26 capas = 659 M$; tenía 30) y el plano un poco a la izquierda (`render-gtdh-1…6`
  para 1749–2222). Lecciones: (1) para depurar la cámara, imprimir `camAt(t)` con `EVAL` en `capture.mjs`
  (`console.error("ERROR …")` sale en el registro): los vuelos que pasan a menos de ≈ 3 unidades de un objeto gigante llenan la pantalla;
  (2) los rótulos 3D, en la zona segura (entre ≈ 480 y 1.250 px de alto) y lejos de los titulares del HUD (≈ 1.330–1.600 px); (3) bucle
  suave: claves de cámara simétricas en −0,4 / 0 / 0,5 y END−0,4 / END / END+0,5, y lo que sale en el primer segundo rebobina en el último
  medio segundo; (4) para comparar dos objetos, mirarlos en perpendicular a la línea que los une (si no, uno tapa al otro); (5) las caras
  metálicas planas y pulidas que giran reflejan el foco en un fotograma suelto (valor ≈ 30) y el resplandor lo vuelve una mancha blanca:
  limitar su brillo por debajo del umbral del resplandor (1,7) con `capGlint`; buscarlos contando píxeles casi blancos fotograma a fotograma;
  (6) para pasar a un objeto que queda detrás de la cámara, mejor retroceder sin girar (como un travelling hacia atrás) que girar y volar: no
  hay barridos ni fotogramas vacíos, y el objeto nuevo entra por abajo o por un lado; (7) en el QC, mirar cada rótulo con su objeto: que nada
  lo tape desde la cámara y que el rótulo no caiga encima de otro objeto (si no cabe por un lado, `callout` le da la vuelta).
- **«Odontología por dentro»** (`projects/odontologia/`, 12-11-2026): primer vídeo del plan del 11-11 (carreras, una al día a las 10:00) y
  primero con **la voz a su velocidad natural** (TEMPO 1.0: 54,0 s → 50,4 s solo quitando silencios largos; vídeo de 51,3 s). Javi: «hazlo muy
  profesional con mucho flujo óptico y lo más realista posible» → el estilo de la huelga (ciudad de día con gente) reutilizado: `16_city.js`
  adaptado (peatones que van y vuelven por las aceras —bucle perfecto—, gente en la plaza y ≈ 1.300 dentistas con bata que salen de la facultad),
  `17_teeth.js` (dentadura gigante de 28 dientes con su forma, raíces, encías, brackets de acero con ligaduras de colores, alambre, empaste,
  muela que sale y férula transparente), `15_map.js` (Europa: `mapa_europa.py`, proyección ortográfica; la UE en verde con ✓ y España en rojo),
  `20_stations.js` (facultad en corte con un piso por año, cartel de la clínica cuyo panel «ESPECIALISTA» se cae, el ortodoncista con máster,
  estrellas y placa tachada, las seis solicitudes con sello «RECHAZADA»). **Entregado el 12-11 (10:50)**: 51,3 s, 60 fps, −15,1 LUFS.
  Lecciones: (1) los dientes tienen que ir con las mismas proporciones que la arcada (si se estiran solo a lo ancho parecen fichas); (2) las
  raíces, más cortas que la encía o asoman como pinchos; (3) en `fetch_compose.sh`, al copiar de otro proyecto, el `sed` cambió
  `compose_huelga.py` por `compose_odontologia.py` (nombre que no existe) y el montaje no arrancó: comprobar el nombre del script de montaje.
- **«Huelga general 11-N»** (`projects/huelga/`, 11-11-2026, el mismo día de la huelga): Javi: «hazlo lo mejor, más enganchante y
  profesional que puedas… que con este vídeo despeguemos la cuenta». Guion v2 de 169 palabras (gancho «Hoy hay huelga general en toda
  España… y no es solo por los sueldos»; promesa «¿Y si la haces, te pueden despedir? Te lo digo al final»; re-gancho con el coste de
  Conpymes; respuesta al final con el art. 28.2 de la Constitución y el art. 6 del RDL 17/1977; «¿Tú la haces o vas a trabajar?»).
  Voz: su MP3 (67,4 s) → Parakeet + `ajustar_voz.py` al 112,5 % → 55,6 s; vídeo de 56,6 s (3.393 fotogramas). **Cambio de estilo pedido por
  Javi** con una captura de referencia (un reel de 1,5 M de «me gusta» de una maqueta 3D low-poly de colores vivos, de día, con cielo,
  nubes y tierra en corte): «toma referencias como esta y hazlo lo más realista posible con gente por la calle en huelga, todo muy vistoso,
  el mayor flujo óptico posible». Escena (`16_city.js`): avenida de día con edificios de balcones y persianas, comercios cuyas persianas
  metálicas bajan de golpe en cadena (primer segundo), árboles, farolas y nubes low-poly; ≈ 5.000 personas instanciadas por piezas
  (piernas, cuerpo, brazos, cabeza, pelo) que andan con frecuencias de ciclos enteros en todo el vídeo (bucle perfecto), con pancartas,
  banderas de los convocantes (solo el nombre, sin logos) que ondean y bengalas de humo rojo (puntos con tamaño propio y log depth);
  el mapa de España flotando como un globo (`15_map.js`, en corte con capas de tierra, onda roja desde Madrid y chinchetas); una pantalla
  gigante en una fachada (2012 → 2026); la plaza con objetos gigantes que se van transformando (monedas, casa con alquiler, balanza,
  torres de billetes, calendario, urna, Constitución, nómina); reloj de fachada a las 00:00, autobús de «servicios mínimos» y el cruce
  final. Cámara siempre en movimiento (vuelos, picados, giros de 180°) y al final rebobina por la avenida hasta el primer fotograma.
  Render: ≈ 10 s por fotograma en esta sesión (14–16 s con 3–4 a la vez); las máquinas de ayuda van más rápido (485 fotogramas en
  17–30 min). 6 máquinas (`render-hue-*`, 485 fotogramas cada una) + esta sesión (los 483 últimos). **Entregado el 11-11 (18:05)**:
  `out/huelga.mp4` (56,6 s, 60 fps, −15,2 LUFS), portada y miniatura; subir ese mismo día.
  **Lección**: Javi quiere este estilo de maqueta de día, vistoso y con gente, con muchísimo movimiento de cámara (mejor que los
  fondos oscuros de estudio de los vídeos anteriores) para los temas de actualidad.
- **«Veterinaria por dentro»** (`projects/veterinaria/`, 11-11-2026): Javi pidió un vídeo «que vuelva a optar por miles de miles de
  visualizaciones»; **Arquitectura y Psicología, NO** (Javi: «eso ya lo hemos hecho… lo quité porque no sirvió»: mirar siempre Metricool,
  `projects/` y Notion antes de proponer un tema). Guion de 174 palabras («…y un día vas a meter el brazo entero dentro de una vaca»;
  respuesta al final: palpación rectal en Reproducción). Voz: su MP3 al **112,5 %** (Javi: «solo 12,5 % más rápida, no 15 %») → 58,9 s;
  vídeo de 59,8 s (3.590 fotogramas). Escena: clínica en miniatura y una vaca de tamaño real que revienta la pared (el primer fotograma
  ya es la pared saltando: `T_HIT` negativo); animales de plástico hechos con secciones (`13_animals.js`: vaca, ternero, perro canela,
  gato atigrado, caballo, cerdo, gallina) con manchas de ruido 3D en el sombreador (atributo `aop`, sin costuras), rayos X con dos planos
  de recorte por animal y esqueletos generados con las mismas medidas; Anatomía en una plataforma giratoria (cada animal llega al centro
  y el escáner lo barre cuando se nombra); Farmacología, Microbiología (garrapata, microbios que saltan a una persona: zoonosis),
  Producción (granja, pienso, ADN), Cirugía, lo que comes (supermercado y matadero con veterinario oficial y sello) y Reproducción (vaca
  en rayos X con útero, ternero y el brazo con guante largo). Bucle: la pared se rebobina y las poses de los animales se funden con las
  del principio. Efectos: biblioteca del canal (`compose_vet.py`). Render en las 6 máquinas «Lanzamiento · render 1–6» (`render-vet-1…6`).
  Lecciones: (1) en 9:16 no caben 6 animales de lado: plataforma giratoria, uno en el centro; (2) un plano de recorte fijo que corta a
  todos los animales de una plataforma que gira vuelve sólidos a los de atrás: barrido por animal y por tiempo; (3) un perro con manchas
  negras se confunde con la vaca: perro canela; (4) **comprobar que ningún trozo que sale volando pasa pegado a la cámara**
  (`debug/trozos_camara.js`): en la primera versión un cascote tapó la pantalla 3 fotogramas en el segundo 0,6; ahora caen dentro de la
  clínica y se repitieron solo los fotogramas de la clínica (ramas `render-vet2-1…6`, ≈ 10 min). **Entregado el 11-11-2026 (13:20)**:
  `out/veterinaria.mp4` (59,8 s, 60 fps, 52 MB, −15,5 LUFS, uniones y bucle limpios), portada y miniatura; Notion «Listo»; subida
  propuesta vie 13 a las 18:00. Pendiente de permiso: borrar las ramas `render-vet-*` y `render-vet2-*`.
- **El perro robot con neuronas humanas** (`projects/robot_neuronas/`, 6-11-2026): Javi: «otro que no sea de publicidad sino de contenido,
  algo muy muy fuerte, por ejemplo algo de robots». Noticia de Cortical Labs (Australia). Guion primero → su MP3 (57,9 s) → ×1,08 y pausas
  recortadas (48,2 s; vídeo de 51 s). Escena (un solo plano que sigue al perro): perro robot blanco con cúpula de cristal y un chip de
  electrodos con neuronas rosas → «SIN CEREBRO» en la cabeza → pantalla «?» y candado «AL FINAL» → Australia dibujada en el suelo (contorno
  real de `engine/geo/countries-50m.json`) con el perro en Melbourne → picado al chip: electrodos, las neuronas se recogen y vuelven a crecer,
  medio de cultivo → estímulo/respuesta con osciloscopio → «PROGRAMA · EJEMPLO» → «izquierda, derecha, adelante» con la cámara DETRÁS (para
  que izquierda sea izquierda) → objetivo y ruta → cerebro holograma con el contador hasta 86.000.000.000 → «UN PUÑADO» → despiece → «SIN
  REVISAR» → Pong y un pasillo de videojuego genérico → «¿DERECHOS?» (gira la cabeza hacia ti). 21 efectos nuevos de ElevenLabs.
  Trucos que sirven para otros vídeos: (1) **bucle exacto con algo que anda**: el mapa y el polvo se repiten cada 3,6 m y el perro acaba
  3,6 m más allá (la cámara va pegada a él), con la semilla del polvo por baldosa (`seedOf`) y sin deriva; (2) el paso sale de la distancia
  recorrida (+ lo girado) y la zancada se ajusta para que quepa un número exacto de pasos; patas con IK de dos huesos; (3) una cúpula de
  cristal delante de la cámara lo llena todo de neblina: su opacidad baja al acercarse; (4) `clearcoat` sin rugosidad hace un punto
  brillante con cada luz puntual (el marco de la pantalla): sin clearcoat; (5) **al unir los módulos chocan los nombres** (`PR` es la
  resolución, `PL` los colores, `burst`, `TEAL` ya existen): comprobar duplicados antes de probar; (6) el cerebro se lee como cerebro visto
  desde arriba: dos hemisferios con la cara de dentro plana y un sombreador que brilla en los surcos (donde el ruido cruza 0) y en el borde.
- **ADE «no tiene salidas»** (`projects/ade/`, 7-11-2026): Javi: «un vídeo potencial muy potencial […] algo muy controversial como ADE,
  el falso humo de que ADE no tiene salidas». Guion primero (159 palabras) → su MP3 (63,7 s) → Parakeet + `ajustar_voz.py` solo con las
  pausas recortadas, sin acelerar: 58,0 s (vídeo de 59 s en bucle exacto). Datos: Infoempleo Adecco (ADE 3,67 % de las ofertas frente a
  1,57 % de la segunda), U-Ranking 2026 (80,3 % trabajando, 42,1 % con puesto de universitario, 32.427 €, 14.988 graduados), Ley 22/2015,
  CNMV GT 4/2017 y la oposición de Inspector de Hacienda (CONFIRMAR U-Ranking y que no hay ranking de Infoempleo de 2026 con otro orden).
  Escena: maqueta de un edificio de oficinas cuya fachada se abre con «Ahora, lo feo»; lluvia de ofertas «ADE» desde el primer fotograma y
  la señal verde de SALIDA que se apaga («no tiene salidas») y se enciende («Salidas tiene»); torres de folios con una torre fantasma («el
  doble… y no llega»); 100 figuritas (entran 80; 34 suben en un ascensor de cristal a despachos dorados; a 46 se les cae el birrete);
  700 graduados nuevos; tres despachos con su cerradura (calendario de 3 años y examen, certificado, temario); la llave «ADE» que no gira
  en ninguna y abre el portal; candados en cascada; escalera «ATAJO» que se tacha y se cae; pregunta «¿Auditoría o banca?».
  **Entregado el 7-11-2026** (`out/ade.mp4`, 59 s, 60 fps, 51 MB, −15,0 LUFS, uniones y bucle limpios; subida propuesta mar 10 a las 10:00).
  Render: 0–204 aquí + las 6 máquinas del robot (ramas `render-ade-1…7`; la 3 hizo también 204–420 porque esta sesión se reinició tres veces). Lecciones: (1) **un reinicio del proceso de la sesión mata
  los renders en segundo plano**: lanzarlos con `setsid nohup …`, comprobar con `pgrep` al volver y relanzar (`SKIP=1` reanuda);
  (2) bucle con lluvia: la lluvia empieza antes del 0 (inicios entre −1,6 y 1,8 s) y al final los folios pasan de las torres a la lluvia
  cuando la cámara ya no ve las torres; (3) en vertical no cabe un edificio con 4 despachos por planta: 3 por planta (0,78 de ancho) y la
  cámara a ≈ 2,4; (4) una llave vista a lo largo de su eje se ve de canto: el ojo se gira hacia la cámara en cada fotograma.
- **«GTA 6 ocupa 212 gigas»** (`projects/gta6/`, 9-11-2026): Javi: «vamos a hacer el del GTA porque ocupa 212 gigas, pero de la mejor
  manera posible y que sea una barbaridad de vídeo muy muy enganchador». Guion reescrito sobre la propuesta del análisis (164 palabras):
  gancho «GTA 6 todavía no ha salido… y ya no te cabría en el móvil», escala (212 GB según Rockstar, más que 50.000 canciones, el doble
  que Red Dead 2, hora y media con 300 megas), reenganche «el programa es lo de menos», respuesta «no te estás descargando un juego: te
  estás descargando una ciudad… con cada ladrillo ya pintado», cierre «¿PlayStation o Xbox?» + «mándaselo a quien ya está haciendo hueco».
  Su MP3 (60,3 s) → 55,6 s con pausas recortadas (vídeo de 57 s). Escena (nada del juego): un móvil en una mesa del que brota una columna
  de cristal con datos y, encima, una ciudad tropical en miniatura (hoteles pastel, torres, palmeras instanciadas, playa, noria, coches
  en bucle exacto); caja de 128 GB que revienta; regla 0–200 GB; discos que caen; columna de Red Dead 2; fibra con pulsos; cubito de
  código en un césped (enorme → diminuto); la fachada, el coche y la cara se despegan como pegatinas (debajo, la forma gris), suben al
  cielo con su cuadrícula de píxeles y vuelven; pared mitad borrosa / mitad nítida; ondas de sonido que se guardan en la columna; la
  ciudad entra en el móvil (plano de recorte en la pantalla: todo lo de la ciudad solo se ve por encima); un ladrillo pintado; iconos
  que salen del móvil («haciendo hueco»). **Entregado el 9-11-2026** (`out/gta6.mp4`, 57 s, 60 fps, 50 MB, −15,3 LUFS, uniones y bucle
  limpios; subida hoy a las 18:00). Render entero en las 6 máquinas (ramas `render-gta-1…6`, ≈ 25 min). **El saldo de efectos de
  ElevenLabs se agotó** (quedan 3 créditos; la clave no tiene permiso para ver cuándo se renueva): 10 efectos nuevos + reutilizados.
  Lecciones: (1) en vertical, una columna ancha tapa todo: columna estrecha y cámara lejos (≈ 8 para la torre entera); (2) la cámara no
  puede ir en línea recta entre dos puntos de la ciudad: pasar por arriba de los edificios; (3) las palmeras tapan calles vistas desde
  arriba: el coche que corre va por una avenida sin palmeras; (4) bucle exacto con texturas que corren: desplazamientos con vueltas
  enteras (`k · t / END`) y las luces de la ciudad se apagan al volver al móvil; (5) la hoja de un objeto que se despega tiene que separarse
  hacia la cámara e inclinarse: si solo gira sobre su borde, no se ve.
- **«Te lo explicaron mal: por qué vuela un avión»** (`projects/avion/`, 10-11-2026): Javi: «vamos a hacer otro vídeo para hoy, sobre por
  qué los aviones se mantienen en el aire». Guion (170 palabras): creencia rota con autoridad («te explicaron en el colegio… y esa
  explicación está mal. Lo dice la NASA»), cifra (575 t, A380), reenganche «¿cómo vuela un avión boca abajo?», respuesta «un avión no
  flota: se sujeta empujando el aire hacia abajo… todo el rato», cierre «¿ventanilla o pasillo?» + «mándaselo a tu profe de física». Su MP3
  (62,1 s) → 55,4 s sin acelerar (vídeo de 56,5 s). Escena: aula sin techo en un campo; un A380 genérico en el cielo detrás de la pizarra
  (teleobjetivo: a 135 m y 50 m de alto se lee entero en vertical); la pizarra en dos capas (el dibujo de tiza se despega: el ala de tiza se
  rellena y sale volando en 3D); el «mito» con dos bolitas pegadas al ala y una línea de meta en el borde de salida; túnel de viento con
  fondo NEGRO (como el de Cambridge) y flujo CALCULADO (ala de Joukowski con la condición de Kutta: líneas de corriente, pulsos de humo,
  la bolita de arriba cruza la meta 0,5 s antes, la corriente que sale hacia abajo con 9°, colores de presión Cp); avioneta roja con tren
  fijo y humo que se da la vuelta; el avión visto de frente y desde abajo (alas a lo ancho) con bloques de aire que caen, flechas que lo
  levantan y la estela «todo el rato», que sigue cayendo en el plano final del aula. **Entregado el 10-11-2026** (`out/avion.mp4`,
  56,5 s, 60 fps, 39 MB, −14,9 LUFS, uniones y bucle limpios; subida hoy a las 20:00). Render en las 6 máquinas (`render-avion-1…6`,
  ≈ 15 min). Efectos: todos reutilizados de la biblioteca (sin saldo de ElevenLabs); «jet» y «helice» son mezclas más graves/agudas de
  efectos del canal. Lecciones: (1) en 9:16 con fov 34 el encuadre solo tiene 19,5° de ancho: un avión de 46 m necesita ≈ 150 m de
  distancia (o fov 50 en el cielo); (2) un InstancedMesh cuyas instancias se mueven necesita `frustumCulled = false` (si no, three.js lo
  recorta con una esfera vieja y desaparecen el humo o los bloques); (3) un cristal transparente con color, aunque sea al 12 %, aclara a
  gris un fondo negro detrás: opacidad ≈ 3 %; (4) un cielo azul fuerte hace que se vea todo lo blanco (avión, humo, estela); (5) los
  subtítulos cambian de altura por plano (entre el avión y la pizarra al principio y al final; arriba en el resto).
  **Versión 2 realista (mismo día, a petición de Javi**: «que sea muy muy realista, con nubes, pájaros volando, sombras, la proyección de
  sombras, algunas nubes de fondo grises, que se vea el suelo como montañas debajo… y los primeros segundos con la imagen del avión volando»;
  luego: «no pongas corte de pizarra y avión, empezamos con una escena única de avión volando de forma realista, con una cámara dron desde
  arriba atrás… la explicación con la pizarra es perfecta; la avioneta, cámara única»). `web/src/13_world.js`: valle de 22 km con montañas
  (ruido «ridged»), parcelas de campos giradas, río (cauce tallado), 9 pueblos (casas instanciadas), nubes de 7-12 sprites por grupo a la
  altura del avión y lejos del pasillo de la cámara (vistas desde arriba parecen charcos grises), nubes grises al fondo sin niebla, sombras
  de las nubes cocidas en los colores del suelo, sombra del avión con el sol (la cámara de sombra sigue al avión), dos bandadas de ánsares
  en uve con aleteo, cielo con bruma y halo del sol, reflejos del cielo (PMREM de una escena con el cielo). Mallas de suelo: fina de 16 m
  donde mira el dron, media de 42 m y lejana de 600 m (cada una hundida bajo la más fina). Planos «big»/«acro»: cámara pegada al avión o a
  la avioneta (claves relativas) y desenfoque de movimiento solo del movimiento relativo (si no, todo sale borroso). Render: ramas
  `render-avion2-1…6`. Lecciones: (6) en el suelo, cualquier color por altura baja (grava del río) pinta charcos en las hondonadas: atarlo a
  la distancia al río; (7) sprites de nube vistos desde arriba = manchas grises: ponerlas a la altura de la cámara.
  **Versión 3 (mismo día; Javi: «está un poco lento, al principio es una imagen monótona, que se pase antes del avión a la pizarra y se
  mueva la cámara… y el avión que se vaya moviendo a los lados, arriba, abajo»)**: el dron dura solo hasta «…y esa explicación» (3 s) y
  barre alrededor del avión bajando; el avión hace eses (±9 m a los lados, ±5 m arriba y abajo, con alabeo y cabeceo, todo función de u:
  vale el bucle); la pizarra entra en «esa explicación» con la cámara rodeándola (equis en «mal», sello en «NASA», 575 t); en el cielo la
  cámara también gira. Bucle con velocidad: las claves del dron de antes del 0 y de después de END son las mismas (`LOOPK`), así el
  primer fotograma ya se mueve. Ramas `render-avion3-1…6`.
- **Serie «Reto: 10 clientes en 30 días», capítulo 1** (`projects/serie_cap1/`, 10-11-2026; sube el jueves 12 a las 10:00): Javi grabó 7
  tomas a cámara en su mesa (IMG_8695, 8699, tres trozos de 8707 que son una sola toma, 8709, 8712; los .mov están en la carpeta de trabajo
  de la sesión, no en git). Pidió: «profesionaliza la grabación… subtítulos que salgan por detrás de mi cabeza… cambios de plano… que en
  la pantalla aparezcan las cosas que voy comentando… cuando diga 3,6M de visualizaciones que aparezca ese número de la pared rompiéndola y
  poniéndose a mi lado… decoración importante en la pared… cambia el fondo para que sea mucho mucho más profesional», con 5 referencias de
  tarjetas de cristal (@brunomedia_) «adaptadas a Kiria y a lo que voy diciendo». Cómo está hecho: (1) recorte de Javi con Robust Video
  Matting (ONNX en CPU, `matte.py`, 8,6 fps); (2) `fondo.py`: fondo limpio por toma (mediana con Javi tapado), máscara de pared (claro y liso
  + geometría: por encima de la mesa y fuera del monitor), pared nueva de listones de nogal sobre fieltro negro iluminada con la luz real de
  la toma, neón «kiria.ai» (tubo con el degradado de Kiria), LED detrás del monitor y cuadro con el perro robot; la decoración se diseña una
  vez en la toma maestra a8695 y se lleva a cada toma con su semejanza (SIFT sobre monitor y teclado); bordes de Javi descontaminados con el
  fondo viejo, F = (I − (1−α)·B)/α; (3) `web3d/`: la pared se agrieta dos veces y revienta (Voronoi extruido con la misma textura, polvo,
  astillas) y sale «3,6M» (Anton pasado a typeface con `fuente_typeface.py`); (4) `web/overlay.html`: subtítulos de una línea detrás de la
  cabeza (Anton + palabra clave en Instrument Serif cursiva amarilla), marcador «RETO 0/10 · DÍA 1/30», tarjetas de cristal por frase (el
  desenfoque de debajo lo hace `montaje.py` con los rectángulos que da la página), cupón KIRIA10 y cierre «El método Kiria, cada jueves»;
  (5) `montaje.py`: tomas al 106 % (rubberband), zoom distinto en cada corte con un «punch» al entrar, color, viñeta y grano; `sonido.py`:
  49 efectos de la biblioteca de ElevenLabs. **Entregado el 10-11-2026 (21:05)**: `out/serie_cap1.mp4`, 55,2 s, 60 fps, 3.310 fotogramas,
  −15,3 LUFS, portada y miniatura 4:5. Render en 3 trozos a la vez aquí (`montaje.py final f0 f1` y `montaje.py junta`; la unión se hace
  descodificando: el concat sin recodificar perdía 2 fotogramas en cada unión). El «3,6M» va delante de Javi (si no, su pelo lo tapaba)
  y las tarjetas de la izquierda no pasan de x = 480 (no tapan la cara). Javi (10-11, noche): «el vídeo y la edición están perfectos»; la cifra pasa a 3,7M («hemos
  llegado a 3,7 millones de views») y el orden a gancho → Kiria como herramienta → el reto (8699 + 8709) → descuento. Después: «revisa
  bien los vídeos… elimina la repetición de quedarse hasta el final… el levantamiento de la silla… los contratiempos»: los trozos de
  `montaje.py` (SEGS) pueden repetir toma para quitar tropiezos (fuera el 2.º «quédate…», «metas» y una pausa;
  «en la página kiria.com» se quedó porque Javi lo pidió: «en el final has saltado una parte importante»; 54,2 s). Las palabras, tarjetas y efectos van por nombre de toma (`textos.py` marca las palabras quitadas). No se usan máquinas de
  ayuda: el repositorio es público y harían falta los .mov de Javi; render aquí en 4 trozos a la vez. **Versión final entregada el 10-11 (22:35)**:
  54,2 s, 60 fps, −15,3 LUFS. Lo que Javi tiene que mejorar al grabar (velocidad, tono, micrófono, gestos…): `projects/serie_cap1/MEJORAS.md`.
- **Parrilla de publicación del 9 al 22-11** (`web_estudio/ventas/parrilla_publicacion_kiria.pdf`, 9-11-2026): Javi pidió «un guion de los
  vídeos que tenemos que subir a cada día, incluso si subimos varios, profesional». Reglas (1 informativo al día; 2 solo si son de distinto
  tipo y con 6 h o más entre ellos; 10:00 y las noticias cuanto antes), las dos semanas día a día, lo que necesita Javi con fecha y la
  lista para cada publicación. **Versión 2 (mismo día, a petición de Javi)**: Javi no tiene Facebook (fuera), Tapas ya está subido y
  Psicología no se sube; empieza con GTA el lunes 9 a las 18:00, martes sin vídeo nuevo, miércoles carrera con creencia rota (tema del
  análisis), jueves capítulo 1 de su serie, viernes «Cómo se hace un vídeo de 900.000», sábado historia real (reserva: Neveras). PDF avisado
  al chat «Plan escalabilidad Kiria». **Versión 3 + serie nueva (9-11)**: Javi no puede grabar bien dentro de los bares (no tiene gafas que
  graben), así que su serie pasa a «Reto: 10 clientes en 30 días», grabada en su mesa (a cámara, su móvil, su ordenador y los mensajes de
  los negocios con los nombres tapados), con marcador «0/10». Guion de rodaje frase a frase (plano y duración de cada trozo):
  `web_estudio/ventas/guion_rodaje_serie_kiria.pdf` (capítulo 1 «El reto» jue 12, capítulo 2 «Lo que me han dicho» jue 19 con huecos para
  sus números reales; 3–5 en resumen; cómo grabar y mandar los archivos; otras cosas suyas sin salir a la calle).
- **«La tapa gratis no existe»** (`projects/tapas/`, 8-11-2026): primer vídeo **puente** del plan de crecimiento (negocios por
  dentro: gusta a todos y además a los dueños de negocios). Javi: «cómo es posible que los bares que sirven tapas gratis obtengan beneficio,
  no lo digas así, dilo de la manera más profesional y enganchante posible». Guion primero (156 palabras) → su MP3 (55,8 s) → Parakeet +
  `ajustar_voz.py` solo con pausas recortadas: 50,5 s (vídeo de 52 s en bucle exacto). Datos: guías de Granada (caña con tapa 2,50–3,20 €),
  Ley del IVA (hostelería al 10 %: 0,27 € de 3 €), coste de la cerveza ≈ 0,50 € (estimación del sector, Qamarero: barril de 30 l, ≈ 150
  cañas), la sal y la sed (Unión de Mutuas). Escena: un bar de Granada de noche, de una planta para que se vea la Alhambra encima (fondo
  pintado en un lienzo lejano, sin niebla, con las luces de la ciudad en la colina); la etiqueta «GRATIS» que se raja; la caña convertida en
  un vaso gigante con capas (IVA gris, cerveza dorada, «lo que queda» verde con iconos de tapa, local, sueldos y moneda); picado a la bodega
  (barril y tubo por el que sube la cerveza); las rondas con tapas cada vez mejores; la sal y el medidor de sed; la tapa que vuela y se
  queda como el letrero del bar (con aro de luz) y la gente que entra; un cartel de publicidad de pago que se apaga con «ellos te la
  sirven…»; las otras tiendas de la calle con un plato vacío y «?»; el camarero pone otra tapa con su etiqueta (bucle). 15 efectos nuevos
  de ElevenLabs. **Entregado el 8-11-2026** (`out/tapas.mp4`, 52 s, 60 fps, 38,9 MB, −15,3 LUFS, uniones y bucle limpios; subida propuesta
  vie 13 a las 10:00). Render entero en las 6 máquinas de ayuda (ramas `render-tapa-1…6`, ≈ 20 min). Lecciones: (1) **un nombre del
  objeto `S` puede estar ya cogido** (`S.flow` era el polvo: la cerveza del tubo es `S.beerFlow`); (2) al renderizar por trozos, el orden
  dentro del fotograma importa: colocar la tapa nueva ANTES de la etiqueta que la sigue (si no, en el primer fotograma de un trozo la
  etiqueta lee la posición vieja); (3) la palabra que se dice tiene que verse entera cuando se oye: la cámara llega al cartel con
  «publicidad», no después; (4) `srcLine` mide el texto y lo encoge si no cabe; (5) un cielo de noche no puede ser un negro plano:
  degradado y miles de luces; (6) `sfx_eleven.py nombre…` regenera solo esos efectos (los muy flojos, como un pico de 0,03, se repiten).
- **Anuncio de la web «¿Qué hace que alguien se pare?»** (`projects/promo_web/`, 6-11-2026): Javi: «vamos a hacer un video para
  promocionar la pagina de kiria […] algo muy profesional». Guion primero → su MP3 (34 s) → `engine/alinear.py` + `ajustar_voz.py` ×1,06
  (29,9 s, vídeo de 33 s). Escena: un móvil gigante tumbado es el escenario; publicaciones con productos «TU MARCA» (los de la web) que caen
  al vacío por el borde; la cinta se para en «pare»; foto → se sube → el tarro sale en 3D a la peana con focos, vuelta y onda de la voz;
  portadas reales de nuestros vídeos; cámara de cine que se deshace («0 CÁMARAS»); contador 3.200.000 y «3,2 M» en 3D; la barra del vídeo
  con el primer segundo; **rebobinado** de toda la escena hasta el primer fotograma (dos relojes: `t` del vídeo y `sceneT` de la escena,
  `20_anim.js`); cierre con la web real («Vídeos que paran el scroll.», «Pedir propuesta») y el perfil con el enlace en la bio. Sin precios.
  Ojo: (1) el reconocedor de ElevenLabs puede poner el inicio de una palabra en el silencio de antes (y `ajustar_voz.py` metía la pausa
  dentro de la palabra anterior): `alinear.py` ya lo corrige; (2) **`fetch_compose.sh` mata TODOS los `render_local.sh` y capturas de la
  máquina al reunir los fotogramas**: no renderizar dos vídeos a la vez aquí (mató el render del anuncio al acabar Derecho); (3) para
  rehacer un vídeo antiguo, `out/` no está en git: los trozos siguen en sus ramas `render-*` y solo falta el trozo que se hizo aquí.
- **Derecho, reenviado el 6-11-2026** (Javi: «pásame de nuevo el vídeo de derecho con la miniatura y la descripción», más descripción para
  TikTok y la foto de perfil): faltaba el trozo 0–726 (hecho en las 6 máquinas, ramas `render-der-g1…g6`, con `projects/derecho/render_chunk.sh`);
  además el trozo antiguo `render-der-e` tenía el suelo naranja liso de 3455 a 3645 (58–60,8 s, la textura de madera no salió) y daba un
  salto al pasar al siguiente: rehechos aquí. Foto de perfil de TikTok = la de Instagram (`projects/lanzamiento/whatsapp/foto_canal.png`).
- **El mayor robo cripto · hackeo a Binance** (`projects/cripto/`, 5-11-2026): de la lista de noticias virales (Javi: «Vamos a hacer el
  video de las criptomonedas»). 15 frases, 60 s, un solo plano en bucle: el portátil del ingeniero con la videollamada y las monedas ₿
  metiéndose en la pantalla; la cartera caliente de cristal detrás; el programa espía (bicho negro de ojos rojos) baja por el cable, espera
  y salta a otros dos portátiles; 1.400 monedas salen por diez cadenas de bloques con reloj 00:00→20:00; torres del récord (×4 frente a
  Bybit 2025); FBI / «LO NIEGAN»; cuatro cadenas se congelan (≈ 2.850 M$); la cartera se vuelve a llenar («LO PONE BINANCE»); «SOSPECHA».
  Datos en `FUENTES.md`; cabecera con «VÍDEO HECHO CON IA · KIRIAAI.COM» y comentario fijado con la web. Se montó primero con la voz de
  Danny generada por mí (`engine/tts.py`, ×1,12): **error de orden**, Javi dio él la voz (su MP3 de 71 s, «…pvc_s50_sim75_v4») →
  tiempos por palabra con `engine/alinear.py`, ×1,13 para 60 s, y se volvió a renderizar entero (ramas `render-crv-*`, ≈ 35 min con las
  6 máquinas + esta; la versión provisional quedó en `out/old_tts/`). En la revisión, el sello «29 OCT 2026» y el reloj se pisaban
  ≈ 0,7 s: arreglado en `40_hudplan.js` y rehechos solo los fotogramas 2100–2175. **Entregado el 5-11-2026** (`out/cripto.mp4`, 60 s,
  −14,9 LUFS; subida vie 6 a las 18:00). Notion: fila «El mayor robo cripto (hackeo a Binance)».
  Ojo: el trozo 900–1440 se cayó en la máquina 2 (se cerró Chromium) y lo reanudó ella misma; los registros (`fetch.log`, eventos de las
  sesiones) van en hora UTC (Madrid = UTC+1 en noviembre). Al volver a renderizar, usar un prefijo de ramas NUEVO (si no, `fetch_compose.sh`
  mete los trozos viejos) y quitar `out/DONE`.
- **Lanzamiento 2 · Tu producto, en 3D** (`projects/lanzamiento2/`, 5-11-2026): 6 frases, 23 s, sin precios. Un tarro «TU MARCA · Fresa»
  sale de una polaroid y salta a la peana del visor de kiriaai.com; las seis presentaciones (caja, bolsa, tarro, botella, lata, taza) son
  las mismas formas y etiquetas que la web (código portado de `web_estudio/index.html` a `web/src/12_l2.js`); móvil con la tienda (el dedo
  gira el tarro y lo añade a la cesta), vídeo en redes, «DOMINGO» y «Pruébalo con el tuyo»; cierre «comenta KIRIA». Voz Danny v4 (×1,04),
  efectos del lanzamiento 1. **Entregado el 5-11-2026** (`out/lanzamiento2.mp4`, −15,1 LUFS, ramas `render-l2-*`; subida vie 6 a las 10:00).
  Ojo: los reinicios de la sesión matan los procesos en segundo plano (render local y `fetch_compose.sh`): comprobar y relanzar.
- **Química vs Ingeniería Química** (`projects/quimica/`, 4/5-11-2026): duelo de carreras (Javi: «el de magisterio ya está subido hazme el
  de quimica»). Gancho: una fábrica química en miniatura dentro de un tubo de ensayo que rompe el cristal y crece hasta su tamaño real;
  laboratorio delante y planta (reactor, columna, tuberías, camión cisterna) detrás, en un solo plano. 12 frases, voz Danny v4 con los
  ajustes de Javi (`engine/tts.py`, ×1,08), 22 efectos de ElevenLabs. Datos: U-Ranking 2025 (afiliación 81,2 % / 84,6 %; base media de
  cotización 27.253 € / 31.202 €, egresados de 2019); el orden de las columnas lo confirma la búsqueda, las cifras exactas se confirman en
  el PDF antes de publicar (u-ranking.es no se abre desde la sesión). **Entregado el 5-11-2026** (`out/quimica.mp4`, 59 s, −15,1 LUFS,
  render en ramas `render-qui-*` en ≈ 20 min con las 6 máquinas; subida prevista jue 5 a las 18:00). Notion: fila «Química vs Ingeniería Química».
- **El túnel del Banco Central** (`projects/robo_banco/`, 4-11-2026): idea de Javi («el mayor robo de la historia de un banco»). Lo honesto:
  el mayor del mundo fue el del Banco Central de Irak (2003, con una carta); se cuenta Fortaleza (2005), «el mayor robo a un banco de la
  historia de Brasil». Cambios de Javi al guion: empezar por «Cavaron un túnel…», sin Irak, contar cómo rompieron el suelo de la cámara,
  1 min. Maqueta en corte de noche (casa del «GRAMA SINTÉTICA», avenida acortada, túnel con vigas/luz/ventilación, losa de 1,10 m con
  acero y agujero de 75 cm que se perfora dejando la capa fina, cámara acorazada con palés de billetes, puerta redonda). 27 efectos de
  ElevenLabs (máx. 4 peticiones a la vez). Voz provisional con `engine/tts.py --similitud 0.75`; luego la de Javi (ajustada a ×1,09).
  **Entregado el 4-11-2026** (`out/robo_banco.mp4`, 62 s, render en ramas `render-robo2-*`, −15,2 LUFS; subida prevista mié 4 a las 19:00).
  Datos: grosor ≈ 1,1 m OK; las herramientas (martillos y discos) no se confirman y las cámaras no grababan (no es que no funcionaran):
  aclarado en la descripción («Para ser exactos»). Portada «CAVARON UN TÚNEL DE 78 METROS».
- **Magisterio** (`projects/magisterio/`, 1-11-2026): idea de Javi (desmentir que Magisterio es «solo collares de macarrones»). 60 s (Javi
  pidió vídeos de 60 s, no más largos) y **todo dentro del aula de Infantil** (Javi: «que no se salga del entorno de Magisterio»): pizarra
  con tiza, rincones, mesas con macarrones, mesa de la maestra. Voz generada aquí con `engine/tts.py`; efectos reales con `sfx_eleven.py`.
  Entregado el 1-11-2026 (61,2 s, 60 fps, 50 MB, −15 LUFS). Render: esta máquina va a ≈ 0,3–0,4 fotogramas/s con esta escena; con
  6 máquinas de ayuda (`render_chunk.sh A B X` → ramas `render-mag-1…6`, `fetch_compose.sh` las recoge y compone) tardó ≈ 30 min.
  Pendiente de permiso: borrar las ramas `render-mag-*` y archivar las 6 sesiones «Render Magisterio».
- **Economía** (`projects/economia/`, 1-11-2026): «La bolsa española subió un 58 %… y 96 de cada 100 fondos lo hicieron peor».
  Todo dentro de una sala de bolsa (panel LED, cinta de valores, mesas de operadores). Voz de Javi (su MP3, Danny v4),
  efectos solo de ElevenLabs (`sfx_eleven.py`, 27). 60,1 s, 60 fps, −15 LUFS. Render: esta máquina 0–600 + 6 de ayuda
  (`render-ecob-1…6`) ≈ 30 min; tras revisarlo se rehízo 55,5–57,7 s (el panel quedaba vacío en «esto no es asesoramiento
  financiero»: ahora sale grande). Antes de publicar: confirmar en el PDF de SPIVA el «2 de 50» y el +58,4 % (ver DESCRIPCION.txt).
  Pendiente de permiso: borrar las ramas `render-ecob-*` y archivar las 6 sesiones «Render Economía».
- **Gafas de esquí** (`projects/gafas/`, 2-11-2026): idea de Javi («por qué las gafas de esquí tienen colores… polarizadas…
  esquiador en la nieve → el sol → los rayos → desmontar las gafas», «profesional y cinematográfico») y «que las gafas resalten
  en naranja». Esquiador congelado con la nieve suspendida a contraluz → rayos del cielo y del suelo → cristal de hielo con el
  espectro y la UV → la nieve devuelve el 80 % y quema el ojo → gafas grandes desmontadas capa a capa (espejo, lente UV,
  polarizado con ondas y rejilla, cámara de aire) → categoría 3 con 100 fotones → día nublado: la lente naranja entra de izquierda
  a derecha y vuelve el relieve (la nieve se aplana fuera de la lente: `RELIEF` en `10_world.js`) → duelo naranja/espejo → bucle.
  Voz de Javi (su MP3, 58,8 s), 28 efectos de ElevenLabs. Render: esta máquina 0–385 + 8 de ayuda (`render-gafas-1…8`); las
  de ayuda iban a ≈ 100 fotogramas/min (un trozo de 400 en ≈ 4 min), mucho más rápidas que esta (≈ 20/min).
  Entregado el 2-11-2026 (59,75 s, 60 fps, 50 MB, −15 LUFS) con portada «¿NARANJA O ESPEJO?». Javi se queda con esa versión 1
  (en 49,9–50,5 s la cámara pierde un momento las gafas al rodearlas; le propuse arreglarlo y dijo que no hacía falta).
  Pendiente de permiso: borrar las ramas `render-gafas-*` y archivar las 9 sesiones «Render Gafas» (la 4 se repitió).
- **Medicina** (`projects/medicina/`, 2-11-2026): Javi pidió «uno del mismo estilo que Derecho porque ha arrasado». Plantilla de
  Derecho (figuritas, pedestales con haz de luz, HUD, cámara con zambullida en una lámina). Martillo de reflejos gigante sobre
  100 figuritas con bata (quedan 3 doradas: «menos de 4 de cada 100 pueden elegir Dermatología») → vitrina «especialista» →
  libros y huesos → negatoscopio «aquí falla» → estaciones (cuerpo sano, lo que falla, clínicas, hospital, hoja del MIR con
  reloj) → corte al campo de 15.129 figuritas (9.225 doradas = plazas; las 4 primeras filas = Dermatología, «agotada antes
  del 500») → residencia R1–R5 → 6 + 5 = 11 libros y cirujano → ¿quirófano o consulta? → bucle. Voz: su MP3 (69,5 s → sin
  pausas y atempo 1,04 → 60,1 s). 37 efectos de ElevenLabs. Render: esta máquina 0–200 + 8 de ayuda (`render-med-1…8`).
  Entregado el 2-11-2026 (61,1 s, 60 fps, 51 MB, −15 LUFS) con portada «MEDICINA · MENOS DE 4 DE CADA 100». Ojo: la
  plantilla de Derecho no traía `web/package.json` y las máquinas de ayuda fallaron 55 min sin three.js (copiarlo siempre).
  Antes de publicar: confirmar presentados MIR 2026 y el número exacto de cierre de Dermatología (ver DESCRIPCION.txt).
  Pendiente de permiso: borrar las ramas `render-med-*` y archivar las 8 sesiones «Render Medicina».
- **La cerradura por dentro** (`projects/cerradura/`, 3-11-2026): primer tema que no es una carrera («explica por dentro la
  cerradura y cómo abrir una puerta con una radiografía»). Enfoque honesto: se enseña el método del resbalón para que se evite
  (echar la llave). Escena propia (no plantilla): puerta a escala (1 unidad = 10 cm) que se vuelve transparente, bombín de perfil
  europeo cortado por la mitad (pitones de latón, contrapitones de acero, muelles, llave con dientes que los sube), leva y cerrojo
  de dos vueltas, vista en planta con plano de corte (`clipPl` + tapas rayadas) para el resbalón y la radiografía (una mano «RX ·
  EJEMPLO», en planta solo su línea de corte), 200 casitas con alarma roja. Primer segundo: el portazo visto en rayos X (post
  `xray`). Truco técnico: si un material cambia de opaco a transparente hay que poner `needsUpdate` (si no, three.js lo deja opaco).
  Voz: su MP3 (59,5 s → sin pausas largas → 52,7 s). 30 efectos de ElevenLabs. Render: esta máquina 3160–3217 + 8 de ayuda
  nuevas (`render-cer-1…8`, ≈ 10 min) y, para los arreglos, las 8 de Medicina ya abiertas (`render-cer-m/n/p/q*`, trozos de
  ≈ 56 fotogramas en ≈ 3 min; `overwrite_chunks.sh` mete encima un tramo rehecho). Entregado el 3-11-2026 (53,6 s, 60 fps,
  46 MB, −15,1 LUFS) con portada «UNA RADIOGRAFÍA PUEDE ABRIR TU PUERTA · si solo das el portazo».
  Lecciones: (1) Javi quiere ver fotos del proceso mientras se hace y que se REUTILICEN las máquinas ya abiertas (no abrir
  nuevas); (2) a una máquina de ayuda NO se le puede dar un segundo encargo si su primer mensaje decía «no hagas nada más»: las
  8 de la cerradura lo rechazaron y se perdió una hora sin darme cuenta. Al crearlas, decir «espera más trozos míos» y comprobar
  con list_events que cada una arranca; (3) un material que pasa de opaco a transparente necesita `needsUpdate`; (4) revisar los
  trozos según llegan (bolas negras, reflejo de luz y el cerradero tapando el bombín se arreglaron rehaciendo solo esos tramos).
  Pendiente de permiso: borrar las ramas `render-cer-*` y archivar las 8 sesiones «Render cerradura».

## Herramientas y accesos
- **Voz de Javi en ElevenLabs** (1-11-2026, del nombre de su archivo): Danny (`wnKyx1zkUEUnfURKiuaP`), modelo **v4** (`eleven_v4`),
  velocidad 1,00, estabilidad 0,50, similitud 1,00. Con la voz que generé yo (modelo v2 y efectos sintetizados y de ambiente) a Javi
  **no le gustó el audio**: o él manda su MP3 (se sincroniza con `asr_parakeet.py` → `ajustar_voz.py`) o se usa `engine/tts.py`
  (ya con sus ajustes). **Efectos: solo de ElevenLabs, uno por suceso, en el instante exacto y cortados cuando el suceso termina**
  (nada de fondo continuo ni sonidos sintetizados). Modelo de Parakeet: se baja de las «releases» de sherpa-onnx en GitHub (≈ 490 MB).
- **Voz de Javi (su MP3) → tiempos por palabra**: copiarlo a `projects/<p>/assets/voz_original.mp3` y
  `ELEVENLABS_KEY_FILE=<archivo fuera del repo> python3 engine/alinear.py projects/<p>` (Scribe de ElevenLabs: la clave no tiene permiso
  de alineación forzada; la del entorno da «Invalid API key») → `ajustar_voz.py` → `env_voz.py`. Sin descargar Parakeet. ≈ 1 min.
- **Voz y efectos desde la sesión**: `python3 engine/tts.py projects/<p>` (voz de Danny + tiempos de cada palabra, sin reconocedor)
  → `ajustar_voz.py` → `env_voz.py`; efectos realistas: `projects/magisterio/sfx_eleven.py` (copiar y cambiar la lista).
- **`ajustar_voz.py`: copiar el de `projects/lanzamiento/`** (4-11-2026). En los demás proyectos el recorte de silencios QUITA del centro
  la duración de `PAUSE`/`INNER_MAX` en vez de DEJARLA: con silencios poco más largos que ese valor casi no queda pausa (en la toma de Javi
  del lanzamiento, 0,09 s tras «cámara» y 0,02 s tras «redes…»). En el de lanzamiento ya deja la pausa indicada; los vídeos ya entregados
  no se han tocado.
- **Metricool**: conectado en claude.ai (1-11-2026); publicar solo tras la revisión de Javi.
- **ElevenLabs**: la clave está como secreto del entorno «Predeterminado»; el entorno añade el encabezado `xi-api-key` a las peticiones a
  `api.elevenlabs.io` (no hay que ponerla en el código). Uso: voz Danny para guiones y efectos de sonido realistas.
  Voz Danny: `voice_id` **wnKyx1zkUEUnfURKiuaP** (modelo `eleven_multilingual_v2`). Efectos: `POST /v1/sound-generation`.
  Ojo (1-11-2026): la clave guardada en el entorno daba «Invalid API key»; Javi dio una clave nueva (sin permiso `user_read`,
  pero con voz, voces y efectos). Si vuelve a fallar, pedirle que la actualice en Network secrets del entorno; nunca escribirla en el repo.
- Dominios pedidos para el entorno: `www.boe.es`, `boe.es`, `www.ciencia.gob.es` (verificar datos), `polyhaven.com`, `api.polyhaven.com`,
  `dl.polyhaven.org` (texturas, modelos y luces HDRI CC0 para más realismo). Comprobar en cada sesión nueva que responden.
- Reconocedor de voz: Parakeet TDT v3 (sherpa-onnx), ver `projects/derecho/asr_parakeet.py` (el modelo se descarga aparte).
- **Vídeos grabados por Javi**: la app de Claude comprime los de más de ≈ 30 MB (a 720p). Que los suba a una carpeta de **Google Drive**
  compartida con «cualquier persona con el enlace» y bajarlos con `python3 engine/baja_drive.py <enlace> <carpeta>` (el entorno
  «Predeterminado» ya deja drive.google.com y drive.usercontent.google.com desde el 15-12-2026). Nunca se suben al repo.
- Plan futuro: tarea programada nocturna (buscar noticias del nicho, analizar competencia, guion, voz, vídeo con plantillas fijas) y
  publicación vía Metricool **solo tras revisión de Javi** al principio. Conectores sugeridos: Metricool y vidIQ (claude.ai → conectores).

## Negocio (vender vídeos a empresas)
- **Cambio de plan (Javi, 6/7-11-2026)**: el público de la cuenta son jóvenes y estudiantes (69 % Latinoamérica) y así no llegan
  empresas; el contenido debe atraer a dueños de pequeños negocios (lo que funciona en redes con nuestros datos, negocios por dentro,
  noticias que les afectan, casos reales de la zona). Sus 6 pasos para escalar: adquisición (orgánico, colaboraciones, puerta a puerta,
  publicidad; audiencia fría → templada con educación), autoridad (discurso, lo que dicen otros, casos de éxito), conversión
  (cualificar, educar, propuesta: por qué, a quién, qué consigue, en cuánto tiempo y garantía; cierre como consecuencia natural),
  entrega y retención (low → mid → high ticket), recomendaciones con premio y números (leads, coste por cliente, lo que deja cada
  cliente, suscripciones y bajas: «MUY IMPORTANTE»). Javi reparte ≈ 100 tarjetas en Motril y Granada desde el 7-11.
  En Notion (Centro de producción): «🤝 Visitas a empresas · guion y plan de clientes» (guion de 5 pasos con la demo de la web en el
  móvil del cliente, objeciones, mensajes de seguimiento a los 0/2/5/10 días, escalera de precios, recomendaciones y KPI),
  «🎯 Empresas · leads» (`collection://6e34e876-1fb1-4d5f-bc2c-7a87fd7e0791`) y «📊 KPI semanales · ventas»
  (`collection://7b8bc88a-bf52-436b-bf42-ba1207508d5a`). Pendiente de Javi: la garantía, el premio por recomendar y si hay muestras gratis.
  Decir siempre «visualizaciones», no «personas» (Derecho: 887.817 visualizaciones, 733.000 personas).
  **Plan comercial completo** (7-11-2026): Notion «🧭 Plan comercial · de la calle al cliente» (embudo de 6 estados, negocios A/B,
  lista de la noche antes con «Idea de vídeo», explicaciones, visita, objeciones, llamadas en frío, de seguimiento y tras la entrega, mensajes,
  propuesta escrita, cobro, entrega, recomendaciones y rutina semanal). La tabla de leads ganó «Por visitar», Prioridad, Instagram,
  Idea de vídeo y Teléfono del negocio.
  **Plan de crecimiento** (Javi, 8-11-2026: «¿cambiamos de contenido o seguimos con el nicho y vendo yo en persona?»): Notion
  «📈 Plan de crecimiento · de visitas a clientes». Decisión: **dos públicos, una marca** (≈ 60 % alcance con carreras e historias,
  ≈ 30 % puente —negocios por dentro, historias de negocios, cómo hacemos un vídeo viral, antes y después con negocios reales— y ≈ 10 %
  Javi en primera persona: serie «Vendo vídeos con IA a los negocios de mi pueblo», grabada por él y editada por mí). Los clientes salen
  del motor local: visitas, colaboraciones de Instagram con cada negocio, Perfil de Empresa de Google, Facebook y grupos de comercios,
  asociaciones y prensa local. Servicio nuevo propuesto: «Grábalo tú, lo editamos con IA» (precio de Javi). Metas a 30 y 90 días
  (9.000 y 20.000 seguidores; 5 y 20 clientes). Partida: 5.011 seguidores (6-11), ≈ 2 seguidores por cada 1.000 visualizaciones.
  **Chat «Plan escalabilidad Kiria»** (`session_014gBm8SfARWLK3AmTNFKY9M`, creado el 8-11-2026 a petición de Javi): es el sitio del plan de
  crecimiento. Allí se le pasa toda la información del plan, **siempre que se pueda en PDF** (`web_estudio/ventas/plan_crecimiento_kiria.pdf`,
  se regenera con `node web_estudio/ventas/hacer_pdf.mjs plan_crecimiento.html plan_crecimiento_kiria.pdf "Plan de crecimiento · de visitas a clientes"`;
  sin emojis en el PDF: salen como cuadrados).
  **Código KIRIA10** (Javi, 7-11-2026): 10 % hasta el 30-11-2026, anunciado en la web (se quita solo el 1-12); el código lo crea Javi en
  Stripe (pasos en `web_estudio/README.md`). Javi lo pidió como «KORIA10» y confirmó que era KIRIA10.
- Web del estudio: `web_estudio/` (ver su `README.md`; v1 oscura en la rama `web-estudio-v1`). Vista previa privada:
  https://claude.ai/artifact/31hjcpiCg4H1Wdvx2Qb8vy. **v2 (1-11-2026, noche)**: portada blanca con cabeza humana (cerebro
  rojo) y cabeza de IA (azul) que se juntan y explotan al deslizar; globo 3D con arcos desde España («De España, para todo
  el mundo»); sección «Anúnciate en kiria.ai» (patrocinio) y 3 planes con precios pendientes. Reglas de Javi: en la web solo
  el total del canal (3,2 M en 7 días), nunca cifras de un solo vídeo ni visitas en las tarjetas.
- **Precios de Javi (2-11-2026, ya con +1 €)**: Básico 15–30 s 5,99 € · Publicidad 30–45 s 8,99 € · Completo 45 s–1 min 12,99 € ·
  Pro +1 min 15,99 €. Packs: 4 vídeos/mes −10 %, 10/mes −12 %, 30/mes (uno al día) −15 % sobre la suma. Difusión en kiria.ai:
  +2 € por cada vídeo.
- **Gustos de Javi para la web (2-11-2026)**: mayoritariamente oscura; nada de recuadros amarillos para destacar (letra en otro
  color: degradado rojo → azul); quiere mucho movimiento (cabezas, globo, rueda 3D…); no enseñar idiomas ni datos de público. Sin mención al IVA. Página de pago `#pago` lista: falta crear la cuenta de Stripe y pegar
  los enlaces en `PAY_LINKS` (ver `web_estudio/README.md`); mientras, el pedido se manda por correo o Instagram.
- **Contacto en la web (2-11-2026)**: NUNCA el teléfono de Javi ni WhatsApp; dudas por Instagram **@kiria.ai** o por correo.
  Pago sin Bizum (solo tarjeta y Apple Pay/Google Pay).
- **Webs para empresas (2-11-2026)**: con fotos de la empresa 250 € y con fotos nuestras 350 €, pago único, todo incluido (con IA). Tabla completa en `web_estudio/README.md`. Web v3: rueda 3D de trabajos, «Sobre nosotros», cookies y textos legales. Marcas: Élite Bomberos, Bomberados, Fersalv, Beauty Salon Merche.
- **Web SIN publicar (Javi, 3-11-2026): «no quiero que esté publicada aún, solo aquí para ir supervisando».** Se supervisa en
  el Artifact. Estuvo ~50 min en GitHub Pages; la rama `gh-pages` quedó vacía (la dirección da 404). Publicar solo cuando Javi
  lo pida: `./web_estudio/publicar.sh --publicar` (sin esa orden el script no hace nada). En la web publicada el formulario se
  envía solo con FormSubmit; el primer mensaje hace que FormSubmit mande a Javi el correo «Activate Form» (hay que pulsarlo).
  La sesión no puede borrar ramas remotas (el proxy de git corta `push --delete`).
- **Productos en 3D (3-11-2026, idea de Javi)**: en «Webs», antes de los planes, el visitante sube la foto de su producto y lo ve en
  caja, bolsa, tarro, botella, lata, taza o foto en 3D, girándolo como el globo (three.js solo en ese apartado). Ver README.
- Falta de Javi: nombre comercial y dominio, qué se hizo para Fersalv y Beauty Salon Merche, logos y permisos, contacto (correo, WhatsApp,
  Instagram), plazos, precios, opiniones y datos legales (titular, NIF, dirección).
- Legal en España (orientativo, confirmar con gestor): aviso legal (LSSI), privacidad (RGPD) y cookies; para cobrar, alta de autónomo
  (modelo 036 en Hacienda, epígrafe 961.1/961.2/844 según el caso, RETA con tarifa plana ≈ 88 €/mes el primer año en 2026), IVA 21 %
  (303 trimestral, 390 anual), IRPF (130 trimestral si es actividad empresarial), VeriFactu obligatorio para autónomos desde el 1-7-2027.
  ElevenLabs necesita plan de pago para uso comercial.

## Canal de YouTube
Kit hecho en `projects/canal/`: `perfil.png`, `banner.jpg`, `DESCRIPCION_CANAL.txt` («Las carreras, por dentro»).
