"""Baja (con caché) lo que el vídeo del ABS usa además del kit de realismo de Bomberados (Poly Haven, CC0):
HDRI de la plaza mojada de noche, del estudio con tubos de luz y del circuito, y texturas de asfalto y moqueta a 2k.
Lo deja en bomberados/plantillas/realismo/cache/ (fuera del repo), con los mismos nombres que usa el kit.

    python3 bomberados/plantillas/realismo/fetch_assets.py && python3 projects/abs/preparar.py
"""
import importlib.util
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = ["vignaioli_night", "ferndale_studio_11", "zwartkops_curve_afternoon", "studio_small_09", "monochrome_studio_02", "hansaplatz"]
FONDOS = ["hansaplatz"]   # la misma foto en JPG de 8k (más nítida) para el fondo de la carretera: <nombre>_fondo.jpg
TEXTURES = {"asfalto_fino": "asphalt_track", "asfalto_limpio": "clean_asphalt", "moqueta": "dirty_carpet"}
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
    print(f"assets del ABS al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
