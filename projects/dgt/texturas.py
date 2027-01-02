"""Texturas del vídeo de la DGT: matrículas (color y relieve) con letra Barlow (OFL), parecida a la de las placas.  /opt/vis/bin/python texturas.py → out/tex
Las matrículas del cañón llevan VOCALES: en España no se usan, así que ninguna es de un coche de verdad. La IP es de las reservadas para ejemplos (RFC 5737)."""
import os, sys; import cv2, numpy as np; from PIL import Image, ImageDraw, ImageFont
R = os.path.dirname(os.path.abspath(__file__)); T = R + '/out/tex'; os.makedirs(T, exist_ok=True); FU = os.path.join(R, '../../engine/fonts/BarlowSemiCondensed-600.woff2')
AZUL, BLANCO, TINTA, AMAR = (0, 51, 153), (236, 238, 236), (12, 12, 14), (255, 204, 0)
def letra(t): return ImageFont.truetype(FU, t)
def capital(alto):
    """Tamaño de letra para que las mayúsculas midan `alto` píxeles."""
    f = letra(1000); b = f.getbbox('H'); return round(1000 * alto / (b[3] - b[1]))
def relieve(m, r):
    """Silueta (0/1) → perfil de chapa embutida: meseta con el canto redondo (r píxeles) y un pelo de caída alrededor."""
    d = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5); e = cv2.distanceTransform(1 - m.astype(np.uint8), cv2.DIST_L2, 5); u = np.clip(.5 + np.where(m > 0, d, -e) / (2 * r), 0, 1); return u * u * (3 - 2 * u)
def placa(lineas, w, h, S=20, banda=True, alto=None, sep=None, color=TINTA, borde=True, aire=None, baja=0):
    """Placa de w×h milímetros a S/10 píxeles por mm. lineas = textos (uno por renglón). → (rgb 0–255, relieve 0–1)."""
    s = S / 10; W, H = round(w * s), round(h * s); im = Image.new('RGB', (W, H), BLANCO); tinta = Image.new('L', (W, H), 0); d, q = ImageDraw.Draw(im), ImageDraw.Draw(tinta); b = 40 * s if banda else 0; bl = Image.new('L', (W, H), 0)
    if banda:
        d.rectangle([0, 0, b, H], fill=AZUL); cx, cy, r = b * .53, H * (.30 if h < 150 else .24), b * .30
        for k in range(12):
            a = k * np.pi / 6; x, y = cx + r * np.sin(a), cy - r * np.cos(a); P = [(x + rr * np.sin(j * np.pi / 5), y - rr * np.cos(j * np.pi / 5)) for j in range(10) for rr in [(b * .072 if j % 2 == 0 else b * .030)]]; d.polygon(P, fill=AMAR)
        d.text((cx, H * (.76 if h < 150 else .66)), 'E', font=letra(capital(26 * s)), fill=(240, 240, 240), anchor='mm')
    A = alto or [(77 if h < 150 else 76)] * len(lineas); A = A if isinstance(A, (list, tuple)) else [A] * len(lineas); n = len(lineas); hueco = (h - sum(A)) / (n + 1) if sep is None else sep; y = (h - sum(A) - hueco * (n - 1)) / 2 + baja
    for t, a in zip(lineas, A):
        f = letra(capital(a * s)); x0, x1 = b + 6 * s, W - 6 * s; L = [q.textlength(c, font=f) for c in t]; tot = sum(L); g = min((aire or 7) * s, (x1 - x0 - tot - 20 * s) / max(1, len(t) - 1)); x = (x0 + x1) / 2 - (tot + g * (len(t) - 1)) / 2; cima = f.getbbox('H')[1]
        for c, l in zip(t, L): q.text((x, y * s - cima), c, font=f, fill=255); x += l + g
        y += a + hueco
    if borde: m = 3.2 * s; ImageDraw.Draw(bl).rounded_rectangle([m, m, W - m, H - m], radius=9 * s, outline=255, width=max(1, round(2.6 * s)))
    t = np.asarray(tinta).astype(np.float32) / 255; o = np.asarray(bl).astype(np.float32) / 255; c = np.asarray(im).astype(np.float32); k = np.maximum(t, o)[..., None]; c = c * (1 - k) + np.array(color, np.float32) * k
    z = np.maximum(relieve(t > .5, 1.15 * s) if t.max() else 0 * t, .6 * relieve(o > .5, .8 * s) if borde else 0 * o); return c, z
def guarda(n, c, z): cv2.imwrite(f'{T}/{n}.png', c[..., ::-1].clip(0, 255).astype(np.uint8)); cv2.imwrite(f'{T}/{n}_z.png', (z * 65535).astype(np.uint16))


VOC = 'AEIOU'; CON = 'BCDFGHJKLMNPRSTVWXYZ'
def matricula(r): a, b = (''.join(r.choice(list(q))) for q in (VOC, VOC)); c = r.choice(list(CON)); L = [a, b, c]; r.shuffle(L); return '%04d' % r.integers(0, 10000), ''.join(L)
if __name__ == '__main__':
    r = np.random.default_rng(21); c, z = zip(*[placa([' '.join(matricula(r))], 520, 110, 9.846) for _ in range(128)]); h, w = c[0].shape[:2]; print('atlas', w, h)          # 8 × 16 matrículas largas
    guarda('atlas', np.vstack([np.hstack(c[i * 8:i * 8 + 8]) for i in range(16)]), np.vstack([np.hstack(z[i * 8:i * 8 + 8]) for i in range(16)]))
    c, z = zip(*[placa(list(matricula(r)), 340, 220, 7.53) for _ in range(32)]); print('atlas de moto', c[0].shape); guarda('atlas2', np.vstack([np.hstack(c[i * 8:i * 8 + 8]) for i in range(4)]), np.vstack([np.hstack(z[i * 8:i * 8 + 8]) for i in range(4)]))
    guarda('h_21', *placa(['21', 'AÑOS'], 340, 220, 60, alto=[82, 72], sep=27, baja=2)); guarda('h_yo', *placa(['YO'], 340, 220, 60, alto=142, aire=16)); guarda('h_ip', *placa(['203.0.', '113.21'], 340, 220, 60, alto=[78, 78], sep=19, aire=9)); guarda('h_lisa', *placa([], 340, 220, 60)); guarda('h_larga', *placa([], 520, 110, 40))
    for k in range(1, 6): guarda(f'paso{k}', *placa([f'PASO {k}'], 400, 110, 40, aire=9))
    c, z = zip(*[placa([str(k)], 260, 220, 19.7, banda=False, alto=150, aire=12) for k in range(28)]); guarda('cifras', np.vstack([np.hstack(c[i * 7:i * 7 + 7]) for i in range(4)]), np.vstack([np.hstack(z[i * 7:i * 7 + 7]) for i in range(4)]))
    R_ = ['WEB', 'APP', 'CITA', 'CORREO', 'PAGOS', 'CHAT', 'FICHAS', 'AVISOS']; c, z = zip(*[placa([x], 220, 66, 23.27, banda=False, alto=44, aire=7) for x in R_]); guarda('rotulos', np.vstack(c), np.vstack(z))
    cv2.imwrite(f'{T}/blanca.png', np.full((64, 96, 3), 236, np.uint8))
    guarda('dias', *placa(['12 DÍAS'], 400, 110, 40, aire=8, alto=62, baja=8)); guarda('cont27', *placa(['27'], 260, 220, 50, banda=False, alto=150, aire=12)); guarda('seg23', *placa(['23 s'], 260, 110, 50, banda=False, aire=10)); print(sorted(os.listdir(T)))
