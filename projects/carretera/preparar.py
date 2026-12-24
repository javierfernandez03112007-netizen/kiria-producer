"""Baja (con caché) lo que la escena de «La carretera que carga» necesita y no está en el repo (Poly Haven, CC0) en
bomberados/plantillas/realismo/cache/ph/ (hdri/, tex/<id>/, models/<id>/), y three.js r170 en web/node_modules.
El coche (Khronos «Car Concept», CC BY 4.0) va en web/assets/coche/CarConcept.glb (en el repo).

    python3 projects/carretera/preparar.py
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

HDRIS = ["hochsal_field", "qwantani_dusk_2", "studio_small_09"]   # la A10 de día, Japón al anochecer, el estudio del móvil
# texturas: carpeta en la caché → (id de Poly Haven, resolución)
TEXTURAS = {
    "asphalt_02": ("asphalt_02", "2k"),                    # el asfalto de la autopista (se ve de cerca, a ras de rueda)
    "aerial_grass_rock": ("aerial_grass_rock", "1k"),      # los campos de al lado
    "hierba": ("sparse_grass", "1k"),                      # la hierba de cerca (briznas)
    "coast_sand_rocks_02": ("coast_sand_rocks_02", "1k"),  # la grava de la zanja de las bobinas
    "hormigon": ("brushed_concrete", "1k"),                # la mediana y las losas de las cajas
    "worn_planks": ("worn_planks", "1k"),                  # la mesa del móvil
    "tela_traje": ("denim_fabric_04", "1k"),
}
MODELOS = ["utility_box_01"]                               # la caja de control junto a la carretera


def main():
    n = 0
    for h in HDRIS:
        dst = os.path.join(K.CACHE, "ph", "hdri", h + "_2k.hdr")
        if not (os.path.exists(dst) and os.path.getsize(dst) > 1_000_000):
            f = K.api("files/" + h)["hdri"]["2k"]["hdr"]
            n += K.fetch(f["url"], dst, f["size"])
    for carpeta, (pid, res) in TEXTURAS.items():
        d = K.api("files/" + pid)
        for key, short in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
            if key in d and res in d[key]:
                f = d[key][res]["jpg"]
                n += K.fetch(f["url"], os.path.join(K.CACHE, "ph", "tex", carpeta, f"{short}.jpg"), f["size"])
        os.makedirs(os.path.join(K.CACHE, "ph", "tex", carpeta), exist_ok=True)
        json.dump({"id": pid, "res": res}, open(os.path.join(K.CACHE, "ph", "tex", carpeta, "info.json"), "w"))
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
    print(f"escena de la carretera al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
