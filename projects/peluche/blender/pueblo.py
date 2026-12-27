"""Estantería de la tienda, pueblo nevado con ojos en las ventanas, regalo que se abre solo, silla y despertador."""
from mesa import *


def clona(raiz, padre=None, c=(0, 0, 0), giro=0.):
    """Copia ligera de un objeto con todo lo que cuelga de él (comparte mallas y pelo)."""
    M = {}
    for o in [raiz] + list(raiz.children_recursive):
        n = o.copy(); D.collections[0].objects.link(n) if D.collections and o.name in D.collections[0].objects else bpy.context.scene.collection.objects.link(n); M[o] = n
    for o, n in M.items():
        if o.parent in M: n.parent = M[o.parent]; n.matrix_parent_inverse = o.matrix_parent_inverse
    n = M[raiz]; n.parent = padre; n.location = c; n.rotation_euler[2] = giro; return n, M


# ---------- caja de tienda y estantería ----------
CW, CD, CH = 3.02, 2.75, 4.42
def caja_tienda(padre):
    """Caja de cartón con ventana de plástico (sin letras ni marca)."""
    g = vacio('caja_t', padre=padre); y, x = np.mgrid[0:256, 0:256] / 256.; k = (np.hypot((x * 6) % 1 - .5, (y * 6) % 1 - .5) < .16)[..., None]; im = imagen('carton_t', (np.array([.025, .135, .150]) * (1 - k) + np.array([.62, .40, .10]) * k) ** (1 / 2.2)); m = pintado('carton_t', im, (1.4, 2), .35, .5); li = liso('carton_n', (.55, .33, .06), .35, Coat_Weight=.5); z0 = BASE - .06; zc = z0 + CH / 2
    for c, s in (((0, CD / 2, zc), (CW, .05, CH)), ((-CW / 2, 0, zc), (.05, CD, CH)), ((CW / 2, 0, zc), (.05, CD, CH)), ((0, 0, z0), (CW, CD, .05)), ((0, 0, z0 + CH), (CW, CD, .05))): cubo_uv('lado_t', c, s, m, g)
    for c, s in (((0, -CD / 2 - .006, z0 + .30), (CW, .05, .60)), ((0, -CD / 2 - .006, z0 + CH - .24), (CW, .05, .48)), ((-CW / 2 + .14, -CD / 2, zc), (.28, .05, CH)), ((CW / 2 - .14, -CD / 2, zc), (.28, .05, CH))): cubo_uv('frente_t', c, s, m, g)
    for c, s in (((0, -CD / 2 - .03, z0 + .60), (CW - .5, .03, .05)), ((0, -CD / 2 - .03, z0 + CH - .48), (CW - .5, .03, .05))): caja('filo_t', c, s, li, .008, g)
    pl = cristal('plastico', 1.12, fuerza=.55); objeto('plastico', [(-CW / 2 + .28, -CD / 2 + .01, z0 + .6), (CW / 2 - .28, -CD / 2 + .01, z0 + .6), (CW / 2 - .28, -CD / 2 + .01, z0 + CH - .48), (-CW / 2 + .28, -CD / 2 + .01, z0 + CH - .48)], [(0, 1, 2, 3)], pl, False, g).visible_shadow = False
    objeto('estrella_t', [(r * math.cos(a), -CD / 2 - .035, z0 + .30 + r * math.sin(a)) for i in range(10) for a, r in ((math.pi / 2 + i * math.pi / 5, .20 if i % 2 == 0 else .09),)], [tuple(range(10))], li, False, g); return g


def cubo_uv(nombre, c, s, m, g):
    o = caja(nombre, c, s, m, .012, g); me = o.data; uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='uv'); co = np.array([v.co for v in me.vertices]); q = np.array([l.vertex_index for l in me.loops]); n = np.repeat(np.abs(np.array([p.normal for p in me.polygons])).argmax(1), [len(p.loop_indices) for p in me.polygons]); w = np.array(c) + co[q]
    a = np.where(n == 0, w[:, 1], w[:, 0]); b = np.where(n == 2, w[:, 1], w[:, 2]); uv.data.foreach_set('uv', np.c_[a / 3.2, b / 4.4].astype(np.float32).ravel()); return o


