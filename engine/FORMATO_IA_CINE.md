# Formato IA de cine (Higgsfield) — persona real, calidad de película

Plantilla: `projects/armadura/ia/` (24-12-2026). Nació cuando Javi rechazó el muñeco 3D: «Eso no es real, lo quiero real real». Sirve para lo que el 3D no
da: personas de verdad, piel, metal, humo, telas. Se paga por uso, así que **antes de cada tanda se le dice el precio a Javi**.

## Cómo se hace
1. **Ficha fija** (`estilo.py`): quién es (con sus rasgos), qué lleva, qué objeto, qué plató, qué cámara. Todos los textos salen de ahí, para que cada plano sea
   la misma persona, el mismo objeto y la misma luz. En inglés; cámara y luz de cine concretas; «Real photograph… Not a render, not CGI».
2. **Dos fotos clave por plano: principio y final.** La segunda es una EDICIÓN de la primera («Edit image 1. Keep exactly the same photograph: same camera,
   framing, light… Only change…»). Así el encuadre coincide y el vídeo entre las dos sale limpio. Si es más fácil, al revés: primero la terminada y de ella, por
   edición, la abierta (pecho y espalda). **Un plano sin foto final empieza a deformarse a los ≈ 3,4 s.**
3. **Vídeo entre las dos fotos** (`video.py`): el texto cuenta la acción EN ORDEN, pieza a pieza, con peso, luces que se encienden al encajar y un movimiento de
   cámara lento. Al final siempre: sin cortes, sin deformaciones, sin piezas que salgan de la nada, sin texto.
4. **Revisar por fotogramas** antes de dar un plano por bueno: cara, manos (cinco dedos), piezas que atraviesan, piezas que cambian de forma, parones. Los planos suelen
   ir parados el primer segundo y emborronarse en el último fotograma: se cortan (`tramos` en `montaje.py`).
5. **Montaje** (`montaje.py`): 24 fps (cine; no interpolar a 60), corte en el golpe, sacudida de cámara en cada encaje, un sonido de la biblioteca por suceso en su
   instante exacto y el mismo ambiente bajo en todos los planos. −15 LUFS. Los tiempos van en el reloj de cada clip: cambiar un corte no descoloca nada.

6. **Trucos que no gastan:** `detalle.py` lleva el detalle fino de las fotos en 2K a un borrador de 480p (se ve casi como el final de pago); `dentro.py` hace un plano con dos fotos (luz apagada y
   encendida, parpadeo y avance de cámara con profundidad) por 0,02 $.

7. **Acción desde el primer fotograma:** si la foto inicial es el instante del choque (piezas en el aire, con desenfoque y chispas), el clip arranca en movimiento y no parado. Probado en VÉRTEBRA 2 (`claves_d.py`, `claves_e.py`): lo mejor del vídeo.
8. **Música:** original y encajada en los golpes (`engine/MUSICA.md`). Quitar el sonido propio de los clips que traigan acordes, o componer en su misma tonalidad.

## Acción y choques (VÉRTEBRA 2, 24-12-2026)
Javi: «que las piezas vengan volando, choquen en el cuerpo y empiecen a montarse rápido». Plantilla: `claves_e.py` (fotos), `video.py` (planos `n…`), `planos2.py` (cortes, sonidos, golpes y chispas en
fotogramas), `montaje2.py` y `capas.py`.
- **Dos poses distintas.** Si la foto inicial y la final tienen la misma pose, el plano sale quieto. Para que levite, la primera es otra postura (arqueado, alzado por el pecho) y se endereza.
- **Texto rápido:** empieza por «Very fast.», cuenta cada golpe en orden con su chispa y su sacudida, y termina con las normas físicas (`RAPIDA` en `video.py`: metal con peso, inercia, desenfoque natural).
- **Al revés.** Después de una foto de choque, la IA suele mandar las piezas HACIA FUERA. Ese tramo se monta al revés: las piezas vienen, convergen y chocan. Nadie lo nota y es lo más espectacular (botas, tormenta).
- **Aguantar el golpe:** el fotograma del choque dura 2–3 fotogramas con sacudida, destello y chispas añadidas, y luego sigue a su velocidad.
- **Chispas y destellos por código** (`capas.py`, gratis): chispas con freno, caída y desenfoque; destello que ilumina la escena. Varios destellos a la vez se suman con tope, o queman la cara.
- **Persecución de dron:** cámara detrás del objeto con el destino al fondo; se acelera por tramos y los últimos 7 fotogramas se echan encima con estela radial (`Rafaga`). Corte en el golpe.
- **Dos planos que comparten foto** (el final de uno es el principio del otro) se unen con un salto a primer plano en el mismo eje: no se nota el corte.
- **Rejilla de música primero:** 96 pulsos por minuto a 24 fps = 15 fotogramas por pulso. Cada plano entra un poco antes del golpe y el golpe cae en el pulso.
- **Rótulo:** las letras salen bien si la foto final las tiene enteras y despejadas; pedir que se enciendan una a una y darle a cada letra su nota de arpa (`LETRAS` en `partitura.py`).
- **Repasar luces sueltas:** en un cielo liso se borran con `Borra` (relleno desde los bordes). Si es una llama que se queda colgada en el aire, borrarla deja mancha: mejor unirla a la mano mientras se apaga (`Chorro`).
- **Coste:** 13 planos nuevos a 1080p (3–5 s) y unas 30 fotos ≈ 4,8 $.

