"""Comprobaciones del vídeo final antes de entregar.  /opt/vis/bin/python comprobar.py [out/despiece.mp4]
Medidas, sonido, parones (más de 1,5 s sin cambio visible), fotogramas repetidos o negros, saltos bruscos fuera de los cambios previstos y bucle."""
import json, os, subprocess, sys; import numpy as np
R = os.path.dirname(os.path.abspath(__file__)); v = sys.argv[1] if len(sys.argv) > 1 else R + '/out/despiece.mp4'; w, h = 108, 192
i = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,pix_fmt,color_space:format=duration,size', '-of', 'json', v], capture_output=True, text=True).stdout); s = i['streams'][0]
print('vídeo', s['codec_name'], f"{s['width']}×{s['height']}", s['r_frame_rate'], s.get('pix_fmt'), '|', round(float(i['format']['duration']), 2), 's |', round(int(i['format']['size']) / 1e6, 1), 'MB')
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout, np.uint8).reshape(-1, h, w, 3).astype(np.float32); n = len(x); print('fotogramas', n)
q = x[:, 48:, :, :]; d = np.abs(np.diff(q, axis=0)).mean((1, 2, 3)); luz = x.mean((1, 2, 3))                       # sin la franja de los subtítulos
k = 15; m = np.array([np.abs(q[min(n - 1, a + k)] - q[a]).mean() for a in range(0, n - 1)]); quieto = m < 1.6; r, ini, P = 0, 0, []
for a, z in enumerate(list(quieto) + [False]):
    if z: ini = a if r == 0 else ini; r += 1
    else:
        if r > 30: P.append((round(ini / 30, 2), round((ini + r + k) / 30, 2)))
        r = 0
print('parones (> 1,5 s casi sin cambio):', P or 'ninguno'); print('repetidos:', [round(a / 30, 2) for a in np.nonzero(d < .02)[0]][:20] or 'ninguno'); print('casi negros:', [(round(a / 30, 2)) for a in np.nonzero(luz < 1.2)[0]])
z = d / (np.convolve(np.pad(d, 4, 'edge'), np.ones(9) / 9, 'valid') + .5); print('saltos (cambio de un fotograma mucho mayor que sus vecinos):', [(round((a + 1) / 30, 2), round(float(d[a]), 1)) for a in np.nonzero((z > 3.2) & (d > 9))[0]] or 'ninguno')
print('bucle: diferencia último-primero', round(float(np.abs(q[-1] - q[0]).mean()), 2), '| entre los dos primeros', round(float(d[0]), 2))
a = subprocess.run(['ffmpeg', '-hide_banner', '-i', v, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1].split(); print('sonido:', a[a.index('I:') + 1], 'LUFS, pico', a[a.index('Peak:') + 1], 'dBFS')
