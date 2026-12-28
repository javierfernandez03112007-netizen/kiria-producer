"""Escena «balanza» (31,7–38,2 s): la foto de cubos es la pantalla de un móvil; el móvil es un plato de una balanza; hace un año la memoria era el 20 % del coste, hoy el 54 %: su plato cae de golpe.
Mundo con z hacia arriba, cámara delante (−y). Los números son tubos de vacío encendidos (solo cifras: vale para cualquier idioma)."""
from escena_movil import *
ESC_P = .42; PIV = 12.6; BR = 6.2; CAD = 7.2                                # tamaño de las piezas, altura del eje, brazo y largo de las cadenas
def arco(cx, cy, rx, ry, a, b, n=22): return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
_seis = [(.17, .5), (.02, .36), (-.13, .17), (-.23, -.03), (-.27, -.20)] + arco(0, -.21, .27, .29, 180, -180, 30)
TRAZO = {'0': [arco(0, 0, .28, .5, 90, 450, 40)], '1': [[(-.15, .30), (.04, .5), (.04, -.5)]], '2': [arco(0, .22, .27, .28, 165, -38) + [(-.28, -.5), (.29, -.5)]], '3': [arco(0, .25, .24, .25, 150, -90) + arco(0, -.25, .28, .25, 90, -150)], '4': [[(.13, -.5), (.13, .5), (-.30, -.20), (.31, -.20)]], '5': [[(.25, .5), (-.19, .5), (-.23, .05)] + arco(0, -.17, .28, .33, 140, -150)], '6': [_seis], '7': [[(-.27, .5), (.28, .5), (-.08, -.5)]],
         '8': [arco(0, .26, .22, .24, -90, 270, 30), arco(0, -.24, .28, .26, 90, 450, 30)], '9': [[(-x, -y) for x, y in _seis]], '%': [arco(-.24, .28, .15, .19, 0, 360, 24), arco(.24, -.28, .15, .19, 0, 360, 24), [(.27, .5), (-.27, -.5)]]}


class Tubo:
    """Tubo de vacío con cifras de alambre encendidas."""
    def __init__(s, nombre, p, alto, padre, M, cifras='0123456789'):
        s.g = g = vacio(nombre, p, padre); r = alto * .47; s.n = {}; s.k = alto; s.m = emite('neon ' + nombre, (1., .30, .035), 9.); s.m.name = 'neon ' + nombre
        torno('pie', [(0, 0), (r * 1.12, 0), (r * 1.12, .10 * alto), (r * 1.02, .14 * alto), (r * .98, .20 * alto), (0, .20 * alto)], M['negro'], 48, g, 30); torno('aro', [(r * 1.05, .10 * alto), (r * 1.16, .10 * alto), (r * 1.16, .15 * alto), (r * 1.05, .15 * alto), (r * 1.05, .10 * alto)], M['laton'], 48, g, 30)
        torno('ampolla', [(r, .18 * alto), (r, 1.30 * alto), (r * .93, 1.42 * alto), (r * .72, 1.52 * alto), (r * .35, 1.58 * alto), (.06 * alto, 1.60 * alto), (.05 * alto, 1.68 * alto), (0, 1.70 * alto)], M['ampolla'], 48, g, 60); torno('fondo', [(r * .62, .22 * alto), (r * .62, 1.32 * alto)], M['rejilla'], 32, g, 60); [torno('disco', [(0, z * alto), (r * .60, z * alto), (r * .60, (z + .012) * alto), (0, (z + .012) * alto)], M['acero2'], 32, g, 30) for z in (.215, 1.32)]
        for c in cifras:
            q = vacio('c' + c, (0, -r * .66, .78 * alto), g); s.n[c] = q; q['on'] = 1
            for P in TRAZO[c]: tubo('t' + c, [(x * alto * .98, 0, y * alto) for x, y in P], .030 * alto, s.m, q, 3)
        s.f = {c: [o for o in q.children] for c, q in s.n.items()}; s.ve(None)
    def ve(s, c, f=9.):
        for k, L in s.f.items(): [setattr(o, 'hide_render', k != c) for o in L]
        fuerza(s.m, f)


