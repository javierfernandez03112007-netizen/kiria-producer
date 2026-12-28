"""Escena «centro» (38,2–49,7 s): la IA se traga la memoria. Seis mil móviles (100 × 60, uno a uno) se abren en ola y sueltan su chip; las bandejas del armario caen una sobre otra como piezas de construcción y se cierran sobre ellos;
los móviles vacíos escriben 6,000 con sus pantallas; caen más armarios y sus luces cuentan 2026 · 2027 · 2028. Mundo: z arriba, la cámara está en −y. 1 unidad = 1 ancho de móvil."""
from escena_movil import *
from escena_cubos import niebla_en
DAT = np.load(os.path.join(TEX, 'centro.npz')); NC, NF = 100, 60; PX, PY = 1.32, 2.52; YC = 98.                       # columnas, filas, separación; sitio del armario
BW, BD, BH, NB, SB = 7.6, 12., 1.36, 18, 1.56                            # bandeja: ancho, fondo, alto, cuántas, separación
FONDO = (.0050, .0088, .0150)
def smv(x): x = np.clip(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10)


class Movil6000:
    """Cuerpos (quietos), tapas-pantalla y chips: tres mallas con todo; las tapas y los chips se mueven con numpy."""
    def __init__(s):
        r = np.random.default_rng(4); i, j = np.meshgrid(np.arange(NC), np.arange(NF)); s.n = NC * NF; s.X = ((i - (NC - 1) / 2) * PX).ravel(); s.Y = (((NF - 1) / 2 - j) * PY).ravel(); s.bit = DAT['seis_mil'].ravel() > .5                          # fila 0 = la más lejana
        P = np.array(rr(1.0, 2.1, .13, n=2)); k = len(P); s.k = k; uv = P / [1.0, 2.1] + .5
        def losa(z0, z1): V = np.r_[np.c_[P, np.full(k, z0)], np.c_[P, np.full(k, z1)]]; return V
        def malla(nombre, V0, mats, extra=None):
            m = len(V0); F = [tuple(range(k, 2 * k)), tuple(range(k - 1, -1, -1))] + [(a, (a + 1) % k, k + (a + 1) % k, k + a) for a in range(k)]; me = D.meshes.new(nombre); lt = np.array([len(f) for f in F]); lv = np.concatenate([np.array(f) for f in F]); N = s.n; me.vertices.add(m * N); me.loops.add(len(lv) * N); me.polygons.add(len(F) * N)
            me.loops.foreach_set('vertex_index', (lv[None] + m * np.arange(N)[:, None]).ravel().astype(np.int32)); me.polygons.foreach_set('loop_start', (np.cumsum(np.r_[0, lt[:-1]])[None] + lt.sum() * np.arange(N)[:, None]).ravel().astype(np.int32)); me.polygons.foreach_set('material_index', np.tile([0] + [1] * (len(F) - 1), N).astype(np.int32)); [me.materials.append(x) for x in mats]
            u = me.uv_layers.new(name='UV'); q = np.r_[uv, uv][lv]; u.data.foreach_set('uv', np.tile(q, (N, 1)).astype(np.float32).ravel()); C = np.c_[s.X, s.Y, np.zeros(N)]; me.vertices.foreach_set('co', (V0[None] + C[:, None]).astype(np.float32).ravel()); me.update(calc_edges=True); me.validate(); return une(D.objects.new(nombre, me))
        borde = niebla_en(liso('canto movil', (.015, .20, .23), .3, .6)); n = Nodos('dentro movil'); s.mc = niebla_en(n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex('dentro')).outputs[0], 'Roughness': .35, 'Coat Weight': .3}))); s.cu = malla('cuerpos', losa(0., .16), [s.mc, borde])
        n = Nodos('pantallas'); c = n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex('inicio')).outputs[0]; l = n('ShaderNodeAttribute', attribute_name='luz').outputs['Fac']; c = n('ShaderNodeHueSaturation', {'Saturation': 1.45, 'Color': c}).outputs[0]; e = n('ShaderNodeEmission', {0: c, 1: n.mate('MULTIPLY', l, 2.5)}); m = n.fin(n('ShaderNodeAddShader', {0: e.outputs[0], 1: n('ShaderNodeBsdfPrincipled', {'Base Color': (.006, .007, .010), 'Roughness': .13}).outputs[0]})); m.cycles.emission_sampling = 'NONE'
        s.V0 = losa(0., .07); s.ta = malla('tapas', s.V0 + [0, 0, .17], [niebla_en(m), borde]); s.ta['deforma'] = 1; s.at = s.ta.data.attributes.new('luz', 'FLOAT', 'POINT')
        g = niebla_en(liso('chip oro', (1., .60, .18), .24, 1., Emission_Color=(1., .36, .035, 1.), Emission_Strength=1.15)); b = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]) * [.23, .26, .045]; q = np.array([(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); s.B0 = b; s.ch = objeto('chips', np.tile(b, (s.n, 1)), (q[None] + 8 * np.arange(s.n)[:, None, None]).reshape(-1, 4), g, False); s.ch['deforma'] = 1
        # cuándo sale cada chip y cuándo llega: la ola nace delante y corre hacia el armario
        d = np.hypot(s.X * .75, s.Y + 62); d /= d.max(); s.t0 = 38.42 + .92 * d + r.uniform(-.05, .05, s.n); s.d = np.clip(39.55 + 1.38 * r.random(s.n) ** .9 - s.t0, 1.05, 2.3); s.rv = r.uniform(8.5, 15., s.n); s.w = r.uniform(3.0, 4.6, s.n); s.zv = r.uniform(3.5, 11., s.n); s.gx = r.uniform(-.44, .44, s.n) * BW; s.gy = r.uniform(-.42, .42, s.n) * BD; s.g = r.uniform(-1, 1, (s.n, 3)) * 9; s.al = r.uniform(.7, 1.3, s.n); s.on = r.uniform(0, .16, s.n); s.tw = r.uniform(0, 6.28, s.n)
    def pon(s, t, ultima):
        """ultima(t) = altura de la pila de bandejas."""
        b = np.exp(-((t - s.t0 - .10) / .14) ** 2); b = np.where(t < s.t0 + .10, smv((t - s.t0 + .16) / .26), np.maximum(b, 1 - smv((t - s.t0 - .20) / .34))); an = np.radians(58) * b; V = s.V0[None].repeat(s.n, 0); y = V[..., 1] - 1.05; z = V[..., 2]; c, q = np.cos(an)[:, None], np.sin(an)[:, None]; W_ = np.stack([V[..., 0] + s.X[:, None], y * c + z * q + 1.05 + s.Y[:, None], -y * q + z * c + .17], -1)
        s.ta.data.vertices.foreach_set('co', W_.astype(np.float32).ravel()); s.ta.data.update()
        l = 1 - smv((t - s.t0 - .02) / .22); i = smv((t - 43.62 - .30 * (s.X / 66 + 1) - s.on) / .12) * s.bit * (1 - smv((t - 45.75 - s.on * 3) / .55)); v = np.maximum(l, 1.25 * i * (.93 + .07 * np.sin(t * 6 + s.tw))); s.at.data.foreach_set('value', np.repeat(v, len(s.V0)).astype(np.float32))
        # río dorado: salta, corre a ras de los móviles, rodea el armario en espiral hacia arriba y se mete por encima de la última bandeja
        u = (t - s.t0 - .02) / s.d; k = np.clip(u, 0, 1); z1 = ultima(t) + .3; x0, y0 = s.X + .02, s.Y + .55; R0 = np.hypot(x0, y0 - YC); a0 = np.arctan2(y0 - YC, x0); q = smv(k / .66); fin = smv((k - .74) / .26); R = (R0 * (1 - q) + s.rv * q) * (1 - fin); A = a0 + s.w * smv((k - .30) / .74); x = R * np.cos(A) + s.gx * fin; y = YC + R * np.sin(A) + s.gy * fin
        z = .3 + s.al * 5.2 * smv(k / .16) * (1 - .45 * smv((k - .16) / .3)); z = z + (z1 + s.zv - z) * smv((k - .34) / .42); z = z + (z1 - z) * smv((k - .84) / .16)
        vis = (u > 0) & (u < 1); tam = np.where(vis, 1.25 * np.minimum(1, k / .03), 0); G = s.g * (t - s.t0)[:, None] * (1 - smv((k - .75) / .2))[:, None]; cx, sx, cy, sy = np.cos(G[:, 0]), np.sin(G[:, 0]), np.cos(G[:, 1]), np.sin(G[:, 1]); B_ = s.B0[None] * tam[:, None, None]; X, Y, Z = B_[..., 0], B_[..., 1], B_[..., 2]; Y, Z = Y * cx[:, None] - Z * sx[:, None], Y * sx[:, None] + Z * cx[:, None]; X, Z = X * cy[:, None] + Z * sy[:, None], -X * sy[:, None] + Z * cy[:, None]
        s.ch.data.vertices.foreach_set('co', np.stack([X + x[:, None], Y + y[:, None], Z + z[:, None]], -1).astype(np.float32).ravel()); s.ch.data.update(); s.ch.hide_render = not vis.any()


def bandeja(M, padre):
    """Una bandeja de servidor: caja negra, placa, bloques de cobre y la memoria en filas doradas."""
    g = vacio('bandeja', padre=padre); caja('caja b', (0, 0, BH / 2 - .1), (BW, BD, BH - .28), M['chasis'], .06, g); C = [(-BW / 2 + .1, 0, BH - .16, .14, BD, .26, 0), (BW / 2 - .1, 0, BH - .16, .14, BD, .26, 0), (0, BD / 2 - .1, BH - .16, BW, .14, .26, 0)]; L = [(x, y, BH - .20, 1.9, 2.3, .16, 1) for x in (-1.75, 1.75) for y in (-3.4, 1.5)]
    for x in np.arange(-3.3, 3.31, .47):
        for y in np.arange(-5.4, 5.3, .56):
            if not any(abs(x - a) < 1.18 and abs(y - b) < 1.42 for a, b, *_ in L): C.append((x, y, BH - .21, .36, .42, .08, 2))
    cajas('piezas b', C + L, [M['chasis'], M['cobre'], M['memo']], g); [tubo('tubo b', [(x, -5.7, BH - .10), (x, 5.4, BH - .10)], .10, M['cobre'], g, 2) for x in (-.35, .35)]; cajas('frente b', [(0, -BD / 2 - .05, BH / 2 - .1, BW + .3, .14, BH - .20, 0), (-BW / 2 + .12, -BD / 2 - .22, BH / 2 - .1, .16, .30, .86, 1), (BW / 2 - .12, -BD / 2 - .22, BH / 2 - .1, .16, .30, .86, 1)], [M['frente b'], M['acero2']], g); return g


def monta_centro():
    M = mats(); O = dict(cam=camara(), mundo=plato_oscuro(FONDO, FONDO), niebla=(1, 90), M=M); O['mv'] = Movil6000(); r = np.random.default_rng(9)
    M['chasis'] = liso('chasis', (.030, .034, .040), .34, .85); M['memo'] = liso('memoria oro', (1., .58, .16), .22, 1., Emission_Color=(1., .36, .035, 1.), Emission_Strength=.75); M['frente b'] = liso('frente b', (.018, .021, .026), .42, .7, grano=.05, esc=30.)
    # armario principal: esqueleto y bandejas
    O['arm'] = a = vacio('armario', (0, YC, 0)); H = NB * SB; O['H'] = H; caja('zocalo', (0, 0, .35), (BW + 1.3, BD + 1.2, .7), M['chasis'], .08, a); [caja('poste', (x * (BW / 2 + .42), y * (BD / 2 + .25), .7 + H / 2), (.34, .34, H + .5), M['acero2'], .05, a) for x in (-1, 1) for y in (-1, 1)]; g = bandeja(M, a); O['ban'] = [g]
    for k in range(1, NB):
        h = vacio('bandeja', padre=a); O['ban'].append(h)
        for o in g.children: q = D.objects.new(o.name, o.data); une(q, h); q.location = o.location
    for h in O['ban']: h.rotation_mode = 'QUATERNION'
    O['cierra'] = [(caja('lado i', (0, 0, 0), (.16, BD + 1.0, H + .7), M['chasis'], .05, a), Ve((-BW / 2 - .66, 0, .7 + H / 2 + .1)), Ve((-30, 0, 4)), 41.02), (caja('lado d', (0, 0, 0), (.16, BD + 1.0, H + .7), M['chasis'], .05, a), Ve((BW / 2 + .66, 0, .7 + H / 2 + .1)), Ve((30, 0, 4)), 41.14), (caja('techo', (0, 0, 0), (BW + 1.5, BD + 1.2, .5), M['chasis'], .08, a), Ve((0, 0, .7 + H + .55)), Ve((0, 0, 26)), 41.30)]
    # luces del frente: 15 armarios × 4 columnas, 18 filas
    PC = BW + 1.62; HT = H + 1.55; V, F, U, K = [], [], [], []
    for c in range(60):
        for f in range(36):
            m = c // 4; x = (m - 7) * PC + (c % 4 - 1.5) * 1.72; z = (f // 18) * HT + .7 + (f % 18) * SB + BH / 2 - .1; k = len(V); V += [(x - .72, 0, z - .46), (x + .72, 0, z - .46), (x + .72, 0, z + .46), (x - .72, 0, z + .46)]; F.append((k, k + 1, k + 2, k + 3)); U += [((c + .5) / 60, (f + .5) / 36)] * 4; K.append((m, f % 18, f // 18))
    n = Nodos('leds'); uv = n('ShaderNodeTexCoord').outputs['UV']; e = n('ShaderNodeEmission', {0: n('ShaderNodeAttribute', attribute_name='col').outputs['Color'], 1: 1.}); m = n.fin(n('ShaderNodeAddShader', {0: e.outputs[0], 1: n('ShaderNodeBsdfPrincipled', {'Base Color': (.01, .012, .016), 'Roughness': .2}).outputs[0]})); m.cycles.emission_sampling = 'NONE'
    O['led'] = o = objeto('leds', V, F, niebla_en(m), False); o.location = (0, YC - BD / 2 - .14, 0); O['lat'] = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); o['deforma'] = 1; O['lv'] = np.array(V, np.float32); O['lk'] = np.array(K); O['led_t'] = {k: np.array([DAT[f'led_{k}'][35 - f, c] for c in range(60) for f in range(36)]) for k in (2026, 2027, 2028)}; O['lr'] = r.uniform(0, 1, (4, 60 * 36)); O['lx'] = np.array([(c - 29.5) / 30 for c in range(60) for f in range(36)])
    # los demás armarios: caja con frente de bandejas (una malla compartida)
    C = [(0, 0, .35, BW + 1.3, BD + 1.2, .7, 0), (0, .3, .7 + H / 2 + .1, BW + 1.48, BD + .8, H + .9, 0)] + [(0, -BD / 2 - .05, .7 + f * SB + BH / 2 - .1, BW + .3, .14, BH - .2, 1) for f in range(18)]; base = cajas('armario b', C, [niebla_en(M['chasis'].copy()), niebla_en(M['frente b'].copy())]); base.data.name = 'armario b'; O['otros'] = []
    n = Nodos('puntos'); s = n('ShaderNodeTexCoord').outputs['Object']; c = n('ShaderNodeVectorMath', {0: s, 1: (1.4, 1., 1 / SB)}, operation='MULTIPLY').outputs[0]; w = n('ShaderNodeTexWhiteNoise', {0: n('ShaderNodeVectorMath', {0: n('ShaderNodeVectorMath', {0: c, 1: n('ShaderNodeObjectInfo').outputs['Location']}, operation='ADD').outputs[0]}, operation='FLOOR').outputs[0]}, noise_dimensions='3D').outputs[0]; v = n('ShaderNodeValue'); v.name = 'F'; pt = n.fin(n('ShaderNodeEmission', {0: (.30, .62, 1.), 1: n.mate('MULTIPLY', n.mate('POWER', w, 3.), v)})); pt.cycles.emission_sampling = 'NONE'; O['pt'] = pt; frente = objeto('puntos', [(-3.4, -BD / 2 - .15, 1.1), (3.4, -BD / 2 - .15, 1.1), (3.4, -BD / 2 - .15, H + .2), (-3.4, -BD / 2 - .15, H + .2)], [(0, 1, 2, 3)], niebla_en(pt), False)
    for fila in range(4):
        for c in range(-(7 + 2 * fila), 8 + 2 * fila):
            for piso in range(2 + fila):
                if fila == piso == c == 0: continue
                q = base if not O['otros'] else D.objects.new('armario b', base.data); une(q); P = Ve((c * PC, YC + fila * 36., piso * HT)); O['otros'].append((q, P, 45.92 + .030 * abs(c) + .13 * piso + .07 * fila + r.uniform(0, .04), (c + 7, piso) if fila == 0 else None))
                if fila: f_ = D.objects.new('puntos', frente.data); une(f_, q)
    D.objects.remove(frente)
    n = Nodos('suelo centro'); mz = n.fin(n('ShaderNodeMixShader', {0: .060, 1: n('ShaderNodeBsdfDiffuse', {0: (.0012, .0016, .0024)}).outputs[0], 2: n('ShaderNodeBsdfGlossy', {'Color': (.55, .74, 1.), 'Roughness': .09}).outputs[0]}))
    s = objeto('suelo', [(-900, -900, 0), (900, -900, 0), (900, 1400, 0), (-900, 1400, 0)], [(0, 1, 2, 3)], niebla_en(mz), False); s.location = (0, 0, -.01)
    O['c'] = c = vacio('chip heroe', (0, 0, 0)); c.rotation_mode = 'QUATERNION'; k = memoria(M, c); k.scale = (.6,) * 3; O['heroe'] = [k, *k.children_recursive]; O['mE'] = D.materials['epoxi mem'].node_tree.nodes['E']
    def sol(nm, d, e, col, ang): l = D.lights.new(nm, 'SUN'); l.energy = e; l.color = col; l.angle = math.radians(ang); o = une(D.objects.new(nm, l)); mira(o, Ve(d) * 100, (0, 0, 0)); return o
    O['s1'] = sol('contra', (-.7, 1.2, .8), 0, (.46, .70, 1.), 8); O['s2'] = sol('lado', (1.2, -1., 1.1), 0, (1., .86, .70), 12); O['l1'] = area('sobre', (-16, YC - 26, 52), (0, YC, 14), 20, 0, (.62, .80, 1.)); O['l2'] = area('oro', (15, YC - 22, 34), (0, YC, 12), 12, 0, (1., .72, .36)); [setattr(O[k_], 'visible_glossy', False) for k_ in ('s1', 's2', 'l1', 'l2')]; O['ms'] = [m for m in D.materials if m.node_tree and 'D' in m.node_tree.nodes]; O['mundo_n'] = {n_.name: n_ for n_ in O['mundo'].node_tree.nodes}; return O


PASO = .098; TB = [39.20 + PASO * k for k in range(NB)]                               # cuándo encaja cada bandeja
def pila(t):
    """Altura de la última bandeja encajada."""
    k = max(0., min(NB, (t - TB[0]) / PASO + 1)); return .7 + SB * k


# (t, acimut, altura, distancia, punto, campo, diafragma, rodar)
CAMC2 = [(38.62, 0, 30, 34., (0, -28, 9), 44, 2., 0), (39.05, -7, 33, 66., (0, 34, 5), 42, 3., -1), (39.6, -12, 32, 74., (0, YC - 8, 10), 40, 3., 0), (40.2, -20, 29, 60., (0, YC - 2, 16), 40, 2.6, 0), (41.0, -14, 18, 51., (0, YC, 17), 40, 2.4, 0), (41.7, 6, 9, 52., (0, YC, 15.5), 40, 2.4, 0), (42.45, 12, 11, 60., (0, YC - 6, 15), 40, 3., 0), (43.65, 3, 42, 226., (0, 12, 0), 40, 9., 0), (45.1, -3, 43, 218., (0, 12, 0), 40, 9., 0), (45.75, -3, 37, 222., (0, 22, 6), 40, 9., 0), (46.75, 2, 17, 216., (0, 74, 26), 40, 9., 0), (47.9, 5, 12, 206., (0, YC - 6, 30), 40, 9., 0), (49.2, -2, 11, 194., (0, YC - 6, 30), 40, 9., 0), (49.75, -3, 11, 188., (0, YC - 6, 30), 40, 9., 0)]
P0 = Ve((0, -58, 40))
def pon_centro(O, t):
    M = O['M']; O['mv'].pon(t, pila); luz = sm(t, 38.28, 38.78); fin = 1 - sm(t, 49.12, 49.64); lejos = sm(t, 42.3, 43.6)
    for m in O['ms']: m.node_tree.nodes['D'].outputs[0].default_value = mez(mez(150., 230., sm(t, 38.6, 39.3)), 560., lejos)
    # el chip del principio sigue subiendo, gira y se une a los demás
    e = t - 38.2; c = O['c']; s = cae(t, 38.34, 39.0); c.location = P0 + Ve((0, 34 * s, 5.2 * e - 9 * e * e * (e > 0) - 26 * s)); c.rotation_quaternion = giro(90 - 7 * 0 - 74 * sm(t, 38.29, 38.72), 0, 160 * s); [setattr(o, 'hide_render', t > 38.98) for o in O['heroe']]; O['mE'].inputs[1].default_value = mez(6.68, 4.2, sm(t, 38.3, 38.9))
    # bandejas: caen y encajan
    for k, h in enumerate(O['ban']):
        z1 = .7 + k * SB + .1; q = cae(t, TB[k] - .34, TB[k]); g = golpe(t, TB[k], -.05, 9, .05); h.location = (0, 0, z1 + 30 * (1 - q) + g); h.rotation_quaternion = giro(0, 0, (-1) ** k * 30 * (1 - q)); si = t > TB[k] - .34; [setattr(o, 'hide_render', not si) for o in h.children if o.hide_render == si]
    for o, p, d, t1 in O['cierra']: q = cae(t, t1 - .30, t1); o.location = p + d * (1 - q); o.hide_render = t < t1 - .30
    CZ = {(7, 0): 0.}; LT = {(7, 0): 45.9}
    for o, p, t1, cl in O['otros']:
        q = cae(t, t1 - .42, t1); dz = 170 * (1 - q) + golpe(t, t1, .5, 7, .07); o.location = p + Ve((0, 0, dz)); CZ[cl] = dz if t > t1 - .42 else 600.; LT[cl] = t1; si = t > t1 - .42; [setattr(x, 'hide_render', not si) for x in (o, *o.children) if x.hide_render == si]
    # luces del frente
    K = O['lk']; r = O['lr']; m0 = (K[:, 0] == 7) & (K[:, 2] == 0); tb = np.array(TB)[K[:, 1]]; cz = np.where(m0, np.where(t > tb, 0., 600.), np.array([CZ[(m, q)] for m, _, q in K])); W_ = O['lv'].copy(); W_[:, 2] += np.repeat(cz, 4); O['led'].data.vertices.foreach_set('co', W_.ravel()); O['led'].data.update(); col = np.zeros((len(K), 4)); col[:, 3] = 1; oro = np.array([1., .40, .055]); azul = np.array([.40, .74, 1.])
    en = smv((t - 41.50 - .052 * K[:, 1]) / .05) * m0; pul = 1 + 1.6 * np.exp(-np.maximum(0, t - 41.55 - .052 * K[:, 1]) / .10); col[:, :3] += (oro[None] * (2.3 * en * pul)[:, None]) * (1 - sm(t, 46.0, 46.5))
    lt = np.array([LT[(m, q)] for m, _, q in K]); vivo = smv((t - lt - .06) / .1)
    def anio(a, t0, t1): return O['led_t'][a] * smv((t - t0 - .13 * r[0]) / .05) * (1 - smv((t - t1 - .10 * r[1]) / .05))
    y = anio(2026, 46.72, 47.22) + anio(2027, 47.30, 48.02) + anio(2028, 48.10, 60); par = .07 + .10 * (np.sin(t * (3 + 9 * r[2]) + 40 * r[3]) > .55); f = vivo * np.maximum(par * sm(t, 46.0, 46.4), 2.7 * y * (1 + .9 * math.exp(-max(0, t - 48.30) / .16) * (t > 48.30)))
    ap = 1 - smv((t - 49.10 - .34 * (1 - np.abs(O['lx'])) - .06 * r[0]) / .08); col[:, :3] += azul[None] * (f * ap)[:, None]; O['lat'].data.foreach_set('color', np.repeat(col, 4, 0).astype(np.float32).ravel()); O['pt'].node_tree.nodes['F'].outputs[0].default_value = .62 * sm(t, 46.1, 46.6) * fin
    next(x for x in M['memo'].node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = .75 * (1 - .96 * sm(t, 45.7, 46.2))
    # luces
    noche = sm(t, 45.6, 46.4); O['s1'].data.energy = 1.9 * luz * mez(1, .75, lejos) * mez(1, .40, noche) * fin; O['s2'].data.energy = .75 * luz * mez(1, .6, lejos) * mez(1, .30, noche) * fin; O['l1'].data.energy = 52000 * sm(t, 38.8, 39.4) * mez(1, .5, noche) * fin; O['l2'].data.energy = 26000 * sm(t, 38.8, 39.4) * mez(1, .4, noche) * fin; O['mundo_n']['L'].inputs[1].default_value = .85 * luz * mez(1, .45, noche) * fin + .01
    k0 = .85 * .38; w = sm(t, 38.29, 38.72); C = O['mundo_n']['C']; a, b = [np.array(x) * k0 for x in ((.040, .075, .105), (.0035, .005, .009))]; f0 = np.array(FONDO) * (.12 + .88 * fin); C.inputs[6].default_value = (*mez(a, f0, w), 1); C.inputs[7].default_value = (*mez(b, f0, w), 1)
    for m in O['ms']:
        q = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0].links[0].from_node.inputs[2].links[0].from_node; q.inputs[0].default_value = (*f0, 1)
    # cámara
    v = np.array(pista(max(t, 38.62), [(x[0], (*x[1:4], *x[4], *x[5:])) for x in CAMC2])); az, el, d, a, campo, fst, ro = v[0], v[1], v[2], Ve(v[3:6]), v[6], v[7], v[8]
    if t < 39.1:                                                          # empieza pegada al chip, por debajo, y se eleva por encima del campo
        u = sm(t, 38.29, 39.1); d = math.exp(mez(math.log(2.4), math.log(d), sm(t, 38.29, 39.05))); el = mez(-30, el, sm(t, 38.28, 38.88)); az = mez(0, az, u); a = c.location.lerp(a, sm(t, 38.52, 39.1)); campo = mez(34, campo, u); fst = mez(.40, fst, sm(t, 38.3, 38.8))
    az, el = math.radians(az), math.radians(el); tem = sum(math.exp(-(t - x) / .06) * math.sin((t - x) * 70) for x in (*TB[::3], 41.30, 46.05) if t > x) * .0016; p = a + Ve((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d + Ve((vaiven(t, 7), 0, vaiven(t, 8) + 0)) * .003 * d + Ve((0, 0, tem * d)); enfoca(O['cam'], p, a, campo, (p - a).length, fst, ro)


ESC = dict(centro=(monta_centro, pon_centro))
