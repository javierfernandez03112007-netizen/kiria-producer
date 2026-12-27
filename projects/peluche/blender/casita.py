"""Casa de muñecas de madera (70 × 104 × 34 cm): fachada que se abre sola, cocina, garaje y diez puntos de luz. z = 0 es su suelo."""
from cuarto import *; from cuchillos import cuchillo
H1 = 2.55; WX, WY = 3.4, 1.7


def papel(nombre, fondo, fig, tipo, n=14, lado=512):
    y, x = np.mgrid[0:lado, 0:lado] / lado * n; u, v = x % 1 - .5, y % 1 - .5; r = np.random.default_rng(len(nombre))
    if tipo == 'rayas': k = (np.abs(u) < .22).astype(float) + .5 * (np.abs(np.abs(u) - .33) < .03)
    elif tipo == 'puntos': k = (np.hypot(u, v) < .20).astype(float) + (np.hypot(np.abs(u) - .5, np.abs(v) - .5) < .12)
    elif tipo == 'flor': a = np.arctan2(v, u); q = np.hypot(u, v); k = (q < .13 + .11 * np.abs(np.cos(2.5 * a))).astype(float) * (q > .05)
    elif tipo == 'azulejo': k = 1 - ((np.abs(u) > .47) | (np.abs(v) > .47)).astype(float)
    elif tipo == 'ajedrez': k = ((np.floor(x) + np.floor(y)) % 2)
    else: k = (np.hypot(u, v) < .09).astype(float)                      # tablero de agujeros
    k = np.clip(k, 0, 1)[..., None]; A = np.array(fondo) * (1 - k) + np.array(fig) * k; return imagen(nombre, np.clip(A, 0, 1) ** (1 / 2.2))


@guarda
def pintado(nombre, im, rep=(1, 1), rug=.6, barniz=.1):
    n = Nodos(nombre); v = n('ShaderNodeMapping', {'Vector': n('ShaderNodeTexCoord').outputs['UV'], 'Scale': (*rep, 1)}).outputs[0]
    return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n('ShaderNodeTexImage', {0: v}, image=im).outputs[0], 'Roughness': rug, 'Coat Weight': barniz, 'Normal': n.bulto(n.ruido(30., 4.), .05, .01)}))


def cuadro(nombre, a, b, c, d, m, padre): return objeto(nombre, [a, b, c, d], [(0, 1, 2, 3)], m, False, padre, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])


