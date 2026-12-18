"""Anuncio de la almohada cervical (cliente): fotogramas de Blender (out/frames/fNNNNN.jpg, 1080×1920 a 30 fps, sacados de los trozos de las
máquinas de render con juntar.py) + subtítulos palabra a palabra + rótulos del producto (lámina médica: tinta oscura con halo blanco, o al revés
de noche; con su punto y su raya pegados a la pieza gracias a las marcas 2D que exporta cada máquina, `marcas_<plano>.json`) + la línea del plano F
+ la tarjeta final + la voz de Javi (assets/voz.mp3, tiempos.json) + efectos de la biblioteca del canal (projects/*/assets/sfx), uno por suceso.
Sin música. Solo lo que dice el cliente del producto: nada de dolores ni de curar.

    python3 compose_almohada.py [--test t1 t2 …] [--sfx] [--audio] [salida.mp4]
    PREVIA=1 → los fotogramas que faltan salen en gris con la letra del plano (para probar textos y efectos sin el render)

marcas_<plano>.json: {"puntos": {"hueco": {"374": [x, y], …}, …}} en píxeles del fotograma de 1080×1920 (origen arriba a la izquierda),
solo en los fotogramas donde el punto se ve. Nombres: hueco, contorno (E) · cabeza, cuello, espalda (F) · ala (G) · espuma (H) · tejido, funda (I).
"""
import json
import os
import subprocess
import sys
from functools import lru_cache
from multiprocessing import Pool

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.fin_draw import prog, eo, eback, clamp, hex_bgr, text, paste, line  # noqa: E402
from engine.subs import Subs, norm  # noqa: E402
from engine import sfx  # noqa: E402
sys.path.insert(0, ROOT)
from juntar import N, PLANOS  # noqa: E402

FPS, W, H = 30, 1080, 1920
END = N / FPS                                                   # 36,5 s: la voz acaba a 35,40 y la tarjeta final se queda 1 s más
LINES = json.load(open(os.path.join(ROOT, "tiempos.json")))
FRAMES = os.environ.get("FRAMES_DIR", os.path.join(ROOT, "out", "frames"))
MARCAS = os.environ.get("MARCAS_DIR", os.path.join(ROOT, "out", "marcas"))
AUDIO = os.path.join(ROOT, "assets", "voz.mp3")
PREVIA = os.environ.get("PREVIA") == "1"
WORDS = [dict(w, n=norm(w["w"]), line=i + 1) for i, l in enumerate(LINES) for w in l["words"]]
SR = sfx.SR
# lo que falta del cliente (marca y llamada a la acción): si no está, la tarjeta final lleva solo el producto
FINAL = dict(marca="", producto="ALMOHADA CERVICAL", lema="con forma de mariposa", cta="")
if os.path.exists(os.path.join(ROOT, "final.json")):
    FINAL.update(json.load(open(os.path.join(ROOT, "final.json"))))


def at(word, line_, k=1):
    c = 0
    for w in WORDS:
        if w["line"] == line_ and w["n"] == norm(word):
            c += 1
            if c == k:
                return w["start"]
    raise KeyError(word)


def plano(fi):
    return [n for n, a in PLANOS if a <= fi][-1]


# ---------------------------------------------------------------- subtítulos (Inter Black; la palabra clave en azul claro)
AZ, WH = "#8ED8FF", "#FFFFFF"
_K = {1: ["cuello", "doblado"], 2: ["alta", "hunde"], 3: ["nuca"], 4: ["cervical", "mariposa"], 5: ["hueco", "central", "contorno"],
      6: ["línea"], 7: ["arriba", "lado", "alas"], 8: ["viscoelástica", "adapta", "recupera"], 9: ["transpirable", "quita", "lava"],
      10: ["línea"]}
KEY = {li: {norm(w): AZ for w in ws} for li, ws in _K.items()}
SUB_Y0 = int(os.environ.get("SUB_Y0", 1400))     # por encima de la zona de la interfaz de Reels/TikTok; los rótulos van en el centro
SUBS = None

