# Sonido del vídeo del sorteo: la voz de los 4 clips en orden (cada uno lo que dura su imagen), un poco de limpieza
# (paso alto, compresión suave) y efectos discretos pegados a los rótulos. → out/audio/mezcla.wav (−16 LUFS)
import os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import montaje as MJ

SR = 48000
SFX = os.path.join(HERE, "..", "bomberados_extraccion", "assets", "sfx")
OUTD = os.path.join(HERE, "out", "audio"); os.makedirs(OUTD, exist_ok=True)

def dec(path, dur=None, ss=0.0):
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{ss}", "-i", path]
    if dur: cmd += ["-t", f"{dur}"]
    cmd += ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()

def pitch(x, k):
    n = int(len(x) / k); idx = np.linspace(0, len(x) - 1, n)
    return np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in range(2)], 1).astype(np.float32)

def db(x, d):
    pk = np.max(np.abs(x)) + 1e-9
    return x / pk * 10 ** (d / 20)

if __name__ == "__main__":
    N = int(MJ.END * SR) + SR
    voz = np.zeros((N, 2), np.float32)
    for c, n in MJ.CLIPS:
        x = dec(f"{HERE}/out/src/clip{c}.mov", dur=n / MJ.FPS)
        a = int(MJ.OFF[c] / MJ.FPS * SR); x = x[: int(n / MJ.FPS * SR)]
        # 8 ms de fundido en cada corte para que no chasquee
        f = int(0.008 * SR); r = np.linspace(0, 1, f)[:, None]; x[:f] *= r; x[-f:] *= r[::-1]
        voz[a:a + len(x)] += x
    vp = f"{OUTD}/voz.wav"
    import wave
    def wr(p, y):
        with wave.open(p, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
    wr(vp, voz)
    # voz limpia y a −16 LUFS
    vl = f"{OUTD}/voz_l.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vp, "-af", "highpass=f=80,acompressor=threshold=0.12:ratio=2.5:attack=8:release=120:makeup=1.6,loudnorm=I=-16.5:TP=-2:LRA=9",
                    "-ar", str(SR), vl], check=True)
    v = dec(vl)
    fx = np.zeros_like(v)
    T = MJ.T
    def put(name, t, d, k=1.0, dur=None):
        x = dec(f"{SFX}/{name}.mp3")
        if k != 1.0: x = pitch(x, k)
        if dur: x = x[: int(dur * SR)]; x[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))[:, None]
        x = db(x, d); a = int(max(0, t) * SR); fx[a:a + len(x)] += x[: max(0, len(fx) - a)]
    put("whoosh", T["diezmil"] - 0.25, -27)
    put("tic", T["diezmil"] + 0.05, -31, 1.4, 0.6)
    put("destello", T["diezmil"] + 0.6, -29)
    put("burbuja", T["elite"] - 0.05, -28, 1.0); put("burbuja", T["bomberados"] - 0.05, -28, 1.15)
    put("whoosh2", T["tres"] - 0.2, -28)
    put("logro", T["gracias"] - 0.05, -27)
    for j in range(4): put("burbuja", T["gracias"] + 0.1 + j * 0.12, -33, 1.2 + 0.1 * j)
    put("burbuja", T["elite2"] - 0.05, -30, 1.0); put("burbuja", T["bomberados2"] - 0.05, -30, 1.15)
    put("whoosh", T["sorteo"] - 0.25, -25); put("logro", T["sorteo"] - 0.02, -26, 1.1)
    for j in range(3): put("flip", T["plazas"] + j * 0.22, -29, 1.0 + 0.08 * j)
    put("destello", T["pro"] - 0.02, -28)
    for j in range(3): put("toque", T["gratuita"] + 0.35 + j * 0.12, -28, 1.0 + 0.1 * j)
    put("whoosh2", T["requisitos"] - 0.2, -27)
    for k in range(5): put("tic", T["requisitos"] + 0.15 + k * 0.32, -32, 1.3 + 0.05 * k, 0.4)
    put("whoosh", T["todas"] - 0.6, -27)
    for j, key in enumerate(("constancia", "disciplina", "motivacion")): put("burbuja", T[key] - 0.05, -28, 1.0 + 0.12 * j)
    put("whoosh2", T["conseguir"] + 0.25, -27); put("marca", T["conseguir"] + 0.45, -27)
    y = v + fx
    y = np.tanh(y * 1.0) * 0.98
    wr(f"{OUTD}/mezcla.wav", y[: int(MJ.END * SR)])
    print("ok", f"{OUTD}/mezcla.wav", MJ.END)
