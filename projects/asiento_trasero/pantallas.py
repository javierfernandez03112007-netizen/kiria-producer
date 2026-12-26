"""«Asiento trasero»: lo que enseñan las pantallas del coche (dibujo propio, sin marcas), en luz lineal, para pegarlo en perspectiva al montar.
central(estado): la pantalla vertical (1200×1474): el coche visto desde arriba con sus asientos de verdad (out/planta.png), el aviso y las dos barras.
cuadro(estado): el cuadro de mandos (1600×1598; se ve la franja de 0,28 a 0,76): hora, velocidad y testigo."""
import math, os
from functools import lru_cache
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(RAIZ, '..', '..', 'engine', 'fonts')
PW, PH, CW, CH = 1200, 1474, 1600, 1598
lin = lambda a: np.power(np.clip(a, 0, 1), 2.2).astype(np.float32)
f_ = lru_cache(64)(lambda peso, t: ImageFont.truetype(os.path.join(F, f'Inter-{peso}.otf'), t))
ROJO, VERDE, BL, GR = (255, 48, 38), (64, 232, 128), (236, 240, 246), (128, 140, 156)


HORA = os.environ.get('HORA', '03:09')                      # capítulo 2: 03:12

def lienzo(w, h):
    im = Image.new('RGB', (w, h), (0, 0, 0)); return im, ImageDraw.Draw(im)


def arr(im):
    return lin(np.asarray(im, np.float32) / 255)


def halo(a, s, k):
    p = cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); return a + cv2.resize(cv2.GaussianBlur(p, (0, 0), s / 4), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR) * k


def icono_cinturon(d, x, y, t, col):
    """Testigo de cinturón sin abrochar: una persona sentada vista de frente con la banda cruzada (dibujo propio)."""
    g = max(3, int(t * .075)); d.ellipse([x - t * .17, y - t * .52, x + t * .17, y - t * .18], fill=col)
    d.rounded_rectangle([x - t * .30, y - t * .12, x + t * .30, y + t * .50], int(t * .15), outline=col, width=g)
    d.line([x - t * .24, y - t * .06, x + t * .25, y + t * .42], fill=col, width=int(g * 1.5))


def texto(d, x, y, s, peso, t, col, anc='mm', sep=0):
    if not sep:
        d.text((x, y), s, font=f_(peso, t), fill=col, anchor=anc); return
    w = sum(d.textlength(c, font=f_(peso, t)) + sep for c in s) - sep; x -= w / 2
    for c in s:
        d.text((x, y), c, font=f_(peso, t), fill=col, anchor='l' + anc[1]); x += d.textlength(c, font=f_(peso, t)) + sep


# ---------------------------------------------------------------- pantalla central
CX, CY, ESC_P = 600, 905, 0.86          # centro y tamaño de la planta del coche


@lru_cache(4)
def _planta():
    p = cv2.imread(os.path.join(RAIZ, 'out', 'planta.png'), -1).astype(np.float32) / 255; a = p[..., 3]; g = p[..., :3] @ np.array([.3, .4, .3], np.float32)
    h, w = g.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); x = (w / 2 - xx) / (h / 3.0); y = (yy - h / 2) / (h / 3.0) + .25          # metros: x = izquierda, y = hacia atrás
    # se apaga hacia el morro y el maletero para que el coche salga de la oscuridad
    bor = np.clip((y + 1.12) / .35, 0, 1) * np.clip((1.52 - y) / .34, 0, 1); g = np.clip(g, 0, 1) ** 1.5 * a * bor
    def asiento(x0, x1, y0, y1, s=.045): return (1 / (1 + np.exp(-(x - x0) / s * 2)) * 1 / (1 + np.exp((x - x1) / s * 2)) * 1 / (1 + np.exp(-(y - y0) / s * 2)) * 1 / (1 + np.exp((y - y1) / s * 2)))
    M = dict(cond=asiento(.14, .66, -.60, .32), cop=asiento(-.66, -.14, -.72, .12), izq=asiento(.16, .66, .50, 1.27), med=asiento(-.14, .14, .5, 1.27), der=asiento(-.68, -.165, .50, 1.27))
    S = (int(w * ESC_P * 1.12), int(h * ESC_P * 1.12)); out = {}
    for k, v in dict(g=g, **M).items():
        q = np.zeros((PH, PW), np.float32); r = cv2.resize(v, S, interpolation=cv2.INTER_AREA); x0, y0 = CX - S[0] // 2, CY - S[1] // 2; yb = min(PH, y0 + S[1]); q[max(0, y0):yb, x0:x0 + S[0]] = r[max(0, -y0):yb - y0]; out[k] = q
    return out


