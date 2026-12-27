"""La mesa de interrogatorio: lámpara, sombras gigantes de dos personas que hablan, reloj digital y bocadillos de papel que entierran la hoja de normas."""
from dentro import *; from mathutils.geometry import delaunay_2d_cdt
SEG = dict(zip('0123456789 ', ('abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg', '')))
LIN = dict(a=((-.5, 1), (.5, 1)), b=((.5, 1), (.5, 0)), c=((.5, 0), (.5, -1)), d=((-.5, -1), (.5, -1)), e=((-.5, 0), (-.5, -1)), f=((-.5, 1), (-.5, 0)), g=((-.5, 0), (.5, 0)))


def led(txt, w=600, h=232, brillo=1.):
    """«12:34» en cifras de siete segmentos rojas."""
    X, Y = np.meshgrid((np.arange(w) + .5) / h * 2.9 - w / h * 1.45, 1.45 - (np.arange(h) + .5) / h * 2.9); X = X - .10 * Y; A = np.zeros((h, w)); xs = (-2.72, -1.22, 1.22, 2.72); T = txt.replace(':', '')
    for c, x0 in zip(T, xs):
        for k, ((ax, ay), (bx, by)) in LIN.items():
            a, b = np.array([x0 + ax, ay]) , np.array([x0 + bx, by]); q = b - a; L = np.linalg.norm(q); u = q / L; s = (X - a[0]) * u[0] + (Y - a[1]) * u[1]; p = np.abs(-(X - a[0]) * u[1] + (Y - a[1]) * u[0]); m = np.minimum(s, L - s); d = np.maximum(p - .125, p + .075 - np.minimum(m, .2)); A = np.maximum(A, np.clip(.5 - d * h / 2.9, 0, 1) * (1. if k in SEG[c] else .006))
    for y in (.42, -.42): A = np.maximum(A, np.clip(.5 - (np.maximum(np.abs(X), np.abs(Y - y)) - .13) * h / 2.9, 0, 1) * (1. if ":" in txt else .01))
    return A[..., None] * np.array([1., .045, .020]) * brillo


def reloj(c, giro=0.):
    g = vacio('reloj', c); g.rotation_euler[2] = math.radians(giro); ne = liso('plastico_negro', (.014, .014, .016), .30, grano=.06, esc=90, Coat_Weight=.35); caja('reloj_c', (0, 0, .50), (2.16, .52, .98), ne, .09, g, seg=5); caja('marco_r', (0, -.268, .50), (1.98, .03, .80), liso('marco_r', (.004, .003, .003), .10, Coat_Weight=1.), .03, g)
    im = imagen('led', np.zeros((232, 600, 3))); m = Nodos('led'); e = m('ShaderNodeEmission', {0: m('ShaderNodeTexImage', {0: m('ShaderNodeTexCoord').outputs['UV']}, image=im).outputs[0], 1: 9.}); e.name = 'E'; ma = m.fin(e); ma.cycles.emission_sampling = 'NONE'; w, h = .93, .72
    objeto('led', [(-w, -.286, .5 - h / 2), (w, -.286, .5 - h / 2), (w, -.286, .5 + h / 2), (-w, -.286, .5 + h / 2)], [(0, 1, 2, 3)], ma, False, g, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); [torno('boton', [(1e-3, .10), (.10, .10), (.125, .08), (.13, 0)], liso('boton%d' % i, k, .3, Coat_Weight=.5), 32, g, c=(x, 0, .98)) for i, (x, k) in enumerate(((-.62, (.45, .03, .02)), (.62, (.28, .28, .27))))]
    for x in (-.8, .8): caja('pie_r', (x, 0, .012), (.3, .4, .04), ne, .01, g)
    l = area('led_l', (0, -.42, .50), (0, -2.2, -.02), .7, 0, (1., .06, .03), 1.6, g); return dict(g=g, mat=ma, luz=l, txt=None)


def pon_reloj(R, txt, k=1.):
    if R['txt'] != txt: R['txt'] = txt; imagen('led', np.clip(led(txt), 0, 1) ** (1 / 2.2))
    fuerza(R['mat'], 2.6 * k); R['luz'].data.energy = 6.5 * k


