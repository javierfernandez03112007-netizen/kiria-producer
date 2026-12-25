"""«Asiento trasero» · brazo izquierdo del cuerpo de MakeHuman (CC0), con su piel, sus uñas, sus huesos y sus pesos → out/manos_base.npz
(la mano derecha es la misma, reflejada). Se hace una sola vez; manos.py la coloca agarrando el volante.   /opt/bpy/bin/python blender/manos_base.py"""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); sys.path.insert(0, os.path.join(P0, '..', 'armadura', 'blender'))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
import persona, poses
Pe = persona.construir_persona('p', pelo=False, ropa=False, subdiv=2); b = Pe.arm.data.bones; H = [x.name for x in b if x.name.endswith('.L') and any(k in x.name for k in ('lowerarm', 'wrist', 'metacarpal', 'finger'))]
W = np.stack([Pe.Wd.get(h, np.zeros(len(Pe.P))) for h in H], 1); e = np.array(b['lowerarm01.L'].head_local); w = np.array(b['wrist.L'].head_local); u = (Pe.P - e) @ (w - e) / ((w - e) @ (w - e)); vis = (W.sum(1) > .5) & (u > -.05)
me = Pe.cuerpo.data; n = len(me.vertices); F = np.array([list(p.vertices) for p in me.polygons if len(p.vertices) == 4]); ok = vis[F].all(1); F = F[ok]; us = np.unique(F); re = -np.ones(n, int); re[us] = np.arange(len(us))
def at(k): a = np.zeros(n, np.float32); me.attributes[k].data.foreach_get('value', a); return a[us]
nn = np.zeros(n * 3, np.float32); me.vertices.foreach_get('normal', nn); Ws = W[us]; Ws /= np.maximum(Ws.sum(1, keepdims=True), 1e-6)
np.savez(os.path.join(P0, 'out', 'manos_base.npz'), P=Pe.P[us], N=nn.reshape(-1, 3)[us], F=re[F], W=Ws.astype(np.float32), una=at('una'), huesos=np.array(H), padre=np.array([b[h].parent.name if b[h].parent and b[h].parent.name in H else '' for h in H]), cab=np.array([b[h].head_local[:] for h in H]), cola=np.array([b[h].tail_local[:] for h in H]))
print('OK', len(us), len(F), H)
