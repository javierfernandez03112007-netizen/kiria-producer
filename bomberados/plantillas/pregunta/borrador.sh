#!/bin/bash
# BORRADOR EN MOVIMIENTO hecho en ESTA máquina, a mitad de tamaño y 30 fps, sin gastar en las de render (≈ 7 min para 35 s de vídeo con 2 procesos).
# Uso: bomberados/plantillas/pregunta/borrador.sh projects/<p> <carpeta> [PR 0.5] [fps 30] [procesos 2]
# Deja en <carpeta>: f/ (fotogramas), borrador.mp4 (con out/sfx.wav si existe y la marca «BORRADOR · SIN VOZ»; con VOZ=1, assets/voz.mp3 + efectos y la marca «BORRADOR»), tN.jpg (tiras cada 0,1 s) y las medidas de movimiento.
# Para rehacer solo un trozo: borrar esos fotogramas de f/ y volver a lanzarlo (salta los que ya están). Cada proceso coge un turno de los 4 de la máquina (TURNOS=carpeta).
cd "$(dirname "$0")/../../.." || exit 1
P=$1; O=$2; export PROJ=$P PR=${3:-0.5} FPS=${4:-30} SKIP=1; N=${5:-2}; D=${TURNOS:-/tmp/turnos_navegador}; mkdir -p "$O/f" "$D"
T=$(python3 -c "import json,os; L=json.load(open('$P/tiempos.json')); f='$P/video.json'; print(int((L[-1]['end'] + (json.load(open(f)).get('cola', 1.2) if os.path.exists(f) else 1.2)) * $FPS))")
uno() { for v in $(seq 1 900); do for i in 4 3 2 1; do exec 9>"$D/$i"; if flock -n 9; then nice -n 10 node bomberados/plantillas/pregunta/capture.mjs "$O/f" --range 0 "$T" "$1" "$N" 9>&- > "$O/log$1.txt" 2>&1; flock -u 9; return; fi; done; sleep 0.7; done; }
t0=$(date +%s); for w in $(seq 0 $((N - 1))); do uno "$w" & done; wait; echo "$(ls "$O/f" | grep -c jpg) de $T fotogramas en $(($(date +%s) - t0)) s"
X='BORRADOR · SIN VOZ'; [ -n "$VOZ" ] && X=BORRADOR; F="[0:v]drawtext=fontfile=engine/fonts/BebasNeue-Regular.ttf:text='$X':fontsize=22:fontcolor=white@0.8:borderw=2:bordercolor=black@0.6:x=14:y=h-34[v]"; S=$P/out/sfx.wav; A=(); M=()
if [ -n "$VOZ" ] && [ -f "$S" ]; then A=(-i "$P/assets/voz.mp3" -i "$S"); F="$F;[1:a]aresample=48000[a1];[2:a]aresample=48000[a2];[a1][a2]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.9[a]"; M=(-map '[a]' -c:a aac -b:a 160k -shortest)
elif [ -f "$S" ]; then A=(-i "$S"); M=(-map 1:a -c:a aac -b:a 160k -shortest); fi
ffmpeg -v error -y -framerate "$FPS" -i "$O/f/f%05d.jpg" "${A[@]}" -filter_complex "$F" -map "[v]" "${M[@]}" -c:v libx264 -crf 21 -preset veryfast -pix_fmt yuv420p -movflags +faststart "$O/borrador.mp4"
python3 -I - "$O" "$FPS" <<'PY'
import sys, os, cv2, numpy as np
D, F = sys.argv[1], int(sys.argv[2]); W, H, C, R = 200, 356, 12, 4
P = [(int(f[1:6]) / F, f) for f in sorted(os.listdir(D + '/f')) if f.endswith('.jpg')]; S = [p for p in P if round(p[0] * F) % max(1, round(F / 10)) == 0]
for k in range(0, len(S), C * R):
    M = np.zeros((H * R, W * C, 3), np.uint8)
    for i, (t, f) in enumerate(S[k:k + C * R]):
        g = cv2.resize(cv2.imread(f'{D}/f/{f}'), (W, H), interpolation=cv2.INTER_AREA)
        for c, e in (((0, 0, 0), 3), ((0, 255, 255), 1)): cv2.putText(g, f'{t:.2f}', (4, 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, c, e, cv2.LINE_AA)
        M[(i // C) * H:(i // C) * H + H, (i % C) * W:(i % C) * W + W] = g
    cv2.imwrite(f'{D}/t{k // (C * R) + 1}.jpg', M, [cv2.IMWRITE_JPEG_QUALITY, 88])
A = [cv2.resize(cv2.imread(f'{D}/f/{f}'), (135, 240), interpolation=cv2.INTER_AREA).astype(np.float32) for _, f in P]
d = np.array([np.abs(a - b).mean() for a, b in zip(A, A[1:])]); m = np.array([np.median(d[max(0, i - 6):i + 7]) for i in range(len(d))])
print('quietos (< 0,25):', [round(P[i][0], 2) for i in range(len(d)) if d[i] < 0.25][:12])
print('saltos mayores (× lo de alrededor, segundo):', sorted(((round(float(d[i] / (m[i] + 0.4)), 2), round(P[i][0], 2)) for i in range(len(d))), reverse=True)[:12])
print('BUCLE: último → primero', round(float(np.abs(A[-1] - A[0]).mean()), 2), '· entre seguidos ahí', round(float(d[:3].mean()), 2), round(float(d[-3:].mean()), 2))
print('movimiento por segundo (por debajo de 2,5, el dron parece parado):', [round(float(d[int(a * F):int((a + 1) * F)].mean()), 1) for a in range(int(P[-1][0]))])
PY
