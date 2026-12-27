"""Hornea la CARA del bombero de la cesta: malla fina (una subdivisión de Catmull-Clark) de la cabeza de MakeHuman (CC0) con dientes, lengua, pestañas y verdugo, y 12 formas (boca que habla y grita,
párpados, cejas). Entrada: cache del kit de realismo (base.obj, targets, pesos) y los targets de makehuman/data/targets/expression/units/caucasian (carpeta que se da como argumento).
    python3 compa_hornear.py <carpeta con los .target de expresión>     → web/compa_cara.json   (ya horneado y en el repo: solo hace falta para cambiar las formas)"""
import sys, os, json, base64
import numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQ, '../../bomberados/plantillas/realismo'))
import bake_mh as B
DT = sys.argv[1]
FORMAS = {'abre': [('mouth-open', 1)], 'parpado': [('eye-left-closure', 1), ('eye-right-closure', 1)], 'entorna': [('eye-left-slit', 1), ('eye-right-slit', 1)], 'ojoAbre': [('eye-left-opened-up', 1), ('eye-right-opened-up', 1)],
          'ceno': [('eyebrows-left-down', 1), ('eyebrows-right-down', 1)], 'dolor': [('eyebrows-left-inner-up', 1), ('eyebrows-right-inner-up', 1)], 'cejas': [('eyebrows-left-up', 1), ('eyebrows-right-up', 1), ('eyebrows-left-extern-up', .7), ('eyebrows-right-extern-up', .7)],
          'ancha': [('mouth-retraction', .8), ('mouth-upward-retraction', .5)], 'u': [('mouth-protusion', .7), ('mouth-pursing', .5)], 'cierra': [('mouth-compression', 1)],
          'eleva': [('mouth-elevation', 1), ('nose-left-elevation', .8), ('nose-right-elevation', .8), ('nose-left-dilatation', 1), ('nose-right-dilatation', 1)], 'cuello': [('neck-platysma', 1), ('mouth-depression-retraction', .7)]}
V, VT, GR = B.read_obj(); V = V.copy()
targets, H = B.BODIES['mujer']; KH = H / B.BODIES['hombre'][1] * .955                      # la cabeza de ella es algo más pequeña: el óvalo del verdugo, a su medida
for t, w in targets:
    for i, *d in B.read_target(t): V[i] += w * np.array(d)
D = np.zeros((len(FORMAS), len(V), 3))
for k, L in enumerate(FORMAS.values()):
    for n, w in L:
        for l in open(os.path.join(DT, n + '.target')):
            if l[0].isdigit():
                p = l.split(); D[k, int(p[0])] += w * np.array([float(x) for x in p[1:4]])
used = sorted({v for g in ('body', 'helper-l-eye', 'helper-r-eye') for f in GR[g] for v, _ in f})
ground, top = V[used, 1].min(), V[used, 1].max(); s = H / (top - ground)
X = (V - [0, ground, 0]) * s; D *= s
ut = sorted({v for f in GR['helper-upper-teeth'] for v, _ in f}); X[ut, 1] -= .0042; X[ut, 2] += .0010      # los dientes de arriba, un poco más bajos: al gritar asoman
lg = sorted({v for f in GR['helper-tongue'] for v, _ in f}); X[lg, 0] *= .62; X[lg, 2] -= .0135; X[lg, 1] -= .0035      # la lengua, recogida detrás de los dientes
# pesos con los huesos que conserva el kit
sk = json.load(open(os.path.join(B.MH, 'default.mhskel')))['bones']; kit = json.load(open(os.path.join(B.OUT, 'mh_mujer.json'))); names = [b['n'] for b in kit['huesos']]; bi = {n: i for i, n in enumerate(names)}
def kept(b):
    while b not in B.KEEP: b = sk[b]['parent']
    return b
Wg = np.zeros((len(V), len(names)))
for b, L in json.load(open(os.path.join(B.MH, 'default_weights.mhw')))['weights'].items():
    for v, w in L: Wg[v, bi[kept(b)]] += w
