"""Escena «chat» (30,55–32,40 s): un pasillo blindado acaba en una escotilla con forma de bocadillo de chat. Escribe, se retiran los cerrojos, se abre y el enjambre entra; el dron, detrás. 1 unidad = 10 cm."""
from comun import *
from plan import *
from puertas import EnjV
GW, GH = 27., 15.5
def globo(m=0., n=10):
    """Contorno de bocadillo (m = cuánto se mete hacia dentro)."""
    w, h, r = GW - 2 * m, GH - 2 * m, 4.2 - m * .6; P = rr(w, h, r, 0, 0, n); k = 3 * (n + 1); x0 = -GW / 2 + 5.; b = -GH / 2 + m; q = [(x0 + m * .9, b), (x0 - 1.5 + m * .75, b - 3.9 + m * 1.1), (x0 - 1.35 + m * .75, b - 4.3 + m * 1.15), (x0 - .95 + m * .75, b - 4.45 + m * 1.2), (x0 - .5 + m * .7, b - 4.3 + m * 1.15), (x0 + 5.6 - m * .9, b)]; return P[:k] + q + P[k:]


@guarda
def letrero(nombre, img='chat'):
    """Texto de luz que se va escribiendo: nodo X = cuánto se ha escrito (0–2, un renglón detrás de otro)."""
    n = Nodos(nombre); uv = n('ShaderNodeTexCoord').outputs['UV']; s = n('ShaderNodeSeparateXYZ', {0: uv}); X = n('ShaderNodeValue'); X.name = 'X'; F = n('ShaderNodeValue'); F.name = 'F'; F.outputs[0].default_value = 1.; a = n('ShaderNodeTexImage', {0: uv}, image=tex(img, False)).outputs[0]; r2 = n.mate('LESS_THAN', s.outputs[1], .5); on = n.mate('LESS_THAN', n.mate('ADD', s.outputs[0], r2), X); e = n.mate('MULTIPLY', n.mate('MULTIPLY', a, on), n.mate('MULTIPLY', F, 15.)); m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeEmission', {0: (.86, .95, 1., 1), 1: e}).outputs[0], 1: n('ShaderNodeBsdfTransparent').outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m


