"""Lo que lleva dentro: cremallera de la espalda que se abre sola, relleno, casete que sale volando, placa con micrófono, altavoz y antena;
y la nube de algodón con luz (internet) con el neón 18+."""
from cuarto import *; from casita import papel, pintado, guarda
AN = .47                                                      # media anchura de la abertura


def espalda(z):
    """y de la espalda (x = 0) a la altura z."""
    z = np.atleast_1d(np.asarray(z, float)); a, b = np.zeros(len(z)), np.full(len(z), 2.)
    for _ in range(26): m = (a + b) / 2; d = F_cuerpo(np.c_[0 * z, m, z]) < 0; a = np.where(d, m, a); b = np.where(d, b, m)
    return a


def apertura(z, k):
    """Media anchura abierta a la altura z cuando el carro ha bajado una fracción k."""
    s = np.clip((CZ[0] - z) / (CZ[0] - CZ[1]), 0, 1); q = np.clip(s / max(k, 1e-3), 0, 1); return AN * np.sin(np.pi * np.clip(q, 0, 1) ** .85) ** .75 * min(1, k * 1.3) * (s < k)


def abre(P, k):
    """Desplazamiento de los puntos P de la espalda al abrirse."""
    u = np.abs(P[:, 0]); w = apertura(P[:, 2], k) * (P[:, 1] > -.1); d = np.zeros_like(P); d[:, 0] = np.sign(P[:, 0]) * w * np.exp(-(u / .62) ** 1.5); d[:, 1] = .16 * w * np.exp(-(u / .26) ** 2); return d


@guarda
def algodon(nombre, luz=False):
    n = Nodos(nombre); c = n('ShaderNodeAttribute', attribute_name='col').outputs['Color']; m = n('ShaderNodeMixShader', {0: .45, 1: n('ShaderNodeBsdfDiffuse', {0: c}).outputs[0], 2: n('ShaderNodeBsdfTranslucent', {0: c}).outputs[0]})
    if luz: e = n('ShaderNodeEmission', {0: n('ShaderNodeAttribute', attribute_name='brillo').outputs['Color'], 1: 1.}); m = n('ShaderNodeAddShader', {0: m.outputs[0], 1: e.outputs[0]})
    r = n.fin(m); r.cycles.emission_sampling = 'NONE'; return r


def placa_im(s=5, w=448, h=640):
    r = np.random.default_rng(s); A = np.ones((h, w, 3)) * (.012, .050, .036); pista_ = np.array((.030, .115, .078)); oro = np.array((.62, .42, .16)); bl = np.array((.62, .64, .60))
    for _ in range(150):
        x, y = r.integers(20, w - 20), r.integers(20, h - 20); g = r.choice([2, 2, 3, 5])
        for _ in range(r.integers(2, 5)):
            l = int(r.integers(24, 130)); d = r.integers(0, 4); x2, y2 = x + (l if d == 0 else -l if d == 1 else 0), y + (l if d == 2 else -l if d == 3 else 0); x2, y2 = np.clip(x2, 12, w - 12), np.clip(y2, 12, h - 12)
            A[min(y, y2):max(y, y2) + g, min(x, x2):max(x, x2) + g] = pista_; x, y = x2, y2
        yy, xx = np.ogrid[:h, :w]; q = (xx - x) ** 2 + (yy - y) ** 2; A[q < 36] = oro; A[q < 9] = .01
    for x0, y0, x1, y1 in ((150, 210, 300, 350), (40, 420, 190, 560), (240, 60, 420, 150)):
        for a in (0, 1): A[y0 - 6:y1 + 6, (x0 - 6, x1 + 4)[a]:(x0 - 4, x1 + 6)[a]] = bl; A[(y0 - 6, y1 + 4)[a]:(y0 - 4, y1 + 6)[a], x0 - 6:x1 + 6] = bl
    return imagen('placa', A ** (1 / 2.2))


