"""Asiento trasero · la cara de Lucía, dibujada a tinta (personaje propio): out/lucia/cara_<gesto>.png, vista de frente.
Lienzo 180 × 240 mm; el centro de la cabeza está en (90, 120) y 1 unidad = 1 mm. Gestos: mira (los ojos clavados en ti), grito.
Uso: /opt/vis/bin/python lucia/cara.py && node lucia/foto.mjs"""
import math
import os

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(AQUI, '..', 'out', 'lucia'); os.makedirs(SAL, exist_ok=True)
r = np.random.default_rng(11)
TINTA = '#0b0a12'


def trazo(pts, w0, w1, col=TINTA, op=1.):
    """Pincelada: grosor que sube y baja, como con plumilla."""
    P = np.array(pts, float); n = 24; t = np.linspace(0, 1, n)
    if len(P) == 2: C = P[0] + (P[1] - P[0]) * t[:, None]
    elif len(P) == 3: C = ((1 - t) ** 2)[:, None] * P[0] + (2 * t * (1 - t))[:, None] * P[1] + (t ** 2)[:, None] * P[2]
    else: C = ((1 - t) ** 3)[:, None] * P[0] + (3 * t * (1 - t) ** 2)[:, None] * P[1] + (3 * t * t * (1 - t))[:, None] * P[2] + (t ** 3)[:, None] * P[3]
    d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; nn = np.stack([-d[:, 1], d[:, 0]], 1); g = (w0 * (1 - t) + w1 * t) * np.sin(np.pi * np.clip(t * .96 + .02, 0, 1)) ** .55 / 2
    Q = np.concatenate([C + nn * g[:, None], (C - nn * g[:, None])[::-1]]); return f'<path d="M{" L".join(f"{x:.2f},{y:.2f}" for x, y in Q)}Z" fill="{col}" opacity="{op:.2f}"/>'


