"""Escena «movil»: el despiece, el móvil barato, pantalla · cámaras · procesador que se apartan, la memoria en la uña (0–15,5 s) y la batería nueva (49,7 s–final, que empalma con el principio).
Coordenadas «de frente»: x derecha, y arriba, z hacia quien mira. W(x, y, z) las pasa al mundo (arriba = Z)."""
from movil import *
from plan import *
W = lambda *p: Ve((p[0], -p[2], p[1])) if len(p) == 3 else Ve((p[0][0], -p[0][2], p[0][1]))
FRENTE = Qn((1, 0, 0), math.pi / 2)
def rampa(t, a, b): return min(1., max(0., (t - a) / (b - a)))
def entra(t, a, b): return 1 - (1 - rampa(t, a, b)) ** 3                 # rápido y frena
def cae(t, a, b): return rampa(t, a, b) ** 2.6                            # acelera y choca
def golpe(t, a, k=1., f=9., d=.12): return k * math.exp(-(t - a) / d) * math.sin((t - a) * f * 6.28) if t > a else 0.
def giro(x=0, y=0, z=0): return Eu((math.radians(x), math.radians(y), math.radians(z))).to_quaternion()
T0 = -.24; TAU = .52                                                     # el móvil ya venía reventando cuando empieza el vídeo
def revienta(d): return 1 - math.exp(-max(0., d) / TAU)
PANT = ('vidrio', 'tactil', 'imagen', 'luz', 'espejo')
# sitio de cada pieza en la torre del principio (si no está, el del modelo estirado)
TORRE = dict(mem=((1.7, -8.6, 4.7), (30, -26, 14)), soc=((-3.3, -6.2, 5.2), (-10, 14, -8)), camaras=((4.9, 3.2, -2.6), (8, -14, 10)), tapa=((0, 0, -11.2), (0, 0, 0)), espiral=((0, -1.3, -8.2), (0, 0, 0)), marco=((0, 0, -5.0), (0, 0, 0)), bateria=((0, -2.0, -.6), (0, 0, 0)), placa2=((.3, -6.8, -2.4), (0, 0, 0)), cinta=((-2.9, -.6, 1.9), (0, -6, 0)),
             placa=((0, .3, 3.9), (0, 0, 0)), chapa=((0, .3, 6.8), (0, 0, 0)), espejo=((0, 0, 9.3), (0, 0, 0)), luz=((0, 0, 11.4), (0, 0, 0)), imagen=((0, 0, 13.7), (0, 0, 0)), tactil=((0, 0, 16.0), (0, 0, 0)), vidrio=((0, 0, 18.2), (0, 0, 0)))


# orden en el que encaja cada pieza (0 = 3,40 s … 1 = 3,98 s): de DENTRO hacia FUERA, como se monta de verdad; con el orden de antes (de atrás hacia delante) la tapa cruzaba el marco
CIERRA = dict(bateria=0., camaras=0., placa2=.08, sim=.08, motor=.172, altavoz=.172, cinta=.172, marco=.319, placa=.448, soc=.53, mem=.60, selfi=.50, auricular=.50, espiral=.50, tapa=.56, chapa=.664, espejo=.80, luz=.85, imagen=.90, tactil=.95, vidrio=1.)
def cuando(n, z): return CIERRA.get(n, .72 if n.startswith('tornillo') else .47)


def etiqueta_(img, padre):
    g = vacio('eti', padre=padre); g.rotation_mode = 'QUATERNION'; m = impreso(img, img, 2.7, 5.4, 0, -2.45, rug=.35, coat=.4); plancha('carton', [rr(2.7, 5.4, .34, 0, -2.45), aro_(.22, 0, -.28, 24)], -.035, .035, .012, m, g, 2); torno('ojal', [(.21, -.05), (.31, -.05), (.31, .05), (.21, .05), (.21, -.05)], acero('laton', (.95, .72, .34), .2), 28, g, 40, (0, -.28, 0)); return g


