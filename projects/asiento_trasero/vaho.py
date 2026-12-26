"""«Asiento trasero 2» con la A · el cristal de atrás, EMPAÑADO POR DENTRO, con dos huellas de pies descalzos (durmió tumbada, con los pies en el cristal), y las gotas de lluvia de la luneta.
    /opt/vis/bin/python vaho.py   → out/cap2A/vaho.npz  (textura del cristal: y 0,34…1,08 · z 1,00…1,37, a 4 píxeles por milímetro) y vaho_vista.jpg"""
import math, os
import cv2
import numpy as np
import huellas as HU
RAIZ = os.path.dirname(os.path.abspath(__file__)); Y0, Y1, Z0, Z1, PM = .34, 1.08, 1.00, 1.37, 3600.; W, H = int((Y1 - Y0) * PM), int((Z1 - Z0) * PM); ss = HU.ss; g = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
PIES = (('i', .655, 1.183, 7., 31), ('d', .805, 1.200, -9., 47))          # (pie, y, z del centro, giro en grados, semilla): dedos hacia arriba, los gordos por dentro


def ruido(semilla, esc, oct=3):
    r = np.random.default_rng(semilla); o = np.zeros((H, W), np.float32); a, s = 1., 0.
    for _ in range(oct): h, w = max(2, int(H / esc) + 2), max(2, int(W / esc) + 2); o += a * cv2.resize(r.random((h, w)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); s += a; a *= .5; esc = max(2., esc / 2.2)
    return o / s


def huella(lado, y, z, giro, semilla, esc=.90):
    """Presión de la planta (≥ 0 dentro) en la textura del cristal."""
    n = int(.36 * HU.PPM); p = HU.pie(n, lado, semilla); yy, zz = np.meshgrid(Y0 + (np.arange(W) + .5) / PM, Z1 - (np.arange(H) + .5) / PM); a = math.radians(giro); dy, dz = yy - y, zz - z; u, v = (dz * math.cos(a) + dy * math.sin(a)) / esc, (dy * math.cos(a) - dz * math.sin(a)) / esc          # u: hacia los dedos · v: hacia +y
    return cv2.remap(p, (u * HU.PPM + n / 2).astype(np.float32), ((-v if lado == 'i' else v) * (1 if lado == 'd' else 1) * (1) * HU.PPM * (1 if lado == 'i' else -1) * -1 + n / 2).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=-1.)


def hacer():
    f1, f2, f3, f4 = ruido(1, 900), ruido(2, 160), ruido(3, 36, 2), ruido(4, 6, 2); den = .80 + .34 * (f1 - .5) + .22 * (f2 - .5) + .16 * (f3 - .5) + .20 * (f4 - .5)
    M = [huella(*p) for p in PIES]; cla, cre, am, pr = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32), np.zeros((H, W), np.float32), []
    for k, m in enumerate(M):
        b = m + (f3 - .5) * .10 + (f4 - .5) * .05; d = ss(-.02, .10, b); fina = .5 + .5 * np.sin((ruido(60 + k, 70, 2) * 26 + np.meshgrid(np.arange(W), np.arange(H))[1] / 5.2) * 1.0)          # la piel deja una película: nervaduras muy finas y el arco casi sin tocar
        qa = .90 - .035 * fina - .22 * ss(.55, .75, f2) * ss(.1, .5, m); pr.append(b.clip(-1, 1.5)); am = np.where(b > -.05, qa, am) if k else qa; cla = np.maximum(cla, d * qa); cre = np.maximum(cre, np.exp(-((b - .015) / .035) ** 2) * (.45 + .55 * f3))          # el agua que aparta el pie se queda en el borde: un cerco de gotitas
    r = np.random.default_rng(9); got = np.zeros((H, W), np.float32); N = 5200; x, y, q = r.uniform(0, W, N), r.uniform(0, H, N), 1.1 + 3.4 * r.random(N) ** 3.2          # perlitas de condensación
    for a, b, c in zip(x, y, q): cv2.circle(got, (int(a * 8), int(b * 8)), int(c * 8), float(.35 + .5 * r.random()), -1, cv2.LINE_AA, 3)
    got0 = got; got = np.where(cla < .35, got0, 0).astype(np.float32)          # got0: el cristal antes de que nadie apoye los pies
    for k in range(1500):                                     # y más gordas, colgando del borde de las huellas
        a, b = int(r.uniform(0, W)), int(r.uniform(0, H))
        if cre[b, a] > .5: cv2.circle(got, (a * 8, b * 8), int((1.5 + 3.8 * r.random() ** 2) * 8), float(.55 + .45 * r.random()), -1, cv2.LINE_AA, 3)
    bri = lambda q: np.clip(q - np.roll(np.roll(g(q, 1.1), 2, 0), 1, 1) * .7, 0, 1); luz, luz0 = bri(got), bri(got0); den0 = np.clip(den * (1 - .45 * got0), 0, 1.2); den = np.clip(den * (1 - .45 * got), 0, 1.2)
    yy, zz = np.meshgrid(Y0 + (np.arange(W) + .5) / PM, Z1 - (np.arange(H) + .5) / PM); fr = np.clip(1.02 - .92 * np.hypot((yy - .735) / .36, (zz - 1.185) / .185) + 1.1 * (f1 - .5) + .42 * (g(f2, 9) - .5) + .05 * (f3 - .5), 0, 1)          # cuándo llega el vaho a cada punto: de los bordes al centro, a mordiscos
    sal = dict(p1=pr[1].astype(np.float16), p2=pr[0].astype(np.float16), am=am.astype(np.float16), cc=(.45 + .55 * f3).astype(np.float16), den0=den0.astype(np.float16), luz0=luz0.astype(np.float16), fr=fr.astype(np.float16), den=den.astype(np.float16), cla=cla.astype(np.float16), cre=cre.astype(np.float16), luz=luz.astype(np.float16)); os.makedirs(os.path.join(RAIZ, 'out', 'cap2A'), exist_ok=True); np.savez(os.path.join(RAIZ, 'out', 'cap2A', 'vaho.npz'), **sal); return {k: v.astype(np.float32) for k, v in sal.items()}


