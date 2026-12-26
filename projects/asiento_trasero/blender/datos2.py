"""«Asiento trasero 2» · medidas para montar2.py: el cristal de la puerta de delante a la derecha (plano y contorno) y la correa abrochada, floja y tensa (para que respire).  /opt/bpy/bin/python blender/datos2.py → out/cap2/datos.npz"""
import os, sys
os.environ['COCHE'] = 'coche2.blend'
import bpy, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); sys.path.insert(0, AQUI)
import atras as A
bpy.ops.wm.open_mainfile(filepath=os.path.join(P0, 'out', 'coche2.blend')); V = []
for o in bpy.data.objects:
    if o.type == 'MESH' and 'FrontDoorGlass' in o.name:
        v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); M = np.array(o.matrix_world); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; print(o.name, v.min(0).round(3), v.max(0).round(3)); V.append(v[v[:, 0] < 0])
V = np.concatenate(V); X = np.stack([np.ones(len(V)), V[:, 1], V[:, 2], V[:, 1] ** 2, V[:, 2] ** 2, V[:, 1] * V[:, 2]], 1); c, r, *_ = np.linalg.lstsq(X, V[:, 0], rcond=None); print('x =', c.round(4), 'error', np.abs(X @ c - V[:, 0]).max().round(4), len(V))
from scipy.spatial import ConvexHull
h = V[ConvexHull(V[:, 1:]).vertices][:, 1:]; print('contorno', h.round(3).tolist()); B = [np.concatenate(A.cinta_puntos(1., q)[:2]) for q in (0., 1.)]; print('correa', B[0].shape, 'se mueve', np.linalg.norm(B[1] - B[0], axis=1).max().round(4)); np.savez(os.path.join(P0, 'out', 'cap2', 'datos.npz'), cristal=c, contorno=h, correa0=B[0], correa1=B[1])
