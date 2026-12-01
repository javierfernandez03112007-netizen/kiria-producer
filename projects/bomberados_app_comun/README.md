# Serie «DÍA n/7» (anuncios de la app escritos por Adrián Luna) — motor común

Siete vídeos: `projects/bomberados_app_{ruleta,profeia2,flashcards,tests,elo,callejeros,retos}/`. Cada uno tiene
`GUION_PARA_GRABAR.txt`, `script.txt`, `script_tts.txt`, `DESCRIPCION.txt`, `video.json` (cues), `web/index.html` +
`web/<x>.js` (su escena), `sfx_track.py` (sus efectos; compose.py lo ejecuta), `preparar.sh` y `procesos`.

- `web/app.js`: plató oscuro con rejilla de puntos, brasas y halo; bloom, grano y viñeta; el MÓVIL 3D cuya pantalla es un
  lienzo (grabaciones REALES de `bomberados/app/` o recreaciones), tarjetas con lienzo, ruleta de 8 sectores como la de la
  app, placa BOMBERADOS dorada, mapa de España por puntos, iconos propios (sin logos), cámara por fotogramas clave
  (Hermite), titulares y chips en Bebas con la palabra clave en *naranja*, `window.DBG` para camcheck.
- `preparar.sh`: instala three.js en `web/node_modules` y saca los fotogramas de las grabaciones a `out/rec_*` (30 fps).
  El `preparar.sh` de cada vídeo lo llama. Hacerlo en cada máquina antes de renderizar.
- `sfx/`: biblioteca de efectos (ElevenLabs) de los vídeos de la app anteriores; `sfx_comun.py`: `LD()`, `nueva()`, `cierre()`.

Pasos por vídeo (como la plantilla de la Pregunta del día): voz de Javi en `assets/voz_original.mp3` → `asr.py` → `ajustar_voz.py`
(lee `voz` de video.json) → render → `compose.py` → `portada.py`. Sin voz: `tiempos_prov.py` para probar.
Ritmo de render en esta máquina: ≈ 2,3 s por fotograma por proceso (SwiftShader; 45 s a 60 fps ≈ 2.700 fotogramas).
