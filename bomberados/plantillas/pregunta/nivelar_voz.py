"""Iguala las frases de la voz que se grabaron «en voz baja» (etiquetas [hushed], [whispers], [tense]…) para que se oigan en un MÓVIL.
Un altavoz de móvil casi no da nada por debajo de 300 Hz: un susurro que en los cascos se oye, en el móvil desaparece. Se mide cada frase en 300–4000 Hz
(solo donde hay voz) y la que quede más de 4 dB por debajo de las normales se sube, banda a banda, hacia el color de las normales (así no sale silbante ni retumba).
Los tiempos NO cambian; para volver atrás, se repite ajustar_voz.py. Uso (después de ajustar_voz.py):   python3 nivelar_voz.py projects/<p> [--mira] [--aire 2.0]     (--mira: solo mide · --aire: dB que una frase baja se queda por debajo, para que siga siendo «baja»)
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, fftconvolve

SR = 48000
PROJ = os.path.abspath(sys.argv[1]); MIRA = "--mira" in sys.argv; AIRE = float(sys.argv[sys.argv.index("--aire") + 1]) if "--aire" in sys.argv else 2.0
F = os.path.join(PROJ, "assets", "voz.mp3")
BANDAS = [(70, 150), (150, 300), (300, 600), (600, 1200), (1200, 2400), (2400, 4800), (4800, 9600)]


def lee(f):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2).astype(np.float64)


def activa(x, w=int(0.02 * SR)):                       # nivel (dB) contando solo los trozos con voz
    e = np.array([np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(0, max(1, len(x) - w), w)]); a = e[e > e.max() * 0.1]
    return 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)


def banda(x, a, b):
    return sosfiltfilt(butter(4, [a, min(b, SR * 0.49)], "band", fs=SR, output="sos"), x)


def main():
    v = lee(F); m = v.mean(1); L = json.load(open(os.path.join(PROJ, "tiempos.json"))); L = L if isinstance(L, list) else L.get("lines") or L["lineas"]
    ini = [(l.get("start", l.get("t0")), l.get("end", l.get("t1"))) for l in L]; tr = []
    for i, (a, b) in enumerate(ini):                   # cada frase, con el hueco callado de su alrededor
        a0 = 0 if i == 0 else (ini[i - 1][1] + a) / 2; b0 = len(m) / SR if i == len(ini) - 1 else (b + ini[i + 1][0]) / 2; tr.append((a0, b0, a, b))
    voz = banda(m, 300, 4000); niv = [activa(voz[int(a * SR):int(b * SR)]) for *_, a, b in tr]; ref = float(np.median(sorted(niv)[len(niv) // 2:]))
    buenas = [i for i, n in enumerate(niv) if n > ref - 4]; bn = [banda(m, *q) for q in BANDAS]
    esp = np.array([[activa(x[int(a * SR):int(b * SR)]) for x in bn] for *_, a, b in tr]); tipo = np.median(esp[buenas], axis=0)
    out = v.copy(); cambia = []
    for i, (a0, b0, a, b) in enumerate(tr):
        baja = i not in buenas; print(f"{'BAJA ' if baja else '     '}{a:6.2f}–{b:5.2f}  {niv[i]:6.1f} dB en banda de móvil   {(L[i].get('text') or '')[:52]}")
        if not baja: continue
        g = np.clip(tipo - esp[i] - AIRE, -8, 24); g[-1] = min(g[-1], g[2] * 0.35); g[-2] = min(g[-2], g[2] * 0.7)                              # los agudos del susurro, con cuidado
        fc = np.array([np.sqrt(p * q) for p, q in BANDAS]); f = np.fft.rfftfreq(4096, 1 / SR); G = 10 ** (np.interp(np.log(np.maximum(f, 20)), np.log(fc), g) / 20); G *= 1 / (1 + (75 / np.maximum(f, 1)) ** 6)
        h = np.roll(np.fft.irfft(G), 2048) * np.hanning(4096); i0, i1 = int(a0 * SR), int(b0 * SR); r = np.minimum(1, np.minimum(np.arange(i1 - i0), np.arange(i1 - i0)[::-1]) / (0.03 * SR))[:, None]
        z = np.stack([fftconvolve(v[:, c], h, "same")[i0:i1] for c in range(2)], 1)
        e = np.sqrt(fftconvolve(z.mean(1) ** 2, np.hanning(4800) / np.hanning(4800).sum(), "same").clip(1e-12)); top = np.sqrt(np.mean(z.mean(1)[e > e.max() * 0.15] ** 2))    # un compresor suave: lo más flojo de la frase sube y lo más fuerte baja
        z *= np.clip((top / np.maximum(e, top * 0.18)) ** 0.42, 0.7, 2.0)[:, None]; z *= 10 ** ((ref - AIRE - activa(banda(z.mean(1), 300, 4000))) / 20)
        p = np.abs(z).max(); z = np.where(np.abs(z) > 0.6, np.sign(z) * (0.6 + 0.3 * np.tanh((np.abs(z) - 0.6) / 0.3)), z) if p > 0.6 else z
        out[i0:i1] = z * r + v[i0:i1] * (1 - r); cambia.append((i, [round(float(x), 1) for x in g]))
    if MIRA or not cambia: print("nada que cambiar" if not cambia else "(solo mirar)"); return
    m2 = banda(out.mean(1), 300, 4000)
    for i, g in cambia: print(f"frase {i + 1}: {niv[i]:.1f} → {activa(m2[int(tr[i][2] * SR):int(tr[i][3] * SR)]):.1f} dB   (por bandas {g})")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "320k", F], input=out.astype(np.float32).tobytes(), check=True)
    print("escrita", F, "· duración", round(len(lee(F)) / SR, 3), "(antes", round(len(v) / SR, 3), ")")


main()