def casete(padre):
    g = vacio('casete', padre=padre); cu = liso('casete_c', (.040, .042, .048), .22, grano=.04, Coat_Weight=.5); bl = liso('casete_b', (.64, .60, .50), .5); caja('cuerpo_c', (0, 0, 0), (1.0, .13, .64), cu, .035, g, seg=3); caja('etiq', (0, -.068, .08), (.88, .012, .36), bl, .012, g); caja('banda', (0, -.076, .20), (.88, .008, .07), liso('casete_r', (.42, .06, .035), .5), .003, g)
    caja('vent', (0, -.077, .04), (.40, .012, .13), liso('casete_v', (.01, .01, .012), .06, Coat_Weight=1.), .01, g); caja('pie', (0, -.02, -.26), (.62, .17, .10), cu, .02, g)
    for i in range(3): caja('raya', (0, -.0765, .155 - .035 * i - .15 * (i > 0) * 0), (.80 if i else 0.001, .004, .005), cu, 0, g) if i else None
    R = []
    for x in (-.25, .25):
        q = vacio('rueda_c', (x, -.080, .04), g); R.append(q); torno('buje', [(.045, 0), (.075, 0), (.078, .012), (.048, .012), (.045, 0)], bl, 32, q).rotation_euler[0] = math.radians(90)
        for a in range(6): caja('diente', (.040 * math.cos(a * 1.047), -.004, .040 * math.sin(a * 1.047)), (.022, .010, .010), bl, 0, q, (0, -a * 60, 0))
    for x in (-.45, .45):
        for z in (-.27, .27): torno('tornillo', [(1e-3, .008), (.018, .006), (.02, 0)], acero('acero_pulido', rug=.10, aniso=.2), 16, g).matrix_basis = Matrix.Translation((x, -.066, z)) @ Euler((math.radians(90), 0, 0)).to_matrix().to_4x4()
    # cinta que se desenrolla detrás
    t = np.linspace(0, 1, 160); C = np.c_[.18 * np.sin(t * 17) * t + .1 * t, .1 + 2.6 * t + .10 * np.cos(t * 13) * t, -.30 - .55 * t + .22 * np.cos(t * 15) * t]; T = np.gradient(C, axis=0); B = np.cross(T, [0, 0, 1.]); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9; W = np.cos(t * 9)[:, None] * B + np.sin(t * 9)[:, None] * [0, 0, 1]
    V = np.concatenate([C - W * .035, C + W * .035]); objeto('cinta_c', V, [(i, i + 1, 161 + i, 160 + i) for i in range(159)], liso('cinta_m', (.055, .024, .012), .14, Coat_Weight=.8), True, g); return g, R


