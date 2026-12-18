"""Junta el render repartido del anuncio de la almohada: baja de origin los trozos (`chunks/<plano>_<A>_<B>.mp4`) de las ramas render-alm-*
y las marcas 2D de los rótulos (`marcas_<plano>.json`) de las ramas de las máquinas (alm-*) y de render, y saca los fotogramas del vídeo
a out/frames/fNNNNN.jpg (30 fps). El nombre del trozo dice dónde empieza: su fotograma k es el A + k del vídeo (sirve igual si B es el
último fotograma o el siguiente). Solo valen trozos de 1080×1920: las pruebas pequeñas se saltan.

    python3 juntar.py            # baja lo nuevo y lo extrae; al final dice qué fotogramas faltan
    python3 juntar.py --faltan   # solo dice qué falta
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, "..", ".."))
OUT = os.path.join(ROOT, "out")
TROZOS, FRAMES, MARCAS = (os.path.join(OUT, d) for d in ("trozos", "frames", "marcas"))
N = 1095                                   # fotogramas del vídeo: 36,5 s a 30 fps (la voz acaba a 35,40 y la tarjeta final se queda 1 s)
PLANOS = [("A", 0), ("B", 91), ("C", 190), ("D", 272), ("E", 374), ("F", 497), ("G", 581), ("H", 682), ("I", 832), ("J", 985)]


def git(*a, binario=False):
    r = subprocess.run(["git", "-C", REPO, *a], capture_output=True, check=True)
    return r.stdout if binario else r.stdout.decode()


def ramas():
    git("fetch", "-q", "origin", "+refs/heads/render-alm-*:refs/remotes/origin/render-alm-*", "+refs/heads/alm-*:refs/remotes/origin/alm-*")
    out = git("for-each-ref", "--format=%(refname:short)", "refs/remotes/origin/render-alm-*", "refs/remotes/origin/alm-*")
    return [r for r in out.split() if r]


def tam(p):
    s = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", p],
                       capture_output=True, text=True).stdout.strip()
    return tuple(int(x) for x in s.split(",")) if s else (0, 0)


def bajar():
    os.makedirs(TROZOS, exist_ok=True)
    os.makedirs(MARCAS, exist_ok=True)
    nuevos = []
    for r in ramas():
        render = "/render-alm-" in "/" + r
        for p in git("ls-tree", "-r", "--name-only", r).splitlines():
            b = os.path.basename(p)
            if render and "chunks/" in p and re.match(r"^[a-z]+_\d+_\d+\.mp4$", b):
                dst, tag = os.path.join(TROZOS, b), os.path.join(TROZOS, b + ".sha")
                sha = git("rev-parse", f"{r}:{p}").strip()
                if os.path.exists(dst) and os.path.exists(tag) and open(tag).read() == sha:
                    continue
                with open(dst, "wb") as fh:
                    fh.write(git("show", f"{r}:{p}", binario=True))
                open(tag, "w").write(sha)
                nuevos.append(b)
            elif re.match(r"^marcas_[A-Za-z]+\.json$", b):
                with open(os.path.join(MARCAS, b), "wb") as fh:
                    fh.write(git("show", f"{r}:{p}", binario=True))
    return nuevos


def extraer(nombres):
    os.makedirs(FRAMES, exist_ok=True)
    for b in sorted(nombres, key=lambda s: int(s.split("_")[-2])):
        src = os.path.join(TROZOS, b)
        if tam(src) != (1080, 1920):
            print("  salto", b, "(no es de 1080×1920:", tam(src), ")")
            continue
        a = int(b.split("_")[-2])
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-start_number", str(a), "-q:v", "2",
                        os.path.join(FRAMES, "f%05d.jpg")], check=True)
        print("  extraído", b)


def faltan():
    falta = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    por = {}
    for i in falta:
        p = [n for n, a in PLANOS if a <= i][-1]
        por.setdefault(p, []).append(i)
    for p, fs in por.items():
        tramos, a = [], fs[0]
        for x, y in zip(fs, fs[1:] + [None]):
            if y != x + 1:
                tramos.append(f"{a}–{x}")
                a = y
        print(f"  plano {p}: faltan {len(fs)} ({', '.join(tramos)})")
    print(f"faltan {len(falta)} de {N} fotogramas" if falta else f"están los {N} fotogramas")
    return falta


if __name__ == "__main__":
    if "--faltan" not in sys.argv:
        nuevos = bajar()
        print(len(nuevos), "trozos nuevos")
        extraer(nuevos)
    faltan()
