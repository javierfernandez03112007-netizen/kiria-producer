"""Escena «ciudad» (8,95–14,6 s): la placa base es una ciudad de noche que se enciende por barrios; el procesador se abre, sale la IA jefe y reparte el trabajo: decenas de agentes, uno a uno. 1 unidad = 1 mm."""
from comun import *
from plan import *
NA = 54; JEFE = np.array([0., 0., 47.])


@guarda
def solder(nombre='pcb'):
    """Placa: barniz negro azulado con las pistas de cobre debajo; por ellas corre luz (nodos T = tiempo, F = fuerza, X = hasta dónde llega el encendido)."""
    n = Nodos(nombre); u = n('ShaderNodeMapping', {'Vector': n('ShaderNodeTexCoord').outputs['Object'], 'Location': (.5, .5, 0), 'Scale': (1 / 300, 1 / 300, 1)}).outputs[0]; a = n('ShaderNodeSeparateColor', {0: n('ShaderNodeTexImage', {0: u}, image=tex('pistas', False)).outputs[0]}); s = n('ShaderNodeTexImage', {0: u}, image=tex('pistas_s', False), interpolation='Closest').outputs[0]; m, d, q = a.outputs[0], a.outputs[1], a.outputs[2]
    T, F, X = (n('ShaderNodeValue') for _ in range(3)); T.name, F.name, X.name = 'T', 'F', 'X'; fr = n.mate('FRACT', n.mate('SUBTRACT', n.mate('ADD', n.mate('MULTIPLY', s, 1024 / 46.), n.mate('MULTIPLY', q, 17.3)), n.mate('MULTIPLY', T, n.mate('ADD', 1.1, n.mate('MULTIPLY', q, 1.5))))); pulso = n.mate('POWER', fr, 7.); si = n.mate('GREATER_THAN', n.mate('FRACT', n.mate('MULTIPLY', q, 91.7)), .30)
    dist = n('ShaderNodeVectorMath', {0: n('ShaderNodeTexCoord').outputs['Object']}, operation='LENGTH').outputs['Value']; on = n.mate('LESS_THAN', dist, X); e = n.mate('MULTIPLY', n.mate('MULTIPLY', m, n.mate('ADD', .045, n.mate('MULTIPLY', n.mate('MULTIPLY', pulso, si), 1.))), n.mate('MULTIPLY', F, on)); col = n.rampa(n.mate('FRACT', n.mate('MULTIPLY', q, 37.1)), [(0., (.05, .42, 1.)), (.55, (.10, .72, 1.)), (.80, (1., .46, .10)), (1., (1., .62, .25))], 'CONSTANT')
    c = n('ShaderNodeMix', {0: m, 6: (.0035, .0060, .0110, 1), 7: (.012, .022, .036, 1)}, data_type='RGBA').outputs[2]; c = n('ShaderNodeMix', {0: d, 6: c, 7: (.55, .38, .16, 1)}, data_type='RGBA').outputs[2]
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Metallic': n.mate('MULTIPLY', d, .9), 'Roughness': n.mate('ADD', .22, n.mate('MULTIPLY', n.ruido(.08, 4.), .18)), 'Coat Weight': .5, 'Coat Roughness': .12, 'Normal': n('ShaderNodeBump', {'Strength': .5, 'Distance': .05, 'Height': m}).outputs[0], 'Emission Color': col, 'Emission Strength': e}); k = n.fin(b); k.cycles.emission_sampling = 'NONE'; return k
@guarda
def neon(nombre, col, f):
    """Luz que se enciende cuando le llega el encendido (nodos F y X: distancia al procesador)."""
    n = Nodos(nombre); F, X = n('ShaderNodeValue'), n('ShaderNodeValue'); F.name, X.name = 'F', 'X'; F.outputs[0].default_value = f; d = n('ShaderNodeVectorMath', {0: n('ShaderNodeNewGeometry').outputs['Position']}, operation='LENGTH').outputs['Value']; co = n.mate('ABSOLUTE', n('ShaderNodeVectorMath', {0: n('ShaderNodeNewGeometry').outputs['Normal'], 1: n('ShaderNodeNewGeometry').outputs['Incoming']}, operation='DOT_PRODUCT').outputs['Value']); e = n.mate('MULTIPLY', n.mate('MULTIPLY', F, n.mate('ADD', .25, n.mate('MULTIPLY', co, .9))), n.mate('LESS_THAN', d, X)); m = n.fin(n('ShaderNodeEmission', {0: (*col, 1), 1: e})); m.cycles.emission_sampling = 'NONE'; return m


