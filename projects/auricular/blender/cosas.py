"""Lo que acompaña al auricular: bolitas (medias esferas de acero, cobre y color), varillas, avión, turbina, personas, cascos, contador, alfiler y estuche. Todo mira a +z o a la cámara (−y)."""
from auricular import *
COLORES = [(.80, .055, .10), (.015, .30, .38), (1., .40, .025), (.24, .085, .58), (.05, .40, .12)]          # frambuesa, verde agua, ámbar, violeta, verde


def media(nombre, mat, r=1.):
    """Media bolita con la cara plana en z = 0: dos juntas hacen una bola perfecta."""
    return gira(nombre, [(0, .0), (r * .10, 0), (r * .10, 0), (r * .965, 0), (r * .99, r * .012), (r, r * .045)] + [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(.09, pi / 2, 14)][:-1] + [(0, r)], mat, None, 40)
def copia(o, nombre, padre=None):
    c = D.objects.new(nombre, o.data); une(c, padre); return c


@guarda
def porcelana(nombre, col, apag=(.022, .025, .032)):
    """Figura lacada. El nodo X la apaga (0 = su color, 1 = callada)."""
    n = Nodos(nombre); x = n('ShaderNodeValue'); x.name = 'X'; x.outputs[0].default_value = 0.; m = n('ShaderNodeMix', {0: x.outputs[0], 6: col, 7: apag}, data_type='RGBA')
    return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': m.outputs[2], 'Roughness': .30, 'Subsurface Weight': .06, 'Subsurface Scale': .3, 'Coat Weight': 1., 'Coat Roughness': .04}))


def persona(i, padre=None):
    g = vacio('persona%d' % i, padre=padre); g.rotation_mode = 'QUATERNION'; m = porcelana('persona%d' % i, (*COLORES, (.62, .645, .69))[i]); gira('cuerpo', trazo([(0, 0), (1.62, 0, .14), (1.80, .42), (1.62, .95), (1.18, 1.75), (.84, 2.75), (.68, 3.62), (.78, 4.02), (1.10, 4.18, .10), (1.02, 4.38, .10), (.70, 4.44)]), m, g, 72); c = gira('cabeza', [(1.30 * math.sin(a), 5.48 - 1.30 * math.cos(a)) for a in np.linspace(0, pi, 30)], m, g, 72); g['cabeza'] = c.name; return g, c, m


def avion(M, padre=None):
    """Avión de maqueta; el morro mira a −x."""
    g = vacio('avion', padre=padre); g.rotation_mode = 'QUATERNION'; n = M['nacar']; f = gira('fuselaje', trazo([(0, -5.1), (.20, -4.98), (.42, -4.62), (.58, -4.0), (.64, -3.1), (.64, 0), (.64, 2.2), (.55, 3.4), (.36, 4.5), (.17, 5.25), (.0, 5.4)]), n, g, 48); f.rotation_euler = (0, math.radians(90), 0)
    def ala(nombre, P, z0, gr, mat, giro_=(0, 0, 0), p=(0, 0, 0)): o = plancha(nombre, [P], -gr / 2, gr / 2, gr * .45, mat, g, 3); o.rotation_euler = [math.radians(a) for a in giro_]; o.location = p; return o
    for s in (1, -1):
        ala('ala', [(-1.25, .30 * s), (.95, .30 * s), (2.55, 5.2 * s), (1.90, 5.35 * s), (1.55, 5.2 * s)][::s], 0, .13, n, (6 * s, 0, 0), (-.2, 0, -.18)); ala('cola', [(-.55, .1 * s), (.55, .1 * s), (1.15, 1.95 * s), (.62, 1.95 * s)][::s], 0, .08, n, (4 * s, 0, 0), (4.35, 0, .18))
        o = gira('motor', trazo([(.0, -.72), (.30, -.72), (.36, -.80, .03), (.44, -.70), (.47, -.2), (.42, .45), (.28, .85, .02), (0, .85)]), M['champan'], g, 36); o.rotation_euler = (0, math.radians(90), 0); o.location = (-.55, 1.85 * s, -.62); caja('pilon', (-.45, 1.85 * s, -.22), (.8, .07, .35), n, .02, g)
    ala('deriva', [(-.75, 0), (.75, 0), (1.45, 2.0), (.80, 2.0)], 0, .10, M['champan'], (90, 0, 0), (4.1, .0, .42)); o = caja('cabina', (-4.42, 0, .30), (.34, .62, .16), M['vidrio'], .05, g, (0, -28, 0))
    V, F = [], []
    for s in (1, -1):
        for i in range(24): x = -3.3 + .255 * i; k = len(V); y = .632 * s; V += [(x - .05, y, .10), (x + .05, y, .10), (x + .05, y * .985, .26), (x - .05, y * .985, .26)]; F.append((k, k + 1, k + 2, k + 3))
    objeto('ventanas', V, F, M['goma'], False, g); return g


