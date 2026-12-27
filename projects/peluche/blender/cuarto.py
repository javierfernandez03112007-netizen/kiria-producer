"""El cuarto de noche: cama, niño dormido (solo el bulto y el pelo), ventana con luna, árbol al fondo y el globo del 3."""
from panda import *
DATOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../datos'); COL = -2.75; NX = 3.40; SUELO = -7.75; LUNA = (.52, .69, 1.); CALIDO = (1., .56, .20)


def carga(nombre, mat, npz=None, **k):
    z = np.load('%s/%s.npz' % (DATOS, npz or nombre)); return objeto(nombre, z['V'], [tuple(dict.fromkeys(map(int, f))) for f in z['F']], mat, True, **k)


def estampado(lado=1024, n=11, fondo=(.055, .105, .215), fig=(.72, .66, .50), s=2):
    """Lunas y estrellas para el edredón (dibujo propio)."""
    r = np.random.default_rng(s); y, x = np.mgrid[0:lado, 0:lado] / lado * n; A = np.zeros((lado, lado)); i, j = np.floor(x).astype(int), np.floor(y).astype(int); R = r.random((n, n, 5)); q = R[j, i]
    u, v = x - i - .5 - (q[..., 0] - .5) * .35, y - j - .5 - (q[..., 1] - .5) * .35; a = q[..., 2] * 6.28; U, W = u * np.cos(a) - v * np.sin(a), u * np.sin(a) + v * np.cos(a); t = .13 + .09 * q[..., 3]
    an = np.arctan2(W, U); ro = np.hypot(U, W); k = np.abs(((an / (2 * np.pi) * 5) % 1) - .5) * 2; est = ro < t * (.50 + .55 * k); luna = (ro < t * .95) & (np.hypot(U - t * .42, W - t * .2) > t * .80); A = np.where(q[..., 4] < .72, est, luna).astype(float)
    return np.array(fondo) ** (1 / 2.2) * (1 - A[..., None]) + np.array(fig) ** (1 / 2.2) * A[..., None]


def bombillas(nombre, P, r, col, f, padre=None, n=10):
    """Muchas luces pequeñas en una sola malla; col = lista de colores."""
    V0, F0 = ico(2); C = [np.array(c) for c in col]; g = [[] for _ in C]
    for i, p in enumerate(P): g[i % len(C)].append(p)
    return [objeto('%s%d' % (nombre, i), np.concatenate([V0 * r + p for p in q]), np.concatenate([F0 + len(V0) * j for j in range(len(q))]), emite('%s_luz%d' % (nombre, i), C[i], f), True, padre) for i, q in enumerate(g) if q]


def cuerda(P, col=(.02, .05, .03), r=.018, nombre='cable'): return tubo(nombre, P, r, liso('cable_verde', col, .5))


