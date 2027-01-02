"""Escena «archivo» (32,40–39,85 s): una nave inmensa de cajones de denuncias. Se abren en ola, de cada uno sale la hoja, una luz la lee y su COPIA (de luz) se va; el original vuelve al cajón. Las copias escriben «+100».
Al fondo, el contador de días llega a 12 y salta la alarma; cae la palanca y la nave se apaga por tramos hasta el negro. 1 unidad = 10 cm; la nave va hacia +y."""
from comun import *
from plan import *
from puertas import EnjV, golpe_v, _abanico_v
from ciudad import _abanico
from cerradura import Contador, vnodo
XC, CW, CH, NF, NC = 17., 12., 6.2, 13, 23                                                    # pared de cajones en x = ±17; celda 12×6,2; 13 filas, 23 columnas por lado
Y0, YF = -14., 262.                                                                          # primera columna; pared del fondo
TECHO = NF * CH + 14
MAPA = [".......##...###...###", "...#....#..#...#.#...#", "...#....#..#...#.#...#", ".#####..#..#...#.#...#", "...#....#..#...#.#...#", "...#....#..#...#.#...#", ".......###..###...###."]


def cajon(M):
    """Cajón de archivador: frente con tirador y etiqueta, costados y carpetas dentro; el frente mira a −x y el origen está en el centro del frente."""
    f = CW - .5, CH - .45; L = [caja('frente', (.35, 0, 0), (.7, f[0], f[1]), M['frente'], .14), caja('tirador', (-.55, 0, -1.25), (.35, 4.2, .45), M['cromo'], .12), caja('t1', (-.2, -1.9, -1.25), (.6, .35, .35), M['cromo'], .08), caja('t2', (-.2, 1.9, -1.25), (.6, .35, .35), M['cromo'], .08), caja('porta', (-.06, 0, .95), (.16, 5.6, 1.95), M['cromo'], .05)]
    L.append(objeto('etiqueta', [(-.16, 2.6, .2), (-.16, -2.6, .2), (-.16, -2.6, 1.72), (-.16, 2.6, 1.72)], [(0, 1, 2, 3)], M['etq'], False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])); L += [caja('lado', (6.5, s * (f[0] / 2 - .5), -.5), (12, .18, f[1] - 1.4), M['dentro'], 0) for s in (-1, 1)]; L.append(caja('fondo', (6.5, 0, -2.3), (12, f[0] - 1, .15), M['dentro'], 0))
    r = np.random.default_rng(4); L += [caja('carpeta', (1.6 + k * .78, 0, -.15 + r.uniform(-.1, .1)), (.34, f[0] - 1.7, 3.7), M['cart' + '12'[k % 2]], .04) for k in range(13)]; L += [caja('lengua', (1.6 + k * .78, -3.4 + (k * 2.3) % 6.8, 1.9), (.30, 2., .7), M['papel'], .03) for k in range(13)]; return une_mallas('cajon', L)


@guarda
def papel(nombre, img='hoja'):
    n = Nodos(nombre); c = n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex(img)).outputs[0]; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .6, 'Emission Color': c, 'Emission Strength': .25}))
@guarda
def holo(nombre, img='hoja_m', col=(1., .46, .10)):
    """La copia: una hoja de luz ámbar, con sus renglones."""
    n = Nodos(nombre); a = n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex(img, False)).outputs[0]; F = n('ShaderNodeValue'); F.name = 'F'; F.outputs[0].default_value = 1.; m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeEmission', {0: (*col, 1), 1: n.mate('MULTIPLY', F, n.mate('ADD', .30, n.mate('MULTIPLY', a, 7.5)))}).outputs[0], 1: n('ShaderNodeBsdfTransparent', {0: (.35, .30, .26, 1)}).outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m


