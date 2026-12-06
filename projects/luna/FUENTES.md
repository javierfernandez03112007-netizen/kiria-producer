# Fuentes: «El programa que llevó al hombre a la Luna se tejió a mano» (el programa de la Luna)

Guion del 6-12-2026. Cada frase con su fuente. Las páginas no se pudieron abrir desde aquí (la red del entorno no resuelve casi ningún
dominio): lo citado sale de los fragmentos que devuelve el buscador para esas mismas páginas.

## 1, 4 y 5. «Se tejió a mano» · «unas mujeres pasaban hilo de cobre por miles de anillos diminutos» · «si el hilo cruzaba el anillo, era un uno; si lo rodeaba, un cero» · «nada podía borrarlas»
- El programa del ordenador de guiado del Apolo (AGC) se guardaba en **memoria de cuerdas** («core rope»): hilos de cobre que pasan por dentro
  o por fuera de anillos magnéticos. **Un hilo que pasa por dentro de un anillo es un 1; si lo rodea, un 0.** Lo tejían a mano, con una aguja,
  sobre todo mujeres, en la fábrica de Raytheon (Waltham, Massachusetts); el programa lo hacía el Laboratorio de Instrumentación del MIT.
  - IEEE Spectrum, «Software as Hardware: Apollo's Rope Memory» https://spectrum.ieee.org/software-as-hardware-apollos-rope-memory
  - Ken Shirriff, «Software woven into wire: Core rope and the Apollo Guidance Computer» (2019)
    https://www.righto.com/2019/07/software-woven-into-wire-core-rope-and.html
  - Science News, «Core memory weavers and Navajo women made the Apollo missions possible»
    https://www.sciencenews.org/article/core-memory-weavers-navajo-apollo-raytheon-computer-nasa
- «Miles de anillos»: 36.864 palabras de memoria fija y cada anillo guardaba varias palabras (12 por anillo, según Shirriff) → unos
  3.000 anillos. No se dice la cifra.
- «Nada podía borrarlas»: la memoria de cuerdas es de solo lectura; el programa queda fijado en el cableado (para cambiarlo había que volver
  a tejer). Shirriff, arriba. No se dice que la eligieran SOLO por eso (también por lo mucho que cabía).

## 2. «En 1961, Kennedy se propuso llegar a la Luna antes de que acabara la década»
- Mensaje especial al Congreso, 25-5-1961: «this nation should commit itself to achieving the goal, before this decade is out, of landing a
  man on the moon and returning him safely to the earth».
  - NASA History, «The Decision to Go to the Moon» https://www.nasa.gov/history/moondec.html
  - Miller Center (texto completo) https://millercenter.org/node/1689

## 3. «El equipo de Margaret Hamilton escribió las instrucciones para guiar la nave»
- Hamilton dirigió el equipo del MIT que hizo el programa de a bordo de los módulos de mando y lunar del Apolo (Medalla de la Libertad, 2016).
  - Space.com, «Margaret H. Hamilton: Apollo Computer Programmer» https://www.space.com/34851-margaret-hamilton-biography.html
  - CBS News, entrevista https://www.cbsnews.com/boston/news/margaret-hamilton-apollo-11-software-pioneer-interview
- Se dice «el equipo de»: no lo escribió ella sola.

## 6. «El 20 de julio de 1969, a minutos de posarse en la Luna, saltó una alarma: 1202»
- Cronología oficial del Apolo 11 (NASA SP-4029): primera alarma 1202 del módulo lunar a las 102:39:02 de misión (20:11:02 GMT); después,
  más alarmas (102:42:19, 102:42:43, 102:42:58). Toma de contacto: 20:17:39–40 UTC → la primera alarma saltó ≈ 6,5 min antes de posarse.
  - NASA, «Apollo 11 Timeline» https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm
  - The Planetary Society, Apollo 11 https://www.planetary.org/space-missions/apollo-11
  - Royal Museums Greenwich, «Apollo 11 Moon landing minute by minute»
    https://www.rmg.co.uk/stories/space-astronomy/apollo-11-moon-landing-minute-minute

