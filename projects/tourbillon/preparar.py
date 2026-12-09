"""Baja (con caché) lo que «El Bugatti Tourbillon por dentro» usa además del kit de realismo de Bomberados (Poly Haven, CC0): los HDRI del estudio
blanco y las texturas que añada cada pieza (apuntadas con el nombre de la pieza). Lo deja en bomberados/plantillas/realismo/cache/ (fuera del repo), con los mismos nombres que usa el kit.

    bash bomberados/plantillas/realismo/preparar.sh && python3 projects/tourbillon/preparar.py
"""
import importlib.util
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = [
    "white_studio_05", "white_studio_03", "monochrome_studio_02", "studio_small_09",   # el estudio blanco infinito (main.js, ENTORNOS)
]
FONDOS = []
TEXTURES = {   # nombre corto → id de Poly Haven (diff, nor, rough, ao a 2k). Del kit ya hay: metal, chapa, hormigon, cuero, moqueta…
}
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
    print(f"assets del Tourbillon al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
