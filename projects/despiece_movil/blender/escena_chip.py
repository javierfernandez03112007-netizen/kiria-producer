"""Escena «chip» (15,5–25,3 s): aplicaciones y fotos caen dentro de la memoria; se levanta la tapa; los chips salen uno a uno como hojas; la cámara se mete en uno.
Empieza exactamente como acaba «movil»: la memoria sola en CENTRO, misma luz y misma cámara."""
from escena_movil import *
G_ = 8                                                                   # chips apilados
CAMC = [(15.5, (0, 0, 6.6), (0, 0, 0), 30, 0., .12, 0), (16.35, (-15, 9, 13.8), (0, .3, 0), 40, 0., .14, -2), (17.3, (6, -5, 13.2), (0, .1, 0), 40, 0., .14, 2), (18.3, (13, 5, 10.6), (0, .1, 0), 38, 0., .13, 1), (19.3, (2, 9, 7.2), (0, 0, 0), 34, 0., .12, 0), (20.35, (-6, 9, 4.2), (0, .05, 0), 32, 0., .16, 0), (21.2, (-13, 6, 3.9), (0, .24, .05), 32, 0., .20, 0),
        (22.4, (6, 0, 4.1), (0, .50, .2), 32, -.1, .24, 0), (23.6, (20, -2, 4.0), (0, .58, .25), 32, -.1, .24, 0), (24.35, (15, 14, 3.4), (0, .74, .38), 32, -.1, .24, 0), (24.9, (4, 44, 1.75), (0, 1.10, .69), 32, -.02, .45, 0), (25.3, (0, 57, .26), (0, 1.125, .705), 32, 0., 1.2, 0)]


@guarda
def brillo_disco(nombre, col, f=0.):
    """Resplandor redondo que se suma (apagado es invisible)."""
    n = Nodos(nombre); g = n('ShaderNodeTexGradient', {0: n('ShaderNodeTexCoord').outputs['Object']}, gradient_type='SPHERICAL').outputs[1]; v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeEmission', {0: col, 1: n.mate('MULTIPLY', n.mate('POWER', g, 3.4), v)}).outputs[0], 1: n('ShaderNodeBsdfTransparent').outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def foto_mat(nombre, img):
    n = Nodos(nombre); im = D.images.load(os.path.join(TEX, img), check_existing=True); c = n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=im).outputs[0]; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .3, 'Coat Weight': .6, 'Coat Roughness': .08, 'Emission Color': c, 'Emission Strength': .32}))


def nube(padre, M):
    """Aplicaciones y fotos: objetos que comparten malla, cada uno con su camino en espiral hasta la cara del chip."""
    I = sorted(q for q in os.listdir(TEX) if q.startswith('ico_')); F = sorted(q for q in os.listdir(TEX) if q.startswith('foto_') and q.endswith('.jpg') and q[5:7] not in ('07', '10', '11')); bi, bf = [], []
    for q in I: o = plancha('i_' + q, [rr(.97, .97, .235, n=8)], -.09, .09, .045, impreso('i ' + q, q, 1., 1., rug=.28, coat=.7), None, 3); bi.append(o)
    papel = liso('papel foto', (.86, .87, .88), .45)
    for q in F:
        o = cajas('f_' + q, [(0, 0, 0, 1.08, 1.28, .018, 0)], [papel, foto_mat('f ' + q, q)]); bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv.verify(); f = bm.faces.new([bm.verts.new((x, y, .0125)) for x, y in ((-.48, -.40), (.48, -.40), (.48, .56), (-.48, .56))]); f.material_index = 1
        for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
        bm.to_mesh(o.data); bm.free(); bf.append(o)
    r = np.random.default_rng(11); L = []
    for k, (n, B, t0, t1) in enumerate(((150, bi, 15.98, 18.55), (96, bf, 17.30, 19.28))):
        for i in range(n):
            b = B[int(r.integers(0, len(B)))]; o = D.objects.new('v', b.data); une(o, padre); o.rotation_mode = 'QUATERNION'; ta = t0 + (t1 - t0) * ((i + r.random()) / n) ** .85
            L.append(dict(o=o, ta=ta, d=min(ta - 15.52, r.uniform(1.05, 1.9)), R=r.uniform(4.2, 10.5), z=r.uniform(-9, 11), f=r.uniform(0, 2 * math.pi), w=r.uniform(3.2, 5.4), s=r.uniform(.62, 1.12) * (1. if k == 0 else 1.18), g=r.uniform(-60, 60, 3), h=r.uniform(-1, 1, 3), c=(r.uniform(-.40, .40), r.uniform(-.48, .48))))
    [D.objects.remove(o) for o in bi + bf]; return L


