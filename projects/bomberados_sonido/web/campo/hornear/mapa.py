# EL MAPA de la llanura: parcelas, caminos, carretera, arroyo, árboles y sus sombras. Salida en web/campo/: color.webp (4096²), lindes.png (2048²: distancia a camino, linde y carretera), tipo.png (2048²: cultivo, dirección, azar) y plantas.json
# uso: nice python3 web/campo/hornear/mapa.py
import numpy as np, cv2, json, os, math
cv2.setNumThreads(2); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); rng = np.random.default_rng(11)
X0, Z0, L, N = 60.0, -1720.0, 3440.0, 4096; M = L / N
def ruido(n, seed, oct=1):                                         # ruido suave que se repite, n × n
    r = np.random.default_rng(seed); s = np.zeros((1024, 1024), np.float32); a = 1; t = 0
    for o in range(oct):
        k = n << o; g = r.random((k, k), dtype=np.float32); g = np.pad(g, 3, mode='wrap'); q = 1024 // k if k <= 1024 else 1
        if k > 1024: break
        b = cv2.resize(g, None, fx=q, fy=q, interpolation=cv2.INTER_CUBIC)[3 * q:3 * q + 1024, 3 * q:3 * q + 1024]; s += a * b; t += a; a *= 0.55
    return (s / t - 0.5) * 2
RB = ruido(8, 1, 7); RA = ruido(32, 2, 5); RC = ruido(8, 3, 6)
def tex(T, u, v): return cv2.remap(T, (np.mod(u, 1) * 1023).astype(np.float32), (np.mod(v, 1) * 1023).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
def sm(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def warp(x, z):                                                    # las lindes no son rectas del todo; junto a la tubería, sí
    k = sm(85, 330, np.abs(z)); return k * (26 * np.sin(z / 211 + 0.7) * np.cos(x / 390) + 9 * np.sin(z / 83 + x / 130)), k * (30 * np.sin(x / 262 + 1.9) * np.cos(z / 510) + 9 * np.sin(x / 97 - z / 140))
def inv(x, z):
    a, b = x.copy(), z.copy()
    for _ in range(5): u, v = warp(a, b); a, b = x - u, z - v
    return a, b
# --------------------------------------------------------------- las parcelas: se parte el llano una y otra vez
def corta(P, p, d):
    s = [(q[0] - p[0]) * d[1] - (q[1] - p[1]) * d[0] for q in P]; A, B, I = [], [], []
    for i in range(len(P)):
        a, b, u, v = P[i], P[(i + 1) % len(P)], s[i], s[(i + 1) % len(P)]
        (A if u >= 0 else B).append(a)
        if (u >= 0) != (v >= 0): k = u / (u - v); q = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); A.append(q); B.append(q); I.append(q)
    return A, B, I
def area(P): return abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))) / 2
def ejes(P):
    r = cv2.minAreaRect(np.array(P, np.float32)); b = cv2.boxPoints(r); e = [b[1] - b[0], b[2] - b[1]]; l = [np.hypot(*q) for q in e]; i = int(l[1] > l[0]); return r[0], e[i] / max(l[i], 1e-6), l[i], l[1 - i]
HOJAS, CAM, LIN = [], [], []
def parte(P, n, forz=None):
    a = area(P)
    if a < 400: return
    c, d, l, w = ejes(P); meta = rng.choice([9e3, 1.6e4, 2.6e4, 4e4, 6.5e4], p=[.14, .27, .29, .2, .1]) * (0.75 + 0.35 * min(3, c[0] / 1200))
    if forz is not None or (a < meta * 1.45 and l / w < 5.5): HOJAS.append((P, math.atan2(d[1], d[0]), forz)); return
    largo = l / w > rng.uniform(1.25, 3.4); e = np.array([-d[1], d[0]]) if largo else d; an = rng.normal(0, 0.05); e = np.array([e[0] * math.cos(an) - e[1] * math.sin(an), e[0] * math.sin(an) + e[1] * math.cos(an)])
    f = rng.uniform(-0.17, 0.17); p = (c[0] + (d[0] * l if largo else -d[1] * w) * f, c[1] + (d[1] * l if largo else d[0] * w) * f)
    A, B, I = corta(P, p, e)
    if len(I) == 2: (CAM if a > 5.2e5 or (a > 2.2e5 and rng.random() < .45) else LIN).append(I)
    parte(A, n + 1); parte(B, n + 1)