def cama(O):
    z = np.load(DATOS + '/edredon.npz'); V = z['V'].astype(float); n, m = int(z['n']), int(z['m']); F = [(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for i in range(n - 1) for j in range(m - 1)]
    u, v = np.meshgrid(np.arange(m) / (m - 1), np.arange(n) / (n - 1)); uv = np.c_[u.ravel() * 1.0, v.ravel() * 1.12]
    o = objeto('edredon', V, F, tela('edredon', (.05, .1, .2), 26., .88, .6, imagen('estampado', estampado()), .22), True, uv=uv); a = o.modifiers.new('g', 'SOLIDIFY'); a.thickness = .13; a.offset = -1; b = o.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = 1
    O['edredon'] = o; O['ed0'] = V; O['aire'] = np.exp(-((V[:, 0] - NX - .05) / 1.7) ** 2 - ((V[:, 1] + 1.7) / 2.1) ** 2) * (V[:, 2] > COL + .4)
    sab = tela('sabana', (.46, .47, .50), 40., .9, .4); caja('colchon', (1.6, -7, COL - 1), (12.6, 19.2, 2), sab, .3, seg=4); bl = liso('madera_blanca', (.50, .49, .47), .42, grano=.06, esc=8, var=.06)
    for y, h in ((2.75, -.95), (-16.9, -2.9)):
        for x in (-4.95, 8.15): caja('poste', (x, y, (h + SUELO) / 2 + .1), (.42, .42, h - SUELO + .5), bl, .08); torno('bola', [(1e-3, .30), (.17, .27), (.27, .12), (.27, -.06), (.15, -.20), (.1, -.25)], bl, 32, c=(x, y, h + .62))
        caja('larguero', (1.6, y, h), (13, .26, .50), bl, .07); caja('larguero2', (1.6, y, h - 1.9), (13, .20, .34), bl, .05)
        for x in np.arange(-4.1, 7.9, .86): caja('barrote', (x, y, h - .95), (.26, .12, 1.9), bl, .04)
    caja('lateral', (-4.95, -7, COL - 1.6), (.24, 19.5, 1.1), bl, .06); caja('lateral2', (8.15, -7, COL - 1.6), (.24, 19.5, 1.1), bl, .06)
    al = carga('almohada', tela('funda', (.60, .60, .62), 40., .9, .5)); al.location = (NX + .15, 1.15, COL + .48); al.scale = (1.02, 1.0, .58); al.rotation_euler[2] = .05
    c2 = carga('cojin', tela('funda_cojin', (.30, .085, .075), 34., .92, .7)); c2.location = (-.15, 1.42, -1.42); c2.rotation_euler = (math.radians(80), math.radians(4), math.radians(3)); c2.scale = (1.12, 1.0, .75)
    # pelo del niño: es lo único que se ve de él
    W, T = radial(lambda p: ell(p, (0, 0, 0), (.92, .96, .90)), (0, 0, 0), 1.6, 5); c = np.array([NX, .72, COL + 1.28]); cor = np.array([-.25, .35, .85]); rng = np.random.default_rng(8)
    malla('cabeza_nino', W * .97 + c, T, liso('cuero', (.035, .018, .011), .8)); H, P, _ = peinar(W + c, T, 26000, lambda P, N: np.full(len(P), .72), lambda P, N: (P - c) - cor * .95 + [0, 0, -.25], rng=rng, tumba=.86, rizo=.10, mechon=.17, junta=.55, cae=.02)
    curvas('pelo_nino', H, np.array([.052, .026, .015]) * rng.uniform(.6, 1.5, (len(P), 1)), np.full(len(P), .0055), material_pelo('pelo_nino_m', .55, .30))
    x = np.linspace(-4.8, 8.0, 120); y = 2.60 + .20 * np.sin(x * 3.1); zc = -.60 + .22 * np.sin(x * 3.1 + 1.5) + .10 * np.sin(x * 1.3); L = np.c_[x, y, zc]; cuerda(L); bombillas('guia', L[2::5] + [0, 0, -.09], .075, [CALIDO], 16)


def respira(O, t):
    O['edredon'].data.vertices.foreach_set('co', (O['ed0'] + O['aire'][:, None] * np.array([.02, 0, .115]) * (.5 - .5 * math.cos(2 * math.pi * t / 3.3))).astype(np.float32).ravel()); O['edredon'].data.update()


def ventana(c=(-3.6, 16, 3.2), w=7.2, h=9.0, nieve=True):
    """Ventana con luna: cristal azul que brilla, marco y cortinas."""
    x, y, z = c; n = Nodos('cielo_ventana'); uv = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); u, v = uv.outputs[0], uv.outputs[1]
    d = n('ShaderNodeVectorMath', {0: n('ShaderNodeTexCoord').outputs['UV'], 1: (.40, .70, 0)}, operation='DISTANCE').outputs[1]; b = n.mate('ADD', n.mate('MULTIPLY', n.mate('POWER', n.mate('SUBTRACT', 1., n.mate('MULTIPLY', d, 1.15), clamp=True), 2.2), 1.7), .32)
    b = n.mate('ADD', b, n.mate('MULTIPLY', n.mate('LESS_THAN', d, .070), 9.)); m = n.fin(n('ShaderNodeEmission', {0: (.30, .52, 1.), 1: b})); m.cycles.emission_sampling = 'NONE'
    objeto('cielo', [(x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2), (x + w / 2, y, z + h / 2), (x - w / 2, y, z + h / 2)], [(0, 1, 2, 3)], m, False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    bl = liso('madera_blanca', (.50, .49, .47), .42, grano=.06, esc=8, var=.06)
    for a in (-w / 2, 0, w / 2): caja('marco', (x + a, y - .25, z), (.34, .4, h + .3), bl, .04)
    for a in (-h / 2, 0, h / 2): caja('marco', (x, y - .25, z + a), (w + .3, .4, .34), bl, .04)
    caja('repisa', (x, y - .7, z - h / 2 - .2), (w + 1.2, 1.3, .22), bl, .04); vi = tela('visillo', (.34, .38, .50), 30., .9, .3, traslucido=.55)
    for s in (-1, 1):
        a, q = np.meshgrid(np.linspace(0, 1, 90), np.linspace(0, 1, 26)); X = x + s * (w / 2 + .9 - a * 2.4 * (1 - .32 * np.sin(np.pi * q) ** 2)); Y = y - .95 + .22 * np.sin(a * 40 + 3 * q) * (.6 + .4 * q); Z = z + h / 2 + .7 - q * (h + 2.6)
        objeto('cortina', np.stack([X, Y, Z], -1).reshape(-1, 3), [(i * 90 + j, i * 90 + j + 1, i * 90 + 91 + j, i * 90 + 90 + j) for i in range(25) for j in range(89)], vi)


def arbol(c=(7.2, 12.5, SUELO), h=15., r=4.6, luces=150, detalle=False, f=14):
    c = np.array(c, float); rng = np.random.default_rng(5); ve = liso('abeto', (.010, .032, .018), .8); a = np.arange(9000) * 2.39996; u = np.sqrt(rng.random(9000)); z = (1 - u); R = r * u * (.72 + .28 * np.abs(np.sin(z * 19)))
    P = np.c_[R * np.cos(a), R * np.sin(a), 1.4 + z * (h - 1.6)] + c; q = np.c_[np.cos(a), np.sin(a), -.35 + 0 * a]; q /= np.linalg.norm(q, axis=1, keepdims=True); l = rng.uniform(.5, 1.0, 9000)[:, None]; s = S[None, :, None]
    H = P[:, None] + (s - .6) * l[..., None] * 1.5 * q[:, None] + np.array([0, 0, -.25]) * (s ** 2) * l[..., None]; curvas('abeto', H, np.array([.012, .045, .024]) * rng.uniform(.5, 1.7, (9000, 1)), np.full(9000, .045), material_pelo('abeto_m', .2, .6))
    torno('tronco', [(.35, 0), (.30, h * .8)], madera('tronco'), 16, c=c); i = np.arange(luces); an = i * 2.39996 * 1.7; zz = (i + .5) / luces; rr = r * (1 - zz) * .98 + .1; L = np.c_[rr * np.cos(an), rr * np.sin(an), 1.6 + zz * (h - 1.9)] + c
    return bombillas('arbol', L, .085, [CALIDO, (1., .70, .36), CALIDO, (1., .22, .10), CALIDO, (.35, .75, 1.)], f), L


def globo3(padre=None, r=.50):
    """Globo de lámina con forma de 3."""
    P = [(-.92, 0, 1.18), (-.62, 0, 1.70), (0, 0, 1.92), (.68, 0, 1.68), (.90, 0, 1.08), (.62, 0, .50), (.12, 0, .16), (.16, 0, .10), (.74, 0, -.20), (1.04, 0, -.86), (.74, 0, -1.55), (0, 0, -1.86), (-.70, 0, -1.62), (-1.02, 0, -1.10)]
    A = np.array([(x, y, z, r * (.86 if i in (0, 13) else 1.)) for i, (x, y, z) in enumerate(P)]); V, F = barrido(A, 170, 40, .82); n = Nodos('lamina_oro'); tc = n('ShaderNodeTexCoord').outputs['Object']
    ar = n.ruido(3.2, 5., (1, 1, 1), .8); ar2 = n.ruido(9., 3., (1, .35, 1)); s = n('ShaderNodeBsdfPrincipled', {'Base Color': (1., .56, .17), 'Metallic': 1., 'Roughness': .13, 'Normal': n.bulto(n.mate('ADD', ar, n.mate('MULTIPLY', ar2, .5)), .30, .06)}); m = n.fin(s)
    g = vacio('globo', padre=padre); objeto('globo3', V, F, m, True, g); t = np.linspace(0, 1, 30); tubo('cinta', np.c_[.10 * np.sin(t * 9), .06 * np.sin(t * 7), -2.35 - t * 6.5], .016, liso('cinta', (.7, .1, .08), .35, Sheen_Weight=.5), g); return g


def cuarto(pelos=1., semilla=3):
    ambiente((.16, .26, .55), .05); O = crear(pelos, semilla); cama(O); ventana(); arbol()
    objeto('pared', [(-22, 16.6, SUELO), (24, 16.6, SUELO), (24, 16.6, 16), (-22, 16.6, 16)], [(0, 1, 2, 3)], liso('pared', (.050, .075, .125), .85)); objeto('suelo', [(-22, -40, SUELO), (24, -40, SUELO), (24, 16.6, SUELO), (-22, 16.6, SUELO)], [(0, 1, 2, 3)], madera('tarima', eje=(12, 1, 12), esc=.5))
    # pared derecha con la puerta entreabierta: por la rendija entra luz del pasillo
    X = 14.; pq = liso('pared', (.050, .075, .125), .85); bl = liso('madera_blanca', (.50, .49, .47), .42, grano=.06, esc=8, var=.06); y0, y1, zt = 3.4, 11.0, SUELO + 20.5
    for a, b, c0, c1 in ((-40, y0, SUELO, 16), (y1, 16.6, SUELO, 16), (y0, y1, zt, 16)): objeto('pared_d', [(X, a, c0), (X, b, c0), (X, b, c1), (X, a, c1)], [(0, 1, 2, 3)], pq)
    for y in (y0 - .3, y1 + .3): caja('jamba_p', (X - .1, y, (SUELO + zt) / 2), (.5, .7, zt - SUELO), bl, .06)
    caja('jamba_p', (X - .1, (y0 + y1) / 2, zt + .3), (.5, y1 - y0 + 1.3, .7), bl, .06); caja('zocalo', (X - .08, -18, SUELO + .55), (.2, 42, 1.1), bl, .04); g = vacio('puerta_p', (X, y1, SUELO)); g.rotation_euler[2] = math.radians(17); w = y1 - y0; caja('hoja_p', (0, -w / 2, 10.2), (.35, w, 20.4), bl, .05, g)
    for z, h in ((5.0, 7.2), (14.2, 8.6)): caja('plafon', (-.19, -w / 2, z), (.08, w - 2.2, h), bl, .12, g)
    torno('pomo_p', [(1e-3, .55), (.30, .50), (.36, .30), (.16, .10), (.20, 0)], acero('laton', (.78, .56, .24), .16, aniso=.2), 32, g, 40, (-.2, -w + .8, 9.6)).rotation_euler[1] = math.radians(-90)
    objeto('pasillo', [(X + 7, -6, SUELO), (X + 7, 18, SUELO), (X + 7, 18, 16), (X + 7, -6, 16)], [(0, 1, 2, 3)], emite('pasillo', (1., .50, .18), .55)); area('luz_pasillo', (X + 5, 4.6, 5), (8, 1.5, SUELO), 2.0, 900, (1., .52, .20), 9)
    O['luna'] = area('luna', (-6.4, 9.5, 6.4), (.2, 0, -.6), 3.6, 2300, LUNA, 4.4); O['relleno'] = area('relleno', (5.5, -9, 4.5), (1.0, 0, -1), 6, 130, (.45, .62, 1.)); O['guirnalda'] = area('calor', (4.5, 9, 1.), (2, 0, -1), 5, 260, CALIDO, 6)
    O['cam'] = camara(); return O