# ---------------------------------------------------------------- rótulos
TINTA, PAPEL = "#15202B", "#FFFFFF"
# (texto, desde, hasta, marca, sitio si no hay marca, texto respecto al punto)
ROTULOS = [
    ("FORMA DE MARIPOSA", at("mariposa", 4) + 0.10, 12.38, None, (540, 470), None),
    ("HUECO CENTRAL", at("hueco", 5), at("contorno", 5) - 0.04, "hueco", (540, 760), (0, -210)),
    ("CONTORNO CERVICAL", at("contorno", 5) + 0.10, 16.50, "contorno", (540, 760), (0, -210)),
    ("ALAS LATERALES", at("alas", 7), 22.66, "ala", (540, 760), (0, -210)),
    ("ESPUMA VISCOELÁSTICA", at("espuma", 8), at("se", 8) - 0.04, "espuma", (540, 640), (0, -230)),
    ("TEJIDO TRANSPIRABLE", at("tejido", 9), at("funda", 9) - 0.04, "tejido", (540, 640), (0, -230)),
    ("FUNDA EXTRAÍBLE Y LAVABLE", at("funda", 9) + 0.05, 32.78, "funda", (540, 640), (0, -230)),
]
LINEA_T0 = at("en", 6) - 0.04                                 # «en línea»: la raya une cabeza, cuello y espalda
TARJETA_T0 = at("duerme", 10) + 0.10


@lru_cache(None)
def marcas():
    out = {}
    if os.path.isdir(MARCAS):
        for fn in sorted(os.listdir(MARCAS)):
            if fn.endswith(".json"):
                d = json.load(open(os.path.join(MARCAS, fn)))
                for k, v in d.get("puntos", d).items():
                    out[k] = sorted((int(f), tuple(xy)) for f, xy in v.items())
    return out


def punto(nombre, fi):
    """Posición 2D de la marca en el fotograma fi (interpolada); None si ese punto no se ve ahí."""
    pts = marcas().get(nombre) if nombre else None
    if not pts:
        return None
    fs = [p[0] for p in pts]
    if fi < fs[0] - 1 or fi > fs[-1] + 1:
        return None
    j = int(np.searchsorted(fs, fi))
    if j <= 0:
        return pts[0][1]
    if j >= len(fs):
        return pts[-1][1]
    (f0, a), (f1, b) = pts[j - 1], pts[j]
    if f1 - f0 > 3:                                            # hueco en las marcas: el punto no se ve
        return None
    u = (fi - f0) / (f1 - f0)
    return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)


@lru_cache(64)
def rotulo_sprite(txt, oscuro, size=40):
    """Letra con un halo del color contrario (como las láminas médicas: se lee sobre cualquier fondo)."""
    rgb, a = text(txt, size, "bold", TINTA if oscuro else PAPEL, tracking=0.08, shadow=0)
    k = max(3, int(size * 0.16))
    hal = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1)))
    hal = cv2.GaussianBlur(hal, (0, 0), k * 0.6) * 0.88
    col = np.array(hex_bgr(PAPEL if oscuro else TINTA), np.float32)
    out_a = a + hal * (1 - a)
    out = (rgb * a[..., None] + col * (hal * (1 - a))[..., None]) / np.maximum(out_a, 1e-4)[..., None]
    return out.astype(np.float32), out_a.astype(np.float32)


