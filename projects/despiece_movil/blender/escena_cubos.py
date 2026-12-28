"""Escena «cubos» (25,3–31,7 s): dentro del chip, miles de millones de cubos diminutos; uno se llena de luz (1), el de al lado está vacío (0); desde arriba, llenos y vacíos dibujan una foto.
Cada cubo es una casilla del dibujo de un bit (out/tex/bits.npy, 104 × 232): x a la derecha, y hacia arriba, separación 1."""
from escena_movil import *
B = np.load(os.path.join(TEX, 'bits.npy')); NH, NW = B.shape; AMBAR = (1., .52, .11); EX = 16                                  # EX: filas de más alrededor del dibujo
def sitio(i, j): return Ve((i - (NW - 1) / 2, (NH - 1) / 2 - j, 0))
def _heroe():
    """Pareja lleno-vacío cerca del centro, con las filas de delante casi vacías (oscuras) y las de detrás variadas."""
    m = None
    for j in range(84, 150):
        for i in range(30, 73):
            if B[j, i] and not B[j, i + 1]:
                v = B[j + 1:j + 5, i - 2:i + 4].mean(); w = B[j - 5:j, i - 3:i + 5].mean(); d = v * 40 + abs(w - .45) * 30 + abs(i - 51) * .25 + abs(j - 116) * .12
                if m is None or d < m[0]: m = (d, i, j)
    return m[1:]
HI, HJ = _heroe(); HP = sitio(HI, HJ) + Ve((.5, 0, 0)); ZT = .80


def niebla_en(m, nombre='D'):
    """El color se pierde en la oscuridad con la distancia a la cámara (nodo D: cuánta distancia aguanta)."""
    t = m.node_tree; sal = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); s = sal.inputs[0].links[0].from_socket; c = t.nodes.new('ShaderNodeCameraData'); v = t.nodes.new('ShaderNodeValue'); v.name = nombre; v.outputs[0].default_value = 60.; d = t.nodes.new('ShaderNodeMath'); d.operation = 'DIVIDE'; t.links.new(c.outputs['View Distance'], d.inputs[0]); t.links.new(v.outputs[0], d.inputs[1]); r = t.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; t.links.new(d.outputs[0], r.inputs[0]); r.inputs[1].default_value = .25
    e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (.0042, .0072, .0130, 1); x = t.nodes.new('ShaderNodeMixShader'); t.links.new(r.outputs[0], x.inputs[0]); t.links.new(s, x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], sal.inputs[0]); return m


def cubo_malla(nombre, mat, n=28, padre=None, asa=True):
    """Cubo de chapa: dos nervios, borde enrollado y asa tumbada."""
    P = [(0, .035), (.275, .035), (.285, .02), (.30, 0), (.315, .0), (.325, .02)]
    def r(z): return .322 + (.424 - .322) * z / ZT
    for z in (.06, .235, .255, .275, .295, .52, .54, .56, .58, .74): P.append((r(z) + (.012 if z in (.255, .275, .54, .56) else 0), z))
    P += [(.424, .775), (.440, .782), (.447, .797), (.440, .812), (.424, .816), (.410, .806), (.406, .785)]
    for z in (.70, .40, .12, .05): P.append((r(z) - .016, z))
    P += [(.27, .042), (0, .042)]; o = torno(nombre, P, mat, n, padre, 40)
    if asa:
        A = [(.466 * math.cos(a), -.466 * math.sin(a) * math.cos(.60), .745 - .466 * math.sin(a) * math.sin(.60)) for a in np.linspace(-.02, math.pi + .02, 26)]; t = tubo(nombre + ' asa', A, .0135, mat, padre, 1); dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(t.evaluated_get(dg)); D.objects.remove(t); bm = bmesh.new(); bm.from_mesh(o.data); bm.from_mesh(me); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool))
    return o