for s in (-1, 1):
    P = [(X0, 0), (X0 + L, 0), (X0 + L, s * 1720), (X0, s * 1720)]; A, B, I = corta(P, (356, 0), (0, 1)); near, far = (A, B) if min(q[0] for q in A) < 100 else (B, A); LIN.append(I)
    a, b, I = corta(near, (0, s * 84), (1, 0)); z1, z2 = (a, b) if max(abs(q[1]) for q in a) < 100 else (b, a); LIN.append(I); parte(z1, 0, 1); parte(z2, 0); parte(far, 0)
print(len(HOJAS), 'parcelas')
lab = np.zeros((N, N), np.int32)
def px(P): return np.round((np.array(P) - [X0, Z0]) / M * 16).astype(np.int32)
for i, (P, *_r) in enumerate(HOJAS): cv2.fillPoly(lab, [px(P)], i + 1, shift=4)
xx, zz = np.meshgrid((np.arange(N, dtype=np.float32) + .5) * M + X0, (np.arange(N, dtype=np.float32) + .5) * M + Z0)
q = 4; xi, zi = inv(xx[::q, ::q], zz[::q, ::q]); mx_ = cv2.resize((xi - X0) / M, (N, N)).astype(np.float32); mz_ = cv2.resize((zi - Z0) / M, (N, N)).astype(np.float32)
lab = cv2.remap(lab.astype(np.float32), mx_, mz_, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE).astype(np.int32); lab = np.maximum(lab, 1) - 1
def linea(im, P, g=1):
    P = np.array(P, np.float64); Q = np.concatenate([np.linspace(P[i], P[i + 1], max(2, int(np.hypot(*(P[i + 1] - P[i])) / 6))) for i in range(len(P) - 1)]); u, v = warp(Q[:, 0], Q[:, 1]); cv2.polylines(im, [px(np.stack([Q[:, 0] + u, Q[:, 1] + v], 1))], False, 0, g, cv2.LINE_8, 4)
def dist(S, w=True):
    im = np.full((N, N), 255, np.uint8)
    for P in S:
        if w: linea(im, P)
        else: cv2.polylines(im, [px(P)], False, 0, 1, cv2.LINE_8, 4)
    return cv2.GaussianBlur(cv2.distanceTransform(im, cv2.DIST_L2, 5) * M, (0, 0), 1.6)
def suave(P, n=40):                                                # Catmull-Rom
    P = np.array(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = P[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-2]])
CARR = suave([(330, 1760), (560, 1180), (980, 800), (1420, 560), (1760, 330), (1935, 170), (1990, 150)]); CARR2 = suave([(2205, -30), (2330, -120), (2560, -240), (2900, -330), (3300, -430), (3560, -540)])
RIO = suave([(470, -1760), (600, -1250), (560, -900), (720, -620), (930, -430), (1000, -230), (1130, -60), (1190, 60), (1330, 210), (1350, 420), (1520, 700), (1800, 860), (2050, 1150), (2300, 1760)])
dC, dL, dA, dR = dist(CAM), dist(LIN + CAM), dist([CARR, CARR2], False), dist([RIO], False)
# --------------------------------------------------------------- qué se cultiva en cada una
n = len(HOJAS); T = rng.choice(7, n, p=[.36, .19, .19, .12, .055, .06, .025]); DIR = np.array([h[1] % math.pi for h in HOJAS]); AZ = rng.random(n); C0 = np.array([np.mean(h[0], 0) for h in HOJAS])
for i, h in enumerate(HOJAS):
    if h[2]: T[i] = 1; DIR[i] = 0.16 if C0[i][1] > 0 else math.pi - .11
    elif abs(C0[i][1]) < 130 and T[i] in (4, 5): T[i] = 0 if C0[i][0] < 900 else 2
    elif C0[i][0] < 620 and abs(C0[i][1]) < 330 and T[i] in (3, 6): T[i] = [0, 1, 2][i % 3]