def edificios(M):
    """Todo lo que hay soldado en la placa."""
    r = np.random.default_rng(4); ocupa = [(-31, -31, 31, 31), (-37, -62, 37, -33)]                      # el procesador y el hueco del cartel
    def libre(x, y, w, h, g=.6): return all(x + w / 2 + g < a or x - w / 2 - g > c or y + h / 2 + g < b or y - h / 2 - g > d for a, b, c, d in ocupa) and abs(x) + w / 2 < 148 and abs(y) + h / 2 < 148
    def toma(x, y, w, h): ocupa.append((x - w / 2, y - h / 2, x + w / 2, y + h / 2))
    for k, x in enumerate((50, 59.5, 69, 78.5)):                                                         # memorias: cuatro rascacielos con la cornisa encendida
        caja('ranura', (x, 0, 3.2), (6.6, 142, 6.4), M['plas'], .3); caja('dimm', (x, 0, 18), (1.3, 133, 26), M['pcb2'], .1); caja('disip', (x - 1.35, 0, 20.5), (1.2, 131, 24), M['alu'], .25); caja('disip', (x + 1.35, 0, 20.5), (1.2, 131, 24), M['alu'], .25); caja('luz dimm', (x, 0, 33.6), (3.6, 129, 1.9), M['neon'], .5); toma(x, 0, 9.4, 144)
        cajas('chapa dimm', [(x + l * 2.02, y, 21, .12, 9., 17, 0) for l in (-1, 1) for y in np.arange(-56, 57, 14)], [M['negro']]); cajas('cierre', [(x, l * 73, 7, 5.4, 4, 12, 0) for l in (-1, 1)], [M['plas']])
    def torre_aletas(cx, cy, w, h, z, n, eje_):                                                           # disipadores con aletas
        C = [(cx, cy, 2.5, w, h, 3., 0)]
        for i in range(n): u = (i + .5) / n - .5; C.append((cx, cy + u * h, 3 + z / 2, w, h / n * .42, z * (.72 + .28 * cos_(u * 3)), 0) if eje_ == 'y' else (cx + u * w, cy, 3 + z / 2, w / n * .42, h, z * (.72 + .28 * cos_(u * 3)), 0))
        cajas('aletas', C, [M['alu']]); toma(cx, cy, w + 2, h + 2)
    torre_aletas(-79, 4, 26, 92, 27, 21, 'y'); torre_aletas(-4, 72, 92, 20, 24, 23, 'x'); torre_aletas(58, -112, 46, 46, 10, 11, 'y')
    C = []                                                                                               # bobinas
    for p in [(-44, y) for y in np.arange(-38, 46, 11.6)] + [(x, 47) for x in np.arange(-34, 30, 11.6)]: C += [(*p, 4.2, 9.6, 9.6, 8.4, 0), (*p, 8.6, 7.6, 7.6, .5, 1)]; toma(*p, 10.4, 10.4)
    cajas('bobinas', C, [M['ferrita'], M['alu']])
    co = torno('condensador', [(0, 0), (3.0, 0), (3.15, .4), (3.15, 10.2), (2.9, 10.8), (2.5, 10.95), (0, 10.95)], M['alu'], 30, None, 40); tp = plancha('marca', [[(cos_(a) * 2.5, sen(a) * 2.5) for a in np.linspace(.35, pi - .35, 14)]], 10.96, 11.0, .001, M['azul']); co = une_mallas('condensador', [co, tp]); n = 0
    for p in [(-55, y) for y in np.arange(-40, 48, 7.4)] + [(x, 57) for x in np.arange(-36, 34, 7.4)] + [tuple(r.uniform(-140, 140, 2)) for _ in range(90)]:
        if libre(*p, 6.6, 6.6, .3): o = une(D.objects.new('cond', co.data)); o.location = (*p, .1); o.rotation_euler = (0, 0, r.uniform(0, 6.28)); e = r.choice([.7, 1., 1.25]) if n > 24 else 1.; o.scale = (e, e, e * r.uniform(.9, 1.2)); toma(*p, 6.6 * e, 6.6 * e); n += 1
    D.objects.remove(co)
    for y in (-78, -98, -124):                                                                            # ranuras largas
        if y != -124: caja('pcie', (-46, y, 5.5), (92, 7.6, 11), M['plas'], .4); caja('pcie h', (-46, y, 11.02), (88, 1.5, .1), M['negro'], .01); cajas('grapa', [(-46 + k * 7.1, y + l * 3.9, 5, 5., .25, 9, 0) for k in range(-6, 7) for l in (-1, 1)], [M['acero']]); toma(-46, y, 93, 9)
    caja('m2', (-44, -111, 3.4), (80, 20, 1), M['pcb2'], .1); cajas('m2 chips', [(-70, -111, 4.6, 15, 14, 1.4, 0), (-48, -111, 4.6, 14, 13, 1.4, 0), (-28, -111, 4.6, 12, 12, 1.4, 0)], [M['negro']]); toma(-44, -111, 82, 22)
    caja('sfp', (-8, 128, 7.2), (17, 52, 14.4), M['acero'], .5); toma(-8, 128, 18, 54); C, Cn = [], []      # jaula del cable de fibra y conectores de atrás
    for x, w in ((-62, 30), (-32, 20), (24, 26), (56, 30), (98, 34)): C.append((x, 133, 11, w, 30, 22, 0)); toma(x, 133, w + 1, 31)
    cajas('conectores', C, [M['acero']])
    C, E = [], []                                                                                         # chips y piececitas
    for _ in range(620):
        w, h = r.choice([(12, 12), (9, 9), (7, 5), (5, 4), (14, 10), (4, 3)], p=(.06, .12, .2, .3, .04, .28)); x, y = r.uniform(-144, 144, 2)
        if libre(x, y, w + 2, h + 2): C.append((x, y, .9, w, h, 1.4, 0)); toma(x, y, w + 2, h + 2); k = int(w / .9); C += [(x + (i - (k - 1) / 2) * .9, y + l * (h / 2 + .45), .35, .36, .9, .5, 1) for i in range(k) for l in (-1, 1)]
    for _ in range(5200):
        x, y = r.uniform(-147, 147, 2); w, h = r.choice([(1.6, .8), (1., .5), (2., 1.25), (.8, 1.6), (.5, 1.)], p=(.3, .3, .1, .2, .1))
        if libre(x, y, w, h, .25):
            z = h * .5 if w > h else w * .5; C += [(x, y, z / 2 + .1, w * .62 if w > h else w, h if w > h else h * .62, z, 2 if r.random() < .6 else 0)] + ([(x + l * w * .4, y, z / 2 + .1, w * .2, h, z * 1.05, 1) for l in (-1, 1)] if w > h else [(x, y + l * h * .4, z / 2 + .1, w, h * .2, z * 1.05, 1) for l in (-1, 1)])
            if r.random() < .085: E.append((x, y, z + .35, .9, .9, .5, int(r.integers(0, 3))))
    cajas('piezas', C, [M['negro'], M['estano'], M['ceram']]); cajas('leds', E, [M['neon c'], M['neon a'], M['neon b']])