def otro_movil(padre):
    """El móvil caro que tienta al final: cerrado, negro y oro, con su etiqueta."""
    g = vacio('nuevo', padre=padre); g.rotation_mode = 'QUATERNION'; oro = liso('titanio', (.92, .70, .44), .22, 1.); plancha('n marco', [rr(7.7, 16.4, 1.15, n=12)], -.40, .36, .07, oro, g, 4); plancha('n espalda', [rr(7.4, 16.1, 1.0, n=12)], -.46, -.38, .04, liso('n negro', (.012, .012, .015), .18, .3, Coat_Weight=1.), g, 3); plancha('n vidrio', [rr(7.42, 16.12, 1.02, n=12)], .352, .40, .02, liso('n frontal', (.003, .003, .004), .05, 0., Coat_Weight=1.), g, 3); plancha('n imagen', [rr(7.06, 15.76, .86, n=12)], .398, .404, .002, pantalla_mat('n imagen', 'inicio2', 7.06, 15.3, 2.4), g); caja('n isla', (0, 5.4, -.55), (6.2, 3.4, .22), oro, .1, g, seg=3); [torno('n ojo', [(0, -.30), (.95, -.30), (1.05, -.22), (1.05, 0), (0, 0)], liso('n lente', (.01, .01, .014), .06, .2, Coat_Weight=1.), 40, g, 30, (x, 5.4, -.62)) for x in (-1.9, .35)]; return g


def avion(padre):
    """Avión de papel."""
    V = [(0, 1.7, 0), (-1.15, -1.15, .22), (-.13, -1.1, .10), (0, -1.0, -.52), (.13, -1.1, .10), (1.15, -1.15, .22)]; o = objeto('avion', V, [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5)], liso('papel avion', (.90, .94, 1.), .55, 0., Emission_Color=(.75, .88, 1., 1.), Emission_Strength=.35), False, padre); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = .025; o.rotation_mode = 'QUATERNION'; return o
def pinta(O, a, b=None, m=0.):
    """Qué se ve en la pantalla del móvil: imagen a, o mezcla con b."""
    n = O['pan']; n['A'].image = tex(a); n['B'].image = tex(b or a); n['M'].inputs[0].default_value = m


def brillo_mem(t): return 5.5 * sm(t, 11.78, 11.98) * (1 - .86 * sm(t, 12.1, 12.7)) + 4.6 * sm(t, 14.58, 14.76) * (1 - .55 * sm(t, 14.9, 15.4))      # se enciende en «this one» y en «The memory»


def monta_movil():
    O = construye(); O['frente'] = f = vacio('frente'); f.rotation_mode = 'QUATERNION'; f.rotation_quaternion = FRENTE; Z, M = O['Z'], O['M']; O['cam'] = camara(); O['mundo'] = plato_oscuro(); O['luces'] = luces_estudio(); O['niebla'] = (5, 90)
    O['eti'] = etiqueta_('etiqueta', f); O['hilo'] = tubo('hilo', [(0, 0, 0), (0, 1, 0)], .035, liso('hilo', (.75, .70, .60), .9), f, 2); O['hilo'].data.splines[0].points.add(6)
    from dedo import dedo; O['dedo'] = dedo(f); O['dedo'].rotation_mode = 'QUATERNION'
    O['nuevo'] = otro_movil(f); O['eti2'] = etiqueta_('etiqueta_cara', O['nuevo']); O['eti2'].location = (2.5, 4.6, .52)
    O['vieja'] = bateria_(M, 'bateria_mala', .42, O['raiz']); O['verde'] = bateria_(M, 'bateria_nueva', 0., O['raiz']); O['avion'] = avion(f);  [setattr(O[k], 'rotation_mode', 'QUATERNION') for k in ('vieja', 'verde')]
    # luces propias: oro para la memoria, blanco para lo que se señala
    O['l_oro'] = area('l oro', W(7, 5, 3), W(0, 0, 6), 4, 0, (1., .70, .30), 7); O['l_frio'] = area('l frio', W(-8, 6, 2), W(0, 0, 6), 5, 0, (.50, .74, 1.), 9); O['l_cara'] = area('l cara', W(2, 7, 24), W(0, 0, 4), 6, 0, (1., .96, .90)); O['l_esc'] = area('l esc', (0, 0, 0), (0, 0, -1), 26, 0, (1., .80, .46), 1.6); O['l_esc'].visible_glossy = True; O['l_dado'] = punto('l dado', (0, 0, 0), 0, (.62, .74, 1.), .4)
    O['pan'] = D.materials['imagen'].node_tree.nodes; O['mdado'] = D.materials['dado soc'].node_tree.nodes['E']; O['mE'] = D.materials['epoxi mem'].node_tree.nodes['E']; O['grid'] = D.materials['tactil'].node_tree.nodes['G']; O['dif'] = D.materials['difusor'].node_tree.nodes['E']; O['mundo_n'] = {n.name: n for n in O['mundo'].node_tree.nodes}
    O['l0'] = {k: l.data.energy for k, l in O['luces'].items()}; O['fam'] = {k: [o, *o.children_recursive] for k, o in [*((n, z.o) for n, z in Z.items()), *((k, O[k]) for k in ('eti', 'dedo', 'nuevo', 'vieja', 'verde', 'avion'))]}; O['vis'] = {}
    for n, z in Z.items():
        if n in TORRE: z.H1, z.HQ = Ve(TORRE[n][0]), giro(*TORRE[n][1])
        else: z.H1, z.HQ = Ve((z.P1.x * 1.12, z.P1.y, z.P1.z * 1.42)), z.Q1
    return O


