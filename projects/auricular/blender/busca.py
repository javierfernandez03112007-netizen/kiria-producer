"""Busca para cada pieza un recorrido de vuelta que no roce con ninguna otra (AJ de escena.py).  /opt/bpy/bin/python busca.py"""
import sys, time, itertools; import escena as E; from escena import *; import cruces as X
limpio(); O = monta(); pon(O, 3.75); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); C = Ve((G0, 0, 0)); G = {}
for n, z in O['Z'].items(): m = X.malla([z.o, *z.o.children_recursive], dg); G[n] = (*m, (m[0].min(0), m[0].max(0)))
def pose(n, t):
    if n == 'trasera': return sitio(O, n, C) if t < 45.45 else cuerpo(t, C)
    if n in ('micro1', 'micro2'): return junto(pose('trasera', t), (O['Z'][n].P, O['Z'][n].Q))
    if t < BROTA[n] + .3: return None
    return sitio(O, n, C) if t < VUELVE[n][0] else vuelve(O, n, t, C)
def mat(P): return np.array(Ma.LocRotScale(P[0], P[1], None))
def caja(n, M): a, b = G[n][2]; e = np.array([[(a, b)[i][0], (a, b)[j][1], (a, b)[l][2]] for i in (0, 1) for j in (0, 1) for l in (0, 1)]) @ M[:3, :3].T + M[:3, 3]; return e.min(0), e.max(0)
def choca(a, b, t):
    A, B = pose(a, t), pose(b, t)
    if A is None or B is None: return 0
    A, B = mat(A), mat(B); ca, cb = caja(a, A), caja(b, B)
    return X._cuenta(G[a], G[b], A, B) if (ca[0] <= cb[1]).all() and (cb[0] <= ca[1]).all() else 0
base = {}; N_ = list(G)
for a, b in itertools.combinations(N_, 2): base[a, b] = base[b, a] = choca(a, b, 48.4)
def coste(n):
    t0, t2 = VUELVE[n]; c = 0; q = []
    for f in range(math.ceil(t0 * 60), math.floor(t2 * 60) + 1):
        for m in N_:
            if m == n or (m in VUELVE and m != 'trasera' and VUELVE[m][0] > t0 and f / 60 >= VUELVE[m][0]): continue         # las que salen después ya se mirarán en su turno
            k = choca(n, m, f / 60)
            if k > 1.6 * base[n, m] + 6: c += 1; q.append((m, round(f / 60, 3), k))
    return c, q
t_ = time.time()
for n in VUELVE_ORDEN:
    U0 = 9. if n != 'tapa' else 5.; mejor = None
    for U, ar, gi in [(U0, 3.2, .86), (U0 + 1.5, 3.2, .8), (U0, 5., .8), (U0 + 1.5, 5., .7), (U0 + 3, 3.2, .7), (U0 - 1.5, 5., .7), (U0 + 3, 6., .6), (U0 - 2, 3.2, .7), (U0 + 1.5, 1.5, .6), (U0 + 4.5, 5., .6), (U0, 7., .6), (U0 + 4, 8., .7), (U0 + 6, 3., .6)]:
        E.AJ[n] = (U, ar, gi); c, q = coste(n)
        if mejor is None or c < mejor[0]: mejor = (c, E.AJ[n], q)
        if c == 0: break
    E.AJ[n] = mejor[1]; print(n, mejor[0], mejor[1], mejor[2][:5], round(time.time() - t_), 's', flush=True)
print('AJ =', {k: v for k, v in E.AJ.items()})
