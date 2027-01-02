"""Escena «móvil» (51,30–57,20 s): del negro de la mirilla se enciende un móvil con el SMS de la multa; la misma prensa lo sella «FALSO»; se tacha el enlace y el aviso vuela a los móviles de mamá y papá. La chapa en blanco barre los móviles y todo queda como en el primer fotograma."""
from comun import *
from plan import *
from ciudad import _abanico
from prensa import monta_prensa, altura, CAM
AW, AL, AH = 1.05, 2.15, .105                                                                 # móvil (sobre la matriz, cara a +z)
GW, GH = .94, .94 * 1400 / 1800; GY = .10                                                    # globo del SMS
SEP = 1.12


@guarda
def pantalla(nombre, img):
    n = Nodos(nombre); c = n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex(img), extension='EXTEND').outputs[0]; F = n('ShaderNodeValue'); F.name = 'F'; F.outputs[0].default_value = 1.; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': (.004, .004, .006, 1), 'Roughness': .08, 'Coat Weight': 1., 'Coat Roughness': .03, 'Emission Color': c, 'Emission Strength': F}))
@guarda
def brasa(nombre):
    n = Nodos(nombre); F = n('ShaderNodeValue'); F.name = 'F'; F.outputs[0].default_value = 0.; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': (.52, .012, .008, 1), 'Roughness': .35, 'Emission Color': n.rampa(n.mate('DIVIDE', F, 9.), [(0., (.25, .004, 0.)), (.30, (1., .045, .004)), (.65, (1., .22, .02)), (1., (1., .58, .16))]), 'Emission Strength': F}))
def movil(nombre, img, M):
    g = vacio(nombre); plancha('cuerpo', [rr(AW, AL, .17, n=14)], 0, AH - .006, .030, M['titanio'], g); plancha('cristal m', [rr(AW - .028, AL - .028, .157, n=14)], AH - .02, AH, .006, M['negro b'], g); P = np.array(rr(.98, .98 * 2150 / 1050, .135, n=14)); m = pantalla('pant ' + img, img); objeto('pantalla', np.c_[P, np.full(len(P), AH + .0012)], [tuple(range(len(P)))], m, False, g, uv=[(x / .98 + .5, y / (.98 * 2150 / 1050) + .5) for x, y in P])
    o = torno('camara m', [(0, .002), (.018, .002), (.026, .0025), (.026, 0)], M['negro b'], 28, g); o.location = (0, AL / 2 - .085, AH + .0012); [caja('boton', (s * (AW / 2 + .004), y, AH * .5), (.022, l, .035), M['titanio'], .008, g) for s, y, l in ((1, .42, .26), (-1, .58, .15), (-1, .36, .15))]; return g, m
def globo(nombre, M, sello=True):
    g = vacio(nombre); plancha('cuerpo g', [rr(GW, GH, .085, n=12)], 0, .050, .012, M['globo'], g); plancha('pico', [[(-.395, -.335), (-.515, -.435), (-.465, -.25)]], .004, .046, .008, M['globo'], g); a = b = None
    a = placa3d('cara 0', None, GW - .012, GH - .012, chapa('m sms0', 'sms_0', .24, .05), 0, 60, g, .080, .004); a.location = (0, 0, .0512); b = placa3d('cara f', 'sms_f', GW - .012, GH - .012, chapa_caliente('m smsf', 'sms_f', .24), .013, 620, g, .080, .004); b.location = (0, 0, .0512); return g, a, b