def ve(O, k, si):
    """Enciende o apaga una familia de objetos."""
    if O['vis'].get(k) != si: O['vis'][k] = si; [setattr(o, 'hide_render', not si) for o in O['fam'][k]]


def camara_f(O, t, K):
    """K = [(t, (acimut, altura en grados, distancia), (punto al que mira), campo, foco relativo, diafragma, rodar)]: la cámara gira alrededor de lo que mira. Al final del vídeo se funde con la del principio."""
    def v_(K, t): return np.array(pista(t, [(k[0], (*k[1], *k[2], k[3], k[4], k[5], k[6])) for k in K]))
    v = v_(K, t); w = 0.; j = np.array([vaiven(t, 1), vaiven(t, 2)])
    if t > 50: w = sm(t, 54.7, FIN - .40); v = v * (1 - w) + v_(CAM1, t - FIN) * w; j = j * (1 - w) + w * np.array([vaiven(t - FIN, 1), vaiven(t - FIN, 2)])
    az, el, d = math.radians(v[0]), math.radians(v[1]), v[2]; a = Ve(v[3:6]); p = a + Ve((d * math.sin(az) * math.cos(el), d * math.sin(el), d * math.cos(az) * math.cos(el))) + Ve((j[0], j[1], 0)) * .004 * d; enfoca(O['cam'], W(*p), W(*a), v[6], d + v[7], v[8], v[9])


CAM1 = [(-1.4, (-44, 29, 18.5), (.3, 3.2, 0), 42, -2.5, .13, -7), (-.2, (-35, 34, 20.), (.3, 3.6, 0), 42, -3.0, .13, -5), (.5, (-27, 33, 23.), (.8, 3.2, 0), 42, -4., .13, -3), (1.35, (-11, 27, 16.5), (4.0, 2.3, 1.2), 42, -1.8, .12, 0), (1.75, (-3, 28, 18.5), (3.2, 2.3, 1.), 42, -2.0, .12, .5), (2.75, (12, 36, 34.), (.1, 3.3, 0), 42, -5., .14, 1.5), (3.5, (14, 27, 31.), (0, 2.4, 0), 41, 0, .15, 1.), (4.35, (7, 5, 23.), (.5, 1.4, 0), 37, 0, .16, 0),
        (5.3, (-5, 3, 21.4), (.9, 1.2, 0), 36, -.8, .12, 0), (6.4, (-11, 4, 20.8), (.5, 1.1, 0), 36, -.8, .12, 0), (7.1, (-11, 7, 24.), (0, 1.3, 3.), 37, -1., .12, 0), (7.75, (-3, 6, 22.), (0, 2.0, 2.), 37, 0, .12, 0),
        (8.35, (10, 5, 11.4), (.15, 5.25, 5.6), 36, 0., .16, 0), (9.05, (17, 3, 9.8), (-.05, 5.4, 5.8), 36, 0., .16, 0), (9.65, (-2, 7, 13.), (-1.0, 4.7, 4.4), 36, 0., .13, 0), (10.15, (-13, 10, 8.0), (-1.25, 5.15, 5.7), 36, 0., .15, 0), (10.85, (-6, 8, 7.4), (-1.2, 5.3, 5.7), 36, 0., .15, 0),
        (11.5, (2, 5, 10.5), (-.6, 6.5, 6.), 33, 0., .12, 0), (12.15, (7, 3, 6.4), (0, 6.45, 7.), 30, 0., .13, 0), (12.75, (5, 4, 9.0), (0, 6.35, 7.), 30, 0., .11, 0), (13.9, (-5, 5, 8.2), (0, 5.75, 7.), 30, 0., .11, 0), (14.65, (-3, 2, 6.2), (0, 6.38, 7.), 30, 0., .12, 0), (15.5, (0, 0, 6.6), (0, 6.4, 7.), 30, 0., .12, 0)]
