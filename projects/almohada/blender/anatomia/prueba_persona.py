"""Muestras de la anatomía DENTRO de la persona de verdad (persona.construir_persona de la rama alm-persona: piel, pelo,
cejas, camiseta) con sus poses.

    PERSONA=../persona /opt/bpy/bin/python prueba_persona.py plano_a|en_linea|nuca [--spp 32] [--res 540]

Salida: muestras/persona_<que>.jpg."""
import argparse
import json
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
PERSONA = os.path.abspath(os.environ.get('PERSONA', os.path.join(HERE, '..', 'persona')))
sys.path.insert(0, PERSONA)
import anatomia as AN  # noqa: E402
import muestras as M  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('que'); ap.add_argument('--spp', type=int, default=32); ap.add_argument('--res', type=int, default=540)
ap.add_argument('--pelo', type=int, default=70000)
a = ap.parse_args()
M.escena(a.res, a.spp, fondo=(0.78, 0.78, 0.79))
import persona  # noqa: E402
# con ropa, poses.posar de la persona (83c93c6) no encuentra el apoyo en las poses tumbadas (le pasa también sin anatomía)
P = persona.construir_persona(n_pelo=a.pelo, ropa=(a.que == 'nuca'))
arm, cu = P.arm, P.cuerpo
A = AN.construir(arm, cu, extras=[P.objs.get('camiseta')])
M.cama_simple()


def centro():
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    def cen(n):
        ob = A['obj'][n]; me = ob.evaluated_get(dg).to_mesh()
        p = np.array([ob.matrix_world @ v.co for v in me.vertices]).mean(0); ob.evaluated_get(dg).to_mesh_clear()
        return Vector(p)
    return (cen('C4') + cen('occipital')) / 2


if a.que == 'plano_a':          # almohada alta, cuello doblado, piel translúcida de lado, músculos tensos
    info = persona.posar('cuello_doblado_alta', 1.0, P)
    alm = M.almohada_generica(0.14, yc=0.79)
    AN.revelar(A, 1.0, 'lado_d'); AN.vista_lateral(A, 'd'); AN.tension(A, 1.0)
    c = centro(); M.luces_estudio(c)
    M.camara(c + Vector((-0.55, -0.14, 0.14)), c + Vector((0, -0.02, 0)), 50)
elif a.que == 'en_linea':       # boca arriba sobre la almohada provisional del cliente, en línea, músculos en reposo
    import almohada2
    B = almohada2.construir(json.load(open(os.path.join(os.path.dirname(HERE), 'forma_provisional.json'))))
    for o in (B['almohada'], B['ribete']):
        if o:
            o.location = (0, 0.70, 0.54)
    info = persona.posar('boca_arriba', 1.0, P)
    AN.revelar(A, 1.0, 'lado_d'); AN.vista_lateral(A, 'd'); AN.tension(A, 0.0)
    c = centro(); M.luces_estudio(c)
    M.camara(c + Vector((-0.55, -0.14, 0.14)), c + Vector((0, -0.02, 0)), 50)
elif a.que == 'nuca':           # plano C: sentado con la mano en la nuca; la nuca se marca en rojo
    info = persona.posar('incorporarse_nuca', 1.0, P)
    P.ojos(False)
    AN.marcar_nuca(A, 1.0)
    c = centro(); M.luces_estudio(c)
    M.camara(c + Vector((-0.25, 0.48, 0.10)), c, 50)
print('pose:', info)
print('flexión medida (anatomía):', AN.angulo_cuello(A))
M.render('persona_' + a.que)