# ---------- pueblo ----------
@guarda
def por_objeto(nombre, f=1., suma=False):
    """Luz cuyo color lo pone cada objeto (o.color)."""
    n = Nodos(nombre); e = n('ShaderNodeEmission', {0: n('ShaderNodeObjectInfo').outputs['Color'], 1: f}); m = n.fin(n('ShaderNodeAddShader', {0: e.outputs[0], 1: n('ShaderNodeBsdfTransparent').outputs[0]}) if suma else e); m.cycles.emission_sampling = 'NONE'; return m


def nieve_m(): n = Nodos('nieve') if 'nieve' not in D.materials else None; return D.materials['nieve'] if n is None else n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': (.70, .76, .86), 'Roughness': .55, 'Subsurface Weight': .0, 'Normal': n.bulto(n('ShaderNodeMath', {0: n.ruido(3., 4.), 1: n.ruido(40., 2.)}, operation='ADD').outputs[0], .35, .05), 'Specular IOR Level': .35}))


def montoncito(nombre, c, s, padre, sem=0, n=16):
    """Nieve acumulada: caja redondeada y con bultos."""
    V, F = ico(4); W = np.sign(V) * np.abs(V) ** .38; W = W / np.abs(W).max(0) * np.array(s) / 2; W = W + V * .05 * ruido(W * 1.0 + sem, 1.6, sem)[:, None]; o = malla(nombre, W + np.array(c), F, nieve_m(), True); o.parent = padre; return o


