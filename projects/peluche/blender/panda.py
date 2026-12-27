"""Panda de peluche (diseño propio, sin marca). 1 unidad = 10 cm. Mira hacia -Y, sentado; z = 0 es el centro de la cabeza.
   crear(pelos=1.0) → dict con los objetos; poner(P, …) coloca cabeza, párpados y luz de los ojos."""
import sys, os, math, bpy, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../engine/blender'))
from pelo import *
from plato import *

BL, NG = np.array([.80, .765, .70]), np.array([.0135, .0125, .0135])
CUELLO = Vector((0, .02, -.62)); BASE = -2.62
CZ = (-.86, -2.16)                                          # cremallera de la espalda: arriba y abajo
RO = .198                                                   # radio del ojo


def F_cabeza(p):
    q = p * np.array([1, 1, 1.]); x = np.abs(q[:, 0]); s = np.stack([x, q[:, 1], q[:, 2]], 1)
    d = ell(q, (0, .04, .06), (1.03, .92, .90))
    d = smin(d, ell(s, (.46, -.26, -.27), (.55, .54, .47)), .22)
    d = smin(d, ell(q, (0, -.36, .30), (.74, .50, .46)), .25)
    d = smin(d, ell(q, (0, -.76, -.27), (.38, .33, .27)), .16)
    return smin(d, ell(q, (0, -.60, -.45), (.30, .28, .20)), .14)


def F_cuerpo(p):
    d = ell(p, (0, -.03, -1.72), (.93, .82, .90))
    d = smin(d, ell(p, (0, 0, -1.02), (.70, .60, .62)), .35)
    return np.maximum(smin(d, ell(p, (0, .12, -2.1), (.80, .74, .52)), .2), BASE - p[:, 2])


def F_oreja(p):
    d = ell(p, (0, 0, 0), (.335, .165, .325)); r = np.linalg.norm(p[:, [0, 2]], axis=1)
    return d + .085 * np.exp(-(r / .17) ** 2) * (p[:, 1] < 0)


def toca(F, d, c=(0, 0, 0)):
    d = np.asarray(d, float); d = d / np.linalg.norm(d); a, b = 0., 2.2
    for _ in range(40):
        m = (a + b) / 2
        if F(np.array([np.asarray(c) + d * m]))[0] < 0: a = m
        else: b = m
    p = np.asarray(c) + d * a
    return p, gradiente(F, p[None])[0]


def ojos():
    """Centro y ejes de cada ojo: (centro, derecha, arriba, fuera)."""
    R = []
    for s in (-1, 1):
        p, n = toca(F_cabeza, (s * .385, -.90, .045)); n = n * .55 + np.array([s * .10, -1, .02]) * .45; n /= np.linalg.norm(n)
        r = np.cross([0, 0, 1.], n); r /= np.linalg.norm(r); u = np.cross(n, r); R.append((p - n * .045, r, u, n))
    return R


OJOS = ojos()
NARIZ, NN = toca(F_cabeza, (0, -1, -.21))


def parche(P):
    """1 dentro de la mancha negra del ojo (ovalada y caída hacia fuera)."""
    v = np.full(len(P), 9.)
    for s, (c, r, u, n) in zip((-1, 1), OJOS):
        d = P - (c + r * 0 + np.array([s * .055, 0, -.075])); a = -(d @ r); b = d @ u; f = d @ n
        t = math.radians(34) * s; x = a * math.cos(t) - b * math.sin(t); y = a * math.sin(t) + b * math.cos(t)
        v = np.minimum(v, np.where(f > -.5, np.sqrt((x / .285) ** 2 + (y / .385) ** 2), 9))
    return v


def tinte(M, P, s=3):
    return M * (1 + .10 * ruido(P, 3.1, s)[:, None] + .05 * ruido(P, 11, s + 1)[:, None])


NS, NB = 36, 9                                             # segmentos del anillo de luz, láminas del iris
AMB = (1., .40, .085)