class Hojas:
    """n hojas de w×h en una sola malla: pon(C, R, U, escala) — centro, vector derecha y vector arriba de cada una (escala 0 = no está)."""
    def __init__(s, n, w, h, mat, nombre):
        s.n, s.w, s.h = n, w / 2, h / 2; s.o = objeto(nombre, np.zeros((n * 4, 3)), np.arange(n * 4).reshape(n, 4), mat, False, uv=np.tile([(0, 0), (1, 0), (1, 1), (0, 1)], (n, 1))); s.o['deforma'] = 1; s.o.visible_shadow = False
    def pon(s, C, Rg, U, e):
        e = np.asarray(e, float)[:, None]; s.o.hide_render = not (e > 1e-4).any(); a, b = Rg * s.w * e, U * s.h * e; V = np.stack([C - a - b, C + a - b, C + a + b, C - a + b], 1); s.o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.o.data.update()


def monta_archivo():
    O = dict(cam=camara(), niebla=(5, 500)); ambiente((.06, .09, .16), .05); M = dict(frente=liso('frente', (.030, .042, .062), .30, .35, grano=.10, esc=.5, var=.25), cromo=acero('cromo a', (.74, .75, .77), .16, (1, 1, 10), 1.2, .2), dentro=liso('dentro', (.05, .055, .065), .5, .3), cart1=liso('cart1', (.62, .46, .26), .75), cart2=liso('cart2', (.52, .38, .21), .75), papel=liso('papel c', (.82, .82, .78), .7), etq=papel('etiqueta a', 'denuncias'), viga=liso('viga a', (.018, .022, .030), .4, .5), marco=liso('marco c', (.020, .022, .026), .35, .6, grano=.1), rojo=liso('rojo', (.55, .015, .01), .28, Coat_Weight=1.), cobre=liso('cobre a', (.93, .46, .25), .20, 1., grano=.08)); O['M'] = M
    b = cajon(M); O['c'] = []; r = np.random.default_rng(21); Q = []
    for l in (-1, 1):
        for i in range(NC):
            for j in range(NF): o = une(D.objects.new('cajon', b.data)); p = Ve((l * XC, Y0 + i * CW + CW / 2, j * CH + CH / 2 + .6)); o.location = p; o.rotation_euler = (0, 0, 0 if l > 0 else pi); O['c'].append(o); Q.append((l, p.x, p.y, p.z))
    D.objects.remove(b); Q = np.array(Q); O['Q'] = Q; C = []
    for l in (-1, 1):                                                                        # mueble: fondo negro, montantes, baldas y cornisa
        C += [(l * (XC + 15), (Y0 + YF) / 2, NF * CH / 2, 2, YF - Y0, NF * CH + 2, 0)] + [(l * (XC + 6), Y0 + i * CW, NF * CH / 2 + .3, 13, .42, NF * CH + .6, 0) for i in range(NC + 1)] + [(l * (XC + 6), (Y0 + YF) / 2, j * CH + .55, 13, YF - Y0, .36, 0) for j in range(NF + 1)] + [(l * (XC + 5), (Y0 + YF) / 2, NF * CH + 2.2, 13, YF - Y0, 3, 0)]
    cajas('mueble', C, [M['viga']]); objeto('suelo a', [(-XC - 1, -130, 0), (XC + 1, -130, 0), (XC + 1, YF, 0), (-XC - 1, YF, 0)], [(0, 1, 2, 3)], liso('suelo a', (.014, .017, .024), .10, .2), False); objeto('techo', [(-60, -130, TECHO + 3), (60, -130, TECHO + 3), (60, YF, TECHO + 3), (-60, YF, TECHO + 3)], [(0, 3, 2, 1)], M['viga'], False)
    cajas('pared fondo', [(0, YF + 1.5, TECHO / 2, 120, 3, TECHO + 4, 0)], [acero('muro f', (.085, .10, .125), .34, (1, 1, 26), .25)])
    # luces del techo por tramos (se apagarán una a una)
    O['b'] = []
    for k in range(9): y = Y0 + 16 + k * 30.; m = luz_mat(f'banco {k}', (.80, .90, 1.), 10.); cajas(f'banco {k}', [(x, y, TECHO + .6, 2.2, 22, .6, 0) for x in (-9, 9)], [m]); a = area(f'tramo {k}', (0, y, TECHO - 1), (0, y, 0), 26, 0, (.80, .90, 1.), 22); g = [caja('zocalo luz', (l * (XC - .5), y, .25), (.18, 27, .18), m, 0) for l in (-1, 1)]; O['b'].append((m, a))
    # carteles
    O['p5'] = cartel('paso 5', 'paso5', 29, 7.98, nx=520); O['c5'] = Chispas('chispas 5', 150, emite('chispa', (1., .42, .10), 95.), *_abanico(150, T_P5, (0, 5, .4), 14.5, 4, 46), g=-190., grosor=.06, largo=.15, suelo=.1, freno=2.4)
    O['dias'] = cartel('dias', 'dias2', 17, 7.2, nx=300); O['cd'] = Chispas('chispas d', 130, emite('chispa', (1., .42, .10), 95.), *_abanico_v(130, T_DIAS, (0, YF - 2.2, 20.5), 8.5, 3.6, 40), g=-190., grosor=.055, largo=.15, freno=2.2)
    O['cont'] = k = Contador((0, YF - 2.4, 34.5), 19.5, 16.5, M)
    # alarma: cúpula roja en su jaula, con el foco que gira dentro
    O['al'] = g = vacio('alarma', (0, YF - 4.4, 51.5)); torno('base al', [(0, 0), (4.6, 0), (4.6, 1.1), (3.9, 1.5), (0, 1.5)], M['cromo'], 48, g).location = (0, 0, -4.4); O['cup'] = m = luz_mat('cupula', (1., .03, .012), .25); torno('cupula', [(3.4, -3), (3.4, .6), (3.0, 2.0), (1.9, 3.1), (0, 3.6)], liso('vidrio rojo', (.30, .004, .003), .12, Transmission_Weight=.6, Coat_Weight=1.), 48, g); torno('bombilla', [(0, -2.6), (1.5, -2.2), (1.7, 0), (1.1, 1.7), (0, 2.1)], m, 32, g); [tubo('jaula', [(3.75 * cos_(a) * s, 3.75 * sen(a) * s, z) for s, z in ((1, -3), (1, .8), (.84, 2.5), (.5, 3.7), (0, 4.1))], .16, M['cromo'], g) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]; O['haz'] = [foco(f'haz {k}', (0, YF - 4.4, 51.5), (0, 0, 40), 0, (1., .04, .015), 64, 1.2, .8) for k in range(2)]; O['ralo'] = punto('resplandor rojo', (0, YF - 12, 48), 0, (1., .05, .02), 6.)
    # interruptor general: dos cuchillas de cobre con mango rojo, en su pilar; mira a +y
    O['pil'] = g = vacio('pilar', (6.4, 240, 0)); caja('pilar', (0, -1.2, 15), (9, 1.6, 31), M['marco'], .2, g); caja('losa', (0, -.15, 25.5), (8, .6, 14.5), liso('porcelana', (.70, .71, .70), .18, Coat_Weight=1.), .2, g); [caja('mordaza', (x, .7, z), (1.1, 1.6, 1.5), M['cobre'], .12, g) for x in (-2, 2) for z in (21, 30)]; O['pal'] = p = vacio('palanca', (0, 1.1, 21), g); p.rotation_mode = 'QUATERNION'; [caja('cuchilla', (x, 0, 4.6), (.35, 1.5, 9.6), M['cobre'], .08, p) for x in (-2, 2)]; caja('puente', (0, .1, 9.6), (5.2, .9, .9), M['marco'], .15, p); cilindro('mango', (0, .4, 9.6), (0, 5.2, 9.6), .85, M['rojo'], p, 32, .3); O['ps'] = Chispas('arco', 170, emite('chispa', (1., .42, .10), 95.), *_arco(170, T_PALANCA), g=-190., grosor=.055, largo=.14, freno=1.8); O['lp'] = area('luz palanca', (-4, 254, 40), (6.4, 241, 26), 6, 0, (1., .93, .84)); O['fl'] = punto('fogonazo', (6.4, 243, 30), 0, (.65, .80, 1.), 1.)
    # qué cajones copian: cerca de la altura a la que vuela el dron
    k = np.nonzero((Q[:, 3] > 9) & (Q[:, 3] < 62) & (Q[:, 2] > 8) & (Q[:, 2] < 150))[0]; k = r.permutation(k)[:132]; k = k[np.argsort(Q[k, 2])]; O['k'] = k; n = len(k); O['n'] = n; u = (Q[k, 2] - 8) / 142; O['t'] = 32.70 + .44 * u + r.uniform(0, .14, n); O['ab'] = np.zeros(len(Q)); ex = np.setdiff1d(np.arange(len(Q)), k); ex = r.permutation(ex[~((Q[ex, 2] > 50) & (Q[ex, 2] < 128) & (Q[ex, 3] > 12) & (Q[ex, 3] < 56))])[:150]; O['ex'] = ex; O['tx'] = 32.9 + 2.3 * (Q[ex, 2] - Y0) / (YF - Y0) + r.uniform(0, .5, 150)
    cel = [(x, y) for y, f in enumerate(MAPA) for x, c in enumerate(f) if c == '#']; G = np.array(cel, float); G[:, 0] = (G[:, 0] - 10) * 1.06; G[:, 1] = (3 - G[:, 1]) * 1.43; G = np.repeat(G, 3, 0); G = np.c_[G[:, 0], np.tile([0., 1.4, 2.8], len(cel)), G[:, 1]]; i = r.permutation(len(G))[:n] if len(G) >= n else r.integers(0, len(G), n); i = np.sort(np.r_[np.arange(0, len(G), 3), r.permutation(np.setdiff1d(np.arange(len(G)), np.arange(0, len(G), 3)))][:n]); O['G'] = G[r.permutation(i)]; O['orig'] = Hojas(n, 5., 6.7, papel('papel d'), 'originales'); O['cop'] = Hojas(n, 5., 6.7, holo('copia'), 'copias'); O['fa'] = r.uniform(0, 6.28, n); O['bar'] = Rayos(n, (1., .62, .25), 5., 'lector a')
    na = 30; O['e'] = EnjV(na, .9, 8, .010, .15, 5.); O['na'] = na; i = np.arange(na); co, fi = i // 2 % 5, i // 10; O['fx'] = (co - 2) * 3.5 + r.uniform(-.45, .45, na) + np.where(fi % 2, .9, -.5); O['fz'] = np.where(i % 2, 1., -1.) * (6.8 + 3. * fi + r.uniform(-.3, .3, na)); O['la'] = -2. + 4. * ((co * 2 + fi) % 5) + r.uniform(-.8, .8, na); O['fp'] = r.uniform(0, 6.28, na); O['lz'] = punto('ambar a', (0, 0, 34), 0, AMBAR, 8.); return O