@lru_cache(2)
def capas():
    P = _planta(); g = P['g'][..., None]; yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32)
    base = np.zeros((PH, PW, 3), np.float32); base += np.array([.0035, .0055, .0095], np.float32) * (1.4 - .8 * np.hypot((xx - CX) / 700, (yy - CY) / 900)[..., None]).clip(.25, 2)
    base += g ** 1.15 * np.array([.085, .115, .160], np.float32); base += (g * P['cond'][..., None]) * np.array([.10, .26, .42], np.float32)
    im, d = lienzo(PW, PH); d.text((62, 58), HORA, font=f_('SemiBold', 58), fill=(170, 180, 194), anchor='lt'); d.text((PW - 62, 62), '6 °C', font=f_('Medium', 50), fill=(120, 130, 146), anchor='rt')
    d.line([62, 150, PW - 62, 150], fill=(26, 32, 42), width=3); base += arr(im)
    # silueta del coche: una línea fina de luz alrededor
    im, d = lienzo(PW, PH); s = 334 * ESC_P * 1.12; X = lambda x: CX - x * s; Y = lambda y: CY + (y - .25) * s
    pts = [(-.78, -1.55), (-.50, -1.80), (0, -1.90), (.50, -1.80), (.78, -1.55), (.92, -1.0), (.965, -.3), (.965, .8), (.93, 1.5), (.80, 1.85), (.4, 1.98), (0, 2.0), (-.4, 1.98), (-.80, 1.85), (-.93, 1.5), (-.965, .8), (-.965, -.3), (-.92, -1.0)]
    n = len(pts); C = []
    for i in range(n):
        a, b, c, e = (np.array(pts[(i + k) % n]) for k in (-1, 0, 1, 2))
        for u in np.linspace(0, 1, 16, endpoint=False): C.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u ** 2 + (3 * b - a - 3 * c + e) * u ** 3))
    d.line([(X(p[0]), Y(p[1])) for p in C + C[:2]], fill=(60, 78, 102), width=5, joint='curve'); base += halo(arr(im), 10, .8) * np.clip((yy - 385) / 190, 0, 1)[..., None]
    # aviso: título arriba (fijo) y asiento encendido (parpadea)
    im, d = lienzo(PW, PH); texto(d, 640, 236, 'Cinturón sin abrochar', 'Bold', 74, BL); texto(d, 640, 318, 'Asiento trasero derecho', 'SemiBold', 52, (255, 92, 80)); titulo = arr(im)
    im, d = lienzo(PW, PH); icono_cinturon(d, 160, 272, 150, ROJO); ico = halo(arr(im), 26, .9)
    m = P['der'][..., None]; as_ = (g ** .8) * m * np.array([2.6, .10, .06], np.float32) + m * np.array([.16, .004, .003], np.float32)
    rojo = halo(as_, 40, .55) + ico
    im, d = lienzo(PW, PH); texto(d, 640, 236, 'Cinturón abrochado', 'Bold', 78, BL); texto(d, 640, 318, 'Asiento trasero derecho', 'SemiBold', 52, (96, 232, 146)); d.ellipse([100, 212, 220, 332], outline=VERDE, width=12); d.line([128, 274, 152, 300, 194, 244], fill=VERDE, width=14, joint='curve')
    av = (g ** .8) * m * np.array([.10, 1.55, .50], np.float32) + m * np.array([.004, .085, .030], np.float32); verde = halo(av, 40, .5) + halo(arr(im), 14, .25)
    gris = (g ** 1.1) * m * np.array([.0, .0, .0], np.float32)
    return dict(base=base, titulo=titulo, rojo=rojo, verde=verde, gris=gris)


