"""Descarga recursos CC0 de Poly Haven a out/ph/ (no van al repositorio). Lo llama preparar.sh.
    python3 ph_get.py hdri <id> <res>        → out/ph/<id>_<res>.hdr
    python3 ph_get.py jpg <id>               → out/ph/<id>_tm.jpg (fondo 8k «tonemapped»)
    python3 ph_get.py model <id> <res>       → out/ph/<id>/<id>.gltf (+ bin y texturas)
"""
import json, os, sys, urllib.request, subprocess
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "ph")
os.makedirs(OUT, exist_ok=True)


def fetch(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 0:
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(["curl", "-sfL", "--retry", "4", "-o", dst + ".part", url], check=True)
    os.replace(dst + ".part", dst)


def files(i):
    out = subprocess.run(["curl", "-sfL", "--retry", "4", f"https://api.polyhaven.com/files/{i}"], capture_output=True, check=True).stdout
    return json.loads(out)


kind, i = sys.argv[1], sys.argv[2]
if kind == "hdri":
    r = sys.argv[3]
    fetch(f"https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/{r}/{i}_{r}.hdr", os.path.join(OUT, f"{i}_{r}.hdr"))
elif kind == "jpg":
    fetch(files(i)["tonemapped"]["url"], os.path.join(OUT, f"{i}_tm.jpg"))
elif kind == "model":
    r = sys.argv[3]
    g = files(i)["gltf"][r]["gltf"]
    d = os.path.join(OUT, i)
    fetch(g["url"], os.path.join(d, f"{i}.gltf"))
    for rel, v in g["include"].items():
        fetch(v["url"], os.path.join(d, rel))
print("ok", kind, i)
