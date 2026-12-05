"""Baja (con caché) lo que el vídeo de la turbina usa además del kit de realismo de Bomberados (Poly Haven, CC0):
HDRI de estudio (cajas de luz, fondo negro) y de cielo (vuelo: el motor visto desde la ventanilla), y texturas si hacen falta.
Lo deja en bomberados/plantillas/realismo/cache/ (fuera del repo), con los mismos nombres que usa el kit.

    python3 bomberados/plantillas/realismo/fetch_assets.py && python3 projects/turbina/preparar.py
"""
import importlib.util
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = ["studio_small_09", "monochrome_studio_02", "ferndale_studio_11", "cloud_layers", "kloofendal_48d_partly_cloudy_puresky"]
FONDOS = ["cloud_layers", "kloofendal_48d_partly_cloudy_puresky"]   # la misma foto en JPG (más nítida) para el fondo: <nombre>_fondo.jpg
TEXTURES = {}   # nombre corto → id de Poly Haven (diff, nor, rough, ao a 2k)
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
    print(f"assets de la turbina al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
