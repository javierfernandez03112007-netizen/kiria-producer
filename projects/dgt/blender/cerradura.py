"""Escena «cerradura» (17,45–27,55 s): una cerradura de verdad cortada por la mitad. La llave de luz entra, los pernos no cuadran, la IA mide el error, retalla los dientes y repite; cada vez cuadra uno más. 1 unidad = 1 mm.
x = la llave entra hacia +x; z = arriba; la cámara mira desde −y. La física es la real: cada perno se apoya en el diente que tiene debajo; solo gira si TODAS las juntas quedan en la línea de corte (z = S)."""
from comun import *
from plan import *
NP, PASO, RP, S, Z0, ZT = 6, 8., 2.5, 12., .9, 37.                                                # pernos, separación, radio, línea de corte, reposo, techo de los muelles
PX_ = np.arange(NP) * PASO; LA = np.array([9., 6.4, 8., 5.4, 7.4, 6.]); BIEN = S - LA; LD = 8.5   # largo de cada perno; altura correcta de cada diente; largo del contraperno
H0, LK = 8.4, 51.                                                                                 # alto de la hoja sin tallar y largo
rg = np.random.default_rng(12)
def tallas():
    """Altura de los seis dientes en cada intento: el primero, mal; cada vez cuadra alguno más; el último, todos."""
    e0 = np.array([2.3, -2.2, 2.6, -2.4, 1.9, -2.6]); L = [BIEN + e0]; orden = [3, 0, 4, 1, 5, 2]
    for k in range(1, 11):
        e = L[-1] - BIEN; e = e * .62; e[orden[:max(0, int(round(k * .6)))]] = 0.; L.append(np.minimum(BIEN + e, H0 - .2))
    L[-1] = BIEN.copy(); return L
TAL = tallas()


def donde(t):
    """(desplazamiento de la llave, alturas de los dientes, por dónde va el tallado 0–1 o −1, nº de intento)."""
    D = -66.; C = TAL[0]; c = -1.; n = 0
    for k, (a, b, s, f) in enumerate(IN):
        if t < a: break
        n = k; pr = 1. if k < 2 else .55                                                            # en la ráfaga la llave apenas sale
        fuera = -66. if k == 0 else (-62. if k == 1 else -30.); sig = -62. if k == 0 else -30.
        if t < b: D = fuera * (1 - sm(t, a, b)) if k != 1 else fuera * (1 - sm(t, a, b)); C = TAL[min(k, 10)]
        elif t < s: D = 0.; C = TAL[min(k, 10)]
        else:
            m = s + (f - s) * .34; D = sig * sm(t, s, m); c = limita((t - m) / max(f - m, 1e-3)); C = TAL[min(k, 10)] * 1.
            if 0 < c: C = np.array([mez(TAL[min(k, 10)][i], TAL[min(k + 1, 10)][i], sm(c, i / NP, (i + 1) / NP)) for i in range(NP)])
            c = c if 0 < c < 1 else -1.
    return D, C, c, n


U = np.linspace(-9, LK, 420)
def perfil(C):
    """Borde de arriba de la llave: dientes en V con el fondo plano, y la punta en rampa."""
    z = np.full(U.shape, H0)
    for p, c in zip(PX_, C): z = np.minimum(z, c + np.maximum(0, np.abs(U - p) - 1.25) * 1.05)
    return np.minimum(z, -4.4 + (LK - U) * 1.15 + .3)
def apoyo(D, C):
    """A qué altura queda la punta de cada perno."""
    z = perfil(C); R = []
    for p in PX_:
        s = U + D - p; k = np.abs(s) < RP; R.append(max(Z0, float((z[k] - np.maximum(0, np.abs(s[k]) - 1.) * 1.0).max()) if k.any() else Z0))
    return np.array(R)


def resta(nombre, base, L, mat, bisel=.14):
    """base menos los sólidos de L, con las aristas matadas."""
    for c in L: m = base.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
    b = base.modifiers.new('v', 'BEVEL'); b.width = bisel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); bpy.context.view_layer.update(); me = D.meshes.new_from_object(base.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(base.matrix_world); me.materials.clear(); me.materials.append(mat); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(30)); [D.objects.remove(c) for c in L]; D.objects.remove(base); return une(D.objects.new(nombre, me))
