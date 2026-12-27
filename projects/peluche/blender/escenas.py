"""Las escenas de «El peluche»: cada una monta su decorado y coloca todo en el segundo t."""
from cuarto import *; from casita import *; from dentro import *; from mesa import *; from pueblo import *; from plan import *; import json
try: VOZ = np.array(json.load(open(DATOS + '/voz_peluche.json')))                                          # fuerza de la voz del peluche en cada fotograma
except FileNotFoundError: VOZ = np.zeros(TOTAL + 9)


def voz(t): x = max(0., t * FPS); i = int(x); return float(mez(VOZ[min(i, len(VOZ) - 1)], VOZ[min(i + 1, len(VOZ) - 1)], x - i))
def mundo(O, nombre): bpy.context.view_layer.update(); return O[nombre].matrix_world.copy()


# ================= 1. GANCHO =================
def monta_gancho():
    O = cuarto(); iris_cuchillos(O, 1); iris_cuchillos(O, -1); [O['fondo' + k].__setattr__('location', (0, .30, 0)) for k in ('+1', '-1')]
    panel('p_ventana', (-2.9, -4.6, 2.7), (0, -.9, 0), 3.0, 3.6, (.50, .68, 1.), 5.0, ventana=2, degradado=False); panel('p_calido', (3.2, -3.4, -.6), (0, -.9, 0), 2.6, 5, (1., .52, .20), 3.6); panel('p_alto', (.4, -2.6, 3.8), (0, -.9, 0), 5, 2.4, (.72, .84, 1.), 4.6); panel('p_bajo', (-1.2, -3.0, -3.4), (0, -.9, 0), 4, 2.0, (.60, .74, 1.), 2.6); return O


def pon_gancho(O, t):
    respira(O, t + 1.2); v = voz(t); giro = pista(t, [(-.1, 69.), (0, 68.5), (.06, 66.), (.33, -1.), (.44, 6.), (.62, 3.5), (4.4, 3.5)])
    lad = pista(t, [(0, 0.), (.45, 0.), (1.25, -11.), (2.1, -7.), (4.3, -5.)]); cab = pista(t, [(0, 7.), (.30, 3.), (.50, -2.), (1.4, 1.), (4.3, 1.)]); ci = sm(t, 3.92, 4.10); par = 1 - ci - .9 * (sm(t, .74, .80) - sm(t, .80, .90)) * (t < 1)
    fl = math.exp(-((t - .33) / .10) ** 2); luz = (2.4 + 1.5 * v + 9 * fl) * (1 - .55 * sm(t, 1.2, 2.2)) * (1 - ci)
    poner(O, giro, cab, lad, max(par, 0), luz, radio=.179, haz=.34 * (1 - sm(t, .45, 1.0)), brillo=(1.1 + 1.0 * v) * (1 - ci) * (1 - .5 * sm(t, 1.2, 2.4)), faro=16 * (1 - .85 * sm(t, .4, 1.1)))
    paso = sum(20 * sm(t, a, a + .20) for a in (.88, 1.60, 2.24, 2.80, 3.36)); cie = sm(t, 3.62, 3.86); be = pista(t, [(0, 24.), (.9, 26.), (1.5, 13.), (2.2, 21.), (2.8, 9.), (3.3, 17.), (3.62, 15.)]) * (1 - cie)
    for s in (-1, 1): O['iris%+d' % s].hide_render = True; gira_iris(O, s * (paso + 9 * t - 30), be + 3 * v * (1 - cie), 15 + 7 * math.sin(t * 2.1), s, -.030 * cie)
    p, a, fo, d, f, ro = cam_gancho(O, t); enfoca(O['cam'], p, a, fo, d, f, rodar=ro)


def cam_gancho(O, t):
    M = mundo(O, 'ojo+1'); ojo = M.translation; f = (M.to_3x3() @ Vector((0, -1, 0))).normalized(); d = math.exp(pista(t, [(0, math.log(10.4)), (.28, math.log(9.3)), (.78, math.log(4.0)), (1.25, math.log(1.62)), (1.75, math.log(1.06)), (2.7, math.log(.86)), (4.3, math.log(.62))]))
    k = sm(t, .12, 1.12); a = Vector((1.18, -.2, -.45)).lerp(ojo, k); dr = Vector((-.03, -1, .23)).lerp(f, sm(t, .35, 1.5)).normalized(); p = a + dr * d + Vector((vaiven(t, 1), 0, vaiven(t, 2))) * .010 * d
    return (p, a + Vector((vaiven(t, 3), 0, vaiven(t, 4))) * .004 * d, 30, mez((p - Vector((.1, -.9, 0))).length, (p - ojo).length + .045, k), mez(.42, 1.8, sm(t, .4, 1.5)), pista(t, [(0, -1.5), (1.6, 2.), (4.3, -5.)]))


# ================= 2. CAMA: comillas en los ojos, sale hacia atrás: el peluche, el niño, el 3 =================
def monta_cama():
    O = cuarto(); g = globo3(); g.scale = [1.12] * 3; O['globo'] = g; panel('p_ventana', (-2.9, -4.6, 2.7), (0, -.9, 0), 3.0, 3.6, (.50, .68, 1.), 2.6, ventana=2, degradado=False)
    O['oro'] = area('oro', (-4, -6, 7.5), (3, .5, 5.2), 3, 0, (.75, .86, 1.)); O['mueve'] = ['cabeza', 'globo']; return O


def pon_cama(O, t):
    respira(O, t + 1.2); ab = pista(t, [(4.30, 0.), (4.42, 0.), (4.60, 1.), (5.80, 1.), (5.90, .06), (6.02, 1.), (9.9, 1.)]) if t > 4.3 else 0.
    k = sm(t, 5.84, 6.0); bl = t > 7.25 and t < 7.45; ab *= 1 - .95 * (sm(t, 7.25, 7.32) - sm(t, 7.34, 7.45)); an = s_anillo(.80 + .02 * math.sin(t * 5), .07)
    signo = {-1: mez(s_comillas(True), an, k), 1: mez(s_comillas(False), an, k)}; g = pista(t, [(4.3, 3.), (6.4, 3.), (7.55, 1.), (8.15, 60.), (8.70, 62.), (9.20, 50.), (9.62, 49.), (9.92, 5.), (10.1, 4.)]); c = pista(t, [(4.3, 1.), (7.6, -1.), (8.2, 6.), (8.75, 4.), (9.20, -40.), (9.62, -41.), (9.92, 0.), (10.1, 0.)])
    l = pista(t, [(4.3, 0.), (6.4, 0.), (7.1, 9.), (7.8, 0.), (10, 0.)]); hz = .30 * sm(t, 7.7, 8.2); fl = sm(t, 9.74, 9.98); poner(O, g, c, l, ab, 3.4 + 5 * fl, signo=signo, haz=hz + .8 * fl, brillo=1.3 * ab, faro=17 * ab * sm(t, 6.2, 8.2))
    b = O['globo']; b.location = (3.05 + .10 * math.sin(t * .9), -2.2, 4.95 + .16 * math.sin(t * 1.3)); b.rotation_euler = (math.radians(3 * math.sin(t * 1.1)), math.radians(2.5 * math.sin(t * .8 + 1)), math.radians(-14 + 16 * math.sin(t * .75))); O['oro'].data.energy = 300 * sm(t, 7.8, 9.0)
    d = math.exp(pista(t, [(4.3, math.log(2.55)), (5.85, math.log(3.0)), (6.9, math.log(6.0)), (7.8, math.log(9.6)), (8.8, math.log(14.6)), (10., math.log(16.4))])); q = sm(t, 6.6, 9.1); a = Vector((0, -.8, .03)).lerp(Vector((1.55, 0, 1.15)), q); dr = Vector((.02, -1, .02)).lerp(Vector((-.02, -1, .13)), sm(t, 6.1, 8.8)).normalized()
    p = a + dr * d + Vector((vaiven(t, 1), 0, vaiven(t, 2))) * .008 * d; enfoca(O['cam'], p, a + Vector((vaiven(t, 3), 0, vaiven(t, 4))) * .003 * d, 31, max(1.2, d - .3 + .6 * q), mez(1.0, .55, q), rodar=pista(t, [(4.3, 0.), (7, 1.5), (10, -1.)]))