def mueve_nube(L, t):
    luz = 0.
    for q in L:
        o = q['o']; s = (t - (q['ta'] - q['d'])) / q['d']; si = 0. < s < 1.
        if o.hide_render == si: o.hide_render = not si
        e = t - q['ta']; luz += math.exp(-e / .09) if 0 <= e < .6 else 0
        if not si: continue
        a = q['f'] + q['w'] * s ** 1.35; R = q['R'] * (1 - s) ** 1.12; z = q['z'] * (1 - s) ** 1.7 + 3.4 * s * (1 - s); c = 1 - s; o.location = (R * math.cos(a) + q['c'][0] * s, R * math.sin(a) * 1.25 + q['c'][1] * s, z + .12); o.rotation_quaternion = giro(*(g * c + 40 * h * c * s for g, h in zip(q['g'], q['h']))); o.scale = (q['s'] * (sm(s, 0, .10) * (1 - .86 * sm(s, .50, 1.)) + .001),) * 3
    return luz


class Hoja:
    """Un chip de silicio fino: se despega por un lado y flota doblándose como el papel."""
    def __init__(s, j, padre, mat):
        s.j = j; s.w, s.h = .90, 1.02; s.o = rejilla(f'hoja{j}', s.w, s.h, 28, 28, lambda x, y: 0 * x, mat, padre, .0065); s.o['deforma'] = 1; V = np.empty(len(s.o.data.vertices) * 3, np.float32); s.o.data.vertices.foreach_get('co', V); s.V = V.reshape(-1, 3).copy(); s.o.rotation_mode = 'QUATERNION'; s.t0 = 21.42 + .205 * (G_ - 1 - j)
    def pon(s, t):
        x, y, z = s.V[:, 0], s.V[:, 1], s.V[:, 2]; u = (t - s.t0) / .95; k = np.clip(u * 1.45 - .45 * (.5 - x / s.w * (1 if s.j % 2 else -1)), 0, 1); k = k * k * (3 - 2 * k); m = float(np.clip(u, 0, 1)); alto = .045 + .165 * s.j; v = math.sin; am = .030 * m * (1 + 1.6 * math.exp(-max(0, t - s.t0) / .8))
        Z = z + .036 + .0072 * s.j * 1. + alto * k + am * (np.sin(x * 4.2 + t * 2.6 + s.j * 1.3) * .8 + np.sin(y * 3.1 - t * 2.0 + s.j * 2.1)) - .10 * m * (x / s.w) ** 2 * (1 if s.j % 3 else -.6)
        s.o.data.vertices.foreach_set('co', np.stack([x, y, Z], -1).astype(np.float32).ravel()); s.o.data.update(); e = sm(t, s.t0 + .1, s.t0 + 1.2); s.o.location = (.010 * (s.j - 3.5) + e * .085 * v(s.j * 2.4 + 1), e * .07 * v(s.j * 1.7), 0); s.o.rotation_quaternion = giro(0, 0, e * 9 * v(s.j * 2.9 + .5) + e * 2 * v(t * .9 + s.j))