def ojo(cx, cy, s, abre=1., mira=(0, 0), iris=7.4):
    """Un ojo abierto de par en par. s = +1 el de la derecha de la imagen."""
    X = lambda x: cx + s * x; Y = lambda y: cy + y * abre
    forma = f'M{X(-18.5)},{Y(4.5)} C{X(-14)},{Y(-12)} {X(-5)},{Y(-19)} {X(4)},{Y(-18.5)} C{X(14)},{Y(-18)} {X(20)},{Y(-9)} {X(21)},{Y(-1)} C{X(17)},{Y(9)} {X(9)},{Y(15)} {X(0)},{Y(14.5)} C{X(-8)},{Y(14)} {X(-14)},{Y(10)} {X(-18.5)},{Y(4.5)}Z'; k = f'o{"d" if s > 0 else "i"}{abs(hash((cx, cy, abre))) % 999}'
    o = [f'<clipPath id="{k}"><path d="{forma}"/></clipPath>']
    # cuenca hundida y ojera
    o.append(f'<ellipse cx="{X(1)}" cy="{Y(2)}" rx="32" ry="{31 * abre + 3}" fill="url(#cuenca)"/>')
    o.append(f'<path d="{forma}" fill="url(#blanco)"/>'); o.append(f'<g clip-path="url(#{k})">')
    o.append(f'<path d="M{X(-22)},{Y(-24)} L{X(25)},{Y(-24)} L{X(25)},{Y(-4)} C{X(14)},{Y(-13)} {X(-6)},{Y(-14)} {X(-22)},{Y(4)}Z" fill="#5a6076" opacity=".62"/>')       # sombra del párpado
    for i in range(26):                                     # venas
        an = r.uniform(0, 2 * math.pi); R = 21; x0, y0 = R * math.cos(an), R * .82 * math.sin(an); L = r.uniform(.30, .62); q = [(X(x0), Y(y0)), (X(x0 * (1 - L * .5) + r.normal(0, 1.6)), Y(y0 * (1 - L * .5) + r.normal(0, 1.6))), (X(x0 * (1 - L)), Y(y0 * (1 - L)))]; o.append(trazo(q, r.uniform(.35, .7), .10, '#5e1b22', .55))
    ix, iy = X(-.6) + mira[0], Y(-1.0) + mira[1]
    o.append(f'<circle cx="{ix}" cy="{iy}" r="{iris + 1.1}" fill="#14141c"/><circle cx="{ix}" cy="{iy}" r="{iris}" fill="url(#iris)"/>')
    for i in range(46): an = 2 * math.pi * i / 46 + r.normal(0, .03); a, b = iris * r.uniform(.40, .55), iris * r.uniform(.80, 1.); o.append(f'<line x1="{ix + a * math.cos(an):.2f}" y1="{iy + a * math.sin(an):.2f}" x2="{ix + b * math.cos(an):.2f}" y2="{iy + b * math.sin(an):.2f}" stroke="#23262f" stroke-width=".28" opacity=".8"/>')
    o.append(f'<circle cx="{ix}" cy="{iy}" r="{iris * .30}" fill="#020204"/><circle cx="{ix - 2.7}" cy="{iy - 3.0}" r="1.35" fill="#ffffff"/>'); o.append('</g>')
    # párpado de arriba (línea gorda con pestañas) y de abajo
    o.append(f'<path d="M{X(-20.5)},{Y(6.5)} C{X(-15)},{Y(-13.5)} {X(-5)},{Y(-21.6)} {X(4)},{Y(-21.4)} C{X(15)},{Y(-20.8)} {X(22)},{Y(-11)} {X(24.5)},{Y(.5)} C{X(20)},{Y(-8.5)} {X(14)},{Y(-17.2)} {X(4)},{Y(-17.6)} C{X(-5)},{Y(-18)} {X(-13)},{Y(-10.5)} {X(-17.5)},{Y(4.2)}Z" fill="{TINTA}"/>')
    for i in range(64):                                     # cuenca a plumilla: rayas que salen del ojo
        an = 2 * math.pi * (i + r.uniform(-.35, .35)) / 64; ab_ = 1 if math.sin(an) > 0 else .8; a, b_ = 1.10, 1.10 + r.uniform(.12, .42) * ab_; ex, ey_ = 21.5, 18.5 * abre; q = lambda k: (X(1) + ex * k * math.cos(an) * s, Y(-1.5) + ey_ * k * math.sin(an)); o.append(trazo([q(a), q((a + b_) / 2 + .02), q(b_)], r.uniform(.5, .95), .12, op=.55))
    for u in (.70, .80, .89, .97):                          # cuatro mechones de pestañas mojadas, solo en la esquina
        t = u; bx = (1 - t) ** 3 * -20 + 3 * t * (1 - t) ** 2 * -12 + 3 * t * t * (1 - t) * 16 + t ** 3 * 24; by = (1 - t) ** 3 * 5 + 3 * t * (1 - t) ** 2 * -26 + 3 * t * t * (1 - t) * -28 + t ** 3 * 0; L = 3.2 + 4.4 * t; an = -math.pi / 2 + (t - .45) * 1.5; o.append(trazo([(X(bx), Y(by)), (X(bx + L * .5 * math.cos(an)), Y(by + L * .62 * math.sin(an))), (X(bx + L * math.cos(an + .35)), Y(by + L * math.sin(an + .35)))], 1.5, .2))
    o.append(trazo([(X(-17), Y(6.6)), (X(-9), Y(16.6)), (X(10), Y(18)), (X(20.5), Y(1))], .8, 1.3))
    o.append(trazo([(X(-15), Y(-17)), (X(-6), Y(-27)), (X(12), Y(-27)), (X(22), Y(-13))], .5, 1.0, op=.75))       # pliegue
    for i in range(22):                                     # rayitas de plumilla bajo el ojo
        u = (i + r.uniform(-.3, .3)) / 21; bx = -17 + 38 * u; by = 9.0 + 9.5 * math.sin(math.pi * min(1, max(0, u))) ** .8; L = r.uniform(4, 9.5) * (.55 + .45 * math.sin(math.pi * min(1, max(0, u)))); o.append(trazo([(X(bx), Y(by) + 1.6), (X(bx + .6), Y(by) + L * .6), (X(bx + (u - .5) * 2.6), Y(by) + 1.6 + L)], .55, .12, op=.62))
    return ''.join(o)


