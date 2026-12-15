"""Transcribe las entrevistas de la calle con tiempos por palabra: Parakeet TDT 0.6b v3 int8 (sherpa-onnx, en esta máquina).
(15-12-2026: la clave de ElevenLabs del entorno llega con el encabezado «Elevenlabs» y la API la espera en «xi-api-key» → Scribe da 401.)
Uso: PARAKEET=/ruta/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 python3 projects/calle_ia/transcribir.py [IMG_9060 ...]
     (sin nombres: todas las de raw/). El modelo se baja aparte de las «releases» de sherpa-onnx en GitHub (≈ 490 MB).
Escribe out/asr/<nombre>.json ([{w, start, end}]) y out/asr/<nombre>.txt (frases con su tiempo, para leer y elegir)."""
import json
import os
import subprocess
import sys

import numpy as np
import sherpa_onnx

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW, OUT = os.path.join(ROOT, "raw"), os.path.join(ROOT, "out")
SR = 16000


def muestras(nombre):
    src = next(os.path.join(RAW, f) for f in sorted(os.listdir(RAW)) if os.path.splitext(f)[0] == nombre)
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                        capture_output=True, check=True).stdout, np.float32)


def cortes(x):
    """Trozos de 20–28 s cortados en el punto más silencioso (en la calle nunca hay silencio de verdad)."""
    hop = 160; n = len(x) // hop
    db = 20 * np.log10(np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12))
    db = np.convolve(db, np.ones(15) / 15, mode="same")          # 0,15 s
    cuts = [0]
    while len(x) - cuts[-1] > 28 * SR:
        a, b = (cuts[-1] + 20 * SR) // hop, (cuts[-1] + 28 * SR) // hop
        cuts.append(int(a + np.argmin(db[a:b])) * hop)
    return cuts + [len(x)]


def frases(words):
    out, cur = [], []
    for w in words:
        if cur and w["start"] - cur[-1]["end"] > 0.5:
            out.append(cur); cur = []
        cur.append(w)
        if w["w"].endswith((".", "?", "!")):
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return "\n".join(f"[{f[0]['start']:6.2f}–{f[-1]['end']:6.2f}] " + " ".join(w["w"] for w in f) for f in out)


def main():
    M = os.environ["PARAKEET"]
    rec = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=f"{M}/encoder.int8.onnx", decoder=f"{M}/decoder.int8.onnx", joiner=f"{M}/joiner.int8.onnx",
        tokens=f"{M}/tokens.txt", model_type="nemo_transducer", num_threads=4)
    os.makedirs(os.path.join(OUT, "asr"), exist_ok=True)
    nombres = sys.argv[1:] or sorted({os.path.splitext(f)[0] for f in os.listdir(RAW)})
    for nombre in nombres:
        x = muestras(nombre)
        cs = cortes(x)
        words = []
        for a, b in zip(cs[:-1], cs[1:]):
            s = rec.create_stream(); s.accept_waveform(SR, x[a:b]); rec.decode_stream(s)
            r = s.result
            for k, (t, tt) in enumerate(zip(list(r.tokens), list(r.timestamps))):
                t0 = a / SR + tt
                if t.startswith(("▁", " ")) or k == 0:
                    words.append(dict(w=t.replace("▁", "").strip(), start=round(t0, 3), end=round(t0 + 0.08, 3)))
                else:
                    words[-1]["w"] += t; words[-1]["end"] = round(t0 + 0.08, 3)
        words = [w for w in words if w["w"].strip()]
        json.dump(words, open(os.path.join(OUT, "asr", nombre + ".json"), "w"), ensure_ascii=False, indent=0)
        txt = frases(words)
        open(os.path.join(OUT, "asr", nombre + ".txt"), "w").write(txt + "\n")
        print(f"== {nombre} ({len(x) / SR:.1f} s)\n{txt}", flush=True)


if __name__ == "__main__":
    main()