def casquete(R, a0, a1, n=48, m=24):
    """Casquete de esfera alrededor del eje X (párpado): ángulo a0..a1 en el plano YZ, con -Y = 0°."""
    th, ph = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(a0, a1, m), indexing='ij')
    V = np.stack([R * np.cos(th), -R * np.sin(th) * np.cos(ph), R * np.sin(th) * np.sin(ph)], -1).reshape(-1, 3)
    return V, [(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for i in range(n - 1) for j in range(m - 1)]


def segmentos(R, g=.017, y=.030):
    """Anillo de luz: NS tramos curvos."""
    V = []; k = 4
    for i in range(NS):
        a = np.linspace(i + .11, i + .89, k + 1) * 2 * np.pi / NS + np.pi / 2
        for x in a: V += [((R - g / 2) * math.cos(x), y, (R - g / 2) * math.sin(x)), ((R + g / 2) * math.cos(x), y - .003, (R + g / 2) * math.sin(x))]
    return np.array(V), [(i * (2 * k + 2) + 2 * j, i * (2 * k + 2) + 2 * j + 1, i * (2 * k + 2) + 2 * j + 3, i * (2 * k + 2) + 2 * j + 2) for i in range(NS) for j in range(k)]


def laminas(r, R=.176, y=.052):
    """Iris de cámara: NB láminas montadas unas sobre otras; r = radio de la pupila."""
    V = []; F = []; k = 22; r = min(r, R * .985)
    for i in range(NB):
        a = 2 * np.pi * i / NB + (1 - r / R) * 1.5; u, v = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); c = math.sqrt(R * R - r * r); b = math.atan2(c, r); o = len(V)
        for h in range(k + 1):
            w = h / k; t = -c + 2 * c * w; q = u * r + v * t; e = -b + 2 * b * w; z = u * R * math.cos(e) + v * R * math.sin(e)
            for d in (q, z): V.append((d[0], y + .055 * d.dot(v), d[1]))
        F += [(o + 2 * h, o + 2 * h + 1, o + 2 * h + 3, o + 2 * h + 2) for h in range(k)]
    return np.array(V), F


IRIS = ('chef', 'hacha', 'pan', 'santoku', 'fileteador', 'chef', 'pelador', 'hacha', 'pan', 'santoku')     # diez cuchillos: los diez sitios


def iris_cuchillos(O, s=1):
    """Cambia el iris del ojo s por diez cuchillos que apuntan al centro. Se mueve con gira_iris."""
    from cuchillos import cuchillo, T
    k = '%+d' % s; e = O['ojo' + k]; g = vacio('iris_filo' + k, (0, .062, 0), e); O['iris_filo' + k] = g; O['filos' + k] = []; O['iris' + k].hide_render = True
    for i, t in enumerate(IRIS):
        p = vacio('filo%d%s' % (i, k), padre=g); f = .118 / T[t][0]; c = cuchillo(t, 'filo%d%s_%s' % (i, k, t), p, .42); c.scale = (min(f * 1.12, .072), f, f); c['x0'] = -T[t][1] * c.scale[0] * .5; c.location = (c['x0'], 0, 0); O['filos' + k].append((p, c, i))
    gira_iris(O, 0, 12, 14, s); return g


def gira_iris(O, giro, beta, tau, s=1, saca=0.):
    """giro del conjunto, beta = torsión (abre la pupila), tau = inclinación de cada hoja, en grados."""
    k = '%+d' % s; O['iris_filo' + k].rotation_euler = (0, math.radians(giro), 0)
    for p, c, i in O['filos' + k]:
        a = 2 * math.pi * (i + .5) / len(IRIS); r = .148 + saca; p.rotation_mode = 'QUATERNION'; d = Vector((-math.cos(a), 0, -math.sin(a)))
        z = Quaternion((0, 1, 0), math.radians(beta)) @ d; y = Vector((0, 1, 0)); x = y.cross(z); R = Matrix((x, y, z)).transposed(); p.rotation_quaternion = R.to_quaternion() @ Quaternion((0, 0, 1), math.radians(tau)); p.location = (r * math.cos(a), 0, r * math.sin(a))


def pinta_vertices(o, V):
    if 'deforma' not in o: o['deforma'] = 1               # engine/blender/vectores.py lo lee: también cuenta este movimiento
    o.data.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); o.data.update()


NP = 208; _g = (np.arange(NP) + .5) / NP * 2 - 1; GX, GY = np.meshgrid(_g, -_g)     # pantalla redonda del ojo, 208 puntos


def s_anillo(r=.58, g=.075): return np.abs(np.hypot(GX, GY) - r) - g
def s_trazo(P, g):
    d = np.full(GX.shape, 9.); P = np.asarray(P, float)
    for a, b in zip(P[:-1], P[1:]):
        q = b - a; t = np.clip(((GX - a[0]) * q[0] + (GY - a[1]) * q[1]) / max(q @ q, 1e-9), 0, 1); d = np.minimum(d, np.hypot(GX - a[0] - q[0] * t, GY - a[1] - q[1] * t))
    return d - g