sw = Wg.sum(1, keepdims=True); Wg = np.where(sw > 0, Wg / np.maximum(sw, 1e-9), 0); Wg[sw[:, 0] == 0, bi['head']] = 1
UV = np.zeros((len(V), 2))
for g, F in GR.items():
    for f in F:
        for v, t in f: UV[v] = VT[t]
eyL, eyR = [X[sorted({v for f in GR[g] for v, _ in f})] for g in ('helper-l-eye', 'helper-r-eye')]; ey = (eyL[:, 1].mean() + eyR[:, 1].mean()) / 2
# (la línea de los ojos, como la calcula el kit: el centro de la esfera del ojo)
def centro(p):
    c = p.mean(0)
    for _ in range(30):
        d = p - c; r = np.linalg.norm(d, axis=1); c = (p - d / r[:, None] * r.mean()).mean(0)
    return c, r.mean()
cL, rL = centro(eyL); cR, rR = centro(eyR); ey = (cL[1] + cR[1]) / 2
hd = [v for v in used if Wg[v, bi['head']] > .5]; print('ojos', cL, rL, 'ey', ey, 'cabeza z', X[hd, 2].min(), X[hd, 2].max(), 'uv pest', UV[sorted({v for f in GR['helper-l-eyelashes-1'] for v, _ in f})][[0, -1]])
E = (X[:, 0] / (.066 * KH)) ** 2 + ((X[:, 1] - ey + .03 * KH) / (.078 * KH)) ** 2
cz = X[hd, 2].mean()
body = [[v for v, _ in f] for f in GR['body']]
nk = 1.47 * KH
piel = [f for f in body if min(E[v] for v in f) < 1.45 and max(X[v, 2] for v in f) > cz - .02 and all(Wg[v, bi['head']] > .02 or X[v, 1] > 1.53 * KH for v in f)]
verd = [f for f in body if all(X[v, 1] > nk and abs(X[v, 0]) < .125 for v in f) and (max(E[v] for v in f) > .8 or max(X[v, 2] for v in f) < cz + .03) and min(X[v, 1] for v in f) < ey + .075]
# fuera de la malla del verdugo lo que es interior (boca)
intr = lambda f: max(E[v] for v in f) < .85 and max(X[v, 2] for v in f) < cz + .045 and max(abs(X[v, 0]) for v in f) < .045 and min(X[v, 1] for v in f) > ey - .11
verd = [f for f in verd if not intr(f)]
quads = lambda *gs: [[v for v, _ in f] for g in gs for f in GR[g]]
GRP = {'piel': piel, 'dientes': quads('helper-upper-teeth', 'helper-lower-teeth'), 'lengua': quads('helper-tongue'), 'pest': quads('helper-l-eyelashes-1', 'helper-r-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-2'), 'verdugo': verd}

def cc(F, A):
    """una subdivisión de Catmull-Clark; A: atributos por vértice (los tres primeros, la posición)"""
    F = [f if len(set(f)) > 2 else None for f in F]; F = [f for f in F if f]
    n = len(A); fp = np.array([A[f].mean(0) for f in F]); ed = {}
    for i, f in enumerate(F):
        for a, b in zip(f, f[1:] + f[:1]): ed.setdefault((min(a, b), max(a, b)), []).append(i)
    ek = list(ed); ei = {e: n + i for i, e in enumerate(ek)}
    ep = np.array([(A[a] + A[b] + fp[ed[(a, b)]].sum(0)) / 4 if len(ed[(a, b)]) == 2 else (A[a] + A[b]) / 2 for a, b in ek])
    NV = A.copy(); fs = {}; es = {}; bo = {}
    for i, f in enumerate(F):
        for v in f: fs.setdefault(v, []).append(i)
    for e in ek:
        for v in e: es.setdefault(v, []).append(e)
        if len(ed[e]) != 2:
            for v in e: bo.setdefault(v, []).append(e[0] + e[1] - v)
    for v, L in fs.items():
        if v in bo:
            if len(bo[v]) == 2: NV[v] = .75 * A[v] + .125 * (A[bo[v][0]] + A[bo[v][1]])
            continue
        m = len(L); Q = fp[L].mean(0); R_ = np.mean([(A[a] + A[b]) / 2 for a, b in es[v]], 0); NV[v] = (Q + 2 * R_ + (m - 3) * A[v]) / m
    out = np.concatenate([NV, ep, fp]); o = n + len(ek); Q4 = []
    for i, f in enumerate(F):
        k = len(f)
        for j in range(k): Q4.append([f[j], ei[(min(f[j], f[(j + 1) % k]), max(f[j], f[(j + 1) % k]))], o + i, ei[(min(f[j], f[j - 1]), max(f[j], f[j - 1]))]])
    us = sorted({v for q in Q4 for v in q}); mp = {v: i for i, v in enumerate(us)}
    return [[mp[v] for v in q] for q in Q4], out[us]