def dentro(O):
    """Cremallera, relleno y electrónica (en coordenadas del panda: la espalda es +y)."""
    ra = O['raiz']; ac = acero('acero_pulido', rug=.10, aniso=.2); z = np.linspace(*CZ, 47); O['dientes'] = []; ci = tela('cinta_cremallera', (.030, .032, .040), 90., .8, .3)
    for s in (-1, 1):
        for i, a in enumerate(z): o = caja('diente', (0, 0, 0), (.044, .034, .017), ac, .006, ra); O['dientes'].append((o, s, a + (.0 if s > 0 else -.014)))
        o = objeto('cinta%+d' % s, np.zeros((94, 3)), [(i, i + 1, i + 48, i + 47) for i in range(46)], ci, True, ra); so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = .012; O['cinta%+d' % s] = o
    c = vacio('carro', padre=ra); O['carro'] = c; caja('carro_c', (0, .035, 0), (.115, .055, .13), ac, .02, c, seg=3); caja('puente', (0, .078, .0), (.035, .035, .09), ac, .012, c); p = vacio('tirador', (0, .10, .03), c); O['tirador'] = p
    lamina('lengueta', [(-.035, 0), (.035, 0), (.048, -.24), (.03, -.30), (-.03, -.30), (-.048, -.24)], .018, ac, .006, p); torno('aro_t', [(.026, -.008), (.042, -.008), (.042, .008), (.026, .008), (.026, -.008)], ac, 24, p).rotation_euler[0] = math.radians(90)
    # hueco con relleno de fibra
    ce = np.array([0, .50, -1.53]); r = np.array([.66, .60, .86]); V, T = ico(5); q = V[:, 1] < .62; F = T[q[T].all(1)]; W = V * r * (1 + .10 * ruido(V, 2.2, 3)[:, None]) + ce; malla('hueco', W, F[:, ::-1], liso('fibra_f', (.40, .38, .35), .95), True); D.objects['hueco'].parent = ra; rng = np.random.default_rng(4)
    H, P, _ = peinar(W, F[:, ::-1], 60000, lambda P, N: np.where(np.linalg.norm(P[:, [0, 2]] - ce[[0, 2]], axis=1) < .34, .07, .24), lambda P, N: rng.normal(0, 1, P.shape), rng=rng, tumba=.72, rizo=.50, mechon=.11, junta=.75, cae=0.); curvas('fibra', H, np.array([.78, .76, .72]) * rng.uniform(.8, 1.1, (len(P), 1)), np.full(len(P), .0028), algodon('algodon')).parent = ra
    # placa
    g = vacio('placa', (0, .36, -1.53), ra); O['placa'] = g; g.rotation_euler[2] = math.radians(180); m = pintado('placa_m', placa_im(), (1, 1), .32, .5); w, h = .78, 1.10; caja('placa_c', (0, .012, 0), (w, .035, h), liso('fr4', (.03, .06, .035), .5), .006, g); cuadro_ = objeto('placa_s', [(-w / 2, -.0065, -h / 2), (w / 2, -.0065, -h / 2), (w / 2, -.0065, h / 2), (-w / 2, -.0065, h / 2)], [(0, 1, 2, 3)], m, False, g, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    ne = liso('chip', (.010, .010, .011), .35, grano=.08, esc=80); rng = np.random.default_rng(6); es = liso('estano', (.55, .55, .56), .25, 1.); caja('chip', (.0, -.030, .06), (.26, .045, .24), ne, .008, g); caja('blindaje', (.02, -.028, .40), (.30, .04, .17), ac, .012, g)
    for k in range(11):
        for s in (-1, 1): caja('pata_c', (s * .145, -.018, -.045 + .021 * k), (.035, .010, .009), es, 0, g)
    for _ in range(70):
        x, zz = rng.uniform(-.35, .35), rng.uniform(-.50, .50)
        if abs(x) < .20 and -.11 < zz < .23 or zz > .30 and x > -.16 or np.hypot(x + .17, zz + .32) < .20 or np.hypot(x - .20, zz + .26) < .15: continue
        a = rng.random() < .5; d = (.045, .02, .024) if a else (.024, .02, .045); caja('smd', (x, -.016, zz), d, liso('smd%d' % rng.integers(3), ((.30, .19, .10), (.02, .02, .022), (.42, .40, .36))[rng.integers(3)], .4), .004, g)
    torno('micro', [(1e-3, .095), (.030, .095), (.030, .100), (.088, .100), (.100, .092), (.104, .075), (.104, 0)], acero('micro_a', (.70, .69, .66), .16), 64, g, 40, (.20, -.006, -.26)).rotation_euler[0] = math.radians(90); torno('fieltro', [(1e-3, .001), (.078, .001), (.082, 0)], liso('fieltro', (.012, .012, .013), .95, grano=.5, esc=120), 48, g, c=(.20, -.107, -.26)).rotation_euler[0] = math.radians(90)
    torno('altavoz', [(1e-3, .040), (.05, .038), (.06, .022), (.135, .050), (.150, .062), (.165, .055), (.178, .060), (.180, 0)], liso('cono_a', (.018, .018, .020), .55, grano=.15, esc=70), 64, g, 60, (-.17, -.006, -.32)).rotation_euler[0] = math.radians(90)
    an = [(-.33, .46), (-.33, .40), (-.29, .40), (-.29, .46), (-.25, .46), (-.25, .40), (-.21, .40), (-.21, .46), (-.17, .46), (-.17, .36)]; O['antena'] = emite('antena', (1., .55, .18), .4); tubo('antena', [(x, -.012, z_) for x, z_ in an], .0075, O['antena'], g)
    for i, (c_, x) in enumerate((((.45, .02, .015), -.30), ((.02, .02, .022), -.26), ((.50, .36, .03), .32))): t = np.linspace(0, 1, 30); tubo('hilo', np.c_[x + .10 * np.sin(t * 4 + i) * t, -.02 - .14 * np.sin(t * 3.1), -.46 - .42 * t], .016, liso('hilo%d' % i, c_, .35, Coat_Weight=.4), g)
    O['leds'] = [emite('led%d' % i, AMB, 0) for i in range(4)]; [caja('led', (-.02 + .05 * i, -.016, -.10), (.026, .014, .018), O['leds'][i], .003, g) for i in range(4)]
    O['via'] = emite('via', (1., .60, .22), 0); tubo('via', [(.20, -.0095, -.15), (.20, -.0095, -.06), (.17, -.0095, -.06)], .006, O['via'], g); tubo('via', [(-.15, -.0095, .06), (-.24, -.0095, .06), (-.24, -.0095, .32), (-.17, -.0095, .36)], .006, O['via'], g)
    O['ondas'] = []
    for i in range(5): m = emite('onda%d' % i, (1., .62, .26), 0, suma=True); o = torno('onda', [(.972, -.006), (1.0, 0), (.972, .006)], m, 72, g, 180); o.location = (.20, -.12, -.26); o.rotation_euler[0] = math.radians(90); O['ondas'].append((o, m))
    O['luz_dentro'] = area('luz_dentro', (0, 1.15, -.92), (0, .36, -1.55), .35, 0, (1., .72, .42), padre=ra); O['luz_dentro2'] = punto('luz_dentro2', (0, .62, -2.0), 0, (1., .50, .16), .12, ra); g2, R = casete(ra); O['casete'], O['bobinas'] = g2, R; g2.scale = [.62] * 3


def pon_cierre(O, k):
    """k 0–1: cuánto ha bajado el carro de la cremallera."""
    if O.get('k_') == k: return
    O['k_'] = k; V, F = O['cuerpo0']; pinta_vertices(D.objects['cuerpo'], V + abre(V, k)); H, P = O['H_cuerpo']; cu = O['pelo_cuerpo'].data; cu.position_data.foreach_set('vector', (H + abre(P, k)[:, None]).astype(np.float32).ravel()); cu.update_tag()
    z = np.linspace(*CZ, 47); w = apertura(z, k); y = espalda(z)
    for s in (-1, 1): A = np.c_[s * (w + .012), y + .16 * w + .010, z]; B = np.c_[s * (w + .075), y + .13 * w + .012, z]; pinta_vertices(O['cinta%+d' % s], np.r_[A, B])
    for o, s, a in O['dientes']: q = float(apertura(np.array([a]), k)[0]); yy = float(np.interp(-a, -z, y)); o.location = (s * (q + .014 * (q > .004)), yy + .16 * q + .018, a); o.rotation_euler = (0, 0, s * min(.7, q * 1.6))
    a = CZ[0] - k * (CZ[0] - CZ[1]); O['carro'].location = (0, float(np.interp(-a, -z, y)) + .012, a)


def nube(c):
    """Lámpara de algodón: la nube. Se ilumina por dentro con pon_nube."""
    g = vacio('nube', c); r = np.random.default_rng(12); B = [((0, 0, 0), 1.35)] + [((x, y, z), a) for x, y, z, a in ((-1.5, 0, -.15, 1.0), (1.45, .1, -.1, 1.05), (-.75, -.35, .72, .98), (.75, -.25, .80, 1.0), (2.35, .0, -.35, .66), (-2.40, .1, -.38, .62), (-.6, -.9, -.2, .85), (.7, -.9, -.15, .85), (0, -.5, .95, .8), (-1.5, -.5, .35, .7), (1.6, -.45, .45, .72))]
    def F(p):
        d = np.full(len(p), 9.)
        for q, a in B: d = smin(d, (np.linalg.norm((p - np.array(q)) * [1, 1, 1.05], axis=1) - a), .12)
        return d + .07 * ruido(p, 2.4, 6) + .03 * ruido(p, 6, 7)
    V, T = radial(F, (0, 0, 0), 4., 6); rng = np.random.default_rng(3); H, P, N = peinar(V, T, 130000, lambda P, N: np.full(len(P), .30), lambda P, N: rng.normal(0, 1, P.shape), rng=rng, tumba=.66, rizo=.55, mechon=.16, junta=.8, cae=0.); m = algodon('algodon_nube', True)
    o = malla('nube_m', V, T, m); o.parent = g; a = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.tile([.75, .76, .80, 1.], (len(V), 1)).astype(np.float32).ravel()); o.data.attributes.new('brillo', 'FLOAT_COLOR', 'POINT'); f = curvas('nube_f', H, np.array([.78, .79, .83]) * rng.uniform(.85, 1.05, (len(P), 1)), np.full(len(P), .0075), m); f.parent = g; f.data.attributes.new('brillo', 'FLOAT_COLOR', 'CURVE')
    for x in (-1.2, 1.2): tubo('sedal', [(x, 0, .8), (x * .9, 0, 9)], .010, liso('sedal', (.4, .4, .42), .3), g)
    # red de luces (la IA): puntos y conexiones sobre la nube, y el neón 18+
    I = np.where((V[:, 1] < -.35))[0]; K = [I[rng.integers(len(I))]]; dd = np.linalg.norm(V[I] - V[K[0]], axis=1)
    while len(K) < 34: j = I[np.argmax(dd)]; K.append(j); dd = np.minimum(dd, np.linalg.norm(V[I] - V[j], axis=1))
    Q = V[K] * 1.03 + np.array([0, -.12, 0]); red = []
    for i in range(len(Q)):
        for j in np.argsort(np.linalg.norm(Q - Q[i], axis=1))[1:4]:
            if i < j or True: red.append((i, int(j)))
    red = sorted({tuple(sorted(e)) for e in red}); G = dict(g=g, V=V, P=P, malla=o, pelo=f, red=[], nudos=[])
    for i, p in enumerate(Q): m_ = emite('nudo%d' % i, (.70, .86, 1.), 0, suma=True); b = bombillas('nudo_%d' % i, [p], .055, [(1, 1, 1)], 0, g)[0]; b.data.materials[0] = m_; G['nudos'].append((m_, float(np.linalg.norm(p - Q[0]))))
    for i, j in red: m_ = emite('hebra%d_%d' % (i, j), (.45, .70, 1.), 0, suma=True); q = (Q[i] + Q[j]) / 2 + np.array([0, -.10, 0]); tubo('hebra', curva([Q[i], q, Q[j]], 9), .013, m_, g); G['red'].append((m_, float(np.linalg.norm(q - Q[0]))))
    s = vacio('neon', (0, -2.02, -.28), g); G['neon'] = emite('neon18', (1., .055, .030), 0, suma=True); vi = cristal('neon_tubo', 1.45, fuerza=.8); t = np.linspace(0, 2 * np.pi, 40); L = [[(-1.18, 0, .42), (-.92, 0, .68), (-.92, 0, -.68)], [(-.22 + .30 * math.sin(a), 0, .33 + .31 * math.cos(a)) for a in t], [(-.22 + .37 * math.sin(a), 0, -.33 + .36 * math.cos(a)) for a in t], [(.52, 0, 0), (1.18, 0, 0)], [(.85, 0, .33), (.85, 0, -.33)]]
    for P_ in L: tubo('neon', P_, .045, G['neon'], s, 6); tubo('neon_v', P_, .072, vi, s, 6)
    for x in (-.92, .85): tubo('sujecion', [(x, .05, .4), (x, 1.2, .5)], .014, acero('acero_pulido', rug=.10, aniso=.2), s)
    G['luz_neon'] = area('luz_neon', (0, -2.25, -.25), (0, 0, 0), 1.9, 0, (1., .10, .05), 1.0, g); return G