def casa(k, padre=None):
    """Casa de cuento: fachada a −Y, ventanas con luz propia. Devuelve (raíz, nombres de ventanas y ojos)."""
    r = np.random.default_rng(60 + k); g = vacio('casa%d' % k, padre=padre); W, Dp, pisos = ((6.6, 5, 2), (5.6, 5, 3), (7.4, 5, 2), (6.0, 5, 3), (6.8, 5, 2))[k % 5]; h = 2.55; H = h * pisos; col = ((.34, .12, .10), (.36, .24, .08), (.10, .18, .24), (.30, .27, .22), (.12, .20, .13))[k % 5]; pa = liso('fachada%d' % k, col, .75, grano=.25, esc=3, var=.12); bl = liso('casa_blanca', (.62, .59, .53), .45, grano=.05, esc=10, var=.05); te = liso('teja_n', (.05, .055, .07), .6, grano=.2, esc=4)
    caja('cuerpo_c', (0, Dp / 2, H / 2), (W, Dp, H), pa, .05, g); ap = W * .42; objeto('hastial', [(-W / 2, 0, H), (W / 2, 0, H), (0, 0, H + ap), (-W / 2, Dp, H), (W / 2, Dp, H), (0, Dp, H + ap)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], pa, False, g)
    for s in (-1, 1):
        an = math.atan2(ap, W / 2); L = math.hypot(W / 2 + .45, ap * (W / 2 + .45) / (W / 2)); cx, cz = s * (W / 2 + .45) / 2, H + ap - L / 2 * math.sin(an) + .05; caja('tejado', (cx, Dp / 2 - .1, cz), (L, Dp + .9, .16), te, .03, g, (0, math.degrees(s * an), 0)); o = montoncito('nieve_t', (0, 0, 0), (L * 1.0, Dp + .95, .42), g, k + s); o.location = (cx + s * .1, Dp / 2 - .1, cz + .22); o.rotation_euler[1] = s * an
    caja('chimenea_c', (W * .27, Dp * .6, H + ap * .75), (.7, .7, 1.9), pa, .04, g); montoncito('nieve_c', (W * .27, Dp * .6, H + ap * .75 + 1.05), (.9, .9, .35), g, k)
    luz = por_objeto('luz_ventana', 1.); ojo = por_objeto('ojo_ventana', 1., True); osc = liso('oscuro_v', (.006, .007, .010), .10, Coat_Weight=.6); V = []; t = np.linspace(0, 2 * np.pi, 40, endpoint=False); xs = (-W * .27, W * .27)
    pos = [(x, h * i + 1.42) for i in range(pisos) for x in xs]; pos = [p for i, p in enumerate(pos) if not (i == (k % 2))]; pos.append((0, H + ap * .34))
    for x, z in pos:
        w_, h_ = (1.35, 1.45) if z < H else (1.05, 1.15); caja('hueco_v', (x, .02, z), (w_, .06, h_), osc, .0, g); a = objeto('luzv', [(x - w_ / 2, -.015, z - h_ / 2), (x + w_ / 2, -.015, z - h_ / 2), (x + w_ / 2, -.015, z + h_ / 2), (x - w_ / 2, -.015, z + h_ / 2)], [(0, 1, 2, 3)], luz, False, g)
        e = w_ / 1.35; q = [(x + .50 * e * math.sin(u), z - .24 * e + .46 * e * math.cos(u)) for u in t]; S_ = objeto('silv', [(X, -.028, max(Z, z - h_ / 2)) for X, Z in q] + [(x + s * .38 * e + .16 * e * math.sin(u), -.026, z + .14 * e + .16 * e * math.cos(u)) for s in (-1, 1) for u in t], [tuple(range(40))[::-1], tuple(range(40, 80))[::-1], tuple(range(80, 120))[::-1]], osc, False, g)
        P, F = [], []
        for s in (-1, 1):
            b = len(P); P += [(x + s * .20 * e + R * math.sin(u), -.036, z - .14 * e + R * math.cos(u)) for R in (.150 * e, .092 * e) for u in t]; F += [(b + i, b + (i + 1) % 40, b + 40 + (i + 1) % 40, b + 40 + i) for i in range(40)]
        E = objeto('ojov', P, F, ojo, False, g); V.append((a.name, S_.name, E.name))
        for u in (-w_ / 2 - .05, w_ / 2 + .05): caja('marco_v', (x + u, -.06, z), (.12, .16, h_ + .2), bl, .015, g)
        for u in (-h_ / 2 - .05, h_ / 2 + .05): caja('marco_v', (x, -.06, z + u), (w_ + .3, .18, .12), bl, .015, g)
        caja('cruz_v', (x, -.05, z), (.05, .05, h_), bl, .005, g); caja('cruz_v', (x, -.05, z + h_ * .18), (w_, .05, .05), bl, .005, g); montoncito('nieve_v', (x, -.14, z - h_ / 2 + .06), (w_ + .3, .28, .15), g, k)
    x = xs[k % 2]; caja('puerta', (x, -.02, 1.02), (1.15, .14, 2.02), liso('puerta%d' % (k % 3), ((.16, .03, .025), (.03, .09, .10), (.12, .06, .03))[k % 3], .35, Coat_Weight=.5), .03, g); caja('dintel_p', (x, -.08, 2.10), (1.45, .28, .14), bl, .02, g); montoncito('nieve_p', (x, -.12, 2.24), (1.5, .36, .2), g, k); torno('corona', [(.24 + .07 * math.cos(a), .07 * math.sin(a)) for a in np.linspace(0, 6.283, 12)], liso('abeto', (.010, .032, .018), .8), 32, g, 180, (x, -.13, 1.45)).rotation_euler[0] = math.radians(90)
    return g, V