## Una sola toma, sin cortes (VÉRTEBRA 3, 24-12-2026)
Javi: «algo igual pero sin cortes y sin caras exageradas mías» y «que no haya tantos cortes». Sin gastar: con los clips que ya había. Plantilla: `seguido.py` (motor) y `planos3.py` (tomas y uniones).
- **Todos los planos caben en el mismo espacio negro.** Una cámara virtual los recorre sin parar. Cada unión tiene un punto común y una escala, y el desenfoque es el de una cámara de verdad (hasta 72 posiciones por fotograma,
  promediadas en luz lineal).
- **Tipos de unión, de más a menos invisible:** el final de un clip es el principio del otro (no se nota) · zoom anidado (el plano cercano está DENTRO del lejano: la cara dentro de la visera, él diminuto al fondo) · barrido por
  lo negro (alrededor de él, o de los pies al torso por el pantalón) · subir con los chorros hasta las nubes · una pieza que pasa rozando el objetivo y tapa el cambio (`telon`) · pasar a oscuras por algo que llena el cuadro.
- **Lo que delata una unión:** el rectángulo del plano (bordes difuminados solo en la que entra o en la que sale; el haz de luz se alarga por arriba con `techo`), la figura negra sobre un fondo claro (`silueta`: recortarla con la red de
  personas) y dos caras fundidas a la vez (nunca: ahí va la pieza que tapa).
- **Que no se pare la cámara:** en los tramos tranquilos, avance lento, un grado de giro y mano muy suave, la misma en todo el vídeo. Medir los px por fotograma antes de montar.
- **Caras tranquilas.** A Javi no le gustan sus muecas. No escribir nunca «grits his teeth», «strains» ni «screams» en los textos: pedir «calm, focused, mouth closed». Si ya salió la mueca, no se retoca la cara: la cámara va pegada al metal
  y la deja fuera de cuadro hasta que se relaja.
- **Muy de cerca** (más de 1,4 aumentos): rehacer esos fotogramas al doble con `nitido.py` (Real-ESRGAN, gratis, ≈ 6 s por fotograma). Solo metal y ropa, nunca la cara.
- **Chispas con la cámara en movimiento:** se dibujan en la pantalla, de donde las ve la cámara al abrir el obturador a donde las ve al cerrarlo (`capas.brasas`). Dibujadas en la toma y movidas después salen ladrillos.
- **Un choque se tapa con luz en su punto, no blanqueando el cuadro:** `blanco=dict(x, y, r, t)` quema el sitio del golpe y deja negras las esquinas; el blanco parejo sale gris y barato.
- **El desenfoque de cámara, sin rayas:** hasta 52 posiciones por fotograma y, encima, tres pasadas del mismo movimiento a medio, a un cuarto y a un octavo de paso.
- **La espera antes de lo importante:** Javi pidió 2 s con la máscara cerrada antes de enseñar el interior. Casi quieta, pero viva: la cámara se acerca, un reflejo recorre la visera, latido y una nota que crece.
- **Para el próximo vídeo, pedirlo así desde el principio:** encadenar los clips (la foto final de uno es la inicial del siguiente) y que la cámara siga moviéndose en la misma dirección al pasar de uno a otro.

