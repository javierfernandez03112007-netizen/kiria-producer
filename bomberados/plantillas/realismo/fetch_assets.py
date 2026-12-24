"""Baja (con caché) lo que usa el kit de realismo y que no se sube al repo:
- Poly Haven (CC0): HDRI de calle de día, texturas PBR (color, normal GL, rugosidad, AO) a 1k y objetos de calle en glTF a 1k.
- MakeHuman (assets CC0): malla base, esqueleto, pesos y targets de forma → bake_mh.py los convierte en cache/mh_*.json.

    python3 bomberados/plantillas/realismo/fetch_assets.py [--res 2k] [--hdri wide_street_02]

Lo ya bajado no se vuelve a pedir (se mira el tamaño). Todo en bomberados/plantillas/realismo/cache/ (en .gitignore).
"""
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache")
RES = sys.argv[sys.argv.index("--res") + 1] if "--res" in sys.argv else "1k"
HDRIS = ["wide_street_01", "wide_street_02", "german_town_street"]
if "--hdri" in sys.argv:
    HDRIS.append(sys.argv[sys.argv.index("--hdri") + 1])

# nombre en el kit → id de Poly Haven
TEXTURES = {
    "asfalto": "asphalt_02", "acera": "concrete_pavement", "baldosa": "rectangular_paving",
    "fachada": "painted_plaster_wall", "fachada2": "grey_plaster_02", "ladrillo": "brick_wall_001",
    "hierba": "sparse_grass", "tierra": "dirt", "metal": "metal_plate", "chapa": "box_profile_metal_sheet",
    "tela_traje": "denim_fabric_04", "vaquero": "denim_fabric", "cuero": "fabric_leather_02", "hormigon": "brushed_concrete",
}
MODELS = ["fire_hydrant", "street_lamp_01", "concrete_road_barrier", "metal_trash_can", "utility_box_01",
          "modular_street_seating", "power_box_01", "potted_plant_02"]
MH_BASE = "https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/"
MH_FILES = ["3dobjs/base.obj", "rigs/default.mhskel", "rigs/default_weights.mhw"] + [
    "targets/macrodetails/" + t + ".target" for t in (
        "caucasian-male-young", "caucasian-female-young", "universal-male-young-maxmuscle-averageweight",
        "universal-male-young-averagemuscle-maxweight", "height/male-young-averagemuscle-averageweight-maxheight",
        "universal-male-young-averagemuscle-minweight", "universal-male-young-minmuscle-averageweight")]


def fetch(url, dst, size=None):
    if os.path.exists(dst) and (size is None or os.path.getsize(dst) == size) and os.path.getsize(dst) > 0:
        return False
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    for i in range(4):
        r = subprocess.run(["curl", "-sfL", "--max-time", "300", "-o", dst + ".part", url])
        if r.returncode == 0:
            os.replace(dst + ".part", dst)
            return True
        time.sleep(2 ** i)
    raise SystemExit(f"no pude bajar {url}")


def api(path):
    dst = os.path.join(CACHE, "ph", "_api", path.replace("/", "_") + ".json")
    if not os.path.exists(dst):
        fetch("https://api.polyhaven.com/" + path, dst)
    return json.load(open(dst))


def main():
    n = 0
    for h in HDRIS:
        f = api("files/" + h)["hdri"]["2k"]["hdr"]
        n += fetch(f["url"], os.path.join(CACHE, "ph", "hdri", h + "_2k.hdr"), f["size"])
    for name, pid in TEXTURES.items():
        d = api("files/" + pid)
        for key, short in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
            if key in d and RES in d[key]:
                f = d[key][RES]["jpg"]
                n += fetch(f["url"], os.path.join(CACHE, "ph", "tex", name, f"{short}.jpg"), f["size"])
        json.dump({"id": pid, "res": RES}, open(os.path.join(CACHE, "ph", "tex", name, "info.json"), "w"))
    for m in MODELS:
        g = api("files/" + m)["gltf"][RES]["gltf"]
        base = os.path.join(CACHE, "ph", "models", m)
        n += fetch(g["url"], os.path.join(base, m + ".gltf"), g["size"])
        for rel, f in g["include"].items():
            n += fetch(f["url"], os.path.join(base, rel), f["size"])
    for p in MH_FILES:
        n += fetch(MH_BASE + p, os.path.join(CACHE, "mh", os.path.basename(p)))
    print(f"assets al día en {CACHE} ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