def cil(a, b, r, n=64):
    o = torno('c', [(0, 0), (r, 0), (r, (Ve(b) - Ve(a)).length), (0, (Ve(b) - Ve(a)).length)], None, n); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Ve(b) - Ve(a)).to_track_quat('Z', 'Y'); o.location = a; return o


@guarda
def laton(nombre, col=(.80, .52, .20), rug=.27, lineas=(1, 1, 30)):
    """Latón fresado: pasadas finas de la herramienta, tono vivo."""
    n = Nodos(nombre); a = n.ruido(1.6, 4., lineas); b = n.ruido(.10, 5.); return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n.rampa(b, [(.3, [c * .72 for c in col]), (.7, [min(1, c * 1.1) for c in col])]), 'Metallic': 1., 'Roughness': n.mate('ADD', rug * .6, n.mate('MULTIPLY', a, rug * .8)), 'Normal': n.bulto(a, .10, .05)}))
@guarda
def llave_mat(nombre):
    """Hoja de luz: cristal ámbar que brilla más por los bordes; el nodo R la tiñe de rojo cuando falla y V de verde cuando abre."""
    n = Nodos(nombre); R, V, F = (n('ShaderNodeValue') for _ in range(3)); R.name, V.name, F.name = 'R', 'V', 'F'; F.outputs[0].default_value = 1.; c = n('ShaderNodeMix', {0: R, 6: (1., .40, .05, 1), 7: (1., .03, .01, 1)}, data_type='RGBA').outputs[2]; c = n('ShaderNodeMix', {0: V, 6: c, 7: (.10, 1., .28, 1)}, data_type='RGBA').outputs[2]
    u = n('ShaderNodeTexCoord').outputs['UV']; b = n('ShaderNodeSeparateXYZ', {0: u}).outputs[1]; e = n.mate('ADD', .07, n.mate('MULTIPLY', n.mate('POWER', b, 8.), 4.2)); e = n.mate('ADD', e, n.mate('MULTIPLY', n.mate('POWER', n.ruido(.22, 3.), 4.), 1.5)); m = n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': (.25, .09, .01, 1), 'Roughness': .12, 'Coat Weight': 1., 'Emission Color': c, 'Emission Strength': n.mate('MULTIPLY', e, F)})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def testigo(nombre):
    """Piloto de cada perno: rojo si la junta no cuadra, verde si cuadra."""
    n = Nodos(nombre); V, F = n('ShaderNodeValue'), n('ShaderNodeValue'); V.name, F.name = 'V', 'F'; c = n('ShaderNodeMix', {0: V, 6: (1., .025, .01, 1), 7: (.08, 1., .24, 1)}, data_type='RGBA').outputs[2]; m = n.fin(n('ShaderNodeEmission', {0: c, 1: F})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def salida(nombre, col=(1., .80, .52)):
    """La luz del final: una claridad redonda que crece (nodo R) hasta llenarlo todo."""
    n = Nodos(nombre); R, F = n('ShaderNodeValue'), n('ShaderNodeValue'); R.name, F.name = 'R', 'F'; s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}); r = n.mate('SQRT', n.mate('ADD', n.mate('POWER', n.mate('ADD', s.outputs[1], 16.), 2.), n.mate('POWER', n.mate('SUBTRACT', s.outputs[2], 3.), 2.))); e = n.mate('EXPONENT', n.mate('MULTIPLY', -1., n.mate('POWER', n.mate('DIVIDE', r, R), 2.))); m = n.fin(n('ShaderNodeEmission', {0: (*col, 1), 1: n.mate('MULTIPLY', e, F)})); m.cycles.emission_sampling = 'NONE'; return m
def vnodo(m, k, v): m.node_tree.nodes[k].outputs[0].default_value = v


@guarda
def cifra(nombre, img='cifras', cols=7, filas=4):
    """Media ficha del contador: el nodo K dice qué número enseña."""
    n = Nodos(nombre); K = n('ShaderNodeValue'); K.name = 'K'; s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); col = n.mate('FLOORED_MODULO', K, float(cols)); fi = n.mate('FLOOR', n.mate('DIVIDE', n.mate('ADD', K, .01), float(cols))); v = n('ShaderNodeCombineXYZ', {0: n.mate('DIVIDE', n.mate('ADD', s.outputs[0], col), float(cols)), 1: n.mate('SUBTRACT', 1., n.mate('DIVIDE', n.mate('SUBTRACT', n.mate('ADD', fi, 1.), s.outputs[1]), float(filas)))}).outputs[0]
    c = n('ShaderNodeTexImage', {0: v}, image=tex(img)).outputs[0]; b = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .3, 'Coat Weight': .3, 'Emission Color': c, 'Emission Strength': .42}); return n.fin(b)