def abeto(k):
    r = np.random.default_rng(80 + k); g = vacio('abeto%d' % k); h = 6.5 + k * 1.2; P = [(1e-3, h)]
    for i in range(5): u = 1 - (i + 1) / 5.; P += [(.28 + (1 - u) * 1.75, .5 + u * h * .86), (.18 + (1 - u) * .95, .5 + u * h * .86 + .10)]
    n = 2600; a = r.uniform(0, 6.283, n); u = np.sqrt(r.random(n)); z = 1 - u; R = 2.05 * u * (.70 + .30 * np.abs(np.sin(z * 17))); P = np.c_[R * np.cos(a), R * np.sin(a), .55 + z * (h - .7)]; q = np.c_[np.cos(a), np.sin(a), -.45 + 0 * a]; q /= np.linalg.norm(q, axis=1, keepdims=True); l = r.uniform(.45, .85, n)[:, None, None]; s_ = S[None, :, None]
    H = P[:, None] + (s_ - .7) * l * q[:, None] + np.array([0, 0, -.22]) * s_ ** 2 * l; curvas('abeto_h', H, np.array([.014, .050, .030]) * r.uniform(.5, 1.6, (n, 1)), np.full(n, .055), material_pelo('abeto_m', .2, .6)).parent = g; torno('tronco_c', [(.2, 0), (.2, h * .8)], madera('tronco'), 12, g)
    k_ = r.random(n) < .30; H2 = H[k_] + np.array([0, 0, .07]); curvas('abeto_n', H2, np.tile([.62, .70, .84], (len(H2), 1)), np.full(len(H2), .085), material_pelo('nieve_rama', .05, .8)).parent = g
    return g


def copos(n=1500, caja_=((-26, 26), (-32, 40), (-2, 34)), r=.055, sem=3):
    g = np.random.default_rng(sem); V, F = ico(1); P = np.stack([g.uniform(a, b, n) for a, b in caja_], 1); R = r * g.uniform(.5, 1.4, n); o = objeto('copos', (V[None] * R[:, None, None] + P[:, None]).reshape(-1, 3), (F[None] + len(V) * np.arange(n)[:, None, None]).reshape(-1, 3), emite('copo', (.62, .74, 1.), .55), True); return dict(o=o, V=V, P=P, R=R, f=g.uniform(0, 6.28, (n, 2)), v=g.uniform(1.2, 2.4, n), c=np.array(caja_, float))


def nieva(C, t):
    c = C['c']; P = C['P'].copy(); P[:, 2] = c[2, 0] + (P[:, 2] - C['v'] * t - c[2, 0]) % (c[2, 1] - c[2, 0]); P[:, 0] += .35 * np.sin(t * 1.1 + C['f'][:, 0]); P[:, 1] += .3 * np.sin(t * .9 + C['f'][:, 1]); pinta_vertices(C['o'], (C['V'][None] * C['R'][:, None, None] + P[:, None]).reshape(-1, 3))


# ---------- regalo ----------
def regalo(c, s, im, cinta, lazo=True, padre=None, tapa=True):
    g = vacio('regalo', c, padre); w, d, h = s; pa = pintado('papel_%s' % im.name, im, (1.3, 1.1), .28, .7); ci = liso('cinta_%d' % hash(cinta), cinta, .26, Sheen_Weight=.4, Coat_Weight=.3); e = .03
    for q, z in (((0, -d / 2, h / 2), (w, e, h)), ((0, d / 2, h / 2), (w, e, h)), ((-w / 2, 0, h / 2), (e, d, h)), ((w / 2, 0, h / 2), (e, d, h)), ((0, 0, e / 2), (w, d, e))): cubo_uv('regalo_l', q, z, pa, g)
    for q, z in (((0, -d / 2 - .022, h / 2), (.36, .02, h)), ((0, d / 2 + .022, h / 2), (.36, .02, h)), ((-w / 2 - .022, 0, h / 2), (.02, .36, h)), ((w / 2 + .022, 0, h / 2), (.02, .36, h))): caja('cinta_l', q, z, ci, .004, g)
    t = vacio('tapa', (0, d / 2, h), g); W, Q = w + .16, d + .16; H = .48; cubo_uv('tapa_a', (0, -d / 2, H / 2 - .06), (W, Q, .04), pa, t); D.objects[t.children[-1].name].location.z += .20
    for q, z in (((0, -d / 2 - Q / 2, .0), (W, e, H)), ((0, -d / 2 + Q / 2, .0), (W, e, H)), ((-W / 2, -d / 2, .0), (e, Q, H)), ((W / 2, -d / 2, .0), (e, Q, H))): cubo_uv('tapa_l', q, z, pa, t)
    for q, z in (((0, -d / 2, H / 2 + .015), (.36, Q + .06, .02)), ((0, -d / 2, H / 2 + .017), (W + .06, .36, .02)), ((0, -d / 2 - Q / 2 - .022, 0), (.36, .02, H + .04)), ((-W / 2 - .022, -d / 2, 0), (.02, .36, H + .04)), ((W / 2 + .022, -d / 2, 0), (.02, .36, H + .04))): caja('cinta_t', q, z, ci, .004, t)
    if lazo:
        for i in range(8):
            a = i * math.pi / 4 + .2; u = np.linspace(0, 1, 34); r_ = .62 if i % 2 else .50; X = r_ * np.sin(np.pi * u) ** .8; Z = .42 * np.sin(2 * np.pi * u) * .55 + .34 * np.sin(np.pi * u); C = np.stack([X * math.cos(a), X * math.sin(a), Z + .02], 1); n = np.array([-math.sin(a), math.cos(a), 0]) * .13; V = np.concatenate([C - n, C + n]); objeto('lazo', V + [0, -d / 2, H / 2 + .03], [(j, j + 1, 35 + j, 34 + j) for j in range(33)], ci, True, t)
    return g, t


