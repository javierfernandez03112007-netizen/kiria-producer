"""Marcas de la raya «en línea» del plano F para el montaje: centro del cráneo, centro de C4 y columna torácica alta (T4)
proyectados en píxeles de 1080×1920 para cada fotograma 497–580 (sin renderizar). → marcas_F.json
    PERSONA=… DORMITORIO=… /opt/bpy/bin/python marcas_F.py"""
import json
import math
import os
import sys

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402
import planos_f as PF  # noqa: E402
import anatomia as AN  # noqa: E402

A0, A1 = int(os.environ.get('F_A', 497)), int(os.environ.get('F_B', 580))


def centro(n):
    v, _ = AN.pieza(n)
    return (v.min(0) + v.max(0)) / 2


craneo = PF.punto_cabeza()       # sobre el eje de la columna dentro del cráneo (ver planos_f.punto_cabeza)
c4 = centro('C4')
t3, t2 = centro('T3'), centro('T2')
t4 = t3 + (t3 - t2)                    # T4 no está en la escena: un nivel por debajo de T3 siguiendo la columna
REF = {'cabeza': ('head', craneo), 'cuello': ('anat_C4_r', c4), 'espalda': ('spine01', t4)}

E = PF.montar_F(50, 1)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 100
arm, cam = E['P'].arm, E['cam']
out = {'puntos': {k: {} for k in REF}, 'nota': 'píxeles de 1080×1920 (x a la derecha, y hacia abajo); cabeza = dentro del '
       'cráneo, 6 cm sobre los cóndilos en el eje de la columna, cuello = centro de C4, espalda = T4 (un nivel bajo T3)', 'fotogramas': [A0, A1]}
out['nota'] = ('píxeles de 1080×1920 (x a la derecha, y hacia abajo). espalda = T4 (un nivel bajo T3), cuello = centro de C4, '
               'cabeza = la recta T4→C4 prolongada dentro del cráneo hasta la distancia de C4 al eje de la cabeza (6 cm sobre los '
               'cóndilos): los tres en línea sin forzar la lordosis natural del cuello')
desv = {}
for f in range(A0, A1 + 1):
    PF.plano('F', f, E)
    sc.camera = cam
    W = {}
    for k, (hb, p) in REF.items():
        pb = arm.pose.bones[hb]; rb = arm.data.bones[hb]
        W[k] = arm.matrix_world @ pb.matrix @ rb.matrix_local.inverted() @ Vector(p)
    eje = W['cabeza']
    d = (W['cuello'] - W['espalda']).normalized()
    W['cabeza'] = W['cuello'] + d * (eje - W['cuello']).length
    desv[f] = round(math.degrees(d.angle((eje - W['cuello']).normalized())), 1)
    for k in REF:
        u = world_to_camera_view(sc, cam, W[k])
        out['puntos'][k][str(f)] = [round(u.x * 1080, 1), round((1 - u.y) * 1920, 1)]
out['angulo_eje_cabeza_grados'] = desv
json.dump(out, open(os.path.join(AQUI, 'marcas_F.json'), 'w'), ensure_ascii=False, indent=0)
for f in (A0, 554, A1):
    print(f, {k: out['puntos'][k][str(f)] for k in REF})