@guarda
def telon(nombre):
    """Racks de servidores a lo lejos: pilotos en columnas, que el desenfoque convierte en luces redondas."""
    n = Nodos(nombre); s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); F = n('ShaderNodeValue'); F.name = 'F'; a = n.mate('MULTIPLY', s.outputs[0], 260.); b = n.mate('MULTIPLY', s.outputs[1], 90.); ce = n('ShaderNodeCombineXYZ', {0: n.mate('FLOOR', a), 1: n.mate('FLOOR', b)}).outputs[0]; w = n('ShaderNodeTexWhiteNoise', {'Vector': ce}, noise_dimensions='2D'); co = n.mate('FLOOR', n.mate('DIVIDE', a, 5.)); ra = n('ShaderNodeTexWhiteNoise', {'W': co}, noise_dimensions='1D').outputs[0]; ba = n.mate('FLOORED_MODULO', n.mate('FLOOR', a), 5.); x = n.mate('SUBTRACT', n.mate('FRACT', a), .5); y = n.mate('SUBTRACT', n.mate('FRACT', b), .5); d = n.mate('SQRT', n.mate('ADD', n.mate('MULTIPLY', x, x), n.mate('MULTIPLY', y, y))); on = n.mate('MULTIPLY', n.mate('MULTIPLY', n.mate('LESS_THAN', d, .30), n.mate('LESS_THAN', ba, 2.5)), n.mate('GREATER_THAN', w.outputs[0], n.mate('ADD', .80, n.mate('MULTIPLY', ra, .22)))); alto = n.mate('POWER', n.mate('SUBTRACT', 1., s.outputs[1]), 1.6); c = n.rampa(w.outputs[1], [(0., (.05, .42, 1.)), (.55, (.10, .75, 1.)), (.56, (1., .42, .08)), (.80, (1., .55, .16)), (.81, (.9, .95, 1.))], 'CONSTANT')
    m = n.fin(n('ShaderNodeEmission', {0: c, 1: n.mate('MULTIPLY', n.mate('MULTIPLY', on, alto), n.mate('MULTIPLY', F, 2.6))})); m.cycles.emission_sampling = 'NONE'; return m


