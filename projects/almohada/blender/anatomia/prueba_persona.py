"""Prueba la anatomía con el cuerpo y las poses de la máquina «persona» (persona/mh_blender.py y persona/poses.py).

    PERSONA=../persona /opt/bpy/bin/python prueba_persona.py cuello_doblado_alta [--spp 32]

Renderiza muestras/persona_<pose>.jpg (de lado, de cerca, con la piel abierta) y escribe la flexión medida."""
import argparse
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
PERSONA = os.path.abspath(os.environ.get('PERSONA', os.path.join(HERE, '..', 'persona')))
sys.path.insert(0, PERSONA)
import anatomia as AN  # noqa: E402
import muestras as M  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('pose'); ap.add_argument('--spp', type=int, default=32); ap.add_argument('--res', type=int, default=540)
a = ap.parse_args()
M.escena(a.res, a.spp, fondo=(0.42, 0.42, 0.43))
import mh_blender, poses  # noqa: E402
arm, cu = mh_blender.importar('hombre')
A = AN.construir(arm, cu)
M.cama_simple()
info = poses.posar(a.pose, 1.0, (arm, cu))
print('pose de la persona:', info)
print('flexión medida (anatomía):', AN.angulo_cuello(A))
lado = 'd'
AN.revelar(A, 1.0, 'lado_' + lado); AN.vista_lateral(A, lado)
AN.tension(A, 0.0 if a.pose in ('boca_arriba', 'de_lado') else 1.0)
c = M._cerca_lateral(A, a)
M.luces_estudio(c)
M.camara(c + Vector((-0.62, -0.02, 0.06)), c, 70)
M.render('persona_' + a.pose)
