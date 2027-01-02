"""Escena «calle» (49,05–51,30 s): el hilo de luz de la IP corre por el asfalto, enciende las farolas a su paso y llega a una puerta: ahí cae la misma matrícula. Luces azules en la fachada, y el dron entra por la mirilla («Ojo»).
1 unidad = 10 cm; la calle va hacia +y. Empalma con «ip» a escala ×10: misma altura sobre el cable, mismo ángulo."""
from comun import *
from plan import *
from puertas import golpe_v, _abanico_v
from coches import coche, asfalto
T_FAR = (49.10, 49.17, 49.26, 49.42, 49.62, 49.84, 50.06)                                        # cada farola
YP = 470.                                                                                    # la fachada del fondo
HILO = [(0, -60, .8), (0, 40, .8), (7, 120, .8), (-9, 220, .8), (5, 315, .8), (0, 395, .8), (0, 451, .8), (0, 454.1, 1.1), (0, 455.3, 2.45), (0, 458.8, 2.25), (0, 459.7, 3.35), (0, 462.5, 3.3), (0, 463.2, 4.05), (0, 467.4, 4.05), (0, 469.9, 4.9), (0, 471.4, 4.9)]


def muro(w, H, huecos, fondo=3., imat=0):
    """Pared con huecos de verdad, hecha de bloques: huecos = [(x, z, ancho, alto)] (x centro, z suelo del hueco)."""
    X = sorted({-w / 2, w / 2, *[x + s * a / 2 for x, z, a, b in huecos for s in (-1, 1)]}); Z = sorted({0., H, *[q for x, z, a, b in huecos for q in (z, z + b)]}); L = []
    for z0, z1 in zip(Z, Z[1:]):
        i = 0
        while i < len(X) - 1:
            lib = lambda k: not any(x - a / 2 - 1e-6 <= X[k] and X[k + 1] <= x + a / 2 + 1e-6 and z - 1e-6 <= z0 and z1 <= z + b + 1e-6 for x, z, a, b in huecos)
            if not lib(i): i += 1; continue
            j = i
            while j + 1 < len(X) - 1 and lib(j + 1): j += 1
            L.append(((X[i] + X[j + 1]) / 2, fondo / 2, (z0 + z1) / 2, X[j + 1] - X[i], fondo, z1 - z0, imat)); i = j + 1
    return L
def casa(nombre, w, sem, M, color, puerta=None, luces=()):
    """Casa de dos plantas; la fachada mira a −y (x a lo ancho, origen en el suelo). mats: 0 revoco · 1 piedra · 2 madera · 3 persiana · 4 hierro · 5 cristal · 6 luz · 7 teja."""
    r = np.random.default_rng(sem); n = max(2, round(w / 30)); xs = [(k - (n - 1) / 2) * w / n for k in range(n)]; kp = min(range(n), key=lambda k: abs(xs[k])) if puerta is None else -1; B = [(x, 10., 12., 14.) for k, x in enumerate(xs) if k != kp and (puerta is None or abs(x) > 12)]; P = [(xs[kp], 1.6, 10., 21.)] if puerta is None else [puerta]; S = [(x, 36., 11., 20.) for x in xs]; H = 64.
    L = muro(w, H, B + P + S) + [(0, 18, H / 2, w, 30, H, 0), (0, -.35, 4.5, w, .7, 9., 1) if puerta is None else (0, 1, .1, 1, 1, .1, 1), (0, -1.4, H + .6, w + 1, 5.2, 1.6, 1), (0, 12, H + 2.6, w + 2, 34, 2.4, 7), (0, -.5, 33.2, w, 1., 1.1, 1)]
    for i, (x, z, a, b) in enumerate(B + S):
        L += [(x, 2.7, z + b / 2, a, .2, b, 6 if i in luces else 5), (x, 2.2, z + b / 2, .7, .5, b, 2), (x - a / 2 + .4, 2.2, z + b / 2, .8, .5, b, 2), (x + a / 2 - .4, 2.2, z + b / 2, .8, .5, b, 2), (x, 2.2, z + b - .4, a, .5, .8, 2), (x, 2.2, z + .4, a, .5, .8, 2), (x, -.5, z - .5, a + 2.4, 1.6, 1., 1)]; f = 0. if i in luces else r.choice([0, .25, .45, .7, 1.]); L += [(x, 1.4, z + b - .55 - k * 1.1, a - .2, .45, .95, 3) for k in range(int(b * f / 1.1))]
        if i < len(B): L += [(x + (k - 2.5) * a / 5.2, -.7, z + b / 2, .35, .35, b + 1.5, 4) for k in range(6)] + [(x, -.7, z + q * b, a + .6, .3, .35, 4) for q in (.12, .5, .88)]
        else: L += [(x, -3.2, z - .9, a + 7, 6.2, 1.2, 1), (x, -6., z + 9.6, a + 7, .5, .6, 4)] + [(x + s * (a / 2 + 3.3), -3.2, z + 9.6, .5, 6, .6, 4) for s in (-1, 1)] + [(x - a / 2 - 3.3 + k * (a + 6.6) / 11, -6., z + 4.6, .28, .28, 10, 4) for k in range(12)] + [(x + s * (a / 2 + 3.3), -6 + k * 1.5, z + 4.6, .28, .28, 10, 4) for s in (-1, 1) for k in range(1, 4)]
    for x, z, a, b in P:
        L += [(x, 2.2, z + b / 2, a, .8, b, 2), (x, -1.5, z - .8, a + 5, 3.6, 1.6, 1)] + ([(x + s * 2.3, 1.7, z + b * q, 3.4, .3, b * .36, 2) for s in (-1, 1) for q in (.27, .74)] if puerta is None else [])
    m = [color, M['piedra'], M['madera'], M['persiana'], M['hierro'], M['vidrio'], M['luz'], M['teja']]; o = cajas(nombre, L, m); return o