# ================= 3. CASITA: una luz, diez luces, los tres sitios y los ojos en la puerta del garaje =================
ALTO = 1.95                                                  # la casita está sobre una mesa baja; el panda, en el suelo a su derecha
def monta_casita():
    ambiente((.16, .26, .55), .035); O = crear(); C = casita(); O.update({k: v for k, v in C.items()}); O['raiz'].location = (WX + 1.50, -.10, -ALTO - BASE); O['raiz'].rotation_euler[2] = math.radians(-90)
    caja('mesa_baja', (0, 0, -.16), (8.4, 4.6, .22), madera('mesa_b', (.12, .055, .025), (.25, .13, .06), (1.2, 12, 12), 1.5, .3, .6), .05); [caja('pata', (x, y, -ALTO / 2 - .2), (.35, .35, ALTO - .1), madera('mesa_b'), .04) for x in (-3.9, 3.9) for y in (-2, 2)]
    objeto('suelo', [(-26, -40, -ALTO), (26, -40, -ALTO), (26, 14.6, -ALTO), (-26, 14.6, -ALTO)], [(0, 1, 2, 3)], madera('tarima', eje=(12, 1, 12), esc=.5)); objeto('pared', [(-26, 14.6, -ALTO), (26, 14.6, -ALTO), (26, 14.6, 24), (-26, 14.6, 24)], [(0, 1, 2, 3)], liso('pared', (.050, .075, .125), .85))
    ventana((-7.6, 14, 6.6), 6.4, 9.0); arbol((7.4, 11.0, -ALTO), 15., 4.4); torno('alfombra', [(1e-3, .06), (8.6, .06), (8.8, 0)], tela('alfombra', (.16, .055, .05), 14., .95, .8), 64, c=(0, -2.5, -ALTO))
    area('luna', (-9, -11, 9), (0, 0, 4), 4, 1500, LUNA); area('luna2', (-6, 12, 9), (0, 0, 4), 4, 1600, LUNA); area('calor', (8, 6, 5), (0, 0, 4), 4, 500, CALIDO); O['cocina_l'] = area('cocina_l', (-1.5, -.6, 2.40), (-1.4, 1.2, .9), .9, 0, (1., .72, .44), 1.6); O['cocina_f'] = area('cocina_f', (-3.0, -2.6, 2.3), (-1.4, 1.2, 1.1), 1.2, 0, LUNA); O['garaje_l'] = area('garaje_l', (1.7, -.4, 2.40), (1.8, 1.5, 1.4), .9, 0, (1., .66, .36), 1.6); O['garaje_f'] = area('garaje_f', (.9, -1.6, 1.9), (1.9, 1.6, 1.5), .8, 0, LUNA)
    O['fuera'] = area('fuera', (WX + 3.6, 2.5, 3.4), (WX + 1.4, 0, .7), 2, 90, LUNA); O['cam'] = camara(); O['mueve'] = ['cabeza', 'hoja+1', 'hoja-1']; O['niebla'] = (8, 60); return O


T10 = [10.05] + [12.10 + .092 * i for i in range(9)]          # segundo en que se enciende cada punto (el primero, la cocina)
def pon_casita(O, t):
    ab = 118 * sm(t, 11.35, 12.35) - 6 * sm(t, 12.35, 12.8); O['hoja-1'].rotation_euler[2] = -math.radians(ab); O['hoja+1'].rotation_euler[2] = math.radians(ab * sm(t, 11.42, 11.7))
    for i, (o, m, l) in enumerate(O['puntos']):
        u = max(0., t - T10[i]); k = (1 - math.exp(-u / .03)) * (1 + 1.6 * math.exp(-u / .09)) if u > 0 else 0; dentro = sm(t, 13.0, 13.3); fuerza(m, 34 * k * (1 - .75 * dentro)); l.data.energy = (26 if i == 0 and t < 12 else 11) * k * (1 - .55 * dentro * (i > 3)); o.scale = [(1 + .9 * math.exp(-u / .12) * (u > 0)) * (1 - .35 * dentro)] * 3
    coc = sm(t, 13.0, 13.3) * (1 - sm(t, 15.4, 15.7)); O['cocina_l'].data.energy = 13 * coc + 34 * (t < 12.6) * (1 - math.exp(-max(0, t - 10.02) / .05)) * (1 - .7 * sm(t, 11.9, 12.5)); O['cocina_f'].data.energy = 26 * coc; O['garaje_l'].data.energy = 14 * sm(t, 15.4, 15.7) * (1 - .85 * sm(t, 16.6, 16.95)); O['garaje_f'].data.energy = 4 * sm(t, 15.4, 15.7) * (1 - .5 * sm(t, 16.6, 17))
    for c in GUARDA['taco']: q = sm(t, 13.40 + .13 * c['i'], 13.62 + .13 * c['i']) * (1 - .35 * sm(t, 13.9, 14.3)); c.location = Vector(c.get('l0') or c.__setitem__('l0', tuple(c.location)) or c['l0']) + Vector((0, -math.sin(math.radians(31)), math.cos(math.radians(31)))) * c['sube'] * q
    for i, c in enumerate(GUARDA['escurre']): c.rotation_euler[2] = math.radians(12 - 24 * i + 26 * sm(t, 14.45, 15.3))
    O['filo_garaje'].rotation_euler = (0, math.radians(180 + 5 * math.sin((t - 15.7) * 9) * math.exp(-max(0, t - 15.7) * 2.2) * (t > 15.7)), 0)
    p = sm(t, 16.72, 17.35); abre_puerta(O, p); vis = t > 16.4; [setattr(o, 'hide_render', not vis) for o in O['raiz'].children_recursive if o.type != 'EMPTY' and not o.name.startswith(('iris', 'anillo', 'pantalla', 'haz'))]
    par = 1 - .95 * (sm(t, 17.50, 17.57) - sm(t, 17.59, 17.70)); lz = 4.2 * sm(t, 16.6, 16.9); an = s_anillo(.80 - .20 * sm(t, 17.35, 17.5) + .16 * sm(t, 17.7, 17.95), .075)
    poner(O, pista(t, [(16, 9.), (17.3, 6.), (17.9, 0.), (18.2, 0.)]), pista(t, [(16, 6.), (17.4, 2.), (18.2, 0.)]), pista(t, [(16, 12.), (17.3, 8.), (17.9, -5.), (18.2, -4.)]), par if vis else 0, lz if vis else 0, signo={-1: an, 1: an}, haz=(.60 * (1 - .72 * sm(t, 17.05, 17.4)) * (1 - sm(t, 17.75, 18.0))) if vis and t < 18 else 0, brillo=2.0 * par * sm(t, 16.6, 16.9), faro=34 * par * sm(t, 16.6, 16.9))
    M = mundo(O, 'ojo-1'); ojo = M.translation; f = (M.to_3x3() @ Vector((0, -1, 0))).normalized(); e1, e2, e3 = ojo + f * 1.25 + Vector((0, 0, .04)), ojo + f * .55, ojo + f * .10
    K = [(10.0, (-6.4, -13.8, 5.6), (-.15, 0, 4.5)), (11.4, (-2.6, -15.0, 4.9), (.0, 0, 4.7)), (12.5, (.5, -13.6, 4.5), (.1, 0, 4.6)), (13.02, (.4, -9.6, 3.5), (-.6, 0, 3.2)), (13.42, (-1.72, -1.55, 1.92), (-1.98, 1.1, 1.36)), (14.28, (-1.80, -1.00, 1.74), (-1.99, 1.1, 1.36)), (14.60, (-.80, -1.30, 1.74), (-.62, 1.1, 1.26)), (15.40, (-.62, -.92, 1.66), (-.56, 1.1, 1.28)),
         (15.56, (.10, -2.30, 1.62), (.95, .9, 1.45)), (15.76, (1.55, -1.45, 1.55), (1.80, 1.55, 1.56)), (16.50, (1.62, -.95, 1.52), (1.80, 1.55, 1.58)), (16.86, (1.15, -.62, 1.05), (WX, -.05, .82)), (17.45, (1.02, -.30, .92), (WX + .3, -.10, .78)), (17.70, (1.35, -.16, .86), (WX + .5, .02, .78)), (17.98, tuple(e1), tuple(ojo)), (18.10, tuple(e2), tuple(ojo)), (18.2, tuple(e3), tuple(ojo + f * -.05))]
    p = Vector(pista(t, [(a, b) for a, b, _ in K])); a = Vector(pista(t, [(a_, c) for a_, _, c in K])); d = (a - p).length; h = .006 * d; p += Vector((vaiven(t, 1), vaiven(t, 5), vaiven(t, 2))) * h
    enfoca(O['cam'], p, a, pista(t, [(10, 38.), (12.6, 36.), (13.4, 30.), (15.4, 30.), (16.5, 31.), (16.9, 38.), (18.2, 36.)]), d, pista(t, [(10, .9), (12.6, .9), (13.4, 1.3), (16.5, 1.3), (17, 1.8), (18.2, 1.8)]), rodar=pista(t, [(10, 0.), (13.0, 2.), (13.42, -2.), (14.6, 2.), (15.56, 7.), (15.8, 0.), (16.86, -3.), (18.2, 0.)]))


