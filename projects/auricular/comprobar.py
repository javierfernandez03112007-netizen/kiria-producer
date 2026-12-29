"""Comprobaciones del vídeo final antes de entregar.  /opt/vis/bin/python comprobar.py [out/auricular.mp4]
Medidas, sonido (y el silencio de verdad), parones (más de 1,5 s sin cambio visible), fotogramas repetidos o vacíos, saltos bruscos y bucle.
Con fondo liso casi todo el cuadro está quieto siempre: el movimiento se mide en el 5 % de la imagen que más cambia."""
import json, os, subprocess, sys; import numpy as np
R = os.path.dirname(os.path.abspath(__file__)); v = sys.argv[1] if len(sys.argv) > 1 else R + '/out/auricular.mp4'; w, h = 108, 192
i = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,pix_fmt,color_space:format=duration,size', '-of', 'json', v], capture_output=True, text=True).stdout); s = i['streams'][0]
print('vídeo', s['codec_name'], f"{s['width']}×{s['height']}", s['r_frame_rate'], s.get('pix_fmt'), '|', round(float(i['format']['duration']), 2), 's |', round(int(i['format']['size']) / 1e6, 1), 'MB')
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout, np.uint8).reshape(-1, h, w, 3).astype(np.float32); n = len(x); print('fotogramas', n)
q = x[:, 40:].max(-1).reshape(n, -1); K = q.shape[1] // 20                       # sin la franja de los subtítulos
def cambio(a, b): z = np.abs(q[a] - q[b]); return float(np.partition(z, -K)[-K:].mean())
m = np.array([cambio(a, min(n - 1, a + 15)) for a in range(n - 1)]); d = np.array([cambio(a, a + 1) for a in range(n - 1)]); algo = np.array([np.partition(z, -K)[-K:].mean() for z in q]); r, ini, P = 0, 0, []
for a, z in enumerate(list(m < 14) + [False]):
    if z: ini = a if r == 0 else ini; r += 1
    else:
        if r > 30: P.append((round(ini / 30, 2), round((ini + r + 15) / 30, 2)))
        r = 0
print('parones (> 1,5 s casi sin cambio):', P or 'ninguno', '| lo más quieto:', sorted((round(float(z), 1), round(a / 30, 1)) for a, z in enumerate(m[::15]) for a in [a * 15])[:5])
print('repetidos:', [round(a / 30, 2) for a in np.nonzero(d < .3)[0]][:20] or 'ninguno'); V = np.nonzero(algo < 45)[0]; G = np.split(V, np.nonzero(np.diff(V) > 1)[0] + 1) if len(V) else []; print('pantalla vacía:', ', '.join(f'{g[0] / 30:.2f}–{(g[-1] + 1) / 30:.2f} s' for g in G) or 'nunca')
z = d / (np.convolve(np.pad(d, 4, 'edge'), np.ones(9) / 9, 'valid') + 2); print('saltos (cambio de un fotograma mucho mayor que sus vecinos):', [(round((a + 1) / 30, 2), round(float(d[a]), 1)) for a in np.nonzero((z > 3) & (d > 40))[0]] or 'ninguno')
print('bucle: diferencia último-primero', round(cambio(n - 1, 0), 1), '| entre los dos primeros', round(float(d[0]), 1))
a = subprocess.run(['ffmpeg', '-hide_banner', '-i', v, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1].split(); print('sonido:', a[a.index('I:') + 1], 'LUFS, pico', a[a.index('Peak:') + 1], 'dBFS')
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-ac', '1', '-ar', '48000', '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float) / 32768; e = np.abs(y[int(32.45 * 48000):int(32.82 * 48000)]).max(); print('silencio de 32,45 a 32,82 s: pico', round(20 * np.log10(e + 1e-9)), 'dBFS')