def monta_ciudad():
    O = dict(cam=camara(), niebla=(5, 400)); ambiente((.06, .11, .20), .04); M = dict(plas=liso('plas', (.008, .009, .011), .42, grano=.2), pcb2=liso('pcb2', (.006, .012, .016), .35), alu=acero('alu', (.20, .215, .235), .32, (1, 30, 1), 1.4, .2), negro=liso('chip', (.010, .011, .013), .46, grano=.25, esc=3.), acero=acero('chapa', (.42, .43, .45), .28, (1, 1, 1), 2.), ferrita=liso('ferrita', (.030, .032, .036), .55, .3, grano=.5, esc=1.2), azul=liso('tinta azul', (.01, .06, .28), .4), estano=acero('estano', (.72, .73, .75), .24, (1, 1, 1), 3.), ceram=liso('ceram', (.24, .17, .10), .5))
    M['neon'] = neon('neon barra', (.035, .24, 1.), 2.6); M['neon c'] = neon('neon c', (.10, .62, 1.), 26.); M['neon a'] = neon('neon a', (1., .46, .10), 26.); M['neon b'] = neon('neon b', (.9, .95, 1.), 22.); O['neones'] = [M[k] for k in ('neon', 'neon c', 'neon a', 'neon b')]
    p = objeto('placa', [(-150, -150, 0), (150, -150, 0), (150, 150, 0), (-150, 150, 0)], [(0, 1, 2, 3)], solder('pcb'), False); O['pcb'] = D.materials['pcb']; objeto('abajo', [(-4000, -4000, -6), (4000, -4000, -6), (4000, 4000, -6), (-4000, 4000, -6)], [(0, 1, 2, 3)], liso('mesa n', (.002, .003, .005), .25), False); edificios(M)
    # procesador: base, marco y tapa partida en dos
    caja('zocalo', (0, 0, 1.5), (56, 56, 3), M['plas'], .4); caja('sustrato', (0, 0, 3.6), (45, 45, 1.3), liso('sustrato', (.010, .040, .030), .35), .1); [caja('marco', p_, q_, M['acero'], .35) for p_, q_ in (((-25.5, 0, 4.6), (4, 55, 2.2)), ((25.5, 0, 4.6), (4, 55, 2.2)), ((0, 25.5, 4.6), (47, 4, 2.2)), ((0, -25.5, 4.6), (47, 4, 2.2)))]; [tornillo('t', (x * 25.5, y * 25.5, 5.6), 1.5, M['estano']) for x in (-1, 1) for y in (-1, 1)]
    ni = acero('niquel', (.66, .67, .69), .20, (1, 40, 1), .9, .3); O['tapas'] = []
    for l in (-1, 1): g = vacio('tapa', (0, 0, 0)); caja('media tapa', (l * 9.55, 0, 6.3), (19., 38, 3.2), ni, .5, g); O['tapas'].append((l, g))
    O['dado'] = caja('dado', (0, 0, 4.9), (17, 20, 1.2), liso('dado si', (.03, .03, .04), .1, .6), .1); k = luz_mat('nucleo', (1., .44, .07), 0.); O['nucleo'] = k; cajas('celdas', [((i - 3.5) * 2.0, (j - 4) * 2.1, 5.53, 1.55, 1.65, .06, 0) for i in range(8) for j in range(9)], [k])
    O['cartel'] = cartel('paso 1', 'paso1', 58, 15.95, nx=520); O['ch'] = Chispas('chispas c', 150, emite('chispa', (1., .42, .10), 95.), *_abanico(150, T_P1, (0, -47, .4), 29, 8, 70), g=-420., grosor=.10, largo=.25, suelo=.1, freno=2.4)
    an = np.linspace(0, 2 * pi, 65); O['telon'] = objeto('telon', [(560 * cos_(a), 560 * sen(a), z) for z in (-5, 620) for a in an], [(i, i + 1, 66 + i, 65 + i) for i in range(64)], telon('telon'), True, uv=[(a / 2 / pi, v) for v in (0, 1) for a in an])
    # jefe y agentes
    b = agente_malla('jefe', (1., .50, .10), True, 11.); O['jefe'] = b; b.rotation_mode = 'QUATERNION'; i = np.arange(NA) + .5; f = np.arccos(1 - 2 * i / NA); th = pi * (1 + 5 ** .5) * i; S = np.stack([np.sin(f) * np.cos(th), np.sin(f) * np.sin(th), np.cos(f)], -1); S = S[np.argsort(-S[:, 2] + .15 * S[:, 0])]; O['S'] = S; r = np.random.default_rng(3); u = np.linspace(0, 1, NA); O['tk'] = T_REPARTE + (T_LISTO - T_REPARTE) * (1 - (1 - u) ** .72) ; O['ts'] = T_SALE + r.uniform(0, .20, NA); O['fa'] = r.uniform(0, 6.28, NA)
    def sitio(k, t):
        q = S[k]; e = t - O['tk'][k]; c = JEFE + [0, 0, 1.2 * sen(t * 2.1)]; an = .42 * (t - T_REPARTE); q = np.array([q[0] * cos_(an) - q[1] * sen(an), q[0] * sen(an) + q[1] * cos_(an), q[2]]); R_ = 27 * (1 + .03 * sen(t * 2.4 + O['fa'][k])); p = c + q * (3 + (R_ - 3) * (1 - math.exp(-9 * max(e, 0)) * cos_(7 * max(e, 0)))); s = (t - O['ts'][k]) / .30
        if s > 0: k_ = min(s, 1.6) ; a = np.array([-8, 103, 7.4]) ; v = k_ ** 2.0; m = p + (a - p) * min(v, 1.) + np.array([0, 0, 26.]) * sen(pi * min(v, 1.)) * .6 ; dd = m - c; rr_ = max(float(np.linalg.norm(dd)), 1e-3); m = c + dd * max(rr_, 9.5 * (1 - min(v, 1.))) / rr_; p = m if v < 1 else a + np.array([0, (v - 1) * 160, 0])
        return p
    O['sitio'] = sitio; O['e'] = Enjambre(NA, sitio, 1.25, 10, .010, .26, estela=5., nombre='agentes'); O['r'] = Rayos(NA, (1., .46, .08), 3.2)
    O['boca'] = torno('boca fibra', [(0, 0), (3.6, 0)], luz_mat('boca', (.35, .75, 1.), 0.), 40); O['boca'].rotation_euler = (pi / 2, 0, 0); O['boca'].location = (-8, 101.7, 7.4); aro = torno('aro boca', [(3.6, 0), (4.6, 0), (4.6, 2.2), (3.6, 2.2), (3.6, 0)], M['estano'], 48); aro.rotation_euler = (pi / 2, 0, 0); aro.location = (-8, 102, 7.4)
    O['l1'] = area('luna', (-150, 190, 130), (0, 0, 0), 90, 0, FRIO, 160); O['l2'] = area('lado', (170, -90, 90), (0, 0, 0), 50, 0, (.60, .74, 1.), 120); O['l3'] = punto('sale', (0, 0, 14), 0, (1., .50, .12), 6.); O['l4'] = punto('jefe luz', (0, 0, 40), 0, (1., .52, .14), 5.); O['l5'] = area('cartel luz', (-30, -95, 42), (0, -47, 0), 16, 0, (1., .93, .84), 34); return O


