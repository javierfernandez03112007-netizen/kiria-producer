"""Escena «puertas» (14,62–17,45 s): por el cable de fibra se sale a un pozo sin fin lleno de puertas; cada agente se pone delante de una y todas las manivelas giran A LA VEZ. La cámara acaba entrando por el ojo de una cerradura. 1 unidad = 10 cm."""
from comun import *
from plan import *
T_FIB, T_P2, T_LLEGA, T_OJO = 14.62, 14.94, 15.72, 17.28; GOLPES2 = (16.02, 16.38, 16.74)          # fibra · cartel · llegan los agentes · ojo de la cerradura; los tres intentos a la vez
RA, NP, HP, NR = 34., 12, 27., 46                                                                 # radio del pozo, puertas por piso, alto del piso, pisos
ROT = ['WEB', 'APP', 'CITA', 'CORREO', 'PAGOS', 'CHAT', 'FICHAS', 'AVISOS']
PISO, LADO = 5, 3                                                                                 # la puerta por la que entra la cámara (LADO 3 = al fondo, +y)


def puerta(M, k):
    """Una puerta blindada con su marco, su cartel y su cerradura, mirando a −y; el origen, en el suelo y en el centro."""
    L = [caja('hoja', (0, .2, 10.4), (9.4, .8, 20.6), M['hoja'], .10)]
    L += [caja('marco', p, q, M['marco'], .10) for p, q in (((-5.25, 0, 10.6), (.9, 1.5, 21.6)), ((5.25, 0, 10.6), (.9, 1.5, 21.6)), ((0, 0, 21.6), (11.4, 1.5, .9)))]; L += [caja('cuarteron', (0, -.26, z), (6.9, .22, h), M['hoja2'], .09) for z, h in ((15.2, 8.0), (4.6, 6.4))]
    L += [caja('escudo', (3.45, -.30, 9.4), (1.15, .18, 3.6), M['laton'], .07), cilindro('bombin', (3.45, -.36, 8.5), (3.45, -.66, 8.5), .36, M['cromo'], None, 28, .04)]; r = plancha('ojo', [aro_(.13, 0, .10, 16)], 0, .02, .001, M['negro']); r.rotation_euler = (pi / 2, 0, 0); r.location = (3.45, -.665, 8.5); q = caja('ojo2', (3.45, -.675, 8.37), (.10, .02, .30), M['negro'], .004); L += [r, q]
    L += [cilindro('bisagra', (-4.72, -.42, z), (-4.72, -.42, z + 1.5), .22, M['marco'], None, 16, .03) for z in (2.2, 9.6, 17.6)]; w, h = 6.4, 1.92; rot = objeto('rotulo', [(-w / 2, -.86, 23.4 - h / 2), (w / 2, -.86, 23.4 - h / 2), (w / 2, -.86, 23.4 + h / 2), (-w / 2, -.86, 23.4 + h / 2)], [(0, 1, 2, 3)], M['rot'], False, uv=[(0, 1 - (k + 1) / 8), (1, 1 - (k + 1) / 8), (1, 1 - k / 8), (0, 1 - k / 8)]); L += [caja('tabla', (0, -.6, 23.4), (w + .3, .5, h + .3), M['marco'], .05), rot]
    L.append(caja('piloto', (0, -.80, 21.6), (5.2, .10, .34), M['piloto'], .04)); return une_mallas('puerta', L)