# ================= 4. COSTURA Y NUBE: gira, se abre la cremallera, no hay cinta, micrófono, internet, IA para adultos =================
NUBE = (0., 1.2, 7.6)
def monta_costura():
    ambiente((.16, .26, .55), .05); O = crear(1., cierre=True); dentro(O); O['nube'] = nube(NUBE); objeto('suelo', [(-26, -40, BASE), (26, -40, BASE), (26, 16.6, BASE), (-26, 16.6, BASE)], [(0, 1, 2, 3)], madera('tarima', eje=(12, 1, 12), esc=.5)); torno('alfombra', [(1e-3, .05), (6.2, .05), (6.4, 0)], tela('alfombra', (.10, .13, .17), 14., .95, .8), 64, c=(0, .5, BASE - .02))
    objeto('pared', [(-26, 16.6, BASE), (26, 16.6, BASE), (26, 16.6, 26), (-26, 16.6, 26)], [(0, 1, 2, 3)], liso('pared', (.050, .075, .125), .85)); ventana((-5.4, 16, 6.2), 7.2, 10.); arbol((6.8, 12.0, BASE), 15., 4.4)
    O['clave'] = area('clave', (-4.5, -6.5, 4.2), (0, 0, -1), 3, 260, (1., .84, .66)); area('luna', (-6, 8, 7), (0, 0, -.6), 3.6, 1500, LUNA); area('calor', (6, 6, 2), (0, 0, -1), 4, 420, CALIDO); area('relleno', (5, -8, 2), (0, 0, -1), 5, 60, (.5, .66, 1.)); area('luna_n', (-5, -5, 12), NUBE, 4, 420, LUNA)
    panel('p_alto', (-2, -6, 3), (0, 0, -1.4), 5, 3, (.8, .88, 1.), 1.6); panel('p_calido', (3.4, -4, -1), (0, 0, -1.4), 2.4, 4, (1., .6, .3), 1.4); O['hilo_luz'] = emite('hilo_luz', (1., .58, .20), 0); O['cam'] = camara(); O['niebla'] = (7, 48)
    A = np.array([(-.21, -.50, -1.10), (-.55, -1.6, -.75), (.55, -2.3, .55), (.95, -1.0, 2.2), (-.65, -.35, 3.9), (-.35, .15, 5.6), (0, .2, 6.6)]); O['camino'] = curva(A, 240); O['hilo'] = tubo('hilo_luz', O['camino'], .016, O['hilo_luz']); O['cabeza_hilo'] = bombillas('cabeza_hilo', [(0, 0, 0)], .06, [(1., .72, .38)], 60)[0]; O['punto_hilo'] = punto('punto_hilo', (0, 0, 0), 0, AMB, .08); O['hoja'] = hoja(); O['ho'] = O['hoja']['o']; O['mueve'] = ['cabeza', 'raiz', 'casete', 'ho']; return O


def pon_costura(O, t):
    gi = 180 * sm(t, 18.98, 20.20) + 4 * math.sin((t - 20.2) * 8) * math.exp(-max(0, t - 20.2) * 4) * (t > 20.2); O['raiz'].rotation_euler[2] = math.radians(gi + 6 * (1 - sm(t, 18.2, 18.9))); al = s_feliz(); an = s_anillo(.80, .07); q = sm(t, 18.42, 18.52) - sm(t, 19.02, 19.12); mz = mez(an, al, q)
    poner(O, 5 * math.sin(t * 1.3), 2., pista(t, [(18.2, 0.), (18.75, 11.), (19.3, 4.), (20.2, 0.), (28, 0.)]), 1., 3.6, signo={-1: mz, 1: mz}, haz=.42 * (sm(t, 19.1, 19.35) - sm(t, 20.9, 21.3)), brillo=1.4, faro=26 * sm(t, 18.9, 19.3))
    k = pista(t, [(20.24, 0.), (20.86, 1.), (21, 1.)]) if t > 20.24 else 0.; pon_cierre(O, round(k, 4)); O['tirador'].rotation_euler[0] = -.5 * math.sin(math.pi * k) - .12 * math.sin(t * 17) * math.exp(-max(0, t - 20.86) * 3) * (t > 20.8)
    c = O['casete']; u = max(0., t - 21.10); s = sm(t, 20.6, 21.0); e = u * u; c.location = Vector((0, .62 + .10 * s, -1.50)) + Vector((-1.55 * e - .10 * u, 1.10 * u + 2.7 * e, .95 * u - 1.05 * e)); c.rotation_euler = (math.radians(38 * u + 40 * e), math.radians(-26 * u - 60 * e), math.radians(180 - 34 * u)); [setattr(o, 'hide_render', t > 22.5) for o in c.children_recursive]; [b.rotation_euler.__setitem__(1, t * 7) for b in O['bobinas']]
    lu = sm(t, 20.45, 21.2); O['luz_dentro'].data.energy = 5.5 * lu; O['luz_dentro2'].data.energy = 2.2 * lu + 2 * sm(t, 21.6, 22.2); [fuerza(m, 14 * (t > 21.7 + .12 * i) * (.55 + .45 * math.sin(t * 11 + i * 1.9))) for i, m in enumerate(O['leds'])]
    for i, (o, m) in enumerate(O['ondas']): p = ((t - 22.70) * 1.75 - i * .36); r = min(1., p % 1.8) if p > 0 else 0; v = 0 < r < 1; o.scale = [max(.08, .34 * (1 - r) + .07)] * 3; o.location[1] = -.12 - .22 * (1 - r) ** 1.5; fuerza(m, 7 * math.sin(math.pi * min(r, 1)) * v * (t < 24.0))
    fuerza(O['via'], 16 * sm(t, 23.55, 23.75) * (1 - .6 * sm(t, 24.6, 25))); fuerza(O['antena'], .3 + 26 * sm(t, 23.75, 23.92) * (1 - .6 * sm(t, 24.8, 25.2)))
    h = pista(t, [(23.95, 0.), (24.5, .34), (25.35, 1.), (25.4, 1.)]) if t > 23.95 else 0.; cu = O['hilo'].data; cu.bevel_factor_start = max(0, h - .62) if t < 26 else min(1, .38 + (t - 26) * .9); cu.bevel_factor_end = max(h, .0001); fuerza(O['hilo_luz'], 22 * (h > 0) * (1 - sm(t, 26.2, 26.7))); x = O['camino'][min(239, int(h * 239))]; vis = 0 < h < .995
    O['cabeza_hilo'].location = x; O['cabeza_hilo'].hide_render = not vis; O['punto_hilo'].location = x; O['punto_hilo'].data.energy = 9 * vis
    r = np.random.default_rng(7); C = [(0, -.3, -.4, 2.4 * math.exp(-max(0, t - 25.33) / .16) * (t > 25.33), 1.9, (1., .62, .30))]
    for i in range(12): t0 = 25.45 + i * .17; p = r.uniform(-1, 1, 3) * (2.0, .6, .7) + np.array([0, -.35, .1]); C.append((*p, 2.6 * math.exp(-max(0, t - t0) / .11) * (t > t0), .95, (.62, .80, 1.)))
    ne = 0 if t < 26.70 else (1. if t > 26.98 else (1. if int((t - 26.70) * 30) in (0, 1, 4, 5, 7) else .08)); en = sm(t, 25.35, 25.7); pon_nube(O['nube'], C, sm(t, 25.45, 26.1), sm(t, 25.5, 26.25), ne, tuple(np.array([.10, .15, .26]) * en)); O['nube']['g'].rotation_euler[2] = .05 * math.sin(t * .9)
    K = [(18.2, (.95, -1.22, -1.35), (.95, -.4, -1.40), 30, .8), (18.32, (1.0, -2.0, -1.2), (.7, -.4, -1.2), 30, 1.4), (18.80, (.75, -9.4, .2), (.05, 0, -.85), 32, 9.), (19.45, (-.55, -10.6, .5), (0, 0, -.85), 32, 10.), (20.15, (-.35, -7.2, -.35), (0, -.6, -1.35), 32, 6.2), (20.95, (.05, -4.3, -1.05), (0, -.7, -1.50), 32, 3.4), (21.9, (.10, -3.05, -1.25), (0, -.5, -1.52), 32, 2.5), (22.6, (.16, -1.95, -1.55), (.12, -.4, -1.70), 32, 1.5), (23.35, (.12, -1.30, -1.70), (.20, -.46, -1.79), 32, .86), (23.75, (.10, -1.35, -1.50), (.0, -.40, -1.45), 32, .97),
         (24.10, (-.30, -2.3, -.95), (-.2, -.8, -1.0), 33, 1.6), (24.65, (.3, -7.2, 1.3), (.15, -.6, 1.3), 36, 6.2), (25.30, (.5, -10.2, 4.6), (.05, .5, 5.7), 37, 10.6), (26.3, (.25, -8.4, 6.2), (0, .3, 7.0), 36, 8.0), (27.0, (-.05, -6.2, 6.9), (0, 0, 7.22), 35, 5.4), (27.5, (-.12, -5.4, 7.0), (0, 0, 7.22), 35, 4.6)]
    p = Vector(pista(t, [(k_[0], k_[1]) for k_ in K])); a = Vector(pista(t, [(k_[0], k_[2]) for k_ in K])); d = (a - p).length; p += Vector((vaiven(t, 1), vaiven(t, 5), vaiven(t, 2))) * .006 * d; enfoca(O['cam'], p, a, pista(t, [(k_[0], float(k_[3])) for k_ in K]), pista(t, [(k_[0], float(k_[4])) for k_ in K]), pista(t, [(18.2, 1.), (18.8, .55), (20.2, .7), (21.9, 1.6), (23.75, 1.8), (24.65, .7), (27.5, .7)]), rodar=pista(t, [(18.2, 6.), (19, 0.), (20.2, -3.), (22.6, 3.), (23.75, -4.), (24.65, 0.), (27.5, 1.5)]))
    ho = O['ho']; ho.hide_render = t < 27.1; u = (t - 27.45) / .16; r_ = (a - p).normalized(); ho.location = p + r_ * 1.25 + Vector((0, 0, -1.15 * u if u < 0 else -.6 * u)); ho.rotation_euler = (math.radians(4), math.radians(7 * u), math.radians(-6))


