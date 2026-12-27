"""El robot de porcelana de «La boda de las IA»: del cuerpo de MakeHuman (CC0) a piezas con su junta.

    /opt/vis/bin/python projects/boda_ia/blender/robot.py cerca|medio  →  /tmp/boda/robot_<detalle>.npz
    /opt/bpy/bin/python projects/boda_ia/blender/oclusion.py cerca|medio  →  web/modelos/robot_<detalle>.{json,bin}

Todos los agentes eran el mismo modelo, así que hay UN cuerpo: mezcla de hombre y mujer de tres orígenes, liso y sin rasgos
de nadie. Lo que cambia de uno a otro es su luz, su nombre grabado y su ropa (eso lo pone la escena).
Ejes aquí: Z arriba, mira a −Y (Blender); al exportar, Y arriba y mira a +Z (three.js).
"""
import json, os, sys, urllib.request
import numpy as np
from scipy.sparse import coo_matrix, csr_matrix

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..', '..'))
sys.path[:0] = [AQUI, os.path.join(RAIZ, 'bomberados', 'plantillas', 'realismo')]
import bake_mh
from cascaras import Malla, smin, smins, normales, alisar, torno, aristas

URL = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/targets/'
MEZCLA = [('macrodetails/caucasian-female-young', .30), ('macrodetails/asian-female-young', .22), ('macrodetails/african-female-young', .13), ('macrodetails/caucasian-male-young', .15),
          ('macrodetails/asian-male-young', .12), ('macrodetails/african-male-young', .08), ('macrodetails/universal-female-young-averagemuscle-minweight', .45), ('macrodetails/universal-male-young-averagemuscle-minweight', .25),
          ('head/head-oval', .35), ('chin/chin-width-decr', .25), ('nose/nose-width1-decr', .3), ('nose/nose-scale-horiz-decr', .25), ('cheek/l-cheek-volume-decr', .35), ('cheek/r-cheek-volume-decr', .35),
          ('eyes/l-eye-scale-incr', .32), ('eyes/r-eye-scale-incr', .32), ('neck/neck-scale-horiz-decr', .3)]
TIERNO = [('mouth-corner-puller', .55), ('eyebrows-left-inner-up', .6), ('eyebrows-right-inner-up', .6)]     # sonrisa pequeña y cejas blandas
ALTO = 1.72


def target(ruta):
    n = os.path.basename(ruta) + '.target'; p = os.path.join(bake_mh.MH, n)
    if not os.path.exists(p):
        os.makedirs(bake_mh.MH, exist_ok=True); urllib.request.urlretrieve(URL + ruta + '.target', p)
    return [(int(a), float(b), float(c), float(d)) for a, b, c, d in (l.split() for l in open(p) if l.strip() and l[0] != '#')]


def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def catmull(n, caras):
    """Catmull-Clark como matriz (n1 × n): sirve para posiciones, pesos y párpados a la vez. → S, caras nuevas"""
    E = aristas(caras); ie = {tuple(e): i for i, e in enumerate(E)}; ne, nf = len(E), len(caras); ad = [[] for _ in range(ne)]
    I, J, W = [], [], []
    def pon(i, j, w): I.append(i); J.append(j); W.append(w)
    vf = [[] for _ in range(n)]
    for f, c in enumerate(caras):
        for v in c: pon(n + ne + f, v, 1 / len(c)); vf[v].append(f)
        for i in range(len(c)):
            a, b = c[i], c[(i + 1) % len(c)]; ad[ie[(a, b) if a < b else (b, a)]].append(f)
    ve = [[] for _ in range(n)]
    for e, (a, b) in enumerate(E):
        ve[a].append(e); ve[b].append(e)
        if len(ad[e]) == 2:
            pon(n + e, a, .25); pon(n + e, b, .25)
            for f in ad[e]:
                for v in caras[f]: pon(n + e, v, .25 / len(caras[f]))
        else: pon(n + e, a, .5); pon(n + e, b, .5)
    for v in range(n):
        bd = [e for e in ve[v] if len(ad[e]) != 2]; k = len(ve[v])
        if bd or not k:
            if len(bd) == 2:
                pon(v, v, .75)
                for e in bd: pon(v, E[e][0] if E[e][1] == v else E[e][1], .125)
            else: pon(v, v, 1.)
            continue
        pon(v, v, (k - 3) / k)
        for e in ve[v]: pon(v, E[e][0], 1 / k / k); pon(v, E[e][1], 1 / k / k)
        for f in vf[v]:
            for q in caras[f]: pon(v, q, 1 / k / len(vf[v]) / len(caras[f]))
    S = csr_matrix((W, (I, J)), shape=(n + ne + nf, n)); C = []
    for f, c in enumerate(caras):
        for i in range(len(c)):
            a, b, z = c[i], c[(i + 1) % len(c)], c[i - 1]
            C.append((a, n + ie[(a, b) if a < b else (b, a)], n + ne + f, n + ie[(z, a) if z < a else (a, z)]))
    return S, C


