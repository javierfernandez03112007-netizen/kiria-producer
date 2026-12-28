"""Hornea las CABEZAS de los dos vecinos de la casa (casa.js): ÉL (unos 30, cara larga, mentón marcado, nariz recta y larga) y ELLA (algo más joven, cara redondeada, nariz corta). Copia de electricista_hornear.py con otras caras.
    python3 casa_hornear.py el|ella <carpeta con los .target de expresión>     → web/casa_el_cara.json / web/casa_ella_cara.json   (ya horneadas: solo hace falta para cambiar la cara)"""
import sys, os, json, base64
import numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQ, '../../bomberados/plantillas/realismo'))
import bake_mh as B
QUIEN, DT = sys.argv[1], sys.argv[2]; EL = QUIEN == 'el'; CU = 'hombre' if EL else 'mujer'; KB = 1.0 if EL else .90      # KB: medidas de la cara de ella respecto a las de él
DI = [1.0, .70, .45, .85, .20, .0024]
FORMAS = {'abre': [('mouth-open', 1)], 'parpado': [('eye-left-closure', 1), ('eye-right-closure', 1)], 'entorna': [('eye-left-slit', 1), ('eye-right-slit', 1)], 'ojoAbre': [('eye-left-opened-up', 1), ('eye-right-opened-up', 1)],
          'ceno': [('eyebrows-left-down', 1), ('eyebrows-right-down', 1)], 'dolor': [('eyebrows-left-inner-up', 1), ('eyebrows-right-inner-up', 1)], 'cejas': [('eyebrows-left-up', 1), ('eyebrows-right-up', 1), ('eyebrows-left-extern-up', .7), ('eyebrows-right-extern-up', .7)],
          'ancha': [('mouth-retraction', .8), ('mouth-upward-retraction', .5)], 'u': [('mouth-protusion', .7), ('mouth-pursing', .5)], 'cierra': [('mouth-compression', 1)],
          'eleva': [('mouth-elevation', 1), ('nose-left-elevation', .8), ('nose-right-elevation', .8), ('nose-left-dilatation', 1), ('nose-right-dilatation', 1)], 'cuello': [('neck-platysma', 1)],
          'dientes': [('mouth-parling', DI[0]), ('mouth-retraction', DI[1]), ('mouth-upward-retraction', DI[2]), ('mouth-depression-retraction', DI[3]), ('mouth-depression', DI[4])], 'sonrie': [('mouth-corner-puller', 1)], 'tension': []}
V, VT, GR = B.read_obj(); V = V.copy()
targets, H = B.BODIES[CU]; KH = H / B.BODIES['hombre'][1] * (1 if EL else .975)                      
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
sk = json.load(open(os.path.join(B.MH, 'default.mhskel')))['bones']; kit = json.load(open(os.path.join(B.OUT, f'mh_{CU}.json'))); names = [b['n'] for b in kit['huesos']]; bi = {n: i for i, n in enumerate(names)}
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
# los años: bultos y surcos en la malla de base (gaussianas a los dos lados)
def bulto(x, y, z, r, d):
    for q in (1, -1):
        c = np.array([q * x, ey + y, cL[2] + z]); w = np.exp(-(((X - c) / r) ** 2).sum(1)); X[:] += w[:, None] * np.array([q * d[0], d[1], d[2]])
sua = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
yy = X[:, 1] - ey; frente = sua(cz - .05, cz + .03, X[:, 2]); cab = Wg[:, bi['head']]
if EL:
    X[:, 0] *= 1 + cab * (.030 * sua(-.03, -.07, yy) * sua(-.125, -.10, yy) - .030 * sua(-.02, .01, yy) * sua(.06, .03, yy))      # mandíbula marcada, sienes estrechas
    X[:, 1] -= cab * frente * .055 * np.maximum(0, -(yy + .060)); yy = X[:, 1] - ey                                             # la mitad de abajo, más larga
    bulto(.0, -.114, .014, .014, (0, -.0010, .0042)); bulto(.010, -.115, .012, .010, (.0016, 0, .0010))                          # mentón
    bulto(.0, -.046, .036, .011, (0, -.0030, .0030)); bulto(.0, -.014, .030, .012, (0, 0, .0030)); bulto(.010, -.045, .026, .008, (.0010, .0004, 0))      # nariz larga y recta, con algo de caballete
    bulto(.029, .020, .012, .013, (0, -.0010, .0030)); bulto(.047, -.034, .0, .015, (.0030, .0006, .0012)); bulto(.050, -.068, -.004, .016, (-.0030, 0, -.0010))      # cejas, pómulos altos, mejillas hundidas