def monta_puertas():
    O = dict(cam=camara(), niebla=(5, 900)); ambiente((.05, .09, .17), .06); M = dict(hoja=liso('hoja', (.020, .030, .046), .36, .55, grano=.15, esc=.6, var=.2), hoja2=liso('hoja2', (.028, .040, .060), .30, .55, grano=.1, esc=.6), marco=acero('marco', (.16, .175, .20), .32, (1, 1, 20), .5), laton=acero('laton', (.62, .44, .20), .24, (1, 1, 12), 1.), cromo=acero('cromo', (.72, .73, .75), .12, (1, 1, 4), 2., .2), negro=emite('nada', (0, 0, 0), 0.), muro=liso('muro', (.018, .021, .027), .6, grano=.7, esc=.35, var=.4), rot=chapa('rotulo', 'rotulos', .3, .30), piloto=luz_mat('piloto', (1., .03, .012), .6), tira=luz_mat('tira', (.20, .52, 1.), 3.2))
    O['M'] = M; B = [puerta(M, k) for k in range(8)]; lev = une_mallas('manivela', [cilindro('eje', (0, 0, 0), (0, -.95, 0), .26, M['cromo'], None, 20, .04), caja('palanca', (-1.45, -.88, 0), (3.1, .34, .46), M['cromo'], .12)]); O['lev'] = []; r = np.random.default_rng(5); Q, th = [], []
    for j in range(-3, NR):
        for i in range(NP):
            a = 2 * pi * (i + (j % 2) * .5 * 0) / NP; k = 5 if (j, i) == (PISO, LADO) else int((i * 3 + j * 5) % 8); k = 0 if k == 5 and (j, i) != (PISO, LADO) else k; c = Ve((RA * cos_(a), RA * sen(a), j * HP)); o = une(D.objects.new('p', B[k].data)); o.location = c; o.rotation_euler = (0, 0, a - pi / 2); l = une(D.objects.new('m', lev.data), o); l.location = (3.45, -.40, 10.35); l.rotation_mode = 'QUATERNION'; O['lev'].append(l); Q.append(o); th.append((a, j))
    [D.objects.remove(b) for b in B + [lev]]; O['ang'] = np.array([q[0] for q in th]); O['piso'] = np.array([q[1] for q in th]); N = len(Q); O['N'] = N
    # muro, cornisas con su tira de luz y lucernario
    an = np.linspace(0, 2 * pi, 97); z0, z1 = -3 * HP - 1, NR * HP; torno_in = objeto('muro', [((RA + 1.1) * cos_(a), (RA + 1.1) * sen(a), z) for z in (z0, z1) for a in an[:-1]], [(i, (i + 1) % 96, 96 + (i + 1) % 96, 96 + i) for i in range(96)], M['muro'], True); O['muro'] = torno_in
    co = torno('cornisa', [(RA + 1.2, -1.1), (RA - 2.6, -1.1), (RA - 2.6, 0), (RA + 1.2, 0)], M['marco'], 96, None, 30); ti = torno('tira', [(RA - 2.62, -.86), (RA - 2.66, -.86), (RA - 2.66, -.56), (RA - 2.62, -.56)], M['tira'], 96, None, 30); co = une_mallas('piso', [co, ti])
    for j in range(-3, NR + 1): o = une(D.objects.new('piso', co.data)); o.location = (0, 0, j * HP - .05)
    D.objects.remove(co); torno('lucernario', [(0, 0), (RA, 0)], luz_mat('lucernario', (.55, .78, 1.), 5.), 64).location = (0, 0, z1); torno('fondo', [(0, 0), (RA + 1.2, 0)], M['muro'], 64).location = (0, 0, z0 + .2)
    # cable de fibra por el que se llega: un tubo de luz que sale del muro
    n = Nodos('fibra'); s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); ru = n('ShaderNodeTexNoise', {'Vector': n('ShaderNodeCombineXYZ', {0: n.mate('MULTIPLY', s.outputs[0], 34.), 1: n.mate('MULTIPLY', s.outputs[1], 5.)}).outputs[0], 'Scale': 1., 'Detail': 3.}).outputs[0]; e = n.mate('MULTIPLY', n.mate('POWER', ru, 5.), 90.); m = n.fin(n('ShaderNodeEmission', {0: n.rampa(ru, [(.35, (.02, .20, 1.)), (.55, (.15, .65, 1.)), (.72, (1., .72, .35))]), 1: e})); m.cycles.emission_sampling = 'NONE'; an = np.linspace(0, 2 * pi, 41); ys = np.linspace(-420, -RA + 1.5, 60); ZB = 9.
    V = [(3.3 * cos_(a), y, ZB + 3.3 * sen(a)) for y in ys for a in an]; F = [(i * 41 + j, i * 41 + j + 1, (i + 1) * 41 + j + 1, (i + 1) * 41 + j) for i in range(59) for j in range(40)]; UV = [(a / 2 / pi, (y + 420) / 90) for y in ys for a in an]; O['tubo'] = objeto('fibra', V, F, m, True, uv=UV); [D.objects.remove(q) for q, (a, j) in zip(list(Q), th) if False]
    # la boca sustituye a la puerta del piso 0 de ese lado
    for q, l, (a, j) in zip(Q, O['lev'], th):
        if j == 0 and abs(a - 1.5 * pi) < .01: q.location.z = -900
    b = torno('boca', [(3.3, 0), (4.3, 0), (4.3, 2.4), (3.3, 2.4), (3.3, 0)], M['cromo'], 48); b.rotation_euler = (-pi / 2, 0, 0); b.location = (0, -RA - .6, ZB)
    O['cartel'] = cartel('paso 2', 'paso2', 22, 6.05, nx=520); O['ch'] = Chispas('chispas p', 150, emite('chispa', (1., .42, .10), 95.), *_abanico_v(150, T_P2, (0, RA - 7.2, 2.2), 11, 3., 42), g=-190., grosor=.05, largo=.12, freno=2.2)
    i = np.arange(N); O['ta'] = T_LLEGA + .17 * np.clip(O['piso'] / 9., -.3, 2.2) + r.uniform(0, .18, N); O['fa'] = r.uniform(0, 6.28, N); O['oc'] = np.array([j == 0 and abs(a - 1.5 * pi) < .01 for a, j in th]); O['e'] = EnjV(N, .95, 8, .008, .16, 4.); O['l1'] = punto('sigue', (0, 0, 20), 0, (1., .58, .24), 6.); O['l2'] = area('arriba', (0, 0, 260), (0, 0, 0), 50, 0, FRIO); O['l3'] = area('cartel luz', (-10, 6, 16), (0, RA, 1), 5, 0, (1., .94, .86)); O['l4'] = punto('rojo', (0, 0, 60), 0, (1., .05, .02), 8.); O['l5'] = area('ojo luz', (0, 0, 0), (0, 1, 0), 3, 0, (1., .93, .82)); return O