class Contador:
    """Panel de fichas (como los de los aeropuertos) hecho con matrículas: pon(n, f) — número entero y cuánto ha caído la ficha hacia el siguiente."""
    def __init__(s, c, w, h, M, padre=None):
        s.g = g = vacio('contador', c, padre); caja('caja contador', (0, 1.6, 0), (w + 2.2, 2.4, h + 2.2), M['marco'], .35, g); uv = lambda a, b: [(0, a), (1, a), (1, b), (0, b)]; s.h = h; s.m = [cifra(f'cifra {k}') for k in range(4)]; y = .2
        objeto('arriba', [(-w / 2, y, 0), (w / 2, y, 0), (w / 2, y, h / 2), (-w / 2, y, h / 2)], [(0, 1, 2, 3)], s.m[0], False, g, uv=uv(.5, 1)); objeto('abajo', [(-w / 2, y, -h / 2), (w / 2, y, -h / 2), (w / 2, y, 0), (-w / 2, y, 0)], [(0, 1, 2, 3)], s.m[1], False, g, uv=uv(0, .5)); s.f = vacio('ficha', (0, y - .06, 0), g); s.f.rotation_mode = 'QUATERNION'
        objeto('ficha a', [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], s.m[2], False, s.f, uv=uv(.5, 1)); objeto('ficha b', [(-w / 2, .03, 0), (w / 2, .03, 0), (w / 2, .03, h / 2), (-w / 2, .03, h / 2)], [(0, 1, 2, 3)], s.m[3], False, s.f, uv=uv(.5, 0)); caja('eje contador', (0, y - .12, 0), (w + .6, .14, .22), M['marco'], .05, g)
    def pon(s, n, f):
        for m, k in zip(s.m, (n + 1, n, n, n + 1)): m.node_tree.nodes['K'].outputs[0].default_value = k
        s.f.rotation_quaternion = giro(180 * f ** 1.7, 0, 0) if f < 1 else giro(180, 0, 0)


class Muelles:
    """Los seis muelles en una malla: la hélice se estira y se encoge sin que el hilo cambie de grueso."""
    def __init__(s, mat, n=230, k=8, r=1.95, hilo=.27, v=8.5): s.n, s.k, s.r, s.h = n, k, r, hilo; s.w = 2 * pi * v * np.linspace(0, 1, n); i = np.arange(NP * n * k).reshape(NP, n, k); F = np.stack([i[:, :-1], np.roll(i, -1, 2)[:, :-1], np.roll(i, -1, 2)[:, 1:], i[:, 1:]], -1).reshape(-1, 4); s.o = objeto('muelles', np.zeros((NP * n * k, 3)), F, mat, True); s.o['deforma'] = 1
    def pon(s, H):
        u = np.linspace(0, 1, s.n); L = (ZT - .35 - (H + .3))[:, None]; C = np.stack([PX_[:, None] + s.r * np.cos(s.w)[None], np.broadcast_to(s.r * np.sin(s.w), (NP, s.n)), (H + .3)[:, None] + L * u[None]], -1); R_ = np.broadcast_to(np.stack([np.cos(s.w), np.sin(s.w), 0 * s.w], -1), C.shape); a = np.linspace(0, 2 * pi, s.k, endpoint=False)
        V = C[:, :, None] + s.h * (np.cos(a)[None, None, :, None] * R_[:, :, None] + np.sin(a)[None, None, :, None] * np.array([0, 0, 1.])); s.o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.o.data.update()


def clics27():
    """Los 27 instantes en que salta el contador: cada vez más deprisa."""
    u = np.linspace(0, 1, 27); return T_27 + (FIN27 - .14 - T_27) * (1 - (1 - u) ** 1.75)


