"""«Asiento trasero 2» · la pantalla del coche que dibuja lo que ve a su alrededor (dibujo propio, sin marcas), en luz lineal 1200×1474 como las de pantallas.py.
    ve(...)      el coche en gris, las líneas de la carretera, los árboles y las personas, con sus etiquetas y el contador
    pregunta2()  ¿Qué hacemos? A · Nos giramos · B · Nos metemos en el coche
    /opt/vis/bin/python pantallas2.py   → out/cap2/prueba/ve.jpg"""
import json, math, os
from functools import lru_cache
import cv2
import numpy as np
from PIL import Image, ImageDraw
import pantallas as P
from pantallas import PW, PH, arr, f_, halo, lienzo, texto
RAIZ = os.path.dirname(os.path.abspath(__file__)); U = os.path.join(RAIZ, 'out', 'cap2', 'ui'); CAM = json.load(open(os.path.join(U, 'cam.json'))) if os.path.exists(os.path.join(U, 'cam.json')) else dict(ojo=(-6.4, 4.35, 3.55), a=(-.30, -.10, .62), fov=33., W=1800, H=2211)
AZ, AZC, ROJ = (74, 158, 255), (150, 204, 255), (255, 60, 46)
_o = np.array(CAM['ojo'], float); _f = np.array(CAM['a'], float) - _o; _f /= np.linalg.norm(_f); _r = np.cross(_f, (0, 0, 1)); _r /= np.linalg.norm(_r); _u = np.cross(_r, _f); _k = PH / 2 / math.tan(math.radians(CAM['fov']) / 2)
DY = 60                                                    # el dibujo baja un poco para dejar sitio a la cabecera


def pro(p):
    """Punto del mundo (metros del coche) → píxel de la pantalla y distancia."""
    q = np.atleast_2d(np.asarray(p, float)) - _o; z = q @ _f; return np.stack([PW / 2 + q @ _r / z * _k, PH / 2 - q @ _u / z * _k + DY], 1), z


def _suelo():
    """Para cada píxel, el punto del suelo que se ve."""
    yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32); d = _f[None, None] + ((xx - PW / 2) / _k)[..., None] * _r + (-(yy - DY - PH / 2) / _k)[..., None] * _u; t = np.where(d[..., 2] < -1e-3, -_o[2] / np.minimum(d[..., 2], -1e-3), 0); return _o[0] + d[..., 0] * t, _o[1] + d[..., 1] * t, d[..., 2] < -1e-3


def _capa(n):
    im = cv2.imread(os.path.join(U, n + '.png'), -1)
    if im is None: raise FileNotFoundError(n)
    im = cv2.resize(im.astype(np.float32) / 65535, (PW, PH), interpolation=cv2.INTER_AREA if im.shape[1] > PW else cv2.INTER_CUBIC); im = np.clip(im, 0, 1)[..., [2, 1, 0, 3]]; im[..., :3] = np.power(im[..., :3], 2.2); im = cv2.warpAffine(im, np.float32([[1, 0, 0], [0, 1, DY]]), (PW, PH)); return im


@lru_cache(40)
def gente(n): return _capa(n)


