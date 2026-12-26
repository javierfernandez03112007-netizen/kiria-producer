"""«Asiento trasero» · LUCÍA, la chica del asiento de atrás: personaje propio, con hechuras de anime de terror (cabeza y vestido modelados con funciones de distancia,
cara dibujada a tinta en lucia/cara.py, manos de MakeHuman CC0 alargadas y pelo mojado simulado mechón a mechón). Se sienta de verdad en la plaza: el cinturón, el asiento y las luces son los del coche.
  Lucia(D).pose(k=…, cab=…)   → coloca todo en la escena abierta (D = atras.Detras())
Uso: /opt/bpy/bin/python blender/lucia.py prueba escala muestras nombre [clave=valor …] | espejo … (ver al final)"""
import json, math, os, shutil, sys, time
import numpy as np
import bpy
from mathutils import Matrix, Vector
from skimage.measure import marching_cubes
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); sys.path.insert(0, AQUI)
import escena as E
import atras as T
import manos as M
X0, u_, ss = T.X0, T.u_, T.ss; rot = M.rot; I3 = np.eye(3); LU = os.path.join(P0, 'out', 'lucia'); A3 = lambda *v: np.array(v, float)


# ---------------------------------------------------------------- distancias
def elip(P, c, r):
    q = P - np.asarray(c); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / np.square(r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def cono(P, a, b, ra, rb):                                  # cápsula que cambia de grosor
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def une(ds, k): d = np.stack(ds); m = d.min(0); return m - k * np.log(np.exp(-(d - m) / k).sum(0))
def resta(d, q, k): h = np.clip(.5 - .5 * (d + q) / k, 0, 1); return d * (1 - h) - q * h + k * h * (1 - h)
def malla(f, lo, hi, paso):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); n = np.ceil((hi - lo) / paso).astype(int) + 1; G = [lo[i] + np.arange(n[i]) * paso for i in range(3)]; P = np.stack(np.meshgrid(*G, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(q) for q in np.array_split(P, max(1, len(P) // 400000))]).reshape(n).astype(np.float32)
    V, F, _, _ = marching_cubes(d, 0., spacing=(paso,) * 3, gradient_direction='ascent'); return V + lo, F


# ---------------------------------------------------------------- la cabeza (ejes propios: x a su izquierda, −y delante, z arriba; el cuello gira en ATLAS)
ATLAS = A3(0, .020, -.062)
def d_cabeza(P, grito=0.):
    zc = -.0835 - .0285 * grito; Q = P * A3(1, 1, 1); ax = np.abs(P[:, 0]); S = np.stack([ax, P[:, 1], P[:, 2]], 1)
    d = une([elip(Q, (0, .018, .042), (.0795, .0955, .0885)), elip(Q, (0, -.020, -.010), (.0665, .0655, .0700)), cono(Q, (0, -.030, -.048), (0, -.0615, zc), .0445, .0125), elip(S, (.037, -.046, -.030), (.026, .028, .024))], .012)
    d = une([d, cono(Q, (0, -.0830, .002), (0, -.0955, -.0305), .0028, .0044)], .0050)                                       # nariz pequeña
    d = resta(d, elip(S, (.0350, -.1035, -.003), (.0270, .0170, .0225)), .012)                                              # cuencas
    d = une([d, elip(S, (.0340, -.0665, -.003), (.0225, .0185, .0200))], .002)                                             # el ojo abultado, dentro
    if grito > .01: d = resta(d, elip(Q, (0, -.092, -.080), (.0160 * grito + .002, .022, .0250 * grito + .002)), .006)       # la boca abierta es un hueco de verdad
    return d
def d_craneo(P): return une([elip(P, (0, .018, .042), (.0795, .0955, .0885)), elip(P, (0, -.020, -.010), (.0665, .0655, .0700)), cono(P, (0, -.030, -.048), (0, -.0615, -.086), .0445, .0125)], .012)        # para que el pelo no la atraviese


# ---------------------------------------------------------------- el vestido: mismo cuerpo sobre el que se tensa el cinturón, con mangas anchas y pliegues
HOM = {1: A3(X0 - .132, 1.022, .985), -1: A3(X0 + .132, 1.022, .985)}        # hombros: derecho (el del cinturón) = 1, izquierdo = −1
def d_cuerpo(P, resp=0.):
    d = T.cuerpo(P, resp); x, y, z = P[:, 0] - X0, P[:, 1], P[:, 2]
    falda = une([cono(P, (X0 + s * .078, .80, .582), (X0 + s * .098, .39, .598), .074, .058) for s in (-1, 1)] + [cono(P, (X0, .78, .562), (X0, .39, .545), .066, .050)], .012); return une([d, falda], .016)
def _pl(v, n=5.): return (np.exp(n * (np.sin(v) - 1)) - .30)       # pliegue de tela: lomo fino y valle ancho
def pliegues(P):
    x, y, z = P[:, 0] - X0, P[:, 1], P[:, 2]
    reg = ss(.84, .68, y); an = np.arctan2(x, .90 - y); a = reg * (.0100 * _pl(an * 24 + 1.8 * np.sin(an * 6 + 1) + 1.6 * np.sin(y * 13)) + .0050 * _pl(an * 55 + 2.5 * np.sin(y * 17 + an * 3) + 2, 3.)) * (.62 + .38 * np.sin(an * 11 + y * 9))          # regazo: arrugas que salen de la ingle
    ti = np.exp(-(((y - .66) + .20 * np.abs(x)) / .050) ** 2) * .0070 * _pl(x * 40 + y * 95, 3.)                                                                                                            # tela tirante de un muslo al otro
    tor = ss(.68, .78, z) * ss(1.07, 1.0, z); b = tor * (.0048 * _pl((x + .10 * np.sin(z * 8 + 1)) * 62 + z * 9) + .0022 * _pl(x * 130 + z * 45, 3.)); cin = np.exp(-((z - .705) / .040) ** 2) * .0040 * _pl(z * 150 + 7 * np.sin(x * 20), 3.)
    return a + b + cin + ti
def brazo(H, W, polo, L1=.268, L2=.245):
    d = W - H; D = np.linalg.norm(d); e = d / D; D = min(D, (L1 + L2) * .995); c = (L1 ** 2 + D ** 2 - L2 ** 2) / (2 * L1 * D); p = polo - H; p = u_(p - e * (p @ e)); return H + e * L1 * c + p * L1 * math.sqrt(max(0, 1 - c * c))
def d_manga(P, H, C, W):
    u = u_(W - C); a = u_(C - H); d = une([cono(P, H, C, .046, .041), cono(P, C, W - u * .010, .040, .049)], .014); t = np.clip((P - C) @ u / np.linalg.norm(W - C), -1, 1.2); t0 = np.clip((P - H) @ a / np.linalg.norm(C - H), 0, 1.2)
    q = P - C - ((P - C) @ u)[:, None] * u; e1 = u_(np.cross(u, A3(.3, .2, 1))); e2 = np.cross(u, e1); th = np.arctan2(q @ e2, q @ e1); d = d - .0062 * _pl(t * 27 + 2.6 * np.sin(th * 2) + 1.5 * np.sin(th), 3.5) * ss(-.25, .05, t) * ss(1.1, .55, t) - .0050 * _pl(th * 7 + t * 5 + 1.4 * np.sin(t * 9), 3.) * ss(.35, .95, t) - .0058 * _pl(t0 * 24 + 2.4 * np.sin(th * 2 + 1), 3.5) * ss(1.1, .8, t0) * ss(-.05, .25, t0)
    hueco = np.maximum(cono(P, W - u * .055, W + u * .06, .034, .046), -(P - (W - u * .055)) @ u); corte = (P - (W + u * .012)) @ u; return np.maximum(np.maximum(d, corte), -hueco)                       # manga hueca, cortada en la muñeca


# ---------------------------------------------------------------- la mano: la de MakeHuman, estirada (dedos largos y finos)
class Mano:
    """lado +1 = derecha. Ejes de la mano: lar (de la muñeca a los dedos), lat (hacia el índice), pal (hacia la palma)."""
    def __init__(s, lado, largo=1.16, ancho=.74, grueso=.72, talla=.80, dedos=1.34):
        B = M.Brazo(); s.B = B; s.lado = lado; Q = np.stack([B.lar, B.lat, B.pal]); esc = A3(largo, ancho, grueso) * talla; f0 = lambda X: ((X - B.wr) @ Q.T) * esc; kn = f0(np.mean([B.cab[f'finger{i}-1'] for i in (2, 3, 4, 5)], 0)[None])[0, 0] * .97
        def f(X): Y = np.atleast_2d(f0(X)).copy(); Y[:, 0] = np.where(Y[:, 0] > kn, kn + (Y[:, 0] - kn) * dedos, Y[:, 0]); return Y if np.ndim(X) > 1 else Y[0]
        B.P = f(B.P); B.cab = {n: f(v) for n, v in B.cab.items()}; B.cola = {n: f(v) for n, v in B.cola.items()}; B.wr = np.zeros(3); s.sel = B.P[:, 0] > -.050; F = B.F[s.sel[B.F].all(1)]; us = np.unique(F); re = -np.ones(len(B.P), int); re[us] = np.arange(len(us)); s.us, s.F = us, re[F]; B.lar, B.lat, B.pal = I3
        if np.linalg.det(np.stack([I3[0], I3[1], I3[2]])) * np.linalg.det(Q) < 0: s.F = s.F[:, ::-1]
        s.una = B.una[us]; s.esp = lado * (1 if np.linalg.det(Q) > 0 else -1)
    def cerrar(s, dedos, pulgar=(0, 0, 0, 0), abre=0.):       # dedos: [(nudillo, falange 2, falange 3) × índice…meñique] en grados
        B = s.B; B.R = {}
        for i, g in zip((2, 3, 4, 5), dedos):
            B.girar(f'finger{i}-1', I3[2], (3.5 - i) * -abre)
            for j, a in enumerate(g): B.girar(f'finger{i}-{j + 1}', I3[1], -a)
        eje = u_(np.cross(B.dir_('finger1-2'), A3(.35, .2, .9)))
        for j, a in enumerate(pulgar[:3]): B.girar(f'finger1-{j + 1}', eje, a)
        s.V = B.piel(s.us); return s
    def yema(s, i): G, Tt = s.B.fk(); n = f'finger{i}-3'; return Tt[n] + G[n] @ ((s.B.cola[n] - s.B.cab[n]) * .80)
    def mundo(s, W, lar, pal):                              # coloca la muñeca en W, con los dedos hacia lar y la palma hacia pal
        lar = u_(np.asarray(lar, float)); pal = np.asarray(pal, float); pal = u_(pal - lar * (pal @ lar)); lat = np.cross(pal, lar) * s.lado; R = np.stack([lar, lat, pal], 1); return lambda X: W + X @ R.T


# ---------------------------------------------------------------- el pelo mojado
def linea_pelo(P): x, y, z = P.T; return np.interp(np.degrees(np.arctan2(y - .01, np.abs(x))), [-90, -60, -35, -10, 20, 60, 90], [.080, .076, .056, .018, -.030, -.066, -.070])
def raices(n, sem=4):
    """Puntos del cuero cabelludo, repartidos, y hacia dónde sale el pelo (raya en medio)."""
    r = np.random.default_rng(sem); P = r.normal(size=(n * 14, 3)); P = u_(P) * .13 + A3(0, .005, .02)
    for _ in range(9): e = 1e-4; d = d_craneo(P); g = u_(np.stack([d_craneo(P + I3[k] * e) - d_craneo(P - I3[k] * e) for k in range(3)], 1)); P = P - g * d[:, None]
    ok = P[:, 2] > linea_pelo(P); P, g = P[ok], g[ok]
    keep = [0]                                              # reparto regular
    D = np.linalg.norm(P - P[0], axis=1)
    while len(keep) < min(n, len(P)): i = int(D.argmax()); keep.append(i); D = np.minimum(D, np.linalg.norm(P - P[i], axis=1))
    return P[keep], g[keep]


class Pelo:
    N, L = 25, .50; G = (I3, np.zeros(3)); tope = .0042
    def __init__(s, n=330, sem=4):
        s.R0, s.G0 = raices(n, sem); r = np.random.default_rng(sem + 1); n = len(s.R0); x, y, z = s.R0.T; lado = np.where(np.abs(x) < .006, r.choice([-1, 1], n), np.sign(x)); s.lado = lado; fr = ss(.015, -.055, y) * ss(.03, .08, z)            # los de delante caen sobre la cara
        d = np.stack([lado * (.95 - .30 * fr), -.10 - .85 * fr + .55 * ss(.0, .08, y), -.25 - .15 * fr + 0 * x], 1); d = d - s.G0 * (d * s.G0).sum(1, keepdims=True); s.d0 = u_(d); s.capa = .002 + .010 * r.random(n) ** 1.3; s.largo = s.L * r.uniform(.80, 1.06, n); s.r = r; s.n = n; s.X = None; s.fr = fr; s.suelto = r.random(n) < .05; s.abre, s.raya = 0., -.012
    def _root(s, R, C): a = s.R0 @ R.T + C; return a, u_((s.d0 * .92 + s.G0 * .40) @ R.T)
    def choque(s, X, R, C, brazos, resp):
        """Fuera de la cabeza, del cuerpo, de los brazos y del respaldo."""
        sh = X.shape; q = X.reshape(-1, 3); cp = np.repeat(s.capa, sh[1]) * np.tile(ss(0, .12, np.linspace(0, 1, sh[1])), sh[0]); e = 1e-4
        GR, Gt = s.G; loc = lambda p: (p - Gt) @ GR
        for f, h in ((lambda p: d_craneo((p - C) @ R), .0045), (lambda p: (lambda p_: une([d_cuerpo(p_, resp)] + [cono(p_, a, b, .047, .047) for H, B_, W_ in brazos for a, b in ((H, B_), (B_, W_))], .012))(loc(p)), .003), (T.respaldo, .003)):
            d = f(q) - h - cp; m = d < 0
            if m.any(): p = q[m]; g = np.stack([f(p + I3[k] * e) - f(p - I3[k] * e) for k in range(3)], 1); q[m] = p - u_(g) * d[m][:, None]
        if s.abre > 1e-4:                                   # la raya: el pelo de delante se aparta de la cara
            L = (q - C) @ R; x, y, z = L.T; sd = np.repeat(np.where(s.R0[:, 0] > s.raya, 1., -1.), sh[1]); w = s.abre * ss(.088, .052, z) * (1 - .45 * ss(-.05, -.17, z)) + cp * .5; m = (y < -.015) & (z > -.26) & ~np.repeat(s.suelto, sh[1]); d = (x - s.raya) * sd; k = m & (d < w); L[k, 0] = s.raya + sd[k] * w[k]; q[k] = L[k] @ R.T + C
        return q.reshape(sh)
    def paso(s, R, C, brazos, resp=0., dt=1 / 120, sub=1, freno=.945, viento=None):
        a, da = s._root(R, C); l = s.largo / (s.N - 1)
        if s.X is None:
            t = np.arange(s.N)[None, :, None] * l[:, None, None]; s.X = a[:, None] + da[:, None] * np.minimum(t, .05) + A3(0, 0, -1.) * np.maximum(t - .05, 0); s.V = s.X.copy()
        for _ in range(sub):
            v = (s.X - s.V) * freno; vm = np.linalg.norm(v, axis=2, keepdims=True); v = v * np.minimum(1, s.tope / np.maximum(vm, 1e-9)); s.V = s.X.copy(); s.X = s.X + v + A3(0, 0, -9.8) * dt * dt
            if viento is not None: s.X += viento * dt * dt
            for it in range(3):
                s.X[:, 0] = a; s.X[:, 1] = a + da * l[:, None]
                for j in range(1, s.N - 1): d = s.X[:, j + 1] - s.X[:, j]; L = np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; c = (L - l[:, None]) / L * d; w = .5 if j > 1 else 1.; s.X[:, j + 1] -= c * w; s.X[:, j] += c * (1 - w)
                if it != 1: s.X = s.choque(s.X, R, C, brazos, resp)
            s.X[:, 2:-1] = s.X[:, 2:-1] * .72 + (s.X[:, 1:-2] + s.X[:, 3:]) * .14
            for j in range(1, s.N - 1): d = s.X[:, j + 1] - s.X[:, j]; s.X[:, j + 1] = s.X[:, j] + d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9) * l[:, None]
        return s.X
    def mechones(s, X, R, C, hijos=5):
        """De cada guía, un mechón ancho acabado en punta y varios finos alrededor → cintas con lomo (brillan como en un dibujo)."""
        LX = (X - C) @ R; bien = ~((LX[..., 2] > .150).any(1) | (np.abs(np.diff(LX[:, 3:], axis=1)).max((1, 2)) > .045)); X = np.where(bien[:, None, None], X, X[int(np.argmax(bien))][None]); r = np.random.default_rng(77); n, N = X.shape[:2]; cen = C + (A3(0, .015, .02)) @ R.T; t = u_(np.gradient(X, axis=1)); GR, Gt = s.G; XL = (X - Gt) @ GR; eje = np.stack([np.full((n, N), X0), np.minimum(XL[..., 1] + .5, .97), XL[..., 2]], -1) @ GR.T + Gt; w = ss(cen[2] - .02, cen[2] - .16, X[..., 2])[..., None]; fuera = u_((X - cen) * (1 - w) + (X - eje) * w); fuera = u_(fuera - t * (fuera * t).sum(-1, keepdims=True)); lat = np.cross(t, fuera); u = np.linspace(0, 1, N); VV, FF, K = [], [], 0
        for h in range(hijos + 1):
            if h == 0: a0, a1, an, lg = np.zeros(n), np.zeros(n), r.uniform(.0052, .0098, n), np.ones(n)
            else: a0, a1, an, lg = r.normal(0, .0045, n), r.normal(0, .010, n), r.uniform(.0011, .0032, n) * (1.35 if h < 3 else .55), r.uniform(.72, 1.05, n)
            f1 = r.uniform(-.001, .0045, n) if h else np.zeros(n); fase = r.uniform(0, 6.28, n); amp = r.uniform(.0, .0035, n); s_ = u[None] * lg[:, None].clip(None, 1); k = s_ * (N - 1); i = np.minimum(k.astype(int), N - 2); fr = (k - i)[..., None]; g = lambda Z: np.take_along_axis(Z, i[..., None], 1) * (1 - fr) + np.take_along_axis(Z, i[..., None] + 1, 1) * fr
            Xh, th, fh, lh = g(X), g(t), g(fuera), g(lat); Xh = Xh + lh * ((a0[:, None] + (a1 - a0)[:, None] * u[None]) + amp[:, None] * np.sin(u[None] * 11 + fase[:, None]) * u[None])[..., None] + fh * (f1[:, None])[..., None]
            an_ = np.maximum(an[:, None] * np.minimum(1, .45 + u[None] * 5) * (1 - u[None] ** 2.6) ** .8, .00055 * (1 - ss(.93, 1., u[None])))[..., None]; V = np.stack([Xh - lh * an_, Xh + fh * an_ * .42, Xh + lh * an_, Xh - fh * an_ * .22], 2); VV.append(V.reshape(-1, 3)); base = (np.arange(n)[:, None, None] * N * 4 + np.arange(N - 1)[None, :, None] * 4 + np.arange(4)[None, None]); sg = (np.arange(4) + 1) % 4; F = np.stack([base, base - np.arange(4) + sg, base - np.arange(4) + sg + 4, base + 4], -1).reshape(-1, 4) + K; FF.append(F); K += n * N * 4
        return np.concatenate(VV), np.concatenate(FF)


# ---------------------------------------------------------------- materiales y objetos
def mat(nombre, col, ru, esp=.5, idv=0., tex=None, una=False):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = ru; b.inputs['Specular IOR Level'].default_value = esp
    if tex: i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(tex, check_existing=True); i.extension = 'EXTEND'; L.new(i.outputs[0], b.inputs['Base Color'])
    if una: a = N.new('ShaderNodeAttribute'); a.attribute_name = 'una'; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = (*col, 1); x.inputs[7].default_value = (.020, .016, .026, 1); L.new(a.outputs['Fac'], x.inputs[0]); L.new(x.outputs[2], b.inputs['Base Color'])
    o = N.new('ShaderNodeOutputAOV'); o.aov_name = 'quien'; o.inputs['Value'].default_value = idv; return m


def poner(nombre, V, F, m, atr=None, uv=None, liso=True, oscuro=None):
    me = bpy.data.meshes.new(nombre); F = np.asarray(F); k = F.shape[1]; me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); me.loops.add(len(F) * k); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * k, k, dtype=np.int32)); me.polygons.foreach_set('use_smooth', np.full(len(F), liso)); me.materials.append(m)
    if atr is not None: a = me.attributes.new('una', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(atr, np.float32))
    if uv is not None: l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, np.float32)[F.ravel()].ravel())
    if oscuro is not None: me.materials.append(oscuro[0]); me.polygons.foreach_set('material_index', oscuro[1].astype(np.int32))
    me.update(); me.validate(); o = bpy.data.objects.get(nombre)
    if o is None: o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    else: v = o.data; o.data = me; bpy.data.meshes.remove(v)
    return o