BOTONES = (('A', 'Seguimos', 'conduciendo', 372, 852, (44, 128, 238), (8, 19, 36)), ('B', 'Paramos y', 'nos bajamos', 912, 1392, (232, 36, 28), (36, 8, 7)))
@lru_cache(8)
def _boton(i, vivo):
    """Un botón de la pregunta, apagado o encendido."""
    l, t1, t2, y0, y1, col, fon = BOTONES[i]; im, d = lienzo(PW, PH); m = (y0 + y1) // 2; mez = lambda a, b, k: tuple(int(p + (q - p) * k) for p, q in zip(a, b)); f = mez(fon, col, .34 if vivo else .0); cl = mez(col, (255, 255, 255), .22)
    d.rounded_rectangle([44, y0, PW - 44, y1], 60, fill=f, outline=cl if vivo else mez(fon, col, .60), width=11 if vivo else 6); d.rounded_rectangle([80, y0 + 40, 322, y1 - 40], 44, fill=col if vivo else mez(fon, col, .62)); d.text((201, m + 6), l, font=f_('Bold', 268), fill=(255, 255, 255) if vivo else (226, 230, 236), anchor='mm')
    for k, x in enumerate((t1, t2)): d.text((364, m + (-68 if k == 0 else 72)), x, font=f_('Bold', 116), fill=(255, 255, 255) if vivo else mez((0, 0, 0), BL, .84), anchor='lm')
    a = arr(im); return halo(a, 40, .30) if vivo else halo(a, 14, .10)


