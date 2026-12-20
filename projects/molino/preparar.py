"""Baja (con caché) lo que la escena de «El niño del molino» necesita y no está en el repo (todo de Poly Haven, CC0) en
bomberados/plantillas/realismo/cache/ph/ (hdri/, tex/<id>/, models/<id>/), y three.js r170 en web/node_modules.

    python3 projects/molino/preparar.py
"""
import importlib.util
import json
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = ["qwantani_dusk_2"]
# texturas: id de Poly Haven → resolución (las que se ven de cerca, a 2k)
TEXTURAS = {
    "bark_bluegum": "2k",               # los troncos de eucalipto de la torre (blue gum, como los de verdad)
    "rusty_metal_02": "2k",             # la bici oxidada, el buje
    "thatch_roof_angled": "2k",         # el tejado de paja
    "red_laterite_soil_stones": "2k",   # la tierra roja (laterita, la de Malawi)
    "clay_block_wall": "1k",            # las paredes de adobe
    "clay_plaster": "1k",               # el revoque de barro de dentro
    "mud_cracked_dry_03": "1k",         # la tierra rajada (hambruna)
    "worn_planks": "1k",                # suelo y mesas de la biblioteca, el escenario
    "worn_cracked_plaster": "1k",       # las paredes de la biblioteca
}
MODELOS = ["lightbulb_01", "pull_chain_light_socket", "wooden_bookshelf_worn", "book_encyclopedia_set_01", "decorative_book_set_01",
           "rusted_wheel_rim_01", "rusted_wheel_rim_02", "old_tyre", "can_rusted", "barrel_03", "metal_jerrycan", "oil_tin",
           "small_wooden_table_01", "wooden_stool_01", "grass_medium_01", "grass_medium_02", "wild_rooibos_bush", "tree_stump_01",
           "wooden_bucket_01", "pot_enamel_01"]


def main():
    n = 0
    for h in HDRIS:
        dst = os.path.join(K.CACHE, "ph", "hdri", h + "_2k.hdr")
        if not (os.path.exists(dst) and os.path.getsize(dst) > 1_000_000):
            f = K.api("files/" + h)["hdri"]["2k"]["hdr"]
            n += K.fetch(f["url"], dst, f["size"])
    for pid, res in TEXTURAS.items():
        d = K.api("files/" + pid)
        for key, short in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
            if key in d and res in d[key]:
                f = d[key][res]["jpg"]
                n += K.fetch(f["url"], os.path.join(K.CACHE, "ph", "tex", pid, f"{short}.jpg"), f["size"])
        json.dump({"id": pid, "res": res}, open(os.path.join(K.CACHE, "ph", "tex", pid, "info.json"), "w"))
    for m in MODELOS:
        d = K.api("files/" + m)
        if "gltf" not in d or "1k" not in d["gltf"]:
            print("sin glTF 1k:", m, "→", ", ".join(d.keys()))
            continue
        g = d["gltf"]["1k"]["gltf"]
        base = os.path.join(K.CACHE, "ph", "models", m)
        n += K.fetch(g["url"], os.path.join(base, m + ".gltf"), g["size"])
        for rel, f in g["include"].items():
            n += K.fetch(f["url"], os.path.join(base, rel), f["size"])
    web = os.path.join(HERE, "web")
    if not os.path.exists(os.path.join(web, "node_modules/three/build/three.module.js")):
        subprocess.run(["npm", "install", "--no-audit", "--no-fund", "--silent"], cwd=web, check=True)
    print(f"escena del molino al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