nm = len(FORMAS); A0 = np.concatenate([X, UV] + [D[k] for k in range(nm)] + [Wg], 1); cW = 5 + 3 * nm
def normales(P, F):
    N = np.zeros_like(P); F = np.array(F); n = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]])
    for c in range(4): np.add.at(N, F[:, c], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
ALL, IDX, GS, base, fin = [], [], [], 0, {}
for g, F in GRP.items():
    us = sorted({v for f in F for v in f}); mp = {v: i for i, v in enumerate(us)}; F = [[mp[v] for v in f] for f in F]; A = A0[us]
    if g == 'verdugo':    # la tela no marca orejas ni facciones: se alisa lejos del óvalo de la cara, y se separa de la piel
        ad = [set() for _ in us]
        for f in F:
            for a, b in zip(f, f[1:] + f[:1]): ad[a].add(b); ad[b].add(a)
        e = (A[:, 0] / (.066 * KH)) ** 2 + ((A[:, 1] - ey + .03 * KH) / (.078 * KH)) ** 2; w = np.clip((e - 1.3) / 1.2, 0, 1); w[A[:, 2] < cz + .03] = 1; w[A[:, 1] < 1.52 * KH] *= .3; P0 = A.copy()
        for _ in range(26): m = np.array([A[list(q)].mean(0) for q in ad]); A = A + (m - A) * (w * .6)[:, None]
        F, A = cc(F, A); A[:, :3] += normales(A[:, :3], F) * .0052
    else:
        F, A = cc(F, A)
        if g == 'lengua' or g == 'dientes': F, A = cc(F, A)
    fin[g] = (F, A); t = [[q[0], q[1], q[2]] for q in F] + [[q[0], q[2], q[3]] for q in F]; GS.append([g, len(IDX) * 3, len(t) * 3]); IDX += (np.array(t) + base).tolist(); base += len(A); ALL.append(A); print(g, len(A), 'vértices', len(t), 'triángulos')
# el dobladillo del verdugo: un cordón que sigue el óvalo sobre la piel
Fp, Ap = fin['piel']; TR = np.array([[q[0], q[1], q[2]] for q in Fp] + [[q[0], q[2], q[3]] for q in Fp]); a, b, c = (Ap[TR[:, i]] for i in range(3)); NP = normales(Ap[:, :3], Fp)
def cae(x, y):
    d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); d = np.where(abs(d) < 1e-12, 1e-12, d)
    u = ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / d; v = ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / d; w = 1 - u - v
    ok = np.where((u > -1e-3) & (v > -1e-3) & (w > -1e-3))[0]
    if not len(ok): return None
    z = u[ok] * a[ok, 2] + v[ok] * b[ok, 2] + w[ok] * c[ok, 2]; i = ok[z.argmax()]; q = np.array([u[i], v[i], w[i]]); return q @ Ap[TR[i]], q @ NP[TR[i]]