def casita(padre=None):
    g = vacio('casita', padre=padre); O = dict(casa=g); bl = liso('casa_blanca', (.62, .59, .53), .45, grano=.05, esc=10, var=.05); ro = liso('casa_rosa', (.50, .23, .20), .5, grano=.06, esc=9, var=.10); no = madera('casa_madera', (.19, .095, .045), (.36, .21, .105), (1.2, 12, 12), 1.6, .4)
    te = liso('teja', (.075, .125, .150), .45, grano=.12, esc=14, var=.15); T = .10
    for z in (0, H1, 2 * H1, 3 * H1): caja('forjado', (0, 0, z - T / 2), (2 * WX + .2, 2 * WY + .1, T), bl, .02, g)
    caja('trasera', (0, WY, 1.5 * H1), (2 * WX, T, 3 * H1), ro, .02, g); caja('izq', (-WX, 0, 1.5 * H1), (T, 2 * WY, 3 * H1), ro, .02, g); caja('medio', (0, .05, 1.5 * H1), (T, 2 * WY - .1, 3 * H1), bl, .02, g)
    caja('der', (WX, 0, 2 * H1), (T, 2 * WY, 2 * H1), ro, .02, g)                                             # el garaje tiene la puerta en este lado
    for y0, y1 in ((-WY, -.98), (.78, WY)): caja('der', (WX, (y0 + y1) / 2, H1 / 2), (T, y1 - y0, H1), ro, .02, g)
    caja('dintel', (WX, -.10, 2.02), (T, 1.76, 1.06), ro, .02, g)
    for y in (-1.02, .82): caja('jamba', (WX + .03, y, .75), (.2, .10, 1.52), bl, .02, g)
    caja('jamba', (WX + .03, -.10, 1.53), (.2, 1.94, .10), bl, .02, g)
    for s in (-1, 1):                                                                                         # tejado a dos aguas con filas de tejas
        p0, p1 = np.array([s * (WX + .45), 3 * H1 - .12]), np.array([0, 3 * H1 + 2.75]); L = np.linalg.norm(p1 - p0); an = math.degrees(math.atan2(p1[1] - p0[1], abs(p1[0] - p0[0])))
        for i in range(9): c = p0 + (p1 - p0) * (i + .5) / 9; caja('tejas', (c[0], 0, c[1] + .07), (L / 9 * 1.35, 2 * WY + .7, .07), te, .02, g, (0, s * (an - 5) , 0))
    for y in (WY, ): objeto('hastial', [(-WX, y, 3 * H1), (WX, y, 3 * H1), (0, y, 3 * H1 + 2.55)], [(0, 1, 2)], ro, False, g)
    caja('chimenea', (1.7, .5, 3 * H1 + 2.4), (.6, .6, 1.5), ro, .03, g); caja('chimenea', (1.7, .5, 3 * H1 + 3.15), (.74, .74, .14), bl, .02, g)
    pa = [papel('papel_a', (.40, .36, .26), (.30, .36, .24), 'rayas'), papel('papel_b', (.20, .27, .34), (.45, .42, .34), 'puntos'), papel('papel_c', (.42, .33, .30), (.50, .18, .16), 'flor'), papel('papel_d', (.34, .30, .20), (.42, .38, .28), 'rayas', 20), papel('papel_e', (.23, .32, .30), (.44, .47, .40), 'flor')]
    az = pintado('azulejo', papel('azulejo_i', (.16, .17, .17), (.40, .43, .42), 'azulejo', 10), (1.3, 1), .22, .6); aj = pintado('ajedrez', papel('ajedrez_i', (.06, .065, .07), (.52, .50, .45), 'ajedrez', 8), (1, 1), .3, .5); ho = liso('cemento', (.20, .20, .20), .8, grano=.2, esc=12, var=.2)
    R = {}
    for i in range(3):
        for j, (x0, x1) in enumerate(((-WX + .05, -.05), (.05, WX - .05))):
            z0, z1 = i * H1 + .002, (i + 1) * H1 - T; y0, y1 = -WY + .02, WY - .055; m = az if (i, j) == (0, 0) else ho if (i, j) == (0, 1) else pintado('p%d%d' % (i, j), pa[(i * 2 + j - 2) % 5])
            cuadro('pared', (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1), m, g); s = aj if (i, j) in ((0, 0), (2, 0)) else ho if (i, j) == (0, 1) else no; cuadro('suelo_', (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), s, g)
            if (i, j) != (0, 1): caja('rodapie', ((x0 + x1) / 2, y1 - .02, z0 + .09), (x1 - x0, .04, .18), bl, .01, g)
            R[i, j] = (x0, x1, y0, y1, z0, z1)
    # --- fachada: dos hojas con ventanas
    for s in (-1, 1):
        p = vacio('hoja%+d' % s, (s * WX, -WY - .08, 0), g); O['hoja%+d' % s] = p; w = WX - .02; xc = -s * w / 2; vz = [(i * H1 + .72, i * H1 + 2.02) for i in range(3)]; va, vb = w * .28, w * .72
        for a, b in ((0, va), (vb, w)): caja('fachada', (-s * (a + b) / 2, 0, 1.5 * H1), (b - a, .10, 3 * H1 - .04), ro, .015, p)
        zz = [0] + [q for v in vz for q in v] + [3 * H1 - .04]
        for a, b in zip(zz[::2], zz[1::2]): caja('fachada', (-s * w / 2, 0, (a + b) / 2), (vb - va + .02, .10, b - a), ro, .015, p)
        for a, b in vz:
            for q in (va, vb): caja('marco', (-s * q, -.03, (a + b) / 2), (.09, .18, b - a + .12), bl, .015, p); caja('contra', (-s * (q + (-.30 if q == va else .30)), -.08, (a + b) / 2), (.44, .05, b - a + .06), te, .02, p)
            for q in (a, b): caja('marco', (-s * w / 2, -.03, q), (vb - va + .14, .20, .09), bl, .015, p)
            caja('cruz', (-s * w / 2, 0, (a + b) / 2), (.05, .06, b - a), bl, .01, p); caja('cruz', (-s * w / 2, 0, (a + b) / 2), (vb - va, .06, .05), bl, .01, p); caja('jardinera', (-s * w / 2, -.19, a - .14), (vb - va, .24, .18), no, .02, p)
        for z in (H1 - .05, 2 * H1 - .05): caja('imposta', (-s * w / 2, -.05, z), (w, .10, .10), bl, .015, p)
    cocina(g, R[0, 0]); garaje(g, R[0, 1], O); muebles(g, R)
    # --- los diez puntos
    P = [(-2.05, 1.30, 1.80), (-.95, 1.35, 1.72), (1.42, 1.52, 1.30), (2.85, .85, 1.35), (-2.4, .9, H1 + 1.25), (1.7, .9, H1 + 1.05), (-2.5, .7, 2 * H1 + 1.2), (2.5, .8, 2 * H1 + 1.0), (-1.1, .4, 3 * H1 + .75), (1.2, .4, 3 * H1 + .75)]; O['puntos'] = []; V, F = ico(3)
    for i, p in enumerate(P):
        m = emite('punto%d' % i, AMB, 0); o = objeto('punto%d' % i, V * .055, F, m, True, g); o.location = p; l = punto('luzp%d' % i, (p[0], p[1] - .25, p[2]), 0, (1., .47, .13), .07, g); l.visible_glossy = False; O['puntos'].append((o, m, l))
    return O


