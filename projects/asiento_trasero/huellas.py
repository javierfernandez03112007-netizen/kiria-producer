"""«Asiento trasero 2» · HUELLAS de barro de pies descalzos, vistas desde arriba (plano XY del coche): entran por la puerta de atrás y no sale ninguna.
Cada pisada se dibuja con formas (talón, borde de fuera, almohadilla y cinco dedos) y luego barro de verdad: grumos, rebaba, grietas y salpicaduras.
Uso: /opt/vis/bin/python huellas.py   → out/cap2/huellas.png (R = cuánto barro hay, G = grosor para el relieve, B = lo mojado de alrededor)   y  huellas_vista.jpg"""
import math, os
import cv2
import numpy as np
RAIZ = os.path.dirname(os.path.abspath(__file__)); X0, X1, Y0, Y1, PPM = -2.30, -.10, -.15, 1.15, 1500      # zona del suelo (metros) y píxeles por metro
W, H = int((X1 - X0) * PPM), int((Y1 - Y0) * PPM); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# (x, y del centro del pie, hacia dónde apuntan los dedos en grados [0 = hacia dentro del coche, −90 = hacia el morro], pie, cuánto barro, cuánto lo ha lavado la lluvia)
PASOS = [(-2.176, .930, -29, 'd', .92, .42), (-1.758, .880, -19, 'i', .95, .36), (-1.445, .612, -28, 'd', 1., .30), (-1.045, .565, -16, 'i', 1., .22), (-.80, .335, -4, 'd', 1., .06), (-.475, .345, -7, 'i', 1., 0.), (-.405, .185, -14, 'd', 1., 0.)]


def ruido(n, semilla, esc, oct=4):
    r = np.random.default_rng(semilla); o = np.zeros((n, n), np.float32); a = 1.; s = 0.
    for _ in range(oct): k = max(2, int(n / esc) + 2); q = cv2.resize(r.random((k, k)).astype(np.float32), (n, n), interpolation=cv2.INTER_CUBIC); o += q * a; s += a; a *= .5; esc /= 2.1
    return o / s


def pie(n, lado, semilla):
    """Una pisada de 23,5 cm centrada en un cuadrado de n píxeles (dedos hacia +x). Devuelve la presión (≥ 0 dentro)."""
    c = np.arange(n) - n / 2; X, Y = np.meshgrid(c, c); cm = PPM / 100.; u, v = X / cm, -Y / cm * (1 if lado == 'i' else -1)          # u: hacia los dedos · v: hacia fuera del pie (+) — en cm
    w1 = (cv2.resize(np.random.default_rng(semilla + 50).random((7, 7)).astype(np.float32), (n, n), interpolation=cv2.INTER_CUBIC) - .5) * .7; u, v = u + w1, v + w1.T[::-1]          # ninguna pisada es igual a otra
    # contorno de la planta por secciones: (u, borde de dentro, borde de fuera)
    P = np.array([(-11.7, .2, .4), (-11.2, -1.5, 1.7), (-10., -2.45, 2.55), (-8.4, -2.75, 2.8), (-6.6, -2.3, 2.8), (-4.6, -.9, 2.85), (-2.4, .15, 3.05), (-.4, .1, 3.4), (1.4, -1.0, 3.9), (3.0, -3.0, 4.3), (4.6, -4.15, 4.45), (6.2, -4.3, 4.1), (7.3, -3.7, 3.0), (8.0, -2.3, 1.2), (8.25, -.9, -.5)])
    a, b = np.interp(u, P[:, 0], P[:, 1]), np.interp(u, P[:, 0], P[:, 2]); m = np.minimum(np.minimum(v - a, b - v), np.minimum(u + 11.8, 8.3 - u)) / 2.6; m = cv2.GaussianBlur(np.maximum(m, -1.).astype(np.float32), (0, 0), .22 * cm)
    for u0, v0, la, an, g in ((10.35, -3.05, 1.75, 1.30, .10), (11.05, -.85, 1.12, .86, .02), (10.55, .95, 1.02, .80, -.08), (9.75, 2.50, .95, .76, -.18), (8.65, 3.80, .90, .78, -.30)):
        p, q = (u - u0) * math.cos(g) + (v - v0) * math.sin(g), -(u - u0) * math.sin(g) + (v - v0) * math.cos(g); m = np.maximum(m, (1 - np.hypot(p / la, q / an)) * .45)
    return m