def lampara_mesa(c):
    g = vacio('lampara_m', c); ve = liso('esmalte', (.030, .075, .062), .22, Coat_Weight=.8, grano=.03, esc=20); P = [(.20, .95), (.22, .70), (.42, .52), (1.02, .16), (1.34, .0)]; torno('pantalla_l', P + [(r - .03, z - .012) for r, z in P[::-1]], ve, 72, g, 60); torno('tapa_l', [(1e-3, 1.12), (.12, 1.10), (.20, .95)], ve, 40, g); tubo('cable_l', [(0, 0, 1.1), (0, 0, 16)], .035, liso('mango_negro', (.012, .012, .013), .32, grano=.05), g)
    b = bombillas('bombilla', [(0, 0, .20)], .20, [(1., .80, .52)], 13, g); l = area('lampara_luz', (0, 0, .02), (0, 0, -5), 1.5, 330, (1., .80, .55), padre=g, abre=112); h = cono('haz_l', halo('haz_l', (1., .80, .55), .011, 9., 1.2, 1.9), 1.15, 5.6, 7.2, g); return dict(g=g, luz=l)


CARA = [(.10, 1.25), (.55, 1.05), (.79, .66), (.79, .46), (1.02, .16), (1.04, .07), (.87, .0), (.94, -.13), (.76, -.20), (.90, -.29), (.80, -.42), (.86, -.60), (.62, -.80), (.30, -.84), (.20, -1.22), (.62, -1.66), (.95, -2.3), (1.1, -4.4), (-2.3, -4.4), (-2.05, -2.3), (-1.45, -1.66), (-.52, -1.28), (-.66, -.62), (-1.0, .10), (-.76, .86)]
def perfil(boca, tipo, n=220):
    P = np.array(CARA); a = math.radians(-13 * boca); c = np.array([.05, -.18])
    for i in (9, 10, 11, 12): q = P[i] - c; P[i] = c + [q[0] * math.cos(a) - q[1] * math.sin(a), q[0] * math.sin(a) + q[1] * math.cos(a)]
    if tipo == 1:                                                   # moño y flequillo
        P[0] = (.12, 1.32); P[24] = (-.70, .98); P[23] = (-.98, .25); P[22] = (-.70, -.45); P = np.insert(P, 24, [(-1.22, .30), (-1.52, .62), (-1.38, 1.02), (-1.02, 1.02)], 0)
    P = np.r_[P, P[:1]]; t = np.linspace(0, 1, len(P)); s = np.linspace(0, 1, n, endpoint=False) ; i = np.clip((s * (len(P) - 1)).astype(int), 0, len(P) - 2); f = (s * (len(P) - 1) - i)[:, None]; m = len(P) - 1
    g = lambda k: P[(i + k) % m]; A, B, C, E = g(-1), g(0), g(1), g(2); return B + .5 * f * (C - A + f * (2 * A - 5 * B + 4 * C - E + f * (3 * (B - C) + E - A)))


def sombras(pared):
    """Dos personas de perfil proyectadas en la pared: solo se ve su sombra."""
    R = []; ne = liso('silueta', (0, 0, 0), 1.); col = D.collections.new('sombra_pared'); col.objects.link(pared); blo = D.collections.new('sombra_tapa')
    for k in (0, 1):
        g = vacio('persona%d' % k); P = perfil(0, k); o = objeto('persona_%d' % k, np.c_[P[:, 0], 0 * P[:, 0], P[:, 1]], [tuple(range(len(P)))], ne, False, g); blo.objects.link(o)
        for z in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission'): setattr(o, z, False)
        R.append((g, o))
    l = foco('proyector', (0, -19, -1.6), (0, 7, 2.6), 9000, (1., .74, .46), 58, .11, .6); l.light_linking.receiver_collection = col; l.light_linking.blocker_collection = blo; return dict(P=R, luz=l)


