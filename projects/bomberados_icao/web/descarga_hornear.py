# Hornea web/descarga/jirones.png: 16 fichas (4 × 4 de 320 px) de agua rota en el aire, hechas de cientos de miles de gotas con su estela.
# R = espesor (alfa) · G, B = pendiente x, y del espesor (para darle luz aunque la ficha gire). La cabeza, abajo; la cola, arriba.
#   0–3 masa · 4–9 jirón · 10–12 velo · 13–15 salpicadura (sale de abajo hacia arriba y a los lados)
import numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from PIL import Image
import os
N = 320; out = np.zeros((N * 4, N * 4, 3), np.uint8)
def ruido(r, n, f):                                   # ruido suave de f celdas, −1…1
    g = r.normal(size=(f + 3, f + 3)); y, x = np.mgrid[0:n, 0:n] / n * f + 1; return map_coordinates(g, [y, x], order=3)
def pinta(T, x, y, w, s):                             # gotas (x, y en −1…1, y arriba) con peso w y radio s px
    X = (x * 0.5 + 0.5) * N; Y = (0.5 - y * 0.5) * N; m = (X > 1) & (X < N - 2) & (Y > 1) & (Y < N - 2); X, Y, w = X[m], Y[m], w[m]
    i, j = X.astype(int), Y.astype(int); fx, fy = X - i, Y - j; L = np.zeros((N, N))
    for a, b, k in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)): np.add.at(L, (j + b, i + a), w * k)
    T += gf(L, s) if s > 0 else L
def ficha(k):
    r = np.random.default_rng(100 + k); T = np.zeros((N, N)); tipo = 'masa' if k < 4 else 'jiron' if k < 10 else 'velo' if k < 13 else 'salp'
    wx, wy = [sum(ruido(r, N, f) * a for f, a in ((3, .055), (7, .026), (15, .011), (31, .006))) for _ in 'xy']
    def deforma(x, y, g=1.0):                          # cada hebra, con su propio trozo de ruido (y la gota, algo suelta): si no, salen pliegues de tela
        a, b = r.uniform(0, N, 2); c = [((0.5 - y * 0.5) * N + a + r.normal(size=len(x)) * 2.5) % (N - 1), ((x * 0.5 + 0.5) * N + b + r.normal(size=len(x)) * 2.5) % (N - 1)]; return x + g * map_coordinates(wx, c, order=1), y + g * map_coordinates(wy, c, order=1)
    H = {'masa': 80, 'jiron': 60, 'velo': 60, 'salp': 60}[tipo]
    for h in range(H):
        n = int(r.uniform(900, 5000)); s = r.random(n)
        if tipo == 'masa':
            a, q = r.uniform(0, 6.283), np.sqrt(r.random()) * 0.52; x0, y0 = q * np.cos(a), q * np.sin(a) - 0.05; L = r.uniform(0.12, 0.42); dx, dy = 0.5 * x0 + r.normal() * 0.12, 1.0; an = (0.05, 0.13); cae = 0.8
        elif tipo == 'jiron':
            x0 = np.clip(r.normal() * 0.21, -.5, .5); y0 = -0.74 + 1.7 * abs(x0) + abs(r.normal()) * 0.30; L = r.uniform(0.4, 1.35) * (1 - 0.5 * max(0, y0)); dx, dy = 0.25 * x0 + r.normal() * 0.10, 1.0; an = (0.018, 0.13); cae = 1.5
        elif tipo == 'velo':
            x0, y0 = np.clip(r.normal(size=2) * [0.34, 0.36], -.7, .7); y0 -= .25; L = r.uniform(0.5, 1.1); dx, dy = r.normal() * 0.12, 1.0; an = (0.05, 0.20); cae = 1.0
        else:
            a = np.clip(r.normal() * 0.75, -1.45, 1.45); x0, y0 = a * 0.12, -0.72; L = r.uniform(0.45, 1.6) * (1 - 0.22 * abs(a)); dx, dy = np.sin(a), np.cos(a); an = (0.025, 0.12); cae = 0.25
        f = (1 - (1 - s) ** (1 / (1 + cae))) * L; g = f / L; nn = r.normal(size=n)
        # grumos a lo largo: la gota va a borbotones, no en un cono liso
        f += 0.05 * np.sin(g * r.uniform(9, 26) + r.uniform(0, 6)) * L; ab = an[0] + (an[1] - an[0]) * g ** 0.8; cu = r.normal() * 0.22 * g * g
        x = x0 + dx * f + (nn * ab + cu) * dy; y = y0 + dy * f - (nn * ab + cu) * dx + r.normal(size=n) * 0.02
        if tipo == 'salp': y -= 0.32 * (f ** 2) * abs(np.sin(a))
        x, y = deforma(x, y, 1.25 if tipo != 'velo' else 1.0); w = r.pareto(2.2, n) + 0.25; w = np.minimum(w, 9) * (1.1 - 0.8 * g)
        q = r.random(n); c1, c2 = q < 0.62, q > 0.985
        pinta(T, x[c1], y[c1], w[c1], 0.55); pinta(T, x[~c1 & ~c2], y[~c1 & ~c2], w[~c1 & ~c2] * 1.6, 2.2); pinta(T, x[c2], y[c2], w[c2] * 5, 0.95)
        nb = n // 7; e = r.normal(size=(2, nb)) * 0.055; pinta(T, x[:nb] + e[0], y[:nb] + e[1], w[:nb] * 0.55, 0.62)      # llovizna alrededor
    m1 = sum(ruido(r, N, f) * a for f, a in ((9, .35), (20, .30), (44, .28))); T = T * np.exp(0.75 * m1)
    Y, X = np.mgrid[0:N, 0:N] / N * 2 - 1; v = np.clip((1 - np.abs(X)) / 0.16, 0, 1) * np.clip((1 - np.abs(Y)) / 0.14, 0, 1); T *= v * v * (3 - 2 * v)
    q = np.percentile(T[T > T.max() * 0.004], 80); T *= {'masa': 1.9, 'jiron': 1.55, 'velo': 0.62, 'salp': 0.85}[tipo] / q
    A = 1 - np.exp(-T); gx = gy = 0
    for s, p in ((1.2, 0.5), (3.5, 0.9), (9, 1.3), (22, 1.5)):
        b = gf(np.log(T + 0.12), s); d = np.gradient(b); gx = gx - d[1] * p * s; gy = gy + d[0] * p * s      # hacia fuera del bulto; y arriba
    m = np.sqrt(1 + gx * gx + gy * gy); gx, gy = gx / m, gy / m
    return np.stack([A, gx * 0.5 + 0.5, gy * 0.5 + 0.5], -1)
for k in range(16): out[(k // 4) * N:(k // 4 + 1) * N, (k % 4) * N:(k % 4 + 1) * N] = np.round(ficha(k) * 255).clip(0, 255)
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'descarga'); os.makedirs(d, exist_ok=True); im = Image.fromarray(out); im.save(d + '/jirones.webp', lossless=True, method=6)
