"""Plano H del vídeo (fotogramas 682–831 a 30 fps, 22,72–27,64 s):
«Por dentro, espuma viscoelástica: se adapta a ti… y recupera su forma.»

    import planos_h; E = planos_h.escena(); planos_h.plano(E, f)     # deja la escena en el fotograma f

Sin estado: cada fotograma se calcula solo a partir de f (la huella del final de apretar se calcula aparte, siempre igual),
así que se puede renderizar suelto, en cualquier máquina, y sale igual.

Tiempos (tiempos.json, palabras de la voz):
  682–703  corte      «Por dentro» (22,72): la almohada entera se abre en corte (corte t 0→1)
  704–750  macro      «espuma» (23,44) «viscoelástica» (–24,96): macro de la espuma con un empuje suave
  751–792  apretar    «se adapta a ti» (25,04): corte seco; la mano baja y aprieta, la espuma se hunde
  793–831  recuperar  «recupera su forma» (26,44–27,64): la mano se va y la espuma vuelve despacio
Entre subescenas, corte seco en la palabra. Siempre se mueve algo (empuje, mano, deriva de cámara).

Uso:  /opt/bpy/bin/python planos_h.py A B [carpeta]        (PNG NNNN.png; W, H, SPP, PCT por entorno)
      /opt/bpy/bin/python planos_h.py marcas               → marcas_H.json (sin renderizar)
      /opt/bpy/bin/python planos_h.py muestras 690,705,…   → muestras/planos/H_NNNN.jpg a 540×960
"""
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import comun as C  # noqa: E402
import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402

F0, F1 = 682, 831
TRAMOS = [                       # (primer fotograma, último, función)
    (682, 703, 'corte'),
    (704, 750, 'macro'),
    (751, 792, 'apretar'),
    (793, 831, 'recuperar'),
]
FORMA = os.path.join(os.path.dirname(HERE), 'forma_ajustada.json')
PUNTO_ESPUMA = (0.0, -0.06, 0.035)       # punto de la cara del corte (el centro de la macro) para las marcas
MARCAS_DESDE = 704


def tramo(f):
    for a, b, fn in TRAMOS:
        if a <= f <= b:
            # t de 0 a 1 a lo largo del tramo; el último fotograma llega a 1
            return fn, (f - a) / (b - a)
    raise ValueError(f'fotograma {f} fuera del plano H ({F0}–{F1})')


def escena(w=None, h=None, spp=None):
    import espuma
    E = espuma.Escena(C.cargar_forma(os.environ.get('FORMA') or FORMA),
                      w=w or int(os.environ.get('W', 1080)), h=h or int(os.environ.get('H', 1920)),
                      spp=spp or int(os.environ.get('SPP', 32)))
    sc = E.sc
    sc.render.resolution_percentage = int(os.environ.get('PCT', 100))
    sc.render.use_persistent_data = True
    sc.cycles.seed = 0
    sc.cycles.use_animated_seed = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.render.use_compositing = False            # sin bloom ni glare
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.color_depth = '8'
    E.pico()                                     # huella del final de apretar (fija)
    return E


def plano(E, f):
    fn, t = tramo(f)
    getattr(E, fn)(t)
    bpy.context.view_layer.update()
    return fn, t


def marca(E, f):
    """Punto de la espuma del corte en el cuadro 1080×1920 (píxeles, origen arriba a la izquierda)."""
    sc = bpy.context.scene
    from mathutils import Vector
    p = E.punto(PUNTO_ESPUMA)
    u, v, z = world_to_camera_view(sc, E.cam, Vector(tuple(p)))
    return [round(u * 1080, 1), round((1 - v) * 1920, 1)]


def marcas(E, ruta):
    pts = {}
    for f in range(MARCAS_DESDE, F1 + 1):
        plano(E, f)
        pts[str(f)] = marca(E, f)
    json.dump({'puntos': {'espuma': pts}}, open(ruta, 'w'), indent=1)
    print('marcas', ruta, len(pts))


def renderizar(E, f, ruta):
    plano(E, f)
    sc = bpy.context.scene
    sc.render.filepath = ruta
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'fotograma {f}: {time.time() - t0:.1f} s', flush=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == 'marcas':
        E = escena(540, 960, 1)
        marcas(E, os.path.join(HERE, 'marcas_H.json'))
    elif a and a[0] == 'muestras':
        fs = [int(x) for x in (a[1] if len(a) > 1 else '690,705,740,765,800,825').split(',')]
        E = escena(int(os.environ.get('W', 540)), int(os.environ.get('H', 960)))
        E.sc.render.image_settings.file_format = 'JPEG'; E.sc.render.image_settings.quality = 90
        for f in fs:
            renderizar(E, f, os.path.join(HERE, 'muestras', 'planos', f'H_{f:04d}.jpg'))
    else:
        A, B = int(a[0]), int(a[1])
        d = a[2] if len(a) > 2 else os.path.join(HERE, 'frames', 'h')
        os.makedirs(d, exist_ok=True)
        falta = [f for f in range(A, B + 1) if not os.path.exists(os.path.join(d, f'{f:04d}.png'))]
        if not falta:
            print('nada que hacer'); sys.exit(0)
        E = escena()
        for f in falta:
            ruta = os.path.join(d, f'{f:04d}.png')
            renderizar(E, f, ruta + '.tmp.png')
            os.replace(ruta + '.tmp.png', ruta)       # un fotograma a medias nunca cuenta como hecho