def _abanico_v(n, t0, c, hw, hh, v, sem=2):
    """Chispas de un cartel de pie (cara a −y)."""
    r = np.random.default_rng(sem); a = r.uniform(0, 2 * pi, n); d = np.stack([np.cos(a), np.sin(a)], -1); k = np.minimum(hw / np.maximum(abs(d[:, 0]), 1e-6), hh / np.maximum(abs(d[:, 1]), 1e-6)); P = np.stack([d[:, 0] * k, 0 * k, d[:, 1] * k], -1) + np.array(c); el = r.beta(1.4, 2.4, n) * 1.2 + .05; f = v * r.gamma(2., .5, n); V = np.stack([d[:, 0] * np.cos(el) * f, -np.sin(el) * f, d[:, 1] * np.cos(el) * f], -1); return (t0 + r.uniform(0, .02, n), P), V, r.gamma(3., .17, n) + .12


class EnjV(Enjambre):
    """Como Enjambre, pero con todas las posiciones de golpe: f(t) → (n, 3)."""
    def __init__(s, n, tam, seg, dt, ancho, estela): super().__init__(n, None, tam, seg, dt, ancho, estela=estela, nombre='agentes p')
    def pon(s, t, f, mira_=None, tam=None, viva=None):
        T = np.stack([f(t - j * s.dt) for j in range(s.seg)], 1); d = T[:, 0] - T[:, 1]; v = np.linalg.norm(d, axis=1, keepdims=True); k = np.clip(v / s.dt / 30., 0, 1); d = np.where(v > 1e-6, d / np.maximum(v, 1e-9), 0) * k + (mira_ if mira_ is not None else np.array([0, 1., 0])) * (1 - k); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6); tam = np.broadcast_to(s.tam if tam is None else tam, s.n); viva = np.ones(s.n, bool) if viva is None else viva
        for i, o in enumerate(s.O):
            ve = bool(viva[i])
            if o.hide_render == ve: o.hide_render = not ve
            if ve: o.location = T[i, 0]; o.rotation_quaternion = Ve(d[i]).to_track_quat('Y', 'Z'); o.scale = (tam[i],) * 3
        A = np.cross(d, [0., 0., 1.]); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-6); B = np.cross(d, A); r = (s.an / s.tam * tam * viva)[:, None, None] * (1 - .8 * np.linspace(0, 1, s.seg))[None, :, None]; V = np.stack([T + A[:, None] * r, T + B[:, None] * r, T - A[:, None] * r, T - B[:, None] * r], 2); s.e.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.e.data.update(); return T[:, 0]


