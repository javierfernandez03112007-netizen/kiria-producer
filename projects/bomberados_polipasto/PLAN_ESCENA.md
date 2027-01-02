# «¡Sube a un hombre de CIEN kilos… con UNA mano!» (la regla de las T) — cómo está hecha la escena

Reel de Bomberados (1080 × 1920, 60 fps, ≈ 38 s). Ficha de Adrián, MARTES 5, vídeo 1. Guion: `script.txt`; datos: `FUENTES.md`. Molde: `bomberados/FORMATOS.md`, «★ EL MOLDE DE LOS VIRALES».
**La idea** (una sola): la MISMA cuerda tira cinco veces; por eso cien kilos pesan veinte. **El gancho se entiende sin sonido**: una bombera en la esquina de una azotea sube, con una mano, a un hombre que cuelga sobre la avenida.
TODO cuelga de la voz (`S.T`, `S.TB`, en `web/estado.js`): ningún segundo a mano, todo función pura de t.

| Frase | Lo que pasa |
|---|---|
| 1 | Fotograma 0: ella (100 % la cara a cámara) tira; él cuelga, pálido, a 24 m; abajo, el camión de MUDANZAS. Cápsulas 100 KG y 1 MANO. |
| 2 | POLIPASTO. La luz recorre la cuerda y cuenta los cinco ramales: 1, 2, 3, 4, 5. |
| 3 | LA REGLA DE LAS T: cada número se da la vuelta y es una T. |
| 4 | La placa de abajo, de cerca: T · T + T = 2T · 3T · 4T, con la cara de él detrás. |
| 5 | Un aro en su mano; la luz baja por la cuerda y deja una T en cada ramal, hasta él. |
| 6 | 5T → 5T = 5:1; 100 KG ÷ 5 abajo → 20 KG en la mano de ella. |
| 7 | SIN ROZAMIENTO. Él llega arriba y se echan las manos. El dron sale hacia fuera… |
| 8 | …y aparece el otro aparejo: un piano de pared, 200 KG, cinco T, ¿? KG en la mano del ayudante, que te señala. COMENTA (la respuesta, 40 kilos, solo en el comentario fijado). |
| 9 | La lona cae a tramos por la medianera: BOMBERADOS · LA APP PARA OPOSITAR A BOMBERO · 11,90 € · AL MES. Entera, dos segundos o más. |
| 10 | El avión de papel baja hasta el camión de MUDANZAS y el dron vuelve al primer fotograma. |

**Aparejo** (`web/aparejo.js`, `estado.js`): 5 a 1 de verdad. En cada tirón bajan 0,48 m de cuerda por la mano y la placa sube la quinta parte; la mano va SIEMPRE sobre la recta de su ramal. El segundo aparejo (`piano.js`) es el mismo, movido DZ2.
**Módulos**: `ciudad.js` (azotea, medianera, avenida), `bombera.js`, `hombre.js`, `ayudante.js`, `piano.js`, `mudanza.js`, `lona.js`, `luz.js`, `camara.js` (claves Hermite), `rotulos.js`.
**Cuando llega la voz**: `voz.sh` → `node comprueba_voz.mjs` (tiene que decir AGUANTA) → `taller.mjs` con `"caras"` (ninguna cara bajo los subtítulos) → borrador → render en las máquinas.
**Cuidado**: los subtítulos van en y 330, así que las caras que actúan quedan por debajo de y 390 (por eso el encuadre está bajo); la cinta del triángulo no puede taparle la cara a él (`LAD` en `hombre.js`); el casco no puede tapársela a ella (mira a cámara).