def s_comilla(ox, abre=True):
    """Una comilla tipográfica: bola con cola."""
    f = 1 if abre else -1; b = np.hypot(GX - ox, GY + .13 * f) - .185; t = np.linspace(0, 1, 9); C = [(ox + f * (-.165 + .25 * u ** 1.5), f * (-.13 + .50 * u)) for u in t]
    return np.minimum(b, np.minimum(s_trazo(C[:5], .062), s_trazo(C[4:], .040)))
def s_comillas(abre=True): return np.minimum(s_comilla(-.24, abre), s_comilla(.24, abre))
def s_feliz(): t = np.linspace(.12, math.pi - .12, 14); return s_trazo(np.c_[.56 * np.cos(t), -.24 + .52 * np.sin(t)], .085)
def s_linea(): return s_trazo([(-.5, 0), (.5, 0)], .07)


def crear(pelos=1.0, semilla=3, cierre=False):
    rng = np.random.default_rng(semilla); O = {}; sc = bpy.context.scene
    raiz = bpy.data.objects.new('panda', None); cab = bpy.data.objects.new('panda_cabeza', None)
    for e in (raiz, cab): sc.collection.objects.link(e); e.empty_display_size = .1
    cab.parent = raiz; cab.location = CUELLO; O['raiz'], O['cabeza'] = raiz, cab
    pelo = material_pelo('pelo_panda'); telaB, telaN = liso('tela_blanca', BL * .55, .95), liso('tela_negra', NG * .8, .95)

    def cuelga(o, padre):
        o.parent = padre
        if padre is cab: o.matrix_parent_inverse = Matrix.Translation(CUELLO).inverted()
        return o

    def viste(nombre, V, F, n, largo, peine, color, padre, r0=.0026, tela=None, quita=None, **k):
        cuelga(malla(nombre, V, F if quita is None else F[~quita[F].any(1)], tela or telaB), padre)
        H, P, N = peinar(V, F, int(n * pelos), largo, peine, rng=rng, **k)
        rr = r0(P) if callable(r0) else np.full(len(P), r0)
        o = cuelga(curvas('pelo_' + nombre, H, color(P), rr / max(pelos, .15) ** .5, pelo), padre); O['pelo_' + nombre] = o; O['H_' + nombre] = (H, P); return o

    # ---- cabeza
    def pega(x, z, a=.03): p, n = toca(F_cabeza, (x, -1, z)); return p + n * a
    V, F = radial(F_cabeza, (0, 0, 0), 2.2, 6); ce = np.array([o[0] for o in OJOS]); no = np.array([o[3] for o in OJOS])
    def d_ojo(P): return np.min([np.linalg.norm(P - c, axis=1) for c in ce], 0)
    BO = [pega(0, z, 0) for z in np.linspace(-.30, -.405, 8)] + [pega(e * .150 * a, -.405 - .055 * math.sin(a * 2.2), 0) for e in (-1, 1) for a in np.linspace(0, 1, 14)]
    def d_boca(P): return np.min([np.linalg.norm(P - b, axis=1) for b in BO], 0)
    def d_nariz(P): return np.linalg.norm((P - NARIZ) * [1, 1, 1.25], axis=1)
    def largo(P, N):
        de, dn = d_ojo(P), d_nariz(P); f = np.clip((-P[:, 1] - .15) / .6, 0, 1)
        l = .185 - .075 * f; l = np.where(parche(P) < 1.05, .088, l); l = np.minimum(l, .052 + .11 * np.clip((dn - .10) / .42, 0, 1))
        l = np.minimum(l, .045 + .30 * np.clip(de - RO, 0, 1)); l = np.minimum(l, .012 + .75 * np.clip(d_boca(P) - .012, 0, 1)); return np.where((de < RO * .97) | (dn < .115), 0, l)
    def peine(P, N):
        g = (P - NARIZ) * [1, .9, 1] + [0, 0, -.12]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        for c in ce:
            q = P - c; r = np.linalg.norm(q, axis=1, keepdims=True); g = g + 1.6 * q / r * np.exp(-((r - RO) / .07).clip(0) ** 2)
        return g
    def denso(P, N): return (1.1 if cierre else .35) + 2.2 * np.exp(-((d_ojo(P) - RO).clip(0) / .16) ** 2) + 1.1 * np.clip((-P[:, 1] - .1) / .5, 0, 1)
    def color(P):
        k = np.clip((1 - parche(P) - .05 * ruido(P, 9, 5)) / .05, 0, 1)[:, None]; b = tinte(BL, P); q = np.clip(1 - d_nariz(P) / .26, 0, 1)[:, None]
        return (b * (1 - .18 * q)) * (1 - k) + tinte(NG, P) * k
    def fino(P): return .0011 + .0015 * np.clip((d_ojo(P) - RO) / .22, 0, 1)
    viste('cabeza', V, F, 250000 if cierre else 210000, largo, peine, color, cab, r0=fino, denso=denso, tumba=.46, mechon=.05, quita=d_ojo(V) < RO * .97)

    # ---- orejas
    VO, FO = radial(F_oreja, (0, .02, 0), .8, 5)
    for s in (-1, 1):
        M = np.array(Matrix.Translation((s * .735, .10, .765)) @ Euler((math.radians(-6), math.radians(s * 34), math.radians(s * -16))).to_matrix().to_4x4())
        W = VO @ M[:3, :3].T + M[:3, 3]; c = M[:3, 3]
        viste('oreja%+d' % s, W, FO, 17000, lambda P, N: np.full(len(P), .115), lambda P, N, c=c: (P - c) * .8 + [0, .1, .25], lambda P: tinte(NG, P), cab, tela=telaN, tumba=.45)

    # ---- cuerpo
    V, F = radial(F_cuerpo, (0, 0, -1.6), 2.4, 6)
    def banda(P): return np.clip((P[:, 2] + 1.18 + .16 * np.abs(P[:, 0]) + .05 * ruido(P, 3, 8)) / .05, 0, 1)[:, None]
    def raja(P): return (P[:, 1] > 0) & (P[:, 2] < CZ[0] + .12) & (P[:, 2] > CZ[1] - .12)
    if cierre: O['cuerpo0'] = (V, F)
    viste('cuerpo', V, F, 190000 if cierre else 85000, lambda P, N: np.where(P[:, 2] < BASE + .02, 0, np.where(raja(P) & cierre, np.where(np.abs(P[:, 0]) < .055, 0, .06 + .30 * np.clip(np.abs(P[:, 0]) - .05, 0, .42)), .185)), lambda P, N: np.array([0, 0, -1.]) + .35 * N * 0 + np.c_[P[:, 0] * .3, P[:, 1] * 0, P[:, 0] * 0],
          lambda P: tinte(BL, P) * (1 - banda(P)) + tinte(NG, P) * banda(P), raiz, tumba=.50, mechon=.06, r0=.0019 if cierre else .0026, denso=(lambda P, N: np.where(P[:, 1] > .1, 1., .12)) if cierre else None, quita=(np.abs(V[:, 0]) < .030) & (V[:, 1] > 0) & (V[:, 2] < CZ[0]) & (V[:, 2] > CZ[1]) if cierre else None)

    # ---- brazos y piernas
    for s in (-1, 1):
        A = np.array([(s * .55, .0, -.98, .25), (s * .86, -.10, -1.28, .275), (s * .98, -.38, -1.60, .285), (s * .90, -.70, -1.78, .29), (s * .80, -.88, -1.80, .26)])
        V, F = barrido(A, 70, 44); T = curva(A, 70)
        def pe(P, N, T=T):
            i = np.argmin(((P[:, None] - T[None, :, :3]) ** 2).sum(2), 1).clip(0, 68); g = T[i + 1, :3] - T[i, :3]; return g / np.linalg.norm(g, axis=1, keepdims=True) + [0, 0, -.15]
        viste('brazo%+d' % s, V, F, 26000, lambda P, N: np.full(len(P), .165), pe, lambda P: tinte(NG, P), raiz, tela=telaN, tumba=.5)
        A = np.array([(s * .46, -.10, -2.18, .40), (s * .62, -.62, -2.22, .40), (s * .74, -1.02, -2.22, .40), (s * .80, -1.30, -2.20, .39)])
        V, F = barrido(A, 70, 50); V[:, 2] = np.maximum(V[:, 2], BASE); T = curva(A, 70); fin = A[-1, :3]; ej = np.array([s * .14, -.99, .03]); ej /= np.linalg.norm(ej)
        def planta(P, fin=fin, ej=ej): q = P - fin; return np.linalg.norm(q - (q @ ej)[:, None] * ej, axis=1) + 9 * ((q @ ej) < .05)
        viste('pierna%+d' % s, V, F, 32000, lambda P, N, pl=planta: np.where(pl(P) < .27, .032, .165) * (P[:, 2] > BASE + .02), pe, 
              lambda P, pl=planta: np.where((pl(P) < .27)[:, None], tinte(np.array([.16, .13, .125]), P), tinte(NG, P)), raiz, tela=telaN, tumba=.5)

    # ---- nariz y boca bordadas
    seda = liso('hilo_seda', (.012, .011, .012), .34, grano=.25, esc=60, Sheen_Weight=.3)
    D, T = ico(5); q = D * np.array([.150, .075, .100]); q[:, 0] *= 1 + .42 * np.clip(q[:, 2] / .1, -1, 1); q[:, 2] -= .02 * np.cos(D[:, 0] * 2.2)
    r = np.cross([0, 0, 1.], NN); r /= np.linalg.norm(r); u = np.cross(NN, r); B = np.stack([r, -NN, u], 1)
    cuelga(malla('nariz', q @ B.T + NARIZ + NN * .045, T, seda), cab)
    cuelga(tubo('boca', np.array([pega(0, z, .012) for z in np.linspace(-.30, -.405, 8)]), .012, seda), cab)
    for s in (-1, 1):
        t = np.linspace(0, 1, 16); cuelga(tubo('boca%+d' % s, np.array([pega(s * .150 * a, -.405 - .055 * math.sin(a * 2.2), .012) for a in t]), .012, seda), cab)

    # ---- ojos mecánicos: cúpula de cristal, anillo de luz, iris de cámara, tubo y párpados
    vid = cristal('cupula', 1.5, fuerza=.42); negro = liso('ojo_negro', (.006, .006, .007), .38); lam = liso('iris_lamina', (.055, .056, .062), .30, .9, grano=.15, esc=90, Anisotropic=.5)
    tubo_ = liso('ojo_tubo', (.030, .031, .035), .28, .85); tapa = liso('parpado', (.016, .015, .017), .30, grano=.10, esc=90, Coat_Weight=.4)
    for s, (c, r, u, n) in zip((-1, 1), OJOS):
        k = '%+d' % s; B = Matrix(np.stack([r, -n, u], 1).tolist()).to_4x4(); B.translation = Vector(c); e = vacio('ojo' + k); cuelga(e, cab); e.matrix_basis = B; O['ojo' + k] = e
        th = np.linspace(0, 1.50, 22); g = torno('cupula' + k, [(max(RO * math.sin(a), 1e-4), -RO * math.cos(a)) for a in th], vid, 64, e, 180); g.rotation_euler[0] = math.radians(-90); g.visible_shadow = False; O['cupula' + k] = g
        torno('aro' + k, [(RO + .022 * math.cos(a) + .006, .020 * math.sin(a)) for a in np.linspace(0, 2 * np.pi, 15)], tapa, 72, e, 180).rotation_euler[0] = math.radians(-90)
        P = [(.190, -.02), (.190, .040)] + [q for i in range(9) for q in ((.182 - .003 * i, .06 + i * .040), (.170 - .003 * i, .066 + i * .040), (.170 - .003 * i, .092 + i * .040), (.182 - .003 * i, .098 + i * .040))]
        torno('tubo' + k, P, tubo_, 72, e, 20).rotation_euler[0] = math.radians(-90)
        V, F = segmentos(.118); m = Nodos('anillo_ojo' + k); at = m('ShaderNodeAttribute', attribute_name='luz'); em = m('ShaderNodeEmission', {0: AMB, 1: at.outputs['Fac']}); em.name = 'E'; ma = m.fin(em); ma.cycles.emission_sampling = 'NONE'
        a = objeto('anillo' + k, V, F, ma, False, e); a.data.attributes.new('luz', 'FLOAT', 'FACE'); O['anillo' + k] = a
        V, F = laminas(.05); O['iris' + k] = objeto('iris' + k, V, F, lam, False, e); fo = torno('fondo_ojo' + k, [(1e-4, 0), (.186, 0)], negro, 48, e); fo.rotation_euler[0] = math.radians(90); fo.location[1] = .075; O['fondo' + k] = fo
        im = imagen('pantalla' + k, np.zeros((NP, NP, 3), np.float32)); m = Nodos('pantalla' + k); tx = m('ShaderNodeTexImage', {0: m('ShaderNodeTexCoord').outputs['UV']}, image=im, interpolation='Linear'); em = m('ShaderNodeEmission', {0: tx.outputs[0], 1: 1.}); em.name = 'E'; ma = m.fin(em); ma.cycles.emission_sampling = 'NONE'
        a = np.linspace(0, 2 * np.pi, 72, endpoint=False); W = np.r_[[(0, .024, 0)], np.c_[.176 * np.cos(a), np.full(72, .024), .176 * np.sin(a)]]
        q = objeto('pantalla' + k, W, [(0, 1 + (i + 1) % 72, 1 + i) for i in range(72)], ma, False, e, uv=np.c_[W[:, 0] / .352 + .5, W[:, 2] / .352 + .5]); O['pantalla' + k] = q; O['im' + k] = im
        for j, (a0, a1) in dict(sup=(0, 1.72), inf=(-1.72, 0)).items():
            W, Q = casquete(RO * 1.05, a0, a1); o = objeto('parpado_%s%s' % (j, k), W, Q, tapa, True, e); so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = .013; so.offset = 1; O['parpado_%s%s' % (j, k)] = o
        O['brillo' + k] = punto('brillo' + k, (0, -.30, -.02), 0, AMB, .10, e); O['faro' + k] = foco('faro' + k, (0, -.24, 0), (0, -5, 0), 0, AMB, 46, .05, 1., e); O['brillo' + k].visible_glossy = O['faro' + k].visible_glossy = False
        h = cono('haz' + k, halo('haz' + k, AMB, 0., 9., 1.6, 2.4), .15, 2.3, 9., e); h.rotation_euler[0] = math.radians(-90); O['haz' + k] = h
    # ---- etiqueta de tela sin letras, en la costura del costado
    p, n = toca(F_cuerpo, (.93, .10, -.35), (0, 0, -1.6)); W = np.array([p + n * a + np.array([0, b, 0]) + np.array([0, 0, -.55 * a * a]) for a in np.linspace(0, .36, 8) for b in (-.10, .10)])
    cuelga(malla('etiqueta', W, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(7)], liso('raso', (.72, .69, .62), .35, Sheen_Weight=.6)), raiz)
    poner(O); return O