def turbina(M, padre=None):
    """Motor de avión en maqueta: aspas de verdad, cono con su espiral. Mira a −y. Devuelve (raíz, rotor)."""
    g = vacio('turbina', padre=padre); g.rotation_mode = 'QUATERNION'; e = vacio('eje t', padre=g); e.rotation_euler = (math.radians(90), 0, 0)               # dentro: +z = hacia la cámara
    gira('carcasa', trazo([(3.02, 1.9), (3.32, 1.55), (3.50, .8), (3.50, -.8), (3.22, -2.4), (2.72, -3.6, .04), (2.60, -3.55, .03), (2.95, -1.8), (2.92, .4), (2.90, 1.3)]), M['nacar'], e, 112); gira('labio', trazo([(2.90, 1.28), (2.86, 1.75), (2.98, 2.02), (3.16, 1.96), (3.335, 1.54)]), M['espejo'], e, 112)
    gira('fondo t', [(0, -.7), (2.92, -.7)], M['goma'], e, 48); r = vacio('rotor', padre=e); V, F = [], []; NB, NR = 20, 9
    for b in range(NB):
        a0 = 2 * pi * b / NB; k = len(V)
        for i in range(NR):
            u = i / (NR - 1); rr_ = .78 + u * 2.06; tw = math.radians(26 + 40 * u); ch = .78 + .42 * u
            for s in (-.5, -.17, .17, .5): w = ch * s; an = a0 + w * math.sin(tw) / rr_ * 1.0 + .16 * u * u; V.append((rr_ * math.cos(an), rr_ * math.sin(an), .35 - w * math.cos(tw) + .10 * math.cos(s * pi)))
        F += [(k + i * 4 + j, k + i * 4 + j + 1, k + (i + 1) * 4 + j + 1, k + (i + 1) * 4 + j) for i in range(NR - 1) for j in range(3)]
    o = objeto('aspas', V, F, M['acero'], True, r); m = o.modifiers.new('g', 'SOLIDIFY'); m.thickness = .05; gira('cono', trazo([(0, 1.75), (.28, 1.52), (.62, .98), (.82, .35), (.84, -.2)]), M['grafito'], r, 56); t = np.linspace(0, 2 * pi * .92, 60); q = np.linspace(.10, .66, 60)
    P = np.stack([q * np.cos(t), q * np.sin(t)], 1); z = np.interp(q, [0, .28, .62, .82], [1.75, 1.52, .98, .35]) + .02; tubo('espiral t', np.c_[P * 1.03, z], .045, M['blanco'], r, 3); return g, r


