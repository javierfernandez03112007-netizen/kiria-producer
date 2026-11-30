# Une las 4 partes, añade la pegatina «ESPECIAL 10K SEGUIDORES» (con el SORTEO, los requisitos y el cierre) y mete el
# sonido. → out/bomberados_sorteo.mp4
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import montaje as MJ
import rotulos as RT

O = f"{HERE}/out"
T = MJ.T

def pegatina():
    b = Image.new("RGBA", (236, 236), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
    d.ellipse([6, 6, 230, 230], fill=(214, 34, 36), outline=(255, 214, 120), width=6)
    d.ellipse([22, 22, 214, 214], outline=(255, 214, 120, 150), width=2)
    d.text((118, 70), "ESPECIAL", font=RT.font(RT.BLACK, 26), fill=RT.BLANCO, anchor="mm")
    d.text((118, 120), "10K", font=RT.font(RT.BEBAS, 84), fill=(255, 214, 120), anchor="mm")
    d.text((118, 170), "SEGUIDORES", font=RT.font(RT.BLACK, 22), fill=RT.BLANCO, anchor="mm")
    return b.rotate(12, expand=True, resample=Image.BICUBIC)

def alfa(t):
    t1 = MJ.OFF[4] / MJ.FPS
    return max(RT.env(t, T["sorteo"] + 0.1, t1, 0.15, 0.2), RT.env(t, T["requisitos"] - 0.1, T["todas"] - 0.5, 0.2, 0.3),
               RT.env(t, T["conseguir"] + 0.6, MJ.END + 1, 0.2, 0.2))

def entrada(t):
    for t0 in (T["sorteo"] + 0.1, T["requisitos"] - 0.1, T["conseguir"] + 0.6):
        if t0 <= t < t0 + 0.4: return RT.ease_out_back((t - t0) / 0.35)
    return 1.0

if __name__ == "__main__":
    W, H = RT.OW, RT.OH
    trozos = []
    for c, n in MJ.CLIPS:                      # cada clip puede venir en varios trozos (c<clip>_<desde>.mp4)
        n = n + (MJ.HOLD if c == 4 else 0)
        cortes = sorted(int(f.split("_")[1][:4]) for f in os.listdir(f"{O}/partes") if f.startswith(f"c{c}_") and f.endswith(".mp4"))
        for k, a in enumerate(cortes):
            b = cortes[k + 1] if k + 1 < len(cortes) else n
            trozos.append((f"{O}/partes/c{c}_{a:04d}.mp4", b - a))
    print(trozos)
    import json
    mp = f"{O}/partes/fix/mapa.json"
    FIX = json.load(open(mp)) if os.path.exists(mp) else {}
    def dec(f):
        return subprocess.Popen(["ffmpeg", "-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    def leer():
        # fotogramas rehechos (subtítulos que se solapaban): se cogen de out/partes/fix en vez del original
        for c, n0 in MJ.CLIPS:
            sus = {}
            for tag, rs in FIX.get(str(c), {}).items():
                for a, b in rs:
                    for i in range(a, b): sus[i] = tag
            decs = {}
            i = 0
            for f, n in [x for x in trozos if os.path.basename(x[0]).startswith(f"c{c}_")]:
                d = dec(f); k = 0
                while k < n:
                    buf = d.stdout.read(W * H * 3)
                    if len(buf) < W * H * 3: break
                    if i in sus:
                        tag = sus[i]
                        if tag not in decs: decs[tag] = dec(f"{O}/partes/fix/c{c}_{tag}.mp4")
                        b2 = decs[tag].stdout.read(W * H * 3)
                        if len(b2) == W * H * 3: buf = b2
                        else: print("AVISO: falta el arreglo", c, i)
                    yield buf; k += 1; i += 1
                d.stdout.close(); d.wait()
                if k < n: print("AVISO: faltan", n - k, "fotogramas en", f)
    fuente = leer()
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(MJ.FPS), "-i", "-",
                            "-i", f"{O}/audio/mezcla.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "16",
                            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-af", "volume=1dB", "-movflags", "+faststart", "-shortest",
                            f"{O}/bomberados_sorteo.mp4"], stdin=subprocess.PIPE)
    pg = pegatina(); i = 0
    for buf in fuente:
        t = i / MJ.FPS; a = alfa(t)
        if a > 0:
            im = Image.frombuffer("RGB", (W, H), buf).convert("RGBA")
            cap = RT.Capa(); cap.pegar(pg, 132, 132, escala=entrada(t), alfa=a)
            im.alpha_composite(cap.im); buf = im.convert("RGB").tobytes()
        enc.stdin.write(buf); i += 1
    enc.stdin.close(); enc.wait()
    print("ok", i, "fotogramas", f"{O}/bomberados_sorteo.mp4")
