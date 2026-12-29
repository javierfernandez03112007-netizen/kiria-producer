# Música original para los vídeos (sin derechos de nadie)

Nació el 24-12-2026 con VÉRTEBRA: Javi pidió «la música que tenía al principio, que vaya de menos a más, esa épica como de Avengers». La de una película no se
puede usar (silencian el vídeo): se compone **una propia con el mismo espíritu**, sin copiar su melodía ni nombrar la película. Plantilla: `projects/armadura/musica/`.

## Cómo se hace (≈ 20 min de máquina, gratis)
1. **Marcas del vídeo primero**: cortes y golpes grandes en segundos. Se elige un tempo que haga caer los compases en ellos (VÉRTEBRA: 100 pulsos por minuto, compás = 2,4 s;
   a 24 fps también va bien 96 = 15 fotogramas por pulso). Un silencio en medio (el casco a oscuras) permite volver a clavar la segunda parte donde haga falta.
2. **La nota de partida sale del vídeo**: si el plano ya trae sonido con acorde (los clips de IA suelen), se mide y la música nace de él.
3. **`partitura.py`**: melodía, armonía y ritmo escritos a mano en código. Arco que funciona: nota tenida y latido → cuerda corta en ostinato → tambores → trompas con el tema →
   todo el metal → redoble y corte en seco → silencio → coro → tema completo → despegue en mayor → acorde final.
4. **`mezcla.py`**: toca cada familia con fluidsynth y el banco MuseScore General (licencia MIT; `apt-get install fluidsynth musescore-general-soundfont`), varios músicos por
   parte, sala de grabación, grave de cine en los golpes y arco de volumen. Exporta el mp3.
5. **Montaje** (`con_musica()` en `ia/montaje.py`): los efectos bajan 2,5 dB (reactores y silbidos largos, 4–7), la música cede un instante en cada golpe fuerte y se quita el sonido propio
   de los planos con acordes que choquen. El principio se sube unos 5 dB para que se oiga en un móvil. −15 LUFS.

## Lo que se ha aprendido
- **Microsilencio antes del golpe grande** (0,16 s a −20 dB): el golpe pasa de no notarse a saltar 18 dB. Un redoble que llega igual de fuerte hasta el golpe se lo come.
- **Clímax claro**: metal grave en quinta y octava (la tercera, arriba), 4 golpes de tambor por compás y no 7, poca saturación. Llenarlo todo baja la calidad.
- **La máquina no oye**: comparar versiones con `engine/oidos.py` (dos modelos libres que puntúan) y medir nivel por segundo, golpes y tempo. Quien decide es Javi, con auriculares.
- Probado y descartado: ACE-Step 1.5 (genera música desde un texto, libre, ≈ 70 s por toma en procesador): no sigue el arco ni los instantes, y puntúa peor que la partitura.
- **Varias versiones con la misma partitura:** `VERSIONES` en `partitura.py` guarda el tempo, dónde se corta, dónde despega y dónde acaba. `acento` = compás del golpe grande del principio: antes, solo ostinato de persecución; después entra
  todo dos compases antes. `letras` = segundo en que se enciende un rótulo: cada letra con su nota de arpa y campana, el acorde crece y el golpe suave cae con la última.
- **Rejilla en fotogramas:** a 96 pulsos por minuto y 24 fps, un pulso son 15 fotogramas y un compás 60; así cortes y golpes se escriben en fotogramas exactos (`ia/planos2.py`).
- **La mezcla también va de menos a más.** Los efectos largos (chorros, silbidos) tapan la orquesta del principio sin que se note en el nivel total: se miden música y efectos POR SEPARADO, segundo a segundo. En `ia/montaje2.py`: `SUBE` (dB extra
  de la música por tramos, +8 al empezar), `ARCO` (dB del conjunto) y `HUECOS` (un instante de aire antes de los dos golpes mayores). Objetivo que funcionó: golpes de 4 a 12 dB por encima de la música y 4–5 dB más de volumen al final que al principio.
- **Alargar una espera:** se mete un compás entero (o los pulsos que hagan falta) en la partitura y en la imagen a la vez, así lo de después sigue a tempo (`VERSIONES[3]`: la segunda parte va anclada en `tb`). En la espera, los efectos
  a −18 dB o menos, un latido por pulso y una nota sin melodía que crece de −25 a −16 dB; 0,09 s de silencio y entra la luz. Si los efectos se quedan a su nivel normal, no hay tensión: se mide por medio segundo.
- **Un compás de aire en mitad del clímax** (`VERSIONES[4]`, `espacio`): al salir a la estratosfera se callan los tambores y el metal y queda el coro, la cuerda alta, el arpa y una trompa lejana sobre un acorde ancho con séptima mayor (asombro);
  en los dos últimos pulsos, un redoble que vuelve a empujar. El picado de después pega el doble. Armonía: Sib (despega) → Mib (el planeta) → Fa (se lanza) → Sol (aterriza).
- **Efectos que no están en la biblioteca** (`projects/armadura/ia/efectos.py`, con números y sin derechos): arcos eléctricos (chasquidos de medio milisegundo en ráfagas + zumbido de 100 Hz), chispazo, subida por nubes, aire de altura,
  algo que llega de lejos, algo que pasa rozando (el tono baja justo al cruzar) y caída con el viento cortado al tocar el suelo.

## Golpes y clics que dan gusto (29-12)
No es música: es `engine/satisfactorio.py` con grabaciones reales de dominio público en `engine/sonidos/`. Cómo se usa y lo que se ha medido (la grabación manda; notas solo en los cierres), en `engine/FORMATO_DESPIECE.md`.