# ================= 5. NORMAS: cae la hoja, se dibujan sola, el sello prohíbe, y obedece =================
VERDE = (.30, 1., .42)
def cuarto_suelo(luna=1500):
    """El mismo cuarto visto desde el suelo (alfombra), con la ventana y el árbol detrás."""
    objeto('suelo', [(-26, -40, BASE), (26, -40, BASE), (26, 16.6, BASE), (-26, 16.6, BASE)], [(0, 1, 2, 3)], madera('tarima', eje=(12, 1, 12), esc=.5)); torno('alfombra', [(1e-3, .05), (6.2, .05), (6.4, 0)], tela('alfombra', (.10, .13, .17), 14., .95, .8), 64, c=(0, .5, BASE - .02))
    objeto('pared', [(-26, 16.6, BASE), (26, 16.6, BASE), (26, 16.6, 26), (-26, 16.6, 26)], [(0, 1, 2, 3)], liso('pared', (.050, .075, .125), .85)); ventana((-5.4, 16, 6.2), 7.2, 10.); arbol((6.8, 12.0, BASE), 15., 4.4); area('luna', (-6, 8, 7), (0, 0, -.6), 3.6, luna, LUNA); area('calor', (6, 6, 2), (0, 0, -1), 4, 420, CALIDO)


def monta_normas():
    ambiente((.16, .26, .55), .05); O = crear(); cuarto_suelo(); O['clave'] = area('clave', (-3.6, -7.5, 4.6), (0, -.6, -.9), 2.6, 330, (1., .86, .70)); area('relleno', (5, -8, 2), (0, 0, -1), 5, 70, (.5, .66, 1.)); O['hoja'] = hoja(); O['ho'] = O['hoja']['o']; O['sello'] = sello(); O['cam'] = camara(); O['mueve'] = ['cabeza', 'ho', 'sello']; O['niebla'] = (7, 48); return O


GOLPES = (30.42, 30.80, 31.20, 31.58)
def cam_normas(t):
    K = [(27.45, (0, -7.6, 5.2), (0, 0, 4.6), 34), (28.2, (.10, -7.9, 2.6), (0, -.4, 1.4), 33), (29.0, (.45, -7.4, .55), (0, -.9, -.72), 31), (30.2, (.30, -5.9, .10), (0, -1.4, -1.04), 31), (31.8, (-.45, -5.6, .15), (0, -1.4, -1.00), 31), (32.9, (-.40, -5.9, .20), (0, -1.0, -.66), 31), (34.1, (.05, -5.2, .10), (0, -1.0, -.55), 31), (34.5, (.05, -5.0, .10), (0, -1.0, -.60), 31)]
    return tuple(pista(t, [(k[0], k[i]) for k in K]) for i in (1, 2)) + (pista(t, [(k[0], float(k[3])) for k in K]),)


def pon_normas(O, t):
    p, a, fo = cam_normas(t); p, a = Vector(p), Vector(a); d = (a - p).length; p += Vector((vaiven(t, 1), vaiven(t, 5), vaiven(t, 2))) * .006 * d; sa = sum(math.exp(-((t - g) / .05) ** 2) for g in GOLPES); G = O['hoja']; ho = O['ho']; fin = Vector((0, -1.62, -1.29)); IN = -23; k = sm(t, 28.72, 29.02); ho.scale = [mez(1.12, .87, k)] * 3; r_ = (a - p).normalized()
    cae = p + r_ * mez(1.25, d * .80, sm(t, 27.45, 28.7)) + Vector((.42 * math.sin((t - 27.45) * 3.4) * (1 - k), 0, mez(0, -1.0, sm(t, 27.45, 27.9)) * (1 - sm(t, 28.1, 28.9)) - .1)); L = cae.lerp(fin, k); ho.location = L; w = 1 - k
    vu = sm(t, 34.12, 34.45); ho.rotation_euler = (math.radians(IN * k + w * 16 * math.sin((t - 27.45) * 4.1)) + vu * .55, math.radians(w * 20 * math.sin((t - 27.45) * 3.4 + 1)), math.radians(w * 12 * math.sin((t - 27.45) * 2.6) - 6 * w)); ho.location = ho.location.lerp(p + r_ * 1.05, vu ** 1.6)
    go = None
    for (cx, cz), g in zip(CEN, GOLPES):
        if g - .05 < t < g + .25: go = (cx, cz, .10 * math.exp(-max(0, t - g) / .06))
    dobla_hoja(G, .05 * k + .10 * w, .10 * w, t, go); pinta_hoja(G, [sm(t, 28.92 + .27 * i, 29.50 + .27 * i) for i in range(4)], [1. if t >= g else 0. for g in GOLPES])
    se = O['sello']; Q = [(29.9, 4.2, -2.6, 1.2), (30.25, CEN[0][0] + .5, -1.6, CEN[0][1] + .2)]                                    # x, separación, z (en la hoja)
    for (cx, cz), g in zip(CEN, GOLPES): Q += [(g - .10, cx + .03, -.75, cz + .02), (g, cx, -.012, cz), (g + .035, cx, -.012, cz)]
    Q += [(31.95, 1.9, -2.2, .5), (32.3, 4.6, -3.0, 1.4)]; x, s_, z = pista(t, [(q[0], q[1:]) for q in Q]); RI = Euler((math.radians(IN), 0, 0)).to_matrix(); se.location = fin + RI @ (Vector((x, s_, z)) * .87); se.scale = [.87] * 3; se.rotation_euler = (math.radians(IN + 16 * min(1, -s_)), math.radians(0), math.radians(-24 * min(1, -s_ * .8))); [setattr(o, 'hide_render', not 29.85 < t < 32.35) for o in se.children_recursive]
    v = sm(t, 33.36, 33.52); an, fe = s_anillo(.80 - .14 * sm(t, 29, 29.3), .07), s_feliz(); f = mez(an, fe, v); par = 1 - .85 * min(1, sa); par *= 1 - .95 * (sm(t, 32.55, 32.62) - sm(t, 32.64, 32.76)); no = 13 * math.sin(math.pi * np.clip((t - 33.45) / .42, 0, 1)) + 10 * math.sin(math.pi * np.clip((t - 33.92) / .40, 0, 1))
    poner(O, pista(t, [(27, 0.), (29.2, 0.), (30.3, -8.), (30.7, 8.), (31.1, -8.), (31.5, 8.), (32.0, 0.), (35, 0.)]), pista(t, [(27, -22.), (28.4, -14.), (29.1, 15.), (31.7, 15.), (32.4, 17.), (33.3, 3.), (35, 2.)]) + no, pista(t, [(27, 0.), (32.2, 0.), (32.8, 9.), (33.4, 0.), (35, 0.)]), par, 3.6, color=tuple(np.array(AMB) * (1 - v) + np.array(VERDE) * v), signo={-1: f, 1: f}, brillo=1.6, faro=12)
    enfoca(O['cam'], p, a, fo, d * .985 if t > 28.6 else mez(1.3, d, sm(t, 27.45, 28.5)), .62, rodar=pista(t, [(27.4, 1.5), (28.6, -2.), (30.3, 0.), (32, 1.5), (34.5, 0.)]))


