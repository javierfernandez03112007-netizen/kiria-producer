"""Escena «canon» (2,1–8,95 s): cañón de matrículas que se giran al paso del dron; al fondo escriben «DGT»; el enjambre de la IA lo revienta; queda una matrícula en blanco y la cámara entra por el agujero de su tornillo."""
from comun import *
from plan import *
MED, ALTO_, Y0, YF, Y1, Y2 = 17., 190., -30., 400., 575., 725.                           # medio ancho del cañón, media altura, principio, final, muro «DGT», matrícula en blanco
def eje(y): return 27 * np.sin(np.asarray(y) / 78. + .5) * (1 - _s(y, 190, 375))
def pared(Y, Z, lado): return eje(Y) + lado * (MED + 1.7 * np.sin(Y / 41. + Z / 33. + lado) + .35 * np.sin(Z / 8. + Y / 19.) )
def _s(x, a, b): u = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)


@guarda
def retro(nombre, atlas, G=1.75, D0=52., dorso=.022, celdas=(8, 16, 1)):
    """Matrícula reflectante: devuelve la luz del dron a quien la mira (como las de verdad de noche). Por detrás, aluminio. El nodo F la enciende o apaga."""
    n = Nodos(nombre); uv = n('ShaderNodeTexCoord').outputs['UV']; c = n('ShaderNodeTexImage', {0: uv}, image=tex(atlas)).outputs[0]; ge = n('ShaderNodeNewGeometry'); d = n('ShaderNodeCameraData').outputs['View Distance']; f = n('ShaderNodeValue'); f.name = 'F'; f.outputs[0].default_value = 1.
    co = n.mate('ABSOLUTE', n('ShaderNodeVectorMath', {0: ge.outputs['Normal'], 1: ge.outputs['Incoming']}, operation='DOT_PRODUCT').outputs['Value']); x = n.mate('DIVIDE', d, D0); e = n.mate('DIVIDE', n.mate('MULTIPLY', n.mate('POWER', co, 1.25), G), n.mate('ADD', 1., n.mate('MULTIPLY', x, x))); ce = n('ShaderNodeVectorMath', {0: n('ShaderNodeMapping', {'Vector': uv, 'Scale': celdas}).outputs[0]}, operation='FLOOR').outputs[0]; po = n('ShaderNodeVectorMath', {0: n('ShaderNodeMapping', {'Vector': n('ShaderNodeTexCoord').outputs['Object'], 'Scale': (.19, .19, .42)}).outputs[0]}, operation='FLOOR').outputs[0]; h = n('ShaderNodeTexWhiteNoise', {0: n('ShaderNodeVectorMath', {0: ce, 1: po}, operation='ADD').outputs[0]}, noise_dimensions='3D').outputs[0]; e = n.mate('MULTIPLY', n.mate('MULTIPLY', e, f), n.mate('ADD', .38, n.mate('MULTIPLY', n.mate('POWER', h, .8), .78)))
    cara = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .30, 'Coat Weight': .4, 'Coat Roughness': .1, 'Normal': n('ShaderNodeBump', {'Strength': .8, 'Distance': .04, 'Height': n('ShaderNodeTexImage', {0: uv}, image=tex(atlas + '_z', False)).outputs[0]}).outputs[0], 'Emission Color': c, 'Emission Strength': e})
    q = n.ruido(.35, 3.); det = n('ShaderNodeBsdfPrincipled', {'Base Color': (.42, .44, .47, 1), 'Metallic': .9, 'Roughness': n.mate('ADD', .24, n.mate('MULTIPLY', q, .3)), 'Emission Color': (.55, .70, 1., 1), 'Emission Strength': n.mate('MULTIPLY', n.mate('MULTIPLY', e, dorso), n.mate('ADD', .4, q))}); m = n.fin(n('ShaderNodeMixShader', {0: ge.outputs['Backfacing'], 1: cara, 2: det})); m.cycles.emission_sampling = 'NONE'; return m


