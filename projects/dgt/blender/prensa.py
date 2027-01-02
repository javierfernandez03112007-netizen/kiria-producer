"""Escena «prensa» (0–2,3 s): la prensa estampa «21 AÑOS» en una matrícula y el dron sale disparado por debajo del troquel."""
from comun import *
from plan import *
W1, H1 = 3.4, 2.2                                             # la matrícula, 34 × 22 cm


@guarda
def rayas(nombre, esc=1.25):
    """Aviso de peligro: franjas amarillas y negras, gastadas."""
    n = Nodos(nombre); s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}); f = n.mate('FRACT', n.mate('MULTIPLY', n.mate('ADD', s.outputs[0], s.outputs[2]), esc)); k = n.mate('GREATER_THAN', f, .5); q = n.ruido(6., 8.); g = n.mate('GREATER_THAN', n.mate('ADD', q, n.mate('MULTIPLY', n.ruido(45., 3.), .12)), .665)
    c = n('ShaderNodeMix', {0: k, 6: (.86, .42, .012, 1), 7: (.012, .012, .014, 1)}, data_type='RGBA').outputs[2]; c = n('ShaderNodeMix', {0: g, 6: c, 7: (.34, .34, .35, 1)}, data_type='RGBA').outputs[2]; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': n.mate('ADD', .28, n.mate('MULTIPLY', q, .35)), 'Metallic': n.mate('MULTIPLY', g, .9), 'Normal': n.bulto(n.ruido(60., 4.), .12, .004)}))
@guarda
def hierro(nombre, col=(.045, .05, .055), rug=.42, metal=.85, aceite=.5):
    """Acero de máquina: oscuro, con pasadas de mecanizado y manchas de aceite que brillan."""
    n = Nodos(nombre); q = n.ruido(1.1, 6.); r = n.ruido(14., 3., (1, 1, 22)); m = n.rampa(q, [(.42, (1, 1, 1)), (.60, (0, 0, 0))]); ru = n.mate('ADD', n.mate('MULTIPLY', r, rug * .5), n.mate('SUBTRACT', rug * .85, n.mate('MULTIPLY', m, aceite * .35)))
    return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n.rampa(n.ruido(3.2, 8.), [(.3, [c * .6 for c in col]), (.72, [c * 1.6 for c in col])]), 'Metallic': metal, 'Roughness': ru, 'Normal': n.bulto(n.mate('ADD', r, n.mate('MULTIPLY', n.ruido(70., 4.), .5)), .10, .006)}))