# ================= 6. MESA: le hablan 10, 20, 40 minutos; cada línea entierra las normas; las olvida =================
HOJA = Vector((0, -3.28, BASE + .02)); ROJO = (1., .10, .035)
def orden_papeles():
    r = np.random.default_rng(21); L = []; T = [35.95, 36.30, 36.62, 36.98, 37.25, 37.52, 37.80, 38.05, 38.30, 38.55, 38.80, 39.05, 39.26, 39.47, 39.68, 39.88, 40.06, 40.24, 40.42, 40.60, 40.78]
    for i, t in enumerate(T): s = -1 if i % 2 == 0 else 1; an = r.uniform(-.25, 3.4) + math.pi; L.append((t, s * r.uniform(1.75, 2.9), r.uniform(-4.5, -2.5), r.uniform(-.5, .5), s))
    S1 = [(41.30, -.62, -2.92), (41.62, -.30, -3.05), (42.02, .62, -2.92), (42.22, .28, -3.02), (42.42, -.66, -3.70), (42.66, -.28, -3.62), (42.98, -1.0, -3.2), (43.20, 1.05, -3.1), (43.42, 0, -3.25), (43.62, -.5, -2.95), (43.84, .35, -2.9), (44.02, -.8, -3.65)]
    for i, (t, x, y) in enumerate(S1): s = -1 if i % 2 == 0 else 1; L.append((t, x, y, r.uniform(-.35, .35), s))
    for i in range(14): L.append((40.95 + i * .23, (-1 if i % 2 else 1) * r.uniform(1.3, 2.6), r.uniform(-4.2, -2.5), r.uniform(-.7, .7), -1 if i % 2 else 1))
    L += [(44.14, .60, -3.66, .1, -1), (44.28, .52, -3.55, -.25, 1)]; return sorted(L)


def monta_mesa():
    ambiente((.20, .28, .50), .018); O = crear(); me = caja('mesa_i', (0, -2.2, BASE - .13), (12.5, 8.6, .26), madera('mesa_oscura', (.050, .026, .014), (.120, .060, .030), (1.1, 12, 12), 1.3, .26, .75), .06); pa = objeto('pared_i', [(-30, 7, -14), (30, 7, -14), (30, 7, 22), (-30, 7, 22)], [(0, 1, 2, 3)], liso('muro', (.15, .175, .17), .85, grano=.5, esc=1.6, var=.22)); objeto('suelo_i', [(-30, -40, -10.5), (30, -40, -10.5), (30, 7, -10.5), (-30, 7, -10.5)], [(0, 1, 2, 3)], liso('suelo_i', (.03, .03, .032), .5))
    O['lam'] = lampara_mesa((0, -1.9, 3.7)); O['som'] = sombras(pa); O['reloj'] = reloj((0, -5.05, BASE)); area('contra', (-5, 5, 3.4), (0, 0, -.8), 2.4, 560, LUNA); area('contra2', (5.5, 4, 1.4), (0, 0, -.8), 2.0, 300, (1., .42, .16)); area('frente', (1.5, -9, 1.5), (0, 0, -.6), 4, 26, (.66, .78, 1.))
    O['hoja'] = hoja(); O['ho'] = O['hoja']['o']; pinta_hoja(O['hoja'], [1.] * 4, [1.] * 4); O['pap'] = bocadillos([(-1.35, 1.35, -5.6, -4.60), (-1.5, 1.5, -2.42, 0)], orden_papeles(), BASE); [O.__setitem__(b['o'].name, b['o']) for b in O['pap']]; O['cam'] = camara(); O['mueve'] = ['cabeza', 'ho', 'proj'] [:2] + [b['o'].name for b in O['pap']]; O['niebla'] = (8, 60); return O


def minutos(t): return pista(t, [(35.55, 0.), (36.95, 3.2), (37.96, 10.), (38.55, 10.), (39.08, 20.), (39.55, 20.), (39.97, 40.), (50, 40.)]) if t > 35.55 else 0.
def pon_mesa(O, t):
    K = [(34.45, (0, -6.9, 2.4), (0, -2.9, -1.9), 33), (34.95, (.1, -7.4, 1.6), (0, -2.6, -1.7), 33), (35.55, (.5, -9.6, .7), (0, -1.0, -.55), 33), (36.55, (.9, -11.6, .5), (.05, 0, .55), 35), (36.90, (.7, -11.4, .4), (.05, 0, .45), 35), (37.45, (-.5, -9.3, -.7), (0, -1.6, -.95), 33), (37.93, (-1.35, -10.6, -1.05), (-.14, -3.4, -1.12), 33), (38.75, (-1.05, -10.45, -1.10), (-.12, -3.4, -1.12), 33), (39.06, (1.10, -9.75, -1.40), (.10, -3.8, -1.30), 33), (39.65, (1.35, -9.6, -1.40), (.12, -3.8, -1.30), 33), (39.95, (.12, -9.25, -1.78), (0, -4.4, -1.52), 32), (40.55, (.0, -9.10, -1.78), (0, -4.4, -1.50), 32), (41.15, (.10, -7.0, 2.75), (0, -2.05, -1.55), 35), (43.0, (-.40, -6.3, 2.75), (0, -2.1, -1.65), 35), (43.95, (-.25, -6.5, 1.75), (0, -1.8, -1.2), 34), (44.35, (.0, -6.6, .30), (0, -1.0, -.55), 31), (44.75, (.0, -5.2, .02), (0, -1.0, -.12), 30), (45.5, (.0, -3.95, .03), (0, -1.0, -.02), 30)]
    p = Vector(pista(t, [(k[0], k[1]) for k in K])); a = Vector(pista(t, [(k[0], k[2]) for k in K])); d = (a - p).length; p += Vector((vaiven(t, 1), vaiven(t, 5), vaiven(t, 2))) * .006 * d; r_ = (a - p).normalized()
    ho = O['ho']; k = sm(t, 34.45, 35.02); w = 1 - k; ho.location = (p + r_ * 1.05).lerp(HOJA + Vector((0, 0, .03)), k ** .8); ho.rotation_euler = (math.radians(mez(-42, -90, k)) + .25 * math.sin((t - 34.45) * 9) * w, .3 * math.sin((t - 34.45) * 7) * w, .06 * k); ho.scale = [mez(1.12, 1., k)] * 3; dobla_hoja(O['hoja'], .10 * w, .12 * w, t); pon_bocadillos(O['pap'], t)
    m = minutos(t); mi = int(m); se = int((m - mi) * 60); pul = sum(math.exp(-max(0, t - g) / .22) * (t >= g) for g in (37.97, 39.09, 39.98)); O['reloj']['txt0'] = 0; pon_reloj(O['reloj'], '%02d:%02d' % (mi, se), .85 + .9 * pul + .1 * math.sin(t * 9)); pon_sombras(O['som'], t)
    q = math.exp(-max(0, t - 36.95) / 2.2) * (t > 36.95); O['lam']['g'].rotation_euler = (math.radians(5 * q * math.sin((t - 36.95) * 3.1)), math.radians(9 * q * math.sin((t - 36.95) * 2.7)), 0); ap = sm(t, 45.36, 45.46); lu = (1 - .72 * sm(t, 44.12, 44.3)) * (1 - .80 * sm(t, 44.66, 44.74)) * (1 - ap); O['lam']['luz'].data.energy = 330 * lu; O['som']['luz'].data.energy = 9000 * lu * sm(t, 34.6, 35.4)
    gi = pista(t, [(34.4, 0.), (35.3, 0.), (35.65, 27.), (36.35, 25.), (36.70, -29.), (37.10, -27.), (37.55, 0.), (38.0, 2.), (38.3, -8.), (38.7, 7.), (39.1, 0.), (39.4, 9.), (39.8, -8.), (40.2, 4.), (41.0, 0.), (46, 0.)]); ca = pista(t, [(34.4, 14.), (35.2, 12.), (35.6, -4.), (37.0, -3.), (37.4, 7.), (40.6, 6.), (41.1, 20.), (44.05, 20.), (44.3, 14.), (44.62, 13.), (44.80, -3.), (46, -5.)])
    if 41.1 < t < 44.1: gi += 13 * math.sin(t * 5.2); ca += 2.5 * math.sin(t * 7.7)
    par = 1.
    for g in (35.2, 37.02, 38.95, 40.75, 42.7): par *= 1 - .95 * (sm(t, g, g + .06) - sm(t, g + .08, g + .19))
    fa = 1. if t < 44.12 else (0. if t > 44.30 and t < 44.70 else (1. if t > 44.70 else float(int((t - 44.12) * 30) % 3 != 1) * .6)); v = sm(t, 44.68, 44.74); fl = math.exp(-max(0, t - 44.72) / .16) * (t > 44.7); fa *= 1 - ap; hb = (.75 + .25 * math.sin(t * 21) * math.sin(t * 8.3)) if 35.9 < t < 44.1 else 1.; an = s_anillo(mez(.66, .84, v) + .03 * math.sin(t * 7), mez(.07, .10, v))
    poner(O, gi, ca, pista(t, [(34.4, 0.), (35.6, 6.), (36.6, -7.), (37.3, 0.), (39, 5.), (40, -5.), (41, 0.), (44.6, 0.), (44.85, -9.), (46, -7.)]), par * (1 - .5 * (t > 44.3) * (t < 44.68)), 3.6 * fa * hb + 6 * fl, color=tuple(np.array(AMB) * (1 - v) + np.array(ROJO) * v), signo={-1: an, 1: an}, brillo=(1.4 * hb + 2.2 * v) * fa, faro=(10 + 22 * v) * fa, haz=.30 * v * fa)
    enfoca(O['cam'], p, a, pista(t, [(k[0], float(k[3])) for k in K]), pista(t, [(34.45, 1.3), (34.95, 6.0), (35.6, 9.), (36.9, 11.4), (37.5, 7.9), (37.95, 5.5), (39.0, 5.3), (39.1, 4.7), (39.9, 4.5), (40.0, 4.0), (40.6, 3.9), (41.15, 6.3), (44.0, 5.8), (44.35, 5.7), (44.75, 4.3), (45.5, 3.0)]), pista(t, [(34.45, .9), (36, .9), (37.9, .62), (40.6, .62), (41.2, 1.0), (45.5, .8)]), rodar=pista(t, [(34.45, 0.), (36.5, -1.5), (37.4, 3.), (38.0, -2.), (39.1, 2.5), (39.97, -1.), (41.2, 4.), (43.9, -7.), (44.4, 0.), (45.5, 2.)]))