@lru_cache(1)
def fondo():
    """Suelo, carretera y coche; las líneas y los árboles, aparte, para poder encenderlos."""
    X, Y, ok = _suelo(); far = np.clip(1.15 - np.hypot(X, Y) / 24, 0, 1) * ok; aa = lambda v, w: np.clip(w / np.maximum(np.abs(cv2.Sobel(v.astype(np.float32), cv2.CV_32F, 1, 0) / 8) + np.abs(cv2.Sobel(v.astype(np.float32), cv2.CV_32F, 0, 1) / 8), 1e-4), 0, 1)
    b = np.zeros((PH, PW, 3), np.float32) + np.array([.0045, .0062, .0095], np.float32); via = np.clip((X + 2.62) / .02, 0, 1) * np.clip((5.3 - X) / .02, 0, 1); b += (np.array([.010, .013, .019], np.float32) * (via * far)[..., None]) + np.array([.0035, .005, .008], np.float32) * far[..., None]
    def raya(v, c, w): h = np.abs(np.gradient(v, axis=1)) + np.abs(np.gradient(v, axis=0)); return np.clip((w / 2 - np.abs(v - c)) / np.maximum(h, 1e-4) + .5, 0, 1)
    li = (raya(X, -2.12, .13) + raya(X, 5.0, .13) + raya(X, 1.72, .13) * (np.mod(Y + 1.2, 4.6) < 2.6)) * far
    # sombra del coche
    so = np.exp(-np.maximum(0, np.abs(X) - .72) ** 2 / .09 - np.maximum(0, np.abs(Y) - 2.1) ** 2 / .12); b *= (1 - .75 * so * ok)[..., None]
    c = _capa('coche'); b = b * (1 - c[..., 3:]) + c[..., :3] * .72; li = li * (1 - c[..., 3])
    # árboles: conos lisos detrás del quitamiedos
    ar = np.zeros((PH, PW, 4), np.float32); rng = np.random.default_rng(4)
    pos = [(-3.6, -9.6, 1.0), (-3.4, -6.4, 1.05), (-3.7, -3.5, .92), (6.9, -9.4, 1.15), (6.7, -5.9, 1.0), (7.1, -2.4, 1.1), (-3.5, 2.7, .55)][:6]
    for x, y, e in sorted(pos, key=lambda q: -pro((q[0], q[1], 0))[1][0]):
        for z0, z1, ra in ((.0, .5, .10), (.45, 1.65, .74), (1.05, 2.25, .60), (1.65, 2.95, .44)):
            a, z = pro((x, y, z0 * e)); t, _ = pro((x, y, z1 * e)); w = ra * e * _k / z[0]; m = np.zeros((PH, PW), np.uint8); S = 8
            if ra < .2: cv2.fillPoly(m, [np.int32(np.array([(a[0, 0] - w, a[0, 1]), (a[0, 0] + w, a[0, 1]), (t[0, 0] + w, t[0, 1]), (t[0, 0] - w, t[0, 1])]) * S)], 255, cv2.LINE_AA, 3)
            else:
                g = np.linspace(0, math.pi, 24); q = [(a[0, 0] + w * math.cos(v), a[0, 1] + w * .42 * math.sin(v)) for v in g] + [(t[0, 0], t[0, 1])]; cv2.fillPoly(m, [np.int32(np.array(q) * S)], 255, cv2.LINE_AA, 3)
            m = m.astype(np.float32) / 255; xx = (np.arange(PW)[None] - a[0, 0]) / w; luz = np.clip(.62 - .42 * xx, .16, 1.05) * np.clip(1.1 - .35 * (np.arange(PH)[:, None] - t[0, 1]) / max(1, a[0, 1] - t[0, 1]), .4, 1.2); col = np.array([.10, .125, .155], np.float32) * luz[..., None]; ar = ar * (1 - m[..., None]); ar[..., :3] += col * m[..., None]; ar[..., 3] += m
    ar *= (1 - c[..., 3:]); return b, li.astype(np.float32), ar, c[..., 3], (X, Y, ok)


def _cabecera():
    im, d = lienzo(PW, PH); d.text((62, 58), '03:12', font=f_('SemiBold', 58), fill=(170, 180, 194), anchor='lt'); d.text((PW - 62, 62), '6 °C', font=f_('Medium', 50), fill=(120, 130, 146), anchor='rt'); d.line([62, 150, PW - 62, 150], fill=(26, 32, 42), width=3); return arr(im)
cabecera = lru_cache(1)(_cabecera)