def crestas(n, semilla, esc, k=5.):
    """Las nervaduras que deja el barro al despegarse la piel: líneas finas que se ramifican."""
    a = ruido(n, semilla, esc, 3); b = ruido(n, semilla + 1, esc * .55, 2); return np.maximum((1 - np.abs(a - .5) * 2.6).clip(0, 1) ** k, .8 * (1 - np.abs(b - .5) * 2.6).clip(0, 1) ** (k + 1))


def sello(lado, semilla, barro, lava):
    n = int(.36 * PPM); m = pie(n, lado, semilla); f, g, h, z = ruido(n, semilla, 60), ruido(n, semilla + 1, 15), ruido(n, semilla + 2, 150, 4), ruido(n, semilla + 4, 5, 2); borde = m + (f - .5) * .20 + (g - .5) * .17 + (z - .5) * .06; cr = crestas(n, semilla + 20, 26)
    dentro = ss(-.015, .035, borde); reb = np.exp(-((borde - .05) / .045) ** 2)                                                  # el peso escurre el barro hacia los bordes: rebaba gorda fuera, película fina en el centro
    gr = dentro * (.16 + .85 * reb * ss(.30, .62, f) + .42 * cr * (1 - .45 * ss(.2, .6, m)) + .55 * np.clip(h - .52, 0, 1) * 4 * (.4 + g)); gr = np.clip(gr, 0, 1.4)
    a = dentro * ss(.10, .34, gr + (g - .5) * .55 + (z - .5) * .45 + .05); a = np.maximum(a, dentro * (.34 + .30 * f))              # donde queda poco, la alfombrilla se transparenta
    r = np.random.default_rng(semilla + 9); s = np.zeros((n, n), np.float32)
    for _ in range(90):                                       # salpicaduras: casi todas junto al borde
        an, d = r.uniform(0, 2 * math.pi), r.uniform(.2, 1) ** .7 * n * .47; k = max(1, r.exponential(1.7)); cv2.ellipse(s, (int(n / 2 + d * math.cos(an) * 1.0), int(n / 2 + d * math.sin(an) * .62)), (int(max(1, k * r.uniform(.8, 1.6))), int(max(1, k))), r.uniform(0, 180), 0, 360, float(r.uniform(.4, 1.)), -1, cv2.LINE_AA)
    s *= (m < -.04); a = np.maximum(a, s); gr = np.maximum(gr, s * .8)
    arr = np.zeros((n, n), np.float32); M = np.float32([[1, 0, -.045 * PPM], [0, 1, 0]]); q = np.clip(m * 3, 0, 1) * (ruido(n, semilla + 6, 9, 2) > .56)          # el pie resbala un poco hacia atrás al apoyar: arrastre de rayas finas
    for k in np.linspace(0, 1, 12): arr = np.maximum(arr, cv2.warpAffine(q.astype(np.float32), np.float32([[1, 0, M[0, 2] * k], [0, 1, 0]]), (n, n)) * (1 - k) * .42)
    a = np.maximum(a, arr * (m < 0)); gr = np.maximum(gr, arr * .25)
    if lava: q = ss(.30, .30 + .55 * (1 - lava), ruido(n, semilla + 3, 38)); b = cv2.GaussianBlur(a, (0, 0), 3 + 8 * lava); a = (a * (1 - lava) + b * lava) * (1 - lava * .55 * q); gr = cv2.GaussianBlur(gr, (0, 0), 2 + 4 * lava) * (1 - lava * .6)
    ag = m + (ruido(n, semilla + 7, 90, 4) - .5) * .55; moj = cv2.GaussianBlur(ss(-.42, -.30, ag), (0, 0), 5.); return [np.clip(z_ * barro, 0, 1.4).astype(np.float32) for z_ in (a, gr, moj)]          # y un cerco de agua sucia alrededor