def _arco(n, t0): r = np.random.default_rng(9); V = np.stack([r.normal(0, 16, n), np.abs(r.normal(14, 12, n)), r.normal(8, 17, n)], -1); return (t0 - .01 + r.uniform(0, .05, n), np.stack([6.4 + r.choice([-2, 2], n), np.full(n, 241.6), 30 + r.uniform(-.8, .8, n)], -1)), V, r.gamma(3., .14, n) + .1


CAMR = [(32.34, (0, -70, 38, 0, 14, 10, 88, 4)), (32.50, (0, -25, 38, 0, 6, 0, 66, 0)), (32.62, (0, -20, 36, 0, 9, 2, 64, -1)), (32.84, (-1, -10, 29, 0, 36, 20, 68, -4)), (33.15, (-5, 6, 24, 2, 52, 29, 76, -9)), (33.55, (2, 34, 29, 0, 96, 33, 70, 5)), (33.90, (1, 56, 33, 0, 94, 34.3, 60, 2)), (34.40, (-1, 64, 33.6, 0, 94, 34.3, 57, -2)), (34.74, (4, 77, 31, 13, 106, 32, 60, 7)), (35.04, (4, 113, 31, 4, 170, 33, 74, 9)), (35.42, (0, 186, 33, 0, YF, 37, 64, 0)), (35.80, (1, 211, 36, 0, YF, 39, 56, 2)), (36.20, (-2, 219, 38, 0, YF, 42, 56, -2)), (36.68, (0, 226, 36, 0, YF, 36, 52, 0)), (37.02, (1, 228, 32, 0, YF, 30, 52, 1)), (37.50, (-3, 226, 33, 0, YF, 33, 54, -2)), (37.88, (-7, 238, 33, 4, 262, 33, 62, -9)), (38.18, (-8, 251, 32.5, 17, 258, 31, 70, -12)), (38.45, (-5, 256.5, 32, 9, 236, 29, 70, -7)), (38.80, (-1.5, 257.5, 31.5, 4.2, 226, 29, 66, -1)), (39.20, (-.5, 257, 31, 3.6, 226, 30, 64, 1)), (39.85, (.5, 255.5, 30.5, 3, 226, 31, 62, 2))]


