# Foto del sorteo (primera del carrusel, 1080×1350): la mejor de las 4 (agachado, señalando arriba), recortada y puesta en
# el fondo navideño de bombero (render de Cycles), con «SORTEO» en grande y las tres tarjetas de Bomberados PRO encima,
# a las que señala. → out/foto_sorteo.jpg
import os, sys, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import estudio_comp as E
import rotulos as RT

SCR = "/tmp/claude-0/-home-user-kiria-producer/ee500815-51d8-53ab-be32-bb2d2734b5d1/scratchpad"
FOTO = os.environ.get("FOTO", f"{SCR}/fotos/foto_29194_4.jpg")
OW, OH = 1080, 1350
TEMA = os.environ.get("TEMA", "claro")          # claro (blanquecino con cosas de bombero) | navidad
S, OX, OY = 0.6, 203, 152                      # foto → cartel: x' = OX + x·S

def recorte(I):
    import seg
    a0 = seg.alpha(I[:, :, ::-1].copy(), "isnet-general-use")
    hard = (a0 > 0.5).astype(np.uint8)
    far = cv2.dilate(hard, np.ones((61, 61), np.uint8)) == 0
    m = far.astype(np.float32)
    Bf = cv2.GaussianBlur(I.astype(np.float32) * m[:, :, None], (0, 0), 25) / np.maximum(cv2.GaussianBlur(m, (0, 0), 25)[:, :, None], 1e-3)
    B = np.where(far[:, :, None], I.astype(np.float32), Bf)
    wall = np.ones(a0.shape, np.float32)
    a, araw, F, hz = E.matte(I.astype(np.float32), a0, B, wall, None, pelo=False)
    # nada de suelo ni hierbajos: lo que no es la persona fuera
    num, lab, st, _ = cv2.connectedComponentsWithStats((a > 0.5).astype(np.uint8))
    keep = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); main = cv2.dilate((lab == keep).astype(np.uint8), np.ones((15, 15), np.uint8))
    a = a * main
    return a, B, F

def fondo():
    if TEMA == "claro":
        f = f"{HERE}/out/claro/fondo.npy"
        if not os.path.exists(f): f = f"{HERE}/out/claro/test.npy"
        x = np.load(f).astype(np.float32)[:, :, ::-1].copy()
        if x.shape[:2] != (OH, OW): x = cv2.resize(x, (OW, OH), interpolation=cv2.INTER_CUBIC)
        k = float(os.environ.get("EXPF", "1.05"))
        return np.clip(x * k / (1 + 0.12 * x * k), 0, 1)
    f = f"{HERE}/out/nav/fondo.npy"
    if not os.path.exists(f): f = f"{HERE}/out/nav/test.npy"            # prueba mientras se renderiza el bueno
    x = np.load(f).astype(np.float32)[:, :, ::-1].copy()
    if x.shape[:2] != (OH, OW): x = cv2.resize(x, (OW, OH), interpolation=cv2.INTER_CUBIC)
    hi = np.clip(x - 1.2, 0, None)
    x = x + E.gblur(hi, 10) * 0.35 + E.gblur(hi, 34) * 0.25
    d = E.hable(x * float(os.environ.get("EXPF", "1.4")))
    return E.lin(E.srgb(d))                      # lineal 0..1 (BGR)

def tarjeta_navidad(n):
    t = RT.tarjeta(n)
    w, h = t.size
    im = Image.new("RGBA", (w, h + 40), (0, 0, 0, 0)); im.alpha_composite(t, (0, 40))
    d = ImageDraw.Draw(im); cx = w // 2; cy = 40 + 48 + 6
    # lazo dorado arriba (como la etiqueta de un regalo)
    for k in (-1, 1):
        d.ellipse([cx + k * 6 - (32 if k < 0 else 0), cy - 56, cx + k * 6 + (0 if k < 0 else 32), cy - 20], outline=(232, 186, 82), width=9)
    d.ellipse([cx - 11, cy - 34, cx + 11, cy - 14], fill=(214, 160, 60))
    for k in (-1, 1): d.polygon([(cx, cy - 20), (cx + k * 26, cy + 14), (cx + k * 12, cy + 16)], fill=(214, 160, 60))
    return im

