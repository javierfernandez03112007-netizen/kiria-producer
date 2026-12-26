"""Capítulo 2 (con la A): a qué altura está la banqueta hundida del asiento de atrás (para que las gotas caigan justo encima).  /opt/bpy/bin/python blender/cojin.py → out/cap2A/cojin.npz (x, y, z)"""
import os, sys
import bpy, numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import escena as E, atras as A
D = A.Detras(); D.A.hundir(1.); D.cinta(1.); s = D.s; dg = bpy.context.evaluated_depsgraph_get(); X, Y = np.linspace(-.66, .02, 69), np.linspace(.42, 1.22, 81); Z = np.full((len(Y), len(X)), np.nan, np.float32)
for i, y in enumerate(Y):
    for j, x in enumerate(X):
        o = Vector((float(x), float(y), 1.02))
        for _ in range(8):
            ok, p, _n, _i, ob, _m = s.ray_cast(dg, o, Vector((0, 0, -1)))
            if not ok: break
            if 'Rear Seats' in ob.name and 'Belt' not in ob.name: Z[i, j] = p.z; break
            o = p + Vector((0, 0, -1e-4))
np.savez(os.path.join(E.P, 'out', 'cap2A', 'cojin.npz'), x=X, y=Y, z=Z); print(np.round(Z[::10, ::8], 3))
