"""Las escenas de «El peluche»: cada una monta su decorado y coloca todo en el segundo t."""
from cuarto import *; from casita import *; from dentro import *; from plan import *; import json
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
    M = mundo(O, 'ojo+1'); ojo = M.translation; f = (M.to_3x3() @ Vector((0, -1, 0))).normalized(); d = math.exp(pista(t, [(0, math.log(10.4)), (.28, math.log(9.3)), (.78, math.log(4.0)), (1.25, math.log(1.62)), (1.75, math.log(1.06)), (2.7, math.log(.86)), (4.3, math.log(.62))]))
    k = sm(t, .12, 1.12); a = Vector((1.18, -.2, -.45)).lerp(ojo, k); dr = Vector((-.03, -1, .23)).lerp(f, sm(t, .35, 1.5)).normalized(); p = a + dr * d + Vector((vaiven(t, 1), 0, vaiven(t, 2))) * .010 * d
    enfoca(O['cam'], p, a + Vector((vaiven(t, 3), 0, vaiven(t, 4))) * .004 * d, 30, mez((p - Vector((.1, -.9, 0))).length, (p - ojo).length + .045, k), mez(.42, 1.8, sm(t, .4, 1.5)), rodar=pista(t, [(0, -1.5), (1.6, 2.), (4.3, -5.)]))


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
    lu = sm(t, 20.45, 21.2); O['luz_dentro'].data.energy = 9 * lu; O['luz_dentro2'].data.energy = 2.2 * lu + 2 * sm(t, 21.6, 22.2); [fuerza(m, 14 * (t > 21.7 + .12 * i) * (.55 + .45 * math.sin(t * 11 + i * 1.9))) for i, m in enumerate(O['leds'])]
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
    K = [(27.45, (0, -7.6, 5.2), (0, 0, 4.6), 34), (28.2, (.10, -7.9, 2.6), (0, -.4, 1.4), 33), (29.0, (.35, -7.0, .35), (0, -.9, -.60), 31), (30.2, (.18, -5.9, -.30), (0, -1.1, -.82), 31), (31.8, (-.35, -5.5, -.25), (0, -1.1, -.80), 31), (32.9, (-.25, -5.3, .02), (0, -1.0, -.46), 31), (34.1, (.05, -4.9, .05), (0, -1.0, -.40), 31), (34.5, (.05, -4.7, .05), (0, -1.0, -.45), 31)]
    return tuple(pista(t, [(k[0], k[i]) for k in K]) for i in (1, 2)) + (pista(t, [(k[0], float(k[3])) for k in K]),)


def pon_normas(O, t):
    p, a, fo = cam_normas(t); p, a = Vector(p), Vector(a); d = (a - p).length; p += Vector((vaiven(t, 1), vaiven(t, 5), vaiven(t, 2))) * .006 * d; sa = sum(math.exp(-((t - g) / .05) ** 2) for g in GOLPES); G = O['hoja']; ho = O['ho']; fin = Vector((0, -1.36, -.98)); k = sm(t, 28.72, 29.02); r_ = (a - p).normalized()
    cae = p + r_ * mez(1.25, d * .80, sm(t, 27.45, 28.7)) + Vector((.42 * math.sin((t - 27.45) * 3.4) * (1 - k), 0, mez(0, -1.0, sm(t, 27.45, 27.9)) * (1 - sm(t, 28.1, 28.9)) - .1)); L = cae.lerp(fin, k); ho.location = L; w = 1 - k
    vu = sm(t, 34.12, 34.45); ho.rotation_euler = (math.radians(-9 * k + w * 16 * math.sin((t - 27.45) * 4.1)) - vu * 1.0, math.radians(w * 20 * math.sin((t - 27.45) * 3.4 + 1)), math.radians(w * 12 * math.sin((t - 27.45) * 2.6) - 6 * w)); ho.location += Vector((0, -1.0 * vu, .55 * vu))
    go = None
    for (cx, cz), g in zip(CEN, GOLPES):
        if g - .05 < t < g + .25: go = (cx, cz, .10 * math.exp(-max(0, t - g) / .06))
    dobla_hoja(G, .05 * k + .10 * w, .10 * w, t, go); pinta_hoja(G, [sm(t, 28.92 + .27 * i, 29.50 + .27 * i) for i in range(4)], [1. if t >= g else 0. for g in GOLPES])
    se = O['sello']; Q = [(29.9, 4.2, -2.6, 1.2), (30.25, CEN[0][0] + .5, -1.6, CEN[0][1] + .2)]                                    # x, separación, z (en la hoja)
    for (cx, cz), g in zip(CEN, GOLPES): Q += [(g - .10, cx + .03, -.75, cz + .02), (g, cx, -.012, cz), (g + .035, cx, -.012, cz)]
    Q += [(31.95, 1.9, -2.2, .5), (32.3, 4.6, -3.0, 1.4)]; x, s_, z = pista(t, [(q[0], q[1:]) for q in Q]); se.location = fin + Vector((x, s_, z + .16 * s_)); se.rotation_euler = (math.radians(-9 + 16 * min(1, -s_)), math.radians(0), math.radians(-24 * min(1, -s_ * .8))); [setattr(o, 'hide_render', not 29.85 < t < 32.35) for o in se.children_recursive]
    v = sm(t, 33.36, 33.52); an, fe = s_anillo(.80 - .14 * sm(t, 29, 29.3), .07), s_feliz(); f = mez(an, fe, v); par = 1 - .85 * min(1, sa); par *= 1 - .95 * (sm(t, 32.55, 32.62) - sm(t, 32.64, 32.76)); no = 13 * math.sin(math.pi * np.clip((t - 33.45) / .42, 0, 1)) + 10 * math.sin(math.pi * np.clip((t - 33.92) / .40, 0, 1))
    poner(O, pista(t, [(27, 0.), (29.2, 0.), (30.3, -8.), (30.7, 8.), (31.1, -8.), (31.5, 8.), (32.0, 0.), (35, 0.)]), pista(t, [(27, -22.), (28.4, -14.), (29.1, 15.), (31.7, 15.), (32.4, 17.), (33.3, 3.), (35, 2.)]) + no, pista(t, [(27, 0.), (32.2, 0.), (32.8, 9.), (33.4, 0.), (35, 0.)]), par, 3.6, color=tuple(np.array(AMB) * (1 - v) + np.array(VERDE) * v), signo={-1: f, 1: f}, brillo=1.6, faro=12)
    enfoca(O['cam'], p, a, fo, d * .985 if t > 28.6 else mez(1.3, d, sm(t, 27.45, 28.5)), .62, rodar=pista(t, [(27.4, 1.5), (28.6, -2.), (30.3, 0.), (32, 1.5), (34.5, 0.)]))


ESC = {n[6:]: (globals()[n], globals()['pon_' + n[6:]]) for n in list(globals()) if n.startswith('monta_')}
