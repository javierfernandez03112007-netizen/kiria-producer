"""Escena «coches» (39,85–46,15 s): del negro a una explanada con miles de coches nuevos sin matrícula; el dron baja a la placa vacía de uno, que es el buscador (cursor y lupa). Llegan la IA y las copias («con todo eso delante…») y alguien teclea «YO».
1 unidad = 10 cm. Coche: «Car Concept» de Khronos (CC BY 4.0). El frente mira a −y."""
from comun import *
from plan import *
from puertas import EnjV
from archivo import Hojas, holo, _s
GLB = os.path.join(R, '../../carretera/web/assets/coche/CarConcept.glb'); PL = Ve((0, -24.62, 3.7)); DX, DY = 27., 62.


@guarda
def pintura(nombre):
    """Pintura de coche nuevo: cada uno de un color (blanco, plata, gris, negro, azul, rojo)."""
    n = Nodos(nombre); a = n('ShaderNodeObjectInfo').outputs['Random']; c = n.rampa(a, [(0., (.70, .71, .72)), (.28, (.36, .38, .40)), (.48, (.10, .11, .13)), (.64, (.012, .013, .016)), (.80, (.015, .06, .20)), (.91, (.30, .012, .010))], 'CONSTANT'); return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Metallic': .35, 'Roughness': .30, 'Coat Weight': 1., 'Coat Roughness': .04}))
@guarda
def asfalto(nombre):
    n = Nodos(nombre); a = n.ruido(.035, 5.); b = n.ruido(3., 3.); return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n.rampa(a, [(.3, (.008, .009, .012)), (.7, (.022, .024, .029))]), 'Roughness': n.rampa(a, [(.42, (.17, .17, .17)), (.60, (.50, .50, .50))]), 'Normal': n.bulto(b, .10, .02)}))


def coche():
    """El coche entero en una malla, ×10, con su placa en blanco."""
    bpy.ops.import_scene.gltf(filepath=GLB); L = [o for o in D.objects if o.type == 'MESH' and o.name not in ('suelo',) and o.select_get()]; bpy.context.view_layer.update(); S = [o.name for o in bpy.context.selected_objects]
    for o in L: m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(m); o.matrix_world = Ma.Identity(4)
    cambia = {'Paint 1 Carmine': pintura('pintura'), 'Glass': liso('luna', (.006, .007, .009), .05, Coat_Weight=1.), 'Headlight': emite('faro', (.75, .87, 1.), 1.6), 'Brakelight': liso('piloto r', (.30, .01, .01), .2)}
    for o in L:
        for s in o.material_slots:
            if s.material and s.material.name in cambia: s.material = cambia[s.material.name]
    with bpy.context.temp_override(active_object=L[0], selected_objects=L, selected_editable_objects=L, object=L[0]): bpy.ops.object.join()
    o = L[0]; o.data.transform(Ma.Scale(10, 4)); [D.objects.remove(D.objects[q]) for q in S if q in D.objects and q != o.name]; o.name = 'coche'; return o