def cocina(g, R):
    x0, x1, y0, y1, z0, z1 = R; ma = madera('encimera', (.20, .105, .050), (.40, .235, .115), (1.4, 12, 12), 1.7, .3, .5); az = liso('mueble_azul', (.105, .185, .215), .4, grano=.04, esc=10, var=.06); ac = acero('acero_pulido', rug=.10, aniso=.2); bl = liso('loza', (.72, .71, .68), .12, Coat_Weight=.6)
    caja('muebles', ((x0 + x1) / 2 + .3, y1 - .42, .45), (x1 - x0 - .75, .78, .88), az, .02, g); caja('encimera', ((x0 + x1) / 2 + .3, y1 - .44, .93), (x1 - x0 - .72, .88, .08), ma, .02, g)
    for i in range(4): x = x0 + 1.05 + i * .66; caja('puerta', (x, y1 - .82, .46), (.58, .04, .66), az, .02, g); torno('pomo', [(1e-3, .055), (.02, .053), (.035, .042), (.040, .028), (.030, .012), (.015, 0)], bl, 32, g, 180).matrix_basis = Matrix.Translation((x + .2, y1 - .84, .66)) @ Euler((math.radians(90), 0, 0)).to_matrix().to_4x4()
    caja('nevera', (x0 + .34, y1 - .45, 1.02), (.62, .84, 2.02), bl, .07, g, seg=4); caja('tirador', (x0 + .58, y1 - .90, 1.25), (.04, .05, .55), ac, .015, g); caja('junta', (x0 + .34, y1 - .872, .82), (.62, .01, .02), liso('ojo_negro', (.006, .006, .007), .38), 0, g)
    # taco de cuchillos: grande, para que se lea
    k = vacio('taco', (-2.02, y1 - .42, .97), g); q = lamina('taco_m', [(-.30, 0), (.26, 0), (.26, .28), (-.02, .74), (-.30, .56)], .46, madera('taco_madera', (.17, .075, .030), (.33, .165, .070), (12, 1.5, 12), 1.8, .35, .4), .025, k); q.rotation_euler[2] = math.radians(90); k.rotation_euler[2] = math.radians(-36)
    for i, (t, x, d) in enumerate((('chef', -.15, 0), ('pan', -.05, 0), ('santoku', .05, 0), ('fileteador', .15, 0), ('pelador', -.10, 1), ('pelador', .10, 1))):
        c = cuchillo(t, padre=k); c.scale = [.235 if not d else .24] * 3; c['i'] = i; c['sube'] = (.30, .10, .20, .06, .05, .04)[i]; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = Quaternion((1, 0, 0), math.radians(-149)) @ Quaternion((0, 0, 1), math.radians(90)); c.location = (x, -.125 - .10 * d, .665 - .064 * d); GUARDA.setdefault('taco', []).append(c)
    # fregadero, grifo y escurridor
    caja('pila', (-1.36, y1 - .44, .965), (.62, .56, .02), ac, .01, g); caja('pila_f', (-1.36, y1 - .44, .972), (.52, .46, .012), liso('pila_h', (.08, .08, .085), .25, .9), .01, g); t = np.linspace(0, math.pi, 16); tubo('grifo', np.r_[[(-1.36, y1 - .14, .97)], np.c_[np.full(16, -1.36), y1 - .30 + .16 * np.cos(t), 1.42 + .16 * np.sin(t)], [(-1.36, y1 - .46, 1.32)]], .028, ac, g)
    e = vacio('escurridor', (-.62, y1 - .46, .97), g)
    for z, w in ((.06, .80), (.34, .86)): tubo('alambre', [(-w / 2, -.30, z), (w / 2, -.30, z), (w / 2, .30, z), (-w / 2, .30, z)], .014, ac, e, ciclico=True)
    for x in np.linspace(-.38, .38, 13): tubo('alambre', [(x * 1.06, -.30, .34), (x, -.29, .06), (x, .29, .06), (x * 1.06, .30, .34)], .009, ac, e)
    for i in range(4): o = torno('plato', [(1e-3, 0), (.15, 0), (.27, .045), (.285, .06), (.27, .035), (.15, -.02), (1e-3, -.02)], bl, 40, e); o.location = (-.30 + i * .115, .06, .36); o.rotation_euler = (0, math.radians(78), 0)
    for i, (t_, x, r) in enumerate((('chef', .13, 7), ('pan', .33, -8))): c = cuchillo(t_, padre=e); c.scale = [.33] * 3; c.location = (x - .03, -.20 + .12 * i, .42); c.rotation_euler = (math.radians(-6), math.radians(r), math.radians(12 - 24 * i)); GUARDA.setdefault('escurre', []).append(c)
    caja('vasito', (.27, .02, .22), (.26, .30, .34), liso('vasito', (.55, .55, .53), .3, Coat_Weight=.4), .04, e)
    torno('taza', [(.10, 0), (.12, .02), (.125, .22), (.11, .22), (.105, .03), (1e-3, .03)], liso('taza_roja', (.42, .055, .045), .2, Coat_Weight=.6), 32, g, c=(-2.62, y1 - .5, .97))
    caja('balda', (-1.0, y1 - .16, 1.98), (1.6, .28, .05), ma, .01, g)
    for i in range(5): torno('tarro', [(1e-3, 0), (.09, 0), (.095, .02), (.095, .20), (.07, .24), (.07, .28), (1e-3, .28)], liso('tarro%d' % (i % 3), ((.40, .27, .10), (.10, .22, .12), (.45, .13, .07))[i % 3], .25, Coat_Weight=.5), 24, g, c=(-1.62 + i * .30, y1 - .17, 2.01))