# ================= 7. TIENDA: retirados de golpe =================
def monta_tienda():
    ambiente((.20, .28, .50), .015); O = crear(); g0 = O['raiz']; caja_tienda(g0); O['cajas'] = [(g0, Vector((0, 0, 0)), 0.)]; me = acero('metal_est', (.42, .44, .47), .30, aniso=.2); bl = liso('riel', (.66, .66, .63), .35, Coat_Weight=.4); PX, PZ = 3.42, 5.15; r = np.random.default_rng(2)
    for i in (-2, -1, 0, 1, 2):
        for j in (-1, 0, 1):
            if (i, j) == (0, 0): continue
            n, _ = clona(g0, None, (i * PX + r.uniform(-.05, .05), r.uniform(-.06, .06), j * PZ), r.uniform(-.05, .05)); O['caja_%d_%d' % (i, j)] = n; O['cajas'].append((n, n.location.copy(), .035 * abs(i) + r.uniform(0, .06)))
    O['tiras'] = []
    for j in (-1, 0, 1, 2):
        z = j * PZ + BASE - .20; caja('balda_e', (0, .2, z), (PX * 5 + .4, 3.7, .18), me, .02); caja('riel_e', (0, -1.72, z), (PX * 5 + .4, .10, .52), bl, .02); [caja('precio', (i * PX + .7, -1.79, z), (.95, .02, .40), liso('precio', (.75, .52, .06), .4, Coat_Weight=.3), .008) for i in (-2, -1, 0, 1, 2)]
        if j > -1: O['tiras'].append(area('tira%d' % j, (0, -1.35, z - .22), (0, -.2, z - 5), PX * 5, 0, (.86, .93, 1.), .25))
    [caja('montante', (x * PX, 1.95, 0), (.16, .16, 30), me, .02) for x in np.arange(-2.5, 3, 1)]; objeto('fondo_t', [(-30, 40, -30), (30, 40, -30), (30, 40, 30), (-30, 40, 30)], [(0, 1, 2, 3)], liso('negro_f', (.004, .004, .005), .9)); O['frente'] = area('frente', (-6, -13, 6), (0, 0, 0), 5, 0, (.72, .84, 1.)); O['cam'] = camara(); O['mueve'] = ['raiz'] + [k for k in O if k.startswith('caja_')]; O['niebla'] = (14, 60); return O


def pon_tienda(O, t):
    on = 0. if t < 45.53 else (1. if t > 45.72 else (1. if int((t - 45.53) * 30) % 3 != 1 else .12)); off = 1. if t < 46.80 else (0. if t > 46.93 else (.75 if int((t - 46.80) * 30) % 2 else .05)); k = on * off; [l.data.__setattr__('energy', 420 * k) for l in O['tiras']]; O['frente'].data.energy = 520 * k; an = s_anillo(.80, .08); ey = sm(t, 45.50, 45.56); poner(O, 3 * math.sin(t * 9), pista(t, [(45.5, 0.), (46.2, 0.), (46.3, -9.), (47, -12.)]), 0, 1. * ey, 3.8 * ey, signo={-1: an, 1: an}, brillo=1.3 * ey, faro=10 * ey)
    for g, c, d in O['cajas']: u = max(0., t - 46.29 - d); g.location = c + Vector((0, -.10 * math.sin(min(1, u / .06) * math.pi) + 95 * max(0, u - .04) ** 2, 0)); [setattr(o, 'hide_render', u > .62) for o in ([g] if g is not O['raiz'] else [])]
    p = Vector(pista(t, [(45.45, (-3.4, -13.2, .5)), (46.25, (-.5, -11.8, .1)), (47.05, (.7, -10.6, -.2))])); a = Vector(pista(t, [(45.45, (-1.2, 0, -.5)), (46.25, (0, 0, -.55)), (47.05, (.2, 0, -.6))])); enfoca(O['cam'], p + Vector((vaiven(t, 1), 0, vaiven(t, 2))) * .05, a, 36, 11.4, 1.2, rodar=pista(t, [(45.45, -3.), (46.25, 0.), (47.05, 2.)]))