@guarda
def brasa(nombre, col, f, D0=70.):
    """Luz de detrás de las placas: se apaga con la distancia (nodo F = fuerza)."""
    n = Nodos(nombre); v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; x = n.mate('DIVIDE', n('ShaderNodeCameraData').outputs['View Distance'], D0); w = n('ShaderNodeValue'); w.name = 'R'; w.outputs[0].default_value = 0.; s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}); r = n.mate('SQRT', n.mate('ADD', n.mate('POWER', n.mate('ABSOLUTE', s.outputs[0]), 2.), n.mate('POWER', n.mate('ABSOLUTE', n.mate('MULTIPLY', s.outputs[2], .8)), 2.)))
    m = n.fin(n('ShaderNodeMixShader', {0: n.mate('LESS_THAN', r, w), 1: n('ShaderNodeEmission', {0: (*col, 1), 1: n.mate('DIVIDE', v, n.mate('ADD', 1., n.mate('MULTIPLY', x, x)))}).outputs[0], 2: n('ShaderNodeBsdfTransparent').outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m


class Placas:
    """Miles de matrículas en una sola malla: cada una, ocho vértices que se recolocan en cada fotograma."""
    def __init__(s, nombre, C, R, U, N, hw, hh, mat, cols, filas, r, corte=.22):
        s.C, s.R, s.U, s.N = (np.asarray(q, float) for q in (C, R, U, N)); n = len(C); c = corte * hh * 2; s.p = np.array([(-hw + c, -hh), (hw - c, -hh), (hw, -hh + c), (hw, hh - c), (hw - c, hh), (-hw + c, hh), (-hw, hh - c), (-hw, -hh + c)]); s.n = n
        i, j = r.integers(0, cols, n), r.integers(0, filas, n); u = (s.p[:, 0] + hw) / (2 * hw); v = (s.p[:, 1] + hh) / (2 * hh); uv = np.stack([(i[:, None] + u[None]) / cols, (j[:, None] + v[None]) / filas], -1).reshape(-1, 2); s.o = objeto(nombre, np.zeros((n * 8, 3)), np.arange(n * 8).reshape(n, 8), mat, False, uv=uv); s.o['deforma'] = 1
    def pon(s, a, dP=0., giro2=None):
        """a = vuelta de cada una sobre su eje largo (0 = cara al cañón, π = de espaldas); dP = desplazamiento; giro2 = otro giro, sobre la normal."""
        ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; U = s.U * ca + s.N * sa; R_ = s.R; C = s.C + dP
        if giro2 is not None: cb, sb = np.cos(giro2)[:, None], np.sin(giro2)[:, None]; W = np.cross(R_, U); R_ = R_ * cb - W * sb
        V = C[:, None] + R_[:, None] * s.p[None, :, 0, None] + U[:, None] * s.p[None, :, 1, None]; s.o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.o.data.update()


LET = dict(D=['######.', '######.', '#######', '#######'] + ['##...##'] * 12 + ['#######', '#######', '######.', '######.'], G=['.#####.', '.#####.', '#######', '#######', '##...##', '##...##', '##.....', '##.....', '##.....', '##.####', '##.####', '##.####', '##...##', '##...##', '##...##', '##...##', '#######', '#######', '.#####.', '.#####.'], T=['#######'] * 4 + ['..###..'] * 16)
NEC = 27                                                                                                # columnas del muro


def monta_canon():
    O = dict(cam=camara(), niebla=(5, 90)); ambiente((.05, .09, .16), .05); r = np.random.default_rng(7); py, pz = 5.32, 1.17; ys = np.arange(Y0, YF, py); zs = np.arange(-ALTO_, ALTO_, pz); O['M'] = []
    for lado in (-1, 1):
        Y, Z = (q.ravel() for q in np.meshgrid(ys, zs)); Y = Y + (np.round(Z / pz).astype(int) % 2) * py / 2; X = pared(Y, Z, lado); g = (pared(Y + .5, Z, lado) - pared(Y - .5, Z, lado))
        N = np.stack([-lado * np.ones_like(Y), g * lado, 0 * Y], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); U = np.tile([0., 0., 1.], (len(Y), 1)); R_ = np.cross(U, N); P = Placas(f'muro{lado}', np.stack([X, Y, Z], -1), R_, U, N, 2.6, .55, retro('retro largas', 'atlas'), 8, 16, r); P.j = r.normal(0, 5., P.n); P.f = r.uniform(.75, 1.25, P.n); P.v = r.uniform(0, 6.28, P.n); O['M'].append(P)
        # detrás de las placas, luz ámbar: solo se cuela mientras giran
        k, z = np.arange(Y0 - 5, YF + 6, 4.), np.arange(-ALTO_ - 2, ALTO_ + 6, 6.); a, b = np.meshgrid(k, z); V = np.stack([pared(a, b, lado) + lado * 1.15, a, b], -1).reshape(-1, 3); i = np.arange(a.size).reshape(a.shape); objeto(f'trasera{lado}', V, np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), brasa('trasera', (1., .34, .04), 1.2, 55.), True)
    # muro del fondo: «DGT»
    px, pz2 = 3.56, 2.36; f2 = np.arange(-62, 62); C = np.array([((c - (NEC - 1) / 2) * px, Y1, z * pz2) for z in f2 for c in range(-9, NEC + 9)]); m = len(C); O['W'] = W = Placas('fondo', C, np.tile([1., 0, 0], (m, 1)), np.tile([0, 0, 1.], (m, 1)), np.tile([0, -1., 0], (m, 1)), 1.7, 1.1, retro('retro cuadradas', 'atlas2', 2.7, 300., .022, (8, 4, 1)), 8, 4, r, .12)
    L = np.zeros((len(f2), NEC + 18), bool); base = 62 - 10
    for q, c0 in zip('DGT', (1, 10, 19)):
        for i, fila in enumerate(LET[q]):
            for j, x in enumerate(fila): L[base + 19 - i, 9 + c0 + j] = x == '#'
    W.letra = L.ravel(); W.t = T_DGT + np.clip((C[:, 0] + 48) / 96, 0, 1) * .28 + r.uniform(0, .16, m); W.r = r.uniform(0, 1, (m, 6)); d = np.hypot(C[:, 0], C[:, 2] * .8); W.d = d; W.t0 = T_ROMPE + .0042 * d + r.uniform(0, .05, m)
    u = np.stack([C[:, 0], 0 * d, C[:, 2]], -1) / np.maximum(d, 1.)[:, None]; fu = 190 * np.exp(-d / 42.) + 10; W.V = u * (fu * r.uniform(.5, 1.3, m))[:, None] + np.stack([r.normal(0, 7, m), np.where(r.uniform(0, 1, m) < .30, -1., 1.) * r.uniform(.2, 1.1, m) * fu, r.normal(0, 7, m)], -1)
    objeto('trasera fondo', [(-80, Y1 + 1.4, -147), (80, Y1 + 1.4, -147), (80, Y1 + 1.4, 147), (-80, Y1 + 1.4, 147)], [(0, 1, 2, 3)], brasa('trasera f', (1., .34, .04), .55, 300.), False); O['trf'] = D.objects['trasera fondo']
    # el enjambre adelanta al dron y se junta para atravesar el muro
    n = 64; O['a'] = a = dict(t=r.uniform(-.34, .42, n), th=r.uniform(0, 2 * pi, n), w=r.choice([-1, 1], n) * r.uniform(3., 7., n), R=r.uniform(5., 13.5, n), f=r.uniform(0, 6.28, n), v=r.uniform(210, 300, n))
    def sitio(k, t):
        e = t - T_ENJ - a['t'][k]; y = float(ruta(T_ENJ + a['t'][k])[1]) + 4 + a['v'][k] * e; c = _s(y, Y1 - 120, Y1 + 20); c2 = _s(y, YF - 20, YF + 60); th = a['th'][k] + a['w'][k] * e; R_ = a['R'][k] * (1 + 1.5 * c2) * (1 - .62 * c) + 1.2 * sen(9 * e + a['f'][k]); return (float(eje(y)) + R_ * cos_(th), y, R_ * .9 * sen(th) + 3)
    O['e'] = Enjambre(n, sitio, .55, 12, .0055, .085, estela=5.); O['lu'] = [punto(f'lu{k}', (0, 0, 0), 0, AMBAR, .5) for k in range(5)]
    # la matrícula en blanco, con sus dos agujeros
    O['h'] = h = vacio('heroe', (0, Y2, 0)); h.rotation_mode = 'QUATERNION'; p = plancha('en blanco', [rr(3.4, 2.2, .10)] + [aro_(.062, x, z, 28) for x, z in AGU], -.012, 0., .004, acero('canto placa', (.7, .71, .73), .3), h); p.rotation_euler = (pi / 2, 0, 0); k = chapa_agujeros('cara blanca', 'h_lisa'); q = plancha('cara', [rr(3.38, 2.18, .095)] + [aro_(.066, x, z, 28) for x, z in AGU], .0005, .0012, .0001, k, h); q.rotation_euler = (pi / 2, 0, 0); O['mh'] = k; O['cur'] = caja('cursor', (-.95, -.012, -.05), (.105, .018, 1.22), liso('tinta', (.012, .012, .014), .3), .006, h)
    m = 620; rr_ = np.random.default_rng(3); C = [np.array([0., Y2, 0.])]
    while len(C) <= m:                                                                                  # ninguna a menos de una diagonal de otra: no se atraviesan
        ra, th = 3.1 + 25 * rr_.random() ** 1.35, rr_.uniform(0, 2 * pi); q = np.array([ra * cos_(th), rr_.uniform(Y1 + 16, Y2 + 46), ra * sen(th) * 1.25])
        if np.linalg.norm(np.array(C) - q, axis=1).min() > 4.35: C.append(q)
    C = np.array(C[1:]); u = rr_.normal(0, 1, (m, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(u, rr_.normal(0, 1, (m, 3))); w /= np.linalg.norm(w, axis=1, keepdims=True); O['F'] = F = Placas('flotan', C, u, w, np.cross(u, w), 1.7, 1.1, retro('retro flotan', 'atlas2', .55, 13., .05, (8, 4, 1)), 8, 4, rr_, .12); F.a = rr_.uniform(0, 6.28, m); F.w = rr_.normal(0, .55, m); F.b = rr_.normal(0, .30, m); F.V = rr_.normal(0, .035, (m, 3))
    O['adel'] = area('adelante', (0, 100, 46), (0, 0, 0), 16, 0, FRIO, 50.); O['cl'] = area('lejana', (-16, Y2 + 36, 22), (0, Y2 - 6, 0), 9, 0, FRIO, 16.)
    O['fh'] = area('foco heroe', (1.2, Y2 - 2.6, 5.6), (0, Y2, 0), 1.3, 0, (1., .96, .90)); O['ch'] = area('contra heroe', (-4.2, Y2 + 3.2, 1.6), (0, Y2, 0), .8, 0, FRIO, 3.); O['rh'] = area('reflejo heroe', (3.4, Y2 - 4.5, -2.4), (0, Y2, 0), 1.2, 0, AMBAR, 2.5); return O


AGU = ((-1.0, .80), (1.40, .80))                                                                        # los agujeros de los tornillos (x, z)
@guarda
def chapa_agujeros(nombre, img):
    """Cara blanca sin letras, con la banda azul; coordenadas del objeto (3,4 × 2,2)."""
    n = Nodos(nombre); u = n('ShaderNodeMapping', {'Vector': n('ShaderNodeTexCoord').outputs['Object'], 'Location': (.5, .5, 0), 'Scale': (1 / 3.4, 1 / 2.2, 1)}).outputs[0]; c = n('ShaderNodeTexImage', {0: u}, image=tex(img), extension='EXTEND').outputs[0]; z = n('ShaderNodeTexImage', {0: u}, image=tex(img + '_z', False), extension='EXTEND').outputs[0]; q = n.ruido(2.2, 5.); suc = n.rampa(q, [(.30, (.80, .80, .78)), (.62, (1, 1, 1))]); k = n('ShaderNodeMix', {0: .55, 6: c, 7: suc}, data_type='RGBA', blend_type='MULTIPLY').outputs[2]
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': k, 'Roughness': n.mate('ADD', .2, n.mate('MULTIPLY', q, .18)), 'Coat Weight': .35, 'Coat Roughness': .12, 'Normal': n('ShaderNodeBump', {'Strength': .9, 'Distance': .03, 'Height': n.mate('ADD', z, n.mate('MULTIPLY', n.ruido(90., 2.), .03))}).outputs[0], 'Emission Color': c, 'Emission Strength': 0.}); b.name = 'E'; return n.fin(b)


YC = [(1.9, -14.), (2.10, 0.), (2.35, 36.), (2.70, 108.), (3.10, 202.), (3.45, 285.), (3.80, 352.), (4.30, 410.), (4.75, 448.), (5.10, 498.), (5.45, 575.), (5.75, 650.), (5.95, 690.), (6.15, 709.), (6.45, 715.6), (7.0, 718.6), (7.6, 719.9), (8.15, 720.6), (8.45, 721.7), (8.65, 723.35), (8.80, 724.50), (8.90, 724.89), (8.97, 725.03), (9.1, 725.3)]
def ruta(t):
    """Por dónde va el dron: (x, y, z)."""
    y = pista(t, YC); k = 1 - float(_s(y, 300, 420)); h = sm(t, 7.6, 8.55); return (float(eje(y)) + 8.5 * sen(y / 33.) * k + AGU[1][0] * h, y, 11 * sen(y / 47. + .5) * k + 1.3 * (1 - sm(t, 5.5, 7.2)) * (1 - k) + AGU[1][1] * h)


def pon_canon(O, t):
    y = pista(t, YC)
    for P in O['M']:
        u = (y + 50 + P.j - P.C[:, 1] + .10 * np.abs(P.C[:, 2])) / 21. * P.f; u = np.clip(u, 0, 3.); a = pi * np.exp(-3.2 * u) * np.cos(2.6 * u * P.f); a = np.where(u <= 0, pi, a); d = np.abs(P.C[:, 1] - y); a = a + .30 * np.exp(-d / 16.) * np.sin(t * 34 + P.v) * np.exp(-np.abs(P.C[:, 2]) / 26.); P.pon(a) if t < T_ROMPE + .5 else None; P.o.hide_render = t > T_ROMPE + .45
    W = O['W']; s = np.clip((t - W.t) / .16, 0, 1); cara = np.where(W.letra, 1., 0.); ru = np.zeros(W.n)
    for k in range(3): z = T_DGT - .42 + .13 * k; x = np.clip((t - z - .1 * W.r[:, k]) / .12, 0, 1); ru = ru + (W.r[:, 3 + k] < .30) * np.sin(pi * np.clip((t - z) / .24, 0, 1)) * x
    a = pi * (1 - np.clip(np.where(t < W.t, ru, cara * s * s * (3 - 2 * s)), 0, 1)); e = np.maximum(t - W.t0, 0.); k = 3.1; d = (1 - np.exp(-k * e)) / k + .010 * e; dP = W.V * d[:, None]; r0 = np.hypot(W.C[:, 0] + dP[:, 0], W.C[:, 2] + dP[:, 2]); falta = np.maximum(0, 10.5 - r0) * _s(e, 0, .35); u = np.stack([W.C[:, 0] + .01, 0 * r0, W.C[:, 2]], -1); u /= np.linalg.norm(u, axis=1, keepdims=True); dP = dP + u * falta[:, None]
    W.pon(a + (W.r[:, 0] - .5) * 30 * d, dP, (W.r[:, 1] - .5) * 22 * d); luz(W.o.data.materials[0], (1.0 if t < T_ROMPE else 1.) * (1 - .965 * sm(t, T_OSC - .35, T_OSC + .15))); luz(D.materials['retro largas'], 1 - sm(t, T_OSC - .35, T_OSC)); luz(D.materials['trasera'], 1.2 * (1 - sm(t, T_OSC - .5, T_OSC - .1))); luz(D.materials['trasera f'], .55 + 1.6 * math.exp(-max(0, t - T_ROMPE) / .12) * (t > T_ROMPE)); D.materials['trasera f'].node_tree.nodes['R'].outputs[0].default_value = max(0., (t - T_ROMPE) / .0042 + 5) if t > T_ROMPE else 0.; O['trf'].hide_render = t > T_ROMPE + .5
    # enjambre y su luz
    en = T_ENJ - .5 < t < T_OSC + .3; O['e'].e.hide_render = not en
    if en:
        P = O['e'].pon(t, viva=[True] * O['e'].n); i = np.argsort(P[:, 1])[::-1][4::11][:5]
        for l, k in zip(O['lu'], i): l.location = P[k]; l.data.energy = 2600 * sm(t, T_ENJ - .3, T_ENJ) * (1 - sm(t, T_OSC - .3, T_OSC))
    else: [setattr(o, 'hide_render', True) for o in O['e'].O]; [setattr(l.data, 'energy', 0) for l in O['lu']]
    # la matrícula en blanco
    si = t > T_ROMPE; [setattr(o, 'hide_render', not si) for o in O['h'].children]; O['cur'].hide_render = not (si and t > 6.55 and (t - 6.55) % .62 < .36); F = O['F']; F.o.hide_render = not si; F.pon(F.a + F.w * (t - 5), F.V * (t - 5), F.b * (t - 5)) if si else None; g = sm(t, 5.75, 7.1); O['h'].rotation_quaternion = giro(0, 0, 0) @ giro(-26 * (1 - g) + 1.5 * sen(t * 1.7) * (1 - sm(t, 8., 8.5)), 14 * (1 - g), -64 * (1 - g) ** 1.4 + 3 * sen(t * 1.1) * (1 - sm(t, 7.9, 8.4))); v = sm(t, T_OSC, T_OSC + .7) * (1 - sm(t, 8.80, 8.90)); O['fh'].data.energy = 300 * v; O['ch'].data.energy = 380 * v; O['rh'].data.energy = 110 * v; O['cl'].data.energy = 5200 * sm(t, T_ROMPE, T_ROMPE + .5) * (1 - sm(t, 8.80, 8.90)); yf = y + 120; O['adel'].location = (float(eje(min(yf, YF + 30))), yf, 46); mira(O['adel'], O['adel'].location, Ve(ruta(t))); O['adel'].data.energy = 1.25e5 * (1 - sm(t, 3.3, 3.9))
    # cámara: mira hacia donde va y se inclina en las curvas
    p = Ve(ruta(t)); q = Ve(ruta(t + .16)); a = p + (q - p).normalized() * 26 if (q - p).length > .01 else p + Ve((0, 30, 0)); h = sm(t, 5.3, 6.2); a = a.lerp(Ve((AGU[1][0] * sm(t, 7.6, 8.5), Y2 + 2, AGU[1][1] * sm(t, 7.6, 8.5))), h); c = (Ve(ruta(t + .22)) - 2 * p + Ve(ruta(t - .22))); ro = limita(c.x * .9, -38, 38) * (1 - h) + 10 * sen((t - 4.2) * 2.) * sm(t, 4.1, 4.5) * (1 - sm(t, 5.2, 6.)) + (7 - 9 * sm(t, 6., 8.3)) * h
    te = math.exp(-max(0, t - T_ROMPE) / .16) * (t > T_ROMPE) * .8; a = a + Ve((sen(t * 91), 0, cos_(t * 83))) * te; ca = pista(t, [(2.1, 92.), (3.1, 86.), (3.75, 62.), (4.3, 50.), (4.9, 58.), (5.5, 78.), (6.2, 58.), (7.0, 48.), (8.4, 48.), (8.9, 64.)]); enfoca(O['cam'], p, a, ca, mez(max(.3, (Ve((0, Y2, 0)) - p).length), max(.02, Y2 - p.y), sm(t, 7.6, 8.4)) if t > 5.6 else 120., mez(1.6, .10, sm(t, 5.7, 6.2)), ro); O['cam'].data.clip_start = .004


ESC = dict(canon=(monta_canon, pon_canon))