CENTRO = Ve((0, 6.4, 7.))                                                # donde queda la memoria sola


def pon_movil(O, t):
    if t > 30: return pon_bateria(O, t)
    Z = O['Z']; raiz = O['raiz']
    # postura del móvil: tumbado (torre vertical) → de frente
    u = sm(t, 3.42, 4.38); yaw = pista(t, [(-.2, 24.), (1.5, 33.), (3.0, 44.), (4.2, 10.), (5.2, -7.), (6.5, -5.), (7.4, 0.), (12, 0.)]); q0 = Qn((0, 0, 1), math.radians(yaw)); raiz.rotation_quaternion = q0.slerp(Qn((0, 0, 1), math.radians(yaw)) @ FRENTE, u); raiz.location = (0, 0, .12 * vaiven(t, 4, .3) * (1 - sm(t, 6., 7.)))
    # todo se va menos la memoria
    fuga = cae(t, 11.18, 12.0)
    for i, (n, z) in enumerate(Z.items()):
        c = cuando(n, z); k = revienta(t - T0) * (1 - cae(t, 2.96 + .58 * c, 3.40 + .58 * c)); f = min(1., k); s = math.sin
        p = z.P0.lerp(z.H1, k) + Ve((s(t * .9 + i * 1.7), s(t * .8 + i * 2.3), s(t * 1.1 + i * 3.1))) * .16 * f; q = z.Q0.slerp(z.HQ, f) @ Eu((.09 * f * s(t + i), .09 * f * s(t * 1.2 + i * 2), .10 * f * s(t * .7 + i))).to_quaternion()
        if n in PANT:                                     # «Not the screen»: sale, se abre en hojas y se va
            j = PANT.index(n); a = entra(t, 6.72, 7.35); b = cae(t, 7.72, 8.22 + .03 * j); p = p + Ve((-.9 + .55 * (4 - j), .25 * (j - 2), 3.2 + (4 - j) * 2.15)) * a + Ve((-26 - 2 * j, 3, 7)) * b; q = q @ giro(0, -34 * a - 50 * b, 0); ve(O, n, b < .999)
        elif n == 'chapa' or n.startswith('tornillo'):
            b = cae(t, 7.80, 8.32) if n == 'chapa' else cae(t, 7.70 + .01 * (i % 7), 8.20); p = p + Ve((-3 if n == 'chapa' else 3 * s(i), 13, 20)) * b; q = q @ giro(-60 * b, 0, 40 * b); ve(O, n, b < .999)
        elif n == 'camaras':                               # «Not the cameras»: se da la vuelta y su óptica se separa
            a = entra(t, 8.02, 8.55); b = cae(t, 9.12, 9.55); p = p + Ve((-.35, -.95, 5.9)) * a + Ve((22, 5, 5)) * b; q = q @ giro(0, 132 * a + 10 * s((t - 8.5) * 1.8) * a, 0); o = entra(t, 8.40, 8.85); [setattr(l, 'location', p0.lerp(p1, o)) for l, p0, p1 in z.opt]; ve(O, n, b < .999)
        elif n == 'soc':                                   # «Not even the processor»: salta la tapa y se ve la ciudad de silicio
            a = entra(t, 9.42, 9.95); b = cae(t, 10.86, 11.30); p = p + Ve((.55, .35, 5.6)) * a + Ve((-13, -14, 6)) * b; q = q @ giro(-14 * a, -20 * a + 12 * s((t - 9.9) * 1.4) * a, -6 * a); h = entra(t, 9.98, 10.42); z.tapa.location = Ve((0, 0, .036)) + Ve((.95, 1.55, .85)) * h; z.tapa.rotation_quaternion = giro(-58 * h, 30 * h, 14 * h); O['mdado'].inputs[1].default_value = 1.5 * sm(t, 10.05, 10.35) * (1 - sm(t, 10.8, 11.2)); O['l_dado'].location = W(-.2, 6.6, 7.4); O['l_dado'].data.energy = 90 * sm(t, 10.05, 10.4) * (1 - sm(t, 10.7, 11.1)); ve(O, n, b < .999)
        elif n == 'mem':                                   # «It's this one»: sube sola, se posa en la uña y se da la vuelta
            a = sm(t, 11.10, 12.05); p = p.lerp(CENTRO, a) + Ve((0, 0, 1.3 * math.sin(math.pi * a))); lu = sm(t, 12.2, 12.7) * (1 - sm(t, 14.02, 14.5)); p.y += 1.55 * sm(t, 12.15, 12.72) - 1.85 * sm(t, 13.00, 13.38) + .30 * sm(t, 14.02, 14.5)
            w = sm(t, 14.12, 15.0); q = q @ giro(-16 * a * (1 - lu) * (1 - sm(t, 14.9, 15.5)) + 7 * s(t * 1.7) * a * (1 - lu) * (1 - sm(t, 14.9, 15.5)), 20 * s((t - 11.4) * 2.0) * a * (1 - lu) * (1 - sm(t, 13.9, 14.6)) + 360 * w, 0)
        if n != 'mem' and n not in PANT and fuga > 0: g = Ve((p.x, p.y - 5.4, 0)); g = g.normalized() if g.length > .1 else Ve((0, -1, 0)); p = p + g * 34 * fuga + Ve((0, -9, -24)) * fuga; q = q @ giro(50 * fuga * s(i), 60 * fuga * s(i * 2), 30 * fuga); ve(O, n, fuga < .999)
        elif n in PANT + ('chapa', 'camaras', 'soc') or n.startswith('tornillo'): pass
        else: ve(O, n, True)
        z.o.location, z.o.rotation_quaternion = p, q
    q_ = sm(t, .75, 2.75); O['l_esc'].data.energy = 5200 * math.sin(math.pi * min(1, max(0, (t - .75) / 2.0))) ** .7 if .75 < t < 2.75 else 0.; mira(O['l_esc'], W(3, 24 - 36 * q_, 17), W(0, 21 - 36 * q_, 0))
    # etiqueta: un $
    e = O['eti']; si = 4.42 < t < 6.95; ve(O, 'eti', si); O['hilo'].hide_render = not si
    if si:
        x = entra(t, 4.45, 4.95); f_ = cae(t, 6.50, 6.90); top = Ve((3.15, 8.05, .5)); ang = 26 * math.exp(-(t - 4.6) / .55) * math.cos((t - 4.6) * 7.2) + golpe(t, 5.55, 7., 1.9, .30) + 2.2 * s_(t * 2.2); a = math.radians(ang); c = top + Ve((math.sin(a) * 4.4, -math.cos(a) * 4.4, 1.55)); c = c + Ve((14, 9, 6)) * (1 - x) + Ve((9, 22, 10)) * f_; e.location = c; e.rotation_quaternion = giro(0, 16 * math.exp(-(t - 4.6) / .8) * math.sin((t - 4.6) * 6) - 7, ang); top = top + Ve((14, 9, 6)) * (1 - x) * 1. + Ve((9, 22, 10)) * f_
        for i, pt in enumerate(O['hilo'].data.splines[0].points): u_ = i / 7; pt.co = (*(top.lerp(c + Ve((0, -.05, .06)), u_) + Ve((0, 0, .5 * math.sin(math.pi * u_)))), 1.)
        O['hilo'].data.update_tag()
    O['mE'].inputs[1].default_value = brillo_mem(t)
    # dedo
    d = O['dedo']; si = 12.2 < t < 14.95; ve(O, 'dedo', si)
    if si: s_1 = entra(t, 12.28, 13.05); s_2 = cae(t, 14.10, 14.75); d.location = CENTRO + Ve((.05 * vaiven(t, 7), -.36 - 9.5 * (1 - s_1) - 11 * s_2 + .05 * vaiven(t, 8), -.075)); d.rotation_quaternion = giro(3 * vaiven(t, 9, .3), 2 * vaiven(t, 10, .3), 5 * (1 - s_1) + 3)
    [ve(O, k, False) for k in ('nuevo', 'vieja', 'verde', 'avion')]; pinta(O, 'inicio')
    # luces: plató → a oscuras con filo de oro
    dim = sm(t, 11.05, 11.75); [setattr(l.data, 'energy', O['l0'][k] * (1 - .985 * dim)) for k, l in O['luces'].items()]; O['mundo_n']['L'].inputs[1].default_value = .75 * (1 - .80 * dim); O['l_oro'].data.energy = 950 * dim; O['l_frio'].data.energy = 1000 * dim; O['l_cara'].data.energy = 900 * dim
    for l, p in ((O['l_oro'], (7, 4., .2)), (O['l_frio'], (-7.5, 4.5, -.6)), (O['l_cara'], (3.4, 9, 11))): mira(l, W(*(CENTRO + Ve(p))), W(*CENTRO))
    c = O['mundo_n']['C']; k = 1 - .62 * dim; c.inputs[6].default_value = (.040 * k, .075 * k, .105 * k, 1); c.inputs[7].default_value = (.0035 * k, .005 * k, .009 * k, 1); O['pan']['E'].inputs[1].default_value = 2.3 + .9 * sm(t, 6.8, 7.2); O['dif'].inputs[1].default_value = .85; O['grid'].outputs[0].default_value = .5 * sm(t, 6.8, 7.2)
    camara_f(O, t, CAM1)