R_, NA = [], 160
for i in range(NA):
    t = i / NA * 2 * np.pi; r = cae(.066 * KH * np.cos(t), ey - .03 * KH + .078 * KH * np.sin(t)); R_.append(r if r else R_[-1])
Ah = np.array([r[0] for r in R_]); Nh = np.array([r[1] for r in R_])
for _ in range(6): Ah = .5 * Ah + .25 * (np.roll(Ah, 1, 0) + np.roll(Ah, -1, 0)); Nh = .5 * Nh + .25 * (np.roll(Nh, 1, 0) + np.roll(Nh, -1, 0))
Nh /= np.linalg.norm(Nh, axis=1, keepdims=True); Th = np.roll(Ah, -1, 0)[:, :3] - np.roll(Ah, 1, 0)[:, :3]; Th /= np.linalg.norm(Th, axis=1, keepdims=True); Bh = np.cross(Nh, Th); ring, m = [], 10
for j in range(m):
    f = j / m * 2 * np.pi; Q = Ah.copy(); Q[:, :3] += Nh * (.0036 + .0040 * np.sin(f)) + Bh * .0048 * np.cos(f); ring.append(Q)
A = np.stack(ring, 1).reshape(NA * m, -1); F = [[i * m + j, ((i + 1) % NA) * m + j, ((i + 1) % NA) * m + (j + 1) % m, i * m + (j + 1) % m] for i in range(NA) for j in range(m)]
if (normales(A[:, :3], F) * np.repeat(Nh, m, 0) * np.tile(np.sin(np.arange(m) / m * 2 * np.pi), NA)[:, None]).sum() < 0: F = [q[::-1] for q in F]
t = [[q[0], q[1], q[2]] for q in F] + [[q[0], q[2], q[3]] for q in F]; GS.append(['cordon', len(IDX) * 3, len(t) * 3]); IDX += (np.array(t) + base).tolist(); ALL.append(A)
# en la piel, uv.x = 1 por dentro de la boca (lo que, con la boca cerrada, queda detrás de la cara)
Ap2 = ALL[0]; dn = np.zeros(len(Ap2))
for i, q in enumerate(Ap2):
    if abs(q[0]) < .045 and ey - .125 < q[1] < ey - .03:
        r = cae(q[0], q[1]); dn[i] = 1.0 if r and r[0][2] > q[2] + .0035 else 0.0
Ap2[:, 3] = dn; print('dentro de la boca', int(dn.sum()))
A = np.concatenate(ALL); W = A[:, cW:]; SI = np.argsort(-W, 1)[:, :4]; SW = np.take_along_axis(W, SI, 1); SW /= SW.sum(1, keepdims=True)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
fo = {}
for k, n in enumerate(FORMAS):
    d = A[:, 5 + 3 * k:8 + 3 * k]; i = np.where(np.abs(d).max(1) > 3e-5)[0]; fo[n] = {'i': b64(i.astype(np.uint16)), 'd': b64(np.round(d[i] / 1e-6 / 2).astype(np.int16))}; print(n, len(i), np.abs(d).max())
json.dump({'licencia': 'MakeHuman assets, CC0', 'nv': len(A), 'pos': b64(A[:, :3].astype(np.float32)), 'uv': b64(A[:, 3:5].astype(np.float32)), 'si': b64(SI.astype(np.uint8)), 'sw': b64((SW * 65535).round().astype(np.uint16)), 'idx': b64(np.array(IDX).astype(np.uint16).ravel()), 'grupos': GS, 'formas': fo, 'paso': 2e-6,
           'ojos': [cL.tolist(), cR.tolist()], 'r': float((rL + rR) / 2), 'ey': float(ey), 'cz': float(cz)}, open(os.path.join(AQ, 'web/compa_cara.json'), 'w'))
print('total', len(A), 'vértices', len(IDX), 'triángulos', os.path.getsize(os.path.join(AQ, 'web/compa_cara.json')) // 1024, 'KB')