def monta_calle():
    O = dict(cam=camara(), niebla=(5, 700)); ambiente((.030, .050, .11), .22); re = lambda n, c: liso(n, c, .82, 0., grano=.5, esc=1.4, var=.20)
    M = dict(piedra=liso('piedra', (.20, .19, .175), .6, 0., grano=.4, esc=2., var=.25), madera=liso('madera c', (.055, .026, .014), .42, 0., grano=.15, Coat_Weight=.4), persiana=liso('persiana', (.34, .34, .32), .5), hierro=liso('hierro c', (.010, .010, .012), .4, .7), vidrio=liso('vidrio c', (.006, .008, .012), .05, Coat_Weight=1.), luz=luz_mat('ventana', (1., .66, .32), 5.), teja=liso('teja', (.16, .055, .03), .7)); O['M'] = M; C = [re(f'revoco {k}', c) for k, c in enumerate([(.62, .58, .50), (.50, .33, .18), (.60, .60, .58), (.42, .20, .13), (.55, .47, .30)])]
    for s in (-1, 1):
        y = -60.
        for k in range(8): r = np.random.default_rng(40 + k + 10 * s); w = float(r.uniform(58, 76)); o = casa(f'casa {s} {k}', w, 7 * k + s + 3, M, C[(k * 2 + (s > 0)) % 5], None, (int(r.integers(0, 4)),) if k % 2 else ()); o.location = (s * 50, y + w / 2, 1.5); o.rotation_euler = (0, 0, s * pi / 2 * -1.); y += w + .4
    cajas('aceras', [(s * 41, 190, .75, 18, 520, 1.5, 0) for s in (-1, 1)] + [(s * 31.6, 190, .8, 1.2, 520, 1.7, 1) for s in (-1, 1)] + [(0, 463, .75, 110, 14, 1.5, 0), (0, 455.6, .8, 110, 1.2, 1.7, 1)], [liso('acera', (.17, .17, .175), .55, 0., grano=.3, esc=1., var=.25), M['piedra']]); objeto('asfalto', [(-60, -200, 0), (60, -200, 0), (60, 470, 0), (-60, 470, 0)], [(0, 1, 2, 3)], asfalto('asfalto'), False)
    cajas('marcas', [(x, 20 + 40 * k, .03, .9, 16, .05, 0) for k in range(10) for x in (-14, 14)] + [(-24 + 6.9 * k, 436, .03, 4., 26, .05, 0) for k in range(8)], [liso('marca', (.62, .63, .62), .5)])
    # farolas: brazo hacia la calzada; cada una se enciende cuando pasa la luz
    O['f'] = []
    for k in range(7):
        s, y = (-1 if k % 2 else 1), 48. + 58 * k; cilindro('base f', (s * 35, y, 1.5), (s * 35, y, 9), 1.15, M['hierro']); cilindro('poste', (s * 35, y, 9), (s * 35, y, 52), .62, M['hierro']); tubo('brazo', [(s * 35, y, 52), (s * 33.5, y, 55.5), (s * 29, y, 57), (s * 22, y, 57.2)], .42, M['hierro']); caja('cabeza f', (s * 19.5, y, 57.2), (8, 3.2, 1.1), M['hierro'], .3); m = luz_mat(f'led {k}', (1., .80, .56), 0.); caja('led f', (s * 19.5, y, 56.55), (6.6, 2.4, .2), m, .05); a = area(f'farola {k}', (s * 19, y, 56), (s * 6, y, 0), 6, 0, (1., .80, .56), 3, abre=150); O['f'].append((y, m, a))
    c = coche(); r = np.random.default_rng(3); g = [(-1, 95), (1, 150), (-1, 232), (1, 300), (-1, 372)]
    for i, (s, y) in enumerate(g): o = c if i == 0 else une(D.objects.new('coche', c.data)); o.location = (s * 20.5, y, 0); o.rotation_euler = (0, 0, r.normal(0, .012) + (pi if s > 0 else 0))
    # la casa del fondo, con su puerta
    f = casa('la casa', 118, 5, M, re('revoco casa', (.66, .62, .54)), (0, 3.2, 11., 22.5), ()); f.location = (0, YP, 0); O['vent'] = luz_mat('ventana casa', (1., .70, .36), 0.); cajas('encendida', [(x, YP + 2.45, 46, 10.6, .15, 19, 0) for x in (-14.75 * 2, )], [O['vent']]); d = YP + 1.8; pu = liso('puerta', (.070, .030, .016), .34, 0., grano=.12, Coat_Weight=.6); M['laton'] = acero('laton', (.95, .68, .32), .18, (1, 1, 6), 2.)
    cajas('hoja puerta', [(0, d, 3.2 + 11.25, 10.9, .6, 22.4, 0)] + [(s * 2.55, d - .36, 3.2 + z, 4.2, .25, h, 0) for s in (-1, 1) for z, h in ((3.4, 4.6),)] + [(x, YP - .25, 14.5, 1.3, 1.1, 24, 1) for x in (-6.1, 6.1)] + [(0, YP - .25, 26.6, 13.5, 1.3, 1.6, 1)], [pu, M['piedra']]); cajas('escalon', [(0, 463.4, 2.0, 18, 7, 1.1, 0), (0, 466., 2.75, 14, 5.5, 1., 0)], [M['piedra']])
    q = torno('mirilla', [(.17, .22), (.19, .30), (.34, .30), (.40, .20), (.40, 0)], M['laton'], 48); q.rotation_euler = (pi / 2, 0, 0); q.location = (0, d - .3, 20.2); q = torno('lente', [(0, .24), (.10, .23), (.18, .16)], liso('lente', (.001, .001, .0015), .03, Coat_Weight=1.), 32); q.rotation_euler = (pi / 2, 0, 0); q.location = (0, d - .3, 20.2); cilindro('pomo', (4.1, d - .2, 14), (4.1, d - 1.1, 14), .52, M['laton'], None, 32, .12); caja('buzon', (0, d - .36, 9.1), (5.2, .25, 1.1), M['laton'], .08)
    q = torno('pasacables', [(.66, .5), (.72, .62), (1.05, .62), (1.25, .40), (1.25, 0)], M['laton'], 48); q.rotation_euler = (pi / 2, 0, 0); q.location = (0, d - .3, 4.9); O['apl'] = luz_mat('aplique', (1., .78, .5), 0.); caja('aplique', (0, YP - 1.6, 30.2), (2.6, 2.2, 3.2), O['apl'], .5); O['la'] = area('luz puerta', (0, YP - 6, 31), (0, YP, 12), 3, 0, (1., .80, .55), 3)
    O['pl'] = cartel('ip casa', 'h_ip', 5.0, 3.235, nx=420); O['cp'] = Chispas('chispas casa', 130, emite('chispa', (1., .42, .10), 95.), *_abanico_v(130, T_CASA, (0, d - .5, 15.2), 2.5, 1.6, 26), g=-120., grosor=.030, largo=.09, freno=2.2); O['d'] = d
    O['mc'] = m = cable_luz('hilo', paso=32., f=5.); O['cab'], O['Q'], O['l'] = manguera('hilo', HILO, .62, m, 900); O['az'] = punto('luz hilo', (0, 0, 4), 0, (.12, .55, 1.), 2.); O['az'].visible_camera = O['az'].visible_glossy = False; O['pa'] = [foco(f'azul {s}', (s * 30, 395, 13), (0, YP, 22), 0, (.03, .14, 1.), 70, 3., .9) for s in (-1, 1)]; return O


