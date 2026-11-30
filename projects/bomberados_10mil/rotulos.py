# Subtítulos y rótulos del vídeo del sorteo (1080×1350): lo que va diciendo, palabra a palabra, y las cosas importantes
# (+10.000, 3 años, GRACIAS, SORTEO con las 3 tarjetas de Bomberados PRO, los requisitos, constancia/disciplina/motivación).
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "engine", "fonts")
OW, OH = 1080, 1350
_F = {}
def font(name, size):
    k = (name, size)
    if k not in _F: _F[k] = ImageFont.truetype(os.path.join(R, name), size)
    return _F[k]
BLACK, BOLD, SEMI, BEBAS = "Inter-Black.otf", "Inter-Bold.otf", "Inter-SemiBold.otf", "BebasNeue-Regular.ttf"
NAR, AMA, ROJO, BLANCO = (255, 122, 26), (255, 214, 92), (226, 48, 36), (255, 255, 255)

def ease_out_back(x):
    c1 = 1.70158; c3 = c1 + 1; x = min(max(x, 0), 1)
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def ease_out(x):
    x = min(max(x, 0), 1); return 1 - (1 - x) ** 3
def env(t, t0, t1, fin=0.18, fout=0.2):
    """0→1→0 entre t0 y t1 (aparece y se va)."""
    if t < t0 or t > t1: return 0.0
    return min(1.0, (t - t0) / fin, (t1 - t) / fout)

# ------------------------------------------------------------------ dibujo con sombra, escala y transparencia
class Capa:
    def __init__(self):
        self.im = Image.new("RGBA", (OW, OH), (0, 0, 0, 0))

    def pegar(self, sprite, cx, cy, escala=1.0, alfa=1.0, sombra=True):
        if alfa <= 0.01 or escala <= 0.01: return
        if abs(escala - 1) > 0.01:
            sprite = sprite.resize((max(1, int(sprite.width * escala)), max(1, int(sprite.height * escala))), Image.LANCZOS)
        if alfa < 0.999:
            a = sprite.getchannel("A").point(lambda v: int(v * alfa)); sprite = sprite.copy(); sprite.putalpha(a)
        x, y = int(cx - sprite.width / 2), int(cy - sprite.height / 2)
        if sombra:
            pad = 30
            sh = Image.new("RGBA", (sprite.width + 2 * pad, sprite.height + 2 * pad), (0, 0, 0, 0))
            sh.paste((0, 0, 0, 255), (pad, pad), sprite.getchannel("A").point(lambda v: int(v * 0.55)))
            self._comp(sh.filter(ImageFilter.GaussianBlur(12)), x - pad, y - pad + 6)
        self._comp(sprite, x, y)

    def _comp(self, spr, x, y):
        x0, y0 = max(0, x), max(0, y); x1, y1 = min(OW, x + spr.width), min(OH, y + spr.height)
        if x1 <= x0 or y1 <= y0: return
        self.im.alpha_composite(spr.crop((x0 - x, y0 - y, x1 - x, y1 - y)), (x0, y0))

