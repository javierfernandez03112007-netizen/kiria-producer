# Formato «Historia con cortes» (sin voz). En prueba desde el 28-11-2026

Nace de la lección de ese día (MEMORIA.md, «LECCIÓN GRANDE»): Javi rechazó cuatro metáforas abstractas seguidas porque «son muy frías, la gente se sale
al momento» y pidió «cosas con cambios constantes de planos, movimiento de cámara». Primer vídeo: `projects/intento_200/` («Intento 200», la idea
número 2 de cinco que eligió él).

## Qué es
1. **Una historia con personas** (caras con gestos, ropa reconocible, amigos) en un **sitio reconocible** (una plaza de una ciudad española, una calle,
   una casa), con **calidez**: luz de tarde dorada, otoño, noche con farolas, amanecer. Nada de maniquíes sin cara ni fondos negros.
2. **Montaje de tráiler: un plano cada 0,6–1 s y la cámara siempre moviéndose** (siguiendo, girando alrededor, acercándose deprisa, cámara en mano).
   Cada plano enseña UNA cosa (la caída, la cara, la mano raspada, el amigo que se ríe). Se mezclan tamaños: muy cerca (cara, pies, tabla), de lado,
   desde arriba, a ras de suelo.
3. **El tiempo pasa a cámara rápida** (cielo, farolas, sombras, gente que se va) y **el momento clave va a cámara lenta** con la cámara dando la
   vuelta (el intento 200).
4. **Arriba, un elemento fijo que cuenta la historia sin palabras** (el contador «INTENTO N» que sube) y **al final, la frase** corta, en
   mayúsculas, monoespaciada y con punto («EL INTENTO 200 / SOLO LO VE QUIEN HACE / LOS 199 ANTERIORES.»).
5. **Sonido**: un efecto por suceso y en su instante (ruedas, golpes, lluvia, pájaros, reloj de la cámara rápida, latido antes del momento clave). Sin
   voz y sin música con derechos: Javi pone la canción al subirlo. 20–30 s.
6. Antes de construirlo: mandarle **ideas** para que elija, luego **fotogramas de estilo**, luego **vista previa en movimiento**, y solo después el
   render final.

## Cómo está hecho (plantilla: `projects/intento_200/web/src/`)
- `38_shots.js`: la lista de planos. Cada uno: `t0`, `t1`, `n` (el contador), luz (`mood` fija o por claves con `moodKeys`), farolas/ventanas
  (`lamps`, `wins`, `shops`), lluvia (`rain`, `wet`, `wetA`), `tau` (el tiempo de la acción dentro del plano: cámara lenta, rápida o con rampa),
  `act(t, u, sh)` (lo que hace cada personaje) y `cam(t, u, sh)` (la cámara; puede depender de la pose: `camAt` llama a `act` antes).
- Desenfoque de movimiento (`mb`) bajo en los planos que siguen al personaje; `prevT` no cruza los cortes.
- Personajes: `21_folk.js` (`person`) + ropa nueva; poses por claves (`37_skate.js`: `PO`, `poseTrack`, `bodyQ`, `groundFix`) y piernas con
  cinemática inversa (`35_anim.js`: `legTo`, `footOnGround`, `footOnBoard`).