srgb = lambda c: np.array(c, np.float32) / 255
BASE = [[(212, 178, 104), (198, 160, 86), (222, 192, 124)], [(214, 186, 128), (203, 172, 112), (222, 198, 146)], [(158, 112, 80), (142, 98, 70), (176, 136, 100)], [(112, 128, 58), (92, 116, 52), (138, 140, 74)], [(168, 126, 92), (176, 140, 104), (158, 114, 80)], [(182, 142, 104), (170, 128, 90), (190, 154, 116)], [(160, 146, 96), (150, 138, 90), (172, 152, 108)]]
COL = np.zeros((n, 3), np.float32)
for i in range(n): w = rng.dirichlet([1, 1, 1]); COL[i] = sum(w[k] * srgb(BASE[T[i]][k]) for k in range(3)) * rng.uniform(.90, 1.06) * [.84, .74, .86, .86, .88, .86, .84][T[i]]
tip, th, az = T[lab].astype(np.uint8), DIR[lab].astype(np.float32), AZ[lab].astype(np.float32); col = COL[lab]
a = xx * np.cos(th) + zz * np.sin(th); b = -xx * np.sin(th) + zz * np.cos(th)
# media parcela de cereal, ya segada
half = (tip == 0) & (az > .72) & (b - (-C0[lab][..., 0] * np.sin(th) + C0[lab][..., 1] * np.cos(th)) > 8 * np.sin(a / 60)) & (np.abs(zz) > 60); tip[half] = 1; col[half] = srgb((214, 190, 136))
m1 = tex(RB, xx / 1300, zz / 1300); m2 = tex(RA, xx / 700, zz / 700); m3 = tex(RC, xx / 260 + .3, zz / 260); st = tex(RA, a / 2600, b / 210); st2 = tex(RA, a / 900 + .4, b / 60)
lum = 1 + .10 * m1 + .08 * m2 + .05 * m3
is_ = [(tip == k).astype(np.float32) for k in range(7)]
lum += is_[0] * (.07 * st + .04 * st2) + is_[1] * (.05 * st + .05 * st2) + is_[2] * (.10 * st + .07 * st2) + is_[3] * (.09 * st + .06 * st2)
cab = sm(17, 13, np.minimum(dL, dC))                                # cabeceras: la máquina da la vuelta
paso = b / 6.6; fr = np.abs(paso - np.floor(paso) - .5) * 6.6; alt = np.where(np.floor(paso) % 2 > 0, 1, -1)
lum += is_[1] * (1 - cab) * (.035 * alt + .075 * sm(1.1, .35, fr) * (az > .35))
lum -= is_[2] * (1 - cab) * .05 * sm(.8, .2, np.abs(b / 9 - np.floor(b / 9) - .5) * 9) + cab * .05
col = col * lum[..., None]
manch = .75 * sm(-.05, .85, m2 + .45 * m3 + .25 * st2) * is_[2]; col = col * (1 - .55 * manch[..., None]) + srgb((198, 172, 138)) * .55 * manch[..., None]              # corros blanquecinos de caliza
hum = .8 * sm(.0, .85, m1 - .5 * m2 + .3 * st2) * is_[0]; col = col * (1 - .5 * hum[..., None]) + srgb((168, 158, 84)) * .5 * hum[..., None]                      # vaguadas donde aún verdea
bald = .8 * sm(.2, .8, m3 + .4 * m2) * is_[3]; col = col * (1 - .5 * bald[..., None]) + srgb((160, 134, 92)) * .5 * bald[..., None]
hr = sm(26, 9, dR + 5 * m3); col = col * (1 - hr[..., None]) + srgb((96, 104, 52)) * (1 + .25 * m3)[..., None] * hr[..., None]; agua = sm(2.4, 1.2, dR); col = col * (1 - agua[..., None]) + srgb((58, 66, 48)) * agua[..., None]
# --------------------------------------------------------------- las plantas: [tipo, x, z, altura]   tipos: 0-4 encina · 5-7 chopo · 8-10 olivo · 11-13 zarza · 14-15 almendro/árbol de linde
PL = []; at = lambda im, x, z: im[np.clip(((z - Z0) / M).astype(int), 0, N - 1), np.clip(((x - X0) / M).astype(int), 0, N - 1)]
def casa(x, z):
    k = np.zeros(np.shape(x), bool)
    for cx, cz, _ in [[1180, 62, .3], [830, -122, -.5], [545, 172, 1.1], [1560, -255, .15], [440, -218, -.9]]: k |= np.hypot(x - cx, z - cz) < 31
    for cx, cz, a_, b_ in [[3010, -372, 170, 105], [3270, 640, 130, 80]]: k |= np.hypot((x - cx) / a_, (z - cz) / b_) < 1.05
    return k
