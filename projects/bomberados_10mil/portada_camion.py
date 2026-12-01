# Portada del sorteo con la foto del bombero delante del camión (la foto tal cual, sin retocar a la persona): recorte a 4:5,
# un degradado oscuro arriba para que se lea, y encima «ESPECIAL 10K SEGUIDORES», SORTEO, la pastilla, las 3 tarjetas de
# Bomberados PRO y la pegatina «hasta el domingo». → out/portada_sorteo_camion.jpg
import os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import rotulos as RT
from foto import tarjeta_navidad

OW, OH = 1080, 1350
FOTO = os.environ.get("FOTO", f"{HERE}/out/fotos/camion.jpg")

def main():
    im = Image.open(FOTO).convert("RGB")
    W, H = im.size                                   # 1125×1500 → recorte 4:5 (se quita un poco de abajo)
    ch = int(W * OH / OW); y0 = int(os.environ.get("Y0", "20"))
    im = im.crop((0, y0, W, y0 + ch)).resize((OW, OH), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    yy = np.linspace(0, 1, OH, dtype=np.float32)[:, None, None]
    a = a * (1 - 0.5 * np.clip((0.36 - yy) / 0.36, 0, 1) ** 1.2)      # solo arriba (el parabrisas y el techo), la persona no se toca
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
    cap = RT.Capa()
    cap.pegar(RT.texto("ESPECIAL 10K SEGUIDORES", RT.BLACK, 36, color=(255, 214, 120), sombra_glow=(0, 0, 0, 160)), OW / 2, 52)
    cap.pegar(RT.texto("SORTEO", RT.BEBAS, 230, color=RT.BLANCO, sombra_glow=(255, 110, 30, 200)), OW / 2, 166)
    cap.pegar(RT.pastilla("3 ACCESOS A BOMBERADOS PRO", RT.BLACK, 34, (210, 30, 34, 245), padx=30, pady=15), OW / 2, 290)
    for j in range(3):
        t = tarjeta_navidad(j + 1).rotate((1 - j) * 6, expand=True, resample=Image.BICUBIC)
        cap.pegar(t, OW / 2 + (j - 1) * 320, 414 + abs(j - 1) * 12, escala=0.84)
    b = Image.new("RGBA", (230, 230), (0, 0, 0, 0)); bd = ImageDraw.Draw(b)
    bd.ellipse([6, 6, 224, 224], fill=(30, 28, 26), outline=(255, 214, 120), width=6)
    bd.ellipse([22, 22, 208, 208], outline=(255, 214, 120, 150), width=2)
    bd.text((115, 90), "HASTA EL", font=RT.font(RT.BLACK, 26), fill=RT.BLANCO, anchor="mm")
    bd.text((115, 132), "DOMINGO", font=RT.font(RT.BLACK, 31), fill=(255, 214, 120), anchor="mm")
    cap.pegar(b.rotate(-12, expand=True, resample=Image.BICUBIC), 965, 205, escala=0.88)
    img.alpha_composite(cap.im)
    out = f"{HERE}/out/portada_sorteo_camion.jpg"
    img.convert("RGB").save(out, quality=97, subsampling=0)
    print("ok", out)

if __name__ == "__main__":
    main()
