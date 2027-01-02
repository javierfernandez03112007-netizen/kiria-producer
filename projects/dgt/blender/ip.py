"""Escena «ip» (46,15–49,05 s): del blanco de la «O» sale otra chapa en blanco, en la misma prensa; el golpe estampa la IP (203.0.113.21, dirección de ejemplo de la RFC 5737). Un cable encaja en la chapa y su luz sale corriendo: el dron la sigue."""
from comun import *
from plan import *
from prensa import monta_prensa, W1, H1
YC, ZC = -3.05, -.68                                                                         # el cable, ya recto, hacia +x


def monta_ip():
    O = monta_prensa('h_ip'); M = D.materials; L = []; c = liso('policarbonato', (.10, .13, .17), .06, Transmission_Weight=.75, IOR=1.45, Coat_Weight=1.); oro = acero('oro', (1., .72, .30), .16, (1, 1, 8), 20.); e = vacio('enchufe'); O['ench'] = e; w, l, h = .36, .56, .24
    L = [caja('cuerpo ench', (0, -l / 2, h / 2), (w, l, h), c, .025, e), caja('alma', (0, -l / 2 - .06, h / 2), (w * .78, l * .8, h * .6), liso('alma', (.03, .05, .08), .3), .02, e), caja('pestana', (0, -l * .55, h + .035), (w * .34, l * .9, .03), c, .01, e, (4, 0, 0)), caja('goma ench', (0, -l - .16, h / 2), (w * .62, .36, h * .8), M['goma'], .05, e)] + [caja('contacto', (-w * .36 + w * .72 * k / 7, -.13, h - .004), (.020, .25, .022), oro, .004, e) for k in range(8)]
    O['toma'] = caja('toma', (1.05, -1.385, -.205), (.50, .04, .32), M['hierro'], .015); O['testigo'] = luz_mat('testigo', (.10, .55, 1.), 0.); caja('led', (1.05, -1.27, -.018), (.34, .05, .03), O['testigo'], .01)
    m = cable_luz('cable ip', paso=3.2, f=5.); P = [(1.05, -1.41 - l - .30, -.20), (1.06, -2.46, -.27), (1.24, -2.76, -.48), (1.9, -2.96, -.65), (3.2, -3.03, -.68), (4.6, YC, ZC), (7, YC, ZC), (12, YC, ZC), (30, YC, ZC), (70, YC, ZC)]; O['cab'], O['Q'], O['l'] = manguera('cable ip', P, .062, m, 900); O['mc'] = m; objeto('banco', [(4.82, -40, -.752), (90, -40, -.752), (90, 40, -.752), (4.82, 40, -.752)], [(0, 1, 2, 3)], liso('banco', (.012, .014, .019), .16, .2), False); O['az'] = punto('luz cable', (0, 0, 0), 0, (.12, .55, 1.), .2); O['az'].visible_camera = O['az'].visible_glossy = False
    r = np.random.default_rng(31); n = 60; a = r.uniform(0, 2 * pi, n); f = r.gamma(2., 2.4, n) + .6; O['ce'] = Chispas('chispas ench', n, emite('chispa azul', (.35, .72, 1.), 90.), (T_ENCH + r.uniform(0, .015, n), np.stack([1.05 + .15 * np.cos(a), np.full(n, -1.42), -.20 + .1 * np.sin(a)], -1)), np.stack([np.cos(a) * f, -np.abs(r.normal(2, 2, n)), np.abs(np.sin(a)) * f + 1.5], -1), r.gamma(3., .09, n) + .06, -40., .0055, .012, None, freno=2.5); return O


CAMI = [(46.10, (.30, -.04, .14, .30, .005, 0, 50, -7)), (46.34, (.22, -1.15, 1.02, .16, 0, .04, 46, -5)), (46.62, (.06, -3.55, 2.85, 0, -.02, .34, 42, -2)), (47.08, (-.34, -4.62, 3.80, 0, -.03, .32, 40, 1.5)), (47.33, (-.42, -4.55, 3.66, 0, -.03, .22, 40, 2)), (47.68, (-.32, -3.95, 2.95, .04, -.06, .10, 38, 2)), (48.02, (.20, -3.20, 2.12, .32, -.30, .05, 38, 0)), (48.32, (1.25, -3.75, 1.45, 1.70, -1.4, -.05, 44, -4)), (48.58, (2.9, -4.35, .86, 4.3, -2.75, -.35, 58, -11)), (48.80, (5.3, -3.9, .46, 9.2, -3.1, -.60, 72, -7)), (49.05, (10.2, YC, .25, 16.2, YC, -.60, 80, 0)), (49.15, (13.0, YC, .25, 19, YC, -.60, 80, 0))]


def alto_ip(t):
    e = t - T_IP
    if e < 0: return 2.35 - 1.20 * limita((e + .32) / .32) ** 2.2 - 1.15 * limita((e + .10) / .10)
    return 2.35 * frena((e - .08) / .42)


def pon_ip(O, t):
    h = alto_ip(t); e = t - T_IP; ya = e >= -.001; O['baja'].location = (0, 0, h - .105 + .047); calor(O['estampada'].data.materials[0], max(0., 1.05 * math.exp(-max(0, e - .18) / .42) - .03) if ya else 0.); O['lisa'].hide_render = ya; O['estampada'].hide_render = not ya; fl = math.exp(-e / .045) if 0 <= e < .5 else 0.; O['fogonazo'].data.energy = 260 * fl; O['fogonazo2'].data.energy = 260 * fl; O['chispas'].pon(e + GOLPE)
    k = T_ENCH - t; O['ench'].location = (1.05, -1.41 - (2.6 * limita(k / .24) ** 1.3 if k > 0 else .03 * abs(sen(k * 50)) * math.exp(k / .05)), -.325 + .5 * limita(k / .24)); O['cab'].hide_render = k > .02; s = O['l']; v = max(0., -k); S = pista(t, [(T_ENCH, -.5), (T_ENCH + .12, .4), (48.35, 2.2), (48.6, 5.2), (48.85, 12.), (49.05, 22.), (49.2, 32.)]) if k < 0 else -5.; m = O['mc']; nodo(m, 'S', float(S)); nodo(m, 'T', 9. * v); nodo(m, 'F', 5.); luz(O['testigo'], 30. * (k < 0)); O['ce'].pon(t); i = int(np.searchsorted(s, np.clip(S - .2, 0, s[-1] - 1))); O['az'].location = Ve(O['Q'][i]) + Ve((0, 0, .35)); O['az'].data.energy = 26. * (k < 0)
    te = (math.exp(-e / .085) if e >= 0 else 0) * .050; te2 = (math.exp(k / .05) if k < 0 else 0) * .010; w = pista(t, CAMI); d = Ve(((te + te2) * sen(e * 95), te * .6 * sen(e * 71 + 1), (te + te2) * cos_(e * 83))); p, a = Ve(w[:3]) + d, Ve(w[3:6]) + d * .6; enfoca(O['cam'], p, a, float(w[6]), max(.12, (a - p).length), mez(.5, 1.6, sm(t, 48.2, 48.6)) if t > 46.5 else mez(3., .5, sm(t, 46.1, 46.5)), float(w[7]) + te * 30 * sen(e * 60)); O['cam'].data.clip_start = .01
    q = 1 - .75 * sm(t, 48.45, 48.85); [setattr(O[n].data, 'energy', E * q) for n, E in (('rasante', 165), ('cenital', 210 + 260 * (1 - sm(t, 46.2, 46.6))), ('contra', 420), ('ambar', 55), ('cabeza', 150), ('filo', 120))]


ESC = dict(ip=(monta_ip, pon_ip))