# ------------------------------------------------------------------ el cuerpo mezclado, con sus huesos y sus pesos
V, VT, G = bake_mh.read_obj(); V = V.copy(); CIERRA = np.zeros_like(V); TIERNA = np.zeros_like(V)
for n, w in MEZCLA:
    for i, x, y, z in target(n): V[i] += w * np.array([x, y, z])
for n in ('expression/units/caucasian/eye-left-closure', 'expression/units/caucasian/eye-right-closure'):
    for i, x, y, z in target(n): CIERRA[i] += [x, y, z]
for n, w in TIERNO:
    for i, x, y, z in target('expression/units/caucasian/' + n): TIERNA[i] += w * np.array([x, y, z])
used = sorted({v for f in G['body'] for v, _ in f}); g0, t0 = V[used, 1].min(), V[used, 1].max(); ESC = ALTO / (t0 - g0)
bl = lambda P: np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1); V = bl((V - [0, g0, 0]) * ESC); CIERRA = np.concatenate([bl(CIERRA * ESC), bl(TIERNA * ESC)], 1)
SK = json.load(open(os.path.join(bake_mh.MH, 'default.mhskel'))); J = {k: V[v].mean(0) for k, v in SK['joints'].items()}; BB = SK['bones']; HU = []
def _mete(b):
    if b in HU: return
    if BB[b]['parent']: _mete(BB[b]['parent'])
    HU.append(b)
for b in BB:
    if b in bake_mh.KEEP: _mete(b)
IH = {b: i for i, b in enumerate(HU)}; cab = lambda b: J[BB[b]['head']]; col = lambda b: J[BB[b]['tail']]
def conservado(b):
    while b not in IH: b = BB[b]['parent']
    return b
W0 = np.zeros((len(V), len(HU)))
for b, l in json.load(open(os.path.join(bake_mh.MH, 'default_weights.mhw')))['weights'].items():
    k = IH[conservado(b)]
    for v, w in l: W0[v, k] += w
W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-9)
re = np.full(len(V), -1); re[used] = np.arange(len(used)); CARAS = [tuple(int(re[v]) for v, _ in f) for f in G['body']]; P0, W0, C0 = V[used], W0[used], CIERRA[used]
OJO = {s: V[sorted({v for f in G[f'helper-{s.lower()}-eye'] for v, _ in f})] for s in 'LR'}; OJO = {s: (o.mean(0), np.ptp(o, axis=0).mean() / 2) for s, o in OJO.items()}