def lluvia(W=2880, H=720, n=2300, semilla=5):
    """Las gotas quietas de la luneta: cuánto hay de gota y hacia dónde dobla la luz (cada una es una lente: dentro se ve el túnel entero, del revés)."""
    r = np.random.default_rng(semilla); a, dx, dy, br = (np.zeros((H, W), np.float32) for _ in range(4))
    for _ in range(n):
        x, y, R = r.uniform(0, W), r.uniform(0, H), 3.0 + 17 * r.random() ** 3.0; ve = r.uniform(1.05, 1.45); x0, x1, y0, y1 = int(max(0, x - R - 2)), int(min(W, x + R + 3)), int(max(0, y - R * ve - 2)), int(min(H, y + R * ve + 3))
        if x1 <= x0 or y1 <= y0: continue
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); u, v = (xx - x) / R, (yy - y) / (R * ve); q = np.hypot(u, v) + .10 * np.sin(3 * np.arctan2(v, u) + x) * (R > 7); m = np.clip((1 - q) * R * .8, 0, 1); l = 1 - m; z = np.sqrt(np.clip(1 - q * q, 0, 1)); s = np.s_[y0:y1, x0:x1]
        a[s] = np.maximum(a[s], m); dx[s] = dx[s] * l + m * -u * (.55 + .8 * (1 - z)); dy[s] = dy[s] * l + m * -v * (.55 + .8 * (1 - z)); br[s] = br[s] * l + m * z
    return a, dx, dy, br


if __name__ == '__main__':
    T = hacer(); a, dx, dy, br = lluvia(); np.savez(os.path.join(RAIZ, 'out', 'cap2A', 'lluvia.npz'), a=a.astype(np.float16), dx=dx.astype(np.float16), dy=dy.astype(np.float16), br=br.astype(np.float16))
    v = np.clip(T['den'] * (1 - T['cla']) * .62 + T['luz'] * .5 + T['cre'] * .10, 0, 1); cv2.imwrite(os.path.join(RAIZ, 'out', 'cap2A', 'vaho_vista.jpg'), cv2.resize((v * 255).astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)); print('vaho', W, H, 'lluvia', a.mean())