class Lucia:
    def __init__(s, n_pelo=330):
        s.m = dict(mira=mat('LuciaCaraMira', (.8, .8, .82), .50, .35, .25, os.path.join(LU, 'cara_mira.png')), grito=mat('LuciaCaraGrito', (.8, .8, .82), .50, .35, .25, os.path.join(LU, 'cara_grito.png')), piel=mat('LuciaPiel', (.74, .73, .78), .50, .35, .25, una=True), tela=mat('LuciaTela', (.46, .47, .50), .85, .15, .5), pelo=mat('LuciaPelo', (.0045, .005, .0085), .27, .55, .75)); s.cab = {}; s.pelo = Pelo(n_pelo); s.md, s.mi = Mano(1), Mano(-1); s.paso = .0042
    def cabeza(s, gesto):
        if gesto not in s.cab: V, F = malla(lambda P: d_cabeza(P, 1. if gesto == 'grito' else 0.), (-.092, -.125, -.150), (.092, .125, .140), .0022); c = V[F].mean(1); s.cab[gesto] = (V, F, np.stack([(V[:, 0] * 1000 + 90) / 180, (V[:, 2] * 1000 + 120) / 240], 1), c[:, 2] > linea_pelo(c) - .002)
        return s.cab[gesto]
    def huesos(s, k, inc=0., resp=0., mano='cinta', baja=0.):
        """Hombros, codos y muñecas para la correa en el punto k."""
        # mano derecha: lleva la lengüeta pellizcada entre el pulgar y los dedos
        if s.manual: return s._manos(s.manual)
        x, d, n = T.marco_lengua(k); P = T.spline(T.CAMINO, k); a = u_(A3(-.07, 0, 1.31) - P); w = ss(.35, 1., k); lar = u_(A3(-.80, -.28, -.42) * (1 - w) + A3(-.46, -.10, -.88) * w + d * .25); pal = u_(-a * .8 + A3(0, .45, -.15)); m = s.mi; m.cerrar([(24, 30, 18), (28, 34, 20), (33, 38, 22), (40, 42, 24)], (6, 12, 10), 5); yem = (m.yema(2) + m.yema(3) + m.yema(1)) / 3; f = m.mundo(np.zeros(3), lar, pal); W = P - d * .020 - f(yem[None])[0] + a * .006; s.fi = m.mundo(W, lar, pal)
        ex = np.linalg.norm(W - HOM[-1]); HI = HOM[-1] + (W - HOM[-1]) / ex * max(0, ex - .500); CI = brazo(HI, W, HI + A3(.36, -.22, -.62)); WD = A3(X0 - .078, .640, .692); s.md.cerrar([(16, 24, 14), (20, 28, 16), (25, 31, 18), (32, 34, 20)], (4, 8, 6), 6); s.fr = s.md.mundo(WD, (.34, -.92, -.16), A3(0, 0, -1.)); CD = brazo(HOM[1], WD, HOM[1] + A3(-.30, -.05, -.45)); return [(HOM[1], CD, WD - u_(WD - CD) * .012), (HI, CI, W - u_(W - CI) * .012)]
    manual = None
    def _manos(s, q):                                       # q = [(muñeca, hacia los dedos, hacia la palma, dedos, pulgar, codo hacia) derecha, … izquierda], en el espacio del coche
        out = []; GR, Gt = s.G; inv = lambda P: (np.asarray(P, float) - Gt) @ GR; di = lambda v: np.asarray(v, float) @ GR
        for m, l, (W, lar, pal, ded, pul, codo) in zip((s.md, s.mi), (1, -1), q): m.cerrar(ded, pul, 5); W, lar, pal = inv(W), di(lar), di(pal); f = m.mundo(W, lar, pal); C = brazo(HOM[l], W, HOM[l] + di(codo)); out.append((HOM[l], C, W - u_(W - C) * .012)); setattr(s, 'fr' if l > 0 else 'fi', f)
        return out
    def cuello(s, gc, cab_pos=None):
        """gc = (cabeceo hacia abajo, giro hacia el espejo, ladeo) en grados → rotación y centro de la cabeza."""
        R = rot((0, 0, 1), gc[1]) @ rot((1, 0, 0), gc[0]) @ rot((0, 1, 0), gc[2]); base = s.G[0] @ A3(X0, 1.022, 1.046) + s.G[1]; inc = gc[0] / 45; at = base + A3(0, -.030 - .040 * inc, .078 - .022 * inc) if cab_pos is None else np.asarray(cab_pos, float); return R, at - R @ ATLAS, base, at
    G = (I3, np.zeros(3))                                      # cuerpo entero inclinado (giro, traslación); la cabeza va aparte
    def pose(s, k=1., gc=(38., 6., 5.), gesto='mira', resp=0., pasos=0, hijos=5, cab_pos=None, abre=0.):
        br = s.huesos(k, resp=resp); R, C, base, at = s.cuello(gc, cab_pos); s.R, s.C = R, C; s.pelo.G = s.G; s.pelo.abre = abre
        V, F, uv, osc = s.cabeza(gesto); poner('LuciaCabeza', V @ R.T + C, F, s.m[gesto], uv=uv, oscuro=(s.m['pelo'], osc))
        if pasos or s.pelo.X is None: s.pelo.paso(R, C, br, resp, sub=pasos or 260)
        s.objetos(br, resp, base, at); V, F = s.pelo.mechones(s.pelo.X, R, C, hijos); poner('LuciaPelo', V, F, s.m['pelo']); s.br = br
    def objetos(s, br, resp, base, at):
        h = s.paso
        if not hasattr(s, 'cu'):                            # campo del cuerpo en una rejilla fija
            lo = A3(X0 - .42, .33, .46); n = np.ceil((A3(X0 + .42, 1.13, 1.10) - lo) / h).astype(int) + 1; ej = [lo[i] + np.arange(n[i]) * h for i in range(3)]; P = np.stack(np.meshgrid(*ej, indexing='ij'), -1).reshape(-1, 3); m = np.abs(P[:, 0] - X0) < .235; d = np.full(len(P), .08); d[m] = np.concatenate([d_cuerpo(q) + .0015 - pliegues(q) for q in np.array_split(P[m], 12)]); s.cu = (lo, n, d.reshape(n).astype(np.float32), P.reshape(*n, 3))
        lo, n, D0, PG = s.cu; D_ = D0.copy()
        for b in br:
            Q = np.stack(b); a0 = np.clip(((Q.min(0) - .075 - lo) / h).astype(int), 0, n - 2); a1 = np.clip(((Q.max(0) + .075 - lo) / h).astype(int) + 1, 1, n); sl = tuple(slice(*z) for z in zip(a0, a1)); P = PG[sl].reshape(-1, 3)
            if len(P): d = D_[sl].reshape(-1).astype(float); hom = une([d, cono(P, b[0], b[0] + (b[1] - b[0]) * .55, .045, .038)], .024); D_[sl] = np.minimum(np.minimum(d, hom), d_manga(P, *b)).reshape(D_[sl].shape)
        D_ = np.maximum(D_, PG[..., 1] - 1.12); V, F, _, _ = marching_cubes(D_, 0., spacing=(h,) * 3, gradient_direction='ascent'); V = V + lo; g = lambda X: X @ s.G[0].T + s.G[1]; poner('LuciaVestido', g(V), F, s.m['tela'])
        for n, m, f in (('LuciaManoD', s.md, s.fr), ('LuciaManoI', s.mi, s.fi)): V = g(f(m.V)); poner(n, V, m.F if m.lado * m.esp > 0 else m.F[:, ::-1], s.m['piel'], atr=m.una)
        q = np.linspace(0, 1, 14)[:, None]; b0 = base + s.G[0] @ A3(0, .008, -.035); cu = b0 + (at + s.R @ A3(0, .004, .030) - b0) * q; ra = .036 + .010 * (1 - q[:, 0]) ** 3; th = np.linspace(0, 2 * np.pi, 33)[:-1]; ej = u_(cu[-1] - cu[0]); e1 = u_(np.cross(ej, A3(0, 1, 0))); e2 = np.cross(ej, e1); V = (cu[:, None] + ra[:, None, None] * (np.cos(th)[None, :, None] * e1 + np.sin(th)[None, :, None] * e2)).reshape(-1, 3); i = np.arange(13)[:, None] * 32 + np.arange(32)[None]; j = np.arange(13)[:, None] * 32 + (np.arange(32)[None] + 1) % 32; poner('LuciaCuello', V, np.stack([i, j, j + 32, i + 32], -1).reshape(-1, 4), s.m['piel'])


