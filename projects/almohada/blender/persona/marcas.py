"""Marcas 2D para los rótulos del montaje: puntos fijos de la almohada vistos por la cámara de cada fotograma (sin render).
    /opt/bpy/bin/python marcas.py        → marcas_E.json, marcas_G.json
Formato: {"puntos": {"hueco": {"374": [x, y], …}, …}} en píxeles de 1080×1920 (origen arriba a la izquierda); solo los
fotogramas en que el punto cae dentro del encuadre (no se mira si algo lo tapa: el hueco queda bajo la cabeza)."""
import json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import numpy as np
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
import planos_eg as G
import poses

ap = poses.Apoyo()                         # la almohada definitiva (apoyo.npz), en (0, 0,70, 0,54)
xs, ys, H = ap.xs, ap.ys, ap.Hm
o = np.array(G.D.ANCLA)


def punto(xr, yr, cual):
    """Punto de la superficie: el mínimo (hueco) o el máximo (contorno, ala) de la altura en la ventana local dada."""
    i = (xs >= xr[0]) & (xs <= xr[1])
    j = (ys >= yr[0]) & (ys <= yr[1])
    sub = H[np.ix_(i, j)]
    k = np.unravel_index(np.argmin(sub) if cual == 'min' else np.argmax(sub), sub.shape)
    return Vector((xs[i][k[0]] + o[0], ys[j][k[1]] + o[1], sub[k] + o[2]))


P = {
    'hueco': punto((-0.01, 0.01), (-0.10, 0.14), 'min'),
    'contorno': punto((-0.01, 0.01), (-0.22, -0.02), 'max'),
    'ala': punto((0.15, 0.25), (-0.12, 0.04), 'max'),
}
print({k: tuple(round(c, 3) for c in v) for k, v in P.items()})
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
cd = bpy.data.cameras.new('c')
cd.sensor_fit, cd.sensor_height = 'VERTICAL', 36.0
cam = bpy.data.objects.new('c', cd)
sc.collection.objects.link(cam)
RANGOS = {'E': {'hueco': (13.40, 14.80), 'contorno': (14.70, 16.50)}, 'G': {'ala': (21.50, 22.70)}}
for pl, marcas in RANGOS.items():
    out = {'puntos': {}, 'mundo': {k: list(map(float, P[k])) for k in marcas}}
    for nm, (t0, t1) in marcas.items():
        d = {}
        for f in range(round(t0 * G.FPS), round(t1 * G.FPS) + 1):
            G.poner_camara(cam, pl, f / G.FPS)
            bpy.context.view_layer.update()
            u, v, z = world_to_camera_view(sc, cam, P[nm])
            if z > 0 and 0 <= u <= 1 and 0 <= v <= 1:
                d[str(f)] = [round(u * 1080, 1), round((1 - v) * 1920, 1)]
        out['puntos'][nm] = d
        print(pl, nm, len(d), 'fotogramas', list(d.items())[:1], list(d.items())[-1:])
    json.dump(out, open(os.path.join(AQUI, f'marcas_{pl}.json'), 'w'), indent=0)
