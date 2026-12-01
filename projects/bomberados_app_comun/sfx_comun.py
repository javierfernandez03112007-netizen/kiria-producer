# Base común de efectos de la serie «DÍA n/7» (se ejecuta dentro de projects/bomberados_app_<x>/sfx_track.py, que a su vez lo
# ejecuta compose.py con sus funciones: _tramo, _to, _onset, _pitch, _loop, _put, sfx, np, Q, END, LINES, WORDS, at).
# La biblioteca de efectos (ElevenLabs, de los vídeos de la app ya hechos) está en projects/bomberados_app_comun/sfx/.
_SFXC = os.path.join(REPO, "projects", "bomberados_app_comun", "sfx")
_CACHE = {}


def LD(name):
    if name not in _CACHE:
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", os.path.join(_SFXC, name + ".mp3"), "-ac", "2", "-ar", str(sfx.SR),
                              "-f", "f32le", "-"], capture_output=True, check=True).stdout
        _CACHE[name] = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    return _CACHE[name]


def nueva():
    """Devuelve (out, amb, put, c, L): pistas vacías, put(efecto, inicio, dB, duración, fade_in, fade_out, pista, tono) y los cues."""
    N2 = int((END + 1) * sfx.SR)
    out, amb = np.zeros((N2, 2)), np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = [(l["start"], l["end"]) for l in LINES]

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, pitch=1.0):
        x = _onset(LD(x)) if isinstance(x, str) else x
        if pitch != 1.0:
            x = _pitch(x, pitch)
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), t0)
    return out, amb, put, c, L


def cierre(path, out, amb):
    """Ambiente que baja cuando habla la voz, saturación suave y escritura del wav."""
    N2 = len(out)
    sp = np.zeros(N2 // 480 + 1)
    for w in WORDS:
        sp[int((w["start"] - 0.06) * 100):int((w["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / sfx.SR * 100, np.arange(len(sp)), sp)
    y = np.tanh(out + amb * duck[:, None]) * 0.98
    import wave
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
