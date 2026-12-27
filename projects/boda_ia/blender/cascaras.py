"""MALLA ESCULPIDA: convierte un cuerpo liso en piezas rígidas con junta (armadura, robot, muñeca, prótesis…).

Cada pieza se define con una función F(p) = distancia con signo a su borde (positiva dentro, en metros). La malla se corta
por la línea F = 0 (no por las caras: el borde sale limpio, sin sierra), se añaden vueltas de vértices a lo largo del borde y
el canto se redondea con normales exactas: es lo que hace que una pieza parezca fabricada y no recortada.

    M = Malla(P, caras, atributos)                      # P (n,3); caras: lista de tríos o cuartetos; atributos (n,k)
    pieza = M.cascara(F, sale=.001, canto=.0022, pared=.006, candidatos=mascara)   # → dict pos, nor, tri, borde, atr
    smin(a, b, k)                                       # esquinas redondeadas entre dos cortes
"""
import numpy as np


def smin(a, b, k=.008):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smins(k, *f):
    r = f[0]
    for x in f[1:]:
        r = smin(r, x, k)
    return r


def normales(P, caras):
    N = np.zeros_like(P)
    for n in {len(c) for c in caras}:
        C = np.array([c for c in caras if len(c) == n])
        a, b, c = P[C[:, 0]], P[C[:, 1]], P[C[:, 2]]
        k = np.cross(b - a, c - a) if n == 3 else np.cross(P[C[:, 2]] - a, P[C[:, 3]] - b)
        for j in range(n):
            np.add.at(N, C[:, j], k)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def aristas(caras):
    E = set()
    for c in caras:
        for i in range(len(c)):
            a, b = c[i], c[(i + 1) % len(c)]
            E.add((a, b) if a < b else (b, a))
    return np.array(sorted(E), np.int64)


def alisar(P, caras, peso, vueltas=30, lam=.5, mu=-.52, encoge=False):
    """Alisado de Taubin (no encoge) con un peso por vértice: 0 = no se toca."""
    E = aristas(caras); n = len(P); w = np.asarray(peso, float)[:, None]
    g = np.bincount(E.ravel(), minlength=n)[:, None].astype(float); g[g == 0] = 1
    for _ in range(vueltas):
        for l in ((lam,) if encoge else (lam, mu)):
            L = np.zeros_like(P); np.add.at(L, E[:, 0], P[E[:, 1]]); np.add.at(L, E[:, 1], P[E[:, 0]])
            P = P + l * w * (L / g - P)
    return P


class Malla:
    def __init__(self, P, caras, A=None, N=None):
        self.P = np.asarray(P, float); self.caras = caras; self.A = np.zeros((len(P), 0)) if A is None else np.asarray(A, float)
        self.N = normales(self.P, caras) if N is None else N
        self.mx = max(len(c) for c in caras); self.C = np.array([list(c) + [-1] * (self.mx - len(c)) for c in caras]); self.nc = (self.C >= 0).sum(1)

    def cascara(self, F, sale=.001, canto=.0022, pared=.006, candidatos=None, niveles=(0, .08, .3, .62, 1.), hunde=0., minimo=.3):
        P, N, A = self.P, self.N, self.A
        usa = np.ones(len(P), bool) if candidatos is None else candidatos
        ok = np.where(self.C >= 0, usa[self.C], True).all(1)
        C, nc = self.C[ok], self.nc[ok]
        ids = np.unique(C[C >= 0]); re = np.full(len(P), -1); re[ids] = np.arange(len(ids)); C = np.where(C >= 0, re[C], -1)
        p, n, a = P[ids], N[ids], A[ids]
        f = F(p); h = 2e-4; g = np.stack([(F(p + h * e) - F(p - h * e)) / (2 * h) for e in np.eye(3)], 1)
        gt = g - n * (g * n).sum(1, keepdims=True); lg = np.linalg.norm(gt, axis=1); f = f / np.maximum(lg, minimo)
        X = [p, n, a, gt / np.maximum(lg, 1e-9)[:, None]]; V = np.concatenate([*X, f[:, None]], 1)
        polis = [tuple(c[:k]) for c, k in zip(C, nc)]
        for i, q in enumerate(niveles):
            V, polis = _corta(V, polis, q * canto, i == 0)
        if not polis: raise ValueError('pieza vacía')
        polis = _sin_islas(polis, len(V))
        used = np.unique(np.concatenate([np.array(c) for c in polis])); re = np.full(len(V), -1); re[used] = np.arange(len(used)); V = V[used]
        polis = [tuple(re[list(c)]) for c in polis]
        k = a.shape[1]; p, n, a, gt, f = V[:, :3], V[:, 3:6], V[:, 6:6 + k], V[:, 6 + k:9 + k], V[:, -1]
        n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); G = -gt; G = G - n * (G * n).sum(1, keepdims=True); G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)
        u = np.clip(1 - f / canto, 0, 1); alto = np.sqrt(np.maximum(1 - u * u, 0))
        pos = p + n * (sale - canto + canto * alto)[:, None]; nor = n * alto[:, None] + G * u[:, None]; nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
        if hunde: pos = pos - n * (hunde * u ** 2)[:, None]
        tri = [(c[0], c[i], c[i + 1]) for c in polis for i in range(1, len(c) - 1)]
        # pared del canto: el borde (f = 0) baja recto hacia dentro
        ar = {}
        for c in polis:
            for i in range(len(c)):
                e = (c[i], c[(i + 1) % len(c)]); ar[e] = ar.get(e, 0) + 1
        borde = [e for e in ar if (e[1], e[0]) not in ar and f[e[0]] < 1e-7 and f[e[1]] < 1e-7]
        if pared and borde:
            v = sorted({i for e in borde for i in e}); m = len(pos); a1 = {i: m + j for j, i in enumerate(v)}; a2 = {i: m + len(v) + j for j, i in enumerate(v)}; v = np.array(v)
            pos = np.concatenate([pos, pos[v], pos[v] - n[v] * pared]); nor = np.concatenate([nor, G[v], G[v]]); a = np.concatenate([a, a[v], a[v]]); f = np.concatenate([f, f[v] * 0, f[v] * 0 - pared]); p = np.concatenate([p, p[v], p[v]])
            for i, j in borde: tri += [(a1[j], a1[i], a2[i]), (a1[j], a2[i], a2[j])]
        return dict(pos=pos, nor=nor, tri=np.array(tri, np.int64), borde=f, atr=a, base=p)