def _abanico(n, t0, c, hw, hh, v, sem=1):
    """Chispas que salen de los bordes de un cartel tumbado: (nace, sitio), velocidad, vida."""
    r = np.random.default_rng(sem); a = r.uniform(0, 2 * pi, n); d = np.stack([np.cos(a), np.sin(a)], -1); k = np.minimum(hw / np.maximum(abs(d[:, 0]), 1e-6), hh / np.maximum(abs(d[:, 1]), 1e-6)); P = np.c_[d * k[:, None], np.zeros(n)] + np.array(c); el = r.beta(1.4, 2.4, n) * 1.2 + .05; f = v * r.gamma(2., .5, n); V = np.c_[d * (np.cos(el) * f)[:, None], np.sin(el) * f * 1.3]; return (t0 + r.uniform(0, .02, n), P), V, r.gamma(3., .17, n) + .12


CAMU = [(8.80, (-36, -156, 108, -14, -82, 0, 64, 18)), (9.05, (-32, -144, 90, -9, -68, 0, 64, 13)), (9.55, (-8, -130, 60, 4, -52, 0, 62, -5)), (10.15, (22, -117, 45, 7, -42, 0, 60, -14)), (10.75, (16, -113, 59, 2, -42, 0, 54, -5)), (11.25, (8, -108, 70, 0, -37, 2, 50, 0)), (11.72, (0, -97, 65, 0, -14, 17, 54, 2)), (12.35, (-16, -80, 50, 0, 0, 34, 60, 4)), (13.0, (-27, -70, 54, 0, 0, 42, 62, 5)), (13.8, (-38, -58, 60, 0, 2, 44, 62, 4)), (14.45, (-42, -50, 60, 0, 6, 44, 64, 1)), (14.68, (-35, -46, 55, -2, 28, 37, 66, -5)), (14.86, (-21, -16, 37, -6, 72, 15, 72, -6)), (14.97, (-10, 52, 47, -8, 102, 9, 80, 0)), (15.05, (-8, 84, 25, -8, 106, 6.5, 88, 0)), (15.10, (-8, 95, 9.5, -8, 125, 6.8, 94, 0)), (15.14, (-8, 100.6, 7.4, -8, 140, 7.4, 96, 0))]