def churretes(cx, cy, s, n=5, largo=48):
    """El agua oscura que le baja de los ojos."""
    o = []
    for i in range(n):
        u = (i + .5) / n; x = cx + s * (-11 + 24 * u + r.normal(0, 1.)); y = cy + 13.2 - 3.5 * abs(u - .5); L = largo * r.uniform(.35, 1.); w = r.uniform(.8, 2.1); x1 = x + r.normal(0, 1.4) + (x - 90) * .03; o.append(trazo([(x, y), (x + r.normal(0, .8), y + L * .35), (x1 + r.normal(0, .8), y + L * .7), (x1, y + L)], w * 1.5, w * .6, '#17131f', .72)); o.append(f'<ellipse cx="{x1:.2f}" cy="{y + L:.2f}" rx="{w * .62:.2f}" ry="{w * 1.05:.2f}" fill="#17131f" opacity=".72"/>')
    return ''.join(o)


def cara(gesto):
    grito = gesto == 'grito'; ey = 122.5 if not grito else 119.5; ab = 1. if not grito else 1.13
    o = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 240" width="1536" height="2048"><defs>
<radialGradient id="cuenca"><stop offset="0" stop-color="#15101f" stop-opacity="1"/><stop offset=".60" stop-color="#1d172b" stop-opacity=".84"/><stop offset=".80" stop-color="#2c2440" stop-opacity=".40"/><stop offset="1" stop-color="#3a3350" stop-opacity="0"/></radialGradient>
<radialGradient id="blanco" cx=".52" cy=".50" r=".60"><stop offset="0" stop-color="#dfe3e0"/><stop offset=".60" stop-color="#c3cacb"/><stop offset="1" stop-color="#7d8593"/></radialGradient>
<radialGradient id="iris"><stop offset="0" stop-color="#4a5560"/><stop offset=".55" stop-color="#9fb0b4"/><stop offset="1" stop-color="#4d5a63"/></radialGradient>
<linearGradient id="boca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050308"/><stop offset=".7" stop-color="#0a0509"/><stop offset="1" stop-color="#2a1018"/></linearGradient>
<filter id="b1" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.1"/></filter><filter id="b4" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="4.5"/></filter></defs>''']
    o.append('<rect width="180" height="240" fill="#e7e6ea"/>')
    # sombras propias de la cara: mejillas chupadas, sienes
    for s in (-1, 1):
        o.append(f'<path d="M{90 + s * 58},{140} C{90 + s * 46},{150} {90 + s * 34},{162} {90 + s * 27},{184} C{90 + s * 38},{190} {90 + s * 52},{180} {90 + s * 62},{160}Z" fill="#8d87a0" opacity=".60" filter="url(#b4)"/>')
        o.append(f'<ellipse cx="{90 + s * 58}" cy="112" rx="13" ry="26" fill="#8d87a0" opacity=".45" filter="url(#b4)"/>')
    for s in (-1, 1): o.append(ojo(90 + s * 34, ey, s, ab, (0, -4.6) if not grito else (0, .6), 6.6 if not grito else 5.4))
    for s in (-1, 1): o.append(churretes(90 + s * 34, ey, s, 5, 46 if not grito else 64))
    # cejas finas, levantadas por dentro (miedo)
    for s in (-1, 1): o.append(trazo([(90 + s * 15, ey - (31 if not grito else 35)), (90 + s * 30, ey - 34), (90 + s * 47, ey - 28), (90 + s * 57, ey - 20)], 2.2, .7, op=.70))
    # nariz: dos agujeros y una sombra a un lado
    o.append('<path d="M91,142 C95,146 96,150.5 94.8,154 C92,155 90,154.6 88.4,154Z" fill="#8d87a0" opacity=".55" filter="url(#b1)"/>')
    for s in (-1, 1): o.append(trazo([(90 + s * 1.8, 154.0), (90 + s * 3.6, 152.4), (90 + s * 5.2, 154.3)], 1.2, .5, op=.8))
    if not grito: o.append('<g transform="translate(0,-5.5)">')
    if not grito:                                           # boca apenas abierta, agrietada
        o.append('<path d="M76,181 C82,178.6 87,179.6 90,180.6 C93,179.6 98,178.6 104,181 C99,185.8 94,187 90,187 C86,187 81,185.8 76,181Z" fill="#b3adbb" opacity=".75"/>')
        o.append('<path d="M74.5,181.6 C82,180.4 86,181.6 90,182.2 C94,181.6 98,180.4 105.5,181.6 C99,184 94,184.6 90,184.6 C86,184.6 81,184 74.5,181.6Z" fill="#09070d"/>')
        for i in range(11): x = 79 + 22 * i / 10 + r.normal(0, .5); o.append(trazo([(x, 184.4), (x + r.normal(0, .6), 186), (x + r.normal(0, .6), 187.6 + r.uniform(0, 2.2))], .5, .1, op=.7))
        o.append(trazo([(84, 193), (90, 195), (96, 193)], .9, .4, op=.35))
        o.append('</g>')
    else:                                                   # la boca abierta del todo (grita sin voz: «despierta»)
        o.append('<path d="M70,176 C78,165 102,165 110,176 C117,196 112,227 90,230 C68,227 63,196 70,176Z" fill="#77708a" opacity=".60" filter="url(#b1)"/>')
        o.append('<path d="M74,177 C80,170.5 85,172.4 90,173.4 C95,172.4 100,170.5 106,177 C111,193 108,221 90,224.5 C72,221 69,193 74,177Z" fill="url(#boca)"/>')
        o.append('<path d="M77,177.6 C83,173.6 86,174.6 90,175.4 C94,174.6 97,173.6 103,177.6 C102,181.6 97,182.8 90,182.8 C83,182.8 78,181.6 77,177.6Z" fill="#7f7c86"/>')
        for i in range(1, 9): x = 77.5 + 25 * i / 9; o.append(f'<line x1="{x:.1f}" y1="175.2" x2="{x + (x - 90) * -.03:.1f}" y2="182.8" stroke="#17141d" stroke-width=".7"/>')
        o.append('<path d="M81,216 C84,211.5 96,211.5 99,216 C96,220 84,220 81,216Z" fill="#4a4654"/>')
        o.append(trazo([(73, 178.5), (79, 170), (86, 172.6), (90, 173.6)], 1.3, .9)); o.append(trazo([(107, 178.5), (101, 170), (94, 172.6), (90, 173.6)], 1.3, .9)); o.append(trazo([(73, 178), (67.5, 196), (71, 219), (90, 225)], 1.0, 1.4)); o.append(trazo([(107, 178), (112.5, 196), (109, 219), (90, 225)], 1.0, 1.4))
        for i in range(30):
            an = math.pi * (i + .5) / 30 * 1.10 - .16; x, y = 90 + 19.5 * math.cos(an), 197 + 28 * math.sin(an); L = r.uniform(2.5, 7); o.append(trazo([(x, y), (x + L * .5 * math.cos(an) + r.normal(0, .3), y + L * .5 * math.sin(an)), (x + L * math.cos(an), y + L * math.sin(an))], .75, .1, op=.6))
        for s in (-1, 1): o.append(trazo([(90 + s * 24, 160), (90 + s * 33, 178), (90 + s * 30, 208)], 1.6, .4, op=.6)); o.append(trazo([(90 + s * 29, 166), (90 + s * 38, 182), (90 + s * 36, 204)], 1.0, .3, op=.4))
    # grietas finas en la piel, como porcelana
    for x0, y0, an, n in ((52, 84, .9, 7), (131, 92, 2.4, 6), (128, 176, 2.0, 5)):
        x, y = x0, y0
        for i in range(n):
            an += r.normal(0, .55); L = r.uniform(3.5, 7.5); x1, y1 = x + L * math.cos(an), y + L * math.sin(an); o.append(trazo([(x, y), ((x + x1) / 2 + r.normal(0, .5), (y + y1) / 2 + r.normal(0, .5)), (x1, y1)], .75, .45, op=.62))
            if r.random() < .5: b = an + r.choice([-1, 1]) * r.uniform(.6, 1.1); o.append(trazo([(x1, y1), (x1 + 3 * math.cos(b), y1 + 3 * math.sin(b)), (x1 + 5 * math.cos(b + .2), y1 + 5 * math.sin(b + .2))], .5, .1, op=.55))
            x, y = x1, y1
    o.append('</svg>'); return ''.join(o)


for g in ('mira', 'grito'): open(os.path.join(SAL, f'cara_{g}.svg'), 'w').write(cara(g))
print('ok')