def papel_regalo(k):
    y, x = np.mgrid[0:512, 0:512] / 512. * 6
    if k == 0: a = np.arctan2((y % 1) - .5, (x % 1) - .5); r = np.hypot((x % 1) - .5, (y % 1) - .5); m = (r < .13 + .13 * np.abs(np.cos(2.5 * a + math.pi / 2)) ** 1.5); f, g = (.34, .018, .022), (.80, .58, .24)
    elif k == 1: m = np.abs((x + y) % 1 - .5) < .20; f, g = (.60, .55, .45), (.36, .03, .03)
    elif k == 2: m = np.hypot((x % 1) - .5, (y % 1) - .5) < .20; f, g = (.02, .11, .07), (.70, .62, .42)
    elif k == 3: m = np.abs(((x + .35 * np.abs((y % 1) - .5)) % 1) - .5) < .13; f, g = (.035, .075, .19), (.62, .66, .74)
    else: m = (np.abs((x % 1) - .5) < .06) | (np.abs((y % 1) - .5) < .06); f, g = (.45, .30, .08), (.66, .60, .48)
    m = m[..., None]; return imagen('regalo_%d' % k, (np.array(f) * (1 - m) + np.array(g) * m) ** (1 / 2.2))


# ---------- silla y despertador ----------
def silla(c, giro):
    g = vacio('silla', c); g.rotation_euler[2] = math.radians(giro); ma = madera('silla_m', (.150, .070, .030), (.300, .160, .075), (12, 12, 1.4), 1.6, .32, .5); w = 4.0
    for x, y in ((-1.75, -1.7), (1.75, -1.7)): torno('pata_s', [(.13, 0), (.20, .3), (.17, 1.6), (.24, 2.1), (.19, 2.6), (.24, 4.3)], ma, 24, g, 60, (x, y, 0))
    for x in (-1.65, 1.65): tubo('pata_t', [(x * 1.08, 2.0, 0), (x, 1.75, 2.4), (x, 1.72, 4.4), (x * 1.02, 2.0, 7.2), (x * 1.05, 2.45, 9.8)], .20, ma, g)
    caja('asiento_s', (0, 0, 4.42), (w + .2, 3.95, .30), ma, .14, g, seg=5); caja('trav', (0, -1.7, 1.7), (3.3, .2, .24), ma, .06, g); caja('trav', (0, 1.8, 1.7), (3.2, .2, .24), ma, .06, g); [caja('trav', (x, 0, 2.2), (.2, 3.3, .24), ma, .06, g) for x in (-1.7, 1.7)]
    for z, y in ((9.45, 2.40), (6.1, 1.86)): caja('respaldo', (0, y, z), (3.6, .22, .85 if z > 8 else .35), ma, .10, g, seg=4)
    for x in np.linspace(-1.15, 1.15, 5): tubo('barrote_s', [(x, 1.86, 6.1), (x, 2.05, 7.6), (x, 2.38, 9.2)], .085, ma, g)
    return g


