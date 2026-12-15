"""Baja los archivos de un enlace de Google Drive (carpeta o archivo) tal cual, sin que se compriman.

    python3 engine/baja_drive.py <enlace de Drive> <carpeta de destino> [IMG_9060 IMG_9061 …]   (los nombres: solo esos)

Por qué (15-12-2026, entrevistas de «La IA en la calle»): la app de Claude comprime al subirlos los vídeos de más de ≈ 30 MB
(los dejó en 720p a 2,4 Mbps y se veían borrosos al ampliarlos); por un enlace de Drive llegan los originales del iPhone
(1080p HEVC a ≈ 12 Mbps). A Javi: subirlos con la app de Drive (+ → Subir → Fotos y vídeos) y compartir la carpeta con
«cualquier persona con el enlace».
El entorno tiene que dejar drive.google.com (la lista de la carpeta) y drive.usercontent.google.com (las descargas).
gdown sirve para leer la carpeta, pero sus descargas van por doc-*.googleusercontent.com, que no está permitido: aquí cada
archivo se baja por drive.usercontent.google.com/download (con el «confirm» del aviso de archivos grandes)."""
import os
import re
import sys

import requests

URL_BAJA = "https://drive.usercontent.google.com/download"


def lista(enlace, dst):
    """[(nombre, id)] de la carpeta o del archivo del enlace."""
    m = re.search(r"/folders/([\w-]+)", enlace)
    if m:
        import gdown                                              # pip install gdown
        fs = gdown.download_folder(url=f"https://drive.google.com/drive/folders/{m.group(1)}", output=dst, quiet=True,
                                   skip_download=True)
        return [(os.path.basename(f.path), f.id) for f in fs]
    m = re.search(r"/file/d/([\w-]+)", enlace) or re.search(r"[?&]id=([\w-]+)", enlace)
    if not m:
        sys.exit("no reconozco el enlace de Drive")
    return [(None, m.group(1))]


def baja(s, nombre, fid, dst):
    params = dict(id=fid, export="download", confirm="t")
    r = s.get(URL_BAJA, params=params, stream=True, timeout=60)
    if "text/html" in r.headers.get("Content-Type", ""):         # el aviso de «no se puede analizar»: se manda su formulario
        campos = dict(re.findall(r'name="([^"]+)" value="([^"]*)"', r.text))
        if not campos:
            print(f"{nombre or fid}: Drive devolvió una página sin el archivo (¿está compartido con «cualquier persona con el enlace»?)")
            return
        r = s.get(URL_BAJA, params=campos, stream=True, timeout=60)
    r.raise_for_status()
    if not nombre:
        m = re.search(r'filename="([^"]+)"', r.headers.get("Content-Disposition", ""))
        nombre = m.group(1) if m else fid
    ruta = os.path.join(dst, nombre)
    n = 0
    with open(ruta + ".part", "wb") as f:
        for b in r.iter_content(1 << 20):
            f.write(b)
            n += len(b)
    os.replace(ruta + ".part", ruta)
    print(f"{nombre}: {n / 1e6:.1f} MB")


if __name__ == "__main__":
    enlace, dst, solo = sys.argv[1], sys.argv[2], sys.argv[3:]
    os.makedirs(dst, exist_ok=True)
    s = requests.Session()
    for nombre, fid in lista(enlace, dst):
        if solo and nombre and os.path.splitext(nombre)[0] not in solo:
            continue
        baja(s, nombre, fid, dst)