def libre(x, z): return ~casa(x, z) & (np.abs(z) > 27) & ~((x < 345) & (np.abs(z) < 84)) & ~((x > 1950) & (x < 2250) & (np.abs(z) < 165)) & (np.abs(z) < 260 + .42 * x)
def mete(x, z, t, h): k = libre(x, z) & (at(dA, x, z) > 6) & (at(dC, x, z) > 3.2); PL.extend([[int(p), round(float(q), 1), round(float(r), 1), round(float(s), 2)] for p, q, r, s in zip(t[k], x[k], z[k], h[k])])
CASAS = [[1180, 62, .3], [830, -122, -.5], [545, 172, 1.1], [1560, -255, .15], [440, -218, -.9]]; PUEBLOS = [[3010, -372, 170, 105], [3270, 640, 130, 80]]
def mete0(): pass
def azar(nn): return X0 + 40 + rng.random(nn) * (L - 60), Z0 + rng.random(nn) * L
x, z = azar(2600); k = (rng.random(2600) < .10 + .5 * (at(m1, x, z) > .22) * (at(tip, x, z) != 2)) & (np.abs(z) > 40); mete(x[k], z[k], rng.integers(0, 5, k.sum()), rng.uniform(4.5, 8.5, k.sum()))
# setos y árboles en las lindes, a tramos
for S, den in ((LIN, 1), (CAM, .8)):
    for P in S:
        P = np.array(P); l = np.hypot(*(P[1] - P[0])); m = int(l / 2.6 * den); u = np.sort(rng.random(m)); f = rng.random() * 9; w = .5 + .5 * np.sin(u * l / 47 + f) + .4 * np.sin(u * l / 17 + 2 * f); lin = rng.random()
        k = w > (.62 if lin < .55 else 1.18); u = u[k]; m = len(u)
        if not m: continue
        q = P[0] + (P[1] - P[0]) * u[:, None]; a_, b_ = warp(q[:, 0], q[:, 1]); nn = np.array([-(P[1] - P[0])[1], (P[1] - P[0])[0]]) / l; o = rng.normal(0, .8, m) + (3.6 if S is CAM else 0) * np.where(rng.random(m) < .5, 1, -1); r = rng.random(m); tr = r < .06
        mete(q[:, 0] + a_ + nn[0] * o, q[:, 1] + b_ + nn[1] * o, np.where(tr, np.where(rng.random(m) < .7, rng.integers(0, 5, m), rng.integers(14, 16, m)), rng.integers(11, 14, m)), np.where(tr, rng.uniform(4, 7.5, m), rng.uniform(1.0, 2.6, m)))