def cascos(M, padre=None):
    """Auriculares de diadema (los de la investigación): arco, almohadillas y copas. Miran a −y."""
    g = vacio('cascos', padre=padre); g.rotation_mode = 'QUATERNION'; R_ = 4.35
    def arco(nombre, w, h, r, a0, a1, mat, n=64, dz=0.):
        S = rr(w, h, min(w, h) * .48, n=5); V, F = [], []; m = len(S)
        for i in range(n):
            a = math.radians(a0 + (a1 - a0) * i / (n - 1)); k = 1 - .25 * abs(math.cos(a)) ** 3
            for x, y in S: q = r + y; V.append((q * math.cos(a) * 1., x * k, q * math.sin(a) * 1.10 + dz))
        F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)] + [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))]; return cose(nombre, V, F, mat, g, 40)
    arco('diadema', 1.55, .30, R_, -4, 184, M['nacar']); arco('acolchado', 1.35, .42, R_ - .36, 38, 142, M['cuero'])
    for s in (1, -1):
        e = vacio('copa c', (s * (R_ - .10), 0, -1.55), g); e.rotation_euler = (0, math.radians(90 * s), 0)                                    # +z = hacia fuera
        for q, P, mt in (('carcasa c', trazo([(0, 1.12), (1.2, 1.08), (1.95, .82), (2.28, .30), (2.30, -.15, .05), (2.0, -.2)]), M['nacar']), ('disco c', trazo([(0, 1.20), (1.0, 1.17), (1.12, 1.09, .02), (1.12, 1.0)]), M['champan']), ('aro c', trazo([(2.24, -.12, .02), (2.40, -.12, .05), (2.40, -.34, .05), (2.24, -.34, .02)], True), M['champan'])): gira(q, P, mt, e, 88).scale = (1.16, 1, 1)
        o = gira('almohadilla', [(1.78 + .56 * math.cos(a), -.72 + .46 * math.sin(a)) for a in np.linspace(0, 2 * pi, 26, endpoint=False)], M['cuero'], e, 88, True, 80); o.scale = (1.16, 1, 1); gira('tela c', [(0, -.55), (1.5, -.55)], M['goma'], e, 40).scale = (1.16, 1, 1); tubo('brazo', [(0, .0, 1.9), (0, .0, .25)], .13, M['espejo'], None, 4).location = (0, 0, 0)
        b = [o for o in D.objects if o.name.startswith('brazo') and o.parent is None][-1]; b.parent = g; b.location = (s * (R_ - .02), 0, -.35)
    return g


@guarda
def rueda_mat(nombre, img='rueda'):
    n = Nodos(nombre); return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex(img), extension='REPEAT').outputs[0], 'Roughness': .34, 'Coat Weight': .5, 'Coat Roughness': .1}))


def contador(M, padre=None):
    """Contador mecánico «0.000050 s»: ruedas de verdad detrás de un marco. Mira a −y. Devuelve (raíz, ruedas de derecha a izquierda)."""
    g = vacio('contador', padre=padre); g.rotation_mode = 'QUATERNION'; R_, w = 1.55, 1.12; W_ = []; X = [0, .82, 1.64, 2.76, 3.88, 5.00, 6.12, 7.24, 8.30]; C = ['r', 'punto', 'r', 'r', 'r', 'r', 'r', 'r', 'ese']; X = [0, .84, 1.68, 2.80, 3.92, 5.04, 6.16, 7.28, 8.40]; cx = (X[0] + X[-1]) / 2
    for x, c in zip(X, C):
        a_ = w * .96 if c != 'punto' else .56
        if c == 'r':
            n = 60; V, F, U = [], [], []
            for i in range(n + 1): a = 2 * pi * i / n; V += [(-a_ / 2, -R_ * math.cos(a), R_ * math.sin(a)), (a_ / 2, -R_ * math.cos(a), R_ * math.sin(a))]; v = .95 + i / n; U += [(0, v), (1, v)]
            F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; o = objeto('rueda', V, F, rueda_mat('rueda c'), True, g, uv=U); W_.append(o)
        else: o = objeto('fijo', [(-a_ / 2, -R_ - .0, -.56), (a_ / 2, -R_, -.56), (a_ / 2, -R_, .56), (-a_ / 2, -R_, .56)], [(0, 1, 2, 3)], rueda_mat('fijo ' + c, c), False, g, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        o.location = (x - cx, 0, 0)
    L = X[-1] - X[0] + w + .5; m = plancha('marco', [rr(L + .5, 3.50, .70), rr(L - .10, 1.42, .16)], -.12, .12, .09, M['champan'], g, 4); m.rotation_euler = (math.radians(90), 0, 0); m.location = (0, -R_ - .20, 0); c = plancha('caja c', [rr(L + .34, 3.35, .62), rr(L - .02, 3.16, .52)], -1.72, 1.55, .05, M['grafito'], g, 3); c.rotation_euler = (math.radians(90), 0, 0); c = plancha('fondo c', [rr(L + .30, 3.30, .6)], -1.80, -1.70, .02, M['grafito'], g, 2); c.rotation_euler = (math.radians(90), 0, 0)
    o = plancha('cristal c', [rr(L - .05, 1.46, .16)], -.02, .02, .008, cristal('cristal c', 1.45, fuerza=.7), g); o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, -R_ - .22, 0); return g, W_[::-1]