def acercar_correa(D, cam, m=.075):
    """La correa pisa el pelo: el recorte se acerca a la cámara (misma silueta) en el tramo del pecho; junto a la mano se queda en su sitio."""
    o = bpy.data.objects['CintaA']; me = o.data; n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); at = np.empty(n * 3, np.float32); me.attributes['tela'].data.foreach_get('vector', at); L = at.reshape(-1, 3)[:, 1]; u = L / L.max(); c = np.array(cam, float); q = c - V; V += u_(q) * (m * (1 - ss(.55, .80, u)))[:, None]; me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.update()
    bpy.data.objects['CintaB'].hide_render = True                # la de la cintura queda bajo las mangas y el vestido


# ---------------------------------------------------------------- cálculo: ella sola (con todo lo demás como recorte), cada luz aparte y lo que hace falta para la tinta
def preparar(s):
    c = s.cycles; c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 2, 1, 1, 1, 6          # la tinta deja tres o cuatro tonos planos: con un rebote sobra
    vl = s.view_layers[0]; vl.use_pass_z = True; vl.use_pass_normal = True
    if 'quien' not in [a.name for a in vl.aovs]: a = vl.aovs.add(); a.name = 'quien'; a.type = 'VALUE'
    for ob in bpy.data.objects:
        if ob.type != 'MESH': continue
        if ob.name.startswith('Luz'): ob.visible_camera = False
        elif not ob.name.startswith('Lucia'): ob.is_holdout = True


