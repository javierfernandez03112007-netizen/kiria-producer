"""«Asiento trasero 2» · tu mano derecha toca el asiento empapado: mano (MakeHuman, CC0) con dos posturas (en el aire · apoyada), la manga de punto del capítulo 1 y el cuero que cede debajo.
Se mueve como un objeto (así deja estela de verdad) y el asiento se aplasta donde ella baja. La usa blender/cap2.py en el movimiento «tocar»."""
import math, os, sys
import bpy, numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); sys.path.insert(0, AQUI)
import manos as M, atras as A
u_ = M.u_; ss = A.ss
PALMA = np.array([-.430, .580]); RUMBO = -5.                  # dónde se apoya el centro de la palma (x, y del coche) y hacia dónde apuntan los dedos (0 = hacia dentro del coche, + = hacia la trasera)


def postura(fl, pul, ab, codo):
    """Mano derecha en sus ejes: x hacia los dedos, y a la izquierda, z hacia el dorso; origen en la palma. Devuelve vértices, muñeca y hacia el codo."""
    B = M.Brazo()
    for i, g in ab.items(): B.girar(f'finger{i}-1', B.pal, g if np.cross(B.pal, B.dir_('finger3-1')) @ B.lat > 0 else -g)
    for i, g in fl.items():
        eje = u_(np.mean([u_(np.cross(B.dir_(f'finger{i}-{j}'), B.pal)) for j in (1, 2, 3)], 0))
        for j in (1, 2, 3): B.girar(f'finger{i}-{j}', eje, g[j - 1])
    d = B.dir_('finger1-1'); e1 = u_(np.cross(d, B.pal)); B.girar('finger1-1', e1, pul[0]); B.girar('finger1-1', B.pal, pul[1]); B.girar('finger1-1', B.dir_('finger1-1'), pul[2])
    for n, g in (('finger1-2', pul[3]), ('finger1-3', pul[4])): B.girar(n, u_(np.cross(B.dir_(n), B.pal)), g)
    x, z = B.lar, -B.pal; y = np.cross(z, x); R = np.stack([x, y, z]); c = B.km - B.lar * .040 + B.pal * .012
    co = np.asarray(codo, float) * [1, -1, 1]; dh = R.T @ u_(co); d0 = u_(B.cab['lowerarm01'] - B.wr); eje = np.cross(d0, dh); B.R['ante'] = M.rot(eje, math.degrees(math.atan2(np.linalg.norm(eje), d0 @ dh)))
    X = (B.piel() - c) @ R.T; w = (B.wr - c) @ R.T; X[:, 1] *= -1; w[1] *= -1; return X, w, u_(np.asarray(codo, float))


AIRE = postura({2: (14, 16, 10), 3: (18, 20, 12), 4: (22, 24, 14), 5: (24, 26, 16)}, (4, 0, 0, 14, 16), {2: 3, 3: 0, 4: -2, 5: -5}, (-.86, -.20, .38))
PLANA = postura({2: (1, 3, 2), 3: (2, 4, 2), 4: (2, 4, 3), 5: (0, 5, 4)}, (0, 3, 0, 5, 4), {2: 4, 3: 0, 4: -3, 5: -7}, (-.80, -.17, .60))