def pon_nube(G, chispas, nudos=0., hebras=0., neon=0., base=(0, 0, 0)):
    """chispas = [(x, y, z, fuerza, radio, color)], en coordenadas de la nube."""
    for P, o in ((G['V'], G['malla']), (G['P'], G['pelo'])):
        E = np.zeros((len(P), 3)) + np.array(base)
        for x, y, z, f, r, c in chispas: E += f * np.exp(-((P - np.array([x, y, z])) ** 2).sum(1) / r ** 2)[:, None] * np.array(c)
        o.data.attributes['brillo'].data.foreach_set('color', np.c_[E, np.ones(len(E))].astype(np.float32).ravel()); o.data.update_tag()
    for L, k in ((G['nudos'], nudos), (G['red'], hebras)):
        for m, d in L: fuerza(m, 9 * np.clip(k * 5.4 - d, 0, 1) * (1 if L is G['nudos'] else .45))
    fuerza(G['neon'], 8 * neon); G['luz_neon'].data.energy = 42 * neon


# ---------- hoja de normas: dibujos de tinta que se trazan solos y sello de prohibido ----------
HW, HH = 1.92, 1.62; PX = 288
def _campo(P, X, Y):
    d = np.full(X.shape, 9.); T = np.zeros(X.shape); P = np.asarray(P, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    for i, (a, b) in enumerate(zip(P[:-1], P[1:])):
        q = b - a; t = np.clip(((X - a[0]) * q[0] + (Y - a[1]) * q[1]) / max(q @ q, 1e-9), 0, 1); e = np.hypot(X - a[0] - q[0] * t, Y - a[1] - q[1] * t); m = e < d; d[m] = e[m]; T[m] = (l[i] + t * (l[i + 1] - l[i]))[m]
    return d, T, l[-1]


def dibujos():
    """Cada dibujo: trazos (cuchillo, cerilla, pastillas, bolsa) alrededor de (0, 0), en unidades de la hoja."""
    a = np.linspace(0, 2 * np.pi, 26); arco = lambda x, y, r, s=1.: np.c_[x + r * np.cos(a), y + r * s * np.sin(a)]
    k = [curva([(-.30, .02), (-.12, .13), (.12, .15), (.30, .10)], 18), [(.30, .10), (.30, .035), (-.30, .02)][::-1], [(.30, .115), (.34, .115), (.34, .02), (.30, .02)]]
    k = [np.c_[curva([(-.31, -.045), (-.17, .075), (.02, .10), (.07, .10)], 20)], [(-.31, -.045), (.07, -.045), (.07, .10)], [(.07, .075), (.29, .075), (.31, .04), (.31, -.01), (.29, -.045), (.07, -.045)], arco(.14, .015, .012), arco(.23, .015, .012)]
    c = [[(-.05, -.27), (-.05, .02)], [(.015, -.27), (.015, .02)], [(-.05, -.27), (.015, -.27)], arco(-.018, .055, .052, 1.2), curva([(-.018, .13), (-.115, .15), (-.06, .29), (-.01, .345), (.03, .26), (.085, .17), (-.018, .13)], 30), curva([(-.02, .15), (-.045, .20), (-.01, .25), (.025, .19), (-.02, .15)], 14)]
    f = [[(-.15, .10), (-.15, -.26), (.10, -.26), (.10, .10)], curva([(-.15, .10), (-.12, .145), (.07, .145), (.10, .10)], 12), [(-.165, .15), (-.165, .235), (.115, .235), (.115, .15), (-.165, .15)], [(-.15, .02), (.10, .02)], [(-.15, -.17), (.10, -.17)], arco(.21, -.215, .052), [(.175, -.25), (.245, -.18)], arco(.255, -.09, .040)]
    b = [curva([(-.18, .12), (-.21, -.10), (-.19, -.26), (0, -.275), (.19, -.26), (.21, -.10), (.18, .12)], 34), curva([(-.18, .12), (0, .075), (.18, .12)], 14), curva([(-.13, .105), (-.135, .28), (-.045, .29), (-.045, .09)], 16), curva([(.045, .09), (.045, .29), (.135, .28), (.13, .105)], 16), curva([(-.10, -.02), (-.06, -.12), (-.10, -.20)], 10), curva([(.09, .0), (.06, -.10), (.10, -.19)], 10)]
    return k, c, f, b


CEN = [(-.45, .37), (.45, .37), (-.45, -.37), (.45, -.37)]
def prepara_hoja():
    """Mapas por dibujo: tinta (0–1) y momento del trazo (0–1); y la señal roja."""
    X, Y = np.meshgrid((np.arange(int(HW * PX)) + .5) / PX - HW / 2, HH / 2 - (np.arange(int(HH * PX)) + .5) / PX); R = []; N1 = ruido(np.stack([X, Y, 0 * X], -1).reshape(-1, 3), 26, 4).reshape(X.shape); N2 = ruido(np.stack([X, Y, 0 * X], -1).reshape(-1, 3), 90, 5).reshape(X.shape)
    for (cx, cy), T_ in zip(CEN, dibujos()):
        A = np.zeros(X.shape); M = np.ones(X.shape) * 9; L = 0; q = []
        for P in T_: d, t, l = _campo(P, X - cx, Y - cy); q.append((d, t + L, l)); L += l
        for d, t, l in q: a = np.clip((.0125 * (1 + .30 * N1) - d) * PX * .8 + .5, 0, 1); m = a > A; M = np.where(a > .02, np.minimum(M, t / L), M); A = np.maximum(A, a)
        R.append((A * (.86 + .10 * N2), M))
    S_ = []
    for cx, cy in CEN: x, y = X - cx, Y - cy; r = np.hypot(x, y); d = np.minimum(np.abs(r - .335) - .036, np.maximum(np.abs((x + y) / 2 ** .5) - .032, r - .33)); S_.append(np.clip((-d + .006 * N1) * PX * .8 + .5, 0, 1) * np.clip(.92 + .35 * N2 - .5 * (N1 > .75), .35, 1))
    pa = .80 * (1 + .025 * N2 + .02 * N1); return dict(tinta=R, rojo=S_, papel=np.stack([pa, pa * .975, pa * .90], -1))


def pinta_hoja(G, trazo, sellos):
    """trazo = [0–1]*4 (cuánto se ha dibujado), sellos = [0/1]*4 → imagen «hoja»."""
    c = (tuple(np.round(trazo, 3)), tuple(sellos))
    if G.get('c') == c: return
    G['c'] = c; A = G['papel'].copy()
    for (a, m), k in zip(G['tinta'], trazo): A *= 1 - (a * np.clip((k * 1.06 - m) / .03, 0, 1))[..., None] * np.array([.93, .92, .88])
    for r, k in zip(G['rojo'], sellos): A = A * (1 - (r * k)[..., None] * (1 - np.array([.62, .035, .025])))
    imagen('hoja', np.clip(A, 0, 1) ** (1 / 2.2))


def hoja(padre=None, nombre='hoja_n', n=26):
    """Hoja de papel (se dobla con dobla_hoja)."""
    G = prepara_hoja(); pinta_hoja(G, [0] * 4, [0] * 4); u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); V = np.c_[(u.ravel() - .5) * HW, 0 * u.ravel(), (v.ravel() - .5) * HH]
    m = Nodos('papel_hoja'); c = m('ShaderNodeTexImage', image=D.images['hoja']).outputs[0]; b = m('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .75, 'Normal': m.bulto(m.ruido(60., 4.), .10, .004)}); mt = m.fin(m('ShaderNodeMixShader', {0: .30, 1: b.outputs[0], 2: m('ShaderNodeBsdfTranslucent', {0: c}).outputs[0]}))
    o = objeto(nombre, V, [(i * n + j, i * n + j + 1, i * n + n + j + 1, i * n + n + j) for i in range(n - 1) for j in range(n - 1)], mt, True, padre, uv=np.c_[u.ravel(), v.ravel()]); G['o'], G['V'] = o, V; return G


def dobla_hoja(G, comba=0., onda=0., t=0., golpe=None):
    V = G['V'].copy(); x, z = V[:, 0] / HW * 2, V[:, 2] / HH * 2; y = comba * (1 - x * x) + onda * np.sin(x * 2.2 + t * 5) * (1.1 + z) * .5 + .012 * np.sin(x * 5 + z * 3)
    if golpe: cx, cz, f = golpe; y = y + f * np.exp(-((V[:, 0] - cx) ** 2 + (V[:, 2] - cz) ** 2) / .16)
    V[:, 1] = y; pinta_vertices(G['o'], V)


def sello(padre=None):
    """Tampón de madera con la goma roja; la goma mira a +y."""
    g = vacio('sello', padre=padre); ma = madera('sello_m', (.17, .070, .028), (.36, .17, .070), (12, 12, 1.5), 1.8, .28, .6); r = math.radians(-90)
    torno('mango_s', [(1e-3, 1.02), (.10, 1.00), (.155, .92), (.165, .82), (.12, .70), (.075, .58), (.075, .46), (.12, .36), (.30, .30), (.36, .25), (.36, .10)], ma, 64, g, 50).rotation_euler[0] = math.radians(90); torno('goma', [(.36, .10), (.375, .09), (.375, .02), (.36, 0), (1e-3, 0)], liso('goma_roja', (.34, .025, .018), .6, grano=.1), 64, g, 40).rotation_euler[0] = math.radians(90); return g