# la ribera
dr = np.diff(RIO, axis=0); s = np.r_[0, np.cumsum(np.hypot(*dr.T))]; m = int(s[-1] / 3.1); u = np.sort(rng.random(m)) * s[-1]; c = np.stack([np.interp(u, s, RIO[:, j]) for j in (0, 1)], 1); d = np.stack([np.interp(u, s, np.gradient(RIO[:, j])) for j in (0, 1)], 1); d /= np.hypot(*d.T)[:, None]; lado = np.where(rng.random(m) < .5, 1, -1); o = lado * (3.6 + np.abs(rng.normal(0, 3, m))); r = rng.random(m); k = (np.abs(c[:, 1]) > 48) & (r < .45 + .55 * (np.sin(u / 61) + .5 * np.sin(u / 23) > -.35)); ch = rng.random(m)
mete((c[:, 0] - d[:, 1] * o)[k], (c[:, 1] + d[:, 0] * o)[k], np.where(ch < .5, rng.integers(5, 8, m), np.where(ch < .62, rng.integers(14, 16, m), rng.integers(11, 14, m)))[k], np.where(ch < .5, rng.uniform(10, 19, m), np.where(ch < .62, rng.uniform(5, 9, m), rng.uniform(1.6, 3.6, m)))[k])
# olivares, a marco de 8,5 m; viñas: cepas de verdad solo cerca
nv = 0
for i, h in enumerate(HOJAS):
    if T[i] not in (4, 5): continue
    p = 8.5 if T[i] == 5 else 3.0
    if T[i] == 4 and (C0[i][0] > 1300): continue
    l = math.sqrt(area(h[0])) * 2.4; g = np.arange(-l / 2, l / 2, p); g2 = np.arange(-l / 2, l / 2, p if T[i] == 5 else 1.5); u, v = np.meshgrid(g2, g); u, v = u.ravel() + rng.normal(0, .25, u.size), v.ravel() + rng.normal(0, .12, u.size); ca, sa = math.cos(DIR[i]), math.sin(DIR[i]); x = C0[i][0] + u * ca - v * sa; z = C0[i][1] + u * sa + v * ca
    k = (x > X0) & (x < X0 + L - 5) & (np.abs(z) < 1700); x, z = x[k], z[k]; k = (at(lab, x, z) == i) & (at(dL, x, z) > 4) & (rng.random(len(x)) < .965); x, z = x[k], z[k]
    if T[i] == 5: mete(x, z, rng.integers(8, 11, len(x)), rng.uniform(3.1, 4.6, len(x)))
    else: mete(x, z, rng.integers(16, 18, len(x)), rng.uniform(1.0, 1.35, len(x))); nv += len(x)
# en la ladera y el páramo no: eso lo pone campo.js
PL = [list(p) for p in PL]; PA_ = np.array(PL); print(len(PL), 'plantas', nv, 'cepas', [int((PA_[:, 0] == i).sum()) for i in range(18)])
# alrededor de las casas, tierra pisada y unos árboles; las pacas del rastrojo
for cx, cz, ro in CASAS:
    d = np.hypot(xx - cx, zz - cz) + 6 * m3 + 3 * np.sin(np.arctan2(zz - cz, xx - cx) * 5); k = sm(33, 24, d); col = col * (1 - k[..., None] * .85) + srgb((196, 170, 130)) * (1 + .12 * m3)[..., None] * k[..., None] * .85; n5 = 9; an = rng.random(n5) * 6.283; PL.extend([[int(t), round(cx + 27 * math.cos(q), 1), round(cz + 27 * math.sin(q), 1), round(float(h), 2)] for t, q, h in zip(rng.choice([0, 3, 5, 6, 14, 15, 14, 12], n5), an, rng.uniform(4.5, 8, n5)) if abs(cz + 27 * math.sin(q)) > 27])
for cx, cz, a_, b_ in PUEBLOS:
    d = np.hypot((xx - cx) / a_, (zz - cz) / b_) + .12 * m3; k = sm(1.1, .9, d); col = col * (1 - k[..., None] * .8) + srgb((188, 168, 136)) * (1 + .12 * m3)[..., None] * k[..., None] * .8; n5 = 70; an, q = rng.random(n5) * 6.283, .25 + .85 * rng.random(n5); PL.extend([[int(t), round(float(cx + a_ * w * math.cos(o)), 1), round(float(cz + b_ * w * math.sin(o)), 1), round(float(h), 2)] for t, o, w, h in zip(rng.choice([0, 1, 14, 15, 5, 7], n5), an, q, rng.uniform(5, 11, n5))])