def monta_coches():
    O = dict(cam=camara(), niebla=(5, 1500)); ambiente((.035, .060, .13), .24); c = coche(); pb = placa3d('placa b', 'l_0', 5.2, 1.1, chapa('m l0', 'l_0', .3, .62), .04, 60, None, .1, .012); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = giro(90, 0, 0); pb.location = PL + Ve((0, .10, 0)); so = caja('soporte', PL + Ve((0, .28, 0)), (5.5, .22, 1.35), liso('soporte', (.012, .012, .014), .5), .05); base = une_mallas('coche con placa', [c, pb, so]); r = np.random.default_rng(12); n = 0
    for i in range(-32, 33):
        for j in range(44):
            if i == 0 and j == 0: o = base
            else: o = une(D.objects.new('coche', base.data)); o.location = (i * DX + r.normal(0, .35), j * DY + r.normal(0, .8), 0); o.rotation_euler = (0, 0, r.normal(0, .006))
            n += 1
    print('coches', n); objeto('asfalto', [(-26000, -2500, 0), (26000, -2500, 0), (26000, 5200, 0), (-26000, 5200, 0)], [(0, 1, 2, 3)], asfalto('asfalto'), False); bl = liso('raya', (.55, .56, .55), .6); cajas('rayas', [((i + .5) * DX, 21 * DY, .03, .9, 44 * DY, .05, 0) for i in range(-33, 33)] + [(0, -30, .03, 66 * DX, .9, .05, 0)], [bl])
    me = liso('poste', (.05, .055, .065), .4, .6); lu = luz_mat('farola', (.78, .88, 1.), 60.); O['far'] = lu; P = [((x * 8 + 4) * DX + DX / 2, y * DY * 6 + 34) for x in range(-4, 4) for y in range(0, 7)]; cajas('farolas', [q for x, y in P for q in ((x, y, 55, 1.2, 1.2, 110, 0), (x, y, 110, 16, 2.4, 1.2, 0), (x - 5.5, y, 109.2, 4, 2, .3, 1), (x + 5.5, y, 109.2, 4, 2, .3, 1))], [me, lu])
    n = Nodos('horizonte'); y_ = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); q = n.ruido(.0011, 5.); e = n.mate('EXPONENT', n.mate('MULTIPLY', -32., y_.outputs[1])); F = n('ShaderNodeValue'); F.name = 'F'; F.outputs[0].default_value = 0.; h = n.fin(n('ShaderNodeEmission', {0: n.rampa(e, [(0., (.010, .020, .055)), (.30, (.05, .10, .24)), (.75, (.30, .34, .46)), (1., (.95, .62, .34))]), 1: n.mate('MULTIPLY', F, n.mate('MULTIPLY', e, n.mate('ADD', .55, n.mate('MULTIPLY', q, .9))))})); h.cycles.emission_sampling = 'NONE'; O['hor'] = h; objeto('horizonte', [(-26000, 5200, -5), (26000, 5200, -5), (26000, 5200, 15000), (-26000, 5200, 15000)], [(0, 1, 2, 3)], h, False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]).visible_shadow = False
    s = D.lights.new('luna', 'SUN'); s.angle = math.radians(11); s.color = (.62, .78, 1.); O['luna'] = o = une(D.objects.new('luna', s)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Ve((.34, -.86, -.40)).to_track_quat('-Z', 'Y'); O['luna'].data.energy = 0
    # la matrícula protagonista: en blanco, con Y, con YO
    O['v'] = []
    for k in ('l_0', 'l_y', 'l_yo'): q = placa3d('prota ' + k, k, 5.2, 1.1, chapa_caliente('m ' + k, k) if k != 'l_0' else chapa('m hero', 'l_0', .28, .12), .045, 900, None, .1, .012); q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = giro(90, 0, 0); q.location = PL; O['v'].append(q)
    O['cur'] = caja('cursor', (0, 0, 0), (.075, .05, .80), emite('cursor', (.004, .004, .006), 0.), .01); O['k1'] = area('cara', (-7, -46, 12), PL, 5, 0, (1., .95, .88), 9); O['k2'] = area('filo c', (16, -34, 9), PL, 4, 0, FRIO, 8); O['k3'] = punto('copias luz', (0, -18, 19), 0, AMBAR, 6.); O['tec'] = punto('tecla', PL + Ve((0, -2.2, .4)), 0, (1., .55, .2), .6); O['ct'] = [Chispas(f'tecla {k}', 70, emite('chispa', (1., .42, .10), 95.), *_salta(70, t0, x), g=-90., grosor=.012, largo=.03, freno=2.) for k, (t0, x) in enumerate(((T_Y, -.18), (T_O, .59)))]
    # las copias, en abanico detrás de la placa, y la IA alrededor
    F = [(a, z) for z, m in ((14.0, 8), (21.2, 9), (28.4, 8)) for a in np.linspace(-1, 1, m)]; n = len(F); F = np.array(F); O['F'] = np.stack([F[:, 0] * 27, -13 + 9 * F[:, 0] ** 2 * -1., F[:, 1] + 0 * F[:, 0]], -1); O['co'] = Hojas(n, 4.9, 6.6, holo('copia c'), 'copias c'); O['tc'] = 42.95 + .45 * r.uniform(0, 1, n); O['fa'] = r.uniform(0, 6.28, n)
    na = 22; a = np.linspace(-.35, pi + .35, na); O['A'] = np.stack([12.5 * np.cos(a) * (1 + .25 * (np.arange(na) % 2)), -30 - 3. * (np.arange(na) % 3), 5.5 + 9.5 * np.sin(a) * (1 + .22 * (np.arange(na) % 2))], -1); O['A'][:, 2] = np.maximum(O['A'][:, 2], 1.6); O['ta'] = 42.85 + r.uniform(0, .5, na); O['f2'] = r.uniform(0, 6.28, na); O['e'] = EnjV(na, .78, 9, .010, .13, 5.); O['na'] = na; return O


def _salta(n, t0, x): r = np.random.default_rng(int(t0 * 100)); a = r.uniform(0, 2 * pi, n); f = r.gamma(2., 3.4, n) + 1; V = np.stack([np.cos(a) * f, -np.abs(r.normal(4, 4, n)), np.sin(a) * f + 2], -1); return (t0 + r.uniform(0, .015, n), np.stack([x + .25 * np.cos(a), np.full(n, PL.y - .06), PL.z + .36 * np.sin(a)], -1)), V, r.gamma(3., .11, n) + .08


CAMC = [(39.80, (360, 30, 300, 90, 470, 0, 62, 13)), (40.30, (225, -150, 205, 0, 300, 0, 60, 7)), (40.80, (96, -190, 104, -12, 110, 0, 56, 0)), (41.18, (24, -128, 33, 0, -8, 4, 50, -5)), (41.52, (3.4, -56, 10, 0, PL.y, 4.6, 46, -1)), (41.95, (.8, -41, 5.9, 0, PL.y, 3.95, 41, 0)), (42.5, (-.7, -37.4, 4.8, 0, PL.y, 3.8, 38, 0)), (43.05, (-2.2, -39.5, 5.4, 0, PL.y, 4.1, 41, -2)), (43.65, (-8, -55, 10.5, 0, PL.y, 9.0, 54, -5)), (44.35, (6, -55, 9.2, 0, PL.y, 8.4, 53, 3)), (44.85, (2.4, -42, 5.6, .1, PL.y, 4.2, 43, 1)), (45.27, (.6, -37.2, 4.4, .15, PL.y, 3.75, 36, 0)), (45.70, (.6, -35.6, 4.1, .25, PL.y, 3.7, 34, -1)), (45.94, (.60, -31.0, 3.78, .52, PL.y, 3.7, 34, -3)), (46.06, (.625, -26.9, 3.71, .625, PL.y, 3.7, 40, -5)), (46.18, (.625, -24.79, 3.70, .625, PL.y, 3.7, 50, -7))]


def pon_coches(O, t):
    k = sm(t, 39.84, 40.10); O['luna'].data.energy = 2.7 * k; luz(O['far'], 60 * k); nodo(O['hor'], 'F', 1.25 * k); z = sm(t, 41.1, 41.6); O['k1'].data.energy = 1700 * z * (1 - .55 * sm(t, 43.2, 43.7) * (1 - sm(t, 44.5, 44.9))); O['k2'].data.energy = 900 * z; fin = 0.; O['k1'].data.energy *= 1 - fin; O['k2'].data.energy *= 1 - fin
    e1, e2 = t - T_Y, t - T_O; m = 0 if e1 < 0 else 1 if e2 < 0 else 2; [setattr(o, 'hide_render', i != m) for i, o in enumerate(O['v'])]; calor(O['v'][1].data.materials[0], math.exp(-max(0, e1 - .05) / .20)); calor(O['v'][2].data.materials[0], math.exp(-max(0, e2 - .05) / .16) * (1 - fin)); re = .10 * sum(math.exp(-((e - .02) / .03) ** 2) for e in (e1, e2)); [setattr(o, 'location', PL + Ve((0, re, 0))) for o in O['v']]
    ce = T_Y if e1 < 0 else T_O if e2 < 0 else 99; on = (t - 41.9) % .62 < .36 if e1 < 0 else True if e2 < 0 else (t - T_O) % .62 < .30; O['cur'].hide_render = not (on and t > 41.2); O['cur'].location = (PL.x + (-.52 if e1 < 0 else .27 if e2 < 0 else 1.10), PL.y - .05, PL.z); O['tec'].data.energy = 130 * sum(math.exp(-e / .05) * (e >= 0) for e in (e1, e2)); O['tec'].location.x = -.2 if e2 < 0 else .6; [c.pon(t) for c in O['ct']]
    # copias en abanico: caen de arriba y se quedan flotando
    u = np.clip((t - O['tc']) / .55, 0, 1); q = (1 - u) ** 3; C = O['F'] + np.stack([.25 * np.sin(t * 1.3 + O['fa']), 0 * q - 40 * q, .30 * np.sin(t * 1.7 + O['fa']) + 60 * q], -1); g = -O['F'][:, 0] / 27 * .55; Rg = np.stack([np.cos(g), np.sin(g), 0 * g], -1); O['co'].pon(C, Rg, np.tile([0., -.12, .993], (len(u), 1)), np.where(u > 0, 1., 0.)); nodo(D.materials['copia c'], 'F', .55 + 1.0 * sum(math.exp(-max(0, e) / .12) * (e > 0) for e in (e1, e2))); O['k3'].data.energy = 2600 * sm(t, 43.1, 43.6) * (1 - fin)
    A = O['A']
    def f(q_): w = np.clip((q_ - O['ta']) / .60, 0, 1); w = (1 - w) ** 3; return A + np.stack([.22 * np.sin(q_ * 2.3 + O['f2']) + A[:, 0] * 2.2 * w, .2 * np.cos(q_ * 1.9 + O['f2']) - 55 * w, .22 * np.cos(q_ * 2.7 + O['f2']) + 26 * w], -1)
    d = np.array(PL) - A; d /= np.linalg.norm(d, axis=1, keepdims=True); O['e'].pon(t, f, d, viva=t > O['ta'])
    v = pista(t, CAMC); a, b = Ve(v[:3]), Ve(v[3:6]); d_ = (PL - a).length; enfoca(O['cam'], a, b, float(v[6]), max(.12, d_), mez(2.4, mez(.8, .42, sm(t, 44.6, 45.2)), sm(t, 41.0, 41.6)), float(v[7])); O['cam'].data.clip_start = .03; O['cam'].data.clip_end = 60000


ESC = dict(coches=(monta_coches, pon_coches))