else:
    X[:, 0] *= 1 + cab * (.045 * sua(-.005, -.04, yy) * sua(-.10, -.065, yy))                                                    # carrillos
    bulto(.036, -.036, .010, .015, (.0022, .0014, .0034)); bulto(.0, -.040, .034, .010, (0, .0016, -.0010)); bulto(.0, -.020, .030, .009, (0, 0, -.0012)); bulto(.0, -.098, .014, .013, (0, .0006, .0030))      # pómulos llenos, nariz corta y respingona, mentón redondo
    bulto(.0, -.0640, .030, .010, (0, 0, .0016)); bulto(.030, .017, .012, .012, (0, .0012, .0006))
yy = X[:, 1] - ey
for (cx, cy, r, d) in ((.0, -.036, .020, -.0010 if EL else .0006), (.0, -.075, .022, .0008)): X[:, 0] += d * frente * np.exp(-((X[:, 0] - cx) / .03) ** 2 - ((yy - cy) / r) ** 2)      # nadie es simétrico: la nariz un punto torcida y la boca al otro lado
oj = (np.abs(X[:, 0]) > .072) & (np.abs(X[:, 1] - ey + .02) < .05) & (Wg[:, bi['head']] > .5); X[oj, 1] = ey - .02 + (X[oj, 1] - ey + .02) * 1.0
piel = [f for f in body if all(X[v, 1] > 1.425 * KH and abs(X[v, 0]) < .115 for v in f)]
quads = lambda *gs: [[v for v, _ in f] for g in gs for f in GR[g]]
GRP = {'piel': piel, 'dientes': quads('helper-upper-teeth', 'helper-lower-teeth'), 'pest': quads('helper-l-eyelashes-1', 'helper-r-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-2')}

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
nd = list(FORMAS).index('dientes'); lt = sorted({v for f in GR['helper-lower-teeth'] for v, _ in f}); D[nd, lt, 1] += DI[5]; D[nd, lt, 2] += .0008      # apretados: los de abajo tocan a los de arriba
ax_ = np.abs(X[:, 0]); y_ = X[:, 1] - ey; fr_ = sua(cz + .008, cz + .026, X[:, 2]); no_ = np.ones(len(X)); no_[ut + lt] = 0
for (cx, cy, rx, ry, dx, dy, dz) in ((.028, -.0715, .012, .014, .0015, -.0068, .0), (.0190, -.0790, .0080, .0080, .0, -.0025, .0), (.0, -.0790, .0110, .0080, .0, .0022, .0), (.0150, -.0660, .0070, .0060, .0, .0022, .0)):      # de dolor, no de risa: las comisuras hacia abajo y la boca cuadrada, con los labios tirantes
    cx, cy, rx, ry = cx * KB, cy * (1.03 if EL else .90), rx * KB, ry * KB
    w = no_ * fr_ * np.exp(-((ax_ - cx) / rx) ** 2 - ((y_ - cy) / ry) ** 2); D[nd] += w[:, None] * np.stack([np.sign(X[:, 0]) * dx, np.full(len(X), dy), np.full(len(X), dz)], 1)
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
    if g == 'piel':      # los tendones del cuello, los músculos que aprietan la mandíbula y la vena de la sien: en la malla fina
        kt = 5 + 3 * list(FORMAS).index('tension'); p = A[:, :3]; N = normales(p, F); y = p[:, 1] - ey; zc = .035 + .30 * np.minimum(0, y + .10); an = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - zc)); r = np.hypot(p[:, 0], p[:, 2] - zc); vent = sua(-.088, -.108, y) * sua(-.215, -.185, y)
        def cinta(a0, a1, y0, y1, an0): u = np.clip((y - y0) / (y1 - y0), 0, 1); return np.radians(an - (a0 + (a1 - a0) * u)) * r / an0
        d = np.zeros(len(p)); q = cinta(82, 14, -.085, -.205, .0105); d += vent * (.0066 * np.exp(-q * q) - .0022 * np.exp(-((q - 2.1) ** 2)) - .0022 * np.exp(-((q + 2.1) ** 2)))
        q = cinta(16, 30, -.115, -.205, .0065); d += .0034 * vent * np.exp(-q * q); q = cinta(36, 52, -.118, -.205, .0070); d += .0026 * vent * np.exp(-q * q)
        d += .0040 * np.exp(-((np.abs(p[:, 0]) - .060) / .014) ** 2 - ((y + .070) / .017) ** 2) * sua(cz - .04, cz - .01, p[:, 2]) * sua(.25, .6, np.abs(N[:, 0]))
        Fa = np.array(F)
        for _ in range(4): m = np.zeros(len(p)); c = np.zeros(len(p)); [(np.add.at(m, Fa[:, i], d[Fa].mean(1)), np.add.at(c, Fa[:, i], 1)) for i in range(4)]; d = m / np.maximum(c, 1)
        A[:, kt:kt + 3] += N * d[:, None] * (1.15 if EL else .5)
    fin[g] = (F, A); t = [[q[0], q[1], q[2]] for q in F] + [[q[0], q[2], q[3]] for q in F]; GS.append([g, len(IDX) * 3, len(t) * 3]); IDX += (np.array(t) + base).tolist(); base += len(A); ALL.append(A); print(g, len(A), 'vértices', len(t), 'triángulos')