def pon_archivo(O, t):
    Q, k, n = O['Q'], O['k'], O['n']; ab = np.zeros(len(Q)); e = t - O['t']; ab[k] = np.where(e > 0, 1 - (1 - np.clip(e / .20, 0, 1)) ** 3, 0) * (1 - _s(e, .74, .96)); x = t - O['tx']; ab[O['ex']] = np.where(x > 0, 1 - (1 - np.clip(x / .22, 0, 1)) ** 3, 0) * (1 - _s(x, 1.3, 1.7)) * .8
    for i, o in enumerate(O['c']): q = Q[i, 1] - Q[i, 0] * 6.6 * ab[i]; o.location.x = q
    # la hoja sube, se lee y vuelve; su copia se va
    l = Q[k, 0]; B = np.stack([Q[k, 1] - l * (3.4 * np.minimum(ab[k], 1) + 1.), Q[k, 2], Q[k, 3]], -1); su = _s(e, .10, .28) * (1 - _s(e, .54, .74)); Cu = B + np.array([0, 0, 1.]) * (su * 6.1)[:, None]; R0 = np.stack([0 * l, -l * 0 + 1., 0 * l], -1) * np.where(l > 0, -1, 1)[:, None]; U0 = np.tile([0., 0, 1.], (n, 1)); O['orig'].pon(Cu, R0, U0, np.where((e > .08) & (e < .76), 1., 0.)); z = np.clip((e - .26) / .15, 0, 1); w = np.where((z > 0) & (z < 1), .09, 0.); a = Cu + np.stack([-l * .15, 0 * l - 2.7, 3.4 - 6.8 * z], -1); O['bar'].pon(a, a + np.array([0, 5.4, 0]), w)
    sal = O['t'] + .40; fig = np.array([0, 94., 34.3]) + O['G']; u = np.clip((t - sal) / np.maximum(.30, T_CIEN - .02 - sal), 0, 1); u = u * u * (3 - 2 * u); arc = np.sin(pi * u)[:, None] * np.stack([-l * 3, 0 * l, 5 * np.sin(O['fa'])], -1); S = Cu * (1 - u)[:, None] + fig * u[:, None] + arc; v = np.clip(t - 34.62 - .22 * (O['G'][:, 0] / 22 + .5), 0, 9); gx = O['fa'] + v * 5; ya = 94 + O['G'][:, 1] + 30 * v + 210 * v ** 2; ra = 3.2 + 1.2 * np.sin(O['fa'] * 3); w1 = _s(v, 0., .45); S = S * (1 - w1)[:, None] + np.stack([ra * np.cos(gx), 0 * v, 34 + ra * np.sin(gx)], -1) * w1[:, None]; S[:, 1] = np.where(v > 0, ya, S[:, 1])
    es = np.where(t > sal - .1, 1., 0.) * (1 - .81 * _s(u, .25, 1.)) * (1 + 1.2 * w1) * (S[:, 1] < 300); g = (1 - u) * np.where(l > 0, -1., 1.); Rg = R0 * (1 - u)[:, None] + np.array([1., 0, 0]) * u[:, None]; Rg /= np.maximum(np.linalg.norm(Rg, axis=1, keepdims=True), 1e-6); O['cop'].pon(S, Rg, U0, es); nodo(D.materials['copia'], 'F', 1. + 1.3 * math.exp(-max(0, t - T_CIEN) / .12) * (t > T_CIEN))
    # agentes: escoltan las copias por delante del dron
    v = pista(t, CAMR)
    def f(q):
        y = pista(q, [(32.3, -60.), (32.7, 10.), (33.3, 70.), (33.9, 90.), (34.6, 93.), (35.0, 165.), (35.4, 330.), (35.6, 420.)]); c = 1. + .30 * sm(q, 33.45, 33.85) * (1 - sm(q, 34.62, 34.9)); return np.stack([O['fx'] + .45 * np.sin(q * 2.3 + O['fp']), y + O['la'] * .55, 34 + O['fz'] * c + .5 * np.sin(q * 2.9 + 2 * O['fp'])], -1)          # dos bandadas, por encima y por debajo de las copias: ni rozan los cajones abiertos ni cruzan la cifra
    P = O['e'].pon(t, f, np.array([0, 1., 0]), viva=np.full(O['na'], t < 35.5)); O['lz'].location = (0, float(P[:, 1].mean()), 36); O['lz'].data.energy = 9000 * (t < 35.4)
    # carteles, días y alarma
    te = golpe(O['p5'], t, T_P5, (0, 5, .35), 30); O['c5'].pon(t); D_ = T_DIAS0 + (T_ALARMA - .06 - T_DIAS0) * (1 - (1 - np.linspace(0, 1, 12)) ** 1.5); m = int((t >= D_).sum()); q = limita((t - D_[m - 1]) / .07) if m else 1.; O['cont'].pon(max(0, m - 1), q) if q < 1 else O['cont'].pon(m, 0.); t2 = golpe_v(O['dias'], t, T_DIAS, (0, YF - 2.2, 20.5), 30); O['cd'].pon(t)
    al = (t > T_ALARMA) * 1. * (t < T_PALANCA + .02); la = al * (.35 + .65 * (.5 + .5 * cos_(2 * pi * 1.25 * (t - T_ALARMA))) ** 2); luz(O['cup'], .25 + 34 * la); O['ralo'].data.energy = 8.5e4 * la; an = 2 * pi * 1.25 * (t - T_ALARMA)
    [setattr(o, 'hide_render', t < 34.9) for o in O['cont'].g.children_recursive]
    for j, h in enumerate(O['haz']): h.data.energy = 2.4e6 * al; h.rotation_mode = 'QUATERNION'; h.rotation_quaternion = Ve((sen(an + pi * j), -abs(cos_(an + pi * j)) - .25, -.22)).to_track_quat('-Z', 'Y')
    pl = acelera((t - T_PALANCA + .12) / .12); O['pal'].rotation_quaternion = giro(-62 * pl, 0, 0); O['ps'].pon(t); O['pil'].hide_render = t < 38.0; [setattr(o, 'hide_render', t < 38.0) for o in O['pil'].children_recursive]; ef = t - T_PALANCA; O['fl'].data.energy = 5200 * math.exp(-ef / .05) * (0 <= ef < .5)
    # luces: la claridad de la entrada y el apagón, del fondo hacia la cámara
    ba = 1 - .88 * sm(t, T_ALARMA - .05, T_ALARMA + .12) * (1 - .80 * sm(t, 37.85, 38.45))
    for j, (m_, a_) in enumerate(O['b']): off = T_PALANCA + .09 + .072 * j; g = ba * (1. if t < off else 0.) * (1 if t < off - .03 or j % 2 else .55); luz(m_, 11 * g); a_.data.energy = 1.15e5 * g
    O['lp'].data.energy = 7000 * sm(t, 38.1, 38.5) * (1 - sm(t, T_PALANCA + .62, T_PALANCA + .72)); tq = math.exp(-ef / .09) if 0 <= ef < .6 else 0.; te = te * .8 + t2 * .7 + tq * .5; a, b = Ve(v[:3]), Ve(v[3:6]); a += Ve((te * sen(t * 97), 0, te * cos_(t * 83))) * .9; enfoca(O['cam'], a, b, float(v[6]), max(4., (b - a).length) if t < 38.3 else 17., mez(2.2, 1.1, sm(t, 35.2, 35.8)), float(v[7])); O['cam'].data.clip_start = .1


def _s(x, a, b): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
ESC = dict(archivo=(monta_archivo, pon_archivo))
