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
    # chat, rótulos del archivo y hoja de denuncia (papel y su copia de luz)
    def lienzo(w, h, f=0): i = Image.new('L', (w, h), f); return i, ImageDraw.Draw(i)
    i, d = lienzo(1400, 560); [d.text((700, y), s, font=letra(capital(132)), fill=255, anchor='mm') for s, y in (('¿En qué puedo', 165), ('ayudarte?', 395))]; i.save(f'{T}/chat.png')
    i = Image.new('RGB', (480, 150), (232, 232, 226)); d = ImageDraw.Draw(i); d.text((240, 62), 'DENUNCIAS', font=letra(capital(58)), fill=(16, 18, 22), anchor='mm'); [d.rectangle([40 + k * 7, 112, 40 + k * 7 + (k * 37 % 5) + 1, 136], fill=(30, 30, 34)) for k in range(58)]; d.rectangle([3, 3, 476, 146], outline=(150, 150, 146), width=3); i.save(f'{T}/denuncias.png')
    i = Image.new('RGB', (520, 700), (238, 237, 231)); m, e = lienzo(520, 700); r = np.random.default_rng(3)
    for g, c, b in ((ImageDraw.Draw(i), (24, 26, 32), (176, 30, 24)), (e, 255, 255)):
        r = np.random.default_rng(3); g.text((260, 74), 'DENUNCIA', font=letra(capital(56)), fill=c, anchor='mm'); g.rectangle([40, 122, 480, 128], fill=c); g.rectangle([40, 160, 230, 300], outline=c, width=5); g.polygon([(64, 280), (86, 234), (184, 234), (206, 280)], outline=c, width=5); [g.rectangle([260, 166 + 30 * k, 260 + int(r.uniform(120, 220)), 176 + 30 * k], fill=c) for k in range(5)]; [g.rectangle([40, 336 + 27 * k, 40 + int(r.uniform(300, 440)), 345 + 27 * k], fill=c) for k in range(9)]; g.ellipse([330, 560, 470, 670], outline=b, width=7)
    ImageDraw.Draw(m).rounded_rectangle([5, 5, 514, 694], radius=22, outline=255, width=9); i.save(f'{T}/hoja.png'); m.save(f'{T}/hoja_m.png')
    guarda('dgt', *placa(['DGT'], 300, 110, 40, aire=16)); [guarda(n_, *placa([s_], 300, 100, 40, banda=False, alto=58, aire=11, baja=8)) for n_, s_ in (('mama', 'MAMÁ'), ('papa', 'PAPÁ'))]; guarda('dias2', *placa(['DÍAS'], 260, 110, 50, banda=False, alto=62, aire=10, baja=8))
    # matrícula larga = buscador: en blanco, con «Y» y con «YO»; la lupa, a la derecha
    def lupa(c, z):
        q = np.zeros(z.shape, np.uint8); H, W = z.shape; x, y, r = round(W * .915), round(H * .44), round(H * .17); cv2.circle(q, (x, y), r, 255, round(H * .065), cv2.LINE_AA); cv2.line(q, (x + round(r * .78), y + round(r * .78)), (x + round(r * 1.75), y + round(r * 1.75)), 255, round(H * .085), cv2.LINE_AA); k = q[..., None] / 255.; return c * (1 - k) + np.array((70, 74, 82), np.float32) * k, z
    l0 = placa([' '], 520, 110, 40); l1 = placa(['YO'], 520, 110, 40, aire=26, alto=77); W = l1[1].shape[1]; m_ = round(W * (.5 + 20 / 520)); ly = tuple(np.concatenate([a[:, :m_], b[:, m_:]], 1) for a, b in zip(l1, l0))
    for n_, q_ in (('l_0', l0), ('l_y', ly), ('l_yo', l1)): guarda(n_, *lupa(*q_))
    # móviles: pantallas de chat (sin marcas) y el globo del SMS falso, antes y después del sello
    F_ = R + '/../../engine/fonts/'; U = lambda s, k='SemiBold': ImageFont.truetype(F_ + f'Inter-{k}.otf', s)
    def pantalla(n, nombre, pie, letra_, col, hora='10:00'):
        w, h = 1050, 2150; y = np.linspace(0, 1, h)[:, None, None]; a = np.array((14, 18, 27), np.float32) * (1 - y) + np.array((20, 27, 42), np.float32) * y; i = Image.fromarray(np.broadcast_to(a, (h, w, 3)).astype(np.uint8).copy()); d = ImageDraw.Draw(i); r = np.random.default_rng(7)
        for _ in range(420): x, y_ = r.integers(0, w), r.integers(330, h); d.ellipse([x, y_, x + 7, y_ + 7], fill=(26, 34, 52))
        d.rectangle([0, 0, w, 322], fill=(24, 30, 43)); d.text((96, 74), hora, font=U(50), fill=(240, 242, 246), anchor='lm'); d.rounded_rectangle([880, 54, 962, 94], 12, outline=(240, 242, 246), width=5); d.rectangle([890, 64, 940, 84], fill=(240, 242, 246)); d.rectangle([966, 66, 972, 82], fill=(240, 242, 246)); [d.rounded_rectangle([760 + 24 * k, 92 - 11 * (k + 1), 776 + 24 * k, 94], 4, fill=(240, 242, 246)) for k in range(4)]
        d.line([(92, 190), (62, 220), (92, 250)], fill=(120, 170, 255), width=11, joint='curve'); d.ellipse([136, 158, 260, 282], fill=col); d.text((198, 220), letra_, font=U(68, 'Bold'), fill=(255, 255, 255), anchor='mm'); d.text((296, 194), nombre, font=U(60, 'Bold'), fill=(245, 247, 250), anchor='lm'); d.text((296, 256), pie, font=U(40, 'Medium'), fill=(150, 162, 184), anchor='lm')
        d.rounded_rectangle([46, 1972, 860, 2084], 56, fill=(33, 41, 58)); d.text((100, 2028), 'Mensaje', font=U(44, 'Medium'), fill=(120, 132, 156), anchor='lm'); d.ellipse([892, 1972, 1004, 2084], fill=(38, 120, 245)); d.polygon([(926, 2002), (982, 2028), (926, 2054), (938, 2028)], fill=(255, 255, 255)); d.rounded_rectangle([375, 2112, 675, 2122], 5, fill=(200, 205, 214)); i.save(f'{T}/{n}.png')
    pantalla('p_sms', 'Desconocido', 'SMS', '?', (92, 99, 114)); pantalla('p_mama', 'Mamá', 'en línea', 'M', (196, 74, 120)); pantalla('p_papa', 'Papá', 'en línea', 'P', (34, 134, 120))
    w, h = 1800, 1400; i = Image.new('RGB', (w, h), (233, 234, 238)); d = ImageDraw.Draw(i); [d.text((120, 210 + 196 * k), s, font=U(150), fill=(17, 19, 24), anchor='lm') for k, s in enumerate(('Tienes una multa', 'pendiente.', 'Págala aquí:'))]; d.text((120, 912), 'multa-pago.example', font=U(136), fill=(22, 92, 226), anchor='lm'); x1 = 120 + d.textlength('multa-pago.example', font=U(136)); d.rectangle([120, 990, x1, 999], fill=(22, 92, 226)); d.text((w - 120, 1262), '10:00', font=U(80, 'Medium'), fill=(128, 132, 142), anchor='rm'); i.save(f'{T}/sms_0.png'); print('enlace', x1 / w)
    m = Image.new('L', (w, h), 0); g = ImageDraw.Draw(m); q_ = letra(capital(330)); l = g.textlength('FALSO', font=q_); y_ = 545; cx = w / 2 + 40; a_ = q_.getbbox('H'); g.text((cx - l / 2, y_ - (a_[1] + a_[3]) / 2), 'FALSO', font=q_, fill=255); g.rounded_rectangle([cx - l / 2 - 84, y_ - 258, cx + l / 2 + 84, y_ + 258], 54, outline=255, width=40); m = m.rotate(8, Image.BICUBIC, center=(cx, y_)); k = np.asarray(m).astype(np.float32) / 255; c = np.asarray(i).astype(np.float32); guarda('sms_f', c * (1 - k[..., None]) + np.array((196, 20, 14), np.float32) * k[..., None], relieve(k > .5, 9.))
    guarda('dias', *placa(['12 DÍAS'], 400, 110, 40, aire=8, alto=62, baja=8)); guarda('cont27', *placa(['27'], 260, 220, 50, banda=False, alto=150, aire=12)); guarda('seg23', *placa(['23 s'], 260, 110, 50, banda=False, aire=10)); print(sorted(os.listdir(T)))
