"""Baja (con caché) lo que «El programa de la Luna» usa además del kit de realismo de Bomberados (Poly Haven, CC0): los HDRI y las
texturas del Niágara (de base) y lo que añada cada pieza (apuntado con el nombre de la pieza). Lo deja en bomberados/plantillas/realismo/cache/
(fuera del repo), con los mismos nombres que usa el kit.

    python3 bomberados/plantillas/realismo/fetch_assets.py && python3 projects/luna/preparar.py
"""
import importlib.util
import json
import os
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = ["studio_small_09", "monochrome_studio_02", "ferndale_studio_11", "overcast_soil_puresky", "kloofendal_48d_partly_cloudy_puresky",
         "qwantani_dusk_2_puresky", "dikhololo_night", "machine_shop_02"]
FONDOS = ["overcast_soil_puresky", "kloofendal_48d_partly_cloudy_puresky", "qwantani_dusk_2_puresky", "dikhololo_night"]   # la misma foto en JPG (más nítida) para el fondo: <nombre>_fondo.jpg
TEXTURES = {   # nombre corto → id de Poly Haven (diff, nor, rough, ao a 2k)
    "roca": "rock_face", "roca_musgo": "mossy_rock", "piedra": "castle_brick_07", "muro": "stone_wall",
    "hierro": "rusty_metal_02", "madera": "weathered_planks", "corteza": "bark_willow", "nieve": "snow_02",
    # central.js: sillares grises de cara rugosa (el edificio de 1895), tejado de pizarra y roca volada (las paredes del pozo)
    "sillar": "rough_block_wall", "pizarra": "roof_slates_03", "cantera": "quarry_wall_02",
    # central.js: la hierba de alrededor de la central vista desde lo alto (verde, con matas y alguna piedra)
    "pradera": "aerial_grass_rock",
    # luna.js: regolito lunar (polvo gris fino con granos y cráteres diminutos, escaneo de 3,1 m) para el suelo de la Luna
    "regolito": "moon_02",
    # rellenos.js: el atril de 1961 (caoba oscura barnizada) y la pared de paneles de madera de detrás
    "caoba": "dark_wood", "paneles": "dark_paneled_wood",
}
FONDOS += ["cloud_layers"]   # rellenos.js (plano «movil»): la foto que enseña el móvil (un campo con un camino y nubes)
# taller.js: la foto de la Luna llena («Moon nearside LRO 5000 (reflectance).jpg», Wikimedia Commons, NASA/GSFC/Arizona State University, dominio público)
LUNA_FOTO = "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Moon_nearside_LRO_5000_%28reflectance%29.jpg/1920px-Moon_nearside_LRO_5000_%28reflectance%29.jpg"
RES = "2k"


def main():
    n = 0
    for h in HDRIS:
        f = K.api("files/" + h)["hdri"]["2k"]["hdr"]
        n += K.fetch(f["url"], os.path.join(K.CACHE, "ph", "hdri", h + "_2k.hdr"), f["size"])
    for h in FONDOS:
        t = K.api("files/" + h)["tonemapped"]
        n += K.fetch(t["url"], os.path.join(K.CACHE, "ph", "hdri", h + "_fondo.jpg"), t["size"])
    for name, pid in TEXTURES.items():
        d = K.api("files/" + pid)
        for key, short in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
            if key in d and RES in d[key]:
                f = d[key][RES]["jpg"]
                n += K.fetch(f["url"], os.path.join(K.CACHE, "ph", "tex", name, f"{short}.jpg"), f["size"])
        json.dump({"id": pid, "res": RES}, open(os.path.join(K.CACHE, "ph", "tex", name, "info.json"), "w"))
    # taller.js: la foto de la Luna. Va también en el repo (assets/luna_llena.jpg, dominio público) para no depender de Wikimedia, que a
    # veces responde 429 a las descargas automáticas: sin ella, la Luna saldría dibujada en esa máquina y no casaría con las demás
    dst, src = os.path.join(K.CACHE, "luna", "luna_llena.jpg"), os.path.join(HERE, "assets", "luna_llena.jpg")
    if not os.path.exists(dst) and os.path.exists(src):
        os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(src, dst); n += 1
    try: n += K.fetch(LUNA_FOTO, dst)
    except SystemExit as e: print("aviso (taller.js):", e)
    if not os.path.exists(dst): raise SystemExit("ERROR: falta la foto de la Luna (assets/luna_llena.jpg)")
    print(f"assets de la Luna al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
