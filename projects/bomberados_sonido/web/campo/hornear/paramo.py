# EL PÁRAMO Y LA LADERA: color (tierra clara, pasto seco, tomillares, cárcavas, rodadas) con las sombras de las matas, y dónde está cada mata. Y LAS SIERRAS (sierras.rgba, de sierras.c). uso: python3 paramo.py altura.f32 sierras.f32 [muestra.jpg]
import numpy as np, cv2, sys, os, json
from scipy import ndimage as nd
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); N = 1360; a = np.fromfile(sys.argv[1], np.float32); H = a[:N * N].reshape(N, N); B = a[N * N:N * N + N]; F = a[N * N + N:]; rng = np.random.default_rng(8)
def ru(a, sd, b=None): b = b or a; g = np.random.default_rng(sd).random((b + 8, a + 8), np.float32); return (cv2.resize(g, None, fx=N / a, fy=N / b, interpolation=cv2.INTER_CUBIC)[int(4 * N / b):int(4 * N / b) + N, int(4 * N / a):int(4 * N / a) + N] - .5) * 2
fr = lambda a, sd: ru(a, sd) + .55 * ru(a * 2, sd + 1) + .32 * ru(a * 4, sd + 2) + .2 * ru(a * 9, sd + 3)
def sm(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
z, x = np.mgrid[0:N, 0:N].astype(np.float32); x = -430 + (x + .5) / 2; z = -340 + (z + .5) / 2; u = (x - B[:, None]) / F[:, None]; lad = sm(-.03, .10, u) * sm(1.02, .90, u)
gy, gx = np.gradient(cv2.GaussianBlur(H, (0, 0), 1.2), .5); lap = cv2.GaussianBlur(H, (0, 0), 7) - cv2.GaussianBlur(H, (0, 0), 1.5); pen = np.hypot(gx, gy)
c3 = lambda *q: np.array(q, np.float32) / 255; mez = lambda c, d, k: c * (1 - k[..., None]) + d * k[..., None]
A1, A2, A3 = fr(9, 1), fr(26, 11), fr(90, 21); col = np.ones((N, N, 3), np.float32) * c3(186, 158, 116); col = mez(col, c3(196, 176, 128), sm(-.1, .7, A1 + .4 * A2)); col = mez(col, c3(152, 138, 88), .75 * sm(.05, .8, A2 + .3 * A3 - .3 * A1)); col = mez(col, c3(206, 186, 152), .8 * sm(.35, .9, A3 + .5 * A2 - .5 * A1))
tie = mez(np.ones((N, N, 3), np.float32) * c3(200, 172, 132), c3(178, 134, 98), sm(-.1, .6, np.sin(H * 1.15 + .8 * A1) * .6 + .5 * A2)); tie = mez(tie, c3(220, 206, 180), .7 * sm(.2, .8, np.sin(H * .62 + 1.2 + .5 * A1) + .35 * A3)); mat = np.ones((N, N, 3), np.float32) * c3(146, 134, 88)
cu = np.clip(lap / .55, -1, 1); veg = sm(-.15, .55, -.9 * cu + .55 * A2 + .35 * A3 + .25 - .5 * sm(.35, .9, pen)); col = mez(col, mez(tie, mat, veg), lad); col *= (1 - .34 * np.clip(cu, 0, 1) * lad + .20 * np.clip(-cu, 0, 1) * lad)[..., None]
pie = sm(.80, .97, u) * sm(1.05, .99, u); col = mez(col, c3(196, 172, 122), .6 * pie)
# el borde: caliza blanca que asoma
col = mez(col, c3(214, 204, 182), .85 * sm(.45, .95, A3 + .5 * A2 + .35) * sm(-.05, .0, u) * sm(.12, .05, u))
# la pista de tierra que llega hasta el camión, con sus rodadas
cz = -4.05 + 26 * sm(20, 210, -x) * np.sin((-x - 20) / 74) - 30 * sm(120, 420, -x); d = np.abs(z - cz); k = sm(2.1, 1.3, d + .35 * A3) * sm(9, 3, x) ; col = mez(col, c3(208, 184, 146), .90 * k); r = sm(.42, .16, np.abs(d - .92)); col = mez(col, c3(222, 204, 170), .7 * r * sm(8, 2, x)); col = mez(col, c3(160, 144, 92), .45 * sm(.4, .1, d) * sm(-6, -12, x))
d2 = np.hypot((x + 2) / 9, (z + 3) / 6); col = mez(col, c3(204, 180, 142), .55 * sm(1.1, .5, d2 + .3 * A3))
# senderos de ovejas en la ladera
sen = np.abs(np.sin(H * 1.9 + 1.2 * A1)); col = mez(col, c3(208, 186, 148), .35 * lad * sm(.12, .03, sen) * sm(.2, .5, A2 + .3))
# la sombra que se echa el terreno con el sol bajo (de lado): cárcavas y borde
sol = np.ones((N, N), np.float32)
for q in (1.5, 3, 5, 8, 12, 17, 24, 33, 45, 60, 80): hh = cv2.warpAffine(H, np.float32([[1, 0, 2 * q * .525], [0, 1, -2 * q * .851]]), (N, N), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) - (H + .346 * q); sol = np.minimum(sol, 1 - sm(-.12 - .01 * q, .12 + .01 * q, hh))
sol = cv2.GaussianBlur(sol, (0, 0), .8)[..., None]; col = col * (sol + (1 - sol) * np.array([.74, .78, .86], np.float32))
PL = []; at = lambda im, px, pz: im[np.clip(((pz + 340) * 2).astype(int), 0, N - 1), np.clip(((px + 430) * 2).astype(int), 0, N - 1)]
def mete(n, f, tip, h0, h1, rmin):
    px, pz = -425 + rng.random(n) * 670, -335 + rng.random(n) * 670; k = (rng.random(n) < f(px, pz)) & (np.hypot(px, pz) > rmin) & (np.abs(pz - 1.5) > 6) & (at(d, px, pz) > 3.0) & (at(u, px, pz) < 1.0); px, pz = px[k], pz[k]; m = len(px); h = h0 + (h1 - h0) * rng.random(m) ** 1.8
    for t, p, q, s in zip(rng.integers(tip[0], tip[1], m), px, pz, h): PL.append([int(t), round(float(p), 1), round(float(q), 1), round(float(s), 2)])
mete(21000, lambda p, q: (.06 + .40 * at(sm(-.1, .7, A2 + .4 * A3), p, q)) * (1 - .45 * at(lad, p, q)) + .5 * at(lad * veg, p, q), (11, 14), .35, .95, 46)
mete(3200, lambda p, q: .05 + .32 * at(sm(.1, .7, A1), p, q) * (np.abs(q) > 34), (0, 5), 1.6, 5.2, 62)
print(len(PL), 'matas y carrascas'); S = 4; im = np.zeros((N * 2, N * 2), np.uint8)
for t, px, pz, h in PL: w = (1.15 if t < 5 else 1.5) * h / 2; cx, cz2 = px + 1.52 * h * .42, pz - 2.46 * h * .42; cv2.ellipse(im, (int((cx + 430) * 4 * 16), int((cz2 + 340) * 4 * 16)), (int((w * .75 + h * 1.0) * 64), int(w * .78 * 64)), -58.3, 0, 360, 255, -1, cv2.LINE_AA, 4)
im = cv2.GaussianBlur(im, (0, 0), .9).astype(np.float32) / 255; col = cv2.resize(col, (N * 2, N * 2), interpolation=cv2.INTER_CUBIC); g = np.random.default_rng(4).normal(0, 1, (N * 2, N * 2)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), 1.0) * 3.5; g2 = cv2.GaussianBlur(np.random.default_rng(5).normal(0, 1, (N * 2, N * 2)).astype(np.float32), (0, 0), 2.6) * 9
col *= (1 + .035 * g + .04 * g2)[..., None] * (1 - im[..., None] * np.array([.72, .66, .52], np.float32)); md = col.mean((0, 1)); col = np.clip(md * .80 + (col - md) * 1.18, .02, 1); cv2.imwrite(O + '/paramo.webp', (np.clip(col, 0, 1) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 78])
# ---- las sierras: 3 filas de 4096 × 340
s = np.fromfile(sys.argv[2], np.float32).reshape(-1, 4096, 4); c = np.clip(s[..., :3] / 1.35, 0, 1); al = s[..., 3]; m = al > .5; i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); c = np.where(m[..., None], c, c[i[0], i[1]]); g = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); q = (np.dstack([g[..., ::-1], al]) * 255).astype(np.uint8); cv2.imwrite(O + '/sierras.webp', q, [cv2.IMWRITE_WEBP_QUALITY, 82])
h = s.shape[0] // 3; e = lambda k: ((k * h + 1) / (3 * h), ((k + 1) * h - 1) / (3 * h)); json.dump({'plantas': PL, 'sierras': [[6400, -46, 74, *e(0)], [9200, -60, 380, *e(1)], [13600, -90, 830, *e(2)]]}, open(O + '/paramo.json', 'w'), separators=(',', ':'))
if len(sys.argv) > 3: cv2.imwrite(sys.argv[3], cv2.resize((np.clip(col, 0, 1) * 255).astype(np.uint8)[..., ::-1], (1360, 1360), interpolation=cv2.INTER_AREA)); al = al[..., None]; cv2.imwrite(sys.argv[3].replace('.jpg', '_s.jpg'), cv2.resize((g[..., ::-1] * al * 255 + np.array([225, 210, 195]) * (1 - al)).astype(np.uint8), (2048, 510), interpolation=cv2.INTER_AREA))
