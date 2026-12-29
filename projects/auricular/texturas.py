"""Dibujos que llevan las piezas: placa redonda (pistas, taladros, almohadillas doradas) y ruedas del contador.  /opt/vis/bin/python texturas.py"""
import json, math, os, sys; import cv2, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); T = R + '/out/tex'; os.makedirs(T, exist_ok=True); r = np.random.default_rng(3)
def guarda(n, a): cv2.imwrite(f'{T}/{n}.png', np.clip(a * 255 + .5, 0, 255).astype(np.uint8)[..., ::-1] if a.ndim == 3 else np.clip(a * 255 + .5, 0, 255).astype(np.uint8))


def placa(L=6.2, n=2480):
    k = n / L; p = lambda x, y: (int(round((x + L / 2) * k)), int(round((L / 2 - y) * k))); pis = np.zeros((n, n), np.uint8); oro = np.zeros((n, n), np.uint8); bl = np.zeros((n, n), np.uint8); C = []
    def caja(x, y, a, b, t, g=0): C.append(dict(x=x, y=y, a=a, b=b, t=t, g=g))
    # pistas que salen del chip en abanico, con codos de 45°
    for q in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][q]; g = lambda u, v: p(u * c - v * s, u * s + v * c)
        for i in range(13):
            v = -.72 + .12 * i; d = v * .92; L1 = 1.02 + .13 * abs(i - 6) * .9; fin = 2.62 - .30 * (abs(i - 6) / 6) ** 2; P = [g(.9, v), g(L1, v), g(L1 + abs(d), v + d), g(max(L1 + abs(d) + .05, fin), v + d)]; cv2.polylines(pis, [np.int32(P)], False, 255, 11, cv2.LINE_AA)
            for e in (P[-1], P[0]): cv2.circle(oro, e, 15, 255, -1, cv2.LINE_AA); cv2.circle(oro, e, 6, 0, -1, cv2.LINE_AA)
    for i in range(72):                                     # corona de taladros
        a = 2 * math.pi * i / 72; e = p(2.80 * math.cos(a), 2.80 * math.sin(a)); cv2.circle(oro, e, 13, 255, -1, cv2.LINE_AA); cv2.circle(oro, e, 6, 0, -1, cv2.LINE_AA)
    cv2.circle(pis, p(0, 0), int(2.68 * k), 255, 5, cv2.LINE_AA); cv2.circle(pis, p(0, 0), int(2.92 * k), 255, 5, cv2.LINE_AA)
    # componentes en orden, simétricos
    for q in range(4):
        a0 = math.pi / 2 * q + math.pi / 4
        for j, (rr, m, w, h) in enumerate(((1.62, 5, .20, .11), (2.02, 6, .24, .13), (2.42, 4, .16, .09))):
            for i in range(m): a = a0 + (i - (m - 1) / 2) * (.27 / rr); caja(rr * math.cos(a), rr * math.sin(a), w, h, j % 3, math.degrees(a) + 90)
    for q, (w, h, t) in enumerate(((.62, .46, 3), (.50, .50, 4), (.62, .46, 5), (.44, .44, 4))): a = math.pi / 2 * q; caja(1.98 * math.cos(a), 1.98 * math.sin(a), w, h, t, math.degrees(a) + 90)
    for c in C:                                             # almohadillas debajo de cada uno
        a = math.radians(c['g']); u = np.array([math.cos(a), math.sin(a)]); v = np.array([-u[1], u[0]]); w, h = c['a'] + .07, c['b'] + .05; q = np.array([c['x'], c['y']]); cv2.fillPoly(oro, [np.int32([p(*(q + u * i * w / 2 + v * j * h / 2)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])], 255, cv2.LINE_AA)
    cv2.rectangle(bl, p(-1.0, 1.0), p(1.0, -1.0), 255, 5, cv2.LINE_AA); cv2.circle(bl, p(-1.06, 1.06), 9, 255, -1, cv2.LINE_AA)
    f = lambda m: (m / 255.)[..., None]; base = np.array([.006, .058, .050]); tr = np.array([.018, .125, .100]); go = np.array([1., .72, .30]); w = np.array([.82, .86, .84]); u = cv2.GaussianBlur(r.standard_normal((n, n)).astype(np.float32), (0, 0), 1.2)[..., None] * .012
    A = base * (1 + u); A = A * (1 - f(pis)) + tr * f(pis); A = A * (1 - f(bl)) + w * f(bl); A = A * (1 - f(oro)) + go * f(oro); guarda('placa_r', np.clip(A, 0, 1) ** (1 / 2.2)); M = np.zeros((n, n, 3)); M[..., 0] = oro / 255.; M[..., 1] = np.maximum(oro, pis) / 255.; guarda('placa_r_m', M); json.dump(C, open(T + '/placa_r.json', 'w')); print('placa', len(C), 'componentes')


def ruedas():
    """Rueda de un contador mecánico: 0–9 en vertical, blanco sobre negro."""
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype(R + '/../../engine/fonts/impact.ttf', 236); im = Image.new('RGB', (256, 2560), (9, 10, 13)); d = ImageDraw.Draw(im); [d.text((128, 128 + 256 * i), str(i), font=f, fill=(238, 238, 232), anchor='mm') for i in range(10)]; im.save(T + '/rueda.png'); print('rueda')
    for n, s in (('punto', '.'), ('ese', 's')): im = Image.new('RGB', (256, 256), (9, 10, 13)); ImageDraw.Draw(im).text((128, 128 if n == 'ese' else 100), s, font=f, fill=(238, 238, 232), anchor='mm'); im.save(f'{T}/{n}.png')


if __name__ == '__main__': placa(); ruedas()