BOCA = [(35.0, 0), (35.6, 0), (35.75, 1), (35.85, .2), (35.98, 1), (36.12, .3), (36.3, .9), (36.45, .1), (36.62, .8), (36.8, .2), (36.95, 1.), (37.15, .3), (37.3, 1), (37.5, .2), (37.7, .9), (37.9, .3), (38.1, 1.), (38.3, .2)]
def pon_sombras(S_, t):
    ab = sm(t, 36.95, 37.7); b0 = pista(t, BOCA); b1 = .5 + .5 * math.sin(t * 13.); hab = sm(t, 36.4, 36.7)
    for k, (g, o) in enumerate(S_['P']):
        s = -1 if k == 0 else 1; b = b0 if k == 0 else b1 * hab; P = perfil(b, k); pinta_vertices(o, np.c_[P[:, 0], 0 * P[:, 0], P[:, 1]]); e = (.56 if k == 0 else .53) * (1 + .20 * ab); g.scale = (-s * e, 1, e); g.location = (s * (1.24 - .10 * ab + .03 * math.sin(t * 1.7 + k)), -12.2, -.06 + .04 * ab + .03 * math.sin(t * 2.1 + 2 * k) + .02 * b); g.rotation_euler[1] = math.radians(-s * (3 + 8 * ab + 2 * math.sin(t * 1.9 + k)))


# ---------- bocadillos de papel ----------
def contorno_boc(w, h, s, r=.13):
    P = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        P += [(cx + r * math.cos(math.radians(a0 + 15 * i)), cy + r * math.sin(math.radians(a0 + 15 * i))) for i in range(7)]
        if a0 == 180 and s < 0: P += [(-w / 2 + r + .04, -h / 2), (-w / 2 + .05, -h / 2 - .20), (-w / 2 + r + .22, -h / 2)]
        if a0 == 180 and s > 0: P += [(w / 2 - r - .22, -h / 2), (w / 2 - .05, -h / 2 - .20), (w / 2 - r - .04, -h / 2)]
    return np.array(P)


def boc_im(k, w, h, s):
    r = np.random.default_rng(40 + k); W, H = 220, int(220 * (h + .24) / w); X, Y = np.meshgrid((np.arange(W) + .5) / W * w - w / 2, h / 2 + .02 - (np.arange(H) + .5) / H * (h + .24)); A = np.ones((H, W, 3)) * (np.array([.80, .77, .69]) if s < 0 else np.array([.92, .60, .24])); A *= 1 + .02 * r.standard_normal((H, W, 1)); n = 2 + k % 2; tinta = np.array([.16, .16, .17]) if s < 0 else np.array([.20, .09, .03])
    for i in range(n):
        y = h / 2 - h * (i + .75) / (n + .5); a = -w / 2 + .15; b = w / 2 - .15 - (r.uniform(.05, .45) if i == n - 1 else r.uniform(0, .10)); d = np.hypot(X - np.clip(X, a, b), Y - y) - .032; q = np.clip(.5 - d * W / w, 0, 1)[..., None] * .82; A = A * (1 - q) + tinta * q
    return imagen('boc%d' % k, np.clip(A, 0, 1) ** (1 / 2.2))