def calcular(v, s, dir_, escala, spp, borde=None, extra=None, grupos=('pantalla', 'cuadro', 'fuera', 'piloto')):
    sal = E.salida
    def salida(s_, nombre, d_, g=None, rapido=False):
        sal(s_, nombre, d_, g, rapido); t = s_.compositing_node_group; N, L = t.nodes, t.links; rl = next(n for n in N if n.bl_idname == 'CompositorNodeRLayers'); f = next(n for n in N if n.bl_idname == 'CompositorNodeOutputFile')
        f.file_output_items.new('RGBA', 'albedo'); L.new(rl.outputs['Denoising Albedo'], f.inputs['albedo']); f.file_output_items.new('RGBA', 'normal'); L.new(rl.outputs['Denoising Normal'], f.inputs['normal']); f.file_output_items.new('FLOAT', 'm_prof'); L.new(rl.outputs['Depth'], f.inputs['m_prof']); f.file_output_items.new('FLOAT', 'm_quien'); L.new(rl.outputs['quien'], f.inputs['m_quien'])
    E.salida = salida
    try: return T.lote(v, s, dir_, escala, spp, borde=borde, extra=extra, grupos=list(grupos), rapido=True)
    finally: E.salida = sal


VF = dict(tipo='persp', loc=E.OJO, guin=140.5, cab=-13., fov=76, res=(1240, 1960), spp=16, ocultar=['SteeringWheel_', 'Mano', 'Manga'])        # tu mirada al final del giro
VD = dict(tipo='persp', loc=E.OJO, guin=99., cab=-13., fov=46, res=(1200, 1200), spp=24, ocultar=['SteeringWheel_', 'Mano', 'Manga'])               # el respaldo del copiloto, cuando casi te giras
def encima(Lu, dist=.36, g=136., c=-11., gc=(-2., 0., 16.), gesto='grito', abre=.040, pasos=420, inc=48., resp=0., agarra=1.):
    """Se ha echado hacia delante entre los asientos: la cabeza a «dist» metros de tus ojos."""
    o = np.array(E.OJO, float); d = np.array(E.direccion(g, c), float); at = o + d * dist; yaw = math.degrees(math.atan2(-d[0], d[1])); pit = -math.degrees(math.asin(-d[2])); gc_ = (gc[0] + pit, gc[1] + yaw, gc[2]); R = rot((0, 0, 1), gc_[1]) @ rot((1, 0, 0), gc_[0]) @ rot((0, 1, 0), gc_[2]); at = at + R @ ATLAS + R @ A3(0, .060, .02)
    GR = rot((0, 0, 1), yaw * .55) @ rot((1, 0, 0), inc); b = A3(X0, 1.022, 1.046); Lu.G = (GR, at - R @ A3(0, -.012, 0) + np.array([-d[0], -d[1], 0]) * -.085 + A3(0, 0, -.085) - GR @ b); hd = Lu.G[0] @ HOM[1] + Lu.G[1]
    Lu.manual = [(hd + A3(-.10, .10, -.42), (0, -.2, -1), (1, 0, 0), [(20, 25, 15)] * 4, (5, 8, 6), (-.3, .3, 0)), (hd + A3(.12, .10, -.42), (0, -.2, -1), (-1, 0, 0), [(20, 25, 15)] * 4, (5, 8, 6), (.3, .3, 0))]
    Lu.pose(.0, gc_, gesto, resp=resp, pasos=pasos, cab_pos=at, abre=abre)
    for n in ('LuciaManoD', 'LuciaManoI'): bpy.data.objects[n].hide_render = True          # solo la cara en la oscuridad: con una mano al lado daba menos miedo