def monta_cerradura():
    O = dict(cam=camara(), niebla=(5, 400)); ambiente((.10, .12, .16), .05); M = dict(cuerpo=laton('laton cuerpo', (.62, .40, .16), .34), bombin=laton('laton bombin', (.86, .58, .22), .24), perno=laton('laton perno', (.95, .62, .20), .14, (1, 1, 3)), contra=acero('contraperno', (.70, .72, .75), .12, (1, 1, 6), 1.5, .2), muelle=acero('muelle', (.55, .57, .60), .16, (1, 1, 1), 2.), marco=liso('marco c', (.020, .022, .026), .35, .6, grano=.1)); O['M'] = M
    x0, x1 = -13., 52.; cu = caja('cuerpo', ((x0 + x1) / 2, 10., 2.), (x1 - x0, 20., 79.), None, 0); nb = [cil((x0 - 2, 0, 1), (x1 + 2, 0, 1), 11.03, 96)] + [cil((p, 0, 6), (p, 0, ZT), RP + .14) for p in PX_]; O['cuerpo'] = resta('cuerpo c', cu, nb, M['cuerpo'])
    bo = cil((x0, 0, 1), (x1, 0, 1), 10.94, 96); co = [caja('medio', (20, -15, 1), (90, 30, 40), None, 0), caja('canal', (19, 0, 1.9), (90, 2.9, 13.4), None, 0)] + [cil((p, 0, 0), (p, 0, 14), RP + .14) for p in PX_]; O['g'] = g = vacio('bombin', (0, 0, 1)); g.rotation_mode = 'QUATERNION'; q = resta('bombin c', bo, co, M['bombin']); une(q, g); q.location = (0, 0, -1)
    # pernos, contrapernos y muelles
    O['p'], O['d'], O['t'] = [], [], []; b = .35; O['m'] = Muelles(M['muelle'])
    for i, (p, l) in enumerate(zip(PX_, LA)):
        k = torno('perno', [(0, 0), (1.0, 0), (RP - .05, 1.55), (RP, 1.75), (RP, l - b), (RP - b, l), (0, l)], M['perno'], 48, g, 30); O['p'].append(k); r = torno('anillo', [(RP, l * .55), (RP + .03, l * .55), (RP + .03, l * .55 + .35), (RP, l * .55 + .35)], M['marco'], 48, k); d = torno('contra', [(0, 0), (RP - b, 0), (RP, b), (RP, LD * .36), (RP - .55, LD * .42), (RP - .55, LD * .62), (RP, LD * .68), (RP, LD - b), (RP - b, LD), (0, LD)], M['contra'], 48, None, 30); d.location = (p, 0, 0); O['d'].append(d)
        pass
        te = testigo(f'testigo {i}'); O['t'].append(te); cajas(f'luz {i}', [(p - 3.62, -.10, S, 1.35, .22, .34, 0), (p + 3.62, -.10, S, 1.35, .22, .34, 0)], [te])
    O['err'] = [caja(f'error {i}', (0, 0, 0), (1, 1, 1), luz_mat('error', (1., .05, .02), 14.), 0) for i in range(NP)]
    # la llave: una hoja de luz que sale de un agente
    n = len(U); O['lk'] = k = objeto('llave', np.zeros((n * 4, 3)), [(a + s * n, a + 1 + s * n, a + 1 + t_ * n, a + t_ * n) for s, t_ in ((0, 1), (1, 3), (3, 2), (2, 0)) for a in range(n - 1)], llave_mat('llave'), True, g, uv=np.c_[np.tile(np.linspace(0, 1, n), 4), np.repeat([0., 1., 0., 1.], n)], afilado=30); k['deforma'] = 1
    a = agente_malla('portador', AMBAR, False, 22.); a.rotation_mode = 'QUATERNION'; a.rotation_quaternion = giro(0, 0, -90); O['ag'] = a; e = agente_malla('tallador', (1., .62, .22), False, 24.); O['ta'] = [e, une(D.objects.new('tallador2', e.data))]; [setattr(o, 'rotation_mode', 'QUATERNION') for o in O['ta']]; O['r'] = Rayos(2, (1., .72, .35), 9.)
    O['ch'] = []; r = np.random.default_rng(4)
    for i, (a_, b_, s_, f_) in enumerate(IN[:9]):                                                         # virutas de cada tallado
        m = s_ + (f_ - s_) * .34; n_ = 240 if i == 0 else 130 if i == 1 else 46; u_ = np.sort(r.uniform(0, 1, n_)); D_ = -62. if i == 0 else -30.; P = np.stack([D_ + u_ * 46, -1.3 + 0 * u_, 5. + r.uniform(-1, 2, n_)], -1); V = np.stack([r.normal(0, 22, n_), -abs(r.normal(18, 16, n_)), r.uniform(5, 62, n_)], -1); O['ch'].append(Chispas(f'viruta {i}', n_, emite('chispa', (1., .42, .10), 95.), (m + (f_ - m) * u_, P), V, r.gamma(3., .11, n_) + .08, g=-170., grosor=.085, largo=.25, freno=2.))
    O['scan'] = objeto('lector', [(0, -3.4, -6), (0, 1.2, -6), (0, 1.2, 24), (0, -3.4, 24)], [(0, 1, 2, 3)], luz_mat('lector', (1., .60, .20), 4.), False); O['scan2'] = caja('lector raya', (0, -3.3, 9), (.16, .16, 31), luz_mat('lector r', (1., .70, .35), 40.), 0)
    O['cartel'] = cartel('paso 3', 'paso3', 44, 12.1, nx=520); O['cch'] = Chispas('chispas 3', 150, emite('chispa', (1., .42, .10), 95.), *_ab(150, T_P3, (20, -1.4, -25.), 22, 6, 62), g=-260., grosor=.075, largo=.2, freno=2.2)
    O['cont'] = Contador((20, -3., 70), 27, 22.85, M); O['clics'] = clics27(); O['s23'] = cartel('23 s', 'seg23', 21, 8.9, nx=300); O['c23'] = Chispas('chispas 23', 110, emite('chispa', (1., .42, .10), 95.), *_ab(110, T_23, (20, -3.2, 50), 10.5, 4.4, 55), g=-260., grosor=.075, largo=.2, freno=2.2); O['paso4'] = cartel('paso 4', 'paso4', 44, 12.1, nx=520); O['c4'] = Chispas('chispas 4', 170, emite('chispa', (1., .42, .10), 95.), *_ab(170, T_P4, (20, -2.6, -25.), 22, 6, 66), g=-260., grosor=.075, largo=.2, freno=2.2); O['cont'].g.rotation_euler = (0, 0, 0)
    O['l1'] = area('clave', (-36, -62, 74), (18, 0, 8), 16, 0, (1., .94, .84), 34); O['l2'] = area('contra c', (86, -18, 46), (20, 0, 10), 10, 0, FRIO, 46); O['l3'] = area('bajo', (16, -60, -46), (18, 0, 4), 12, 0, (1., .62, .30), 50); O['l4'] = punto('llave luz', (0, -4, 4), 0, (1., .48, .10), 3.); panel('pc3', (20, -150, 24), (20, 0, 8), 60, 130, (1., .96, .90), .42); panel('pc1', (-50, -70, 40), (20, 0, 5), 18, 80, (1., .95, .88), 1.3); panel('pc2', (90, -60, 30), (20, 0, 5), 14, 80, FRIO, 1.0); return O


