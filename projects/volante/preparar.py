"""Baja (con caché) lo que la escena de «El volante sin barra» necesita y no está en el repo: el HDRI del estudio (Poly Haven, CC0,
studio_small_09 a 2k), en bomberados/plantillas/realismo/cache/ph/hdri/ (web/estudio.js lo lee de ahí), y three.js r170 en web/node_modules.

    python3 projects/volante/preparar.py
"""
import importlib.util
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = ["studio_small_09"]


def main():
    n = 0
    for h in HDRIS:
        dst = os.path.join(K.CACHE, "ph", "hdri", h + "_2k.hdr")
        if os.path.exists(dst) and os.path.getsize(dst) > 1_000_000:
            continue
        f = K.api("files/" + h)["hdri"]["2k"]["hdr"]
        n += K.fetch(f["url"], dst, f["size"])
    web = os.path.join(HERE, "web")
    if not os.path.exists(os.path.join(web, "node_modules/three/build/three.module.js")):
        subprocess.run(["npm", "install", "--no-audit", "--no-fund", "--silent"], cwd=web, check=True)
    print(f"escena del volante al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
