"""Dibuja las texturas del móvil (placa, etiquetas, chips, pantalla, iconos) → out/tex/.   /opt/vis/bin/python texturas.py
Todo inventado: sin marcas ni logotipos. placa.json dice dónde va cada componente (lo lee blender/movil.py)."""
import json, math, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)); T = R + '/out/tex'; os.makedirs(T, exist_ok=True); r = np.random.default_rng(7)
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; FN = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FM = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
def f(p, s): return ImageFont.truetype(p, int(s))
def guarda(n, a): Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8)).save(f'{T}/{n}.png')
def ruido(h, w, s, o=4):
    a = 0
    for i in range(o): k = max(2, int(s / 2 ** i)); a = a + cv2.resize(r.normal(0, 1, (h // k + 3, w // k + 3)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * .5 ** i
    return a / 1.6


# ---------------------------------------------------------------- placa principal: 6,9 × 4,95 cm, x −3.45…3.45, y 2.75…7.70
X0, X1, Y0, Y1 = -3.45, 3.45, 2.75, 7.70; PX = 560
CHIPS = dict(soc=(-1.85, 4.45, 1.5, 1.5), mem=(-1.45, 6.35, 1.15, 1.3), pmic=(.05, 6.75, .75, .75), rf=(-3.0, 6.0, .5, .62), rf2=(-.35, 5.25, .55, .55), audio=(-3.0, 5.2, .42, .42), usb=(-.35, 4.15, .5, .7), wifi=(-2.95, 7.1, .62, .5))
LATAS = dict(lata1=(1.95, 3.6, 2.5, 1.15), lata2=(.35, 7.38, .2, .2)); LATAS.pop('lata2')
CON = dict(c_bat=(.25, 3.05, .95, .24), c_pan=(-1.55, 3.05, 1.15, .24), c_cam=(.72, 5.6, .24, .95), c_flex=(-2.95, 3.35, .8, .24))
def placa():
    w, h = round((X1 - X0) * PX), round((Y1 - Y0) * PX); p = lambda x, y: (round((x - X0) * PX), round((Y1 - y) * PX))
    pis = np.zeros((h, w), np.uint8); oro = np.zeros((h, w), np.uint8); blanco = np.zeros((h, w), np.uint8); ocu = np.zeros((h, w), np.uint8)
    for x, y, a, b in list(CHIPS.values()) + list(LATAS.values()) + list(CON.values()): cv2.rectangle(ocu, p(x - a / 2 - .03, y + b / 2 + .03), p(x + a / 2 + .03, y - b / 2 - .03), 255, -1)
    D = [(1, 0), (.7071, .7071), (0, 1), (-.7071, .7071), (-1, 0), (-.7071, -.7071), (0, -1), (.7071, -.7071)]
    def haz(x, y, d, k, sep, g, tr):                       # k pistas paralelas con codos de 45°
        n = D[(d + 2) % 8]; L = []
        for i in range(k):
            q = np.array([x + n[0] * sep * i, y + n[1] * sep * i], float); P = [q.copy()]; dd = d
            for j, (l, gi) in enumerate(tr): q = q + np.array(D[dd % 8]) * (l + sep * i * (.42 if gi > 0 else -.42) * (1 if j < len(tr) - 1 else 0)); P.append(q.copy()); dd += gi
            L.append([p(*a) for a in P])
        m = np.zeros((h, w), np.uint8); [cv2.polylines(m, [np.int32(l)], False, 255, g + 7) for l in L]
        if (ocu[m > 0] > 0).mean() > .02 if (m > 0).any() else True: return False
        [cv2.polylines(pis, [np.int32(l)], False, 255, g, cv2.LINE_AA) for l in L]; ocu[m > 0] = 255
        for l in L:
            for e in (l[0], l[-1]): cv2.circle(oro, e, g + 4, 255, -1, cv2.LINE_AA); cv2.circle(oro, e, max(2, g - 2), 0, -1, cv2.LINE_AA)
        return True
    for x, y, a, b in list(CHIPS.values()):                 # haces que salen de los chips
        for d, (ox, oy, l) in {0: (a / 2 + .06, -b * .4, b), 2: (a * .4, b / 2 + .06, a), 4: (-a / 2 - .06, b * .4, b), 6: (-a * .4, -b / 2 - .06, a)}.items():
            for i in range(3): haz(x + ox + (0 if d in (0, 4) else (l * .28 * i) * (-1 if d == 2 else 1)), y + oy + (0 if d in (2, 6) else (l * .28 * i) * (1 if d == 0 else -1)), d, int(r.integers(4, 9)), .034, 5, [(r.uniform(.12, .5), int(r.choice([1, -1]))), (r.uniform(.15, .6), int(r.choice([1, -1]))), (r.uniform(.1, .5), 0)])
    for _ in range(2600): haz(r.uniform(X0, X1), r.uniform(Y0, Y1), int(r.integers(0, 8)), int(r.integers(1, 8)), .036, int(r.choice([4, 5, 7])), [(r.uniform(.1, .7), int(r.choice([1, -1]))), (r.uniform(.1, .8), int(r.choice([1, -1]))), (r.uniform(.08, .5), 0)])
    for _ in range(900):                                    # taladros
        q = p(r.uniform(X0, X1), r.uniform(Y0, Y1))
        if ocu[min(h - 1, max(0, q[1])), min(w - 1, max(0, q[0]))] == 0: cv2.circle(oro, q, 7, 255, -1, cv2.LINE_AA); cv2.circle(oro, q, 3, 0, -1, cv2.LINE_AA); cv2.circle(ocu, q, 12, 255, -1)
    S = []                                                  # componentes diminutos en filas alrededor de los chips
    def libre(x, y, a, b, O=[]):
        for u, v, c, d in list(CHIPS.values()) + list(LATAS.values()) + list(CON.values()) + O:
            if abs(x - u) < (a + c) / 2 + .025 and abs(y - v) < (b + d) / 2 + .025: return False
        en = X0 + .08 < x - a / 2 and x + a / 2 < X1 - .08 and Y0 + .08 < y - b / 2 and y + b / 2 < Y1 - .08; return en and not (x + a / 2 > 1.0 and y + b / 2 > 4.45)
    ya = []
    def pon(x, y, a, b, t):
        if libre(x, y, a, b, ya): S.append(dict(x=x, y=y, a=a, b=b, t=t)); ya.append((x, y, a, b))
    TAM = [(.10, .05), (.10, .05), (.13, .07), (.16, .09), (.20, .13)]
    for x, y, a, b in CHIPS.values():
        for k in range(2):
            l, g = TAM[int(r.integers(0, 3))]; o = .10 + k * .15
            for i in np.arange(-a / 2, a / 2 + .01, g + .055): pon(x + i, y + b / 2 + o, g, l, int(r.integers(0, 3))); pon(x + i, y - b / 2 - o, g, l, int(r.integers(0, 3)))
            for i in np.arange(-b / 2, b / 2 + .01, g + .055): pon(x + a / 2 + o, y + i, l, g, int(r.integers(0, 3))); pon(x - a / 2 - o, y + i, l, g, int(r.integers(0, 3)))
    for _ in range(420):
        l, g = TAM[int(r.integers(0, 5))]; x, y = r.uniform(X0, X1), r.uniform(Y0, Y1); v = r.random() < .5
        for i in range(int(r.integers(1, 5))): pon(x + (0 if v else i * (g + .05)), y + (i * (g + .05) if v else 0), *((l, g) if v else (g, l)), int(r.integers(0, 4)))
    for s in S:
        a, b = s['a'], s['b']; lar = a > b
        for e in (-1, 1): cx, cy = s['x'] + (e * a * .42 if lar else 0), s['y'] + (0 if lar else e * b * .42); u, v = (a * .30, b * 1.25) if lar else (a * 1.25, b * .30); cv2.rectangle(oro, p(cx - u / 2, cy + v / 2), p(cx + u / 2, cy - v / 2), 255, -1)
    im = Image.fromarray(blanco); d = ImageDraw.Draw(im); n = 0
    for x, y, a, b in CHIPS.values(): q0, q1 = p(x - a / 2 - .035, y + b / 2 + .035), p(x + a / 2 + .035, y - b / 2 - .035); d.rectangle([*q0, *q1], outline=255, width=4); d.ellipse([q0[0] - 26, q0[1] - 8, q0[0] - 10, q0[1] + 8], fill=255); d.text((q1[0] + 8, q1[1] - 26), f'U{n * 3 + 201}', font=f(FB, 26), fill=255); n += 1
    for i, s in enumerate(S[::5]): d.text(p(s['x'] + s['a'] / 2 + .02, s['y'] + .03), f'{"CRL"[i % 3]}{i + 11}', font=f(FB, 17), fill=190)
    blanco = np.asarray(im)
    g = ruido(h, w, 700)[..., None] * .012; B = np.array([.010, .105, .082]) + g; pi = pis[..., None] / 255.; C = B * (1 - pi) + np.array([.020, .185, .140]) * pi
    fib = ((np.sin(np.arange(w) * .55)[None, :] * np.sin(np.arange(h) * .55)[:, None]) * .004)[..., None]; C = C + fib * (1 - pi); o = oro[..., None] / 255.; C = C * (1 - o) + np.array([.95, .70, .32]) * o; b = blanco[..., None] / 255. * (1 - o); C = C * (1 - b) + np.array([.82, .84, .80]) * b
    guarda('placa', np.clip(C, 0, 1) ** (1 / 2.2)); guarda('placa_m', np.dstack([oro / 255., np.clip(.45 + pis / 255. * .25 + oro / 255. * .3, 0, 1), blanco / 255.])); json.dump(dict(chips=CHIPS, latas=LATAS, con=CON, smd=S, marco=[X0, X1, Y0, Y1]), open(T + '/placa.json', 'w')); print('placa', w, h, len(S), 'componentes')


# ---------------------------------------------------------------- rótulos de los chips (grabado láser gris sobre negro)
def marca(n, w, h, lineas, punto=True, base=.030, tinta=.30):
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
    for (x, y, s, t, ff) in lineas: d.text((x * w, y * h), t, font=f(ff, s * h), fill=255)
    if punto: d.ellipse([w * .06, h * .06, w * .06 + h * .05, h * .06 + h * .05], outline=255, width=max(2, int(h * .006)))
    q = r.random((14, 14)) > .5; q[:, 0] = q[-1, :] = True; q[0, ::2] = q[::2, -1] = True; q[0, 1::2] = q[1::2, -1] = False; m = cv2.resize(q.astype(np.uint8) * 255, (int(h * .20),) * 2, interpolation=cv2.INTER_NEAREST); a = np.array(im); y0, x0 = int(h * .72), int(w * .74); a[y0:y0 + m.shape[0], x0:x0 + m.shape[1]] = m
    a = cv2.GaussianBlur(a, (0, 0), .8) / 255. * (.80 + .2 * r.random((h, w))); g = base * (1 + .30 * ruido(h, w, 9, 3)); C = g[..., None] * np.array([1., 1., 1.04]) * (1 - a[..., None]) + tinta * a[..., None]; guarda(n, np.clip(C, 0, 1) ** (1 / 2.2))
def dado_soc(n=1600):
    """Un chip visto por dentro: barrios de circuitos."""
    C = np.zeros((n, n, 3), np.float32) + np.array([.10, .07, .13]); P = [(.62, .30, .20), (.20, .42, .62), (.30, .55, .38), (.60, .50, .22), (.45, .25, .55), (.18, .50, .55), (.55, .22, .33)]
    def bloque(x0, y0, x1, y1, k):
        w, h = x1 - x0, y1 - y0
        if k == 0 or min(w, h) < 46 or (k < 4 and r.random() < .12):
            c = np.array(P[int(r.integers(0, len(P)))]) * r.uniform(.55, 1.15); t = int(r.integers(0, 4)); X, Y = np.meshgrid(np.arange(w), np.arange(h)); e = int(r.choice([5, 6, 8, 11]))
            m = [((X % e < e // 2) * .5 + .5), ((Y % e < e // 2) * .5 + .5), (((X // e + Y // e) % 2) * .35 + .6), (.45 + .55 * r.random((h, w)))][t]; m = m * (.8 + .2 * ((X // 40 + Y // 28) % 2)); C[y0:y1, x0:x1] = c * m[..., None]; C[y0:y0 + 3, x0:x1] = C[y0:y1, x0:x0 + 3] = np.array([.02, .02, .03]); return
        if w > h: a = x0 + int(w * r.uniform(.3, .7)); bloque(x0, y0, a, y1, k - 1); bloque(a, y0, x1, y1, k - 1)
        else: a = y0 + int(h * r.uniform(.3, .7)); bloque(x0, y0, x1, a, k - 1); bloque(x0, a, x1, y1, k - 1)
    bloque(40, 40, n - 40, n - 40, 7); C[:, :40] = C[:, -40:] = C[:40] = C[-40:] = np.array([.16, .13, .10])
    for i in range(48, n - 60, 26):
        for a, b in ((i, 10), (i, n - 26)): cv2.rectangle(C, (a, b), (a + 15, b + 15), (.95, .70, .34), -1); cv2.rectangle(C, (b, a), (b + 15, a + 15), (.95, .70, .34), -1)
    guarda('dado_soc', np.clip(C * .62, 0, 1) ** (1 / 1.35))
def dado_mem(w=1500, h=1800):
    """Chip de memoria: ocho barrios iguales, todos de celdas, y una calle central de contactos."""
    C = np.zeros((h, w, 3), np.float32) + np.array([.10, .085, .12]); Y, X = np.mgrid[0:h, 0:w]; nx, ny = 4, 4; mx, my = 46, 70; bw, bh = (w - 2 * mx) // nx, (h - 2 * my - 120) // ny
    for j in range(ny):
        for i in range(nx):
            x0, y0 = mx + i * bw + 9, my + j * bh + 9 + (120 if j >= ny // 2 else 0); x1, y1 = x0 + bw - 18, y0 + bh - 18; u, v = X[y0:y1, x0:x1] - x0, Y[y0:y1, x0:x1] - y0; m = .55 + .25 * ((u % 6) < 3) + .20 * ((v % 6) < 3); m = m * (1 - .55 * ((u % 54) < 5)) * (1 - .50 * ((v % 72) < 6)); c = np.array([.40, .33, .58]) * (1 + .08 * math.sin(i * 2.1 + j)); C[y0:y1, x0:x1] = c * m[..., None]
    y = my + bh * 2 + 30
    for i in range(mx, w - mx - 20, 34): cv2.rectangle(C, (i, y + 20), (i + 20, y + 40), (.95, .72, .36), -1)
    for i in range(mx, w - mx, 90): cv2.rectangle(C, (i, y + 56), (i + int(r.integers(30, 80)), y + 84), (.32, .42, .50), -1)
    for i in range(30, w - 60, 46): cv2.rectangle(C, (i, 14), (i + 28, 42), (.98, .74, .36), -1)
    guarda('dado_mem', np.clip(C, 0, 1) ** (1 / 1.9))


# ---------------------------------------------------------------- baterías, cinta de cobre, etiquetas
def bateria(n, fondo, tinta, mAh, vieja=False, rayo=False):
    w, h = 1220, 1520; im = Image.new('RGB', (w, h), fondo); d = ImageDraw.Draw(im); d.rectangle([40, 40, w - 40, h - 40], outline=tinta, width=4)
    if rayo: d.polygon([(690, 170), (470, 640), (640, 640), (540, 1000), (800, 500), (625, 500), (760, 170)], fill=tinta)
    else: d.rounded_rectangle([430, 200, 790, 360], 26, outline=tinta, width=12); d.rounded_rectangle([796, 246, 822, 314], 8, fill=tinta); d.rectangle([452, 222, 610, 338], fill=tinta)
    y = 1040 if rayo else 480; d.text((90, y), f'{mAh} mAh', font=f(FB, 128), fill=tinta); d.text((94, y + 165), 'Li-ion   3.87 V   19.4 Wh', font=f(FB, 50), fill=tinta)
    for i, t in enumerate(['+', '−']): d.ellipse([96 + i * 110, y + 250, 176 + i * 110, y + 330], outline=tinta, width=6); d.text((118 + i * 110, y + 248), t, font=f(FB, 60), fill=tinta)
    if not rayo:
        for i in range(9): d.rectangle([94, 900 + i * 34, 94 + int(r.integers(300, 800)), 908 + i * 34], fill=tuple(int(a * .55 + b * .45) for a, b in zip(tinta, fondo)))
    x = 94
    while x < 640: g = int(r.integers(3, 12)); d.rectangle([x, h - 180, x + g, h - 90], fill=tinta); x += g + int(r.integers(4, 11))
    d.rectangle([w - 260, h - 260, w - 90, h - 90], outline=tinta, width=6); q = r.random((15, 15)) > .5; [d.rectangle([w - 250 + i * 10, h - 250 + j * 10, w - 241 + i * 10, h - 241 + j * 10], fill=tinta) for i in range(15) for j in range(15) if q[j, i]]
    a = np.asarray(im).astype(np.float32) / 255
    if vieja: m = np.clip(ruido(h, w, 420) * .9 - .25, 0, 1)[..., None]; a = a * (1 - .55 * m) + np.array([.42, .30, .14]) * .55 * m; a = a * (1 - .28 * (ruido(h, w, 60) > 1.0)[..., None])
    guarda(n, a)
def cinta():
    w, h = 400, 1600; C = np.zeros((h, w, 3), np.float32) + np.array([.42, .16, .035])
    for i in range(20, w - 14, 22): C[:, i:i + 13] = np.array([.80, .42, .16])
    guarda('cinta', np.clip(C * (1 + .05 * ruido(h, w, 40))[..., None], 0, 1) ** (1 / 2.2))
def etiqueta():
    """Etiqueta de precio que se entiende en cualquier idioma: un $ encendido y dos apagados (barato); los tres encendidos (caro)."""
    for n, k in (('etiqueta', 1), ('etiqueta_cara', 3)):
        w, h = 620, 1240; im = Image.new('RGB', (w, h), (255, 201, 54) if k == 1 else (24, 24, 28)); d = ImageDraw.Draw(im); tinta, floja = ((34, 24, 4), (232, 176, 36)) if k == 1 else ((255, 201, 54), (60, 56, 44)); d.rounded_rectangle([26, 26, w - 26, h - 26], 60, outline=tinta, width=9); d.ellipse([w / 2 - 62, 62, w / 2 + 62, 186], outline=tinta, width=9)
        for i in range(3): d.text((w / 2, 395 + i * 305), '$', font=f(FB, 330), fill=tinta if i < k else floja, anchor='mm')
        im.save(f'{T}/{n}.png')


# ---------------------------------------------------------------- pantalla e iconos
def grad(w, h, a, b, ang=60):
    X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); t = X * math.cos(math.radians(ang)) + Y * math.sin(math.radians(ang)); t = ((t - t.min()) / np.ptp(t))[..., None]; return np.array(a) * (1 - t) + np.array(b) * t
def icono(n, a, b, fn, s=256):
    e = 4; k = s * e; g = Image.fromarray((np.clip(grad(k, k, np.array(a) / 255, np.array(b) / 255), 0, 1) * 255).astype(np.uint8)); m = Image.new('L', (k, k), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, k - 1, k - 1], k * .235, fill=255); d = ImageDraw.Draw(g); fn(d, k); o = Image.new('RGBA', (k, k), (0, 0, 0, 0)); o.paste(g, (0, 0), m); o = o.resize((s, s), Image.LANCZOS); o.save(f'{T}/ico_{n}.png'); return o
B_ = (255, 255, 255)
def _chat(d, k): d.rounded_rectangle([k * .2, k * .24, k * .8, k * .66], k * .14, fill=B_); d.polygon([(k * .3, k * .6), (k * .27, k * .82), (k * .5, k * .64)], fill=B_); [d.ellipse([k * x - k * .035, k * .415, k * x + k * .035, k * .485], fill=(60, 120, 220)) for x in (.37, .5, .63)]
def _cam(d, k): d.rounded_rectangle([k * .18, k * .32, k * .82, k * .74], k * .07, fill=B_); d.rectangle([k * .39, k * .25, k * .61, k * .36], fill=B_); d.ellipse([k * .37, k * .40, k * .63, k * .66], fill=(50, 54, 64)); d.ellipse([k * .43, k * .46, k * .57, k * .60], fill=(120, 170, 230))
def _pin(d, k): d.ellipse([k * .30, k * .18, k * .70, k * .58], fill=(232, 70, 60)); d.polygon([(k * .325, k * .48), (k * .675, k * .48), (k * .5, k * .84)], fill=(232, 70, 60)); d.ellipse([k * .42, k * .30, k * .58, k * .46], fill=B_)
def _nota(d, k): d.ellipse([k * .26, k * .60, k * .46, k * .77], fill=B_); d.ellipse([k * .56, k * .54, k * .76, k * .71], fill=B_); d.rectangle([k * .41, k * .27, k * .46, k * .69], fill=B_); d.rectangle([k * .71, k * .21, k * .76, k * .63], fill=B_); d.polygon([(k * .41, k * .27), (k * .76, k * .21), (k * .76, k * .33), (k * .41, k * .39)], fill=B_)
def _play(d, k): d.polygon([(k * .36, k * .26), (k * .36, k * .74), (k * .76, k * .5)], fill=B_)
def _mail(d, k): d.rounded_rectangle([k * .17, k * .29, k * .83, k * .71], k * .05, fill=B_); d.line([(k * .19, k * .32), (k * .5, k * .55), (k * .81, k * .32)], fill=(70, 130, 220), width=int(k * .035), joint='curve')
def _tel(d, k): d.arc([k * .24, k * .10, k * .92, k * .78], 95, 175, fill=B_, width=int(k * .13)); d.ellipse([k * .21, k * .30, k * .40, k * .50], fill=B_); d.ellipse([k * .50, k * .61, k * .71, k * .81], fill=B_)
def _rueda(d, k): [d.polygon([(k * .5 + k * .36 * math.cos(a - .16), k * .5 + k * .36 * math.sin(a - .16)), (k * .5 + k * .36 * math.cos(a + .16), k * .5 + k * .36 * math.sin(a + .16)), (k * .5 + k * .2 * math.cos(a + .3), k * .5 + k * .2 * math.sin(a + .3)), (k * .5 + k * .2 * math.cos(a - .3), k * .5 + k * .2 * math.sin(a - .3))], fill=B_) for a in np.arange(8) * math.pi / 4]; d.ellipse([k * .25, k * .25, k * .75, k * .75], fill=B_); d.ellipse([k * .39, k * .39, k * .61, k * .61], fill=(110, 116, 128))
def _cal(d, k): d.rounded_rectangle([k * .2, k * .2, k * .8, k * .8], k * .06, fill=B_); d.rectangle([k * .2, k * .2, k * .8, k * .36], fill=(226, 76, 64)); d.text((k * .5, k * .58), '28', font=f(FB, k * .27), fill=(40, 40, 48), anchor='mm')
def _sol(d, k): d.ellipse([k * .22, k * .20, k * .56, k * .54], fill=(255, 214, 70)); [d.ellipse(q, fill=B_) for q in ([k * .30, k * .46, k * .58, k * .74], [k * .44, k * .38, k * .74, k * .70], [k * .58, k * .50, k * .82, k * .74])]; d.rectangle([k * .44, k * .58, k * .70, k * .74], fill=B_)
def _cor(d, k): d.ellipse([k * .22, k * .27, k * .52, k * .57], fill=B_); d.ellipse([k * .48, k * .27, k * .78, k * .57], fill=B_); d.polygon([(k * .247, k * .50), (k * .753, k * .50), (k * .5, k * .80)], fill=B_)
def _bolsa(d, k): d.polygon([(k * .26, k * .38), (k * .74, k * .38), (k * .80, k * .80), (k * .20, k * .80)], fill=B_); d.arc([k * .36, k * .20, k * .64, k * .54], 180, 360, fill=B_, width=int(k * .045))
def _hoja(d, k): d.rounded_rectangle([k * .24, k * .18, k * .76, k * .82], k * .04, fill=B_); [d.rectangle([k * .32, k * (.32 + i * .11), k * (.68 if i < 3 else .54), k * (.345 + i * .11)], fill=(190, 150, 50)) for i in range(4)]
def _mando(d, k): d.rounded_rectangle([k * .17, k * .34, k * .83, k * .68], k * .17, fill=B_); d.rectangle([k * .28, k * .485, k * .44, k * .535], fill=(110, 60, 200)); d.rectangle([k * .335, k * .43, k * .385, k * .59], fill=(110, 60, 200)); d.ellipse([k * .60, k * .42, k * .67, k * .49], fill=(110, 60, 200)); d.ellipse([k * .67, k * .52, k * .74, k * .59], fill=(110, 60, 200))
def _reloj(d, k): d.ellipse([k * .18, k * .18, k * .82, k * .82], fill=B_); d.line([(k * .5, k * .5), (k * .5, k * .27)], fill=(30, 30, 36), width=int(k * .04)); d.line([(k * .5, k * .5), (k * .67, k * .58)], fill=(30, 30, 36), width=int(k * .04))
def _lupa(d, k): d.ellipse([k * .22, k * .22, k * .62, k * .62], outline=B_, width=int(k * .07)); d.line([(k * .58, k * .58), (k * .79, k * .79)], fill=B_, width=int(k * .09))
ICO = dict(chat=((40, 190, 200), (20, 120, 230), _chat), camara=((110, 118, 135), (52, 56, 68), _cam), mapa=((236, 244, 228), (180, 220, 170), _pin), musica=((255, 110, 130), (230, 50, 110), _nota), video=((150, 90, 250), (90, 50, 210), _play), correo=((80, 170, 255), (30, 100, 230), _mail), telefono=((90, 220, 120), (30, 170, 80), _tel), ajustes=((150, 156, 170), (96, 100, 114), _rueda),
           calendario=((250, 250, 252), (214, 218, 228), _cal), tiempo=((90, 190, 255), (40, 120, 230), _sol), salud=((255, 120, 110), (235, 50, 70), _cor), compras=((255, 170, 60), (245, 110, 30), _bolsa), notas=((255, 226, 110), (250, 190, 50), _hoja), juegos=((170, 110, 255), (110, 60, 200), _mando), reloj=((58, 60, 72), (20, 21, 27), _reloj), buscar=((70, 210, 190), (20, 150, 160), _lupa))
def pinta_inicio(w, h, X, Y, c0, c1, manchas):
    C = grad(w, h, c0, c1, 78)
    for cx, cy, s, c in manchas: m = np.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / (2 * (s * .5) ** 2))[..., None]; C = C * (1 - m) + np.array(c) * m
    im = Image.fromarray((np.clip(C, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); d.text((w / 2, 330), '10:08', font=f(FN, 250), fill=B_, anchor='mm'); d.text((w / 2, 500), '28 · 12', font=f(FN, 60), fill=(235, 240, 250), anchor='mm'); d.text((70, 44), '10:08', font=f(FB, 40), fill=B_); d.rounded_rectangle([w - 150, 48, w - 74, 86], 9, outline=B_, width=4); d.rectangle([w - 143, 55, w - 128, 79], fill=(255, 90, 80)); [d.rectangle([w - 260 + i * 18, 84 - i * 10, w - 248 + i * 18, 86], fill=B_) for i in range(4)]; s = 172
    for i, o in enumerate(icono(n, *q) for n, q in ICO.items()): c, l = i % 4, i // 4; o = o.resize((s, s), Image.LANCZOS); im.paste(o, (96 + c * 239, (760 + l * 270) if l < 3 else 2060), o)
    return im
def pantalla():
    w, h = 1080, 2338; X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, h / w, h)); im = pinta_inicio(w, h, X, Y, (.05, .10, .30), (.95, .42, .25), [(.2, .5, .55, (.10, .55, .75)), (.95, 1.0, .6, (.98, .62, .22)), (.1, 1.6, .5, (.75, .16, .42)), (.8, 2.0, .5, (.30, .12, .50)), (.6, .1, .4, (.06, .20, .55))])
    im.save(T + '/inicio.png'); ImageDraw.Draw(im).rectangle([w - 143, 55, w - 81, 79], fill=B_); im.save(T + '/inicio_llena.png')          # la misma, con la batería de la esquina llena (tras cambiarla)
    im = pinta_inicio(w, h, X, Y, (.02, .015, .05), (.10, .04, .16), [(.15, .35, .5, (.42, .20, .62)), (.9, .9, .65, (.92, .62, .22)), (.2, 1.5, .55, (.16, .06, .30)), (.75, 2.05, .5, (.80, .38, .20))]); im.save(T + '/inicio2.png')
    im = Image.fromarray((np.clip(grad(w, h, (1., .62, .16), (.93, .26, .22), 74), 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im); [d.rounded_rectangle([w / 2 - 330 + i * 46, 1010 + i * 46, w / 2 + 330 - i * 46, 1330 - i * 46], 90, outline=(255, 236, 200), width=10) for i in range(1)]; im.save(T + '/enviar.png')
    for n, pc, col in (('sin_bateria', .04, (255, 70, 60)), ('cargada', 1., (70, 230, 120))):
        im = Image.new('RGB', (w, h), (4, 5, 8)); d = ImageDraw.Draw(im); x0, y0 = 250, 960; d.rounded_rectangle([x0, y0, x0 + 540, y0 + 270], 46, outline=(236, 240, 246), width=16); d.rounded_rectangle([x0 + 552, y0 + 85, x0 + 584, y0 + 185], 12, fill=(236, 240, 246)); d.rounded_rectangle([x0 + 30, y0 + 30, x0 + 30 + 480 * max(pc, .09), y0 + 240], 24, fill=col); d.text((w / 2, y0 + 440), f'{round(pc * 100)} %', font=f(FB, 170), fill=col if pc < .5 else B_, anchor='mm'); im.save(f'{T}/{n}.png')


if __name__ == '__main__':
    q = sys.argv[1:]; todo = not q
    if todo or 'placa' in q: placa()
    if todo or 'marcas' in q:
        marca('m_soc', 900, 900, [(.13, .30, .13, 'OCTA', FB), (.13, .46, .075, '8 × 2.0 GHz', FB), (.13, .60, .055, 'K7 2639 A1', FM)]); marca('m_mem', 920, 1040, [(.13, .28, .085, 'MEMORY', FB), (.13, .40, .058, '6 GB + 128 GB', FB), (.13, .52, .046, 'uMCP 2639', FM), (.13, .59, .046, 'F4D8 71C2', FM)])
        for i, (n, l) in enumerate(dict(pmic='PM 881', rf='RF 52', rf2='RF 17', audio='AU 3', usb='CC 24', wifi='W6 2G5').items()): marca('m_' + n, 360, 360, [(.16, .32, .15, l, FB), (.16, .54, .10, '%04d' % (2600 + i * 7), FM)])
        dado_soc(); dado_mem()
    if 'etiqueta' in q: etiqueta()
    if todo or 'bateria' in q: bateria('bateria', (22, 23, 27), (214, 216, 220), 5000); bateria('bateria_mala', (22, 23, 27), (190, 186, 172), 5000, vieja=True); bateria('bateria_nueva', (24, 170, 92), (255, 255, 255), 5000, rayo=True); cinta(); etiqueta()
    if todo or 'pantalla' in q: pantalla()