GUARDA = {}


def silueta(nombre, P, g, m, y): return objeto(nombre, [(x, y, z) for x, z in P], [tuple(range(len(P)))], m, False, g)


def garaje(g, R, O):
    x0, x1, y0, y1, z0, z1 = R; ma = madera('banco', (.13, .070, .036), (.27, .155, .080), (1.4, 12, 12), 1.9, .55, .05); ac = acero('acero_pulido', rug=.10, aniso=.2); rj = liso('rojo_taller', (.36, .035, .025), .3, Coat_Weight=.5); ne = liso('mango_negro', (.012, .012, .013), .32, grano=.05)
    tb = pintado('tablero', papel('tablero_i', (.29, .185, .105), (.035, .022, .015), 'agujeros', 22), (1.55, 1), .6); ty = y1 - .06; cuadro('tablero', (.42, ty, 1.02), (3.05, ty, 1.02), (3.05, ty, 2.36), (.42, ty, 2.36), tb, g)
    for a, b in (((1.735, 1.0), (2.72, .06)), ((1.735, 2.38), (2.72, .06)), ((.40, 1.69), (.06, 1.42)), ((3.07, 1.69), (.06, 1.42))): caja('marco_t', (a[0], ty - .02, a[1]), (b[0], .07, b[1]), ma, .01, g)
    blanco = liso('contorno', (.70, .69, .62), .7); yk = ty - .010
    def cuelga_(f, x, z, esc, dibujo): silueta('cont', [(x + a * esc * 1.10, z + b * esc * 1.05) for a, b in dibujo], g, blanco, yk); return f
    # el cuchillo grande, con su contorno pintado
    c = cuchillo('chef', padre=g); c.scale = [.42] * 3; c.location = (1.80, ty - .08, 1.55); c.rotation_euler = (0, math.radians(180), 0); O['filo_garaje'] = c
    P = [(.04, .56), (-.10, .56), (-.12, .02), (-.23, .0), (-.23, -.28), (-.18, -.62), (-.06, -.90), (.03, -.93), (.04, 0)]; silueta('contorno_k', [(1.80 + x, 1.55 + z * 1.0) for x, z in P], g, blanco, yk)
    def mango(x, z, h, r, m, giro=0): o = torno('mango', [(1e-3, 0), (r * .8, 0), (r, .04), (r * .8, h * .5), (r, h * .9), (r * .7, h), (1e-3, h)], m, 20, g); o.location = (x, ty - .07, z); o.rotation_euler = (0, math.radians(giro), 0); return o
    mango(.78, 1.18, .62, .045, ma); caja('martillo', (.78, ty - .08, 1.86), (.36, .13, .14), ac, .03, g); silueta('contorno_m', [(.70, 1.14), (.86, 1.14), (.86, 1.75), (1.0, 1.75), (1.0, 1.97), (.56, 1.97), (.56, 1.75), (.70, 1.75)], g, blanco, yk)
    for i, h in enumerate((.42, .34, .28)): x = 1.18 + i * .15; mango(x, 1.80, .26, .045, (rj, ne, liso('amarillo_t', (.55, .33, .03), .3))[i]); caja('punta', (x, ty - .07, 1.80 - h / 2), (.03, .03, h), ac, .008, g)
    S_ = lamina('sierra', [(0, 0), (.95, .10), (.95, .16), (0, .34)] , .014, acero('acero_hoja'), .002, g); S_.location = (2.08, ty - .06, 1.95); caja('sierra_m', (2.02, ty - .07, 2.12), (.22, .07, .34), ma, .05, g); silueta('contorno_s', [(1.86, 1.90), (3.02, 2.0), (3.02, 2.16), (1.86, 2.34)], g, blanco, yk)
    for x, h in ((2.40, .52), (2.62, .44), (2.82, .36)): caja('llave', (x, ty - .06, 1.60), (.055, .035, h), ac, .012, g); torno('llave_b', [(.035, -.02), (.075, -.02), (.075, .02), (.035, .02), (.035, -.02)], ac, 24, g).matrix_basis = Matrix.Translation((x, ty - .06, 1.60 + h / 2 + .05)) @ Euler((math.radians(90), 0, 0)).to_matrix().to_4x4()
    caja('banco', (1.55, y1 - .42, .74), (2.35, .74, .09), ma, .015, g)
    for x in (.45, 2.65): caja('pata', (x, y1 - .42, .35), (.12, .60, .70), ma, .015, g)
    caja('caja_h', (2.25, y1 - .45, .92), (.62, .34, .26), rj, .03, g); caja('asa', (2.25, y1 - .45, 1.10), (.36, .05, .05), ne, .015, g); caja('morsa', (.95, y1 - .62, .87), (.26, .30, .16), liso('azul_taller', (.05, .12, .22), .35), .03, g)
    # cochecito de madera
    k = vacio('coche', (2.52, -1.08, 0), g); k.rotation_euler[2] = math.radians(152); O['coche'] = k; am = liso('coche_am', (.50, .25, .03), .28, Coat_Weight=.6); caja('chasis', (0, 0, .24), (1.10, .52, .22), am, .08, k, seg=4); caja('cabina', (-.08, 0, .44), (.56, .46, .24), am, .10, k, seg=4); caja('luna', (-.08, 0, .45), (.60, .36, .15), liso('luna_c', (.02, .025, .03), .1), .05, k)
    for x in (-.32, .34):
        for y in (-.27, .27): o = torno('rueda', [(1e-3, -.05), (.12, -.05), (.14, -.03), (.14, .03), (.12, .05), (1e-3, .05)], ne, 32, k); o.location = (x, y, .14); o.rotation_euler = (math.radians(90), 0, 0)
    for i in range(3): torno('neumatico', [(.14, 0), (.26, 0), (.29, .05), (.29, .13), (.26, .18), (.14, .18), (.14, 0)], ne, 40, g, c=(.42, -.95 + .02 * i, .01 + .185 * i))
    ca = liso('carton', (.27, .17, .085), .85, grano=.1, esc=20, var=.08); caja('carton', (3.02, 1.15, .28), (.55, .62, .54), ca, .01, g, (0, 0, 8)); caja('carton', (2.98, 1.18, .72), (.42, .46, .34), ca, .01, g, (0, 0, -14))
    # puerta del garaje, en la pared derecha: cinco paneles que suben enrollándose
    O['puerta'] = []; pu = liso('puerta_g', (.50, .49, .45), .4, grano=.05, esc=12, var=.05)
    for i in range(5): o = caja('panel', (WX, -.10, .15 + .30 * i), (.07, 1.76, .285), pu, .02, g); O['puerta'].append(o); caja('moldura', (-.04, 0, 0), (.03, 1.5, .15), pu, .02, o)