FINAL = [dict(dist=.60, g=138.0, c=-11.5, gc=(24., -4., -9.), gesto='mira', abre=.017), dict(dist=.58, g=138.0, c=-11.7, gc=(21., -3., -11.), gesto='mira', abre=.020),          # tres golpes de luz, cada vez más cerca
         dict(dist=.42, g=137.0, c=-11.2, gc=(19., 0., 9.), gesto='mira', abre=.034), dict(dist=.40, g=136.8, c=-11.2, gc=(17., 0., 12.), gesto='mira', abre=.036),
         dict(dist=.300, g=135.8, c=-10.6, gc=(-1., 0., 15.), gesto='grito', abre=.040), dict(dist=.275, g=135.6, c=-10.6, gc=(-3., 0., 18.), gesto='grito', abre=.041), dict(dist=.258, g=135.6, c=-10.8, gc=(-4., 1., 21.), gesto='grito', abre=.042),
         dict(dist=.250, g=135.9, c=-10.5, gc=(-5., -1., 18.), gesto='grito', abre=.043), dict(dist=.242, g=135.5, c=-10.9, gc=(-3., 1., 23.), gesto='grito', abre=.042)]


CLIC_F, ESP0, ESP1 = 1471, 1318, 1512
def estado(f):
    """Lo que hace en el espejo en el fotograma f: (cabeceo, giro, ladeo), raya del pelo y respiración."""
    t = f / 30; r = math.sin(2 * math.pi * t / 3.3); g = np.array([37 + 1.4 * math.sin(.9 * t), 7 + 1.6 * math.sin(.6 * t + 1), 6 + 1.2 * math.sin(.7 * t)]); u = np.clip((f - CLIC_F - 4) / 9, 0, 1);         # el clic, cuatro fotogramas de nada… y levanta la cabeza
    e = 1 - (1 - u) ** 3 * math.cos(u * 5.2); g = g * (1 - e) + np.array([6.5, 18., 15. + 8. * ss(1487, 1506, f)]) * e
    if u >= 1: g = g + np.random.default_rng(f).normal(0, .55, 3)
    return tuple(g), .003 + .031 * float(np.clip(e, 0, 1.05)), r
