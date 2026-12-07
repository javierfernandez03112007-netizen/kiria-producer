# Reglas del motor kiria.ai (todas obligatorias en cada vídeo)

## Las cuatro reglas de retención
1. **El primer segundo es lo más raro del vídeo.** Nada de título, «hola» ni logo: una imagen imposible o
   inesperada que obligue a parar el dedo (un billete que se derrite, una casa que respira, una moneda que se
   aplasta en dónut…). El tema se entiende después. La primera frase de la voz es un **hook** sacado de
   `engine/HOOKS.md` (45 plantillas; mejor si se combinan dos): corta, verdadera y con una promesa que el vídeo cumple.
2. **Cada frase se ve justo cuando se oye.** Lo que se nombra aparece en ese mismo instante (±0,05 s) y los
   objetos se TRANSFORMAN en lo que se dice: si la voz dice «dónut», el objeto que hay en pantalla se aplasta
   hasta ser un dónut. Herramientas: `engine/web/cues.js` (segundo exacto de cada palabra a partir de
   `tiempos.json`) y `engine/web/morph.js` (`Morpher`: esfera, dónut, tortita, cubo, moneda, cilindro, cono,
   billete, gota, anillo, píldora, corazón… y `squash` para el aplastamiento elástico).
3. **La respuesta llega al final.** El guion abre una pregunta en los primeros segundos y no la responde hasta
   el cierre (bucle abierto). En medio se dan pistas, nunca la respuesta. Plantilla: `engine/GUION.md`.
4. **El tiempo en pantalla va según la importancia (Javi, 6-12-2026).** Nada de planos monótonos: la cámara de dron mirando un edificio
   por fuera durante segundos aburre. **Lo poco importante** (situar un lugar o una fecha, pasar de una idea a otra) **dura muy poco: ≈ 1 s
   por plano, 1,5 s como mucho**; si su frase dura más, se cubre con varios planos cortos distintos, nunca con uno largo, y en el guion se
   dice en pocas palabras. **Lo importante** (la pieza o la idea que explica el vídeo) se lleva el tiempo: grande en pantalla, clara,
   explicada paso a paso y visualmente correcta (que funcione como de verdad). En el plan de imagen, cada frase va marcada **CLAVE** o
   **RELLENO** antes de construir nada. Lo que no: en «La central del Niágara», 6,2 s dando vueltas al edificio por fuera y 4,6 s de paisaje
   de noche para «Buffalo»; tocaba ≈ 1 s por fuera y entrar a los generadores.
   **Y sin cortes de cámara (Javi, 7-12-2026: «que se vea el vídeo muy fluido, que no haya cortes de cámara al cambio de plano»)**: los
   «planos cortos» de lo poco importante son **tramos rápidos de un mismo recorrido de cámara**, no cortes. Dentro de un escenario, una sola
   cámara continua (la del último fotograma de un plano = la del primero del siguiente, con la misma velocidad). Entre escenarios, **cortes
   escondidos en movimiento**: el plano que sale acaba con el cuadro tapado por algo de su escena (una columna oscura que cruza, un hueco, una
   nube de polvo) con la cámara moviéndose, y el que entra lo destapa siguiendo **el mismo movimiento** (misma dirección en pantalla). Nunca
   un fundido a negro sobre una imagen quieta. Primer vídeo así: «El ascensor de Otis» (`projects/ascensor/web/PIEZAS.md`, tabla de límites).

## Honestidad
- No inventar cifras. Cada dato con fuente en `FUENTES.md`; los ejemplos propios, marcados «EJEMPLO».
- No culpar a países ni dar causas políticas: atribuir («según el BCE…»).
- «No es asesoramiento financiero» cuando el tema sea de finanzas personales.
- Sin logotipos reales de marcas; sin direcciones reales; vídeo de archivo solo de dominio público.

## Estilo
- Monocromo (negro, blanco y grises). Cámara siempre en movimiento; los datos aparecen mientras se mueve.
- Cambios negro↔blanco solo acercándose a un objeto blanco o negro; nunca una bola o círculo que crece.
- Poco desenfoque. Figuras de ingeniería (cotas, despieces, solo aristas) mejor que gráficos al uso.
- Subtítulos palabra a palabra (`engine/subs.py`): palabra clave en recuadro, emojis en gris.
- Letra de los subtítulos: **Impact** (`Subs(..., face="impact")`, tamaño ≈ 96, contorno 8). No se sube al repo por licencia:
  `python3 engine/fonts/get_impact.py` la baja del paquete oficial (necesita `apt-get install cabextract`).
- 1080x1920, 30 fps, ≈ 60 s (o lo que pida la voz), bucle: el último fotograma enlaza con el primero.
- Voz en español de España (ElevenLabs). Audio estéreo AAC.