def sello_suelo(lado, semilla, barro, lava):
    """Las del asfalto: lavadas por la lluvia, sin nervaduras."""
    n = int(.36 * PPM); m = pie(n, lado, semilla); f, g, h = ruido(n, semilla, 60), ruido(n, semilla + 1, 15), ruido(n, semilla + 2, 170, 3); borde = m + (f - .5) * .16 + (g - .5) * .10
    a = ss(-.01, .07, borde) * (1 - .70 * ss(.52, .70, h) * ss(.12, .5, m)) * (.62 + .55 * f)                                    # barro: falta en algún hueco, como cuando se pega al pie
    reb = np.exp(-((borde - .035) / .035) ** 2) * .8; gr = np.clip(a * (.35 + .8 * g) + reb * ss(.35, .6, f), 0, 1.4)            # rebaba en el borde: el barro que se escapa por los lados
    r = np.random.default_rng(semilla + 9); s = np.zeros((n, n), np.float32)
    for _ in range(70):                                       # salpicaduras
        an, d = r.uniform(0, 2 * math.pi), r.uniform(.2, 1) ** .7 * n * .47; cv2.circle(s, (int(n / 2 + d * math.cos(an) * 1.0), int(n / 2 + d * math.sin(an) * .62)), int(max(1, r.exponential(2.0))), float(r.uniform(.4, 1.)), -1, cv2.LINE_AA)
    s *= (m < -.04); a = np.maximum(a, s); gr = np.maximum(gr, s * .8)
    if lava: q = ss(.30, .30 + .55 * (1 - lava), ruido(n, semilla + 3, 38)); b = cv2.GaussianBlur(a, (0, 0), 3 + 8 * lava); a = (a * (1 - lava) + b * lava) * (1 - lava * .55 * q); gr = cv2.GaussianBlur(gr, (0, 0), 2 + 4 * lava) * (1 - lava * .6)
    moj = cv2.GaussianBlur((m > -.25).astype(np.float32), (0, 0), n * .035); return [np.clip(z * barro, 0, 1.4).astype(np.float32) for z in (a, gr, moj)]


def main():
    L = np.zeros((H, W, 3), np.float32)
    for i, (x, y, an, lado, barro, lava) in enumerate(PASOS):
        S = (sello if x > -.9 else sello_suelo)(lado, 40 + 11 * i, barro, lava); n = S[0].shape[0]; cx, cy = (x - X0) * PPM, (Y1 - y) * PPM; M = cv2.getRotationMatrix2D((n / 2, n / 2), an, 1.); M[:, 2] += (cx - n / 2, cy - n / 2)
        for c in range(3): L[..., c] = np.maximum(L[..., c], cv2.warpAffine(S[c], M, (W, H), flags=cv2.INTER_LINEAR))
    # gotas de barro sueltas a lo largo del camino y un arrastre en el umbral
    r = np.random.default_rng(3)
    for _ in range(420): x = r.uniform(-2.25, -.2); y = np.interp(x, [-2.2, -1.0, -.8, -.3], [.98, .50, .36, .27]) + r.normal(0, .085); q = float(r.uniform(.3, .9)); c = (int((x - X0) * PPM), int((Y1 - y) * PPM)); k = int(max(1, r.exponential(2.2))); cv2.circle(L, c, k, (q, q * .8, q * .5), -1, cv2.LINE_AA)
    os.makedirs(os.path.join(RAIZ, 'out', 'cap2'), exist_ok=True); cv2.imwrite(os.path.join(RAIZ, 'out', 'cap2', 'huellas.png'), (np.clip(L[..., ::-1] / 1.4, 0, 1) * 65535).astype(np.uint16))
    f = np.array([.35, .36, .37]); b = np.array([.16, .25, .36]); a = np.clip(L[..., :1], 0, 1); v = f * (1 - .35 * np.clip(L[..., 2:], 0, 1)) * (1 - a) + b * a * (.7 + .6 * np.clip(L[..., 1:2], 0, 1)); cv2.imwrite(os.path.join(RAIZ, 'out', 'cap2', 'huellas_vista.jpg'), cv2.resize((v.clip(0, 1) * 255).astype(np.uint8), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))
    print('huellas', W, H)


if __name__ == '__main__': main()