def alfiler(M, padre=None):
    g = vacio('alfiler', padre=padre); g.rotation_mode = 'QUATERNION'; gira('aguja', trazo([(0, 0), (.050, .40), (.092, 1.0), (.092, 5.0)]), liso('aguja', (.78, .81, .86), .20, .75), g, 20); gira('cabecita', [(.46 * math.sin(a), 5.30 - .46 * math.cos(a)) for a in np.linspace(0, pi, 24)], liso('cristal ambar', (1., .36, .04), .06, 0., Coat_Weight=1., Coat_Roughness=.02, Subsurface_Weight=.2, Subsurface_Scale=.3), g, 40); return g


def estuche(M, padre=None):
    """Estuche con dos huecos; el origen, en el centro de su base. Devuelve (raíz, tapa). El hueco derecho (+5,1) espera al auricular, que descansa con su centro en z = 4,15."""
    g = vacio('estuche', padre=padre); g.rotation_mode = 'QUATERNION'; H = 6.6; X = 5.1; o = plancha('base', [rr(22.6, 12.4, 6.0, n=20)], 0, 12, 1.9, M['nacar'], g, 9, 50); K = []; y = H - .55
    c = plancha('corte', [rr(24, 14, 6.4, n=12)], y, 14, .0001, None, None, 1); K.append(c)
    for s in (-1, 1): k = gira('corte', [(0, .55), (4.60, .55), (4.60, H + 2), (0, H + 2)], None, None, 72); k.location = (s * X, 0, 0); K.append(k)
    bpy.context.view_layer.update(); resta(o, K); plancha('bandeja', [rr(21.9, 11.7, 5.7, n=20), aro_(4.50, -X, 0, 88), aro_(4.50, X, 0, 88)], y - .02, y + .12, .05, M['grafito'], g, 3); [gira('cuna', trazo([(4.56, y - .04), (4.52, 3.6), (4.25, 2.3), (3.6, 1.35), (2.6, .86), (0, .80)]), M['grafito'], g, 88).__setattr__('location', (s * X, 0, 0)) for s in (-1, 1)]
    [gira('pin e', trazo([(0, .16), (.18, .13), (.24, .02), (.24, -.2)]), M['oro'], g, 28).__setattr__('location', (s * X + d, 3.35, 1.60)) for s in (-1, 1) for d in (-.42, .42)]; l = gira('luz e', [(0, .03), (.20, .03), (.21, 0)], brillo('luz estuche', (1., .55, .16)), g, 24); l.location = (0, -6.21, 3.4); l.rotation_euler = (math.radians(90), 0, 0)
    t = vacio('tapa e', (0, 5.75, y + .14), g); t.rotation_mode = 'QUATERNION'; o = plancha('tapa', [rr(22.6, 12.4, 6.0, n=20)], -5, 4.95, 2.3, M['nacar'], None, 11, 50); c1 = plancha('corte', [rr(24, 14, 6.4, n=12)], -7, .0, .0001, None, None, 1); c2 = plancha('corte', [rr(21.5, 11.3, 5.5, n=16)], -2.6, 4.52, 1.9, None, None, 8); bpy.context.view_layer.update(); resta(o, [c1, c2]); o.parent = t; o.location = (0, -5.75, 0)
    b = gira('bisagra', [(0, -2.6), (.17, -2.6), (.17, 2.6), (0, 2.6)], M['champan'], g, 24); b.rotation_euler = (0, math.radians(90), 0); b.location = (0, 6.05, y + .06); return g, t