## 7. «El ordenador iba sobrecargado. Pero el programa sabía qué hacer: soltó lo menos importante y se quedó con lo justo para posarse»
- Las alarmas 1202 y 1201 eran «Executive overflow»: el ordenador tenía más trabajo del que le cabía; se reiniciaba y volvía a lo esencial
  del aterrizaje en un instante, y el control de la misión dio el «adelante».
  - NASA Apollo Lunar Surface Journal, «Program Alarms» https://www.nasa.gov/history/alsj/a11/a11.1201-pa.html
  - Don Eyles, «Tales from the Lunar Module Guidance Computer» (2004) https://www.nasa.gov/history/alsj/a11/a11Eyles.html
  - Discover, «Apollo 11's 1202 Alarm Explained» https://www.discovermagazine.com/the-sciences/apollo-11s-1202-alarm-explained
- Margaret Hamilton, carta «Computer Got Loaded» (Datamation, 1-3-1971): el programa reconoció que le pedían más tareas de las que debía y
  su respuesta fue «eliminate lower priority tasks and re-establish the more important ones» (quitar las tareas menos importantes y
  quedarse con las importantes, las del aterrizaje).
- No se dice la causa de la sobrecarga (datos del radar de encuentro; las versiones no coinciden en si fue un error de la lista de
  comprobación o del diseño) ni que el sistema de prioridades lo hiciera Hamilton sola.

## 8. «Siete minutos después: “Houston, aquí Base Tranquilidad. El Águila ha aterrizado”»
- «Houston, Tranquility Base here. The Eagle has landed», a las 102:45:58 de misión: 6 min 56 s después de la primera alarma (102:39:02).
  - NASA Apollo Lunar Surface Journal, «The First Lunar Landing» https://www.nasa.gov/history/alsj/a11/a11.landing.html
  - This Day in Aviation (Tranquility Base) https://thisdayinaviation.com/tag/tranquility-base

## 9. «Todo ese programa ocupaba menos que una sola foto de tu móvil»
- Memoria fija del AGC (el programa): **36.864 palabras de 16 bits** (15 de datos + 1 de paridad) → 589.824 bits ≈ **72 KB** (67,5 KB sin la
  paridad). Memoria borrable: 2.048 palabras (≈ 4 KB).
  - NASA, «Computers in Spaceflight», cap. 2-5 https://www.nasa.gov/wp-content/uploads/static/history/computers/Ch2-5.html
  - Ken Shirriff, «Inside the Apollo Guidance Computer's core memory» https://www.righto.com/2019/01/inside-apollo-guidance-computers-core.html
- Una foto de 12 megapíxeles de un móvil ocupa ≈ 2–6 MB (HEIC ≈ 2,5–3,4 MB; JPEG ≈ 4–5,4 MB) → el programa entero cabe unas 30 veces
  en una sola foto. Se dice solo «menos que una sola foto».
  - Digital Photography School, «JPEG vs HEIC» https://digital-photography-school.com/jpeg-vs-heic
  - Apple Community (JPEG de 12 MP ≈ 4 MB, de 2 a 5 MB) https://discussions.apple.com/thread/8503981
- En la imagen: «UNA FOTO: ≈ 3 MB» y «TODO EL PROGRAMA: ≈ 72 KB».

## Lo que el guion NO dice a propósito
- Que Hamilton lo escribiera sola o que inventara ella el sistema de prioridades (fue su equipo).
- El apodo machista que le pusieron a esa memoria.
- La causa exacta de la sobrecarga y el combustible que quedaba al posarse (las cifras cambian según la fuente).
- Comparaciones de potencia con el móvil (solo la de memoria, que es la que tiene números claros).

## Imágenes que no son 3D
- La Luna llena del taller (por la ventana y en el macro de la aguja): foto «Moon nearside LRO 5000 (reflectance).jpg» del Lunar
  Reconnaissance Orbiter (NASA/GSFC/Arizona State University), dominio público, vía Wikimedia Commons
  https://commons.wikimedia.org/wiki/File:Moon_nearside_LRO_5000_(reflectance).jpg — copia en `assets/luna_llena.jpg`.
- La foto del móvil (un campo con un camino y nubes): «cloud_layers» de Poly Haven (CC0) https://polyhaven.com/a/cloud_layers
- El listado de código del plano de Hamilton imita el del programa del módulo lunar (nombres como SERVICER, AVERAGEG o GOTOPOOH); el
  código fuente del AGC es obra del Gobierno de EE. UU. y de dominio público (https://github.com/chrislgarry/Apollo-11).
- Todo lo demás (taller, anillos e hilos, módulo lunar, ordenador, calendario, atril, cohete) es 3D hecho para el vídeo, sin logotipos reales.