s_ = math.sin


CAM2 = [(49.6, (16, 5, 23.), (0, 1.0, 0), 36, 0, .12, 0), (50.6, (7, 4, 21.8), (.3, 1.0, 0), 36, 0, .12, 0), (51.5, (-3, 3, 22.4), (.2, 1.0, 0), 36, 0, .12, 0), (52.3, (-7, 5, 21.), (0, .8, 0), 36, 0, .12, 0), (52.95, (-3, 8, 19.4), (0, .5, 0), 36, 0, .12, 0), (53.6, (4, 5, 20.6), (0, .9, 0), 36, 0, .12, 0), (54.6, (2, 4, 21.6), (0, 1.1, 0), 37, 0, .11, 0), (56.0, (-20, 14, 21.), (.2, 2.2, 0), 40, -2, .08, -2)]
FIN = DUR; TV = [(54.28, (-2.25, 2.0, .5)), (54.55, (-2.6, 3.2, 3.4)), (54.9, (-.6, 4.2, 7.6)), (55.3, (3.6, 4.6, 13.6)), (55.7, (10.5, 7.2, 23.))]


def pon_bateria(O, t):
    """Antes de comprar otro: batería nueva. Acaba en la misma postura con la que empieza el vídeo (y revienta otra vez)."""
    if t >= FIN - .40: return pon_movil(O, t - FIN)
    Z, raiz = O['Z'], O['raiz']; r = rampa(t, 51.16, 52.26); x = -16 * (1 - r) ** 3; tc = 51.16 + 1.10 * (1 - (7.05 / 16) ** (1 / 3)); u = 1 - sm(t, 54.55, 56.0); yaw = pista(t, [(51.1, 34.), (51.8, 8.), (52.5, 0.), (53.7, -5.), (54.6, 4.), (56.0, 24.)]); q0 = Qn((0, 0, 1), math.radians(yaw)); raiz.rotation_quaternion = q0.slerp(q0 @ FRENTE, u); raiz.location = W(x, .10 * vaiven(t, 4, .3) * u, 0)
    ab = sm(t, 52.12, 52.56) * (1 - sm(t, 53.10, 53.56)); ab = ab - .012 * golpe(t, 53.56, 1., 8., .08); H_ = Ve((-3.75, 0, .10)); R = giro(0, -158 * ab, 0)
    for n, z in Z.items():
        p, q = z.P0.copy(), z.Q0.copy()
        if n in PANT or n == 'chapa' or n == 'cinta': p = H_ + R @ (p - H_); q = R @ q
        z.o.location, z.o.rotation_quaternion = p, q; ve(O, n, t > 51.1 and n != 'bateria' and not (n.startswith('tornillo') and 52.05 < t < 53.6))
    Z['soc'].tapa.location = (0, 0, .036); Z['soc'].tapa.rotation_quaternion = Qn(); [setattr(l, 'location', p0) for l, p0, p1 in Z['camaras'].opt]
    # baterías: sale la hinchada, entra la nueva
    P0 = Z['bateria'].P0; a = entra(t, 52.36, 52.62); b = cae(t, 52.50, 52.92); o = O['vieja']; ve(O, 'vieja', 51.1 < t < 52.92); o.location = P0 + Ve((0, .4, 3.4)) * a + Ve((15, -13, 9)) * b; o.rotation_quaternion = giro(-18 * a - 90 * b, 16 * a + 70 * b, 24 * a + 60 * b); o.scale = (1, 1, .32 + .68 * sm(t, 52.14, 52.40))
    c = cae(t, 52.60, 52.97); o = O['verde']; ve(O, 'verde', t > 52.55); o.location = P0 + Ve((1.5, 14., 6.)) * (1 - c) + Ve((0, 0, .05)) * abs(golpe(t, 52.97, 1., 6., .06)); o.rotation_quaternion = giro(60 * (1 - c), 30 * (1 - c), 40 * (1 - c))
    # el móvil caro entra, tienta y sale despedido
    g = O['nuevo']; si = t < 52.1; ve(O, 'nuevo', si)
    if si: e = entra(t, 49.62, 50.55); d = max(0., t - tc); g.location = (.6 + 15 * (1 - e) + 33 * d, .15 * vaiven(t, 5, .3) + 1.5 * d - 9 * d * d, 2 * d); g.rotation_quaternion = giro(8 * d * 10, -70 * (1 - e) + 24 * s_((t - 50.3) * 1.5) * e + 210 * d, -4 * e - 130 * d); O['eti2'].rotation_mode = 'QUATERNION'; O['eti2'].rotation_quaternion = giro(0, 0, 20 * math.exp(-max(0, t - 50.2) / .5) * math.cos((t - 50.2) * 8) + 60 * d)
    # avión de papel: «Send this…»
    v = O['avion']; si = 54.28 < t < 55.7; ve(O, 'avion', si)
    if si: p, p2 = Ve(pista(t, TV)), Ve(pista(t + .02, TV)); y = (p2 - p); y = y.normalized() if y.length > 1e-5 else Ve((0, 1, 0)); x_ = y.cross(Ve((.75, .75, .55)).normalized()).normalized(); z_ = x_.cross(y); m = Ma((x_, y, z_)).transposed(); v.location = p; v.rotation_quaternion = m.to_quaternion(); v.scale = (1.55 * sm(t, 54.26, 54.60),) * 3
    pinta(O, *(('sin_bateria',) if t < 52.8 else ('cargada',) if t < 54.1 else ('cargada', 'inicio_llena', sm(t, 54.12, 54.24)) if t < 54.9 else ('inicio_llena', 'inicio', sm(t, 55.55, 55.62))))          # el iconito vuelve a rojo tapado por el reflejo: el bucle empieza con la batería gastada
    ve(O, 'eti', False); ve(O, 'dedo', False); O['hilo'].hide_render = True; O['mdado'].inputs[1].default_value = 0; O['l_dado'].data.energy = O['l_esc'].data.energy = O['mE'].inputs[1].default_value = 0; k = sm(t, 49.72, 50.15); [setattr(l.data, 'energy', O['l0'][n] * k) for n, l in O['luces'].items()]; [setattr(O[l].data, 'energy', 0) for l in ('l_oro', 'l_frio', 'l_cara')]; O['mundo_n']['L'].inputs[1].default_value = .75 * k; c = O['mundo_n']['C']; c.inputs[6].default_value = (.040 * k, .075 * k, .105 * k, 1); c.inputs[7].default_value = (.0035 * k, .005 * k, .009 * k, 1)
    e = 1. if t < 52.5 else 1 - sm(t, 52.15, 52.3) + sm(t, 53.56, 53.62); O['pan']['E'].inputs[1].default_value = 2.3 * e; O['dif'].inputs[1].default_value = .85 * min(1, e); O['grid'].outputs[0].default_value = 0.; camara_f(O, t, CAM2)


ESC = {k: (monta_movil, pon_movil) for k in ('gancho', 'movil', 'bateria')}