def monta_chat():
    O = dict(cam=camara(), niebla=(5, 300)); ambiente((.05, .08, .15), .05); M = dict(muro=acero('muro b', (.085, .10, .125), .34, (1, 1, 26), .25), viga=liso('viga', (.016, .020, .028), .38, .5, grano=.2, esc=.8), cromo=acero('cromo b', (.72, .73, .75), .14, (1, 1, 8), 2., .2), azul=liso('esmalte', (.006, .045, .30), .20, Coat_Weight=1., grano=.05), canto=acero('canto', (.50, .52, .55), .22, (1, 1, 20), .6), neon=luz_mat('neon globo', (.16, .58, 1.), 20.), tira=luz_mat('tira b', (.25, .60, 1.), 9.)); O['M'] = M; de_pie = (pi / 2, 0, 0)
    w = plancha('muro', [rr(190, 190, 2, 0, 0, 2), globo(0)], -3.2, 3.2, .35, M['muro']); w.rotation_euler = de_pie; w.location = (0, 3.2, 0); P = globo(-.55); tubo('neon borde', [(x, -.28, z) for x, z in P], .20, M['neon'], None, 3, True); [tornillo('perno', (0, 0, 0), .55, M['cromo'], vacio('e', (0, 0, 0))) for _ in ()]
    Q = globo(-2.1); L = np.array(Q + Q[:1]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]
    for k in range(30): u = d[-1] * k / 30; x, z = np.interp(u, d, L[:, 0]), np.interp(u, d, L[:, 1]); e = vacio('e', (x, 0, z)); e.rotation_euler = de_pie; tornillo('perno', (0, 0, 0), .46, M['cromo'], e)
    # escotilla con bisagra a la izquierda; gira hacia dentro
    O['h'] = g = vacio('escotilla', (-GW / 2 - .4, 1.6, 0)); g.rotation_mode = 'QUATERNION'; c = plancha('hoja', [globo(.32)], -2., 2., .45, M['canto'], g); c.rotation_euler = de_pie; c.location = (GW / 2 + .4, 0, 0); f = plancha('esmalte', [globo(1.15)], 0, .22, .1, M['azul'], g); f.rotation_euler = de_pie; f.location = (GW / 2 + .4, -2.0, 0)
    O['txt'] = letrero('texto'); wt, ht = 21.5, 8.6; objeto('texto', [(GW / 2 + .4 - wt / 2, -2.30, .7 - ht / 2), (GW / 2 + .4 + wt / 2, -2.30, .7 - ht / 2), (GW / 2 + .4 + wt / 2, -2.30, .7 + ht / 2), (GW / 2 + .4 - wt / 2, -2.30, .7 + ht / 2)], [(0, 1, 2, 3)], O['txt'], False, g, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); O['puntos'] = []
    for k in range(3): m = luz_mat(f'punto {k}', (.86, .95, 1.), 9.); o = torno('punto', [(0, -.5), (.9, -.42), (1.25, 0), (.9, .42), (0, .5)], m, 32, g, 80); o.rotation_euler = de_pie; O['puntos'].append((o, m))
    O['cer'] = []
    for x, z, a in [(x, s * (GH / 2 - .6), 90 * s) for s in (1, -1) for x in ((-7, 0, 7) if s > 0 else (0, 5, 10))] + [(GW / 2 - .6, z, 0) for z in (-4, 0, 4)]: o = cilindro('cerrojo', (0, 0, 0), (2.6, 0, 0), .42, M['cromo'], g, 24, .08); r = math.radians(a); o.location = (GW / 2 + .4 + x - 1.7 * cos_(r), -1.55, z - 1.7 * sen(r)); o.rotation_quaternion = Ve((cos_(r), 0, sen(r))).to_track_quat('Z', 'Y'); O['cer'].append((o, o.location.copy(), Ve((cos_(r), 0, sen(r)))))
    O['dgt'] = d = placa3d('letrero dgt', 'dgt', 15., 5.5, chapa('m dgt', 'dgt', .32, .25), .14, 420, None, .45, .06); d.rotation_mode = 'QUATERNION'; d.rotation_quaternion = giro(90, 0, 0); d.location = (0, -.30, GH / 2 + 6.2)
    # pasillo: marcos con tira de luz, suelo de rejilla brillante
    C = []
    for j in range(13): y = -8 - 13 * j; C += [(-24.5, y, 0, 3, 3, 62, 0), (24.5, y, 0, 3, 3, 62, 0), (0, y, 31, 52, 3, 3, 0), (0, y, -24, 52, 3, 3, 0), (-22.9, y, 2, .22, .7, 40, 1), (22.9, y, 2, .22, .7, 40, 1), (0, y, 29.4, 38, .7, .22, 1)]
    cajas('marcos', C, [M['viga'], M['tira']]); cajas('paneles', [(-26.4, -90, 0, 1, 190, 66, 0), (26.4, -90, 0, 1, 190, 66, 0), (0, -90, 33, 56, 190, 1, 0), (0, -90, -23, 56, 190, 1, 1)], [M['muro'], liso('suelo b', (.012, .015, .020), .16, .3)])
    n = 36; r = np.random.default_rng(8); a = np.linspace(0, 2 * pi, n, endpoint=False) + r.uniform(-.08, .08, n); O['a'] = a; O['ra'] = r.uniform(.95, 1.35, n); O['ta'] = 30.95 + r.uniform(0, .42, n); O['ts'] = T_ESCOT + .16 + r.uniform(0, .24, n); O['fa'] = r.uniform(0, 6.28, n); O['e'] = EnjV(n, .85, 9, .009, .15, 5.); O['n'] = n
    O['l1'] = area('pasillo', (0, -60, 27), (0, 0, 0), 30, 9000, FRIO, 30); O['l2'] = area('frente', (-14, -42, 18), (0, 0, 0), 12, 5200, (1., .95, .88), 12); O['l3'] = area('dentro', (0, 40, 4), (0, 0, 0), 30, 0, (1., .96, .88), 20); O['hueco'] = claridad('claridad'); objeto('claridad', [(-1500, 420, -1500), (1500, 420, -1500), (1500, 420, 1500), (-1500, 420, 1500)], [(0, 1, 2, 3)], O['hueco'], False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); O['l4'] = punto('globo luz', (0, -7, 0), 1500, (.20, .55, 1.), 4.); O['l5'] = punto('ambar b', (0, -14, 0), 0, AMBAR, 5.); return O