CAMK = [(48.95, (0, -25, 9.3, 0, 35, .8, 80, 0)), (49.05, (0, 0, 9.3, 0, 60, .8, 80, 0)), (49.35, (4, 76, 9.0, 3, 150, 4, 82, 9)), (49.72, (-7, 176, 12.0, -3, 262, 8, 80, -12)), (50.10, (4.5, 276, 15.0, 1, 380, 15, 74, 8)), (50.45, (1.5, 358, 15.5, 0, YP, 19, 64, -3)), (50.75, (0, 418, 15.2, 0, YP, 18, 54, 1)), (50.98, (0, 444, 15.0, 0, YP, 16.6, 46, 0)), (51.10, (0, 451, 15.8, 0, YP, 17.0, 44, 0)), (51.22, (0, 463.4, 19.6, 0, YP, 20.1, 44, 0)), (51.30, (0, 470.9, 20.2, 0, 472, 20.2, 50, 0)), (51.36, (0, 471.15, 20.2, 0, 472, 20.2, 50, 0))]


def pon_calle(O, t):
    s, Q = O['l'], O['Q']; S = pista(t, [(49.0, 150.), (49.05, 160.), (49.3, 262.), (49.7, 372.), (50.1, 452.), (50.5, 505.), (50.72, 528.), (50.95, 536.)]); nodo(O['mc'], 'S', float(S)); nodo(O['mc'], 'T', 90. * (t - T_ENCH)); i = int(np.searchsorted(s, np.clip(S - 3, 0, s[-1] - 1))); O['az'].location = Ve(Q[i]) + Ve((0, 0, 3.5)); O['az'].data.energy = 2600.; yS = float(Q[i][1])
    for (y, m, a), t0 in zip(O['f'], T_FAR): k = limita((t - t0) / .05); luz(m, 42 * k); a.data.energy = 26000 * k
    a = bpy.context.scene.world.node_tree.nodes['Background']; a.inputs[1].default_value = .22 * sm(t, 49.05, 49.35); luz(O['M']['luz'], 5. * sm(t, 49.10, 49.3))
    k = sm(t, 50.60, 50.72); luz(O['apl'], 16 * k); O['la'].data.energy = 2600 * k; luz(O['vent'], 7. * sm(t, 50.93, 51.0)); te = golpe_v(O['pl'], t, T_CASA, (0, O['d'] - .42, 15.2), 22); O['cp'].pon(t)
    for j, h in enumerate(O['pa']): w = (.5 + .5 * cos_(2 * pi * 1.35 * (t - 50.55) + pi * j)) ** 3; h.data.energy = 4.2e5 * w * sm(t, 50.35, 50.6)
    v = pista(t, CAMK); d = Ve((te * sen(t * 97), 0, te * cos_(t * 83))) * .22; a, b = Ve(v[:3]) + d, Ve(v[3:6]) + d * .5; enfoca(O['cam'], a, b, float(v[6]), max(.25, min((b - a).length, 60. if t < 50.2 else 999.)), mez(4., 1.4, sm(t, 50.5, 50.95)), float(v[7])); O['cam'].data.clip_start = .05; O['cam'].data.clip_end = 4000


ESC = dict(calle=(monta_calle, pon_calle))