def monta_movil():
    O = monta_prensa('h_21'); M = D.materials; K = dict(titanio=acero('titanio', (.30, .31, .33), .26, (1, 24, 1), 3., .25), globo=liso('plastico g', (.80, .81, .84), .30, Coat_Weight=.6)); K['negro b'] = liso('negro b', (.004, .004, .005), .06, Coat_Weight=1.); O['m'] = [movil(n, i, K) for n, i in (('hero', 'p_sms'), ('mama', 'p_mama'), ('papa', 'p_papa'))]; O['g'] = [globo(f'globo {k}', K) for k in range(3)]
    for g, a, b in O['g'][1:]: a.hide_render = True
    O['tm'] = brasa('tacha'); O['ta'] = []
    for k, (g, a, b) in enumerate(O['g']): o = caja(f'tacha {k}', (.5, 0, .004), (1., .034, .016), O['tm'], .004, g); o.location = (-.435, -.1115, .0512); O['ta'].append(o)
    x0 = -.435; L = .77; r = np.random.default_rng(17); n = 130; u = r.uniform(0, 1, n); a = r.uniform(0, 2 * pi, n); f = r.gamma(2., 1.5, n) + .4; z = GY - .1115; O['ct'] = Chispas('chispas tacha', n, emite('chispa', (1., .42, .10), 95.), (T_TACHA + .20 * u, np.stack([x0 + L * u, np.full(n, z), np.full(n, AH + .075)], -1)), np.stack([np.cos(a) * f + 1.5, np.sin(a) * f, r.uniform(.5, 3.2, n)], -1), r.gamma(3., .08, n) + .06, -22., .0030, .010, AH + .002, freno=3.); O['lt'] = punto('luz tacha', (0, z, .5), 0, (1., .50, .16), .08)
    m = emite('visto', (.16, .62, 1.), 5.); O['v'] = []
    for k in (1, 2):
        v = vacio(f'visto {k}', (.355, -.298, .060), O['g'][k][0]); [tubo('tic', [(x, 0, 0), (x + .020, -.024, 0), (x + .070, .040, 0)], .0062, m, v) for x in (-.03, .005)]; O['v'].append(v)
    O['pn'] = [cartel(n, n, 1.16, 1.16 / 3, nx=260) for n in ('mama', 'papa')]; O['cn'] = [Chispas(f'chispas {k}', 60, emite('chispa', (1., .42, .10), 95.), *_abanico(60, T_NOMBRE + .10 * k, ((-1, 1)[k] * SEP, -.58, AH + .03), .58, .19, 5.), g=-26., grosor=.0036, largo=.011, suelo=AH, freno=3.) for k in range(2)]
    O['lp'] = area('luz movil', (0, -.2, 1.5), (0, 0, 0), .9, 0, (.70, .82, 1.), 1.6); O['lp'].visible_camera = O['lp'].visible_glossy = False; return O


CAMM = [(51.28, (0, -.10, .36, 0, .20, AH, 50, 0)), (51.42, (.01, -.32, .74, 0, .17, AH, 48, 0)), (51.56, (.0, -.86, 1.38, 0, .08, .12, 46, -1)), (51.95, (-.10, -1.30, 1.72, 0, .05, .14, 45, -2)), (52.35, (-.20, -1.80, 2.02, 0, .03, .20, 44, -2.5)), (52.62, (-.32, -3.60, 3.12, 0, .0, .34, 41, -2)), (52.87, (-.36, -3.95, 3.30, 0, -.02, .26, 40, -1.5)), (53.20, (-.22, -2.75, 2.45, 0, .05, .16, 39, 1)), (53.70, (.30, -1.62, 1.66, .02, .10, .16, 39, 4)), (54.15, (.44, -1.22, 1.34, .02, .12, .16, 39, 5)), (54.60, (.16, -1.00, 1.08, -.03, -.02, .16, 39, 2)), (54.95, (-.16, -1.02, 1.10, .02, .0, .16, 39, -2)), (55.40, (-.38, -1.45, 1.55, 0, .06, .15, 41, -4)), (55.74, (-.26, -2.55, 2.55, 0, .04, .12, 44, -2.5)), (56.10, (-.02, -2.95, 3.05, 0, .05, .16, 50, 1)), (56.50, (.14, -3.05, 3.10, 0, -.02, .15, 49, 1.5)), (56.80, (.36, -3.80, 3.55, 0, -.04, .20, 45, -1)), (56.95, (.50, -4.90, 4.27, 0, -.02, .25, 40, -3)), (57.2, CAM[1][1])]