## Que no se note ni una unión (VÉRTEBRA 4, 25-12-2026)
Javi: «necesito que no haya cortes entre sesiones y que sea fluido», «que desaparezca del plano y luego se muestre en la estratosfera», «que le toque el dedo, haya una chispa grande y empiece a colocarse, pero en transición». También
sin gastar: con los mismos clips. Plantilla: `planos4.py` (tomas), `enlaces.py` (uniones con capas propias) y las piezas sueltas de abajo.
- **Lo que delata: ver dos cuerpos a la vez.** Una unión en la que él sale por un lado y vuelve a entrar por el otro se nota siempre. En su lugar:
  1. **La cámara le da la vuelta** (de frente → espalda → pecho): él siempre en el centro y del mismo tamaño, piezas sueltas cruzando por delante a distintas distancias (`cortejo`) y una muy cerca que tapa el cambio (`telon`).
  2. **La misma parte del cuerpo se convierte en la de la toma siguiente** (`enlaces.Baja`): el brazo ya puesto baja, gira por el codo y acaba, al píxel, siendo el que le cuelga en el otro clip.
  3. **Una toma larga en vez de tres.** Mejor un solo clip hacia delante con la cámara acercándose y alejándose que saltar dentro del mismo clip. Lo que falte (piezas que llegan) se añade por detrás de él con su recorte (`Tormenta`).
  4. **Un suceso con luz justo encima del cambio** (`enlaces.Toque`): el toque, los rayos y el fogonazo caen en el punto exacto en que un clip pasa a ser el otro, con las dos figuras colocadas en el mismo sitio.
     **El destello solo no basta:** si su cara desaparece en un fotograma, se nota el corte. La cámara baja al brazo y él se queda detrás, sale por arriba cada vez más desenfocado y a oscuras (`detras`), y las placas del guante salen
     disparadas hacia la cámara y destapan lo nuevo (`saltan`), sin pasarle nunca por delante de la cara. Son 7 fotogramas y se lee como una sola toma.
- **Recortes de persona:** `mate.py` (BiRefNet lite, MIT, gratis, 6–10 s por fotograma). Con la persona, el fondo y la luz de los chorros por separado se puede mover cada cosa a su ritmo.
- **Salir y volver a aparecer** (`enlaces.Estratos`): él se va por arriba y NO se le sigue; la cámara sube sola (columna de polvo → nubes → silencio) y sale al planeta; él llega desde el horizonte como una luz que crece. Ese medio segundo
  sin él es lo que da el tamaño.
- **Fondo limpio sacado del propio clip** (`alinea.py` + `fondo_vuelo.py`): se alinean los fotogramas por las nubes y en cada píxel se queda lo más oscuro. El planeta, las estrellas y el amanecer son código (`planeta.py`).
- **Quitar una luz que sobra en el cielo:** no se borra ni se rellena con el promedio (sale una bola gris): se alisa solo ese trozo con lo que tiene pegado (`alisa`) y nunca se añade luz, solo se quita.
- **Al pasar del fondo limpio al clip, despacio** (un segundo): si entra de golpe, las nubes dan un salto.
- **El fondo que sirve para restar no sirve para verlo:** se queda con huecos oscuros y costuras justo donde él tapaba siempre. Se hacen dos: `plano.npy` (para restar) y `vista.npy` (con esos huecos llenos de nubes, para cuando él aún no está).
- **El recorte pierde brazos y piernas en los giros rápidos** (parecen de cristal): mirar el recorte de CADA fotograma del giro y marcar a mano lo que falte (`Estratos.FALTA`). El clip está bien; es solo la máscara.
- **Barridos muy rápidos:** si las luces salen como un peine, faltan muestras de movimiento en ese fotograma (`muestras`).
- **Antes de montar, ver el vídeo entero en pequeño** (270 px, ≈ 3 min) y mirar cada unión fotograma a fotograma: ahí se ve todo.

## Qué modelo para qué (precios del 24-12-2026, cuenta de Javi)
| Para | Modelo | Precio |
|---|---|---|
| Componer y editar fotos: luz y proporciones de cine | Muse Image 2.0 | 0,01 $ |
| Clavar la cara (hasta los lunares) | Kling Image 4.0 | 0,045 $ |
| **Vídeo 1080p directo, principio y final** | **Kling 3.0 Pro, sin sonido** | **0,096 $/s** |
| Plano estrella: borrador 480p y, si gusta, el mismo en 1080p (trae sonido sincronizado) | Kling 4.5 Preview | 0,049 + 0,197 $/s |

Un vídeo de 45 s: ≈ 5–9 $. Seedance no acepta caras reales. Lo que sale rechazado (`nsfw`, `failed`) no se cobra.
Los cortes de precio, el tope de gasto (`TOPE`) y el no pagar dos veces lo mismo los lleva `hf.py`.

## Reglas
- Solo personas que han dado permiso y con sus fotos; las fotos no van al repo ni a otras máquinas. Nada de famosos ni de marcas o personajes de otros: diseño propio.
- Siempre con la etiqueta de «hecho con IA» en la red y dicho en la descripción.
- Sin texto encima si la imagen ya llena el cuadro (la frase tapaba el casco); la frase va en la portada.