def hilos(padre, M):
    """Hilos de oro que unen cada chip con la base."""
    cu = D.curves.new('hilos', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0026; cu.bevel_resolution = 1; r = np.random.default_rng(2)
    for j in range(G_):
        for k in range(26):
            for l in (-1, 1):
                y = (k - 12.5) * .038; a = Ve((l * .44 + .010 * (j - 3.5), y * .97, .040 + .0072 * j)); b = Ve((l * (.505 + .0045 * j), y * 1.12, .030)); s = cu.splines.new('POLY'); s.points.add(7)
                for i, p in enumerate(s.points): u = i / 7; q = a.lerp(b, u); p.co = (*(q + Ve((0, 0, .034 * math.sin(math.pi * min(1, u * 1.25)) if u < .8 else .0))), 1)
    cu.materials.append(M['oro']); return une(D.objects.new('hilos', cu), padre)


def monta_chip():
    M = mats(); O = dict(cam=camara(), mundo=plato_oscuro(), luces=luces_estudio(), niebla=(5, 90)); O['frente'] = f = vacio('frente'); f.rotation_mode = 'QUATERNION'; f.rotation_quaternion = FRENTE; O['c'] = c = vacio('centro', CENTRO, f); O['g'] = g = memoria(M, c); g.rotation_mode = 'QUATERNION'; O['tapa'] = D.objects['cuerpo mem']; O['tapa'].rotation_mode = 'QUATERNION'
    O['L'] = nube(c, M); O['mE'] = D.materials['epoxi mem'].node_tree.nodes['E']; O['l0'] = {k: l.data.energy for k, l in O['luces'].items()}; O['mundo_n'] = {n.name: n for n in O['mundo'].node_tree.nodes}
    base = silicio('dado mem', 'dado_mem', .90, 1.02, .9, .14); O['H'] = []
    for j in range(G_): m = base.copy(); m.name = f'dado mem {j}'; O['H'].append(Hoja(j, g, m))
    O['hilos'] = hilos(g, M); O['dedos'] = cajas('contactos arriba', [(l * .535, (k - 12.5) * .0426, .0295, .055, .024, .004, 0) for k in range(26) for l in (-1, 1)], [M['oro']], g)
    O['l_oro'] = area('l oro', W(7, 5, 3), W(0, 0, 6), 4, 0, (1., .70, .30), 7); O['l_frio'] = area('l frio', W(-8, 6, 2), W(0, 0, 6), 5, 0, (.50, .74, 1.), 9); O['l_cara'] = area('l cara', W(2, 7, 24), W(0, 0, 4), 6, 0, (1., .96, .90)); O['l_boca'] = punto('l boca', W(*(CENTRO + Ve((0, 0, 1.3)))), 0, (1., .72, .32), .35); O['l_dentro'] = punto('l dentro', (0, 0, .09), 0, (1., .74, .36), .05, g); O['l_dentro'].visible_camera = O['l_boca'].visible_camera = False
    O['disco'] = objeto('disco', [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], brillo_disco('disco oro', (1., .42, .07)), False, c); O['disco'].location = (0, 0, .13); O['disco'].scale = (2.3, 2.4, 1); O['vis'] = {}; return O


def pon_chip(O, t):
    fin = 1 - sm(t, 25.06, 25.29)                                        # se mete en el chip: todo a negro
    g = O['g']; luz = mueve_nube(O['L'], t); luz = 1 - math.exp(-luz / 3.2)
    ti = sm(t, 19.35, 20.45); g.rotation_quaternion = giro(-58 * ti, 0, 0) @ giro(0, 0, 30 * ti - 62 * sm(t, 20.4, 24.1) + 32 * sm(t, 24.1, 25.2)); g.location = (.05 * math.sin(t * 2.2) * luz, .04 * math.sin(t * 2.9) * luz, -.10 * luz)
    # la tapa salta con un golpe de luz
    a = entra(t, 20.55, 21.05); b = cae(t, 20.95, 21.65); T = O['tapa']; T.location = Ve((0, 0, .066)) + Ve((.10, .25, .62)) * a + Ve((2.2, 2.6, 2.4)) * b; T.rotation_quaternion = giro(-22 * a - 70 * b, 26 * a + 80 * b, 14 * a); T.hide_render = b >= 1
    O['mE'].inputs[1].default_value = brillo_mem(t) * (1 - sm(t, 19.6, 20.2)) + 6.5 * luz + 5 * sm(t, 20.15, 20.5) * (1 - sm(t, 20.7, 21.0)); O['disco'].active_material.node_tree.nodes['F'].outputs[0].default_value = .50 * luz * (1 - ti); O['disco'].hide_render = t > 20.4
    si = 20.5 < t; [setattr(h.o, 'hide_render', not si) for h in O['H']]; [h.pon(t) for h in O['H']] if si else None
    q = sm(t, 21.10, 21.42); O['hilos'].hide_render = not (20.5 < t < 21.42); O['hilos'].scale = (1 + .06 * q, 1, 1 - .97 * q); O['dedos'].hide_render = not si
    for h in O['H']: h.o.active_material.node_tree.nodes['E'].inputs[1].default_value = (.10 + .85 * math.exp(-((t - 24.42 - .085 * h.j) / .10) ** 2) + (.35 * sm(t, 24.85, 25.1) if h.j == G_ - 1 else 0)) * fin
    # luces
    w = sm(t, 19.5, 20.6); [setattr(l.data, 'energy', O['l0'][k] * (.015 + .13 * w) * fin) for k, l in O['luces'].items()]; O['mundo_n']['L'].inputs[1].default_value = .75 * (.20 + .62 * w) * fin; fl = 2.6 * sum(math.exp(-((t - x) / .035) ** 2) for x in (17.44, 18.08)); v = (1 - sm(t, 19.6, 20.6) * .45) * fin
    O['l_oro'].data.energy = 950 * v; O['l_frio'].data.energy = 1000 * v; O['l_cara'].data.energy = 900 * v * (1 + fl); O['l_boca'].data.energy = 95 * luz * (1 - ti); O['l_dentro'].data.energy = 5.5 * sm(t, 20.45, 20.62) * (1 - sm(t, 20.8, 21.5))
    for l, p in ((O['l_oro'], (7, 4., .2)), (O['l_frio'], (-7.5, 4.5, -.6)), (O['l_cara'], (3.4, 9, 11))): mira(l, W(*(CENTRO + Ve(p))), W(*CENTRO))
    c = O['mundo_n']['C']; k = (.38 + .10 * w) * fin; c.inputs[6].default_value = (.040 * k, .075 * k, .105 * k, 1); c.inputs[7].default_value = (.0035 * k, .005 * k, .009 * k, 1)
    camara_f(O, t, [(q[0], q[1], tuple(np.add(q[2], CENTRO)), *q[3:]) for q in CAMC])


ESC = dict(chip=(monta_chip, pon_chip))