GR = .05; GX0, GY0 = -5.2, -8.0                                        # mapa de alturas de la mesa
def bocadillos(evita, orden, z0):
    """orden = [(segundo en que toca, x, y o None, giro, lado)] → lista de papeles con su forma final apoyada en los de abajo."""
    H = np.zeros((int(7.2 / GR), int(10.4 / GR))) + .012; yy, xx = np.mgrid[0:H.shape[0], 0:H.shape[1]] * GR; xx += GX0; yy += GY0; rng = np.random.default_rng(11); R = []; mol = {}
    for k in range(8):
        s = -1 if k % 2 == 0 else 1; w, h = (1.24, .66) if k < 4 else (1.05, .74); C = contorno_boc(w, h, s); g = [(x, y) for x in np.arange(-w / 2 + .1, w / 2 - .05, .11) for y in np.arange(-h / 2 + .09, h / 2 - .05, .11)]
        V, _, F, *_ = delaunay_2d_cdt([Vector(p) for p in list(C) + g], [(i, (i + 1) % len(C)) for i in range(len(C))], [tuple(range(len(C)))], 1, 1e-5); V = np.array([tuple(v) for v in V]); im = boc_im(k, w, h, s); m = Nodos('boc%d' % k); c = m('ShaderNodeTexImage', image=im).outputs[0]
        b = m('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .7}); ma = m.fin(m('ShaderNodeMixShader', {0: .22, 1: b.outputs[0], 2: m('ShaderNodeBsdfTranslucent', {0: c}).outputs[0]})); mol[k] = (V, [tuple(f) for f in F], ma, np.c_[V[:, 0] / w + .5, 1 - (h / 2 + .02 - V[:, 1]) / (h + .24)], w, h)
    for i, (t, x, y, a, s) in enumerate(orden):
        k = int(rng.integers(4)) * 2 + (0 if s < 0 else 1); V, F, ma, uv, w, h = mol[k]; c_, s_ = math.cos(a), math.sin(a)
        for _ in range(200):
            W = np.c_[V[:, 0] * c_ - V[:, 1] * s_ + x, V[:, 0] * s_ + V[:, 1] * c_ + y]
            if not any((W[:, 0] > e[0]).any() and (W[:, 0] < e[1]).any() and (W[:, 1] > e[2]).any() and (W[:, 1] < e[3]).any() and W[:, 0].max() > e[0] and W[:, 0].min() < e[1] and W[:, 1].max() > e[2] and W[:, 1].min() < e[3] for e in evita): break
            x += rng.uniform(-.25, .25); y += rng.uniform(-.25, .25); a += rng.uniform(-.2, .2); c_, s_ = math.cos(a), math.sin(a)
        ix = np.clip(((W[:, 0] - GX0) / GR).astype(int), 0, H.shape[1] - 1); iy = np.clip(((W[:, 1] - GY0) / GR).astype(int), 0, H.shape[0] - 1); u = (xx - x) * c_ + (yy - y) * s_; v = -(xx - x) * s_ + (yy - y) * c_; M = (np.abs(u) < w / 2 + .05) & (np.abs(v) < h / 2 + .20)
        q = lambda a_, b_: np.stack([np.ones_like(a_), a_, b_, a_ * a_, a_ * b_, b_ * b_], -1); B = q(u[M], v[M]); co = np.linalg.lstsq(B, H[M], rcond=None)[0]; f = B @ co; f += max(0, (H[M] - f).max()) + .010; co[0] += (f - B @ co).mean(); H[M] = f; zv = q(V[:, 0], V[:, 1]) @ co
        z = float(zv.mean()); o = objeto('papel%02d' % i, np.c_[V, zv - z], F, ma, True, uv=uv); R.append(dict(o=o, t=t, V=V, z=zv - z, p=np.array([x, y, z0 + z]), a=a, s=s, f=rng.uniform(0, 6, 3), dx=rng.uniform(-1, 1, 2)))
    return R


def pon_bocadillos(R, t, dura=.85, alto=7.2):
    for b in R:
        u = (t - b['t'] + dura) / dura; o = b['o']; o.hide_render = u < 0
        if u < 0: continue
        if u >= 1:
            q = math.exp(-(t - b['t']) / .07); V = np.c_[b['V'], b['z'] + .05 * q * (np.abs(b['V'][:, 0]) / .6) ** 2]; o.location = b['p']; o.rotation_euler = (0, 0, b['a'])
            if b.get('fin') and q < .02: continue
            b['fin'] = q < .02; pinta_vertices(o, V); continue
        b['fin'] = False; k = u * u * .55 + u * .45; w = 1 - k; f = b['f']; o.location = b['p'] + np.array([(b['dx'][0] * 1.6 + .5 * math.sin(u * 7 + f[0])) * w, (b['dx'][1] * .9 - .6) * w, alto * w]); o.rotation_euler = (math.radians(46 * math.sin(u * 8 + f[1])) * w, math.radians(52 * math.sin(u * 7 + f[2])) * w, b['a'] + 2.2 * w * b['dx'][0]); x, y = b['V'].T; pinta_vertices(o, np.c_[x, y, mez(.28 * x * x * math.sin(u * 9 + f[0]) + .10 * y * x, b['z'], sm(u, .82, 1.))])