ZO = PISO * HP; OJO = Ve((3.45, RA - .675, ZO + 8.5))                                                  # el ojo de la cerradura donde se mete la cámara
CAMP = [(14.55, (0, -330, 9, 0, -200, 9, 100, 0)), (14.62, (0, -270, 9, 0, -140, 9, 100, 20)), (14.86, (0, -46, 9, 0, 30, 6, 96, 60)), (14.98, (0, -18, 8.2, 0, RA, 3.2, 84, 20)), (15.12, (0, -8, 7.2, 0, RA, 2.6, 74, 4)), (15.32, (1, -5, 8, 0, RA, 8, 74, -4)), (15.60, (3, -8, 22, -2, 20, 62, 84, -14)), (16.0, (4, -8, 62, -3, 16, 118, 88, 10)), (16.4, (0, -9, 104, 1, 18, 148, 84, 26)), (16.75, (1, -8, 133, 3.4, RA, 147, 72, 12)), (17.0, (3.2, 8, 143, 3.45, RA, 143.5, 60, 2)), (17.2, (3.45, 26, 143.5, 3.45, RA, 143.5, 50, 0)), (17.34, (3.45, 32.2, 143.52, 3.45, RA + 2, 143.52, 56, 0)), (17.42, (3.45, 33.24, 143.53, 3.45, RA + 4, 143.53, 70, 0)), (17.5, (3.45, 33.40, 143.53, 3.45, RA + 4, 143.53, 70, 0))]


def pon_puertas(O, t):
    a, N = O['ang'], O['N']; de = np.stack([np.cos(a), np.sin(a), 0 * a], -1); lat = np.stack([np.sin(a), -np.cos(a), 0 * a], -1); z = O['piso'] * HP + 10.4; em = sum(math.exp(-((t - g - .035) / .045) ** 2) for g in GOLPES2)
    FIN = de * (RA - 4.6 + 1.15 * em) [..., None] if False else de * (RA - 4.6 + 1.15 * em) + lat * 2.6 + np.array([0, 0, 1.]) * z[:, None]
    def f(u):
        k = np.clip((u - O['ta'] + .62) / .62, 0, 1); k = k * k * (3 - 2 * k); g = a + (1 - k) * 3.4; ra = (RA - 4.6) * (.34 + .66 * k ** .8); P = np.stack([ra * np.cos(g), ra * np.sin(g), -22 + (z + 22) * k ** 1.15], -1); q = (k[:, None]) ** 6; return P * (1 - q) + FIN * q + np.array([0, 0, 1.]) * (.22 * np.sin(u * 3.1 + O['fa']))[:, None]
    O['e'].pon(t, f, de, viva=(t > O['ta'] - .60) & ~O['oc'] & (t > 15.12))
    gi = -42 * sum(sm(t, g, g + .05) * (1 - sm(t, g + .10, g + .24)) for g in GOLPES2); q = giro(0, -gi, 0); [setattr(l, 'rotation_quaternion', q) for l in O['lev']]
    ro = sum(math.exp(-(t - g - .05) / .13) for g in GOLPES2 if t > g + .05); luz(O['M']['piloto'], .5 + 26 * ro); O['l4'].data.energy = 9e4 * ro; v = pista(t, CAMP); O['l4'].location = (0, -6, v[2] + 26)
    O['tubo'].hide_render = t > 15.3; on = sm(t, 14.8, 15.0); O['l1'].location = (v[0], v[1] - 2, v[2] + 10); O['l1'].data.energy = 2.4e4 * on * (1 - .7 * sm(t, 16.9, 17.3)); O['l2'].location = (0, 0, v[2] + 150); O['l2'].data.energy = 5e5 * on; te = golpe_v(O['cartel'], t, T_P2, (0, RA - 7., 2.2), 26); O['ch'].pon(t); O['l3'].data.energy = 9000 * sm(t, 14.8, 14.95) * (1 - sm(t, 15.6, 15.9))
    O['l5'].location = (-1.5, RA - 9, ZO + 14); mira(O['l5'], O['l5'].location, OJO); O['l5'].data.energy = 1500 * sm(t, 16.7, 17.0)
    p, A = Ve(v[:3]), Ve(v[3:6]); p += Ve((te * .5 * sen(t * 97), 0, te * .6 * cos_(t * 83))) + Ve((0, 0, -.5 * em)); enfoca(O['cam'], p, A, float(v[6]), max(.3, (OJO - p).length) if t > 16.7 else 34., mez(3., .35, sm(t, 16.7, 17.1)), float(v[7]) + 1.6 * em); O['cam'].data.clip_start = .01


def golpe_v(o, t, t0, base, alto):
    """Cartel de pie (cara a −y) que llega de frente y se clava en la pared."""
    e = t - t0; o.hide_render = e < -.20; d = alto * limita(-e / .20) ** 1.15 if e < 0 else 0.; o.location = Ve(base) + Ve((0, -d, 0)); o.rotation_quaternion = giro(90, 0, 0); calor(o.data.materials[0], 1. if e < 0 else math.exp(-max(0, e - .10) / .34)); return math.exp(-e / .10) if 0 <= e < .8 else 0.


ESC = dict(puertas=(monta_puertas, pon_puertas))