def abre_puerta(O, k):
    """k 0–1: los paneles suben por la pared y giran hacia el techo."""
    s = k * 1.62
    for i, o in enumerate(O['puerta']):
        z = .15 + .30 * i + s; e = max(0., z - 1.66); a = min(1., e / .35) * math.pi / 2; o.location = (WX - .02 - max(0, e - .10), -.10, min(z, 1.66 + .20 * math.sin(min(a, math.pi / 2)))); o.rotation_euler = (0, -a, 0)


def muebles(g, R):
    ma = madera('mueble', (.17, .085, .040), (.33, .19, .095), (1.4, 12, 12), 1.9, .4); bl = liso('loza', (.72, .71, .68), .12, Coat_Weight=.6); t1 = tela('tela_sofa', (.09, .20, .19), 60., .9, .6); t2 = tela('tela_cama', (.42, .16, .14), 60., .9, .6); t3 = tela('tela_clara', (.52, .50, .46), 60., .9, .5)
    z = H1; caja('sofa', (-2.0, .95, z + .28), (1.7, .72, .40), t1, .12, g, seg=4); caja('sofa', (-2.0, 1.30, z + .62), (1.7, .26, .62), t1, .12, g, seg=4)
    for x in (-2.92, -1.08): caja('brazo', (x, .95, z + .42), (.24, .74, .50), t1, .10, g, seg=4)
    torno('lampara', [(.20, 0), (.18, .03), (.02, .05), (.02, 1.25), (.0, 1.25)], ma, 24, g, c=(-.55, 1.1, z)); torno('tulipa', [(.30, 0), (.18, .36)], t3, 32, g, c=(-.55, 1.1, z + 1.15)); caja('mesita', (-2.0, -.10, z + .26), (.95, .55, .06), ma, .02, g)
    caja('escritorio', (1.75, 1.10, z + .80), (1.7, .75, .07), ma, .02, g); caja('libreria', (3.0, 1.30, z + 1.0), (.55, .55, 1.95), ma, .02, g); r = np.random.default_rng(3)
    for x in (.98, 2.52): caja('pata', (x, 1.10, z + .38), (.08, .65, .78), ma, .02, g)
    for i in range(4):
        for j in range(5): caja('libro', (2.82 + j * .085, 1.02, z + .30 + i * .45), (.065, .10, .30 + .05 * r.random()), liso('lomo%d' % ((i + j) % 4), ((.30, .05, .04), (.05, .13, .22), (.30, .22, .08), (.07, .18, .09))[(i + j) % 4], .5), .008, g)
    caja('silla', (1.7, .38, z + .45), (.46, .44, .06), ma, .02, g); caja('silla', (1.7, .18, z + .78), (.46, .05, .62), ma, .02, g)
    z = 2 * H1; torno('banera', [(1e-3, .10), (.42, .10), (.50, .20), (.56, .55), (.60, .58), (.60, .52), (.50, .10), (.40, .02), (1e-3, .02)], bl, 48, g, c=(-2.3, .85, z)).scale = (1.5, .95, 1.1); torno('lavabo', [(.10, 0), (.07, .3), (.10, .62), (.30, .72), (.32, .80), (.26, .80), (1e-3, .70)], bl, 40, g, c=(-.65, 1.15, z)); caja('espejo', (-.65, 1.58, z + 1.55), (.62, .04, .80), acero('acero_pulido', rug=.10, aniso=.2), .02, g)
    caja('cama', (1.55, .75, z + .30), (2.0, 1.15, .30), ma, .04, g); caja('colcha', (1.70, .75, z + .50), (1.66, 1.18, .22), t2, .09, g, seg=4); caja('almohadita', (.80, .75, z + .60), (.38, .80, .20), t3, .09, g, seg=4); caja('cabecero', (.50, .75, z + .62), (.10, 1.2, 1.1), ma, .05, g); caja('arcon', (2.95, 1.10, z + .30), (.55, .85, .58), ma, .03, g)
    z = 3 * H1; ca = liso('carton', (.27, .17, .085), .85, grano=.1, esc=20, var=.08)
    for x, w in ((-1.9, .7), (-1.0, .5), (.7, .6), (1.7, .5)): caja('trastos', (x, .7, z + w * .4), (w, w, w * .8), ca, .01, g, (0, 0, x * 20))