_S = {}
def texto(txt, fnt, size, color=BLANCO, trazo=0, color_trazo=(0, 0, 0), sombra_glow=None):
    k = ("t", txt, fnt, size, color, trazo, color_trazo, sombra_glow)
    if k in _S: return _S[k]
    f = font(fnt, size); bb = f.getbbox(txt, stroke_width=trazo)
    w, h = bb[2] - bb[0] + 20, bb[3] - bb[1] + 20
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((10 - bb[0], 10 - bb[1]), txt, font=f, fill=color, stroke_width=trazo, stroke_fill=color_trazo)
    if sombra_glow:
        g = Image.new("RGBA", (w + 80, h + 80), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
        gd.text((50 - bb[0], 50 - bb[1]), txt, font=f, fill=sombra_glow, stroke_width=trazo + 6, stroke_fill=sombra_glow)
        g = g.filter(ImageFilter.GaussianBlur(16)); g.alpha_composite(im, (40, 40)); im = g
    _S[k] = im
    return im

def pastilla(txt, fnt, size, fondo, color=BLANCO, padx=26, pady=14, radio=None, borde=None):
    k = ("p", txt, fnt, size, fondo, color, padx, pady, borde)
    if k in _S: return _S[k]
    f = font(fnt, size); bb = f.getbbox(txt)
    w, h = bb[2] - bb[0] + 2 * padx, bb[3] - bb[1] + 2 * pady
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=radio or h // 2, fill=fondo, outline=borde, width=3 if borde else 0)
    d.text((padx - bb[0], pady - bb[1]), txt, font=f, fill=color)
    _S[k] = im
    return im

def tarjeta(n, gratis=0.0, brillo=0.0):
    """La tarjeta de un acceso a Bomberados PRO (como un pase)."""
    w, h = 286, 190
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    PADX, PADY = 56, 48
    # degradado naranja → rojo
    grad = Image.new("RGBA", (w, h)); gd = ImageDraw.Draw(grad)
    for y in range(h):
        t = y / h; c = tuple(int(a + (b - a) * t) for a, b in zip((255, 150, 40), (214, 40, 28))) + (255,)
        gd.line([(0, y), (w, y)], fill=c)
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=24, fill=255)
    im.paste(grad, (0, 0), m)
    d.rounded_rectangle([6, 6, w - 7, h - 7], radius=19, outline=(255, 230, 190), width=2)
    # muesca de «entrada»
    for yy in (h // 2,):
        d.ellipse([-14, yy - 14, 14, yy + 14], fill=(0, 0, 0, 0)); d.ellipse([w - 14, yy - 14, w + 14, yy + 14], fill=(0, 0, 0, 0))
    d.text((w / 2, 46), "BOMBERADOS", font=font(BLACK, 34), fill=BLANCO, anchor="mm")
    d.rounded_rectangle([w / 2 - 54, 70, w / 2 + 54, 108], radius=19, fill=(22, 15, 5))
    d.text((w / 2, 89), "PRO", font=font(BLACK, 28), fill=AMA, anchor="mm")
    d.line([(26, 128), (w - 26, 128)], fill=(255, 220, 180), width=2)
    d.text((w / 2, 156), f"ACCESO {n}", font=font(BOLD, 26), fill=BLANCO, anchor="mm")
    if brillo > 0:
        sh = Image.new("RGBA", (w, h), (255, 255, 255, 0)); sd = ImageDraw.Draw(sh)
        x0 = -120 + brillo * (w + 240)
        sd.polygon([(x0, 0), (x0 + 60, 0), (x0 - 40, h), (x0 - 100, h)], fill=(255, 255, 255, 90))
        sh.putalpha(Image.composite(sh.getchannel("A"), Image.new("L", (w, h), 0), m)); im.alpha_composite(sh)
    big = Image.new("RGBA", (w + 2 * PADX, h + 2 * PADY), (0, 0, 0, 0)); big.alpha_composite(im, (PADX, PADY))
    if gratis > 0:                                   # la pegatina GRATIS en la esquina de arriba, sin tapar el texto
        s = texto("GRATIS", BLACK, 30, color=(255, 255, 255), trazo=0)
        st = Image.new("RGBA", (s.width + 20, s.height + 6), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
        sd.rounded_rectangle([0, 0, st.width - 1, st.height - 1], radius=10, fill=(26, 150, 72), outline=BLANCO, width=3)
        st.alpha_composite(s, (10, 3)); st = st.rotate(14, expand=True, resample=Image.BICUBIC)
        sc = max(0.01, ease_out_back(gratis))
        st = st.resize((max(1, int(st.width * sc)), max(1, int(st.height * sc))), Image.LANCZOS)
        cx, cy = PADX + w - 30, PADY - 14
        big.alpha_composite(st, (int(cx - st.width / 2), int(max(0, cy - st.height / 2))))
    return big

def corazon(size, color=ROJO):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); s = size
    d.ellipse([0, s * 0.08, s * 0.55, s * 0.6], fill=color); d.ellipse([s * 0.45, s * 0.08, s, s * 0.6], fill=color)
    d.polygon([(s * 0.04, s * 0.42), (s * 0.96, s * 0.42), (s * 0.5, s * 0.95)], fill=color)
    return im

def icono_check(size=44):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([0, 0, size - 1, size - 1], fill=NAR)
    d.line([(size * 0.27, size * 0.52), (size * 0.44, size * 0.7), (size * 0.75, size * 0.32)], fill=BLANCO, width=max(3, size // 9))
    return im

REQ = [("Sigue a Bomberados y a Élite Bomberos", None),
       ("Dale ❤ a esta publicación", None),
       ("Compártela con 3 personas como mínimo", None),
       ("Comenta mencionando a 5 personas", "cuantos más comentarios, más posibilidades"),
       ("Súbela a tus historias", "más posibilidades de ganar")]

def panel_requisitos(k):
    """k: 0..1 cuántos puntos se ven (aparecen uno a uno)."""
    w, h = 960, 560
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=34, fill=(16, 12, 8, 222), outline=(255, 150, 60, 200), width=3)
    d.text((40, 44), "REQUISITOS", font=font(BLACK, 40), fill=AMA, anchor="lm")
    d.text((w - 40, 44), "hasta el domingo", font=font(BOLD, 30), fill=(255, 200, 150), anchor="rm")
    y = 104
    for i, (a, b) in enumerate(REQ):
        v = min(1.0, max(0.0, k * len(REQ) - i))
        if v <= 0: break
        row = Image.new("RGBA", (w - 60, 88), (0, 0, 0, 0)); rd = ImageDraw.Draw(row)
        row.alpha_composite(icono_check(46), (0, 6))
        a2 = a.replace("❤", "♥")
        rd.text((66, 28), a2, font=font(BOLD, 33), fill=BLANCO, anchor="lm")
        if b: rd.text((66, 66), b, font=font(SEMI, 25), fill=(255, 190, 120), anchor="lm")
        if v < 1:
            al = row.getchannel("A").point(lambda q: int(q * ease_out(v))); row.putalpha(al)
        im.alpha_composite(row, (int(30 + (1 - ease_out(v)) * 40), y))
        y += 92 if b else 78
    return im

# ------------------------------------------------------------------ subtítulos (2–4 palabras, la que se dice en amarillo)
def grupos(words, maxw=900, fsize=56):
    out, cur = [], []
    f = font(BLACK, fsize)
    for w in words:
        test = " ".join(x["w"] for x in cur + [w])
        brk = cur and (f.getlength(test) > maxw or len(cur) >= 4 or cur[-1]["w"][-1] in ".,?!:…" or (w["start"] - cur[-1]["end"]) > 0.45)
        if brk: out.append(cur); cur = []
        cur.append(w)
    if cur: out.append(cur)
    return out

def subtitulo(cap, g, t, y, fsize=56):
    f = font(BLACK, fsize); trazo = 7
    txt = [w["w"] for w in g]
    widths = [f.getlength(x) for x in txt]; sp = f.getlength(" ")
    total = sum(widths) + sp * (len(txt) - 1)
    a = env(t, g[0]["start"] - 0.06, g[-1]["end"] + 0.12, 0.08, 0.1)
    if a <= 0: return
    pop = ease_out_back(min(1, (t - g[0]["start"] + 0.06) / 0.16)) if t < g[0]["start"] + 0.2 else 1.0
    im = Image.new("RGBA", (int(total) + 40, fsize + 50), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    x = 20
    for w, ww in zip(g, widths):
        hot = w["start"] - 0.04 <= t <= w["end"] + 0.06
        d.text((x, 14), w["w"], font=f, fill=AMA if hot else BLANCO, stroke_width=trazo, stroke_fill=(10, 8, 6))
        x += ww + sp
    cap.pegar(im, OW / 2, y, escala=0.92 + 0.08 * pop, alfa=a)
