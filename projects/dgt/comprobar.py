"""Comprobaciones del vídeo final antes de entregar.  /opt/vis/bin/python comprobar.py [out/dgt.mp4]
Medidas, sonido, parones (más de 1,5 s sin cambio visible), fotogramas repetidos o vacíos, saltos bruscos y bucle.
El movimiento se mide en el 5 % de la imagen que más cambia; «flashes» = cambios de luz de todo el cuadro, que no deben pasar de 3 por segundo (epilepsia fotosensible)."""
import json, os, subprocess, sys; import numpy as np
R = os.path.dirname(os.path.abspath(__file__)); v = sys.argv[1] if len(sys.argv) > 1 else R + '/out/dgt.mp4'; w, h = 108, 192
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
print('repetidos:', [round(float(a) / 30, 2) for a in np.nonzero(d < .3)[0]][:20] or 'ninguno'); V = np.nonzero(algo < 45)[0]; G = np.split(V, np.nonzero(np.diff(V) > 1)[0] + 1) if len(V) else []; print('pantalla vacía:', ', '.join(f'{g[0] / 30:.2f}–{(g[-1] + 1) / 30:.2f} s' for g in G) or 'nunca')
z = d / (np.convolve(np.pad(d, 4, 'edge'), np.ones(9) / 9, 'valid') + 2); print('saltos (cambio de un fotograma mucho mayor que sus vecinos):', [(round((a + 1) / 30, 2), round(float(d[a]), 1)) for a in np.nonzero((z > 3) & (d > 40))[0]] or 'ninguno')
print('bucle: diferencia último-primero', round(cambio(n - 1, 0), 1), '| entre los dos primeros', round(float(d[0]), 1))
a = subprocess.run(['ffmpeg', '-hide_banner', '-i', v, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1].split(); print('sonido:', a[a.index('I:') + 1], 'LUFS, pico', a[a.index('Peak:') + 1], 'dBFS')
L = (x.astype(float) @ [.2126, .7152, .0722] / 255) ** 2.2; G = np.stack([L.mean((1, 2))] + [L[:, i * 64:i * 64 + 64].mean((1, 2)) for i in range(3)], 1)          # luz relativa media de todo el cuadro y de cada tercio (arriba, centro, abajo)
def cuenta(a, b):
    """Destellos entre a y b: pares de cambios opuestos de ≥ 0,1 en la luz media de un tercio del cuadro o de todo él. Por píxeles sueltos no vale: cuenta como destello cualquier cosa clara que pasa volando."""
    Z = G[a:b]; ext = Z[0].copy(); sen = np.zeros(4, int); hechos = np.zeros(4, int)
    for z in Z[1:]:
        s = np.where(z - ext > .1, 1, np.where(ext - z > .1, -1, 0)) * (np.minimum(z, ext) < .8); m_ = (s != 0) & (s != sen); hechos += m_; sen = np.where(m_, s, sen); ext = np.where(m_ | ((sen > 0) & (z > ext)) | ((sen < 0) & (z < ext)), z, ext)
    return int((hechos // 2).max())
q_ = [(round(a / 30, 1), cuenta(a, min(n, a + 30))) for a in range(0, n - 30, 3)]; print('destellos por segundo (máximo 3):', max(z[1] for z in q_), 'en', [z[0] for z in q_ if z[1] == max(y[1] for y in q_)][:6])
me = L.mean((1, 2)); print('luz media por tramos de 2 s (0–255):', [int(255 * float(me[a:a + 60].mean()) ** (1 / 2.2)) for a in range(0, n, 60)])