CAMH = [(30.45, (0, -165, 4, 0, -60, 2, 84, -10)), (30.62, (-2, -112, 3, 0, 0, 1, 66, -7)), (30.88, (-4, -66, .5, 0, 0, 1.6, 54, -3)), (31.2, (-4, -49, 0, 0, 0, 1.8, 50, 0)), (31.6, (3, -42, 1, 0, 0, 1.6, 50, 2.5)), (31.84, (4, -37, 1.6, 0, 0, 1.2, 53, 3)), (32.02, (3, -26, 1.2, 1, 10, .8, 60, 0)), (32.18, (2, -8, .6, 1.5, 40, .5, 74, -5)), (32.30, (1.5, 14, .5, 1, 90, .5, 86, -6)), (32.42, (0, 42, .5, 0, 130, .5, 92, 0))]


def pon_chat(O, t):
    b = frena((t - T_ESCOT) / .36); O['h'].rotation_quaternion = giro(0, 0, 104 * min(b, 1.02)); k = frena((t - T_CERROJO) / .13); [setattr(o, 'location', p - d * 1.75 * k) for o, p, d in O['cer']]
    x = limita((t - T_ESCRIBE) / .42) * 2.; nx = O['txt'].node_tree.nodes; nx['X'].outputs[0].default_value = x; nx['F'].outputs[0].default_value = 1. + 1.4 * math.exp(-max(0, t - T_CERROJO) / .1) * (t > T_CERROJO); s = sm(t, T_ESCRIBE - .10, T_ESCRIBE + .06)
    for j, (o, m) in enumerate(O['puntos']): u = .5 + .5 * sen(2 * pi * (t * 2.1 - j * .17)); e = mez(1.55, .50, s); o.scale = (e * (.82 + .25 * u),) * 3; o.location = (GW / 2 + .4 + (j - 1) * 3.6 * mez(1.35, .55, s), -2.55, mez(0., -5.35, s) + .5 * u * (1 - s)); luz(m, 4 + 13 * u)
    i = 26 * sm(t, T_ESCOT, T_ESCOT + .28); O['l3'].data.energy = 5.5e4 * sm(t, T_ESCOT, T_ESCOT + .3); nodo(O['hueco'], 'F', 7. * sm(t, T_ESCOT - .05, T_ESCOT + .15)); nodo(O['hueco'], 'R', mez(.045, .5, sm(t, T_ESCOT + .1, 32.38) ** 1.6)); O['l5'].data.energy = 2600 * sm(t, 31.2, 31.5) * (1 - sm(t, 32.1, 32.25)); O['l4'].data.energy = 1500 * (1 + 1.2 * math.exp(-max(0, t - T_ESCRIBE) / .15) * (t > T_ESCRIBE))
    def f(u):
        g = O['a'] + .55 * (u - 31.2); r_ = O['ra']; P0 = np.stack([12.3 * (.95 + .45 * (r_ - .95)) * np.cos(g), np.full(O['n'], -11.), 15.2 * (.95 + .7 * (r_ - .95)) * np.sin(g)], -1)          # corona alrededor de la escotilla, girando despacio
        k = np.clip((u - O['ta']) / .55, 0, 1); k = 1 - (1 - k) ** 3; A = P0 * np.array([1.25, 1, 1.25]); P = A + (1 - k)[:, None] * np.array([0., -150., 0.]); P = P * np.array([1., 1., 1.]) + np.stack([.35 * np.sin(u * 3 + O['fa']), 0 * k, .35 * np.cos(u * 2.6 + O['fa'])], -1); q = np.clip((u - O['ts']) / .30, 0, 1.7)[:, None]; v = q ** 2; E = np.stack([P0[:, 0] * .28, np.full(O['n'], 24.), P0[:, 2] * .22], -1); B = P * (1 - np.minimum(v, 1)) + E * np.minimum(v, 1); B[:, 1] += np.maximum(v[:, 0] - 1, 0) * 90; return B
    O['e'].pon(t, f, np.array([0, 1., 0]), viva=(t > O['ta']))
    v = pista(t, CAMH); enfoca(O['cam'], Ve(v[:3]), Ve(v[3:6]), float(v[6]), max(4., -float(v[1])) if t < 31.95 else 60., mez(1.4, 3., sm(t, 31.9, 32.1)), float(v[7])); O['cam'].data.clip_start = .1


ESC = dict(chat=(monta_chat, pon_chat))
