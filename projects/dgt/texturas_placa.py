"""Pistas de la placa base (300 × 300 mm a 16 píxeles por mm).  /opt/vis/bin/python texturas_placa.py → out/tex/pistas.png (R = pista, G = grosor/taladro, B = número de pista) y pistas_s.png (recorrido, 16 bits: por él corre la luz)."""
import os; import cv2, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); T = R + '/out/tex'; S = 16; L = 300; N = L * S; r = np.random.default_rng(8)
m = np.zeros((N, N), np.uint8); d = np.zeros((N, N), np.uint8); q = np.zeros((N, N), np.uint8); s = np.zeros((N, N), np.uint16)
def px(p): return ((p[0] + L / 2) * S, (L / 2 - p[1]) * S)
def pista(P, w, k=None):
    """Pista por los puntos P (mm) con esquinas a 45°; cada trozo guarda cuánto lleva recorrido."""
    P = np.array(P, float); Q = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); e = min(4., lu * .45, lv * .45); Q += [b + u / max(lu, 1e-6) * e, b + v / max(lv, 1e-6) * e]
    Q.append(P[-1]); k = int(r.integers(1, 255)) if k is None else k; l = float(r.uniform(0, 400)); g = max(1, round(w * S))
    for a, b in zip(Q, Q[1:]):
        n = max(1, int(np.linalg.norm(b - a) * S / 7))
        for i in range(n):
            x, y = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; X, Y = (tuple(int(round(z * 16)) for z in px(p)) for p in (x, y)); l += float(np.linalg.norm(y - x)); cv2.line(m, X, Y, 255, g, cv2.LINE_AA, 4); cv2.line(s, X, Y, int(l * 64) % 65536, g + 4, cv2.LINE_8, 4); cv2.line(q, X, Y, k, g + 4, cv2.LINE_8, 4)
    for p in (Q[0], Q[-1]):
        c = tuple(int(round(z * 16)) for z in px(p)); cv2.circle(m, c, int((w * 1.25 + .1) * S * 16), 255, -1, cv2.LINE_AA, 4); cv2.circle(d, c, int((w * .55 + .05) * S * 16), 255, -1, cv2.LINE_AA, 4)
def haz(a, b, n, sep, w, como='v'):
    """n pistas paralelas de a hasta b, primero en vertical (v) o en horizontal (h), con una diagonal en medio."""
    a, b = np.array(a, float), np.array(b, float); u = r.uniform(.3, .7)
    for i in range(n):
        o = (i - (n - 1) / 2) * sep
        if como == 'v': y = a[1] + (b[1] - a[1]) * u - o * np.sign((b[0] - a[0]) * (b[1] - a[1]) or 1); P = [(a[0] + o, a[1]), (a[0] + o, y), (b[0] + o, y + 0), (b[0] + o, b[1])]
        else: x = a[0] + (b[0] - a[0]) * u - o * np.sign((b[0] - a[0]) * (b[1] - a[1]) or 1); P = [(a[0], a[1] + o), (x, a[1] + o), (x, b[1] + o), (b[0], b[1] + o)]
        pista(P, w)
if __name__ == '__main__':
    for k in range(7): y = -18 + 6 * k; haz((24, y), (47, y * 1.9 + r.uniform(-3, 3)), 9, .62, .26, 'h')                    # procesador → memoria
    for k in range(6): x = -17 + 6.6 * k; haz((x, -25), (-62 + 23 * k, -70), 9, .72, .28)                               # procesador → ranuras
    for k in range(5): haz((-60 + 26 * k, -84), (-66 + 29 * k, -148), 10, .8, .30)
    for k in range(5): haz((-24, -16 + 8 * k), (-62, -34 + 17 * k), 7, .9, .36, 'h')
    for k in range(5): haz((-16 + 8 * k, 25), (-70 + 32 * k, 62), 8, .8, .32)
    for k in range(7): haz((-120 + 40 * k, 84), (-132 + 43 * k, 149), 9, .9, .32)
    for k in range(6): haz((-84, -60 + 24 * k), (-149, -72 + 29 * k), 8, .9, .32, 'h')
    for k in range(6): haz((92, -60 + 24 * k), (149, -66 + 27 * k), 8, .9, .32, 'h')
    for k in range(70):
        a = r.uniform(-145, 145, 2); b = a + r.choice([-1, 1], 2) * r.uniform(10, 46, 2)
        if max(abs(a)) > 27 and max(abs(b)) > 27 and abs(b).max() < 148: haz(a, b, int(r.integers(2, 7)), .85, .26, r.choice(['v', 'h']))
    for _ in range(2600):
        p = r.uniform(-148, 148, 2); c = tuple(int(round(z * 16)) for z in px(p))
        if m[c[1] // 16, c[0] // 16] == 0: cv2.circle(m, c, int(.34 * S * 16), 190, -1, cv2.LINE_AA, 4); cv2.circle(d, c, int(.16 * S * 16), 255, -1, cv2.LINE_AA, 4)
    cv2.imwrite(T + '/pistas.png', np.dstack([q, d, m])); cv2.imwrite(T + '/pistas_s.png', s); cv2.imwrite('/tmp/claude-0/s/680080819533/scratchpad/dgt/pistas.jpg', cv2.resize(m, (1100, 1100), interpolation=cv2.INTER_AREA)); print('hecho', m.mean())