def main():
    I = cv2.imread(FOTO)
    a, B, F = recorte(I)
    Il, Bl, Fl = E.lin(I.astype(np.float32)), E.lin(B), E.lin(np.clip(F, 0, 255))
    A = a[:, :, None]
    s = E.smooth(a, 0.12, 0.65)[:, :, None]
    Fh = np.clip((Il - (1 - A) * Bl) / np.maximum(A, 0.04), 0, 1.5)
    Fp = Fh * s + Fl * (1 - s)
    # luz de interior: algo más cálida y un poco menos de luz que al sol, más luz por la izquierda (el árbol)
    H, W = a.shape
    X = np.arange(W, dtype=np.float32)[None, :]; Y = np.arange(H, dtype=np.float32)[:, None]
    lr = 1 + 0.08 * np.tanh((W * 0.5 - X) / 300.0)
    if TEMA == "navidad":
        warm = np.array([0.86, 0.95, 1.07], np.float32)   # BGR
        Fp = Fp * lr[:, :, None] * warm * float(os.environ.get("EXPP", "1.0"))
    # al cartel
    M = np.array([[S, 0, OX], [0, S, OY]], np.float32)
    Fp_c = cv2.warpAffine(Fp, M, (OW, OH), flags=cv2.INTER_AREA)
    a_c = cv2.warpAffine(a, M, (OW, OH), flags=cv2.INTER_AREA)
    bg = fondo()
    # borde cálido por la izquierda (luces del árbol) y «light wrap»
    edge = np.clip(a_c - cv2.GaussianBlur(a_c, (0, 0), 3), 0, 1) * 2
    side = np.clip((OW * 0.5 - np.arange(OW)[None, :]) / (OW * 0.3), 0, 1)
    if TEMA == "navidad": Fp_c = Fp_c + (edge * side)[:, :, None] * np.array([0.05, 0.16, 0.42], np.float32) * 0.3
    wrap = (cv2.GaussianBlur(1 - a_c, (0, 0), 4) * a_c)[:, :, None]
    Fp_c = Fp_c + wrap * (E.gblur(bg, 8, 2) - Fp_c) * (0.2 if TEMA == "navidad" else 0.08)
    # sombras: contacto bajo los pies y una sombra suave en la pared, hacia la derecha (la luz viene de la izquierda)
    ys, xs = np.nonzero(a_c > 0.5)
    foot = ys.max()
    feet = (a_c > 0.5) & (np.arange(OH)[:, None] > foot - 30)
    sh = np.zeros((OH, OW), np.float32)
    fx = xs[ys > foot - 30]
    for x0 in (fx.min(), fx.max()):
        cv2.ellipse(sh, (int(x0 + (30 if x0 == fx.min() else -30)), int(foot)), (70, 14), 0, 0, 360, 1.0, -1)
    cv2.ellipse(sh, (int((fx.min() + fx.max()) / 2), int(foot - 6)), (int((fx.max() - fx.min()) / 2 + 40), 26), 0, 0, 360, 0.6, -1)
    sh = cv2.GaussianBlur(sh, (0, 0), 14)
    wsh = cv2.GaussianBlur(np.roll(np.roll(a_c, 38, 1), -6, 0), (0, 0), 22)
    wall_zone = np.clip((1146 - np.arange(OH)[:, None]) / 40.0, 0, 1)
    bg = bg * (1 - 0.55 * sh[:, :, None]) * (1 - 0.28 * (wsh * wall_zone)[:, :, None])
    out = a_c[:, :, None] * Fp_c + (1 - a_c[:, :, None]) * bg
    # oscurecer arriba para que se lea el título
    yy = np.linspace(0, 1, OH, dtype=np.float32)[:, None, None]
    if TEMA == "navidad": out = out * (1 - 0.45 * np.clip((0.42 - yy) / 0.42, 0, 1) ** 1.3)
    else:
        xx = np.linspace(-1, 1, OW, dtype=np.float32)[None, :, None]; y2 = np.linspace(-1, 1, OH, dtype=np.float32)[:, None, None]
        out = out * (1 - 0.07 * (xx ** 2 + y2 ** 2))
    o = E.srgb(out)
    # nitidez: más en la persona (la foto original viene algo blanda) y un poco en el fondo
    if TEMA == "navidad":
        k = (float(os.environ.get("NITIDEZ", "1.1")) * a_c + 0.5 * (1 - a_c))[:, :, None]
        o = np.clip(o + k * (o - cv2.GaussianBlur(o, (0, 0), 1.2)), 0, 255)
        o = np.clip(o + 0.35 * a_c[:, :, None] * (o - cv2.GaussianBlur(o, (0, 0), 4.0)), 0, 255)
    else:                                            # solo el fondo un poco más nítido; la persona, tal cual
        k = (0.4 * (1 - a_c))[:, :, None]
        o = np.clip(o + k * (o - cv2.GaussianBlur(o, (0, 0), 1.2)), 0, 255)
    rng = np.random.default_rng(5)
    gr = cv2.resize(rng.normal(0, 1, (OH // 2, OW // 2)).astype(np.float32), (OW, OH))[:, :, None] * 0.8
    o = np.clip(o + gr * (1 - a_c[:, :, None]), 0, 255).astype(np.uint8)
    img = Image.fromarray(o[:, :, ::-1]).convert("RGBA")
    cap = RT.Capa()
    # nieve suave arriba
    for k in range(70 if TEMA == "navidad" else 0):
        x, y = rng.uniform(0, OW), rng.uniform(0, 640); r = rng.uniform(1.5, 4.5)
        f = Image.new("RGBA", (24, 24), (0, 0, 0, 0)); ImageDraw.Draw(f).ellipse([12 - r, 12 - r, 12 + r, 12 + r], fill=(255, 255, 255, int(rng.uniform(90, 200))))
        cap.pegar(f.filter(ImageFilter.GaussianBlur(r * 0.35)), x, y, sombra=False)
    if TEMA == "navidad":
        cap.pegar(RT.texto("ESPECIAL 10K SEGUIDORES", RT.BLACK, 36, color=(255, 214, 120), sombra_glow=(255, 150, 40, 120)), OW / 2, 58)
        cap.pegar(RT.texto("SORTEO", RT.BEBAS, 250, color=RT.BLANCO, sombra_glow=(255, 110, 30, 210)), OW / 2, 190)
    else:
        cap.pegar(RT.texto("ESPECIAL 10K SEGUIDORES", RT.BLACK, 36, color=(40, 34, 30)), OW / 2, 58, sombra=False)
        cap.pegar(RT.texto("SORTEO", RT.BEBAS, 250, color=(200, 22, 30)), OW / 2, 190)
    cap.pegar(RT.pastilla("3 ACCESOS A BOMBERADOS PRO", RT.BLACK, 36, (210, 30, 34, 245), padx=30, pady=16), OW / 2, 330)
    for j in range(3):
        t = tarjeta_navidad(j + 1).rotate((1 - j) * 6, expand=True, resample=Image.BICUBIC)
        cap.pegar(t, OW / 2 + (j - 1) * 335, 520 + abs(j - 1) * 14)
    # la pegatina redonda con el plazo
    b = Image.new("RGBA", (230, 230), (0, 0, 0, 0)); bd = ImageDraw.Draw(b)
    bd.ellipse([6, 6, 224, 224], fill=(28, 120, 62) if TEMA == "navidad" else (30, 28, 26), outline=(255, 214, 120), width=6)
    bd.ellipse([22, 22, 208, 208], outline=(255, 214, 120, 150), width=2)
    bd.text((115, 90), "HASTA EL", font=RT.font(RT.BLACK, 26), fill=RT.BLANCO, anchor="mm")
    bd.text((115, 132), "DOMINGO", font=RT.font(RT.BLACK, 31), fill=(255, 214, 120), anchor="mm")
    cap.pegar(b.rotate(-12, expand=True, resample=Image.BICUBIC), 962, 222, escala=0.92)
    img.alpha_composite(cap.im)
    img.convert("RGB").save(f"{HERE}/out/foto_sorteo.jpg", quality=97, subsampling=0)
    print("ok", f"{HERE}/out/foto_sorteo.jpg")

if __name__ == "__main__":
    main()