@lru_cache(32)
def etiqueta(txt, col, tam=56):
    """Pastilla con el nombre de lo que ha reconocido. Devuelve (rgb, a) recortados."""
    q, d = lienzo(10, 10); w = int(d.textlength(txt, font=f_('Bold', tam))) + 64; h = int(tam * 1.72); im, d = lienzo(w + 8, h + 8); d.rounded_rectangle([4, 4, w + 3, h + 3], h // 2, fill=col); a = np.asarray(im).max(-1) > 0; d.text((4 + w / 2, 4 + h / 2 + 2), txt, font=f_('Bold', tam), fill=(255, 255, 255) if col != AZC else (8, 14, 24), anchor='mm'); m, e = lienzo(w + 8, h + 8); e.rounded_rectangle([4, 4, w + 3, h + 3], h // 2, fill=(255, 255, 255)); return arr(im), np.asarray(m, np.float32)[..., 0] / 255


def pega(b, rgb, a, x, y, k=1.):
    h, w = a.shape; x, y = int(round(x - w / 2)), int(round(y - h / 2)); x0, y0, x1, y1 = max(0, x), max(0, y), min(PW, x + w), min(PH, y + h)
    if x1 > x0 and y1 > y0: s = a[y0 - y:y1 - y, x0 - x:x1 - x, None] * k; b[y0:y1, x0:x1] = b[y0:y1, x0:x1] * (1 - s) + rgb[y0 - y:y1 - y, x0 - x:x1 - x] * s


def ve(arb=0., lin_=0., per=0., t=0., paso=0., dos=0., cab=0, glitch=0., n=1, rojo=0., semilla=0, solo_base=False, tu=1.):
    """arb, lin_, per: cuánto se enciende cada cosa al nombrarla (0–1). paso: 0–1, dónde estás. dos: 0–1, la otra persona. cab: 0 cabeza caída, 1 la levanta un poco. glitch: 0–1. rojo: 0–1, la alarma del contador."""
    F, li, ar, ca, (X, Y, ok) = fondo(); b = F.copy(); L = .16 + 1.05 * lin_; b += li[..., None] * np.array([.62, .72, .86], np.float32) * L
    b = b * (1 - ar[..., 3:]) + ar[..., :3] * (1.1 + 1.6 * arb) + ar[..., 3:] * np.array([.004, .030, .075], np.float32) * arb
    # ondas del sensor, desde el coche
    if not solo_base:
        R = np.hypot(np.maximum(0, np.abs(X) - .9), np.maximum(0, np.abs(Y) - 2.4)); 
        for k in (0, 1): r = ((t * .55 + k * .5) % 1); b += (np.exp(-((R - r * 5.2) / .07) ** 2) * (1 - r) ** 1.5 * .055 * ok * (1 - ca))[..., None] * np.array([.35, .72, 1.], np.float32)
    i = float(np.clip(paso, 0, 1)) * 12; i0 = int(i); g = gente(f'tu_{min(12, int(round(i))):02d}'); pos = np.array([-1.22, -.62 + .62 * (lambda u: u * u * (3 - 2 * u))(i / 12), 0.])
    def aro(c, col, k, r=.46): q = np.hypot(X - c[0], Y - c[1]); return (np.clip((.030 - np.abs(q - r)) / .012 + .5, 0, 1) * ok * k)[..., None] * np.array(col, np.float32) + (np.clip((r - q) / .02, 0, 1) * ok * .16 * k)[..., None] * np.array(col, np.float32)
    ta = P.lin(np.array(AZ, np.float32) / 255); tr = P.lin(np.array(ROJ, np.float32) / 255)
    pi = .45 + .55 * per
    b += aro(pos, ta, pi * tu); m = g[..., 3:] * tu; col = tu * g[..., :3] * (np.array([.62, .90, 1.30], np.float32) * (1.05 + .30 * per)); b = b * (1 - m) + col
    if dos > 0:
        o = gente(f'otra_{cab}'); b += aro((-1.67, .10), tr, dos, .40); m = o[..., 3:] * dos; b = b * (1 - m) + o[..., :3] * dos * np.array([1.95, .80, .72], np.float32)
    b *= np.interp(np.arange(PH), [0, 150, 330], [.10, .10, 1.])[:, None, None].astype(np.float32)          # la cabecera, limpia
    # etiquetas
    def cae(k): return max(0., min(1., k))
    if arb > .01: r, a = etiqueta('ÁRBOLES', AZ, 60); pega(b, r, a, 432, 300, cae(arb))
    if lin_ > .01: r, a = etiqueta('LÍNEAS', AZ, 60); pega(b, r, a, 905, 1140, cae(lin_))
    if per > .01 and dos < .01 and tu > .5: q, _ = pro((*pos[:2], 1.95)); r, a = etiqueta('PERSONA', AZ, 60); pega(b, r, a, q[0, 0], q[0, 1] - 62, cae(per))
    # contador
    im, d = lienzo(PW, PH); alto = 1244; c = (255, 88, 74) if n > 1 else BL_; d.rounded_rectangle([62, alto, PW - 62, alto + 168], 40, fill=(46, 10, 9) if n > 1 else (15, 20, 29), outline=(232, 50, 38) if n > 1 else (40, 54, 74), width=6); d.text((120, alto + 88), 'PERSONAS FUERA', font=f_('Bold', 72), fill=c, anchor='lm'); d.text((PW - 128, alto + 88), str(n), font=f_('Bold', 150), fill=(255, 255, 255), anchor='rm'); a = np.asarray(im, np.float32).max(-1) > 0; q = arr(im); k = cae(.25 + .75 * per) if n == 1 else 1.; a = (a * k)[..., None]; b = b * (1 - a) + q * k * (1 + .6 * rojo)
    b += cabecera(); b = halo(b.astype(np.float32), 18, .16)
    if glitch > 0:                                        # la imagen se parte en tiras, se va de sitio y casi se apaga
        rng = np.random.default_rng(1000 + semilla); y = 0; o = b.copy()
        while y < PH: h = int(rng.integers(14, 150)); s = int(rng.normal(0, 95) * glitch) if rng.random() < .75 else 0; o[y:y + h] = np.roll(b[y:y + h], s, 1); y += h
        o[..., 0] = np.roll(o[..., 0], int(13 * glitch), 1); o[..., 2] = np.roll(o[..., 2], -int(13 * glitch), 1); z = rng.random((PH // 6 + 1, 1, 1)).repeat(6, 0)[:PH]; o *= (1 - glitch * .55 * z).astype(np.float32); b = o + (rng.random((PH // 8 + 1, PW // 8 + 1, 1)).repeat(8, 0).repeat(8, 1)[:PH, :PW] ** 12 * .35 * glitch).astype(np.float32)
    return b.astype(np.float32)
BL_ = (226, 234, 244)


BOT = (('A', 'Nos giramos', '', 372, 852, (44, 128, 238), (8, 19, 36)), ('B', 'Nos metemos', 'en el coche', 912, 1392, (232, 36, 28), (36, 8, 7)))
@lru_cache(8)
def _boton(i, vivo):
    l, t1, t2, y0, y1, col, fon = BOT[i]; im, d = lienzo(PW, PH); m = (y0 + y1) // 2; mez = lambda a, b, k: tuple(int(p + (q - p) * k) for p, q in zip(a, b)); f = mez(fon, col, .34 if vivo else .0); cl = mez(col, (255, 255, 255), .22)
    d.rounded_rectangle([44, y0, PW - 44, y1], 60, fill=f, outline=cl if vivo else mez(fon, col, .60), width=11 if vivo else 6); d.rounded_rectangle([80, y0 + 40, 322, y1 - 40], 44, fill=col if vivo else mez(fon, col, .62)); d.text((201, m + 6), l, font=f_('Bold', 268), fill=(255, 255, 255) if vivo else (226, 230, 236), anchor='mm')
    for x, dy in (((t1, -68), (t2, 72)) if t2 else ((t1, 2),)): d.text((364, m + dy), x, font=f_('Bold', 104), fill=(255, 255, 255) if vivo else mez((0, 0, 0), P.BL, .84), anchor='lm')
    a = arr(im); return halo(a, 40, .30) if vivo else halo(a, 14, .10)


@lru_cache(1)
def _preg(): q, e = lienzo(PW, PH); texto(e, PW // 2, 252, '¿Qué hacemos?', 'Bold', 132, (255, 255, 255)); return cabecera() + np.array([.0035, .0055, .0095], np.float32), halo(arr(q), 18, .22)


def pregunta2(k=1., a=1., b=1., br=0.):
    f, t = _preg(); im = f + t * k
    for i, (q, v) in enumerate(((a, max(0., -br)), (b, max(0., br)))):
        if q > .002: im = im + (_boton(i, 0) * (1 - v) + _boton(i, 1) * v) * q
    return im.astype(np.float32)


if __name__ == '__main__':
    g = lambda a: (np.clip(a, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1]
    A = [ve(1, 0, 0, .1), ve(.2, 1, 0, .3), ve(0, 0, 1, .5), ve(0, 0, .6, .7, .5), ve(0, 0, .5, .8, 1, glitch=.8, semilla=3), ve(0, 0, 0, .9, 1, 1, 0, n=2, rojo=1), pregunta2(br=-1), pregunta2(br=1)]
    os.makedirs(os.path.join(RAIZ, 'out', 'cap2', 'prueba'), exist_ok=True); A = [cv2.resize(g(a), None, fx=.4, fy=.4, interpolation=cv2.INTER_AREA) for a in A]; cv2.imwrite(os.path.join(RAIZ, 'out', 'cap2', 'prueba', 've.jpg'), np.vstack([np.hstack(A[:4]), np.hstack(A[4:])]), [1, 90])
