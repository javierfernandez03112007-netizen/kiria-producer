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

7. **Acción desde el primer fotograma:** si la foto inicial es el instante del choque (piezas en el aire, con desenfoque y chispas), el clip arranca en movimiento y no parado (`claves_d.py`; en prueba).
8. **Música:** original y encajada en los golpes (`engine/MUSICA.md`). Quitar el sonido propio de los clips que traigan acordes, o componer en su misma tonalidad.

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
