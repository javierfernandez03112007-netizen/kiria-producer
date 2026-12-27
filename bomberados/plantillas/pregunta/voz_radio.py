"""Pasa por EMISORA solo unas palabras de la voz (lo que se oye por radio), sin tocar los tiempos ni el resto.
Uso: python3 bomberados/plantillas/pregunta/voz_radio.py projects/<p>      (después de ajustar_voz.py; se puede repetir: parte siempre de assets/voz_limpia.mp3)
Config en video.json → "voz": { "radio": [["corto", "agua2"], ["ahora2", "ahora2"]], "radio_mezcla": 1.0 }   (de la cue X a la cue Y, las dos incluidas)
Banda de 380 a 3000 Hz, compresión y un poco de saturación; el tramo queda al mismo volumen que tenía, con fundidos de 12 ms."""
import json, os, re, shutil, subprocess, sys, unicodedata
import numpy as np

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..")); P = os.path.join(REPO, sys.argv[1]); SR = 44100
V = json.load(open(os.path.join(P, "video.json"))); L = json.load(open(os.path.join(P, "tiempos.json"))); TR = V.get("voz", {}).get("radio") or []; MEZ = V.get("voz", {}).get("radio_mezcla", 1.0)
voz, limpia = (os.path.join(P, "assets", n) for n in ("voz.mp3", "voz_limpia.mp3"))
if not TR: sys.exit("nada que hacer: falta voz.radio en video.json")
nrm = lambda w: re.sub(r"[^0-9a-zñ]", "", "".join(c for c in unicodedata.normalize("NFD", w.lower()) if not unicodedata.combining(c)))
def cue(n):
    w, k, l = V["cues"][n]; return [x for x in L[l - 1]["words"] if nrm(x["w"]) == nrm(w)][k - 1]
if not os.path.exists(limpia) or os.path.getmtime(voz) > os.path.getmtime(limpia) + 1 and "--rehaz" not in sys.argv and not os.path.exists(voz + ".radio"): shutil.copy2(voz, limpia)
def lee(af=None):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", limpia] + (["-af", af] if af else []) + ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; return np.frombuffer(b, np.float32).copy()
a = lee(); r = lee("highpass=f=380,highpass=f=380,lowpass=f=3000,lowpass=f=3000,acompressor=threshold=0.05:ratio=6:attack=2:release=60:makeup=3,volume=2.2,asoftclip=type=tanh,equalizer=f=1700:t=q:w=1:g=3"); n = min(len(a), len(r)); a, r = a[:n], r[:n]
rms = lambda x: float(np.sqrt(np.mean(x * x)) + 1e-9); out = a.copy()
for x, y in TR:
    t0, t1 = cue(x)["start"] - 0.035, cue(y)["end"] + 0.05; i, j = max(0, int(t0 * SR)), min(n, int(t1 * SR)); f = int(0.012 * SR); e = np.ones(j - i, np.float32); e[:f] = np.linspace(0, 1, f); e[-f:] = np.linspace(1, 0, f); e *= MEZ
    g = rms(a[i:j]) / rms(r[i:j]); out[i:j] = a[i:j] * (1 - e) + r[i:j] * g * e; print(f"{x}–{y}: {t0:.2f}–{t1:.2f} s · ganancia {20 * np.log10(g):+.1f} dB")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "256k", voz], input=np.clip(out, -1, 1).astype(np.float32).tobytes(), check=True); open(voz + ".radio", "w").write("voz.mp3 ya lleva la radio; la original de este paso es voz_limpia.mp3\n"); print("hecho", voz)
