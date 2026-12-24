# Plan de la escena — «¡Ni una gota!» (contrato entre los módulos)

Estilo: el de los dos virales (`bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES»): planos ABIERTOS de dron, fuego y agua
GRANDES, una sola escena que se transforma, un dron que no para, sin cortes. Con el kit de realismo. Atardecer: cielo que se ve,
el fuego manda, todo nítido (sin bloom, desenfoque ni estelas). TODO es función pura de t. ≤ 1,5 s por fotograma de media.

## El mundo (metros). La cámara está sobre el río y mira hacia −Z: río abajo, camión en medio, fuego arriba
- Suelo y = 0 para z ≤ 2,4; ribera hasta y ≈ −0,9 en z ≈ 4,0; agua del río y = −0,75 para z > 3,7 (el río sigue hasta z ≈ 26).
- Camión a lo largo de Z: la TRASERA en z = 0 mirando al río (+Z), la cabina hacia −Z (z ≈ −8,6), centrado en x = 0.
- Hueco trasero (se abre una persiana que sube): x ∈ [−1,15; 1,15], y ∈ [0,62; 3,0], z ∈ [−1,3; 0]. Dentro van las bombas.
- Casa ardiendo (chalet_obj.js + fuego_casa.js de bomberados_perro) en z ≈ −20, llamas y columna de humo grandes.
- Equipo de la lanza (2 bomberos) a la DERECHA de la cabina, ≈ (3,4; 0; −9), apuntando a la casa: se les ve por encima y por el
  lado del camión. Operador de la bomba: de pie junto a la trasera, ≈ (−1,9; 0; 0,5). Punta de la lanza ≈ (3,4; 1,25; −9,9).

## Módulos (cada uno en su archivo; nadie toca los de otro)
A · `centrifuga_real.js`, `camara.js`, `mundo.js`: mundo, casa y fuego, camión con el hueco y la persiana, personas, cámara,
    tiempos (`T[cue]`, `T.end`, `wt(línea, palabra, k, def)`), integración, `window.renderAt/renderCover/DBG`.
B · `bombas.js`: `export function makeBombas(THREE, R)` → `{ G, update(t, S), ancla(nombre) → Vector3 (mundo) }`. TODO el circuito
    del agua hasta el techo: mangote (transparente cuando hace falta), bomba centrífuga, bomba de cebado y tubo de salida.
    - Coordenadas de MUNDO (G en el origen). Centrífuga: centro CB = (−0,22; 1,86; −0,45), eje Z, el OJO mira al río (+Z), radio de
      la carcasa ≤ 0,86. Gira en sentido ANTIHORARIO vista desde +Z. Cebado (pistón, transparente): centro (0,86; 1,25; −0,4),
      0,42 × 0,95 m, unida por un tubo fino a lo alto de la centrífuga.
    - Mangote negro Ø 0,2: del ojo (z ≈ 0,05) hacia +Z y con una curva suave a la ribera y al río, alcachofa en (0,35; −1,3; 5,2).
    - Salida TANGENCIAL (voluta): boca a la derecha (x ≈ CB.x + 0,7) hacia +Y. Salida RADIAL (difusor): tubo hacia +Y con el eje
      pasando por el centro. El tubo sigue por el techo hasta (0,6; 3,25; −8,6) y de ahí la manguera (de A) va a la lanza.
    - S = { abre 0–1 (delantera de hierro → cortada, se ve el rodete), ceb 0–1 (cebado en marcha), giroCeb (rad), sube 0–1 (el agua
      sube por el mangote, del río al ojo), nivel 0–1 (agua dentro de la centrífuga), giro (rad del rodete), flujo 0–1 (ríos de agua ojo
      → fuera → boca → tubo del techo), axial / centri / tang / radial 0–1 (flechas grandes, azul / naranja / cian / rojo), dif 0–1
      (0 voluta … 1 difusor con sus álabes fijos; la boca se desliza de tangencial a radial) }.
    - Anclas: 'rio', 'mangote', 'ojo', 'rodete', 'cebado', 'piston', 'boca', 'difusor', 'techo'.
C · `rotulos.js`: `export function makeRotulos(h)` con h = { g, txt, rr, proj, W2, H2, T, wt, P } → `dibujar(t)`. P(nombre) da el punto del
    mundo de cada ancla ('rio', 'lanza', 'cebado', 'ojo', 'rodete', 'boca', 'difusor', 'chorro', 'fuego', 'camion', 'temario').
    · `folios.js`: `makeFolios(THREE)` → `{ G, update(t, { caos, orden, cierre }) }`, centrado en el origen, mira a +Z, ≈ 3 m de alto
      en el caos; ordenado, un temario de ≈ 1,2 × 1,6 m con tapa «TEMARIO · ÉLITE BOMBEROS».
    · `chorro.js`: `makeChorro(THREE, { origen, destino })` → `{ G, update(t, cam, { k, gotas, vapor }) }`: chorro enorme (parábola), goteo
      de la lanza seca y vapor blanco donde cae.
    · `sfx_track.py` (como el de manómetros, con `engine/sfx.py`).

## Los planos (la cámara no para; tiempos de las cues)
1. 0 → autoaspirante: el PRIMER fotograma ya lo enseña todo: abajo el río con el mangote dentro, en medio la trasera del camión, a
   la derecha los de la lanza (seca, gotea), arriba la casa en llamas y el humo. El dron baja y se acerca por encima del agua.
2. «Su bomba…»: la persiana sube; dentro, la centrífuga parada, sin agua, y la pequeña a su lado. La trasera llena el ancho.
3. «Otra bomba…»: la de cebado arranca (el operador baja la palanca), salen burbujas y el agua SUBE por el mangote hasta llenar la grande.
4. «¡Ahora sí!»: vista en 3/4 desde la derecha y baja: el río de agua entra por el ojo, de frente. Flecha azul.
5. «El giro…»: de frente: el rodete coge velocidad y el agua sale del centro hacia fuera. Flechas naranjas.
6. «Sale tangencial…»: sube un poco: la boca de la voluta y el agua rozando el borde. Flecha cian.
7. «La trampa…»: la bomba en la MITAD DE ARRIBA del cuadro (y 480–1050); las tarjetas, abajo (y 1120–1540). La carcasa se transforma.
8. «Caudal y presión…»: el dron sigue el agua por el techo del camión y la lanza SUELTA el chorro sobre la casa; vapor; las llamas bajan.
9. «Y tú…»: plano abierto (como el primero, desde el otro lado); el chorro se corta, la lanza gotea, el fuego crece. Bocadillos en y ≈ 1500.
10. «¿Cuántas horas…?»: caen cientos de folios revueltos delante de la escena; en «ya lo hemos hecho» se ordenan en un temario.
11. «¡Mándaselo…!»: el dron se aleja: temario, camión, río y fuego.

## Textos en pantalla (C): pocos y pegados a la cosa; nada en y 250–420 (subtítulos en 330) ni por debajo de 1660
RÍO · ¡NI UNA GOTA! | NO ES AUTOASPIRANTE (placa) · SIEMPRE EN EL EXAMEN | BOMBA DE CEBADO · VOLUMÉTRICA | ENTRADA AXIAL (por el
centro) | CENTRÍFUGA (del centro hacia fuera) · RODETE | TANGENCIAL (la mayoría de temarios) | ⚠ TRAMPA DEL EXAMEN: CARCASA EN
VOLUTA ✔ tangencial · CARCASA EN DIFUSOR ✔ tangencial ✔ radial | CAUDAL · PRESIÓN · LA MÁS ADECUADA ✔ | MANGUERA SECA ·
ACELERAR / CEBAR · 💬 COMENTA | ¿CUÁNTAS HORAS? · ÉLITE BOMBEROS (el temario, ya organizado) · 75 € | 📲 MÁNDASELO