def cadena(nombre, a, b, mat, padre, paso=.30):
    """Eslabones ovalados alternos entre dos puntos."""
    a, b = Ve(a), Ve(b); d = b - a; n = max(2, int(d.length / paso)); base = tubo('_e', [(.062 * math.cos(u), 0, .155 * math.sin(u) + (.045 if math.sin(u) > 0 else -.045)) for u in np.linspace(0, 2 * math.pi, 15)[:-1]], .020, None, None, 1, True); dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(base.evaluated_get(dg)); D.objects.remove(base); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); F = [tuple(p.vertices) for p in me.polygons]; X, Y = [], []; q = d.to_track_quat('Z', 'X')
    for i in range(n): m = np.array((q @ Qn((0, 0, 1), math.pi / 2 * (i % 2))).to_matrix()); X.append(V @ m.T + np.array(a.lerp(b, (i + .5) / n))); Y += [tuple(v + i * len(V) for v in f) for f in F]
    return objeto(nombre, np.concatenate(X), Y, mat, True, padre)


def monta_balanza():
    O = construye(); Z, M = O['Z'], O['M']; O['cam'] = camara(); O['mundo'] = plato_oscuro(); O['luces'] = luces_estudio(); O['niebla'] = (5, 90)
    M['laton'] = acero('laton pulido', (.93, .62, .24), .17, raya=(1, 1, 30), aniso=.3); M['laton2'] = acero('laton mate', (.80, .52, .20), .32, raya=(30, 30, 1), aniso=.2); M['ampolla'] = vidrio('ampolla', .03, .75); n = Nodos('rejilla'); s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs; M['rejilla'] = n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': (.012, .012, .014), 'Metallic': .6, 'Roughness': .45}))
    base = vacio('balanza'); torno('peana', [(0, 0), (4.3, 0), (4.35, .10), (4.35, .34), (4.2, .46), (3.7, .50), (3.65, .85), (3.5, .98), (2.6, 1.06), (1.5, 1.30), (.95, 1.75), (.70, 2.3), (.62, 2.6), (0, 2.6)], M['laton'], 96, base, 25)
    P = [(.50, 2.5), (.78, 2.62), (.78, 2.80), (.50, 2.95), (.40, 3.4), (.36, 6.2), (.62, 6.35), (.62, 6.55), (.36, 6.7), (.34, 11.5), (.60, 11.7), (.60, 11.95), (.40, 12.1), (.40, 13.1), (.75, 13.3), (.75, 13.5), (0, 13.5)]; torno('columna', P, M['laton'], 56, base, 25)
    # brazo con calados
    O['viga'] = v = vacio('viga', (0, 0, PIV), base); v.rotation_mode = 'QUATERNION'; C = [(-BR - .25, .10), (-BR - .25, -.18), (-3.4, -.34), (-.9, -.62), (0, -.72), (.9, -.62), (3.4, -.34), (BR + .25, -.18), (BR + .25, .10), (3.4, .42), (.9, .86), (0, .98), (-.9, .86), (-3.4, .42)]; H = [[(k * x, y) for x, y in q][::int(k)] for k in (1, -1) for q in ([(1.0, .55), (1.0, -.38), (2.0, -.27), (2.0, .42)], [(2.35, .36), (2.35, -.24), (3.6, -.14), (3.6, .22)], [(3.95, .17), (3.95, -.10), (5.3, -.02), (5.3, .06)])]
    o = plancha('viga_', [C, *H, aro_(.26, 0, .06, 30)], -.13, .13, .035, M['laton'], v, 3); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Qn((1, 0, 0), math.pi / 2); O['aguja'] = plancha('aguja', [[(-.09, 0), (.09, 0), (.012, -3.6), (-.012, -3.6)]], -.03, .03, .01, M['acero'], v); O['aguja'].rotation_mode = 'QUATERNION'; O['aguja'].rotation_quaternion = Qn((1, 0, 0), math.pi / 2); O['aguja'].location = (0, -.55, -.3); torno('eje', [(0, -.62), (.24, -.62), (.34, -.50), (.34, -.16), (.34, .16), (.34, .50), (.24, .62), (0, .62)], M['acero'], 40, v, 30).rotation_euler = (math.pi / 2, 0, 0); torno('eje t', [(0, -.70), (.12, -.70), (.16, -.62), (0, -.62)], M['laton'], 32, v, 30).rotation_euler = (math.pi / 2, 0, 0)
    # platos
    O['plato'] = []
    for l in (-1, 1):
        g = vacio('plato', (l * BR, 0, PIV), base); g.rotation_mode = 'QUATERNION'; O['plato'].append(g); torno('plato_', [(0, -.52), (1.2, -.50), (2.2, -.38), (2.85, -.12), (3.05, .06), (3.16, .08), (3.18, .13), (3.10, .16), (3.0, .12), (2.78, -.05), (2.15, -.30), (1.2, -.42), (0, -.44)], M['laton'], 110, g, 30, (0, 0, -CAD)); torno('gancho', [(.05, -.28), (.16, -.24), (.20, -.10), (.12, .02), (.05, .04)], M['laton'], 28, g, 40)
        for k in range(3): a = math.radians(90 + 120 * k) if l < 0 else math.radians(90 + 120 * k); x, y = 3.06 * math.cos(a), 3.06 * math.sin(a); cadena('cadena', (.12 * math.cos(a), .12 * math.sin(a), -.24), (x, y, -CAD + .30), M['laton'], g); torno('ojal p', [(0, .28), (.07, .26), (.10, .18), (.07, .10), (.10, .04), (0, .02)], M['laton'], 16, g, 40, (x, y, -CAD + .08))
    # móvil desarmado en el plato izquierdo (todo menos la memoria)
    q = vacio('monton', (0, 0, -CAD - .40), O['plato'][0]); q.scale = (ESC_P,) * 3; O['raiz'].parent = q; O['raiz'].location = (0, .1, 1.9); [o_.__setattr__('hide_render', True) for k in ('mem', 'tactil') for o_ in (Z[k].o, *Z[k].o.children_recursive)]
    def pon(k, p, g=(0, 0, 0)): Z[k].o.location = Z[k].P0 + Ve(p); Z[k].o.rotation_quaternion = giro(*g)
    for k in ('marco', 'tapa', 'espiral', 'placa', 'placa2', 'pmic', 'rf', 'rf2', 'audio', 'usb', 'wifi', 'soc', 'chapa', 'selfi', 'auricular'): pon(k, (0, 0, 0))
    [setattr(o_, 'hide_render', True) for o_ in (Z['cinta'].o, *Z['cinta'].o.children_recursive)]; pon('bateria', (0, .1, .71), (0, 0, 38)); [pon(k, (0, 0, .64)) for k in ('espejo', 'luz', 'imagen', 'vidrio')]        # la batería, cruzada encima del marco; la pantalla, encima de la batería
    for k, p_, g_ in (('camaras', (5.6, 1.7, -1.22), (180, 0, 24)), ('motor', (5.2, -2.3, -1.30), (0, 0, 200)), ('sim', (-5.5, 1.4, -1.38), (0, 0, -28)), ('altavoz', (-5.4, -2.1, -1.14), (0, 0, 78))): Z[k].o.location = p_; Z[k].o.rotation_quaternion = giro(*g_)
    for i in range(10): a = 2.0 + i * .52 + (1.2 if i > 4 else 0); Z[f'tornillo{i}'].o.location = (5.0 * math.cos(a) * (1 + .06 * (i % 3)), 4.4 * math.sin(a) - .6, -1.36); Z[f'tornillo{i}'].o.rotation_quaternion = giro(96, 0, i * 67)
    O['monton'] = q; O['salta'] = [(Z[k].o, Z[k].o.location.copy(), Z[k].o.rotation_quaternion.copy(), h, w) for k, h, w in (('camaras', 1.9, 9), ('motor', 2.6, -14), ('sim', 2.2, 12), ('altavoz', 1.6, -8), *((f'tornillo{i}', 2.4 + .5 * math.sin(i * 2), 60 * (-1) ** i) for i in range(10)))]
    M['cristal'].node_tree.nodes[[x.name for x in M['cristal'].node_tree.nodes if x.type == 'BSDF_GLOSSY'][0]].inputs['Color'].default_value = (.09, .10, .11, 1)
    # memoria en su atril, en el plato derecho
    d = O['plato'][1]; O['c'] = c = vacio('sube', (0, 0, 0), None); c.rotation_mode = 'QUATERNION'; O['chip'] = g = memoria(M, c); g.scale = (1.5,) * 3; g.rotation_mode = 'QUATERNION'; g.name = 'memoria2'; at = vacio('atril', (0, 0, -CAD - .44), d); torno('atril p', [(0, 0), (.95, 0), (1.0, .05), (.95, .12), (.5, .18), (0, .20)], M['laton2'], 48, at, 30); [caja('pata', (x_, .10, .46), (.10, .10, .62), M['laton2'], .03, at) for x_ in (-.5, .5)]; caja('balda', (0, -.08, .30), (1.5, .30, .08), M['laton2'], .025, at)
    # tubos con cifras
    T = vacio('corona', (0, -.1, 13.5), base); plancha('bandeja', [rr(7.4, 2.5, .9, n=12)], 0, .30, .08, M['laton'], T, 3); O['pc'] = [Tubo('d1', (-2.15, 0, .30), 2.35, T, M), Tubo('d2', (.05, 0, .30), 2.35, T, M), Tubo('por', (2.3, 0, .30), 2.35, T, M, '%')]
    Y = vacio('anio', (0, -1.05, 7.1), base); plancha('bandeja a', [rr(5.5, 1.5, .55, n=10)], 0, .22, .06, M['laton'], Y, 3); caja('brazo a', (0, .85, .11), (.5, .9, .18), M['laton'], .05, Y); O['an'] = [Tubo(f'a{i}', (-2.0 + 1.333 * i, 0, .22), 1.32, Y, M) for i in range(4)]
    n = Nodos('mesa'); r = n('ShaderNodeVectorMath', {0: n('ShaderNodeTexCoord').outputs['Object']}, operation='LENGTH').outputs['Value']; k = n('ShaderNodeMapRange', {0: r, 1: 7., 2: 24.}, interpolation_type='SMOOTHSTEP').outputs[0]; m = n.fin(n('ShaderNodeMixShader', {0: k, 1: n('ShaderNodeBsdfPrincipled', {'Base Color': (.010, .012, .016), 'Roughness': n.mate('ADD', .10, n.mate('MULTIPLY', n.ruido(3., 4.), .10)), 'Coat Weight': .5}).outputs[0], 2: n('ShaderNodeBsdfTransparent').outputs[0]})); torno('mesa', [(0, 0), (12, 0), (25, 0)], m, 64, base, 180)
    # la imagen de la pantalla: el último fotograma de los cubos y la foto de verdad, en luz lineal
    A = np.load(os.path.join(TEX, 'cubos_ancha.npy')).astype(np.float32); F_ = np.load(os.path.join(TEX, 'foto_lineal.npy')).astype(np.float32); ph, pw = F_.shape[:2]; w_ = 1.15 * (1 - .035 * rampa(31.7, 31.2, 31.75)) * (45 / 45); h_ = w_ * 90 * A.shape[0] / A.shape[1] / 232; w_ = w_ * 90 / 104; a_, b_ = int(pw * (1 - w_) / 2), int(ph * (1 - h_) / 2); F_ = F_[max(0, b_):ph - max(0, b_), max(0, a_):pw - max(0, a_)]
    def flota(nm, X):
        h, w = X.shape[:2]; im = D.images.new(nm, w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; Q = np.ones((h, w, 4), np.float32); Q[..., :3] = X[..., :3]; im.pixels.foreach_set(Q[::-1].ravel()); im.update(); im.pack(); return im
    P = D.materials['imagen'].node_tree.nodes; O['pan'] = P; P['A'].image = flota('cubos', A); P['B'].image = flota('panda', F_ * 1.6); P['E'].inputs[1].default_value = 1.
    O['mE'] = D.materials['epoxi mem'].node_tree.nodes['E']; O['dif'] = D.materials['difusor'].node_tree.nodes['E']; O['mundo_n'] = {n_.name: n_ for n_ in O['mundo'].node_tree.nodes}; O['l0'] = {k_: l_.data.energy for k_, l_ in O['luces'].items()}
    O['l_oro'] = area('l oro', (9, -6, 9), (6, 0, 6), 2.5, 0, (1., .66, .26), 3); O['l_por'] = punto('l por', (0, -2.6, 15.3), 0, (1., .36, .07), .8, base); O['l_an'] = punto('l an', (0, -2.2, 8.3), 0, (1., .36, .07), .5, base); O['haz'] = cono('haz', halo('haz', (.45, .72, 1.), 0., 16., .8, 1.8), .9, 1.7, 16.); O['l_haz'] = foco('l haz', (0, 0, 20), (0, 0, 0), 0, (.55, .78, 1.), 16, .3); [setattr(O[k_], 'visible_camera', False) for k_ in ('l_por', 'l_an', 'l_haz')]; return O


GOL = 35.80                                                              # el plato de la memoria toca abajo
def inclina(t):
    """Ángulo del brazo: + = pesan más las piezas; − = pesa más la memoria."""
    if t < 35.02: return 16. + .55 * math.sin(t * 2.1) + .5 * sm(t, 34.80, 35.02) * math.sin(t * 38)
    if t < GOL: return mez(16., -13., cae(t, 35.02, GOL)) + .5 * math.sin(t * 38) * (1 - rampa(t, 35.02, 35.3))
    e = t - GOL; return -13. + 4.6 * abs(math.sin(e * 8.2)) * math.exp(-e / .20) + .35 * math.sin(e * 2.)


def pon_balanza(O, t):
    a = inclina(t); va = (inclina(t + .02) - inclina(t - .02)) / .04; R_ = Qn((0, 1, 0), math.radians(-a)); O['viga'].rotation_quaternion = R_
    for l, g in zip((-1, 1), O['plato']): g.location = Ve((0, 0, PIV)) + R_ @ Ve((l * BR, 0, -.04)); g.rotation_quaternion = giro(1.0 * math.sin(t * 1.9 + l) , max(-7, min(7, va * .035)) + .9 * math.sin(t * 2.3 + l * 2), 0)
    # con el golpe, las piezas sueltas saltan (y todo el montón un poco)
    e = t - GOL - .02
    for o, p, q, h, w in O['salta']:
        T = .30 + .10 * h; k = max(0., min(1., e / T)); o.location = p + Ve((0, 0, 4 * h * k * (1 - k) * (0 < e < T))); o.rotation_quaternion = giro(w * 2 * math.sin(math.pi * k) * (0 < e < T), 0, w * math.sin(math.pi * k) * (0 < e < T)) @ q
    # números
    an = 5 if t < 34.62 else (5 if t < 34.74 and int(t * 30) % 3 == 0 else 6); on = sm(t, 31.9, 32.05) * (1 - sm(t, 37.80, 38.10)); [T.ve(c if on > .02 else None, 9. * on * (.82 + .18 * math.sin(t * 47 + i))) for i, (T, c) in enumerate(zip(O['an'], f'202{an}'))]; O['l_an'].data.energy = 26 * on * (1 + 1.2 * math.exp(-max(0, t - 34.74) / .12) * (t > 34.74))
    v = 20 if t < 35.05 else round(mez(20, 54, sm(t, 34.95, 36.22))); on = sm(t, 32.86, 32.96) * (1 - sm(t, 37.5, 37.9)); fl = 1 + 1.5 * math.exp(-(t - 32.94) / .12) * (t > 32.94) + 2. * math.exp(-(t - 36.24) / .14) * (t > 36.24); [T.ve(c if on > .02 else None, 9. * on * fl * (.85 + .15 * math.sin(t * 43 + i * 2))) for i, (T, c) in enumerate(zip(O['pc'], (str(v // 10), str(v % 10), '%')))]; O['l_por'].data.energy = 60 * on * fl
    # la pantalla: de cubos a la foto de verdad
    P = O['pan']; P['M'].inputs[0].default_value = sm(t, 31.76, 32.25); O['dif'].inputs[1].default_value = .35
    # la memoria: quieta en su atril hasta que algo se la lleva
    d = O['plato'][1]; q = giro(0, 0, 0); at = d.location + d.rotation_quaternion @ Ve((0, -.02, -CAD - .44 + .34 + .975)); s = max(0., (t - 37.62) / .62) ** 2.6; s0 = .22 * sm(t, 37.42, 37.72); c = O['c']; c.location = at + Ve((0, -2.35 * sm(t, 37.42, 37.90), s0 + 9.5 * s)); c.rotation_quaternion = d.rotation_quaternion.slerp(Qn(), sm(t, 37.3, 37.6)) @ Qn((0, 0, 1), math.radians(9 * math.sin((t - 37.42) * 7) * sm(t, 37.42, 37.6) * (1 - sm(t, 37.8, 38.1)))) @ Qn((1, 0, 0), math.radians(90 - 7 * (1 - sm(t, 37.42, 37.7))))
    O['mE'].inputs[1].default_value = 1.6 + 1.2 * math.sin(t * 5) * .3 + 4.5 * sm(t, 34.8, 35.7) * (1 - .45 * sm(t, 36.3, 36.9)) + 2.5 * sm(t, 37.5, 37.7)
    # luces
    w = sm(t, 31.72, 32.5); f = 1 - sm(t, 37.85, 38.27) * .985; h = sm(t, 37.40, 37.62); ap = (1 - .55 * h) * f; [setattr(l.data, 'energy', O['l0'][k] * (.02 + .62 * w) * ap) for k, l in O['luces'].items()]; O['mundo_n']['L'].inputs[1].default_value = (.03 + .62 * w) * (1 - .5 * h) * (.015 + .985 * f); C = O['mundo_n']['C']; k = (.10 + .75 * w) * (1 - .62 * h); C.inputs[6].default_value = (.040 * k, .075 * k, .105 * k, 1); C.inputs[7].default_value = (.0035 * k, .005 * k, .009 * k, 1)
    p = d.location + Ve((0, 0, -CAD + .6)); mira(O['l_oro'], p + Ve((2.6, -3.4, 3.2)), p); O['l_oro'].data.energy = (120 + 260 * sm(t, 34.8, 35.7)) * w * f; mira(O['l_haz'], p + Ve((0, -.3, 13)), p); O['l_haz'].data.energy = 9000 * h * f; O['haz'].location = p + Ve((0, -.3, 14.5)); O['haz'].hide_render = h <= 0; O['haz'].active_material.node_tree.nodes['F'].outputs[0].default_value = .16 * h * (1 - sm(t, 37.95, 38.18))
    camara_b(O, t)


# (t, acimut, altura, distancia, punto, campo, diafragma, rodar)
CAMB = [(33.05, -7, 7, 31.5, (0, 0, 10.4), 38, .20, 0), (34.2, 9, 5, 29.5, (0, 0, 10.6), 38, .20, 0), (34.95, 14, 6, 26.5, (1.2, 0, 10.6), 38, .18, 0), (35.80, 17, 8, 26.0, (.9, 0, 9.9), 38, .18, 1.5), (36.40, 13, 7, 24.0, (1.6, 0, 9.9), 38, .18, .5), (37.20, 5, 5, 8.6, (6.1, 0, 5.1), 34, .16, 0), (37.60, 1, 1, 6.8, (6.05, -.2, 5.35), 34, .16, 0)]
def camara_b(O, t):
    j = Ve((vaiven(t, 5), 0, vaiven(t, 6))); v = np.array(pista(max(t, 33.05) if t > 31.7 else 33.05, [(k[0], (*k[1:4], *k[4], *k[5:])) for k in CAMB])); az, el, d, a, campo, fst, ro = v[0], v[1], v[2], Ve(v[3:6]), v[6], v[7], v[8]
    if t > 37.2: b = sm(t, 37.25, 37.62); c = O['c'].location; a = a.lerp(c, b); d = mez(d, 6.0, b); el = mez(el, -4 - 26 * sm(t, 37.7, 38.16), b); az = mez(az, 0, b)
    if t < 33.2:                                                          # sale de la pantalla: de mirar hacia abajo a verlo todo de frente
        Zp = O['Z']['imagen'].o.matrix_world.translation if False else None; g = O['plato'][0]; s = g.location + g.rotation_quaternion @ (Ve((0, 0, -CAD - .40)) + Ve((0, .1, 1.9 + .305 + .64 + .0145)) * ESC_P); u = sm(t, 31.62, 33.2); e = sm(t, 31.78, 33.0); d0 = (6.8 * ESC_P / 1.15 / 2) / math.tan(math.radians(17)); d = math.exp(mez(math.log(d0), math.log(d), u)); el = mez(90, el, e); az = mez(0, az, e); a = s.lerp(a, sm(t, 31.85, 33.15)); campo = mez(34, campo, u); fst = mez(4., fst, sm(t, 31.8, 32.6)); j = j * u
    az, el = math.radians(az), math.radians(el); p = a + Ve((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d + j * .004 * d + Ve((0, 0, .10 * math.sin((t - GOL) * 55) * math.exp(-(t - GOL) / .10) if t > GOL else 0))
    if el > math.radians(89.99): p.y = a.y - 4e-4 * d
    enfoca(O['cam'], p, a, campo, (p - a).length, fst, ro if t > 33.05 else ro * sm(t, 32.2, 33.05))


ESC = dict(balanza=(monta_balanza, pon_balanza))
