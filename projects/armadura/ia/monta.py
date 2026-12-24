"""Une planos y sonidos. Un montaje es una lista de planos y otra de efectos (biblioteca del canal), cada efecto en su instante exacto.

    from monta import montar
    montar('prueba', [('v1_f.mp4', 0.0, 5.0, 1.0)], [(0.40, 'avion/servo', -8, 0.8), …])      →  out/prueba.mp4 (1080×1920, 24 fps, −15 LUFS)
plano  = (archivo en out/ia, desde, hasta, velocidad)  o  (…, velocidad, dB del sonido propio del plano; None = mudo)
efecto = (segundo, 'proyecto/efecto', dB, tono)  o  (segundo, 'proyecto/efecto', dB, tono, duración máxima)
"""
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import numpy as np

from hf import OUT

PROY = os.path.join(OUT, '..', '..', '..')
SR, FPS = 48000, 24            # 24 como el cine: es lo que da el modelo; interpolar a 60 quita el aspecto de película


def corre(*a):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('ffmpeg: ' + r.stderr[-600:])


@lru_cache(None)
def lee(ruta, tono=1.0):
    f = '-f f32le -ac 2 -ar %d -' % SR
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-af', 'asetrate=%d,aresample=%d' % (int(SR * tono), SR) if tono != 1 else 'anull', *f.split()], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
    act = np.where(np.abs(x).max(1) > 0.01)[0]             # quita el silencio del principio: el golpe cae donde se pide
    return x[max(0, act[0] - 48):] if len(act) else x


def ambiente(f, a, b, n):
    """Tono de sala: un trozo tranquilo del sonido propio de un plano, repetido con fundido cruzado hasta n muestras."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.4f' % a, '-t', '%.4f' % (b - a), '-i', os.path.join(OUT, f), '-vn', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True)
    x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
    k = len(x) // 3
    u = np.linspace(0, np.pi / 2, k)[:, None]
    paso = len(x) - k
    y = np.zeros((n + len(x), 2), np.float32)
    x[:k] *= np.sin(u)
    x[-k:] *= np.cos(u)
    for i in range(0, n, paso):
        y[i:i + len(x)] += x
    return y[k:k + n] if len(y) >= k + n else y[:n]


def sonido(efectos, dur, planos=(), sala=None):
    m = np.zeros((int(dur * SR) + SR, 2), np.float32)
    t = 0.0
    for p in planos:                                        # sonido que trae el plano: va clavado con la imagen; fundidos de 30 ms en los cortes
        f, a, b, v = p[:4]
        db = p[4] if len(p) > 4 else None
        if db is None and sala:                             # planos mudos: el mismo ambiente que los otros, para que no se note el corte
            i, n = int(t * SR), int((b - a) / v * SR)
            m[i:i + n] += ambiente(*sala[:3], n) * 10 ** (sala[3] / 20)
        if db is not None:
            r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.4f' % a, '-t', '%.4f' % (b - a), '-i', os.path.join(OUT, f), '-vn', '-af', 'atempo=%.4f' % v, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True)
            x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()
            k = int(0.03 * SR)
            if len(x) > 2 * k:
                x[:k] *= np.linspace(0, 1, k)[:, None]
                x[-k:] *= np.linspace(1, 0, k)[:, None]
                i = int(t * SR)
                x = x[:max(0, len(m) - i)]
                m[i:i + len(x)] += x * 10 ** (db / 20)
        t += (b - a) / v
    def ruta(n):
        return os.path.join(PROY, n.split('/')[0], 'assets', 'sfx', n.split('/')[1] + '.mp3')
    with ThreadPoolExecutor(4) as ex:                       # los descodifica a la vez; luego salen de la memoria
        list(ex.map(lambda k: lee(*k), {(ruta(e[1]), e[3]) for e in efectos}))
    for e in efectos:
        t, n, db, tono = e[:4]
        x = lee(ruta(n), tono)
        x = x / (np.abs(x).max() + 1e-6)
        if len(e) > 4:
            x = x[:int(e[4] * SR)]
        k = min(len(x) // 3, int(0.06 * SR))
        x[-k:] *= np.linspace(1, 0, k)[:, None]
        i = int(t * SR)
        x = x[:max(0, len(m) - i)]
        m[i:i + len(x)] += x * 10 ** (db / 20)
    m = m[:int(dur * SR)]
    return np.tanh(m * 1.1) / np.tanh(1.1) if np.abs(m).max() > 0.9 else m


def montar(nombre, planos, efectos, lufs=-15, crf=15):
    tmp = os.path.join(OUT, nombre + '_tmp')
    ent, fil, dur = [], [], 0.0
    for k, (f, a, b, v) in enumerate(p[:4] for p in planos):
        ent += ['-i', os.path.join(OUT, f)]
        fil.append('[%d:v]trim=%.4f:%.4f,setpts=(PTS-STARTPTS)/%.4f,fps=%d,scale=1080:1920:flags=lanczos:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[v%d]' % (k, a, b, v, FPS, k))
        dur += (b - a) / v
    fil.append(''.join('[v%d]' % k for k in range(len(planos))) + 'concat=n=%d:v=1:a=0[v]' % len(planos))
    corre(*ent, '-filter_complex', ';'.join(fil), '-map', '[v]', '-c:v', 'libx264', '-preset', 'medium', '-crf', str(crf), '-pix_fmt', 'yuv420p', tmp + '.mp4')
    sonido(efectos, dur, planos).astype(np.float32).tofile(tmp + '.f32')
    return mezcla_final(tmp, nombre, dur, lufs)


def mezcla_final(tmp, nombre, dur, lufs=-15):
    au = ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', tmp + '.f32']
    r = subprocess.run(['ffmpeg', '-hide_banner', *au, '-af', 'loudnorm=I=%d:TP=-1.5:LRA=11:print_format=json' % lufs, '-f', 'null', '-'], capture_output=True, text=True)
    d = json.loads(re.search(r'\{[^{}]+\}', r.stderr[r.stderr.rfind('{'):]).group(0))
    af = 'loudnorm=I=%d:TP=-1.5:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true,alimiter=limit=0.72:attack=1.5:release=70:level=false' % (
        lufs, d['input_i'], d['input_tp'], d['input_lra'], d['input_thresh'], d['target_offset'])
    sal = os.path.join(OUT, '..', nombre + '.mp4')
    corre('-i', tmp + '.mp4', *au, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-ar', str(SR), '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', sal)
    for e in ('.mp4', '.f32'):
        os.remove(tmp + e)
    print('%s · %.2f s · %.1f MB' % (os.path.basename(sal), dur, os.path.getsize(sal) / 1e6))
    return sal