def _ab(n, t0, c, hw, hh, v): import puertas; return puertas._abanico_v(n, t0, c, hw, hh, v, 3)


CAMK = [(18.05, (-58, -1.2, 2.6, 30, .4, 4, 62, 30)), (18.15, (-34, -3.0, 3.0, 30, .3, 5, 66, 20)), (18.27, (-12, -19, 6, 24, 0, 5, 64, 6)), (18.42, (6, -55, 6, 18, 0, .5, 58, 0)), (18.85, (13, -64, 7, 19, 0, 1.5, 55, 0)), (19.5, (15, -58, 10, 20, 0, 6, 50, 0)), (20.0, (4, -42, 14, 8, 0, 10, 50, 3)), (20.5, (0, -36, 15, 4, 0, 10.5, 50, 3)), (21.1, (18, -33, 16, 20, 0, 11, 50, 0)), (21.72, (38, -34, 16, 34, 0, 11, 50, -4)), (22.02, (2, -41, 15, -10, 0, 7, 52, 2)), (22.32, (-34, -30, 13, -36, 0, 5, 50, 5)), (22.72, (-22, -29, 11, -24, 0, 5, 50, 0)), (23.12, (10, -37, 12, 16, 0, 9, 52, -3)), (23.58, (24, -46, 15, 22, 0, 11, 52, -2)), (24.05, (10, -78, 34, 14, 0, 28, 54, 0)), (24.7, (4, -84, 40, 16, 0, 35, 54, 1.5)), (25.9, (27, -80, 38, 19, 0, 37, 54, -1.5)), (26.45, (28, -84, 42, 20, 0, 39, 54, 0)), (27.05, (15, -124, 54, 18, 20, 42, 58, 5)), (27.42, (14, -112, 51, 18, 0, 43, 56, 4)), (27.95, (22, -92, 47, 20, 0, 41, 54, 0)), (28.42, (30, -78, 20, 20, 0, 12, 54, -3)), (28.84, (26, -62, -6, 20, 0, -17, 54, -2)), (29.3, (18, -56, 0, 18, 0, -7, 52, 1)), (29.75, (8, -46, 9, 15, 0, 2, 52, 4)), (30.05, (1, -38, 9, 12, 0, 3, 52, 6)), (30.24, (-20, -28, 7, 12, 0, 3, 58, 14)), (30.37, (-27, -20, 4.4, 20, -12, 3, 66, 20)), (30.47, (4, -17.5, 3.8, 70, -16, 3.2, 74, 8)), (30.58, (62, -17, 3.4, 130, -16.5, 3.2, 82, 0))]


