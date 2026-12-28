"""El índice que mide el chip («del tamaño de una uña»): mano MakeHuman (CC0) de «Asiento trasero», en centímetros.
Sale con la uña en el origen: +z sale de la uña hacia la cámara, +y hacia la punta del dedo. dedo(ancho) → objeto; ancho = lo que mide la uña de lado a lado."""
import math, os, sys
R = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.join(R, '../..'); sys.path[:0] = [os.path.join(R, '../../../engine/blender'), R]
from plato import *
AT, AR = os.path.join(P0, 'asiento_trasero/blender'), os.path.join(P0, 'armadura/blender')


def dedo(padre=None):
    sys.path[:0] = [AT, AR]; import manos as M, persona
    B = M.Brazo(); u_ = M.u_
    for i, g in {2: (4, 9, 5), 3: (68, 84, 48), 4: (74, 88, 50), 5: (78, 88, 50)}.items():
        eje = u_(np.mean([u_(np.cross(B.dir_(f'finger{i}-{j}'), B.pal)) for j in (1, 2, 3)], 0))
        for j in (1, 2, 3): B.girar(f'finger{i}-{j}', eje, g[j - 1])
    e1 = u_(np.cross(B.dir_('finger1-1'), B.pal)); B.girar('finger1-1', e1, 26); B.girar('finger1-1', B.pal, 10); [B.girar(n, u_(np.cross(B.dir_(n), B.pal)), g) for n, g in (('finger1-2', 30), ('finger1-3', 34))]
    X = B.piel(); una = (B.una > .5) & (B.dom == B.i['finger2-3']); d = B.dir_('finger2-3'); c = X[una].mean(0)
    _, s, v = np.linalg.svd(X[una] - c, full_matrices=False); n = v[2] * (-1 if v[2] @ B.pal > 0 else 1); n = u_(n - d * (n @ d)); x = np.cross(d, n); G = np.stack([x, d, n]); L = (X - c) @ G.T * 100; L[:, 2] -= L[una, 2].max() - .0; L[:, 0] -= L[una, 0].mean(); an = np.ptp(L[una, 0]), np.ptp(L[una, 1]); print('uña', np.round(an, 2), 'cm')
    m = persona.mat_piel(); b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Subsurface Scale'].default_value = .20
    for q in m.node_tree.nodes:
        if q.type == 'BUMP': q.inputs['Distance'].default_value *= 100
    o = M.poner_mano('dedo', L, True, m); o.parent = padre; o['una_y'] = float(L[una, 1].mean()); return o


if __name__ == '__main__':
    from movil import *
    limpio(); M_ = mats(); f = vacio('frente'); f.rotation_euler = (math.pi / 2, 0, 0); d = dedo(f); g = memoria(M_, f); g.location = (0, 0, .05) if len(sys.argv) < 3 else (0, 3, 0); plato_oscuro((.02, .03, .045), (.002, .002, .004), .16); area('contra', (-9, 5, 9), (0, 0, 0), 5, 900, (.55, .75, 1.), 9); area('oro', (8, 4, 5), (0, 0, 0), 4, 620, (1., .72, .35), 8); area('frontal', (2, -14, 8), (0, 0, 0), 5, 260, (1, .95, .9)); c = camara(); F = lambda x, y, z: (x, -z, y); enfoca(c, F(1.2, 1.2, 15), F(0, -.9, 0), 24, None, .10); config(540, 960, 24, False); dibuja('/tmp/claude-0/s/680080819533/scratchpad/dm/dedo')