def poner(O, giro=0., cabeceo=0., ladeo=0., abre=1., luz=0., color=AMB, pupila=.05, radio=.118, segs=None, signo=None, haz=0., faro=None, brillo=None):
    """giro/cabeceo/ladeo en grados; abre 0–1 (párpados; o (izq, der)); luz = brillo de los ojos; pupila y radio = iris y anillo;
    segs = brillo por tramo (NS valores); signo = {-1: mapa, 1: mapa} (forma dibujada en la pantalla del ojo); haz = haces en el aire."""
    c = O['cabeza']; c.rotation_mode = 'ZXY'; c.rotation_euler = (math.radians(cabeceo), math.radians(ladeo), math.radians(giro)); w = np.ones(NS) if segs is None else np.asarray(segs, float)
    for i, s in enumerate((-1, 1)):
        k = '%+d' % s; a = abre[i] if hasattr(abre, '__len__') else abre; O['parpado_sup' + k].rotation_euler[0] = -math.radians(4 + 66 * a); O['parpado_inf' + k].rotation_euler[0] = math.radians(2 + 54 * a)
        o = O['anillo' + k]; pinta_vertices(o, segmentos(radio)[0]); o.data.attributes['luz'].data.foreach_set('value', np.repeat(w * luz, 4).astype(np.float32)); pinta_vertices(O['iris' + k], laminas(pupila)[0])
        o.data.materials[0].node_tree.nodes['E'].inputs[0].default_value = (*color, 1); q = O['pantalla' + k]; ver = signo is not None; q.hide_render = not ver; o.hide_render = O['iris' + k].hide_render = ver
        if ver:
            d = signo[s]; e = np.clip(.5 - d / .016, 0, 1) + .10 * np.exp(-np.clip(d, 0, 9) / .10); pu = .72 + .28 * np.abs(np.sin(np.pi * NP * (GX + 1) / 4) * np.sin(np.pi * NP * (GY + 1) / 4)) ** .5
            imagen('pantalla' + k, (e * pu)[..., None] * np.array(color, float) ** (1 / 2.2)); q.data.materials[0].node_tree.nodes['E'].inputs[1].default_value = luz
        x = luz * a * float(np.mean(w)); O['brillo' + k].data.energy = (x * .55 if brillo is None else brillo); O['brillo' + k].data.color = O['faro' + k].data.color = color; O['faro' + k].data.energy = x * 4 if faro is None else faro
        h = O['haz' + k]; h.hide_render = haz <= 0; n = h.data.materials[0].node_tree.nodes; n['F'].outputs[0].default_value = haz * a; [setattr(z.inputs[0], 'default_value', (*color, 1)) for z in n if z.type == 'EMISSION']