def pon_cerradura(O, t):
    D, C, c, n = donde(t); z = perfil(C); k = len(U); y = 1.15; V = np.empty((4 * k, 3)); x = U + D
    for i, (yy, zz) in enumerate(((-y, None), (-y, z), (y, None), (y, z))): V[i * k:(i + 1) * k] = np.stack([x, np.full(k, yy), (np.full(k, -4.4) if zz is None else np.maximum(zz, -4.3))], -1)
    V[:, 2] -= 1; O['lk'].hide_render = O['ag'].hide_render = t < 18.42; O['lk'].data.vertices.foreach_set('co', V.astype(np.float32).ravel()); O['lk'].data.update(); gi = 78 * sm(t, T_GIRA, T_GIRA + .16); s_ = pista(t, [(30.16, (-15.5, 0, 1.6)), (30.26, (-20, -14, 3)), (30.36, (4, -17.5, 3.4)), (30.46, (44, -18, 3.4)), (30.58, (130, -18, 3.4))]); O['ag'].location = tuple(s_) if t > 30.16 else (D - 15.5, 0, 1.6); O['ag'].scale = (mez(7.4, 4.2, sm(t, 30.16, 30.3)),) * 3; O['ag'].rotation_quaternion = giro(gi, 0, 0) @ giro(0, 0, -90); O['g'].rotation_quaternion = giro(gi, 0, 0)
    A = apoyo(D, C); J = A + LA; dentro = D > -.05; ok = (np.abs(J - S) < .12) & dentro; todo = bool(ok.all()); tt = next((t - b for a, b, s, f in IN if b <= t < s + .25), 9.); gf = math.exp(-max(0, tt) / .30) if tt < 9 else 0.
    HM = np.zeros(NP)
    for i in range(NP):
        O['p'][i].location = (PX_[i], 0, A[i] - 1); O['d'][i].location.z = J[i] + .03; h = J[i] + LD + .05; HM[i] = h; vnodo(O['t'][i], 'V', 1. if ok[i] else 0.); vnodo(O['t'][i], 'F', (7. if ok[i] else 3.5 + 26 * gf) if dentro else 1.2)
        e = O['err'][i]; v = J[i] - S; ver = dentro and not ok[i] and abs(v) > .1 and (n > 0 or O['lee'](t) > PX_[i]); e.hide_render = not ver; e.location = (PX_[i], -RP - .35, S + v / 2); e.scale = (.62, .16, max(.05, abs(v)))
    O['m'].pon(HM); m = O['lk'].data.materials[0]; vnodo(m, 'R', 0. if todo or not dentro else .85 * gf); vnodo(m, 'V', sm(t, FIN27, FIN27 + .12)); vnodo(m, 'F', 1. + 1.6 * gf)
    X = O['lee'](t); si = -9 < X < 47; O['scan'].hide_render = O['scan2'].hide_render = not si; O['scan'].location.x = O['scan2'].location.x = X
    # talladores: siguen el corte con su rayo
    pu = D + 2 + 46 * max(c, 0); al = float(np.interp(pu - D, U, z)); ap = sm(t, 21.35, 21.98); B = []
    for i, (o, l) in enumerate(zip(O['ta'], (-1, 1))): q = Ve((pu + l * 8 * (1 if t < 24.25 else .7) + 2 * sen(t * 5 + i), -7 - 3 * i, al + 15 + 2 * sen(t * 6 + 2 * i))) if t > 21.35 else Ve((-60, -20, 30)); q = Ve((-58 - 16 * i, -60, 46 + 18 * i)).lerp(q, ap); q = q.lerp(Ve((-60 + 90 * i, -30, 70)), sm(t, FIN27, FIN27 + .5)); o.location = q; o.scale = (1.9,) * 3; o.rotation_quaternion = (Ve((pu, 0, al)) - q).to_track_quat('Y', 'Z'); o.hide_render = ap <= 0; B.append(tuple(q + (Ve((pu, 0, al)) - q).normalized() * 2))
    O['r'].pon(B, [(pu, -1.2, al)] * 2, (.16 + .05 * sen(t * 190)) if 0 < c < 1 else 0.); [h_.pon(t) for h_ in O['ch']]
    te = golpe_c(O['cartel'], t, T_P3, (20, -1.0, -25.), 40); O['cch'].pon(t)
    cl = O['clics']; n27 = int((t >= cl).sum()); f = limita((t - cl[n27 - 1]) / .085) if n27 else 1.; O['cont'].pon(max(0, n27 - 1), f) if n27 else O['cont'].pon(0, 1.); O['cont'].pon(n27 - 1 if f < 1 else n27, f if f < 1 else 0.); b = frena((t - 23.72) / .42); O['cont'].g.location = (20, -3., 140 - 69 * b); t2 = golpe_c(O['s23'], t, T_23, (20, -3.2, 50), 40); O['c23'].pon(t); t3 = golpe_c(O['paso4'], t, T_P4, (20, -2.4, -25.), 40); O['c4'].pon(t); te = max(te, .7 * t2, 1.15 * t3)
    vnodo(O['luz f'], 'R', mez(8., 620., sm(t, 30.28, 30.56) ** 2.)); vnodo(O['luz f'], 'F', 9 * sm(t, 30.2, 30.36)); on = sm(t, 18.06, 18.24) * (1 - .6 * sm(t, 30.42, 30.56)); O['l1'].data.energy = 4.2e4 * on; O['l2'].data.energy = 2.6e4 * on; O['l3'].data.energy = 1.1e4 * on; O['l4'].location = (D + 24, -5, 5); O['l4'].data.energy = 700 * on * (1 + 1.2 * gf)
    v = pista(t, CAMK); p, q = Ve(v[:3]), Ve(v[3:6]); tr = te + .25 * gf * (t < 24); p += Ve((tr * sen(t * 97), 0, tr * cos_(t * 83))); enfoca(O['cam'], p, q, float(v[6]), max(3., (q - p).length), 2.4, float(v[7])); O['cam'].data.clip_start = .05