def peso(W, *b): return sum(W[:, IH[x]] for x in b if x in IH)
def lados(*b): return [f'{x}.{s}' for x in b for s in 'LR']
# quita el detalle de músculos, pecho y ombligo: es una carrocería, no un desnudo. La cara y las manos no se tocan
tor = peso(W0, 'spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'root', *lados('pelvis', 'clavicle')) * suave(1.47, 1.42, P0[:, 2])
ext = peso(W0, *lados('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'shoulder01', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02'))
pie = peso(W0, *lados('foot'))
tor = np.clip(tor, 0, 1); YC = -.012; _hom = [cab(f'upperarm01.{s}') for s in 'LR']
P0 = alisar(P0, CARAS, tor * suave(.78, .82, P0[:, 2]) * suave(1.0, .95, P0[:, 2]) * suave(-.02, .02, P0[:, 1]) * suave(.125, .085, np.abs(P0[:, 0])), 220, encoge=True)     # sin raja: es una carcasa
def _armonicos(th, z): zn = (z - 1.15) / .27; return np.stack([np.cos(k * th) * np.polynomial.chebyshev.chebval(zn, np.eye(6)[j]) for k in range(5) for j in range(6)], 1)
def tronco_liso(P):
    """El tronco como superficie de revolución deformada (pocos armónicos): curva de carrocería, sin músculos."""
    x, y, z = P.T; th = np.arctan2(np.abs(x), -(y - YC)); r = np.hypot(x, y - YC); dh = np.minimum(*[np.linalg.norm(P - h, axis=1) for h in _hom]); ok = (tor > .7) & (z > .89) & (z < 1.41) & (dh > .095)
    B = _armonicos(th[ok], z[ok]); c = np.linalg.solve(B.T @ B + .02 * np.eye(B.shape[1]), B.T @ r[ok]); w = tor * suave(.90, .95, z) * suave(1.42, 1.36, z) * suave(.085, .125, dh); e = 1 - w + w * (_armonicos(th, z) @ c) / np.maximum(r, 1e-6)
    return np.stack([x * e, YC + (y - YC) * e, z], 1), c
P0, CT = tronco_liso(P0); P0 = alisar(P0, CARAS, tor, 40)
def frente(z): return YC - float((_armonicos(np.zeros(1), np.array([z])) @ CT)[0])
P0 = alisar(P0, CARAS, np.clip(ext, 0, 1) * .8, 24); from scipy.spatial import cKDTree
for _ in range(2):     # el pie, sin dedos: media de lo que hay a 3 cm
    ip = np.nonzero(pie > .5)[0]; q = P0[ip]; k = cKDTree(q).query_ball_point(q, .030); m = np.array([q[j].mean(0) for j in k]); m[:, 2] = np.where(q[:, 2] < .03, np.minimum(q[:, 2], m[:, 2]), m[:, 2]); P0[ip] = q + (m - q) * suave(.5, .9, pie[ip])[:, None]


def detalle(cual):
    P, W, C, caras = P0, W0, C0, CARAS
    if cual == 'cerca':
        S, caras = catmull(len(P), caras); P, W, C = S @ P, S @ W, S @ C
    return P, W, C, caras

# ------------------------------------------------------------------ cráneo: superficie lisa (armónicos) ajustada a la cabeza sin orejas ni cara
CC = np.array([0, -.047, 1.622])
def base_sh(d, l=5):
    x, y, z = d.T; B = [(x * x) ** a * y ** b * z ** c for a in range(l // 2 + 1) for b in range(l + 1) for c in range(l + 1) if 2 * a + b + c <= l]; return np.stack(B, 1)
_h = P0[(W0[:, IH['head']] > .6)]; _d = _h - CC; _r = np.linalg.norm(_d, axis=1); _u = _d / _r[:, None]
_ok = ((_h[:, 1] > -.10) & (_h[:, 2] > 1.565) & (np.abs(_h[:, 0]) < .1) & (np.hypot(_h[:, 1] + .02, _h[:, 2] - 1.598) > .042) & (_r > .06)) | ((_h[:, 2] > 1.645) & (_r > .08))
_B = base_sh(_u[_ok]); _c = np.linalg.solve(_B.T @ _B + 2e-2 * np.eye(_B.shape[1]), _B.T @ (_r[_ok] - .09))
def r_craneo(u): return .09 + base_sh(u) @ _c
def esfera(n):
    i = np.arange(n + 1) / n * np.pi; j = np.arange(2 * n) / (2 * n) * 2 * np.pi; u = [[0, 0, 1.]]; car = []
    for a in i[1:-1]: u += [[np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)] for b in j]
    u.append([0, 0, -1.]); m = 2 * n; idx = lambda a, b: 1 + (a - 1) * m + b % m
    for b in range(m): car.append((0, idx(1, b), idx(1, b + 1))); car.append((len(u) - 1, idx(n - 1, b + 1), idx(n - 1, b)))
    for a in range(1, n - 1): car += [(idx(a, b), idx(a + 1, b), idx(a + 1, b + 1), idx(a, b + 1)) for b in range(m)]
    return np.array(u), car

# ------------------------------------------------------------------ los cortes
KZ = np.array([1.45, 1.50, 1.53, 1.555, 1.575, 1.60, 1.625, 1.65, 1.675, 1.70, 1.715, 1.74]); KY = np.array([-.090, -.082, -.077, -.0775, -.0790, -.0795, -.0815, -.0885, -.1000, -.1180, -.1370, -.18])
from scipy.interpolate import PchipInterpolator
_yc = PchipInterpolator(KZ, KY); ycara = lambda z: _yc(np.clip(z, KZ[0], KZ[-1]))
def nor_yz(p, dy, dz, y0, z0): k = np.hypot(dy, dz); return ((p[:, 1] - y0) * dy + (p[:, 2] - z0) * dz) / k
bajo_barbilla = lambda p: nor_yz(p, -.505, .863, -.098, 1.4925)
f_mascara = lambda p: smin(ycara(p[:, 2]) - p[:, 1], bajo_barbilla(p), .012)
f_cristal = lambda p: smin(p[:, 1] - ycara(p[:, 2]) - .0045, nor_yz(p, .30, .954, .03, 1.572), .012)
def eje(a, b): d = b - a; L = np.linalg.norm(d); return a, d / L, L
def tramo(a, u, L, s0, s1, inc0=(0, 0, 0), inc1=(0, 0, 0), k=.006):
    """Entre s0 metros después de «a» y s1 antes del final; inc inclina cada corte (vector)."""
    i0, i1 = np.array(inc0, float), np.array(inc1, float)
    return lambda p: smin((p - a) @ u - s0 - (p - a - u * s0) @ i0, L - s1 - (p - a) @ u - (p - a - u * (L - s1)) @ i1, k)
def bola(c, r): c = np.array(c, float); return lambda p: r - np.linalg.norm(p - c, axis=1)

PIEZAS = []     # (nombre, malla, F, opciones, {hueso: peso})
def construye(cual):
    P, W, C, caras = detalle(cual); H = cual == 'cerca'; M = Malla(P, caras, C); niv = (0, .08, .3, .62, 1.) if H else (0, .2, 1.); sal = []
    def pieza(nombre, F, hu, usa, sale=.0012, canto=.0024, pared=.007, mat='porcelana', m=None, **k):
        q = (m or M).cascara(F, sale=sale, canto=canto, pared=pared, candidatos=usa, niveles=niv, **k); w = np.zeros((len(q['pos']), len(HU))); t = sum(hu.values())
        for b, x in hu.items(): w[:, IH[b]] = x / t
        q.update(nombre=nombre, peso=w, mat=mat); sal.append(q)
    grupo = lambda *b: peso(W, *b)
    # cara (con los párpados que se cierran: el atributo C)
    Mc = M
    if H:
        z = np.array([P[list(c)].mean(0) for c in caras]); f = np.nonzero((z[:, 2] > 1.47) & (z[:, 1] < .0))[0]; ca = [caras[i] for i in f]; ids = np.unique(np.concatenate([np.array(c) for c in ca])); r = np.full(len(P), -1); r[ids] = np.arange(len(ids)); ca = [tuple(int(r[v]) for v in c) for c in ca]
        S, c2 = catmull(len(ids), ca); Mc = Malla(S @ P[ids], c2, S @ C[ids]); Wc = S @ W[ids]
    else: Wc = W
    fuera = Mc.P[:, 1] < -.0; pieza('cara', f_mascara, {'head': 1}, (peso(Wc, 'head', 'neck03') > .35) & (np.abs(Mc.P[:, 0]) < .095) & fuera, sale=0, canto=.0021, mat='cara', m=Mc)
    u, cs = esfera(64 if H else 28); Mk = Malla(CC + u * r_craneo(u)[:, None], cs, np.zeros((len(u), 6)))
    pieza('craneo', f_cristal, {'head': 1}, None, sale=.0, canto=.0026, pared=.004, mat='cristal', m=Mk)
    # nuca y base del cerebro: goma negra bajo el cristal, tapada por un plato
    Mn = Malla(CC + u * (r_craneo(u) - .0065)[:, None], cs, np.zeros((len(u), 6)))
    pieza('nuca', lambda p: smin(nor_yz(p, -.30, -.954, .03, 1.578), p[:, 1] + .085, .01), {'head': 1}, None, sale=0, canto=.002, pared=0, mat='goma', m=Mn)
    # tronco
    hom = {s: cab(f'upperarm01.{s}') for s in 'LR'}; t = grupo('spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'root', 'neck01', *lados('clavicle', 'shoulder01', 'pelvis', 'upperleg01', 'upperarm01')) > .55; t &= np.abs(P[:, 0]) < .25
    axila = lambda p, r: np.minimum(*[np.linalg.norm((p - hom[s] - np.array([(.012 if s == 'L' else -.012), 0, -.004])) * [1, .92, .92], axis=1) for s in 'LR']) - r
    escote = lambda p, r: np.linalg.norm((p - [0, -.030, 1.452]) * [.82, .95, 1.1], axis=1) - r
    lado = lambda p: -.012 - p[:, 1] + .05 * (p[:, 2] - 1.28)
    corazon = np.array([0, frente(1.262), 1.262]); hc = lambda p, r: np.linalg.norm((p - corazon) * [1, .3, 1], axis=1) - r
    pieza('pecho', lambda p: smins(.016, axila(p, .083), escote(p, .071), lado(p) - .003, p[:, 2] - 1.150 - .30 * np.abs(p[:, 0]), hc(p, .0275)), {'spine02': 1}, t & (P[:, 1] < .06), sale=.0035, canto=.003, pared=.009)
    pieza('espalda', lambda p: smins(.016, axila(p, .083), escote(p, .071), -lado(p) - .003, p[:, 2] - 1.135 - .2 * np.abs(p[:, 0]), np.abs(p[:, 0]) - .011), {'spine02': 1}, t & (P[:, 1] > -.09), sale=.0035, canto=.003, pared=.009)
    for i, (z0, z1, b) in enumerate(((1.098, 1.142, {'spine03': 1, 'spine02': 1}), (1.050, 1.092, {'spine03': 1}), (1.002, 1.044, {'spine04': 1}))):
        pieza(f'cintura{i}', lambda p, z0=z0, z1=z1: smins(.006, p[:, 2] - z0 - .30 * np.abs(p[:, 0]) * (p[:, 1] < 0) - .05 * np.abs(p[:, 0]), z1 + .30 * np.abs(p[:, 0]) * (p[:, 1] < 0) + .05 * np.abs(p[:, 0]) - p[:, 2], np.abs(p[:, 0]) * .8 + np.abs(p[:, 1]) * .6 - .052), b, t, sale=.0, canto=.0024, pared=.007)
    cad = {s: cab(f'upperleg01.{s}') for s in 'LR'}
    ingle = lambda p: np.minimum(*[(p - cad[s] - [0, 0, -.004]) @ (np.array([(-.70 if s == 'L' else .70), 0, .714])) for s in 'LR']) + .012
    pieza('cadera', lambda p: smins(.014, ingle(p), .990 + .10 * np.abs(p[:, 0]) - p[:, 2]), {'root': 1}, (grupo('spine03', 'spine04', 'spine05', 'root', *lados('pelvis', 'upperleg01')) > .6), sale=.002, canto=.003, pared=.009)
    for s in 'LR':
        sg = 1 if s == 'L' else -1; codo = np.cross(cab(f'lowerarm01.{s}') - hom[s], cab(f'wrist.{s}') - cab(f'lowerarm01.{s}')); codo /= np.linalg.norm(codo); br = grupo(*[f'{b}.{s}' for b in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist')]) > .45
        h = hom[s]; cu = grupo(*[f'{b}.{s}' for b in ('clavicle', 'shoulder01', 'upperarm01', 'upperarm02')], 'spine01', 'spine02') > .5
        c = h + np.array([sg * .040, -.004, .030]); pieza(f'hombro.{s}', lambda p, c=c, h=h: smins(.01, bola(c, .066)(p), (p[:, 0] - h[0]) * sg + .030), {f'shoulder01.{s}': .45, f'upperarm01.{s}': .55}, cu & (P[:, 0] * sg > .05), sale=.0075, canto=.003, pared=.009)
        A, u_, L_ = eje(h, cab(f'lowerarm01.{s}')); pieza(f'brazo.{s}', tramo(A, u_, L_, .078, .030, (0, 0, 0), (0, .25, .1)), {f'upperarm01.{s}': 1, f'upperarm02.{s}': 1}, br, sale=.0018)
        A, u_, L_ = eje(cab(f'lowerarm01.{s}'), cab(f'wrist.{s}')); ta = tramo(A, u_, L_, .034, .020, (0, -.25, .1)); pieza(f'antebrazo.{s}', lambda p, ta=ta, A=A, codo=codo: smin(ta(p), np.abs((p - A) @ codo + .004) - .0009, .003), {f'lowerarm01.{s}': 1, f'lowerarm02.{s}': 1}, br, sale=.0018)
        # mano: dorso de porcelana, palma negra; una pieza por falange
        w = cab(f'wrist.{s}'); nu = np.mean([cab(f'finger{f}-1.{s}') for f in range(2, 6)], 0); ma, um, Lm = eje(w, nu); anc = cab(f'finger2-1.{s}') - cab(f'finger5-1.{s}'); dor = np.cross(um, anc) * sg; dor /= np.linalg.norm(dor); dor = dor if dor[2] > 0 else -dor
        mano = grupo(f'wrist.{s}', *[f'metacarpal{i}.{s}' for i in range(1, 5)], f'finger1-1.{s}', *[f'finger{i}-1.{s}' for i in range(2, 6)]) > .5; cm = (w + nu) / 2
        pieza(f'dorso.{s}', lambda p, ma=ma, um=um, Lm=Lm, cm=cm, dor=dor: smins(.005, (p - ma) @ um - .010, Lm - .010 - (p - ma) @ um, (p - cm) @ dor + .001), {f'wrist.{s}': 1}, mano, sale=.0012, canto=.0017, pared=.004)
        for f in range(1, 6):
            for q in range(1, 4):
                b = f'finger{f}-{q}.{s}'; A, u_, L_ = eje(cab(b), col(b)); fd = grupo(*[f'finger{f}-{k}.{s}' for k in range(1, 4)]) > .45
                d0, d1 = (.0085, .0022) if q == 1 and f > 1 else (.0022, .0022 if q < 3 else -.05); usa = fd & (np.abs((P - A) @ u_ - L_ / 2) < L_ / 2 + .014)
                pieza(f'dedo{f}{q}.{s}', tramo(A, u_, L_, d0, d1, k=.0015), {b: 1}, usa, sale=.0004, canto=.0011, pared=.0028)
        pi = grupo(*[f'{b}.{s}' for b in ('upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'pelvis')]) > .5
        A, u_, L_ = eje(cad[s], cab(f'lowerleg01.{s}')); pieza(f'muslo.{s}', lambda p, A=A, u_=u_, L_=L_, c=cad[s], sg=sg: smins(.005, -((p - c) @ np.array([-.62 * sg, 0, .785])) - .030, L_ - .052 - (p - A) @ u_ - .25 * (p[:, 1] - A[1]), np.abs(p[:, 1] - A[1] - .012 - (p[:, 2] - A[2]) * .02) - .0009), {f'upperleg01.{s}': 1, f'upperleg02.{s}': 1}, pi, sale=.002)
        r = cab(f'lowerleg01.{s}'); pieza(f'rodilla.{s}', lambda p, r=r: smin(bola(r + [0, -.045, .002], .048)(p), -.012 - (p[:, 1] - r[1]), .008), {f'upperleg02.{s}': .5, f'lowerleg01.{s}': .5}, pi, sale=.004)
        A, u_, L_ = eje(r, cab(f'foot.{s}')); pieza(f'gemelo.{s}', lambda p, A=A, u_=u_, L_=L_: smins(.005, (p - A) @ u_ - .050 + .25 * (p[:, 1] - A[1]), L_ - .038 - (p - A) @ u_, np.abs(p[:, 1] - A[1] - .010 + (p[:, 2] - A[2]) * .03) - .0009), {f'lowerleg01.{s}': 1, f'lowerleg02.{s}': 1}, pi, sale=.002)
        c = cab(f'foot.{s}'); pieza(f'pie.{s}', lambda p, c=c: c[2] + .004 - p[:, 2] + .35 * (p[:, 1] - c[1]) * (p[:, 1] > c[1]) - .15 * (p[:, 1] - c[1]) * (p[:, 1] < c[1]), {f'foot.{s}': 1}, pi, sale=.003)
    # por dentro: goma negra con su piel de verdad (solo lo que se puede ver entre piezas)
    tapa = np.zeros(len(P), bool)
    from scipy.spatial import cKDTree
    lisas = [q for q in sal if q['mat'] in ('porcelana', 'cara', 'metal') and True]; ks = np.concatenate([q['base'][q['borde'] > .005] for q in lisas]); d, _ = cKDTree(ks).query(P); tapa = d < .0045
    cara = (f_mascara(P) > -.004) & (grupo('head', 'neck03') > .35); craneo = (P[:, 2] > 1.565) | ((grupo('head') > .5) & (P[:, 2] > 1.50) & (P[:, 1] > -.09) & (np.abs(P[:, 0]) > .055))
    cuello = (grupo('neck01', 'neck02', 'neck03', 'head') > .35) & (P[:, 2] > 1.447) & (np.hypot(P[:, 0], P[:, 1] + .035) < .078); quita = tapa | cara | craneo | cuello; craneo = craneo | cuello; fs = [c for c in caras if not all(quita[v] for v in c) and not any(craneo[v] for v in c)]; ids = np.unique(np.concatenate([np.array(c) for c in fs])); r = np.full(len(P), -1); r[ids] = np.arange(len(ids))
    hund = np.where(grupo(*[f'finger{f}-{k}.{s}' for f in range(1, 6) for k in range(1, 4) for s in 'LR']) > .5, .0010, .0052); hund = np.where(grupo(*[f'{b}.{s}' for s in 'LR' for b in ('wrist', 'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4')]) > .5, .0016, hund)
    pos = P - M.N * hund[:, None]; tr = np.array([(r[c[0]], r[c[i]], r[c[i + 1]]) for c in fs for i in range(1, len(c) - 1)])
    # coordenada a lo largo del miembro (fuelle)
    fu = np.zeros(len(P)); mejor = np.zeros(len(P))
    for b in HU:
        A, u_, L_ = eje(cab(b), col(b)); w = W[:, IH[b]]; m = w > mejor; fu[m] = ((P - A) @ u_)[m]; mejor = np.maximum(mejor, w)
    sal.append(dict(nombre='interior', mat='goma', pos=pos[ids], nor=M.N[ids], tri=tr, borde=fu[ids], atr=C[ids] * 0, base=P[ids], peso=W[ids]))
    # torneados: orejas, corazón, ejes de codo y rodilla
    def gira(nombre, perfil, centro, e, hu, mat, n=64 if H else 24):
        p, no, tri = torno(perfil, n, e, centro); w = np.zeros((len(p), len(HU)))
        for b, x in hu.items(): w[:, IH[b]] = x
        sal.append(dict(nombre=nombre, mat=mat, pos=p, nor=no, tri=tri, borde=np.full(len(p), .02), atr=np.zeros((len(p), 6)), base=p, peso=w))
    # cuello: anillos de metal sobre un fuelle de goma, y cuatro cables
    NZ = [1.452, (cab('neck01')[2] + cab('neck02')[2]) / 2, (cab('neck02')[2] + cab('neck03')[2]) / 2, (cab('neck03')[2] + cab('head')[2]) / 2, 1.576]; NBH = ['spine02', 'neck01', 'neck02', 'neck03', 'head']
    def pc(z):
        z = np.atleast_1d(z); w = np.zeros((len(z), len(HU)))
        for i, b in enumerate(NBH): w[:, IH[b]] = np.interp(z, NZ, np.eye(5)[i])
        return w
    nb, nt = np.array([0, -.031, 1.436]), np.array([0, -.043, 1.558]); en = nt - nb; Ln = np.linalg.norm(en); en /= Ln; rr = lambda q: .0415 + .0085 * (1 - q / Ln) ** 3 + .002 * np.clip(q / Ln, 0, 1) ** 4
    def suelta(nombre, mat, p, no, tri, w, bo): sal.append(dict(nombre=nombre, mat=mat, pos=p, nor=no, tri=tri, borde=bo, atr=np.zeros((len(p), 6)), base=p, peso=w))
    for i in range(8):
        q = .005 + i * .0145; r = rr(q + .005); p, no, tri = torno([(r - .006, 0), (r - .0014, 0), (r - .0014, 0), (r - .0004, .0004), (r, .0014), (r + .0003, .005), (r, .0086), (r - .0004, .0096), (r - .0014, .0100), (r - .0014, .0100), (r - .006, .0100)], 72 if H else 28, en, nb + en * q)
        suelta(f'cuello{i}', 'metal', p, no, tri, np.repeat(pc((nb + en * (q + .005))[2]), len(p), 0), np.full(len(p), .02))
    q = np.linspace(-.012, Ln + .012, 60 if H else 22); p, no, tri = torno(np.stack([rr(np.clip(q, 0, Ln)) - .0055, q], 1), 48 if H else 20, en, nb); suelta('cuello_fuelle', 'goma', p, no, tri, pc(p[:, 2]), (p - nb) @ en * 1.0)
    p, no, tri = torno([(.045, -.004), (.060, -.004), (.060, -.004), (.0615, -.0025), (.0615, .0015), (.0600, .0032), (.0560, .0040), (.0480, .0040), (.0480, .0040), (.045, -.002)], 80 if H else 32, [0, -.12, 1], [0, -.031, 1.4395]); suelta('collarin', 'metal', p, no, tri, np.repeat(pc(1.44), len(p), 0), np.full(len(p), .02))
    def cable(nombre, pts, r, mat='goma', nl=26 if H else 10, nr=14 if H else 7):
        from scipy.interpolate import CubicSpline
        pts = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; c = CubicSpline(t, pts); u_ = np.linspace(0, t[-1], nl); x = c(u_); d = c(u_, 1); d /= np.linalg.norm(d, axis=1, keepdims=True); a_ = np.cross(d, [1, 0, 0]); a_ /= np.linalg.norm(a_, axis=1, keepdims=True); b_ = np.cross(d, a_)
        an = np.arange(nr) / nr * 2 * np.pi; no = (np.cos(an)[None, :, None] * a_[:, None] + np.sin(an)[None, :, None] * b_[:, None]).reshape(-1, 3); p = np.repeat(x, nr, 0) + no * r
        tri = [t_ for i in range(nl - 1) for j in range(nr) for k in [(j + 1) % nr] for t_ in ((i * nr + j, i * nr + k, (i + 1) * nr + k), (i * nr + j, (i + 1) * nr + k, (i + 1) * nr + j))]; tri = np.array(tri); m = (np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]]) * no[tri[:, 0]]).sum(1)
        if m.mean() < 0: tri = tri[:, ::-1]
        suelta(nombre, mat, p, no, tri, pc(p[:, 2]), np.repeat(u_, nr) * 1.7)
    for sg in (1, -1):
        cable(f'cable_a{sg}', [(sg * .044, -.060, 1.566), (sg * .0475, -.066, 1.530), (sg * .044, -.075, 1.490), (sg * .030, -.0855, 1.452), (sg * .024, -.084, 1.425)], .0036)
        cable(f'cable_b{sg}', [(sg * .034, .006, 1.572), (sg * .0385, .012, 1.535), (sg * .042, .0125, 1.495), (sg * .050, .017, 1.455), (sg * .056, .022, 1.425)], .0052)
    for s in 'LR':     # ejes de codo y rodilla
        a_, b_, c_ = hom[s], cab(f'lowerarm01.{s}'), cab(f'wrist.{s}'); e = np.cross(b_ - a_, c_ - b_); e /= np.linalg.norm(e)
        for g in (1, -1): gira(f'codo{g}.{s}', [(.0, .0385), (.0048, .0385), (.0048, .0385), (.0056, .0370), (.0110, .0370), (.0110, .0370), (.0126, .0354), (.0130, .0335), (.0130, .0)], b_, e * g, {f'lowerarm01.{s}': 1}, 'metal', 40 if H else 18)
        for g in (1, -1): gira(f'eje_rodilla{g}.{s}', [(.0, .0530), (.0060, .0530), (.0060, .0530), (.0070, .0510), (.0150, .0510), (.0150, .0510), (.0172, .0488), (.0178, .0462), (.0178, .0)], cab(f'lowerleg01.{s}') + [0, .012, 0], [g, 0, 0], {f'lowerleg01.{s}': 1}, 'metal', 40 if H else 18)
    for s in 'LR':
        sg = 1 if s == 'L' else -1; c = np.array([sg * .0735, -.0560, 1.5925]); e = np.array([sg, .03, .05])
        gira(f'oreja.{s}', [(.0215, -.012), (.0215, .0052), (.0212, .0066), (.0203, .0078), (.0190, .0082), (.0190, .0082), (.0150, .0082), (.0150, .0082), (.0146, .0078), (.0144, .0070), (.0144, .0070), (.0144, .0030)], c, e, {'head': 1}, 'porcelana')
        gira(f'oreja_metal.{s}', [(.0144, .0032), (.0120, .0032), (.0120, .0032), (.0116, .0046), (.0100, .0052), (.0060, .0052), (.0060, .0052), (.0056, .0040), (.0, .0040)], c, e, {'head': 1}, 'metal')
        gira(f'oreja_luz.{s}', [(.0144, .0045), (.0137, .0052), (.0126, .0052), (.0119, .0045)], c, e, {'head': 1}, 'luz')
    gira('corazon_metal', [(.0300, -.010), (.0300, .0010), (.0292, .0026), (.0272, .0032), (.0258, .0026), (.0248, .0008), (.0248, .0008), (.0240, -.010)], corazon + [0, .0010, 0], [0, -1, .10], {'spine02': 1}, 'metal')
    gira('corazon', [(.0246, -.003), (.022, .0008), (.017, .0040), (.010, .0062), (.004, .0070), (.0, .0071)], corazon + [0, .0010, 0], [0, -1, .10], {'spine02': 1}, 'corazon')
    gira('plato', [(.050, -.004), (.050, .0), (.050, .0), (.042, .001), (.042, .001), (.042, .004), (.042, .004), (.022, .006), (.022, .006), (.018, .014), (.010, .017), (.0, .018)], [0, -.034, 1.579], [0, .30, .954], {'head': 1}, 'metal')
    for s in 'LR':
        c, r = OJO[s]; u, cs = esfera(24 if H else 10); tri = np.array([(q[0], q[i], q[i + 1]) for q in cs for i in range(1, len(q) - 1)]); w = np.zeros((len(u), len(HU))); w[:, IH['head']] = 1
        sal.append(dict(nombre=f'ojo.{s}', mat='ojo', pos=c + u * r * .985, nor=u, tri=tri, borde=np.full(len(u), 0.), atr=np.zeros((len(u), 6)), base=c + u * r, peso=w))
    return sal


if __name__ == '__main__':
    import time; cual = sys.argv[1] if len(sys.argv) > 1 else 'medio'; t = time.time(); S = construye(cual); os.makedirs('/tmp/boda', exist_ok=True)
    datos = {'nombres': np.array([q['nombre'] for q in S]), 'mats': np.array([q['mat'] for q in S])}
    for i, q in enumerate(S):
        for k in ('pos', 'nor', 'tri', 'borde', 'atr', 'base'): datos[f'{i}_{k}'] = q[k]
        o = np.argsort(-q['peso'], axis=1)[:, :4]; w = np.take_along_axis(q['peso'], o, 1); datos[f'{i}_si'] = o; datos[f'{i}_sw'] = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    datos['huesos'] = np.array(json.dumps([dict(n=b, p=IH[BB[b]['parent']] if BB[b]['parent'] else -1, h=cab(b).tolist(), t=col(b).tolist()) for b in HU])); datos['ojos'] = np.array(json.dumps({s: [o[0].tolist(), float(o[1])] for s, o in OJO.items()}))
    np.savez('/tmp/boda/robot_' + cual + '.npz', **datos)
    mm = {}
    for q in S: a = mm.setdefault(q['mat'], [0, 0, 0]); a[0] += 1; a[1] += len(q['pos']); a[2] += len(q['tri'])
    print(cual, f'{time.time() - t:.1f} s', {k: tuple(v) for k, v in mm.items()}, 'triángulos', sum(v[2] for v in mm.values()))