def monta_prensa(img='h_21'):
    O = dict(cam=camara(), niebla=(5, 90)); ambiente((.10, .13, .18), .035); M = dict(hierro=hierro('hierro'), pulido=acero('pulido', (.60, .61, .63), .22, (1, 1, 40), 7.), cromo=acero('cromo', (.80, .81, .83), .07, (1, 1, 3), 3., .2), rayas=rayas('rayas'), negro=liso('negro', (.010, .010, .012), .55), goma=liso('goma', (.016, .016, .018), .62, grano=.3), pintura=liso('pintura', (.035, .050, .060), .38, grano=.10, esc=30., var=.25), tornillo=acero('tornillos', (.16, .16, .17), .34, (1, 1, 1), 12.))
    # la matrícula: lisa antes del golpe, estampada después
    O['lisa'] = placa3d('lisa', None, W1, H1, chapa('m lisa', 'blanca'), 0); O['estampada'] = placa3d('estampada', img, W1, H1, chapa_caliente('m 21', img), .042, 760)
    # mesa y matriz
    caja('mesa', (0, 0, -1.25), (9.6, 6.6, 1.0), M['hierro'], .06); caja('base', (0, 0, -.60), (6.9, 4.7, .36), M['hierro'], .04); caja('matriz', (0, 0, -.222), (3.95, 2.75, .40), M['pulido'], .035)
    for x in (-1.5, -.5, .5, 1.5): caja('ranura', (x * 2.0, -2.9, -.74), (.16, .9, .05), M['negro'], .01)
    for x in (-1, 1):
        for y in (-1, 1): cilindro('columna', (x * 2.72, y * 1.72, -.5), (x * 2.72, y * 1.72, 6.2), .215, M['cromo']); cilindro('casquillo', (x * 2.72, y * 1.72, -.43), (x * 2.72, y * 1.72, -.10), .36, M['pulido']); tornillo('t', (x * 3.18, y * 1.1, -.42), .13, M['tornillo']); tornillo('t', (x * 2.1, y * 2.12, -.42), .13, M['tornillo'])
        caja('topes', (x * 1.86, 0, .035), (.18, 1.5, .11), M['pulido'], .02)
    # lo que baja: troquel + portatroquel + vástago
    O['baja'] = b = vacio('baja'); caja('troquel', (0, 0, .62), (3.95, 2.75, 1.02), M['pulido'], .035, b); t = placa3d('troquel cara', img, W1, H1, M['hierro'], .05, 380, b, signo=1, espejo=False); t.location = (0, 0, .105); t.rotation_quaternion = giro(180, 0, 0); t.hide_render = False
    caja('porta', (0, 0, 1.48), (6.9, 4.7, .70), M['hierro'], .05, b); caja('franja', (0, -2.37, 1.48), (6.86, .05, .56), M['rayas'], .01, b); caja('franja2', (0, -1.40, .74), (3.90, .05, .46), M['rayas'], .01, b); caja('puente', (0, 0, 2.15), (3.6, 3.0, .66), M['pintura'], .06, b); cilindro('vastago', (0, 0, 2.4), (0, 0, 9.5), 1.05, M['cromo'], b, 72)
    for x in (-1, 1):
        for y in (-1, 1): cilindro('guia', (x * 2.72, y * 1.72, 1.0), (x * 2.72, y * 1.72, 1.95), .40, M['pulido'], b); tornillo('t', (x * 1.45, y * 1.25, 2.48), .15, M['tornillo'], b)
        for y in (-1.9, -.6, .6, 1.9): tornillo('t', (x * 3.18, y, 1.83), .11, M['tornillo'], b)
    # bastidor, mangueras y foco de la propia máquina
    for x in (-1, 1):
        caja('montante', (x * 5.2, .9, 2.2), (1.5, 3.6, 8.5), M['pintura'], .12); caja('tira', (x * 4.43, -.45, 2.2), (.05, .07, 6.4), emite('tira ambar', AMBAR, 9.), .01)
        for k in range(3): P = [Ve((x * (4.2 - .12 * k), -.55 + .22 * k, 6)), Ve((x * (4.1 + .1 * k), -.75 + .2 * k, 4.6)), Ve((x * (3.55 - .1 * k), -.9 + .2 * k, 3.5)), Ve((x * 3.1, -.7 + .2 * k, 2.6)), Ve((x * 2.5, -.5 + .2 * k, 2.35))]; u = np.linspace(0, 1, 40); tubo('manguera', [tuple(pista(float(q), [(i / 4, tuple(p)) for i, p in enumerate(P)])) for q in u], .085, M['goma'])
    caja('fondo', (0, 6.5, 2), (16, .3, 14), M['negro'], .02); caja('boca', (0, 3.0, 3.6), (8.9, .4, 2.6), M['pintura'], .08)
    # luces: rasante desde atrás a la izquierda (dibuja el relieve), fría de contra, ámbar de la máquina
    O['rasante'] = area('rasante', (-3.6, 2.9, 1.25), (0, 0, 0), .45, 165, (1., .93, .84), 1.2, abre=100); O['cenital'] = area('cenital', (1.0, -4.2, 6.2), (0, -.2, 0), 1.6, 210, (1., .96, .92)); O['contra'] = area('contra', (4.6, 4.4, 3.2), (0, 0, .6), 1.0, 420, FRIO, 2.2); O['ambar'] = area('ambar', (4.0, -1.6, 1.4), (1.6, 0, .6), .5, 55, AMBAR, 2.2)
    O['fogonazo'] = punto('fogonazo', (0, -1.55, .12), 0, (1., .72, .40), .25); O['fogonazo2'] = punto('fogonazo2', (0, 1.55, .12), 0, (1., .72, .40), .25)
    O['cabeza'] = area('cabeza', (-3.4, -6.2, 5.2), (0, -1.5, 3.4), 1.2, 150, (1., .90, .78), 3.); O['filo'] = area('filo', (3.9, -2.9, 5.6), (0, -2.0, 3.2), .5, 120, FRIO, 3.)
    panel('p1', (-6, -3, 6), (0, 0, 1), 3, 7, (1., .95, .88), 2.2); panel('p2', (7, -1, 4), (0, 0, 1), 2, 7, FRIO, 1.8)
    # chispas y virutas que saltan por las cuatro bocas del troquel
    r = np.random.default_rng(5); n = 520; l = r.choice(4, n, p=(.46, .20, .20, .14)); u = r.uniform(-1, 1, n); dx = np.choose(l, [0 * u, -1 + 0 * u, 1 + 0 * u, 0 * u]); dy = np.choose(l, [-1 + 0 * u, 0 * u, 0 * u, 1 + 0 * u]); P = np.stack([np.where(dx == 0, u * 1.7, dx * 1.78), np.where(dy == 0, u * 1.1, dy * 1.18), .03 + 0 * u], -1); f = r.gamma(2.0, 9.0, n) + 4; an = r.normal(0, .55, n); el = r.beta(1.3, 2.4, n) * 1.15 + .03
    c, s_ = np.cos(an), np.sin(an); V = np.stack([(dx * c - dy * s_) * np.cos(el), (dx * s_ + dy * c) * np.cos(el), np.sin(el)], -1) * f[:, None]; O['chispas'] = Chispas('chispas', n, emite('chispa', (1., .42, .10), 95.), (GOLPE + r.uniform(0, .018, n), P), V, r.gamma(3., .16, n) + .12, -55., .0060, .012, .0, freno=2.6); return O