# el dobladillo del verdugo: un cordón que sigue el óvalo sobre la piel
Fp, Ap = fin['piel']; TR = np.array([[q[0], q[1], q[2]] for q in Fp] + [[q[0], q[2], q[3]] for q in Fp]); a, b, c = (Ap[TR[:, i]] for i in range(3)); NP = normales(Ap[:, :3], Fp)
def cae(x, y):
    d = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); d = np.where(abs(d) < 1e-12, 1e-12, d)
    u = ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / d; v = ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / d; w = 1 - u - v
    ok = np.where((u > -1e-3) & (v > -1e-3) & (w > -1e-3))[0]
    if not len(ok): return None
    z = u[ok] * a[ok, 2] + v[ok] * b[ok, 2] + w[ok] * c[ok, 2]; i = ok[z.argmax()]; q = np.array([u[i], v[i], w[i]]); return q @ Ap[TR[i]], q @ NP[TR[i]]
# en la piel, uv.x = 1 por dentro de la boca (lo que, con la boca cerrada, queda detrás de la cara)
Ap2 = ALL[0]; dn = np.zeros(len(Ap2))
for i, q in enumerate(Ap2):
    if abs(q[0]) < .045 and ey - .125 < q[1] < ey - .03:
        r = cae(q[0], q[1]); dn[i] = 1.0 if r and r[0][2] > q[2] + .0035 and not (abs(q[0]) > .024 and q[1] < ey - .100) else 0.0      # (el cuello bajo la mandíbula no es boca)
Ap2[:, 3] = dn; ce = dn * sua(.017, .027, np.abs(Ap2[:, 0])) * (np.abs(Ap2[:, 0]) < .036); Ap2[:, 2] -= .0110 * ce; Ap2[:, 0] *= 1 - .16 * ce; print('dentro de la boca', int(dn.sum()))
A = np.concatenate(ALL); W = A[:, cW:]; SI = np.argsort(-W, 1)[:, :4]; SW = np.take_along_axis(W, SI, 1); SW /= SW.sum(1, keepdims=True)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
fo = {}
for k, n in enumerate(FORMAS):
    d = A[:, 5 + 3 * k:8 + 3 * k]; i = np.where(np.abs(d).max(1) > 3e-5)[0]; fo[n] = {'i': b64(i.astype(np.uint16)), 'd': b64(np.round(d[i] / 1e-6 / 2).astype(np.int16))}; print(n, len(i), np.abs(d).max())
json.dump({'licencia': 'MakeHuman assets, CC0', 'nv': len(A), 'pos': b64(A[:, :3].astype(np.float32)), 'uv': b64(A[:, 3:5].astype(np.float32)), 'si': b64(SI.astype(np.uint8)), 'sw': b64((SW * 65535).round().astype(np.uint16)), 'idx': b64(np.array(IDX).astype(np.uint16).ravel()), 'grupos': GS, 'formas': fo, 'paso': 2e-6,
           'ojos': [cL.tolist(), cR.tolist()], 'r': float((rL + rR) / 2), 'ey': float(ey), 'cz': float(cz)}, open(os.path.join(AQ, f'web/casa_{QUIEN}_cara.json'), 'w'))
print('total', len(A), 'vértices', len(IDX), 'triángulos', os.path.getsize(os.path.join(AQ, f'web/casa_{QUIEN}_cara.json')) // 1024, 'KB')