def simular(Lu, L):
    """El pelo a lo largo de todo el plano del espejo, de seguido; guarda un estado cada dos fotogramas."""
    out = {}
    def paso(f, n):
        g, ab, r = estado(f); br = Lu.huesos(L['cinta'][min(f, len(L['cinta']) - 1)], resp=r); R, C, _, _ = Lu.cuello(g); Lu.pelo.abre = ab; Lu.pelo.paso(R, C, br, r, sub=n)
    paso(ESP0, 420)
    for f in range(ESP0, ESP1 + 1):
        paso(f, 4)
        if f % 2 == 0: out[str(f)] = Lu.pelo.X.astype(np.float32)
    np.savez(os.path.join(LU, 'pelo.npz'), **out)
def d_pie(P):
    """De pie, con el camisón mojado hasta media pierna y descalza (para el primer segundo, en mitad de la carretera)."""
    x, y, z = P[:, 0] - X0, P[:, 1] - 1.0, P[:, 2]; t = np.clip((1.02 - z) / 1.02, 0, 1); an = np.arctan2(y, x); rx = np.interp(t, [0, .12, .30, .48, 1], [.120, .135, .112, .150, .188]) + .010 * np.sin(an * 5 + z * 7) * t + .006 * np.sin(an * 11 + 2) * t; ry = np.interp(t, [0, .12, .30, .48, 1], [.055, .095, .085, .110, .150]) + .008 * np.sin(an * 7 + 1) * t; q = np.hypot(x / rx, y / ry); d = (q - 1) * np.minimum(rx, ry); d = np.maximum(d, z - 1.035); d = np.maximum(d, (.02 + .012 * np.sin(an * 9)) - z); return d * .8
def pierna(P): return np.stack([cono(P, (X0 + s * .062, .995, .10), (X0 + s * .058, 1.0, -.36), .050, .030) for s in (-1, 1)] + [cono(P, (X0 + s * .058, 1.0, -.385), (X0 + s * .070, .875, -.405), .030, .020) for s in (-1, 1)]).min(0)
RELAMPAGO = dict(a=(0., (35., 4., -5.), .003), b=(0., (7., 18., 15.), .037), c=(None, (17., 15., 9.), .015), d=(0., (12., -44., -9.), 0.))         # sentada y con la cabeza baja · mirándote · (c) lo mismo mientras tira del cinturón · (d) vuelta hacia su ventanilla