def altura(t):
    """Hueco entre el troquel y la chapa."""
    t2 = t - DUR if t > DUR - 2 else t                         # el final del vídeo enlaza con el principio
    if t2 < GOLPE: return 2.35 - 1.20 * limita((t2 + .22) / .32) ** 2.2 * 1. - (2.35 - 1.20) * limita(t2 / GOLPE) ** 1.0 if t2 > -.22 else 2.35
    return 2.35 * frena((t2 - .18) / .40) if t2 > .18 else 0.
CAM = [(-.3, (.50, -4.95, 4.30, 0, -.02, .25, 40, -3.)), (0., (.46, -4.80, 4.12, 0, -.02, .22, 40, -2.5)), (.60, (.24, -4.55, 3.86, 0, -.04, .18, 40, -1.)), (1.15, (.08, -4.15, 3.35, 0, -.02, .16, 40.5, 0.)), (1.45, (.04, -3.45, 2.42, 0, .3, .28, 45, 1.)), (1.70, (.01, -2.3, 1.42, 0, 1.6, .55, 58, 2.)), (1.88, (0, -.85, .98, 0, 3.4, .80, 74, 1.)), (2.05, (0, 1.05, .88, 0, 5.4, .88, 86, 0.)), (2.30, (0, 5.0, .9, 0, 10., .9, 92, 0.))]


def pon_prensa(O, t):
    h = altura(t); ya = t >= GOLPE - .001 and t < DUR - 2; O['baja'].location = (0, 0, h - .105 + .047); calor(O['estampada'].data.materials[0], max(0., 1.05 * math.exp(-max(0, t - .26) / .27) - .05) if ya else 0.); O['lisa'].hide_render = ya; O['estampada'].hide_render = not ya
    e = t - GOLPE; fl = math.exp(-e / .045) if 0 <= e < .5 else 0.; O['fogonazo'].data.energy = 260 * fl; O['fogonazo2'].data.energy = 260 * fl; O['chispas'].pon(t)
    te = (math.exp(-e / .085) if e >= 0 else 0) * .050; v = pista(t, CAM); d = Ve((te * sen(e * 95), te * .6 * sen(e * 71 + 1), te * cos_(e * 83))); q = O['estampada']; q.location = (0, 0, .02 * abs(sen(e * 60)) * (math.exp(-max(0, e - .1) / .05) if e > .1 else 0))
    p, a = Ve(v[:3]) + d + Ve((vaiven(t, 1), 0, vaiven(t, 2))) * .02, Ve(v[3:6]) + d * .6; fo = mez((Ve((0, 0, 0)) - p).length, 2.2, sm(t, 1.3, 1.8)); enfoca(O['cam'], p, a, float(v[6]), fo, mez(.16, 1.2, sm(t, 1.3, 1.8)), float(v[7]) + te * 30 * sen(e * 60))
    k = 1 - sm(t, 2.05, 2.28); [setattr(O[n].data, 'energy', E * k) for n, E in (('rasante', 165), ('cenital', 210 * (1 - .6 * sm(t, 1.5, 1.9))), ('contra', 420), ('ambar', 55), ('cabeza', 150), ('filo', 120))]


ESC = dict(prensa=(monta_prensa, pon_prensa))
