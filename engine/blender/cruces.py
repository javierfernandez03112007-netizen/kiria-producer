"""¿Se atraviesa algo? Mira, triángulo a triángulo, qué piezas se cruzan en cada instante (Javi: «que las figuras no se atraviesen entre sí»). A ojo se escapan las que duran 3 fotogramas.
    from cruces import cruces, resumen
    resumen(cruces({nombre: [raíz, *hijos]}, lambda t: pon(O, t), [t0, t1, …], reposo=4.3))
`reposo` = instante con todo montado: los pares que ahí ya se tocan (una tapa en su marco) solo cuentan si después se cruzan MUCHO más. Las piezas se tratan como rígidas (lo que se mueve por dentro de una pieza no se mira)."""
import bpy, numpy as np
from mathutils.bvhtree import BVHTree


def malla(L, dg):
    """Triángulos de una pieza (con sus hijos) en el sitio de su raíz."""
    inv = np.array(L[0].evaluated_get(dg).matrix_world.inverted()); V, P, n = [], [], 0
    for o in L:
        if o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); m = e.to_mesh()
        if m and len(m.polygons):
            v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); M = inv @ np.array(e.matrix_world); m.calc_loop_triangles(); t = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', t)
            v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; V.append(v); P.append(t.reshape(-1, 3) + n); n += len(v)
        e.to_mesh_clear()
    return (np.concatenate(V), np.concatenate(P)) if V else None


def _dentro(V, P, a, b):
    """Solo los triángulos que caen en la caja a–b."""
    Q = V[P]; return P[((Q.max(1) >= a) & (Q.min(1) <= b)).all(1)]


def _cuenta(A, B, MA, MB):
    if len(A[1]) > len(B[1]): A, B, MA, MB = B, A, MB, MA
    M = np.linalg.inv(MB) @ MA; v = A[0] @ M[:3, :3].T + M[:3, 3]; pa = _dentro(v, A[1], *B[2]); 
    if not len(pa): return 0
    q = v[pa].reshape(-1, 3); pb = _dentro(B[0], B[1], q.min(0), q.max(0))
    if not len(pb): return 0
    return len(BVHTree.FromPolygons(v.tolist(), pa.tolist()).overlap(BVHTree.FromPolygons(B[0].tolist(), pb.tolist())))


def cruces(F, pon, T, reposo=None, salta=()):
    pon(reposo if reposo is not None else T[0]); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); G = {}
    for k, L in F.items():
        m = malla(L, dg) if k not in salta else None
        if m: G[k] = (*m, (m[0].min(0), m[0].max(0)))
    def ahora(t):
        pon(t); bpy.context.view_layer.update(); R = {}; K = [k for k in G if any(o.type in ('MESH', 'CURVE') and not o.hide_render for o in F[k])]; M = {k: np.array(F[k][0].matrix_world) for k in K}; C = {}
        for k in K: a, b = G[k][2]; e = np.array([[(a, b)[i][0], (a, b)[j][1], (a, b)[l][2]] for i in (0, 1) for j in (0, 1) for l in (0, 1)]) @ M[k][:3, :3].T + M[k][:3, 3]; C[k] = e.min(0), e.max(0)
        for i, a in enumerate(K):
            for b in K[i + 1:]:
                if (C[a][0] <= C[b][1]).all() and (C[b][0] <= C[a][1]).all():
                    n = _cuenta(G[a], G[b], M[a], M[b])
                    if n: R[a, b] = n
        return R
    base = ahora(reposo) if reposo is not None else {}; S = {}
    for t in T:
        for p, n in ahora(t).items():
            if n > 1.6 * base.get(p, 0) + 6: S.setdefault(p, []).append((round(t, 3), n))
    return S


def resumen(S, fps=30):
    for (a, b), L in sorted(S.items(), key=lambda x: -sum(n for _, n in x[1])): print(f'{a} × {b}: {len(L)} instantes, de {L[0][0]:.2f} a {L[-1][0]:.2f} s, hasta {max(n for _, n in L)} triángulos')
    if not S: print('nada se cruza')
    return S