def _sin_islas(polis, n, minimo=.05):
    """Fuera los trocitos sueltos que deja un corte (menos del 5 % de la pieza)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    I = np.concatenate([np.array(c) for c in polis]); J = np.concatenate([np.array(c[1:] + c[:1]) for c in polis]); _, k = connected_components(coo_matrix((np.ones(len(I)), (I, J)), shape=(n, n)), directed=False)
    kp = np.array([k[c[0]] for c in polis]); m = np.bincount(kp); return [c for c, q in zip(polis, kp) if m[q] >= minimo * len(polis)]


def _corta(V, polis, nivel, quita):
    """Corta los polígonos por F = nivel (la última columna de V); con «quita», tira lo que queda por debajo."""
    f = V[:, -1].copy(); cerca = np.abs(f - nivel) < 1e-6; f[cerca] = nivel + 1e-6; V[:, -1] = f
    nuevos, sale, hechos, base = [], [], {}, len(V); s = f > nivel
    for c in polis:
        d = [s[i] for i in c]
        if all(d): sale.append(c); continue
        if not any(d):
            if not quita: sale.append(c)
            continue
        ar, ab = [], []
        for i in range(len(c)):
            x, y = c[i], c[(i + 1) % len(c)]; (ar if s[x] else ab).append(x)
            if s[x] != s[y]:
                e = (x, y) if x < y else (y, x)
                if e not in hechos:
                    t = (nivel - f[e[0]]) / (f[e[1]] - f[e[0]]); w = V[e[0]] * (1 - t) + V[e[1]] * t; w[-1] = nivel; hechos[e] = base + len(nuevos); nuevos.append(w)
                ar.append(hechos[e]); ab.append(hechos[e])
        if len(ar) > 2: sale.append(tuple(ar))
        if not quita and len(ab) > 2: sale.append(tuple(ab))
    return (np.concatenate([V, np.array(nuevos)]) if nuevos else V), sale


def torno(perfil, n=48, eje=(0, 0, 1), centro=(0, 0, 0), arriba=None):
    """Pieza torneada: perfil = [(radio, altura)…] de dentro a fuera; esquinas vivas si se repite el punto. → pos, nor, tri."""
    e = np.array(eje, float); e /= np.linalg.norm(e); a = np.array([0, 0, 1.] if abs(e[2]) < .9 else [1., 0, 0]) if arriba is None else np.array(arriba, float)
    x = np.cross(a, e); x /= np.linalg.norm(x); y = np.cross(e, x); q = np.array(perfil, float); m = len(q); th = np.arange(n) / n * 2 * np.pi
    d = np.gradient(q, axis=0); nn = np.stack([d[:, 1], -d[:, 0]], 1)
    for i in range(m):   # en un punto repetido, cada copia toma la normal de su lado
        if i + 1 < m and np.allclose(q[i], q[i + 1]) and i > 0: v = q[i] - q[i - 1]; nn[i] = [v[1], -v[0]]
        if i > 0 and np.allclose(q[i], q[i - 1]) and i + 1 < m: v = q[i + 1] - q[i]; nn[i] = [v[1], -v[0]]
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); r = np.cos(th)[:, None] * x + np.sin(th)[:, None] * y
    pos = (np.array(centro) + q[:, None, :1] * r[None] + q[:, None, 1:] * e).reshape(-1, 3); nor = (nn[:, None, :1] * r[None] + nn[:, None, 1:] * e).reshape(-1, 3)
    tri = [t for i in range(m - 1) if not np.allclose(q[i], q[i + 1]) for j in range(n) for k in [(j + 1) % n] for t in ((i * n + j, i * n + k, (i + 1) * n + k), (i * n + j, (i + 1) * n + k, (i + 1) * n + j))]
    tri = np.array(tri); c = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]]); mal = (c * nor[tri].mean(1)).sum(1) < 0
    if mal.mean() > .5: tri = tri[:, ::-1]
    return pos, nor, tri