PACAS = []
for i, h in enumerate(HOJAS):
    if (T[i] != 1 and AZ[i] < .72) or T[i] > 1 or h[2] or C0[i][0] > 1700: continue
    m = int(area(h[0]) / 1300); u, v = (rng.random(m) - .5) * 420, np.round((rng.random(m) - .5) * 420 / 6.6) * 6.6 + rng.normal(0, .4, m); ca, sa = math.cos(DIR[i]), math.sin(DIR[i]); x, z = C0[i][0] + u * ca - v * sa, C0[i][1] + u * sa + v * ca; k = (x > X0) & (np.abs(z) < 700) & libre(x, z); x, z = x[k], z[k]; k = (at(lab, x, z) == i) & (at(dL, x, z) > 6) & (at(tip, x, z) == 1); PACAS.extend([[round(float(p), 1), round(float(q), 1), round(float(DIR[i] + rng.normal(0, .5)), 2)] for p, q in zip(x[k], z[k])])
print(len(PACAS), 'pacas')
# los edificios: [x, z, rumbo, largo (del caballete), ancho, alto del alero, clase]   clases: 0 casa encalada · 1 casa de piedra · 2 nave de chapa · 3 tapia · 4 silo · 5 iglesia · 6 torre
ED = []; pon = lambda cx, cz, ro, u, v, g, l, w, h, k: ED.append([round(cx + u * math.cos(ro) - v * math.sin(ro), 1), round(cz + u * math.sin(ro) + v * math.cos(ro), 1), round(ro + g, 2), l, w, h, k])
for i, (cx, cz, ro) in enumerate(CASAS):
    H2 = math.pi / 2; pon(cx, cz, ro, 0, 0, 0, 17, 8.5, 6.0, i % 2); pon(cx, cz, ro, -13, 4.5, H2, 15, 5.5, 3.1, 1 - i % 2); pon(cx, cz, ro, 11.5, 5.5, H2, 13, 5, 2.9, 1); pon(cx, cz, ro, -1, 13, 0, 24, .45, 2.0, 3)
    if i % 2 == 0: pon(cx, cz, ro, 1, -15.5, .06, 23, 11, 5.4, 2)
    if i in (0, 2, 4): pon(cx, cz, ro, 16, -10, 0, 4, 4, 9, 4)
for j, (cx, cz, a_, b_) in enumerate(PUEBLOS):
    P0 = [(0, 0, 30)]; ED += [[cx, cz, .12, 34, 13, 11, 5], [cx - 17, cz - 6, .12, 6.5, 6.5, 26, 6]] if j == 0 else [[cx, cz, -.2, 20, 9, 7, 5], [cx - 11, cz - 4, -.2, 4.5, 4.5, 15, 6]]; q = 0
    while len(P0) < (96 if j == 0 else 44) and q < 9000:
        q += 1; an, r = rng.random() * 6.283, rng.random() ** .6; x, z = cx + a_ * .95 * r * math.cos(an), cz + b_ * .95 * r * math.sin(an); l, w = rng.uniform(9, 17), rng.uniform(7, 10.5)
        if any(math.hypot(x - cx - p[0], z - cz - p[1]) < (l * .5 + p[2] * .5) * .92 for p in P0): continue
        P0.append((x - cx, z - cz, l)); ED.append([round(x, 1), round(z, 1), round(float(rng.choice([0, math.pi / 2])) + .12 * math.sin(x / 40) + rng.normal(0, .06), 2), round(l, 1), round(w, 1), round(float(rng.choice([3.2, 5.8, 6.2])), 1), int(rng.choice([0, 0, 0, 1]))])