def pon_ciudad(O, t):
    x = 250 * (1 - sm(t, T_LUZ - .05, T_LUZ + .02)) * 0 + 330 * limita((t - T_LUZ) / 1.5) ** .9; n = O['pcb'].node_tree.nodes; n['T'].outputs[0].default_value = t * 1.0; n['F'].outputs[0].default_value = 3.1 * (1 + 1.1 * math.exp(-abs(t - T_ABRE - .2) / .25)); n['X'].outputs[0].default_value = 1e4
    # se enciende de fuera (por donde entra el dron) hacia el procesador y lo de detrás
    k = sm(t, T_LUZ, T_LUZ + .25); n['F'].outputs[0].default_value *= k
    for m, f in zip(O['neones'], (2.6, 26., 26., 22.)): m.node_tree.nodes['F'].outputs[0].default_value = f * k; m.node_tree.nodes['X'].outputs[0].default_value = x if t < T_LUZ + 1.5 else 1e4
    D.materials['telon'].node_tree.nodes['F'].outputs[0].default_value = k; O['l1'].data.energy = 2.3e5 * k; O['l2'].data.energy = 7e4 * k; O['l5'].data.energy = 2.6e4 * sm(t, T_P1 - .3, T_P1 - .1) * (1 - .55 * sm(t, T_P1 + .7, T_P1 + 1.4))
    te = golpe(O['cartel'], t, T_P1, (0, -47, .6), 46); O['ch'].pon(t)
    a = entra(t, T_ABRE, T_ABRE + .5) if 'entra' in globals() else frena((t - T_ABRE) / .5)
    for l, g in O['tapas']: g.location = (l * 11.6 * a, 0, 1.3 * sm(t, T_ABRE - .06, T_ABRE + .05))
    b = sm(t, T_ABRE, T_ABRE + .25); luz(O['nucleo'], 24 * b * (.85 + .15 * sen(t * 23))); O['l3'].data.energy = 9000 * b * (1 - .5 * sm(t, T_ABRE + .55, T_ABRE + 1.15)); O['l3'].location = (0, 0, 9)
    j = O['jefe']; s = frena((t - T_ABRE - .08) / .62); j.hide_render = s <= 0; p = Ve((0, 0, mez(6, JEFE[2], s) + 1.2 * sen(t * 2.1) * s)); fu = sm(t, T_SALE + .10, T_SALE + .38); p = p.lerp(Ve((-8, 103, 7.4)), fu ** 2); j.location = p; e = (.6 + 4.2 * s + .55 * sum(math.exp(-((t - q) / .05) ** 2) for q in O['tk'][::3])) * (1 - .72 * fu); j.scale = (e,) * 3; j.rotation_quaternion = giro(8 * sen(t * 1.3), 10 * sen(t * .9), t * 95); O['l4'].location = p; O['l4'].data.energy = 2.4e4 * s * (1 - fu)
    viva = t >= O['tk']; ed = np.maximum(t - O['tk'], 0); P = O['e'].pon(t, tam=1.25 * (1 + .9 * np.exp(-ed / .09)) * (1 - .55 * np.array([sm(t, q + .14, q + .30) for q in O['ts']])), viva=viva & (t < O['ts'] + .34)); w = .20 * np.exp(-ed / .16) * viva + .045 * viva * (.5 + .5 * np.sin(t * 9 + O['fa'])) ; O['r'].pon(np.array(p), P, w * (1 - sm(t, T_SALE - .15, T_SALE)))
    luz(D.materials['boca'], 20 * sm(t, T_SALE - .2, T_SALE + .05))
    v = pista(t, CAMU); q = Ve(v[:3]); A = Ve(v[3:6]); q += Ve((te * 1.0 * sen(t * 97), 0, te * 1.3 * cos_(t * 83))); enfoca(O['cam'], q, A, float(v[6]), (A - q).length * mez(.62, 1., sm(t, 10.6, 11.1)), mez(.9, .55, sm(t, 10.6, 11.2)) , float(v[7]) + te * 1.2 * sen(t * 71)); O['cam'].data.clip_start = .1


ESC = dict(ciudad=(monta_ciudad, pon_ciudad))