class Mano:
    def __init__(s, cap):
        s.cap = cap; sys.path.insert(0, os.path.join(P0, '..', 'armadura', 'blender')); import persona
        piel = persona.mat_piel(); b = next(n for n in piel.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); s.piel = b; hs = piel.node_tree.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = .66; hs.inputs['Value'].default_value = .92; l = b.inputs['Base Color'].links
        if l: piel.node_tree.links.new(l[0].from_socket, hs.inputs['Color']); piel.node_tree.links.new(hs.outputs[0], b.inputs['Base Color'])
        b.inputs['Subsurface Weight'].default_value = .55; s.o = M.poner_mano('ManoToca', AIRE[0], True, piel); s.o.shape_key_add(name='B'); k = s.o.shape_key_add(name='plana'); k.data.foreach_set('co', PLANA[0].astype(np.float32).ravel()); s.k = [k]
        # manga: la del capítulo 1, llevada a esta muñeca, y otro tramo hasta el hombro
        d = np.load(os.path.join(P0, 'out', 'manos.npz')); e0 = u_(d['der_codo'] - d['der_wr']); a0 = u_(np.cross(e0, [0, 0, 1.])); F0 = np.stack([e0, a0, np.cross(e0, a0)]); mt = M.mat_punto('PuntoToca'); m = M.poner_manga('MangaToca', 'der', mt); V = np.empty(len(m.data.vertices) * 3, np.float32); m.data.vertices.foreach_get('co', V); L = (V.reshape(-1, 3) - d['der_wr']) @ F0.T; W = []
        for X, w, e in (AIRE, PLANA): a = u_(np.cross(e, [0, 0, 1.])); W.append(L @ np.stack([e, a, np.cross(e, a)]) + w)
        m.data.vertices.foreach_set('co', W[0].astype(np.float32).ravel()); m.shape_key_add(name='B'); k = m.shape_key_add(name='plana'); k.data.foreach_set('co', W[1].astype(np.float32).ravel()); s.k.append(k); m.parent = s.o; s.m = m; T = []
        for X, w, e in (AIRE, PLANA):
            c0 = w + e * .235; c1 = c0 + u_(e * .8 + np.array([-.40, .10, .52])) * .36; t = np.linspace(0, 1, 40)[:, None]; cc = c0 * (1 - t) + c1 * t + e * .035 * np.sin(np.pi * t) ** 2; g = np.gradient(cc, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); x1 = np.cross(g, [0, 0, 1.]); x1 /= np.linalg.norm(x1, axis=1, keepdims=True); V, F = M.tubo(cc, np.full((40, 2), .054) + .0022 * np.sin(t * 13 + 1) + .0014 * np.sin(t * 31), np.stack([x1, np.cross(g, x1)], 1), 64); T.append(V)
        me = bpy.data.meshes.new('MangaArriba'); me.from_pydata([tuple(v) for v in T[0]], [], F.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(mt); q = bpy.data.objects.new('MangaArriba', me); bpy.context.scene.collection.objects.link(q); q.shape_key_add(name='B'); k = q.shape_key_add(name='plana'); k.data.foreach_set('co', T[1].astype(np.float32).ravel()); s.k.append(k); q.parent = s.o; s.q = q
        s.asiento(); s.o.rotation_mode = 'QUATERNION'
    def asiento(s):
        """Mide el cuero ya hundido (sin mano): altura y pendiente donde se va a apoyar."""
        s.base = []; V_, F_ = [], []
        for d in s.cap.A.o:
            me = d['o'].data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); W = V.reshape(-1, 3).astype(float) @ d['M'][:3, :3].T + d['M'][:3, 3]; L = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', L); li = d['li']; s.base.append(dict(d, W1=W, N1=A.u_(L.reshape(-1, 3).astype(float) @ np.linalg.inv(d['M'][:3, :3])))); k = len(V_) and sum(len(v) for v in V_); V_.append(W); F_ += [tuple(i + k for i in p.vertices) for p in me.polygons]
        s.bvh = BVHTree.FromPolygons([tuple(v) for v in np.concatenate(V_)], F_); g = math.radians(RUMBO); s.x, s.y = np.array([math.cos(g), math.sin(g)]), np.array([-math.sin(g), math.cos(g)])
        n = 61; q = (np.arange(n) - n // 2) * .005; s.gx, s.gy = np.meshgrid(q, q, indexing='ij'); P = PALMA + s.gx[..., None] * s.x + s.gy[..., None] * s.y; s.zs = np.array([[(lambda r: r[0].z if r[0] is not None else np.nan)(s.bvh.ray_cast(Vector((*P[i, j], .95)), Vector((0, 0, -1)))) for j in range(n)] for i in range(n)]); s.zs = np.where(np.isfinite(s.zs), s.zs, np.nanmin(s.zs))
        # la mano plana se inclina como el cuero (ajuste de un plano bajo palma y dedos) y baja hasta apoyarse
        X = PLANA[0]; ab = X[(X[:, 2] < .004) & (X[:, 0] > -.075)]; i = np.clip(np.round(ab[:, 0] / .005).astype(int) + n // 2, 0, n - 1); j = np.clip(np.round(ab[:, 1] / .005).astype(int) + n // 2, 0, n - 1); z = s.zs[i, j]; A_ = np.stack([ab[:, 0], ab[:, 1], np.ones(len(ab))], 1); s.pl = np.linalg.lstsq(A_, z, rcond=None)[0]; gx, gy = np.clip(s.pl[:2], -.45, .45)
        nz = u_(np.array([-gx, -gy, 1.])); ex = u_(np.array([1, 0, gx]) - nz * (np.array([1, 0, gx]) @ nz)); s.Rl = np.stack([ex, np.cross(nz, ex), nz], 1); G = np.zeros((3, 3)); G[:2, 0], G[:2, 1], G[2, 2] = s.x, s.y, 1; s.R1 = G @ s.Rl; Y = X @ s.Rl.T; i = np.clip(np.round(Y[:, 0] / .005).astype(int) + n // 2, 0, n - 1); j = np.clip(np.round(Y[:, 1] / .005).astype(int) + n // 2, 0, n - 1); q = (Y[:, 2] - s.zs[i, j])[(X[:, 0] > -.08) & (X[:, 2] < .01)]; s.z1 = -np.percentile(q, 22)          # una quinta parte de la palma ya toca
        s.P1 = np.array([*PALMA, s.z1]); B_ = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in bpy.data.objects if o.name.startswith('CintaB')]); Z = np.concatenate([PLANA[0], *[np.array([k.co for k in o.data.shape_keys.key_blocks['plana'].data]) for o in (s.m, s.q)]]) @ s.R1.T + s.P1; print('mano: a la correa', round(float(min(np.linalg.norm(Z - v, axis=1).min() for v in B_[::7])), 3), 'm; pendiente', s.pl[:2].round(2), 'altura', round(float(s.z1), 3), flush=True)
    def donde(s, baja, lejos):
        """baja: 0 en el aire … 1 apoyada … 1,4 apretando. lejos: 1 = aún fuera de la vista. → matriz y postura."""
        R0 = M.rot(s.R1[:, 1], -16.) @ s.R1; k = min(1., baja); q = Matrix(R0.tolist()).to_quaternion().slerp(Matrix(s.R1.tolist()).to_quaternion(), k); p = s.P1 + np.array([-.030, -.004, .085]) * (1 - k) - np.array([0, 0, .011]) * max(0, baja - .85) / .55 + np.array([-.44, -.17, .23]) * lejos; return p, q, ss(.25, 1., baja)
    def poner(s, baja, lejos, moj=0., marco=None):
        p, q, k = s.donde(baja, lejos); s.o.location = p; s.o.rotation_quaternion = q
        for w in s.k: w.value = k
        if marco is not None:
            s.o.keyframe_insert('location', frame=marco); s.o.keyframe_insert('rotation_quaternion', frame=marco)
            for w in s.k: w.keyframe_insert('value', frame=marco)
    def ceder(s, baja, moj=0.):
        """El cuero cede bajo la mano y la piel se moja."""
        s.piel.inputs['Coat Weight'].default_value = .95 * moj; s.piel.inputs['Coat Roughness'].default_value = .06; s.piel.inputs['Coat IOR'].default_value = 1.33; a = max(0., baja - .72)
        n = s.zs.shape[0]; dz = np.zeros((n, n))
        if a > 0:
            p, q, k = s.donde(baja, 0.); X = (AIRE[0] * (1 - k) + PLANA[0] * k) @ np.array(q.to_matrix()).T + p; G = np.stack([(X[:, :2] - PALMA) @ s.x, (X[:, :2] - PALMA) @ s.y], 1); i, j = np.round(G / .005).astype(int).T + n // 2; ok = (i >= 0) & (i < n) & (j >= 0) & (j < n) & (X[:, 2] < s.z1 + .06); lo = np.full((n, n), 9.); np.minimum.at(lo, (i[ok], j[ok]), X[ok, 2]); dz = np.clip(s.zs - lo + .0012, 0, .034) * (lo < 8)
            ke = np.exp(-(np.arange(-8, 9) * .005 / .0105) ** 2 / 2); ke /= ke.sum(); bl = lambda z: np.apply_along_axis(lambda v: np.convolve(v, ke, 'same'), 1, np.apply_along_axis(lambda v: np.convolve(v, ke, 'same'), 0, z)); m = bl((dz > 0).astype(float)); suave = bl(dz); dz = np.maximum(suave * 1.25, dz * np.clip(m * 1.4, 0, 1))
        def D(P):
            u, v = ((P[:, :2] - PALMA) @ s.x) / .005 + n // 2, ((P[:, :2] - PALMA) @ s.y) / .005 + n // 2; ok = (u > 0) & (u < n - 1.01) & (v > 0) & (v < n - 1.01) & (P[:, 2] < s.z1 + .09) & (P[:, 2] > .40); i, j = np.clip(u.astype(int), 0, n - 2), np.clip(v.astype(int), 0, n - 2); fu, fv = u - i, v - j; return np.where(ok, dz[i, j] * (1 - fu) * (1 - fv) + dz[i + 1, j] * fu * (1 - fv) + dz[i, j + 1] * (1 - fu) * fv + dz[i + 1, j + 1] * fu * fv, 0)
        for d in s.base:
            W, m = d['W1'].copy(), d['m']; P = W[m]; e = 2.5e-3; W[m, 2] -= D(P); g = np.stack([(D(P + np.eye(3)[k] * e) - D(P - np.eye(3)[k] * e)) / (2 * e) for k in range(2)] + [np.zeros(len(P))], 1); G = np.zeros((len(W), 3)); G[m] = g; N = d['N1'].copy(); ok = m[d['li']]; N[ok] += G[d['li'][ok]] * d['N1'][ok][:, 2:3]; me = d['o'].data; q = W @ d['Mi'][:3, :3].T + d['Mi'][:3, 3]; me.vertices.foreach_set('co', q.astype(np.float32).ravel()); me.update(); me.normals_split_custom_set(A.u_(A.u_(N) @ d['Ri'].T).astype(np.float32)); me.update()


# ---------------------------------------------------------------- el gesto entero, en segundos del movimiento «tocar»
def gesto(t):
    """(baja, lejos, mojada): entra por abajo a la derecha, se posa, aprieta y sube despacio."""
    baja = np.interp(t, [.42, .74, .90, 1.02, 1.42, 1.60, 1.95], [0, .80, 1.18, 1.40, 1.32, 1.0, .0]); lejos = 1 - ss(.10, .62, t); lejos = np.maximum(lejos, ss(1.72, 2.30, t)); return float(baja), float(lejos), float(ss(.86, 1.15, t))