if __name__ == '__main__':
    a = sys.argv[1:]; t0 = time.time(); ya = lambda *p: os.path.exists(os.path.join(P0, 'out', *p, 'cam.json'))
    if (a[0] == 'retrato' and ya('lucia', 'retrato')) or (a[0] == 'sombra' and ya('vistas', 'dentro_l')): sys.exit('ya estaba')
    if a[0] == 'cara':                                      # cara i|todas escala muestras: los estados del final
        D = T.Detras(); D.A.hundir(1.); T.ocultar(VF); D.cinta(1.); preparar(D.s); esc, spp = float(a[2]), int(a[3])
        for i in (range(len(FINAL)) if a[1] == 'todas' else [int(x) for x in a[1].split(',')]):
            Lu = Lucia(); encima(Lu, **FINAL[i]); preparar(D.s); t = calcular(VF, D.s, os.path.join(LU, f'f{i}'), esc, spp, extra=dict(FINAL[i])); print(f'CARA {i} {t:.1f} s · total {time.time() - t0:.1f}', flush=True)
    if a[0] == 'sim':
        Lu = Lucia(); simular(Lu, json.load(open(os.path.join(P0, 'out', 'linea.json')))); print(f'SIM {time.time() - t0:.1f} s', flush=True)
    if a[0] == 'espejo':                                    # espejo escala muestras [f0 f1]: los estados que falten (varios procesos a la vez: cada uno coge el suyo)
        L = json.load(open(os.path.join(P0, 'out', 'linea.json'))); D = T.Detras(); D.A.hundir(1.); V = dict(E.VISTAS['dentro']); T.ocultar(V); Lu = Lucia(); Z = np.load(os.path.join(LU, 'pelo.npz')); fs = sorted(int(k) for k in Z.files); f0, f1 = (int(a[3]), int(a[4])) if len(a) > 4 else (0, 9999); fs = [f for f in fs if f0 <= f <= f1] if len(a) < 6 else [int(x) for x in a[5].split(',')]; pa = int(os.environ.get('PASO', 2)); fs = [f for q in (8, 4, 2) for f in fs if q >= pa and f % q == 0 and (q == 8 or f % (q * 2))]
        for f in fs:
            d = os.path.join(LU, os.environ.get('DIR', 'espejo'), f'{f:05d}'); os.makedirs(os.path.dirname(d), exist_ok=True)
            if os.path.exists(os.path.join(d, 'cam.json')): continue
            try: os.close(os.open(d + '.mio', os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
            t1 = time.time(); g, ab, r = estado(f); k = L['cinta'][min(f, len(L['cinta']) - 1)]; Lu.pelo.X = Z[str(f)].astype(float); D.cinta(k); Lu.pose(k, g, 'mira', resp=round(r, 1), pasos=0, abre=ab); preparar(D.s); acercar_correa(D, V['loc']); t = calcular(V, D.s, d, float(a[1]), int(a[2]), borde=(.10, 1., .04, 1.), extra=dict(f=f, k=k)); print(f'ESPEJO {f} {t:.1f} s ({time.time() - t1:.1f})', flush=True)
    if a[0] == 'rayo':                                      # rayo escala muestras: los tres dibujos de los relámpagos en el espejo
        L = json.load(open(os.path.join(P0, 'out', 'linea.json'))); D = T.Detras(); D.A.hundir(1.); V = dict(E.VISTAS['dentro']); T.ocultar(V)
        for n, (k, g, ab) in RELAMPAGO.items():
            if (len(a) > 3 and n not in a[3]) or ya('lucia', 'r_' + n): continue
            k = L['cinta'][round(L['rayos'][1] * 30) + 3] if k is None else k; Lu = Lucia(); D.cinta(k)
            if n != 'c': WD = A3(X0 - .075, .640, .690); Lu.manual = [(WD, (.34, -.90, -.16), (0, 0, -1.), [(14, 22, 14), (18, 26, 16), (22, 30, 18), (30, 34, 20)], (4, 8, 6), (-.25, -.05, -.4)), (A3(X0 + .085, .655, .692), (-.34, -.90, -.16), (0, 0, -1.), [(16, 24, 14), (20, 28, 16), (25, 31, 18), (32, 34, 20)], (4, 8, 6), (.25, -.05, -.4))]
            Lu.pose(k, g, 'mira', pasos=420, abre=ab); preparar(D.s); acercar_correa(D, V['loc']); t = calcular(V, D.s, os.path.join(LU, 'r_' + n), float(a[1]), int(a[2]), borde=(.10, 1., .04, 1.), extra=dict(k=k)); print(f'RAYO {n} {t:.1f} s · total {time.time() - t0:.1f}', flush=True)
    if a[0] == 'sombra':                                    # sombra escala muestras: el asiento hundido con la sombra y el rebote de ella (ella no sale)
        D = T.Detras(); D.A.hundir(1.); V = dict(E.VISTAS['dentro']); T.ocultar(V, ['Cinta']); D.cinta(.6); Lu = Lucia(); Lu.pose(.6, pasos=300, abre=.003)
        for ob in bpy.data.objects:
            if ob.name.startswith('Lucia'): ob.visible_camera = False
        t = T.lote(V, D.s, os.path.join(P0, 'out', 'vistas', 'dentro_l'), float(a[1]), int(a[2]), borde=json.load(open(os.path.join(P0, 'out', 'vistas', 'dentro_h', 'cam.json')))['borde']); print(f'SOMBRA {t:.1f} s', flush=True)
    if a[0] == 'dedos':                                     # dedos escala muestras: la mano que asoma por detrás del respaldo del copiloto, cinco dibujos
        D = T.Detras(); T.ocultar(VD); D.cinta(1.); Lu = Lucia(60); Lu.G = (I3, np.zeros(3)); esc, spp = float(a[1]), int(a[2])
        for i, q in enumerate([(0, 0, 0, 0), (-16, 0, 6, 8), (6, -16, 0, 6), (8, 6, -16, 0), (10, 10, 8, -14)][:int(a[3]) if len(a) > 3 else 5]):
            if ya('lucia', f'd{i}'): continue
            dd = [(6 + q[0], 13, 9), (7 + q[1], 15, 10), (9 + q[2], 17, 11), (13 + q[3], 20, 13)]; W = A3(-.272, .168, 1.004); Lu.manual = [(W, (-.10, -.985, .10), (-1., .10, .0), dd, (2, 6, 4), (0, .5, -.6)), (A3(X0 + .1, .9, .6), (0, -1, 0), (0, 0, -1), dd, (0, 0, 0), (0, 0, -1))]; br = Lu._manos(Lu.manual); C = W + A3(-.045, .235, -.085); b = (C + A3(-.16, .26, .02), C, W - u_(W - C) * .055); V_, F_ = malla(lambda P: d_manga(P, *b), np.minimum(np.minimum(*b[:2]), b[2]) - .07, np.maximum(np.maximum(*b[:2]), b[2]) + .07, .0036); poner('LuciaVestido', V_, F_, Lu.m['tela']); m = Lu.md; poner('LuciaManoD', Lu.fr(m.V), m.F if m.lado * m.esp > 0 else m.F[:, ::-1], Lu.m['piel'], atr=m.una); preparar(D.s); t = calcular(VD, D.s, os.path.join(LU, f'd{i}'), esc, spp); print(f'DEDOS {i} {t:.1f} s', flush=True)
    if a[0] == 'pie':                                       # pie escala muestras: de pie en la carretera, con los faros de frente (dos dibujos: cabeza baja · mirándote)
        D = T.Detras(); D.cinta(1.); esc, spp = float(a[1]), int(a[2]); E.VISTAS
        for ob in bpy.data.objects:
            if ob.type in ('MESH', 'LIGHT'): ob.hide_render = True
        for i, (g, ab) in enumerate([((30., 0., -7.), .006), ((9., 0., 11.), .030)]):
            Lu = Lucia(); T_ = T.respaldo; T.respaldo = lambda P: np.full(len(P), 9.); dc = globals()['d_cuerpo']; globals()['d_cuerpo'] = lambda P, resp=0.: d_pie(P)
            Lu.manual = [(A3(X0 - .185, .985, .475), (-.06, -.10, -1), (1, .25, 0), [(10, 14, 8), (12, 17, 10), (14, 20, 12), (18, 22, 14)], (4, 8, 6), (-.5, .3, -.5)), (A3(X0 + .185, .985, .475), (.06, -.10, -1), (-1, .25, 0), [(10, 14, 8), (12, 17, 10), (14, 20, 12), (18, 22, 14)], (4, 8, 6), (.5, .3, -.5))]
            Lu.pose(0., g, 'mira', pasos=420, abre=ab); V_, F_ = malla(lambda P: np.minimum(d_pie(P), np.min([d_manga(P, *b) for b in Lu.br], 0)), (X0 - .33, .74, -.02), (X0 + .33, 1.22, 1.06), .0050); poner('LuciaVestido', V_, F_, Lu.m['tela']); V_, F_ = malla(pierna, (X0 - .14, .82, -.44), (X0 + .14, 1.07, .14), .0045); poner('LuciaPiernas', V_, F_, Lu.m['piel']); T.respaldo = T_; globals()['d_cuerpo'] = dc
            for ob in bpy.data.objects:
                if ob.name.startswith('Lucia'): ob.hide_render = False; ob.is_holdout = False
            if 'Faros' not in bpy.data.objects:
                for k, x in enumerate((-.55, .55)): l = bpy.data.lights.new(f'Faros{k}', 'AREA'); l.energy = 260.; l.size = .5; o = bpy.data.objects.new('Faros' if k == 0 else 'Faros1', l); bpy.context.scene.collection.objects.link(o); o.location = (X0 + x * 1.4, -5., .30); o.rotation_euler = (Vector((X0, 1., .5)) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.lightgroup = 'fuera'
            V = dict(tipo='persp', loc=Vector((X0 + .10, -5.6, .80)), a=Vector((X0, 1., .42)), fov=17.5, res=(760, 1300), spp=24); preparar(D.s); t = calcular(V, D.s, os.path.join(LU, f'p{i}'), esc, spp, grupos=('fuera',)); print(f'PIE {i} {t:.1f} s', flush=True)
    if a[0] == 'retrato':                                   # retrato escala muestras: su cara de frente, sin coche delante (para los reflejos en los cristales)
        D = T.Detras(); Lu = Lucia(); Lu.manual = [(A3(X0 - .075, .640, .690), (.34, -.90, -.16), (0, 0, -1.), [(14, 22, 14)] * 4, (4, 8, 6), (-.25, -.05, -.4)), (A3(X0 + .085, .655, .692), (-.34, -.90, -.16), (0, 0, -1.), [(16, 24, 14)] * 4, (4, 8, 6), (.25, -.05, -.4))]; Lu.pose(0., (21., 0., 7.), 'mira', pasos=420, abre=.036); C = Lu.C; V = dict(tipo='persp', loc=Vector(C + A3(.02, -.85, .05)), a=Vector(C + A3(0, 0, -.055)), fov=30, res=(1000, 1300), spp=24); preparar(D.s)
        for ob in bpy.data.objects:
            if ob.type == 'MESH' and not ob.name.startswith('Lucia'): ob.is_holdout = False; ob.visible_camera = False
        t = calcular(V, D.s, os.path.join(LU, 'retrato'), float(a[1]), int(a[2])); print(f'RETRATO {t:.1f} s', flush=True)
    if a[0] == 'fantasma':                                  # fantasma escala muestras [0,1]: vista de reojo y sin mirarte: 0 = sentada detrás, abrochada, con la cabeza caída · 1 = tras el asiento de al lado, mirando la carretera
        for i in [int(x) for x in (a[3] if len(a) > 3 else '0,1').split(',')]:
            if ya('lucia', f'g{i}'): continue
            V = VF if i == 0 else dict(VF, guin=112., cab=-10., fov=60, res=(1100, 1500)); D = T.Detras(); D.A.hundir(1.); T.ocultar(V); D.cinta(1.); Lu = Lucia(); regazo = [(A3(X0 - .075, .640, .690), (.34, -.90, -.16), (0, 0, -1.), [(14, 22, 14), (18, 26, 16), (22, 30, 18), (30, 34, 20)], (4, 8, 6), (-.25, -.05, -.4)), (A3(X0 + .085, .655, .692), (-.34, -.90, -.16), (0, 0, -1.), [(16, 24, 14), (20, 28, 16), (25, 31, 18), (32, 34, 20)], (4, 8, 6), (.25, -.05, -.4))]
            if i == 0: Lu.manual = regazo; Lu.pose(1., (36., -10., -13.), 'mira', pasos=420, abre=0.)
            else:
                at = A3(-.600, .575, 1.060); GR = rot((0, 1, 0), -8.) @ rot((1, 0, 0), 40.); Lu.G = (GR, at - A3(.01, -.045, .080) - GR @ A3(X0, 1.022, 1.046)); hd = Lu.G[0] @ HOM[1] + Lu.G[1]; hi = Lu.G[0] @ HOM[-1] + Lu.G[1]
                Lu.manual = [(hd + A3(-.04, .02, -.46), (0, -.2, -1), (1, 0, 0), [(20, 25, 15)] * 4, (5, 8, 6), (-.3, .3, 0)), (hi + A3(.05, .02, -.46), (0, -.2, -1), (-1, 0, 0), [(20, 25, 15)] * 4, (5, 8, 6), (.3, .3, 0))]; Lu.pose(.0, (13., 4., -11.), 'mira', pasos=420, cab_pos=at, abre=.004)
            preparar(D.s); acercar_correa(D, V['loc']); t = calcular(V, D.s, os.path.join(LU, f'g{i}'), float(a[1]), int(a[2]), extra=dict(fantasma=i)); print(f'FANTASMA {i} {t:.1f} s · total {time.time() - t0:.1f}', flush=True)
    if a[0] in ('reflejo', 'luneta'):                       # capítulo 2 · reflejo: de pie detrás de ti, vista en el cristal de la puerta · luneta: sentada detrás con la cabeza caída, vista por la ventanilla mojada justo al cerrar de un portazo.  reflejo|luneta escala muestras [gc=a,b,c] [n=nombre] [mov=cerrar t=.76]
        kv = dict(x.split('=') for x in a[3:]); n = kv.get('n', a[0]); D = T.Detras(); D.A.hundir(1.); D.cinta(1.); Lu = Lucia(); gc = tuple(float(x) for x in kv['gc'].split(',')) if 'gc' in kv else (40., -9., -9.) if a[0] == 'reflejo' else (32., -10., -9.)
        if a[0] == 'reflejo':
            Lu = Lucia(int(kv.get('pelo', 170))); pie = d_pie; torso = lambda P: une([pie(P)] + [cono(P, (X0, 1.012, 1.028), HOM[s_] + A3(0, 0, -.004), .040, .047) for s_ in (-1, 1)], .020); T.respaldo = lambda P: np.full(len(P), 9.); globals()['d_cuerpo'] = lambda P, resp=0.: torso(P); q = [(10, 14, 8), (12, 17, 10), (14, 20, 12), (18, 22, 14)]
            Lu.manual = [(A3(X0 - .185, .985, .475), (-.06, -.10, -1), (1, .25, 0), q, (4, 8, 6), (-.5, .3, -.5)), (A3(X0 + .185, .985, .475), (.06, -.10, -1), (-1, .25, 0), q, (4, 8, 6), (.5, .3, -.5))]
            Lu.pose(0., gc, "mira", pasos=420, abre=float(kv.get("abre", .007))); V_, F_ = malla(lambda P: une([torso(P)] + [d_manga(P, *b) for b in Lu.br], .012), (X0 - .33, .74, .30), (X0 + .33, 1.22, 1.20), .0042); poner('LuciaVestido', V_, F_, Lu.m['tela'])
            for g, loc, w, tam, h in (('piloto', (X0 - .38, .292, .635), 9., .05, (X0, .95, .92)), ('piloto', (X0 - 1.83, .18, .35), 26., .10, (X0, .95, .90)), ('fuera', (X0 + .5, -.10, 1.9), 9., 1.0, (X0, .98, .95))): l = bpy.data.lights.new('LuzRef', 'AREA'); l.energy = w; l.size = tam; o = bpy.data.objects.new('LuzRef', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(h) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.lightgroup = g
            for ob in bpy.data.objects:
                if ob.type == 'LIGHT' and not ob.name.startswith('LuzRef'): ob.hide_render = True
                if ob.type == 'MESH' and not ob.name.startswith('Lucia'): ob.hide_render = True
            V = dict(tipo='persp', loc=Vector((X0 + .34, .05, 1.01)), a=Vector(Lu.C + A3(.0, 0, -.075)), fov=42, res=(1000, 1300), spp=24)
        else:
            sys.path.insert(0, P0); import camino2 as K2; q = K2.mov(kv.get('mov', 'cerrar'), [float(kv.get('t', .76))]); Lu.manual = [(A3(X0 - .075, .640, .690), (.34, -.90, -.16), (0, 0, -1.), [(14, 22, 14), (18, 26, 16), (22, 30, 18), (30, 34, 20)], (4, 8, 6), (-.25, -.05, -.4)), (A3(X0 + .085, .655, .692), (-.34, -.90, -.16), (0, 0, -1.), [(16, 24, 14), (20, 28, 16), (25, 31, 18), (32, 34, 20)], (4, 8, 6), (.25, -.05, -.4))]
            Lu.pose(1., gc, 'mira', pasos=420, abre=0.); V = dict(tipo='persp', loc=Vector(q['ojo'][0]), a=Vector(Lu.C + A3(.0, .0, -.10)), fov=float(kv.get('fov', 26)), res=(900, 1000), spp=24)
        preparar(D.s); print('cabeza', np.round(Lu.C, 3), flush=True)
        for ob in bpy.data.objects:
            if ob.type == 'MESH' and not ob.name.startswith('Lucia'): ob.is_holdout = False; ob.visible_camera = False
        t = calcular(V, D.s, os.path.join(LU, n), float(a[1]), int(a[2])); print(f'{n.upper()} {t:.1f} s · total {time.time() - t0:.1f}', flush=True)
    if a[0] == 'prueba':                                    # prueba escala muestras nombre k=… gc=a,b,c gesto=…
        kv = dict(x.split('=') for x in a[4:]); D = T.Detras(); D.A.hundir(1.); V = dict(E.VISTAS['dentro']); T.ocultar(V); print(f'coche {time.time() - t0:.1f} s', flush=True); k = float(kv.get('k', 1)); D.cinta(k); Lu = Lucia(); Lu.pose(k, tuple(float(x) for x in kv.get('gc', '38,6,5').split(',')), kv.get('gesto', 'mira'), pasos=int(kv.get('pasos', 420)), abre=float(kv.get('abre', 0))); print(f'lucia {time.time() - t0:.1f} s', flush=True); preparar(D.s); acercar_correa(D, V['loc']); t = calcular(V, D.s, os.path.join(LU, a[3]), float(a[1]), int(a[2]), borde=(.10, 1., .0, 1.)); print(f'PRUEBA {t:.1f} s · total {time.time() - t0:.1f}', flush=True)
