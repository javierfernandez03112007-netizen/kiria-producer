# Almohada cervical · plan de planos (anuncio para un cliente)

Vídeo vertical 1080×1920, 35,5 s, con la voz de Javi (`assets/voz.mp3`, tiempos por palabra en `tiempos.json`).
Todo fotorrealista en Blender Cycles («que sea literalmente real»). La almohada tiene que ser idéntica a la foto del
cliente: la hace la sesión principal (`blender/almohada2.py` + el estado de la forma). La foto del cliente NO está en el
repositorio y no hace falta para nada de lo demás.

**Forma de la almohada: versión fiel (Javi, 18-12).** La foto del cliente es una «imagen ilustrativa» (lo pone abajo),
seguramente hecha con IA. Medida con la profundidad (Depth Pro) y con la perspectiva del contorno, da bien el tamaño (≈ 62 cm
de ancho y 12 cm de alto), pero el «contorno cervical» queda unos 10 cm a un lado del centro y el hueco al otro: ninguna
almohada real simétrica es idéntica a esa imagen. Sin fotos de la almohada real, Javi eligió la versión fiel: las mismas
partes, inclinaciones y relieves, simétrica y de 62 × 37 × 12 cm. Es `blender/forma_ajustada.json` (sale de
`blender/diseno_fiel.py`): contorno 12 cm, hueco 4,5 cm, alas 11,5 cm y detrás 9,4 cm. Todas las escenas la cargan de ese JSON.
Pendiente del cliente: marca, logo, frase final y si la funda va a la lavadora.

Anuncio: solo las afirmaciones del cliente sobre el producto (forma, hueco central, contorno, alas, espuma viscoelástica,
tejido suave y transpirable, funda que se quita y se lava). Nada de que cure dolores o vértigos (ni en imagen ni en rótulos).

| Plano | Tiempo (s) | Voz | Qué se ve | Lo hacen |
|---|---|---|---|---|
| A | 0,00–3,04 | «Tu cuello se pasa la noche doblado…» | Noche. Persona dormida boca arriba sobre una almohada demasiado alta: la cabeza levantada y el cuello doblado. Primer segundo raro: a «doblado» (2,08) la piel del cuello se vuelve transparente y se ve la columna cervical doblada y los músculos tensos. | dormitorio + persona + anatomía |
| B | 3,04–6,32 | «…si tu almohada es demasiado alta, o se hunde.» | Dos almohadas malas genéricas (no la del cliente): a «alta» (4,64) la alta, con el cuello doblado hacia delante; a «se hunde» (5,44) una blanda que se hunde: la cabeza se hunde y el cuello cae. | dormitorio + persona + anatomía |
| C | 6,32–9,04 | «Y por la mañana, lo notas en la nuca.» | Mañana con sol cálido por la ventana: la persona se incorpora y se lleva la mano a la nuca; a «nuca» (8,56) los músculos de la nuca se marcan en rojo. | dormitorio + persona + anatomía |
| D | 9,20–12,40 | «Esta almohada cervical tiene forma de mariposa.» | La almohada del cliente, héroe; a «mariposa» (11,52) la cámara sube a vista cenital y se ve la forma de mariposa. | sesión principal (+ dormitorio) |
| E | 12,48–16,48 | «La cabeza entra en el hueco central, y el contorno sostiene la nuca.» | La persona apoya la cabeza: a «hueco central» (13,52) la cabeza entra en el hueco y la espuma cede; a «contorno» (14,72) corte lateral con el contorno bajo la nuca. | persona + anatomía + principal |
| F | 16,56–19,20 | «Cabeza, cuello y espalda, en línea.» | Vista lateral: columna en línea; a «en línea» (18,48) una línea recta une cabeza, cuello y espalda (la línea, en el montaje). | anatomía + persona + principal |
| G | 19,36–22,56 | «Boca arriba… o de lado, sobre las alas laterales.» | La persona se gira de boca arriba a de lado (20,56) y la cabeza queda sobre el ala (21,60). | persona + principal |
| H | 22,72–27,64 | «Por dentro, espuma viscoelástica: se adapta a ti… y recupera su forma.» | La almohada en corte: la espuma por dentro (23,44); una mano aprieta y la espuma se hunde (25,04) y vuelve despacio a su forma (26,44). | espuma y tejido + principal |
| I | 27,72–32,68 | «Por fuera, un tejido suave y transpirable, con una funda que se quita y se lava.» | Macro del tejido acolchado (28,68); el aire pasa por la malla (29,72); la cremallera y la funda que sale (30,92); la funda en la lavadora (31,88). | espuma y tejido + principal |
| J | 32,84–35,47 | «Esta noche, duerme con el cuello en línea.» | La persona duerme tranquila sobre la almohada; la cámara se aleja. Tarjeta final del cliente (marca y llamada a la acción: pendientes). | dormitorio + persona + principal |

Reglas de imagen (Javi): nada borroso (sin profundidad de campo), sin estelas ni brillos (sin bloom ni glare), tono
neutro; nada cortado por los lados; sin logos ni marcas reales; sin la marca kiria.ai; la cámara con un movimiento suave y
un acento por idea; un plano cada ≈ 1 s en lo poco importante y lo importante claro. Los textos, rótulos y la línea del
plano F van en el montaje, no en 3D. Las caras de MakeHuman, a media distancia (de cerca parecen de maniquí); en los planos
de dormir, los ojos cerrados.

## Render repartido y montaje (18-12)
Fotogramas del vídeo a 30 fps (36,5 s = 1095; la voz acaba a 35,40 y la tarjeta final se queda 1 s más):
A 0–90 · B 91–189 · C 190–271 · D 272–373 · E 374–496 · F 497–580 · G 581–681 · H 682–831 · I 832–984 · J 985–1094.
Cada máquina tiene su `render_rango.sh` (1080×1920, 32 muestras + OIDN) y deja `chunks/<plano>_<A>_<B>.mp4` en una rama
`render-alm-NN`; `juntar.py` los baja y saca `out/frames/fNNNNN.jpg` (el trozo empieza en el fotograma A).
`compose_almohada.py` pone encima los subtítulos, los rótulos (FORMA DE MARIPOSA, HUECO CENTRAL, CONTORNO CERVICAL,
ALAS LATERALES, ESPUMA VISCOELÁSTICA, TEJIDO TRANSPIRABLE, FUNDA EXTRAÍBLE Y LAVABLE), la raya de «en línea» del plano F
y la tarjeta final, más la voz y los efectos. Los rótulos se pegan a la pieza con las marcas 2D de cada máquina
(`marcas_<plano>.json`). La marca y la llamada a la acción del cliente van en `final.json` cuando lleguen.