print(len(ED), 'edificios'); SED = np.zeros((N, N), np.uint8)
for x, z, ro, l, w, h, k in ED:
    f = [(x + u * math.cos(ro) - v * math.sin(ro), z + u * math.sin(ro) + v * math.cos(ro)) for u, v in ((-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2))]; ca = [((f[0][0] + f[3][0]) / 2, (f[0][1] + f[3][1]) / 2), ((f[1][0] + f[2][0]) / 2, (f[1][1] + f[2][1]) / 2)]; hc = h + (w * .23 if k in (0, 1, 5) else w * .12 if k in (2, 6) else 0)
    q = cv2.convexHull(px(f + [(a + 1.52 * h, b - 2.46 * h) for a, b in f] + [(a + 1.52 * hc, b - 2.46 * hc) for a, b in ca])); cv2.fillConvexPoly(SED, q, 255, cv2.LINE_AA, 4); PL = np.concatenate([PL, [[11, p[0], p[1], 1.35] for p in PACAS]]); NPAC = len(PACAS)
# sombra de cada una: sol [−0,498, 0,742, 0,449] → la sombra cae hacia +x, −z
ANC = [1.15] * 5 + [.3] * 3 + [1.05] * 3 + [1.5] * 3 + [.95] * 2 + [1.3] * 2; som = np.zeros((N, N), np.uint8)
for t, x, z, h in PL:
    if t > 15: cv2.circle(som, (int((x + 1.0 - X0) / M * 16), int((z - 1.6 - Z0) / M * 16)), int(.75 / M * 16), 120, -1, cv2.LINE_AA, 4); continue
    w = ANC[int(t)] * h / 2; alt = t < 5 or t in (8, 9, 10, 14, 15); cc = .62 if alt else .48; cx, cz = x + 1.52 * h * cc, z - 2.46 * h * cc; cv2.line(som, (int((x - X0) / M * 16), int((z - Z0) / M * 16)), (int((cx - X0) / M * 16), int((cz - Z0) / M * 16)), 255, 1, cv2.LINE_AA, 4) if h > 2.5 else 0; cv2.ellipse(som, (int((cx - X0) / M * 16), int((cz - Z0) / M * 16)), (int(max(.6, (w * .3 + h * (1.02 if alt else 1.36))) / M * 16), int(max(.6, w * .84) / M * 16)), -58.3, 0, 360, 255, -1, cv2.LINE_AA, 4)
som = cv2.GaussianBlur(np.maximum(som, SED), (0, 0), .7).astype(np.float32) / 255; col *= (1 - som[..., None] * np.array([.74, .68, .54], np.float32))
# el escalón del cereal (0,8 m) echa una rayita de sombra sobre el vecino
alto = np.where(tip == 0, .85, np.where(tip == 3, .6, .05)).astype(np.float32); s1 = np.maximum(0, np.maximum(np.roll(np.roll(alto, 1, 1), -1, 0), np.maximum(np.roll(alto, -2, 0), .8 * np.roll(np.roll(alto, 1, 1), -3, 0))) - alto); col *= (1 - .52 * np.clip(s1, 0, 1))[..., None]
cv2.imwrite(OUT + '/color.webp', (np.clip(col, 0, 1) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 78])
e = lambda d: cv2.resize(np.clip(d * 8, 0, 255), (2048, 2048), interpolation=cv2.INTER_AREA).astype(np.uint8)
cv2.imwrite(OUT + '/lindes.png', np.dstack([e(dA), e(dL), e(dC)]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
cv2.imwrite(OUT + '/tipo.png', np.dstack([(az * 255).astype(np.uint8), (np.mod(th, math.pi) / math.pi * 255).astype(np.uint8), tip * 30])[1::2, 1::2], [cv2.IMWRITE_PNG_COMPRESSION, 9])
json.dump({'plantas': [[int(p[0]), round(p[1], 1), round(p[2], 1), round(p[3], 2)] for p in PL.tolist()[:-NPAC]], 'pacas': PACAS, 'edificios': ED, 'rio': [[round(float(c), 1) for c in p] for p in RIO[::8]]}, open(OUT + '/plantas.json', 'w'), separators=(',', ':'))
S = os.environ.get('MUESTRA'); S and cv2.imwrite(S, cv2.resize((np.clip(col, 0, 1) * 255).astype(np.uint8)[..., ::-1], (1400, 1400), interpolation=cv2.INTER_AREA))