def golpe_c(o, t, t0, base, alto): import puertas; return puertas.golpe_v(o, t, t0, base, alto)
def repite(O):
    """Copias de toda la cerradura (misma animación) al fondo y a los lados."""
    c = D.collections.new('cerradura'); [c.objects.link(o) for o in [O['cuerpo'], O['g'], *O['g'].children_recursive, *O['d'], O['m'].o] + [o for o in D.objects if o.name.startswith('luz ')]]; r = np.random.default_rng(6); O['copias'] = []; O['luz f'] = salida('salida'); objeto('salida', [(420, -1400, -1400), (420, 1400, -1400), (420, 1400, 1400), (420, -1400, 1400)], [(0, 1, 2, 3)], O['luz f'], False)
    for k, y in enumerate((105, 215, 340)):
        for i in range(-2 - k, 3 + k):
            for j in range(-2 - k, 3 + k):
                e = vacio('copia', (i * 92 + (j % 2) * 46 + 8, y + r.uniform(-14, 14), j * 92 + 4 + (i % 2) * 22)); e.instance_type = 'COLLECTION'; e.instance_collection = c; O['copias'].append(e)


def _monta(): O = monta_cerradura(); repite(O); O['lee'] = lambda t: -10 + 58 * sm(t, 20.32, 21.80) if t < 22 else -99.; return O


ESC = dict(cerradura=(_monta, pon_cerradura))