@lru_cache(8)
def punto_sprite(oscuro, r=9):
    s = 4 * (r + 8)
    m_in, m_out = np.zeros((s, s), np.uint8), np.zeros((s, s), np.uint8)
    cv2.circle(m_out, (s // 2, s // 2), 4 * (r + 4), 255, -1, cv2.LINE_AA)
    cv2.circle(m_in, (s // 2, s // 2), 4 * r, 255, -1, cv2.LINE_AA)
    a_in = cv2.resize(m_in, (s // 4, s // 4), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    a_out = cv2.resize(m_out, (s // 4, s // 4), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 * 0.9
    c_in = np.array(hex_bgr(TINTA if oscuro else PAPEL), np.float32)
    c_out = np.array(hex_bgr(PAPEL if oscuro else TINTA), np.float32)
    a = a_in + a_out * (1 - a_in)
    rgb = (c_in * a_in[..., None] + c_out * (a_out * (1 - a_in))[..., None]) / np.maximum(a, 1e-4)[..., None]
    return rgb.astype(np.float32), a.astype(np.float32)


def fondo_claro(img, cx, cy, w, h):
    x0, x1 = int(max(0, cx - w / 2)), int(min(W, cx + w / 2))
    y0, y1 = int(max(0, cy - h / 2)), int(min(H, cy + h / 2))
    if x1 <= x0 or y1 <= y0:
        return True
    return float(img[y0:y1, x0:x1].mean()) > 0.52


@lru_cache(None)
def estilo(i):
    """Tinta oscura o clara para el rótulo i: se decide una vez (con su fotograma del medio), para que no cambie de un fotograma a otro."""
    txt, t0, t1, nombre, sitio, off = ROTULOS[i]
    fi = int(round((t0 + min(t1, t0 + 0.8)) / 2 * FPS))
    img = cargar(fi)
    p = punto(nombre, fi) or sitio
    c = (p[0] + off[0], p[1] + off[1]) if (off and punto(nombre, fi)) else sitio
    return fondo_claro(img, c[0], c[1], 620, 90)


def rotulos(img, t):
    fi = int(round(t * FPS))
    for i, (txt, t0, t1, nombre, sitio, off) in enumerate(ROTULOS):
        if not (t0 - 0.01 <= t <= t1):
            continue
        out = 1 - prog(t, t1 - 0.15, 0.15)
        osc = estilo(i)
        sp = rotulo_sprite(txt, osc)
        hw = sp[1].shape[1] / 2
        p = punto(nombre, fi)
        if p is None or off is None:                           # sin marca: el rótulo solo, en su sitio
            u = eo(prog(t, t0, 0.22))
            paste(img, sp, sitio[0], sitio[1] + 14 * (1 - u), out * u)
            continue
        cx = float(np.clip(p[0] + off[0], hw + 30, W - hw - 30))
        cy = p[1] + off[1]
        # raya del punto al rótulo (crece), con su halo
        u = eo(prog(t, t0 + 0.05, 0.25))
        fin = (p[0] + (cx - p[0]) * u, p[1] + (cy + 34 - p[1]) * u)
        halo_c = tuple(float(v) for v in hex_bgr(PAPEL if osc else TINTA))
        ink_c = tuple(float(v) for v in hex_bgr(TINTA if osc else PAPEL))
        if u > 0.02:
            line(img, p, fin, halo_c, th=7, alpha=0.85 * out)
            line(img, p, fin, ink_c, th=3, alpha=out)
        paste(img, punto_sprite(osc), p[0], p[1], out, scale=max(0.01, eback(prog(t, t0, 0.22))))
        v = eo(prog(t, t0 + 0.15, 0.22))
        paste(img, sp, cx, cy + 12 * (1 - v), out * v)


# ---------------------------------------------------------------- la línea del plano F (cabeza, cuello y espalda en línea)
LINEA_C = "#1E9BFF"


def linea_f(img, t):
    if not (LINEA_T0 <= t <= 19.30):
        return
    fi = int(round(t * FPS))
    ps = [punto(n, fi) for n in ("cabeza", "cuello", "espalda")]
    if any(p is None for p in ps):
        return
    out = 1 - prog(t, 19.30 - 0.15, 0.15)
    u = eo(prog(t, LINEA_T0, 0.40))
    a, b = np.array(ps[0], float), np.array(ps[2], float)
    d = b - a
    a2, b2 = a - d * 0.12, b + d * 0.12                        # la raya sobresale un poco por los dos lados
    fin = a2 + (b2 - a2) * u
    line(img, a2, fin, (1.0, 1.0, 1.0), th=11, alpha=0.8 * out)
    line(img, a2, fin, tuple(float(v) for v in hex_bgr(LINEA_C)), th=5, alpha=out)
    for k, p in enumerate(ps):
        s = eback(prog(t, LINEA_T0 + 0.12 * k, 0.22))
        if s > 0.01:
            paste(img, punto_sprite(False, 8), p[0], p[1], out, scale=s)


# ---------------------------------------------------------------- tarjeta final (marca y llamada a la acción: del cliente)
def tarjeta(img, t):
    if t < TARJETA_T0:
        return
    u = eo(prog(t, TARJETA_T0, 0.45))
    y = 0
    # un poco de oscuro arriba para que se lea sobre la habitación de noche
    g = np.linspace(0.38, 0.0, 900, dtype=np.float32)[:, None, None]
    img[:900] *= 1 - g * u
    ys = 330 + 16 * (1 - u)
    if FINAL["marca"]:
        paste(img, text(FINAL["marca"], 60, "black", "#FFFFFF", tracking=0.10, shadow=0.5), W / 2, ys, u)
        y = 100
    paste(img, text(FINAL["producto"], 76, "black", "#FFFFFF", tracking=0.03, shadow=0.5), W / 2, ys + y, u)
    paste(img, text(FINAL["lema"], 46, "med", "#E8F6FF", shadow=0.5), W / 2, ys + y + 84, u)
    if FINAL["cta"]:
        v = eback(prog(t, TARJETA_T0 + 0.35, 0.3))
        paste(img, text(FINAL["cta"], 48, "bold", AZ, shadow=0.5), W / 2, ys + y + 190, clamp(v * 2) * u, scale=max(0.01, v))


# ---------------------------------------------------------------- fotogramas
@lru_cache(4)
def gris(p):
    img = np.full((H, W, 3), 0.32, np.float32)
    img[:] *= np.linspace(0.8, 1.2, H, dtype=np.float32)[:, None, None]
    paste(img, text(f"plano {p}", 120, "black", "#9AA4AE", shadow=0), W / 2, 260, 1.0)
    return img


def cargar(fi):
    path = os.path.join(FRAMES, f"f{fi:05d}.jpg")
    if not os.path.exists(path) and PREVIA:
        return gris(plano(fi)).copy()
    img = cv2.imread(path)
    if img.shape[1] != W:
        img = cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4)
    return img.astype(np.float32) / 255


def compose(fi):
    t = fi / FPS
    img = cargar(fi)
    rotulos(img, t)
    linea_f(img, t)
    tarjeta(img, t)
    SUBS.draw(img, t)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()


def init():
    global SUBS
    SUBS = Subs(LINES, KEY, {}, y=SUB_Y0, size=84, style="accent", accent=hex_bgr(WH), stroke=7, face="black", seguido=True)


# ---------------------------------------------------------------- efectos (biblioteca del canal: projects/<vídeo>/assets/sfx/<nombre>.mp3)
_CACHE = {}


def sample(name):                                  # mono, sin el silencio del principio, pico a 0,5
    if name not in _CACHE:
        proj, nm = name.split("/")
        src = os.path.join(ROOT, "..", proj, "assets", "sfx", nm + ".mp3")
        raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64)
        x = x / (np.abs(x).max() + 1e-9) * 0.5
        on = np.flatnonzero(np.abs(x) > 0.02)
        _CACHE[name] = x[max(0, on[0] - int(0.004 * SR)):] if len(on) else x
    return _CACHE[name]


def sfx_track(path):
    out = np.zeros(int((END + 1) * SR))

    def put(name, t0, dur, g=1.0, fade_=0.08, rate=1.0):
        x = sample(name)
        if rate != 1.0:
            x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
        x = x[:max(1, int(dur * SR))].copy()
        fi = min(len(x), int(0.004 * SR)); x[:fi] *= np.linspace(0, 1, fi)
        fo = min(len(x), int(fade_ * SR)); x[len(x) - fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        sfx.mix(out, x, max(0.0, t0), g)

    def tap(t):                                                # cada rótulo que aparece
        put("lanzamiento/tap", t + 0.03, 0.08, 0.11, 0.03)

    # A · noche: el reloj de la mesilla; «doblado»: la piel del cuello se vuelve transparente
    put("lanzamiento/tictac", 0.0, 2.0, 0.06, 0.6)
    put("medicina/negatoscopio", at("doblado", 1) - 0.05, 1.0, 0.15, 0.4)
    # B · «alta»: la almohada alta; «se hunde»: la blanda cede
    put("lanzamiento/tension", at("alta", 2) - 0.03, 0.6, 0.11, 0.25)
    put("lanzamiento/absorbe", at("se", 2) - 0.02, 0.7, 0.13, 0.3)
    # C · la mañana; «nuca»: los músculos de la nuca se marcan
    put("economia/whoosh", at("y", 3) - 0.14, 0.5, 0.08, 0.2)
    put("gafas/onda", at("nuca", 3) - 0.02, 0.6, 0.12, 0.25)
    # D · la almohada; «mariposa»: la cámara sube a la vista de arriba
    put("economia/brillo", at("esta", 4) + 0.05, 0.8, 0.09, 0.3)
    put("avion/whoosh_largo", at("mariposa", 4) - 0.35, 1.0, 0.08, 0.4)
    tap(ROTULOS[0][1])
    # E · «hueco central»: la cabeza entra y la espuma cede; «contorno»: el corte de lado
    put("lanzamiento/absorbe", at("hueco", 5) - 0.05, 0.6, 0.11, 0.25, rate=0.85)
    tap(ROTULOS[1][1])
    put("robot_neuronas/despiece", at("contorno", 5) - 0.08, 0.8, 0.11, 0.3)
    tap(ROTULOS[2][1])
    # F · la vista de lado por dentro; «en línea»: la raya
    put("gafas/barrido", at("cabeza", 6) - 0.10, 0.6, 0.10, 0.25)
    put("cerradura/alineado", LINEA_T0 + 0.02, 0.7, 0.15, 0.25)
    # G · «de lado»: se gira; «alas»: la cabeza sobre el ala
    put("lanzamiento/desliza", at("de", 7) - 0.05, 0.8, 0.10, 0.3)
    tap(ROTULOS[3][1])
    # H · la espuma en corte; la mano aprieta (se hunde despacio: viscoelástica) y vuelve
    put("economia/whoosh", at("por", 8) - 0.14, 0.5, 0.08, 0.2)
    put("gafas/desmontar", at("espuma", 8) - 0.05, 0.8, 0.11, 0.3)
    tap(ROTULOS[4][1])
    put("lanzamiento/absorbe", at("se", 8) - 0.02, 1.0, 0.12, 0.4, rate=0.7)
    put("lanzamiento/vuelve", at("recupera", 8) - 0.02, 0.9, 0.10, 0.35, rate=0.8)
    # I · el tejido; el aire por la malla; la cremallera y la funda; la lavadora
    put("economia/whoosh", at("por", 9) - 0.14, 0.5, 0.07, 0.2)
    tap(ROTULOS[5][1])
    put("gafas/aire", at("transpirable", 9) - 0.05, 0.9, 0.11, 0.35)
    put("cerradura/rasca_larga", at("funda", 9) - 0.02, 0.6, 0.11, 0.2, rate=1.4)
    tap(ROTULOS[6][1])
    put("quimica/burbujas", at("y", 9, 2) - 0.03, 0.9, 0.09, 0.35)
    # J · de noche, duerme tranquilo; la cámara se aleja; la tarjeta final
    put("magisterio/cuenco", at("esta", 10) - 0.05, 2.6, 0.07, 1.2)
    put("calle_ia/tarjeta", TARJETA_T0, 0.6, 0.11, 0.25)
    sfx.write(path, out[: int(round(END * SR))], drive=1.0, level=0.9)


def mezcla():
    sfxp = os.path.join(ROOT, "out", "sfx.wav")
    sfx_track(sfxp)
    return sfxp


FILTRO = ("[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[v];[2:a]volume=0.8[s];"
          "[v][s]amix=inputs=2:duration=first:normalize=0,volume=1.6dB,alimiter=limit=0.89:level=false[a]")


def main(dst=os.path.join(ROOT, "out", "almohada.mp4")):
    missing = [i for i in range(N) if not os.path.exists(os.path.join(FRAMES, f"f{i:05d}.jpg"))]
    if missing and not PREVIA:
        sys.exit(f"faltan {len(missing)} fotogramas (p. ej. {missing[:5]}): python3 juntar.py")
    os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
    sfxp = mezcla()
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", AUDIO, "-i", sfxp, "-filter_complex", FILTRO,
           "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "slow"), "-crf", "17", "-maxrate", "12M",
           "-bufsize", "24M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", f"{END:.3f}",
           "-movflags", "+faststart", dst]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(int(os.environ.get("PROCS", 4)), initializer=init) as pool:
        for buf in pool.imap(compose, range(N), chunksize=8):
            ff.stdin.write(buf)
    ff.stdin.close()
    ff.wait()
    print("vídeo →", dst)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        init()
        os.makedirs(os.path.join(ROOT, "out", "ctest"), exist_ok=True)
        for t in [float(x) for x in sys.argv[2:]]:
            fr = np.frombuffer(compose(int(round(t * FPS))), np.uint8).reshape(H, W, 3)
            cv2.imwrite(os.path.join(ROOT, "out", "ctest", f"c{t:05.2f}.jpg"), fr)
    elif len(sys.argv) > 1 and sys.argv[1] == "--sfx":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfx_track(os.path.join(ROOT, "out", "sfx.wav"))
        print("efectos →", os.path.join(ROOT, "out", "sfx.wav"))
    elif len(sys.argv) > 1 and sys.argv[1] == "--audio":
        os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
        sfxp = mezcla()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={END:.3f}", "-i", AUDIO, "-i", sfxp,
                        "-filter_complex", FILTRO, "-map", "[a]", "-c:a", "aac", "-b:a", "192k", "-t", f"{END:.3f}",
                        os.path.join(ROOT, "out", "audio.m4a")], check=True)
        print("audio →", os.path.join(ROOT, "out", "audio.m4a"))
    elif len(sys.argv) > 1:
        main(os.path.join(ROOT, sys.argv[1]))
    else:
        main()
