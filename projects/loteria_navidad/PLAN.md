# «Lotería de Navidad: ¿cuánto te devuelve de verdad tu décimo?»: plan visual (1-12-2026)

Voz de Javi (ElevenLabs, Danny v4), ajustada: 47,6 s; vídeo de 48,8 s (2.927 fotogramas a 60 fps). Tiempos de cada palabra en `tiempos.json`.
Primer vídeo con `engine/REFERENCIAS.md`: cámara tranquila con un solo acento por idea, transiciones por montaje u oscuridad, el mensaje dentro de
la imagen (contadores grandes, etiquetas «• NOMBRE» con línea, texto 3D), realismo de producto, un protagonista grande y claro.

## Un solo sitio: el escenario del sorteo, de noche
Teatro a oscuras (genérico, sin el Teatro Real ni nada reconocible de marca): suelo de madera oscura barnizada, telón de terciopelo rojo al fondo con
pliegues, embocadura dorada, focos cálidos desde arriba y una guirnalda de lucecitas desenfocadas. Rojo, dorado y negro; luz cálida sobre los objetos.
Sin el logotipo de Loterías ni el diseño real del décimo: el décimo es propio (número 07421, de EJEMPLO). Monedas genéricas de «1 €» (diseño propio).

## Tramos (s = segundos del vídeo)
| s | Voz | Imagen |
|---|---|---|
| 0,0–2,5 | «Si compraras todos los décimos de Navidad,» | Primer fotograma raro: una MONTAÑA de décimos en el escenario (dunas de papel, 3 m), décimos que caen como nieve desde lo oscuro, un muñeco blanco arriba con los brazos en alto. Contador gigante de neón sobre la embocadura que sube a «205.000.000 DÉCIMOS» (1,2–1,8). |
| 2,55–4,6 | «ganarías todos los premios…» | Cae una lluvia de bolas doradas y monedas sobre la montaña; etiqueta «• TODOS LOS PREMIOS». |
| 4,68–7,7 | «y perderías más de 1.400 millones.» | El contador pasa a rojo y baja hasta «−1.416.550.000 €»; el oro se apaga, el muñeco baja los brazos. Un solo empujón de cámara hacia el contador. |
| 8,0–9,8 | «¿Cuánto te devuelve de verdad tu décimo?» | Un décimo sale volando de la montaña hasta la cámara (montaje, sin corte): «• TU DÉCIMO · 20 €». |
| 10,2–12,8 | «En el bombo hay 100.000 números…» | El bombo dorado gira con sus bolas; letrero «100.000 NÚMEROS» (11,24). |
| 12,8–15,6 | «y cada uno se vende 2.050 veces.» | Sale una bola, 07421; tu décimo se copia en una fila larga que se pierde en lo oscuro; contador «× 2.050». |
| 16,0–17,2 | «De cada 20 euros,» | El décimo se deshace en una pila de 20 monedas («20 €»). |
| 17,26–18,9 | «14 vuelven en premios.» | 14 monedas a la izquierda: «• PREMIOS · 14 €». |
| 19,0–21,6 | «6 se quedan en Loterías, que es del Estado.» | 6 a la derecha: «• LOTERÍAS (ESTADO) · 6 €». |
| 22,05–24,9 | «El Gordo: 400.000 euros por décimo…» | Sube la bola dorada del Gordo; contador «400.000 €» (22,79–23,9) y «POR DÉCIMO». |
| 25,36–27,5 | «pero Hacienda se queda 72.000.» | Un trozo rojo «−72.000 €» se separa hacia «• HACIENDA (20 %)»; queda «328.000 €». |
| 27,88–29,6 | «Toca uno de cada 100.000:» | La cámara sube: un mar de 100.000 bolas en el suelo y una sola dorada que brilla: «1 DE CADA 100.000». |
| 29,6–32,9 | «con un décimo al año, tardarías de media 100.000 años.» | Hojas de calendario «22 DIC» que vuelan y un contador «100.000 AÑOS» (31,86–32,6). |
| 33,3–36,5 | «Y 85 de cada 100 décimos no ganan nada:» | 100 décimos en cuadrícula de 10 × 10 vistos desde arriba; 85 se apagan y se arrugan (35,45); texto 3D «85 DE CADA 100». |
| 36,58–38,6 | «ni siquiera recuperan los 20 euros.» | Los 85 grises; quedan encendidos 10 plateados («20 €», el reintegro) y 5 dorados. |
| 39,07–40,6 | «¿Cuánto te devuelve tu décimo?» | Vuelve tu décimo, que se hace otra vez 20 monedas. |
| 40,65–42,9 | «De media, 13 euros de cada 20…» | 7 monedas se desvanecen; quedan 13: «13 €» y «DE CADA 20». |
| 43,24–45,0 | «pero casi siempre se los lleva otro.» | Las 13 monedas vuelan al patio de butacas: un foco elige a UN muñeco entre muchos y se las lleva. |
| 45,44–48,8 | «Mándaselo a quien compra un décimo en cada bar.» | Vuelta a la montaña de décimos (bucle con el primer fotograma). |

## Piezas (web/src)
- `20_signs.js` letreros de neón y contadores (`neonSign`, `neonDraw`), etiquetas «• NOMBRE» con línea (`tagMake`, `tagAt`), texto 3D (`text3`).
- `21_stage.js` el teatro (suelo, telón, embocadura, focos, guirnalda) y su fondo.
- `22_bombo.js` el bombo, sus bolas, la bola que sale, el mar de 100.000 bolas y la bola del Gordo.
- `23_ticket.js` el décimo, la montaña y la nieve de décimos, la fila de copias y la cuadrícula de 100.
- `24_coins.js` las monedas (pila, reparto, desvanecerse, volar a alguien) y `25_crowd.js` el patio de butacas con muñecos blancos.
- `30_story.js` (tiempos y estado), `31_camera.js` (cámara por claves).