@guarda
def chapa_cubo(nombre, col=(.50, .53, .57), rug=.27):
    n = Nodos(nombre); a = n('ShaderNodeObjectInfo').outputs['Random']; r = n.ruido(7., 3.); return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Metallic': 1., 'Roughness': n.mate('ADD', rug, n.mate('ADD', n.mate('MULTIPLY', r, .12), n.mate('MULTIPLY', a, .08)))}))
@guarda
def luz_liquida(nombre, f=1.6):
    """Luz líquida: ámbar, más clara en el centro, con ondas. Nodo E = fuerza."""
    n = Nodos(nombre); p = n('ShaderNodeTexCoord').outputs['Object']; d = n('ShaderNodeVectorMath', {0: n('ShaderNodeVectorMath', {0: p, 1: (1, 1, 0)}, operation='MULTIPLY').outputs[0]}, operation='LENGTH').outputs['Value']; a = n('ShaderNodeObjectInfo').outputs['Random']; c = n.rampa(n.mate('DIVIDE', d, .40), [(0, (1., .46, .075)), (.7, (1., .34, .035)), (1., (1., .22, .015))]); e = n('ShaderNodeEmission', {0: c}); v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; n.pon(e, 1, n.mate('MULTIPLY', v, n.mate('ADD', .86, n.mate('MULTIPLY', a, .28)))); b = n('ShaderNodeBsdfPrincipled', {'Base Color': (.05, .02, .0), 'Roughness': .06, 'Normal': n.bulto(n.ruido(6., 2.), .15, .02)}); m = n.fin(n('ShaderNodeAddShader', {0: e.outputs[0], 1: b.outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def pared_luz(nombre, f=1.):
    """La pared de dentro, encendida por el líquido: se apaga hacia el borde."""
    n = Nodos(nombre); z = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs[2]; v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; z0 = n('ShaderNodeValue'); z0.name = 'Z'; z0.outputs[0].default_value = .62; k = n.mate('EXPONENT', n.mate('MULTIPLY', n.mate('ABSOLUTE', n.mate('SUBTRACT', z, z0)), -7.)); m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeEmission', {0: (1., .32, .035), 1: n.mate('MULTIPLY', k, v)}).outputs[0], 1: n('ShaderNodeBsdfPrincipled', {'Base Color': (.5, .48, .45), 'Metallic': 1., 'Roughness': .3}).outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def suelo_chip(nombre):
    """Silicio oscuro con las pistas de oro que cruzan bajo cada cubo (una por fila y una por columna, como en una memoria de verdad)."""
    n = Nodos(nombre); s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs; L = []
    for i in (0, 1): L.append(n.mate('LESS_THAN', n.mate('ABSOLUTE', n.mate('SUBTRACT', n.mate('FRACT', s[i]), .0 if False else .5)), .030)); L.append(n.mate('LESS_THAN', n.mate('ABSOLUTE', n.mate('SUBTRACT', n.mate('FRACT', n.mate('ADD', s[i], .13)), .5)), .010))
    k = n.mate('MAXIMUM', n.mate('MAXIMUM', L[0], L[1]), n.mate('MAXIMUM', L[2], L[3])); c = n('ShaderNodeMix', {0: k, 6: (.020, .014, .045, 1), 7: (1., .62, .22, 1)}, data_type='RGBA').outputs[2]; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Metallic': n.mate('ADD', .55, n.mate('MULTIPLY', k, .45)), 'Roughness': n.mate('SUBTRACT', .24, n.mate('MULTIPLY', k, .04))}))


def reparte(nombre, P, hijo):
    """Copias de hijo en cada punto (sin gastar memoria)."""
    me = D.meshes.new(nombre); me.from_pydata([tuple(p) for p in P], [], []); o = une(D.objects.new(nombre, me)); o.instance_type = 'VERTS'; o.show_instancer_for_render = False; hijo.parent = o; return o


def cifra(txt, mat, alto=1., grosor=.10):
    cu = D.curves.new('cifra ' + txt, 'FONT'); cu.body = txt; cu.font = D.fonts.load(os.path.join(R, '../../../engine/fonts/Inter-Black.otf'), check_existing=True); cu.size = alto * 1.38; cu.extrude = grosor; cu.bevel_depth = .022; cu.bevel_resolution = 3; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.materials.append(mat); o = une(D.objects.new('cifra ' + txt, cu)); o.rotation_mode = 'QUATERNION'; return o


def monta_cubos():
    O = dict(cam=camara(), mundo=plato_oscuro(f=.30), niebla=(1, 60)); zinc = niebla_en(chapa_cubo('zinc')); liq = niebla_en(luz_liquida('liquido')); par = niebla_en(pared_luz('pared')); rng = np.random.default_rng(5); T, L = [], []
    for j in range(-EX, NH + EX):
        for i in range(-EX, NW + EX):
            if j == HJ and i in (HI, HI + 1): continue
            p = sitio(i, j); T.append(p); L.append(p) if (B[j, i] if 0 <= j < NH and 0 <= i < NW else rng.random() < .4) else None
    c = cubo_malla('cubo', zinc); O['todos'] = reparte('todos', T, c)
    def lleno(nombre, ml, mp, n=28):
        g = torno(nombre, [(0, .640), (.26, .640), (.375, .641), (.386, .648)], ml, n, None, 60); q = torno(nombre + ' pared', [(.386, .645), (.392, .70), (.402, .775), (.407, .800)], mp, n, g, 60); return g, q
    a, b = lleno('luz lleno', liq, par); O['llenos'] = reparte('llenos', L, a); b.parent = O['llenos']
    s = objeto('suelo', [(-260, -260, 0), (260, -260, 0), (260, 460, 0), (-260, 460, 0)], [(0, 1, 2, 3)], niebla_en(suelo_chip('suelo chip')), False); s.location = (.5, .5, 0) if NW % 2 == 0 else (0, 0, 0)
    # los dos protagonistas
    zh = chapa_cubo('zinc heroe', (.56, .59, .63), .22); O['A'] = cubo_malla('cubo A', zh, 72); O['B'] = cubo_malla('cubo B', zh, 72); O['A'].location = HP - Ve((.5, 0, 0)); O['B'].location = HP + Ve((.5, 0, 0)); O['B'].rotation_mode = 'QUATERNION'
    O['liq'] = torno('liquido A', [(0, 0), (.20, 0), (.355, .001), (.368, .010)], luz_liquida('liquido heroe'), 64, None, 60); O['par'] = torno('pared A', [(.288, .05), (.311, .12), (.346, .40), (.384, .70), (.4045, .785)], pared_luz('pared heroe'), 64, O['A'], 60); O['par']['deforma'] = 0
    O['chorro'] = torno('chorro', [(0, 1), (.052, 1), (.050, .7), (.044, .4), (.050, .12), (.075, .03), (.11, 0), (0, 0)], luz_liquida('liquido chorro', 2.4), 24, None, 180); O['luzA'] = punto('luz A', HP + Ve((-.5, 0, 1.0)), 0, (1., .55, .15), .12); O['luzA'].visible_camera = False
    g = luz_liquida('liquido gota', 2.4); O['gotas'] = []; r = np.random.default_rng(3)
    for k in range(26): a = r.uniform(0, 6.283); v = r.uniform(.25, .95); o = torno('gota', [(0, -.5), (.35, -.35), (.5, 0), (.35, .35), (0, .5)], g, 12, None, 180); o['t0'] = 27.80 + .55 * k / 26; O['gotas'].append((o, Ve((v * math.cos(a), v * math.sin(a) - .15, r.uniform(1.9, 3.3))), r.uniform(.022, .05)))
    D.materials['liquido heroe'].node_tree.nodes['F'].outputs[0].default_value = 2.1; O['uno'] = cifra('1', liso('oro cifra', (1., .56, .12), .15, 1., Emission_Color=(1., .42, .05, 1.), Emission_Strength=.85), 1.32, .13); O['cero'] = cifra('0', liso('acero cifra', (.62, .80, 1.), .15, 1., Emission_Color=(.16, .46, 1., 1.), Emission_Strength=.62), 1.32, .13)
    def sol(n, d, e, col, ang): l = D.lights.new(n, 'SUN'); l.energy = e; l.color = col; l.angle = math.radians(ang); o = une(D.objects.new(n, l)); mira(o, Ve(d) * 100, (0, 0, 0)); return o
    O['s1'] = sol('contra', (-.5, 1.5, .85), 0, (.52, .74, 1.), 9); O['s2'] = sol('lado', (1.4, -.5, 1.1), 0, (1., .84, .66), 14); O['s3'] = area('cerca', HP + Ve((-2.6, 2.4, 4.2)), HP, 2.2, 0, (.86, .93, 1.)); O['ms'] = [m for m in D.materials if m.node_tree and 'D' in m.node_tree.nodes]; O['mundo_n'] = {n.name: n for n in O['mundo'].node_tree.nodes}; return O


# (t, posición relativa a la pareja, punto al que mira, campo, foco relativo, diafragma, rodar)
CAMQ = [(25.05, (-1.5, -40, 1.05), (.5, -8, .6), 46, 0, 3., -4), (25.55, (-1.0, -27, 2.7), (.5, -2, .2), 46, 0, 3., -3), (26.05, (3.5, -19.5, 7.0), (0, 2.0, 0), 44, 0, 3., 0), (26.75, (2.6, -7.2, 4.1), (0, .1, .35), 38, 0, .62, 2), (27.40, (.6, -4.3, 2.75), (0, 0, .62), 36, 0, .42, 0), (28.35, (-1.15, -3.75, 2.55), (-.12, 0, .78), 35, 0, .42, 0), (29.2, (.95, -3.8, 2.45), (.16, 0, .98), 35, 0, .42, 0), (30.45, (1.1, -4.2, 2.6), (.05, 0, 1.02), 35, 0, .45, 0)]
TS, DF = 30.48, 45 / math.tan(math.radians(17))
def camara_q(O, t, ancha=1.):
    v = np.array(pista(t, [(k[0], (*k[1], *k[2], k[3], k[4], k[5], k[6])) for k in CAMQ])); j = Ve((vaiven(t, 3), 0, vaiven(t, 4))) * .035; p, a, campo, f = HP + Ve(v[:3]) + j, HP + Ve(v[3:6]), v[6], v[8]
    if t > TS:                                                           # sube como un cohete hasta ver la foto entera
        u = sm(t, TS, 31.50); d0 = (p - a).length; d = math.exp(mez(math.log(d0), math.log(DF), u)) * (1 - .035 * rampa(t, 31.2, 31.75)); w = sm(t, TS, 31.02); e0 = math.asin((p - a).z / d0); e = mez(e0, math.pi / 2, w); z = mez(math.atan2((p - a).x, -(p - a).y), 0, w); a = a.lerp(Ve((0, 0, .6)), sm(t, 30.62, 31.40)); p = a + Ve((math.sin(z) * math.cos(e), -math.cos(z) * math.cos(e), math.sin(e))) * d; campo = mez(campo, 34, u); f = mez(f, 40, sm(t, TS, 30.9))
        if w >= .9999: p.y = a.y - 1e-4 * d
    if ancha != 1: campo = 2 * math.degrees(math.atan(math.tan(math.radians(campo) / 2) * ancha))
    enfoca(O['cam'], p, a, campo, (p - a).length + (v[7] if t <= TS else 0), f, v[9] * (1 - sm(t, TS, 30.9)))


def pon_cubos(O, t):
    sube = sm(t, 30.75, 31.45); on = sm(t, 25.28, 25.62)
    cerca = sm(t, 26.3, 27.35) * (1 - sm(t, 30.5, 30.95))                # de cerca: la luz se queda con los dos protagonistas
    for m in O['ms']: m.node_tree.nodes['D'].outputs[0].default_value = mez(mez(74., 26., cerca), 6000., sm(t, TS + .05, 31.0))
    O['s1'].data.energy = 2.2 * on * (1 - .93 * sube) * (1 - .74 * cerca); O['s2'].data.energy = .6 * on * (1 - .93 * sube) * (1 - .6 * cerca); O['mundo_n']['L'].inputs[1].default_value = .34 * on * (1 - .86 * sube) * (1 - .45 * cerca); O['s3'].data.energy = 95 * sm(t, 26.6, 27.5) * (1 - sm(t, 30.42, 30.72)); c = O['mundo_n']['C']; c.inputs[6].default_value = c.inputs[7].default_value = (.0042, .0072, .0130, 1)
    for n, k in (('liquido', 1.25), ('pared', .8)): D.materials[n].node_tree.nodes['F'].outputs[0].default_value = k * on * mez(1., 1.75, sube) * (1 - .70 * cerca)
    # Full
    n = pista(t, [(27.80, .06), (28.02, .40), (28.30, .66), (28.45, .64), (28.7, .645)]) if t > 27.8 else .06; si = t > 27.80; r = (.322 + .102 * n / ZT - .017) / .369; q = O['liq']; q.hide_render = O['par'].hide_render = not si; q.location = HP + Ve((-.5, 0, n + .008 * math.sin(t * 9) * math.exp(-max(0, t - 28.3) / .4))); q.scale = (r, r, 1); P = O['par'].active_material.node_tree.nodes; P['Z'].outputs[0].default_value = n; P['F'].outputs[0].default_value = 1.25 * sm(t, 27.8, 28.1); O['luzA'].data.energy = 9. * sm(t, 27.8, 28.2) * (1 - sube) ; O['luzA'].location = HP + Ve((-.5, 0, n + .5))
    h = O['chorro']; a = cae(t, 27.62, 27.82); b = cae(t, 28.22, 28.42); h.hide_render = not (27.62 < t < 28.42); z1 = mez(9., n + .02, b); z0 = mez(9., n, a); h.location = HP + Ve((-.5 + .012 * math.sin(t * 31), .012 * math.sin(t * 23), z0)); h.scale = (1, 1, max(.02, z1 - z0) if b > 0 else max(.02, 9. - z0))
    for o, v, s in O['gotas']: d = t - o['t0']; z = n * 0 + .62 + v.z * d - 4.9 * 1.35 * d * d; o.hide_render = not (0 < d and z > .3); o.location = HP + Ve((-.5 + v.x * d, v.y * d, z)); o.scale = (s, s, s * 1.25)
    # or empty: sale, se inclina y no cae nada
    e = sm(t, 28.36, 28.62) * (1 - sm(t, 29.12, 29.42)); g = sm(t, 28.46, 28.74) * (1 - sm(t, 29.0, 29.30)); w = O['B']; w.location = HP + Ve((.5 + .10 * e, -.10 * e, .92 * e + golpe(t, 29.42, .05, 7, .07) * (t > 29.42))); w.rotation_quaternion = giro(66 * g + 5 * g * math.sin((t - 28.7) * 24) * math.exp(-max(0, t - 28.7) / .16), 0, 8 * g)
    # One · zero
    for k, (t0, x, fin) in dict(uno=(29.46, -.5, 30.58), cero=(30.18, .5, 30.66)).items():
        o = O[k]; a = entra(t, t0, t0 + .30); b = cae(t, fin, fin + .24); s = a * (1 - b); o.hide_render = not (t0 < t < fin + .24); o.location = HP + Ve((x, 0, mez(.55, 1.78, a) + .045 * math.sin((t - t0) * 9) * math.exp(-(t - t0) / .3) - 1.05 * b)); d = O['cam'].location - o.location; o.rotation_quaternion = Qn((0, 0, 1), math.atan2(d.x, -d.y) + 2.6 * (1 - a) ** 1.0) @ giro(90 - 14, 0, 0); o.scale = (max(.02, s),) * 3
    camara_q(O, t, O.get('ancha', 1.))


ESC = dict(cubos=(monta_cubos, pon_cubos))