def despertador(c, giro=0., e=1., padre=None):
    """Despertador de dos campanas; esfera con rayas (sin números). manecillas = objetos O['min'] y O['hor']."""
    g = vacio('despertador', c, padre); g.rotation_euler[2] = math.radians(giro); g.scale = [e] * 3; ro = liso('esmalte_r', (.36, .030, .022), .16, Coat_Weight=.9); la = acero('laton', (.78, .56, .24), .16, aniso=.2); cr = liso('esfera', (.70, .67, .58), .5); ne = liso('mango_negro', (.012, .012, .013), .32, grano=.05); q = vacio('caja_d', (0, 0, 1.22), g); q.rotation_euler[0] = math.radians(90)
    torno('cuerpo_d', [(1e-3, -.42), (.80, -.42), (.98, -.30), (1.0, .0), (1.0, .28), (1.06, .33), (1.06, .42), (.96, .44), (.92, .38)], ro, 80, q, 40); torno('esfera_d', [(1e-3, .33), (.94, .33)], cr, 80, q); torno('aro_d', [(.92 + .035 * math.cos(a), .42 + .035 * math.sin(a)) for a in np.linspace(0, 6.283, 14)], la, 80, q, 180); torno('cristal_d', [(1e-3, .47), (.5, .46), (.92, .41)], cristal('vidrio_d', 1.2, fuerza=.5), 64, q, 180).visible_shadow = False
    for i in range(60): a = i * math.pi / 30; L = .16 if i % 15 == 0 else .11 if i % 5 == 0 else .04; caja('raya_d', ((.86 - L / 2) * math.sin(a), (.86 - L / 2) * math.cos(a), .336), (.035 if i % 5 == 0 else .010, L, .008), ne, 0, q, (0, 0, -math.degrees(a)))
    ho, mi = vacio('hor', (0, 0, .36), q), vacio('min', (0, 0, .385), q); objeto('hor_m', [(-.045, -.10, 0), (.045, -.10, 0), (.055, .30, 0), (0, .52, 0), (-.055, .30, 0)], [(0, 1, 2, 3, 4)], ne, False, ho); objeto('min_m', [(-.032, -.14, 0), (.032, -.14, 0), (.040, .52, 0), (0, .80, 0), (-.040, .52, 0)], [(0, 1, 2, 3, 4)], ne, False, mi); torno('eje_d', [(1e-3, .42), (.05, .415), (.06, .34)], la, 24, q)
    ca = []
    for s in (-1, 1): b = vacio('camp%+d' % s, (s * .52, 0, 2.18), g); b.rotation_euler[1] = math.radians(s * 27); torno('campana', [(max(1e-3, .43 * math.cos(q_)), .40 * math.sin(q_) + .02) for q_ in np.linspace(math.pi / 2, 0, 20)] + [(.445, .0), (.445, -.03), (.41, -.03), (.40, .01), (.30, .22), (.12, .34), (1e-3, .355)], la, 72, b, 60); torno('eje_c', [(.045, -.12), (.045, .44), (1e-3, .48)], la, 16, b); ca.append(b)
    m = vacio('martillo_d', (0, 0, 2.10), g); tubo('martillo_e', [(0, 0, 0), (0, 0, .42)], .028, la, m); torno('martillo_c', [(1e-3, .10), (.09, .07), (.09, -.07), (1e-3, -.10)], la, 24, m, c=(0, 0, .46)).rotation_euler[1] = math.radians(90); tubo('asa_d', [(-.52, 0, 2.62), (-.40, 0, 2.98), (0, 0, 3.12), (.40, 0, 2.98), (.52, 0, 2.62)], .045, la, g)
    for s in (-1, 1): tubo('pie_d', [(s * .55, 0, .48), (s * .82, 0, 0)], .07, la, g); torno('bolita_d', [(1e-3, .10), (.09, .05), (.10, 0), (.09, -.05), (1e-3, -.08)], la, 24, g, c=(s * .84, 0, .06))
    return dict(g=g, hor=ho, min=mi, camp=ca, mart=m)


def pon_hora(R, m): R['min'].rotation_euler[2] = -math.radians(m * 6); R['hor'].rotation_euler[2] = -math.radians(m * .5)