# ================= 8. CALLE: sigue en las casas =================
def monta_calle():
    ambiente((.10, .17, .42), .06); O = {}; r = np.random.default_rng(4); casas = [casa(k) for k in range(5)]; O['ven'] = []; O['cam'] = camara(); H = lambda x, y: .16 * max(0., y) + .9 * float(ruido(np.array([[x * .06, y * .06, 0]]), 1., 5)[0])
    for f, (y, n) in enumerate(((0, 4), (11, 5), (22, 6), (34, 7), (47, 8), (62, 9))):
        for i in range(n):
            k = int((i * 2 + f * 3) % 5); x = (i - (n - 1) / 2) * 9.6 + r.uniform(-.6, .6) + (1.4 if f == 0 else 0); q, M = clona(casas[k][0], None, (x, y + r.uniform(-1, 1), H(x, y)), r.uniform(-.10, .10)); inv = {o.name: n_ for o, n_ in M.items()}
            for v in casas[k][1]: O['ven'].append([inv[m] for m in v] + [(f, i)])
    for g, _ in casas: [setattr(o, 'hide_render', True) for o in g.children_recursive]
    ab = [abeto(k) for k in range(3)]
    for f, (y, n) in enumerate(((5.6, 5), (16.5, 6), (28, 7), (41, 9), (55, 10))):
        for i in range(n): x = (i - (n - 1) / 2) * 9.6 + r.uniform(-1.6, 1.6); clona(ab[int(r.integers(3))], None, (x + (4.8 if n % 2 == 0 else 0), y + r.uniform(-1.4, 1.4), H(x, y) - .2), r.uniform(0, 6))
    for g in ab: [setattr(o, 'hide_render', True) for o in g.children_recursive]
    xx, yy = np.meshgrid(np.linspace(-60, 60, 150), np.linspace(-46, 90, 150)); P = np.c_[xx.ravel(), yy.ravel(), 0 * xx.ravel()]; z = .16 * np.maximum(0, P[:, 1]) + .9 * ruido(np.c_[P[:, 0] * .06, P[:, 1] * .06, 0 * P[:, 0]], 1., 5) + .10 * ruido(P, .6, 8); cam_ = np.exp(-((P[:, 1] + 5.2 + 1.2 * np.sin(P[:, 0] * .15)) / 2.6) ** 2); objeto('nieve_s', np.c_[P[:, :2], z - .10 - .35 * cam_], [(i * 150 + j, i * 150 + j + 1, i * 150 + 151 + j, i * 150 + 150 + j) for i in range(149) for j in range(149)], nieve_m())
    me = liso('mango_negro', (.012, .012, .013), .32, grano=.05)
    for x in (-17, -5.2, 6.6, 18): z = H(x, -2) ; tubo('farola', [(x, -2.4, z), (x, -2.4, z + 4.6)], .07, me); torno('farol', [(.10, 0), (.26, .18), (.30, .62), (.05, .86)], me, 6, c=(x, -2.4, z + 4.6)); bombillas('farol_b%d' % x, [(x, -2.4, z + 4.98)], .24, [(1., .66, .30)], 20); punto('farola_l', (x, -2.9, z + 4.9), 210, (1., .60, .26), .3); montoncito('nieve_f', (x, -2.4, z + 5.5), (.5, .5, .22), None, 2)
    area('luna', (-40, -30, 46), (0, 10, 0), 9, 21000, LUNA); area('luna_c', (30, 70, 50), (0, 20, 0), 9, 40000, LUNA); O['copos'] = copos(); O['mueve'] = []; O['niebla'] = (18, 120)
    n = Nodos('cielo_n'); uv = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}).outputs[1]; objeto('cielo_n', [(-160, 120, -20), (160, 120, -20), (160, 120, 90), (-160, 120, 90)], [(0, 1, 2, 3)], n.fin(n('ShaderNodeEmission', {0: (.10, .19, .50), 1: n.mate('ADD', .05, n.mate('MULTIPLY', n.mate('POWER', n.mate('SUBTRACT', 1., uv), 3.), .75))})), False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    # la primera ventana (fila 1) y la última encendida (fila 0)
    bpy.context.view_layer.update(); c = lambda v: sum((v[0].matrix_world @ q.co for q in v[0].data.vertices), Vector()) / 4; O['cen'] = [c(v) for v in O['ven']]; cand = [i for i, v in enumerate(O['ven']) if v[3] == (1, 2)]; O['i0'] = max(cand, key=lambda i: O['cen'][i].z - 9 * (O['cen'][i].z > 1.76 + 6.2)); fin = [i for i, v in enumerate(O['ven']) if v[3] == (0, 2)]; O['i1'] = min(fin, key=lambda i: abs(O['cen'][i].z - 4.2) + .2 * abs(O['cen'][i].x)); d = np.array([(q - O['cen'][O['i0']]).length for q in O['cen']]); d = d / d.max(); g = np.random.default_rng(9); O['tv'] = 47.75 + 1.85 * d ** .75 + g.uniform(-.12, .12, len(d)); O['tv'][O['i0']] = 0; O['hay'] = g.random(len(d)) < .72; O['hay'][O['i0']] = True; return O


def pon_calle(O, t):
    nieva(O['copos'], t); C = O['cen']; w0, w1 = C[O['i0']], C[O['i1']]
    for i, (a, s_, e) in enumerate(x[:3] for x in O['ven']):
        u = t - O['tv'][i]; ult = i == O['i1']; k = 1. if ult else (0. if u > .10 else 1. if u < 0 else float(int(u * 30) % 2)); c = np.array([1., .50, .16]) * (1.5 if not ult else 1.5 + 2.4 * sm(t, 49.9, 50.4)) * k + np.array([.010, .016, .035]) * (1 - k); a.color = (*c, 1); hay = O['hay'][i] and not ult; s_.hide_render = bool(not hay or ult); v = hay * (sm(u, .16, .24) * (1 + 1.4 * math.exp(-max(0, u - .2) / .15)) * (1 - .97 * (sm(u, .55, .60) - sm(u, .62, .70)))) if i != O['i0'] else 1 - .97 * (sm(t, 47.42, 47.48) - sm(t, 47.50, 47.60)); e.color = (*(np.array(AMB) * (6.5 + 7 * sm(t, 48, 49.2)) * v), 1); e.hide_render = bool(v < .02)
    D0 = pista(t, [(47.05, 1.9), (47.35, 2.6), (47.75, 5.0), (48.3, 13.), (49.0, 30.), (49.6, 40.), (50.0, 41.)]); a0 = w0.lerp(Vector((.8, 9, 5.6)), sm(t, 47.4, 49.2)); p0 = a0 + Vector((.10 + .20 * sm(t, 47.4, 49.4), -1, .02 + .34 * sm(t, 47.5, 49.4))).normalized() * D0; k = sm(t, 49.92, 50.46) ** 1.5; p1 = w1 + Vector((.02, -.55, .02)); p = p0.lerp(p1, k); a = a0.lerp(w1, sm(t, 49.85, 50.2)); d = (a - p).length
    enfoca(O['cam'], p + Vector((vaiven(t, 1), 0, vaiven(t, 2))) * .006 * d, a, pista(t, [(47.05, 32.), (48.2, 36.), (49.4, 38.), (50.45, 34.)]), max(.6, (w0 - p).length if t < 48.1 else d), pista(t, [(47.05, 1.6), (48, .9), (49.2, .35), (50, .35), (50.4, 1.5)]), rodar=pista(t, [(47.05, 2.), (48.6, -3.), (50, 0.), (50.45, 3.)]))


# ================= 9. REGALO =================
def monta_regalo():
    ambiente((.20, .26, .48), .03); O = crear(); z0 = -2.80; objeto('suelo', [(-26, -40, z0), (26, -40, z0), (26, 13, z0), (-26, 13, z0)], [(0, 1, 2, 3)], madera('tarima', eje=(12, 1, 12), esc=.5)); objeto('pared', [(-26, 13, z0), (26, 13, z0), (26, 13, 26), (-26, 13, 26)], [(0, 1, 2, 3)], liso('pared', (.050, .075, .125), .85)); arbol((1.6, 6.6, z0), 17., 5.6, 210, f=9); ventana((-7.4, 12.4, 5.6), 5.2, 9.)
    O['caja'], O['tapa'] = regalo((0, 0, z0 + .01), (2.96, 2.86, 2.72), papel_regalo(0), (.78, .55, .20)); I = [papel_regalo(k) for k in range(1, 5)]; r = np.random.default_rng(3)
    for i, (x, y, s, k, c, g) in enumerate(((-3.3, 1.6, (2.4, 1.9, 1.7), 1, (.36, .03, .03), 14), (3.3, 1.2, (2.1, 2.1, 2.3), 2, (.72, .60, .30), -20), (-2.9, 3.6, (2.6, 2., 3.2), 3, (.70, .70, .72), -8), (3.4, 3.8, (3., 2., 1.6), 4, (.30, .03, .03), 24), (-5.4, .2, (1.7, 1.7, 1.2), 2, (.72, .60, .30), 30), (5.3, -.6, (1.6, 1.9, 1.1), 1, (.36, .03, .03), -34))): q, _ = regalo((x, y, z0 + .01), s, I[k - 1], c); q.rotation_euler[2] = math.radians(g)
    b = np.random.default_rng(5); bombillas('bolas_f', [(b.uniform(-9, 9), b.uniform(-9.5, -7.5), b.uniform(-4, 6)) for _ in range(46)], .075, [CALIDO, (1., .22, .10), (1., .70, .36), (.35, .75, 1.)], 16)
    O['clave'] = area('clave', (-4.2, -6, 5.5), (0, 0, -1), 3, 330, (1., .74, .46)); O['luna_r'] = area('luna', (-8, 7, 7), (0, 0, -.8), 3.4, 1300, LUNA); O['calor_r'] = area('calor', (5, 5, 4), (0, 0, -1), 4, 620, CALIDO); O['dentro_r'] = punto('dentro_r', (0, -.6, -.85), 0, (1., .50, .15), .2); O['cam'] = camara(); O['tp'] = O['tapa']; O['mueve'] = ['cabeza', 'raiz', 'tp']; O['niebla'] = (8, 50); return O


def pon_regalo(O, t):
    k = pista(t, [(50.4, 0.), (51.38, 0.), (51.50, .10), (51.62, .05), (51.78, .12), (52.12, 1.), (52.3, .93), (53.2, .96)]); z = mez(-1.46, .34, k); O['raiz'].location = (0, .05, z); O['tapa'].location = Vector((0, 1.43, 2.72 + 1.18 * k)); O['tapa'].rotation_euler = (math.radians(-26 * k), math.radians(4 * math.sin(t * 23) * (.02 < k < .16)), 0); ap = 1 - sm(t, 52.92, 53.06); lz = sm(t, 51.36, 51.5); par = sm(t, 52.18, 52.30) * (1 - .95 * (sm(t, 52.52, 52.58) - sm(t, 52.60, 52.70))) * (1 - sm(t, 52.99, 53.08)); an = s_anillo(.80 + .02 * math.sin(t * 6), .08)
    poner(O, pista(t, [(50, 0.), (52.2, 0.), (52.45, 9.), (52.8, -3.), (53.2, 0.)]), pista(t, [(50, 0.), (52.1, 9.), (52.4, 0.), (53.2, -2.)]), pista(t, [(50, 0.), (52.4, 0.), (52.85, 9.), (53.2, 7.)]), par, 3.8 * sm(t, 52.15, 52.3), signo={-1: an, 1: an}, brillo=1.5 * par, faro=18 * par); O['dentro_r'].data.energy = 9 * lz * (1 - .7 * sm(t, 52.1, 52.4)) * (.8 + .2 * math.sin(t * 31)); O['clave'].data.energy = 330 * ap; O['luna_r'].data.energy = 1300 * ap; O['calor_r'].data.energy = 620 * ap
    for m in D.materials:
        if m.name.startswith(('arbol_luz', 'bolas_f_luz')): fuerza(m, (9 if m.name[0] == 'a' else 16) * ap)
    K = [(50.45, (-1.6, -14.5, 2.6), (.5, 4, 3.6), 34), (50.85, (-1.3, -11.6, 1.7), (.2, 0, .4), 34), (51.5, (-.9, -7.9, .6), (0, 0, -1.15), 33), (52.15, (-.3, -6.9, .55), (0, 0, .02), 32), (52.6, (.15, -5.2, .52), (0, -.6, .30), 31), (53.15, (.10, -3.9, .42), (0, -.8, .36), 30)]; p = Vector(pista(t, [(q[0], q[1]) for q in K])); a = Vector(pista(t, [(q[0], q[2]) for q in K])); d = (a - p).length; enfoca(O['cam'], p + Vector((vaiven(t, 1), 0, vaiven(t, 2))) * .006 * d, a, pista(t, [(q[0], float(q[3])) for q in K]), pista(t, [(50.45, 6.), (50.8, 9.), (51.4, 6.6), (52.2, 5.8), (53.2, 3.0)]), .75, rodar=pista(t, [(50.45, 4.), (51.4, -2.), (52.6, 2.), (53.2, 0.)]))


# ================= 10. SILLA: siéntate media hora, pregúntale… y vuelve al primer fotograma =================
def monta_silla():
    O = monta_gancho(); O['silla'] = silla((-16, -5.4, SUELO), 0); O['des'] = despertador((.15, .1, 4.60), 0, .92, O['silla']); O['luna0'] = O['luna'].location.copy(); O['agu'], O['agh'] = O['des']['min'], O['des']['hor']; O['mueve'] = ['cabeza', 'silla', 'agu', 'agh']; O['l_silla'] = area('l_silla', (-15, 2, 5), (-9.6, -3, -2.5), 2.6, 620, LUNA); O['l_silla2'] = area('l_silla2', (-13, -13, 1.5), (-9.4, -3.4, -2.2), 3, 170, CALIDO); return O


def pon_silla(O, t):
    q = t - DUR; respira(O, q + 1.2); lu = sm(t, 53.55, 54.5); ho = sm(t, 56.02, 56.98); arr = O['luna0']; x = 5.5 * ho * (1 - sm(t, 57.1, 58.3)); O['luna'].location = arr + Vector((x, 0, -.35 * x)); mira(O['luna'], O['luna'].location, (.2, 0, -.6)); O['luna'].data.energy = 2300 * lu; O['relleno'].data.energy = 130 * lu; O['guirnalda'].data.energy = 260 * lu; O['l_silla'].data.energy = 620 * lu * (1 - sm(t, 57.6, 58.3)); O['l_silla2'].data.energy = 170 * lu * (1 - sm(t, 57.6, 58.3))
    for m in D.materials:
        if m.name.startswith(('guia_luz', 'arbol_luz')): fuerza(m, (16 if m.name[0] == 'g' else 14) * lu)
    s = O['silla']; dx = pista(t, [(53, 0.), (54.86, 0.), (55.42, 1.), (55.5, 1.)]); s.location = Vector((-20.5, -9.2, SUELO)).lerp(Vector((-9.3, -3.0, SUELO)), dx); s.rotation_euler[2] = math.radians(55 + 34 * (1 - dx) + 3 * math.sin(max(0, t - 55.42) * 22) * math.exp(-max(0, t - 55.42) * 9)); s.rotation_euler[1] = 0; [setattr(o, 'hide_render', t < 54.7 or t > 58.45) for o in s.children_recursive]
    pon_hora(O['des'], 540 + 30 * ho + (t - 53) * .02); O['des']['g'].rotation_euler[2] = math.radians(-103); O['des']['mart'].rotation_euler[1] = .35 * math.sin(t * 90) * (56.98 < t < 57.25)
    par = pista(t, [(53.15, 0.), (53.30, 0.), (53.44, 1.), (60, 1.)]) if t > 53.15 else 0.
    for g in (54.15, 55.62, 57.0): par *= 1 - .95 * (sm(t, g, g + .06) - sm(t, g + .08, g + .19))
    gi = pista(t, [(53, -52.), (54.6, -52.), (55.4, -58.), (57.05, -56.), (57.75, 0.), (58.30, 66.), (58.70, 69.), (58.80, 68.5), (59, 67.)]); poner(O, gi, pista(t, [(53, 2.), (55.4, 3.), (57, 2.), (58.4, 7.), (59, 7.)]), pista(t, [(53, 0.), (55.5, 0.), (56.3, -9.), (57.05, -6.), (58., 0.), (59, 0.)]), par, 2.4 * sm(t, 53.3, 53.45) + 7 * math.exp(-((t - 57.72) / .10) ** 2), radio=.179, haz=.34 * sm(t, 57.05, 57.35), brillo=1.1 * par, faro=16 * sm(t, 53.4, 54))
    be = 24.
    for s_ in (-1, 1): O['iris%+d' % s_].hide_render = True; gira_iris(O, s_ * (9 * q - 30), be, 15 + 7 * math.sin(q * 2.1), s_, 0.)
    g0 = cam_gancho(O, 0.) if t > 57 else None; K = [(53.15, (-9.2, -7.4, 1.2), (-.6, -.4, .1), 30), (54.0, (-10.6, -8.8, 1.5), (-.7, -.4, -.1), 31), (54.85, (-14.2, -11.4, 1.6), (-2.6, -1.4, -.8), 34), (55.40, (-16.0, -10.8, 1.5), (-6.3, -2.4, -1.5), 38), (56.0, (-14.9, -8.0, -.7), (-8.6, -3.4, -1.60), 30), (57.0, (-14.2, -7.2, -.8), (-8.5, -3.1, -1.55), 29), (57.7, (-4.6, -11.2, 1.3), (0, -.6, 0), 31)]
    p = Vector(pista(t, [(k[0], k[1]) for k in K])); a = Vector(pista(t, [(k[0], k[2]) for k in K])); fo = pista(t, [(k[0], float(k[3])) for k in K]); d = pista(t, [(53.15, 10.), (54.0, 12.5), (55.4, 15.6), (55.9, 7.3), (57.0, 6.2), (57.6, 11.5), (59, 11.5)]); f = pista(t, [(53, .8), (55.4, .8), (56, .9), (57, .9), (57.7, .6), (59, .42)]); ro = pista(t, [(53, 2.), (55, -2.), (56, 3.), (57, -2.), (58.8, -1.5)])
    if g0: k = sm(t, 57.35, 58.72); p = p.lerp(g0[0], k); a = a.lerp(g0[1], k); fo = mez(fo, g0[2], k); d = mez(d, g0[3], k); f = mez(f, g0[4], k); ro = mez(ro, g0[5], k)
    enfoca(O['cam'], p, a, fo, d, f, rodar=ro)


ESC = {n[6:]: (globals()[n], globals()['pon_' + n[6:]]) for n in list(globals()) if n.startswith('monta_')}