@lru_cache(1)
def _pregunta():
    im, d = lienzo(PW, PH); d.text((62, 58), HORA, font=f_('SemiBold', 58), fill=(170, 180, 194), anchor='lt'); d.text((PW - 62, 62), '6 °C', font=f_('Medium', 50), fill=(120, 130, 146), anchor='rt'); q, e = lienzo(PW, PH); texto(e, PW // 2, 252, '¿Qué hacemos?', 'Bold', 132, (255, 255, 255)); return arr(im) + np.array([.0035, .0055, .0095], np.float32), halo(arr(q), 18, .22)


def pregunta(k, a, b, br):
    """El coche pregunta: A, seguimos conduciendo · B, paramos y nos bajamos. a, b: cuánto ha entrado cada botón; br: −1 enciende la A, 1 la B."""
    f, t = _pregunta(); im = f + t * k
    for i, (q, v) in enumerate(((a, max(0., -br)), (b, max(0., br)))):
        if q > .002: im = im + (_boton(i, 0) * (1 - v) + _boton(i, 1) * v) * q
    return im


def central(pulso=0., alarma=1., verde=0., barras=0., radio=6, aviso=8., preg=0., op_a=0., op_b=0., brillo=0.):
    if preg >= .999: return pregunta(1., op_a, op_b, brillo).astype(np.float32)
    im = _central(pulso, alarma, verde, barras, radio, aviso); return im if preg <= .001 else (im * max(0., 1 - 2.2 * preg) + pregunta(1., op_a, op_b, brillo) * max(0., 2 * preg - 1)).astype(np.float32)          # primero se apaga lo de antes: dos letreros nunca a la vez


def _central(pulso=0., alarma=1., verde=0., barras=0., radio=6, aviso=8.):
    C = capas(); im = C['base'].copy()
    if alarma > 0: im += C['titulo'] * alarma + C['rojo'] * (alarma * (.16 + .84 * pulso))
    if verde > 0: im += C['verde'] * verde
    if barras > .01:
        y0 = 1010; ram = np.clip((np.arange(PH) - (y0 - 170)) / 170, 0, 1)[:, None, None] * barras; im *= 1 - .93 * ram.astype(np.float32)
        q, d = lienzo(PW, PH); x0, x1 = 250, PW - 118; an = lambda v: x0 + (x1 - x0) * v / 30
        # aviso (rojo) encima, radio (blanco) debajo; el aviso pasa de largo del tope y se sale de la pantalla
        for y, v, col, ap in ((1120, aviso, ROJO, (62, 16, 14)), (1300, radio, BL, (38, 44, 54))):
            d.rounded_rectangle([x0, y - 17, x1, y + 17], 17, fill=ap); xv = an(v); d.rounded_rectangle([x0, y - 17, max(x0 + 34, xv), y + 17], 17, fill=col)
            if v < 30: d.ellipse([xv - 34, y - 34, xv + 34, y + 34], fill=col)
        d.line([x1, 1080, x1, 1160], fill=(150, 60, 54), width=5); texto(d, 128, 1120, '', 'Bold', 40, ROJO); icono_cinturon(d, 142, 1120, 112, ROJO)
        for k, (r, w) in enumerate(((34, 9), (58, 9))): d.arc([146 - r, 1300 - r, 146 + r, 1300 + r], -48, 48, fill=BL, width=w)
        d.polygon([(92, 1282), (112, 1282), (140, 1256), (140, 1344), (112, 1318), (92, 1318)], fill=BL)
        texto(d, x0, 1062, 'Aviso', 'SemiBold', 40, (255, 120, 108), 'lm'); texto(d, x0, 1242, 'Radio', 'SemiBold', 40, (170, 180, 194), 'lm')
        texto(d, x1, 1242, str(int(radio)), 'Bold', 44, BL, 'rm'); texto(d, x1, 1062, 'MÁX' if aviso >= 29.5 else str(int(aviso)), 'Bold', 44, (255, 120, 108), 'rm')
        im += halo(arr(q), 16, .5) * barras * np.clip(ram * 1.6, 0, 1)
    return im


# ---------------------------------------------------------------- testigo del techo (encima del retrovisor)
@lru_cache(1)
def _testigo():
    w, h = 466, 296; im, d = lienzo(w, h); icono_cinturon(d, 156, 152, 134, ROJO); x0 = 258                    # el dibujo y los cinco asientos: se enciende el de atrás a la derecha
    for i, (x, y) in enumerate(((x0, 112), (x0 + 88, 112), (x0, 188), (x0 + 44, 188), (x0 + 88, 188))): d.rounded_rectangle([x - 15, y - 21, x + 15, y + 21], 7, **(dict(fill=ROJO) if i == 4 else dict(outline=(96, 26, 22), width=4)))
    q = np.zeros((h, w), np.uint8); cv2.rectangle(q, (14, 14), (w - 15, h - 15), 255, -1); a = cv2.GaussianBlur(q, (0, 0), 5).astype(np.float32) / 255; return halo(arr(im), 14, .8), a


def testigo(pulso=0., alarma=1.):
    c, a = _testigo(); return np.dstack([c * 5.5 * alarma * (.05 + .95 * pulso) + np.array([.004, .005, .007], np.float32) * a[..., None], a])


# ---------------------------------------------------------------- cuadro de mandos
@lru_cache(4)
def _cuadro(hora, vel):
    im, d = lienzo(CW, CH); y = 958            # el aro del volante tapa de 606 a 770: la hora va debajo y el testigo, encima
    texto(d, 800, y, hora, 'SemiBold', 284, (232, 238, 246)); d.text((268, y + 18), str(vel), font=f_('Bold', 150), fill=(196, 206, 220), anchor='mm'); texto(d, 268, y + 128, 'km/h', 'Medium', 50, (120, 132, 150))
    d.text((1330, y + 18), 'D', font=f_('Bold', 150), fill=(196, 206, 220), anchor='mm'); texto(d, 1330, y + 128, '412 km', 'Medium', 50, (120, 132, 150))
    for x, a0, a1, k in ((268, 140, 330, .62), (1330, 210, 400, .72)):
        d.arc([x - 205, y - 205, x + 205, y + 205], a0, a1, fill=(34, 44, 58), width=12); d.arc([x - 205, y - 205, x + 205, y + 205], a0, a0 + (a1 - a0) * k, fill=(92, 150, 214), width=12)
    base = halo(arr(im), 12, .25); q, d = lienzo(CW, CH); icono_cinturon(d, 800, 528, 118, ROJO); return base * .9, halo(arr(q), 22, .9) * 1.6


def cuadro(pulso=0., alarma=1., vel=58, hora=None):
    b, r = _cuadro(hora or HORA, vel); return b + r * (alarma * (.10 + .90 * pulso))


if __name__ == '__main__':
    g = lambda a: (np.clip(a, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1]
    A = [central(1), central(.2, barras=1, radio=19, aviso=17), central(1, barras=1, radio=19, aviso=34), central(0, 0, 1), central(0, 0, 1, preg=1, op_a=1, op_b=1), central(0, 0, 1, preg=1, op_a=1, op_b=1, brillo=-1), central(0, 0, 1, preg=1, op_a=1, op_b=1, brillo=1)]; c = cuadro(1)[448:1216]
    os.makedirs(os.path.join(RAIZ, 'out', 'prueba'), exist_ok=True); cv2.imwrite(os.path.join(RAIZ, 'out', 'prueba', 'ui.jpg'), cv2.resize(np.hstack([g(a) for a in A]), None, fx=.45, fy=.45, interpolation=cv2.INTER_AREA)); cv2.imwrite(os.path.join(RAIZ, 'out', 'prueba', 'cuadro.jpg'), g(c))