def pon_movil(O, t):
    e = t - T_FALSO; h = (2.35 - 1.20 * limita((e + .32) / .32) ** 2.2 - 1.15 * limita((e + .10) / .10) if e < 0 else 2.35 * frena((e - .07) / .40)) if t < DUR - 1.9 else altura(t); O['baja'].location = (0, 0, h - .105 + .047 + .155 * (1 - sm(t, 53.4, 53.8))); O['estampada'].hide_render = True; fl = math.exp(-e / .045) if 0 <= e < .5 else 0.; O['fogonazo'].data.energy = 260 * fl; O['fogonazo2'].data.energy = 260 * fl; O['chispas'].pon(e + GOLPE)
    # pantallas y globo que salta
    on = sm(t, T_SMS - .04, T_SMS + .03); [nodo(m, 'F', f) for (g, m), f in zip(O['m'], (1.7 * on, 1.7, 1.7))]; q = t - T_SMS - .05; s = muelle(q, 2.6, 9.) if q > 0 else 0.; ya = e >= -.001; cal = max(0., 1.05 * math.exp(-max(0, e - .16) / .42) - .03) if ya else 0.; calor(D.materials['m smsf'], cal); dz = AH + .006 + .030 * max(0, 1 - max(0, e + .02) / .02)
    for o in O['m'][0][0].children_recursive + O['g'][0][0].children_recursive: o.hide_render = False
    O['g'][0][1].hide_render = ya; O['g'][0][2].hide_render = not ya; rb = .016 * abs(sen(e * 55)) * math.exp(-max(0, e - .07) / .05) if e > .07 else 0.; x = t - T_TACHA; lt = .77 * frena(x / .20) if x > 0 else 0.; nodo(O['tm'], 'F', 9. * math.exp(-max(0, x - .18) / .40)); O['ct'].pon(t); O['lt'].location.x = -.435 + lt; O['lt'].data.energy = 3.2 * (0 < x < .24)
    for o in O['ta']: o.hide_render = lt <= .001; o.scale = (max(lt, .001), 1, 1); o.location.x = -.435 + lt / 2
    # el barrido del final: la chapa en blanco entra y se lleva los móviles
    yb = -5.4 * (1 - limita((t - T_BARRE) / .20)) if t < T_BARRE + .2 else 0.; O['lisa'].hide_render = t < T_BARRE; O['lisa'].location = (0, yb, 0); tc = T_BARRE + .20 * (1 - 2.185 / 5.4); em = 27. * max(0., t - tc) + 60. * max(0., t - tc) ** 2; fu = t > 57.12; cz = -3.2 * max(0, em - 1.3) * .12
    G = O['m']; G[0][0].location = (0, em, rb + cz); O['g'][0][0].location = (0, GY + em, dz + rb + cz); O['g'][0][0].scale = [max(.001, s)] * 3
    for k, (T, l) in enumerate(((T_MAMA, -1), (T_PAPA, 1)), 1):
        u = (t - T) / .30; w = limita(-u); g = G[k][0]; vis = u > -1.02 and not fu; g.location = (l * (SEP + 3.4 * w), em * (1. + .03 * k), .004 + 1.15 * w ** 1.5 + cz + (.02 * abs(sen((t - T) * 50)) * math.exp(-(t - T) / .05) if t > T else 0)); g.rotation_euler = (0, l * .55 * w, l * (-.5 * w + .10 * max(0, em - .5) * .6))
        T2 = T_LLEGA + .10 * (k - 1); v = limita((t - T2 + .44) / .44); c = v * v * (3 - 2 * v); b = O['g'][k][0]; hay = T2 - .44 < t and not fu; b.location = (l * SEP * c, GY + em, AH + .006 + .010 * (1 - c) + 1.0 * sen(pi * c) ** 1.1 * (v < 1) + cz); b.rotation_euler = (0, l * .5 * sen(pi * c), l * -.25 * sen(pi * c)); z = t - T_VISTO - .09 * (k - 1); O['v'][k - 1].scale = [max(.001, muelle(z, 2.6, 9.) if z > 0 else 0.)] * 3
        for o in g.children_recursive: o.hide_render = not vis
        for o in b.children_recursive: o.hide_render = not hay or o == O['g'][k][1]
    tn = 0.
    for k, o in enumerate(O['pn']): T = T_NOMBRE + .10 * k; tn += golpe(o, t, T, ((-1, 1)[k] * SEP, -.58 + em, AH + .012 + cz), 1.5, lado=(0, 0, (4, -5)[k])); O['cn'][k].pon(t); o.hide_render = o.hide_render or fu
    for o in G[0][0].children_recursive + [*O['g'][0][0].children_recursive] * fu: o.hide_render = o.hide_render or fu
    te = (math.exp(-e / .085) if e >= 0 else 0) * .050; tb = (math.exp(-(t - T_BARRE - .2) / .06) * .03 if t > T_BARRE + .2 else 0.) + tn * .012; w = pista(t, CAMM); d = Ve(((te + tb) * sen(t * 95), te * .6 * sen(e * 71 + 1), (te + tb) * cos_(t * 83))); p, a = Ve(w[:3]) + d, Ve(w[3:6]) + d * .6; enfoca(O['cam'], p, a, float(w[6]), max(.2, (Ve((0, .05, .15)) - p).length), mez(.45, .16, sm(t, 56.6, 57.0)), float(w[7]) + te * 30 * sen(e * 60)); O['cam'].data.clip_start = .01
    k = sm(t, 51.52, 52.05); [setattr(O[n].data, 'energy', E * k) for n, E in (('rasante', 165), ('cenital', 210), ('contra', 420), ('ambar', 55), ('cabeza', 150), ('filo', 120))]; O['lp'].data.energy = 3.5 * on * (1 - .6 * k)


ESC = dict(movil=(monta_movil, pon_movil))
